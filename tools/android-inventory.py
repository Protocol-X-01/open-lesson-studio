"""Map a local rehearsal to build inputs. No network access or release decisions."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import re
import subprocess
import tarfile
from tempfile import TemporaryDirectory
import tomllib
from xml.etree import ElementTree
from zipfile import ZipFile

from google.protobuf import descriptor_pb2, descriptor_pool, message_factory, wrappers_pb2

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'app/src-tauri'
TARGETS = {'arm64-v8a':'aarch64-linux-android', 'armeabi-v7a':'armv7-linux-androideabi'}
META = 'BUNDLE-METADATA/com.android.tools.build.'
SCHEMA = 'app_bundle_dependencies_metadata.proto'
NOTICE = re.compile(r'(?:^|[-_/\.])(?:licen[sc]es?|notices?|copying|copyright|authors)(?:[-_/\.]|$)', re.I)


def digest(data):
    return sha256(data).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def component(value):
    require(re.fullmatch(r'[a-zA-Z0-9_][a-zA-Z0-9_.+-]*', value), 'Invalid component name')
    return value


def dependencies(bundle, cache):
    metadata = bundle.read(META+'gradle/app-metadata.properties').decode()
    version = component(dict(line.split('=',1) for line in metadata.splitlines())['androidGradlePluginVersion'])
    jars = list((cache/'com.android.tools.build/gradle'/version).glob(f'*/gradle-{version}.jar'))
    require(len(jars)==1, 'Need the matching Gradle plugin in the local cache')
    with ZipFile(jars[0]) as plugin:
        schema = plugin.read(SCHEMA)
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        (folder/SCHEMA).write_bytes(schema)
        subprocess.run(['protoc','-I.', '-I/usr/include','--descriptor_set_out=schema.pb',SCHEMA],
                       check=True, cwd=folder)
        descriptors = descriptor_pb2.FileDescriptorSet.FromString((folder/'schema.pb').read_bytes())
    pool = descriptor_pool.DescriptorPool()
    pool.AddSerializedFile(wrappers_pb2.DESCRIPTOR.serialized_pb)
    for descriptor in descriptors.file:
        pool.Add(descriptor)
    cls = message_factory.GetMessageClass(pool.FindMessageTypeByName('AppDependencies'))
    data = bundle.read(META+'libraries/dependencies.pb')
    libs = cls.FromString(data).library
    require(libs, 'Empty Android dependency report')
    return libs, dict(plugin=version, schema_sha256=digest(schema), report_sha256=digest(data))


def capture(files, data):
    key = digest(data)
    files[key] = data
    return key


def notices(archive, files):
    found = {}
    for name in archive.namelist():
        if name.endswith('/'):
            continue
        if NOTICE.search(name):
            found[name] = capture(files, archive.read(name))
        elif name == 'classes.jar' or (name.startswith('libs/') and name.endswith('.jar')):
            with ZipFile(BytesIO(archive.read(name))) as jar:
                for item in jar.namelist():
                    if not item.endswith('/') and NOTICE.search(item):
                        found[name+'!/'+item] = capture(files, jar.read(item))
    return dict(sorted(found.items()))


def declarations(pom):
    return [{tag:entry.findtext('{*}'+tag) for tag in ('name','url')}
            for entry in pom.findall('{*}licenses/{*}license')]


def android_inputs(bundle, cache, files):
    libs, metadata = dependencies(bundle, cache)
    records = []
    for lib in libs:
        m = lib.maven_library
        group, name, version = map(component, (m.groupId,m.artifactId,m.version))
        coordinate = ':'.join((group,name,version))
        folder = cache/group/name/version
        key = lib.digests.sha256.hex()
        matches = [f for f in folder.glob('*/*') if f.suffix in ('.aar','.jar') and digest(f.read_bytes())==key]
        texts = {}
        if key:
            require(len(matches)==1, 'Missing or ambiguous binary for '+coordinate)
            with ZipFile(matches[0]) as archive:
                texts = notices(archive, files)
        poms = list(folder.glob(f'*/{name}-{version}.pom'))
        require(len(poms)<=1, 'Ambiguous POM for '+coordinate)
        require(poms, 'Missing POM for '+coordinate)
        data = poms[0].read_bytes()
        pom_hash = capture(files,data)
        pom = ElementTree.fromstring(data)
        direct = declarations(pom)
        parent = None
        if not direct and pom.find('{*}parent') is not None:
            g,n,v = [component(pom.findtext('{*}parent/{*}'+tag)) for tag in ('groupId','artifactId','version')]
            parents = list((cache/g/n/v).glob(f'*/{n}-{v}.pom'))
            require(len(parents)==1, 'Missing or ambiguous parent POM for '+coordinate)
            data = parents[0].read_bytes()
            parent = dict(coordinate=':'.join((g,n,v)),pom_sha256=capture(files,data),
                          declarations=declarations(ElementTree.fromstring(data)))
        records.append(dict(coordinate=coordinate, sha256=key or None, file=matches[0].name if key else None,
                            pom_sha256=pom_hash, declarations=direct, parent=parent, texts=texts))
    return dict(**metadata, components=sorted(records,key=lambda x:x['coordinate']))


def rust_inputs(bundle, cache, files):
    lock = (APP/'Cargo.lock').read_bytes()
    locked = {(p['name'],p['version']):p for p in tomllib.loads(lock.decode())['package']}
    records = {}
    native = {}
    target_dir = Path(os.environ.get('CARGO_TARGET_DIR') or APP/'target').resolve()
    for abi,target in TARGETS.items():
        release = target_dir/target/'release'
        library = 'libopen_lesson_studio_lib.so'
        require((release/library).is_file(), f'Missing {abi} library in {release}. Keep the Cargo build outputs through rights review.')
        key = digest(bundle.read(f'base/lib/{abi}/{library}'))
        require(key == digest((release/library).read_bytes()), 'Native output mismatch for '+abi)
        native[abi] = key
        output = subprocess.check_output(['cargo','+stable','tree','--offline','--locked','--target',target,
            '-e','normal,no-proc-macro','--prefix','none','--format','{p}|{l}'],text=True,cwd=APP)
        compiled = set()
        for rlib in (release/'deps').glob('lib*.rlib'):
            if rlib.name == 'libopen_lesson_studio_lib.rlib':
                continue
            dep = rlib.with_name(rlib.stem[3:]+'.d')
            with dep.open() as stream:
                match = re.search(r'registry/src/[^/]+/([^/]+)/',stream.read(4096))
            require(match, 'Cannot identify '+rlib.name)
            compiled.add(match[1])
        selected = set()
        for line in sorted(set(output.splitlines())):
            package, license_id = line.removesuffix(' (*)').split('|')
            if package.startswith('open-lesson-studio '):
                continue
            name, version = package.split(' v')
            label = component(name)+'-'+component(version)
            selected.add(label)
            if label not in records:
                checksum = locked[name,version]['checksum']
                candidates = [p for p in cache.glob('*/'+label+'.crate') if digest(p.read_bytes())==checksum]
                require(len(candidates)==1,'Missing or ambiguous locked crate '+label)
                texts = {}
                with tarfile.open(candidates[0]) as archive:
                    for item in archive:
                        path = item.name.removeprefix(label+'/')
                        if item.isfile() and NOTICE.search(path):
                            texts[path] = capture(files,archive.extractfile(item).read())
                records[label] = dict(crate=name,version=version,sha256=checksum,declared=license_id,
                                      targets=[],texts=dict(sorted(texts.items())))
            if abi not in records[label]['targets']:
                records[label]['targets'].append(abi)
        require(selected==compiled, f'{target} dependency mismatch, clean and rebuild: {sorted(selected ^ compiled)}')
    return dict(lock_sha256=digest(lock), native=native, components=[records[k] for k in sorted(records)])


def inventory(path, gradle, cargo):
    files = {}
    with ZipFile(path) as bundle:
        require(len(bundle.namelist())==len(set(bundle.namelist())), 'Duplicate bundle entries')
        android = android_inputs(bundle,gradle/'caches/modules-2/files-2.1',files)
        rust = rust_inputs(bundle,cargo/'registry/cache',files)
        included = notices(bundle,files)
    return dict(bundle_sha256=digest(path.read_bytes()), packaged_texts=included,
                android=android,rust=rust), files


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('bundle',type=Path)
    parser.add_argument('--evidence',type=Path,help='New private folder for source notices and POMs keyed by hash')
    args = parser.parse_args()
    result, files = inventory(args.bundle, Path(os.environ.get('GRADLE_USER_HOME',Path.home()/'.gradle')),
                              Path(os.environ.get('CARGO_HOME',Path.home()/'.cargo')))
    if args.evidence:
        args.evidence.mkdir(mode=0o700)
        for key,data in files.items():
            (args.evidence/key).write_bytes(data)
    print(json.dumps(result,indent=2,ensure_ascii=False))
