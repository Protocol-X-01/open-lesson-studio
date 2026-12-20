"""Inspect packaged Android artifacts. This check does not sign or submit anything."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from xml.etree import ElementTree
from zipfile import ZipFile

APP = 'org.openlessonstudio.classroom'
ANDROID = '{http://schemas.android.com/apk/res/android}'
LIB = 'libopen_lesson_studio_lib.so'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def run(*args):
    return subprocess.check_output(args, text=True, env={**os.environ, 'LC_ALL':'C'})


def inspect_elf(path, abi):
    segments = []
    for line in run('readelf','-lW',path).splitlines():
        fields = line.split()
        if not fields or fields[0] != 'LOAD':
            continue
        offset, address, alignment = [int(fields[i], 0) for i in [1,2,-1]]
        if abi in ('arm64-v8a', 'x86_64'):
            require(alignment >= 16384 and alignment & (alignment-1) == 0 and
                    (address-offset) % 16384 == 0, f'{abi}/{path.name}: bad LOAD segment {line}')
        segments.append(alignment)
    require(segments, f'No load segments in {path.name}')
    return segments


TARGETS = {'arm64-v8a':'aarch64-linux-android', 'armeabi-v7a':'armv7-linux-androideabi',
           'x86':'i686-linux-android', 'x86_64':'x86_64-linux-android'}


def check_credits(archive, bundle, baseline):
    prefix = ('base/' if bundle else '') + 'assets/credits/'
    if bundle:
        data = archive.read('BUNDLE-METADATA/com.android.tools.build.libraries/dependencies.pb')
        require(hashlib.sha256(data).hexdigest() == baseline['report_sha256'],
                'Android dependencies changed. Recheck the component inventory and credits.')
    expected = {}
    for item in baseline['components']:
        for name, key in item['texts'].items():
            path = prefix + item['file'] + '/' + name
            require(path not in expected, 'Conflicting dependency credit ' + path)
            expected[path] = key
    actual = {name:hashlib.sha256(archive.read(name)).hexdigest()
              for name in archive.namelist() if name.startswith(prefix) and not name.endswith('/')}
    changed = sorted(k for k in actual.keys() | expected.keys() if actual.get(k) != expected.get(k))
    require(expected and not changed, 'Missing, unexpected or modified dependency credits: ' + str(changed))
    return len(expected)


def dex_fingerprints(archive, bundle):
    pattern = (r'base/dex/' if bundle else '') + r'(classes(?:[2-9]|[1-9]\d+)?\.dex)'
    fingerprints = {}
    for name in archive.namelist():
        match = re.fullmatch(pattern, name)
        if match:
            fingerprints[match[1]] = hashlib.sha256(archive.read(name)).hexdigest()
    require('classes.dex' in fingerprints, 'Missing classes.dex')
    return fingerprints


def inspect_archive(path, required, assets_target, verified):
    libraries = {}
    embedded = {}
    with ZipFile(path) as archive, tempfile.TemporaryDirectory() as tmp:
        names = archive.namelist()
        require(len(set(names)) == len(names), 'Duplicate ZIP entries')
        require(archive.testzip() is None, 'Damaged ZIP')
        baseline = Path(__file__).resolve().parents[1]/'docs/evaluation/android/scan-components.json'
        bundle = path.suffix == '.aab'
        credits = check_credits(archive, bundle, json.loads(baseline.read_text())['android'])
        dex = dex_fingerprints(archive, bundle)
        for name in names:
            if not name.endswith('.so'):
                continue
            match = re.fullmatch(r'(?:[^/]+/)?lib/([^/]+)/([^/]+\.so)', name)
            require(match is not None, f'Unexpected native library path {name}')
            abi, filename = match.groups()
            require(abi in ('arm64-v8a','armeabi-v7a','x86','x86_64'), 'Unexpected ABI ' + abi)
            target = Path(tmp) / 'library.so'
            data = archive.read(name)
            target.write_bytes(data)
            if assets_target and filename == LIB:
                digest = hashlib.sha256(data).hexdigest()
                if (abi,digest) not in verified:
                    build = assets_target / TARGETS[abi] / 'release' / 'build'
                    helper = Path(__file__).with_name('check-embedded.mjs')
                    verified[abi,digest] = json.loads(run('node',helper,target,build))
                embedded[abi] = {'library_sha256':digest, **verified[abi,digest]}
            libraries[name] = inspect_elf(target, abi)
    for abi in required:
        require(any(n.endswith(f'lib/{abi}/{LIB}') for n in libraries), f'{path}: missing {abi}')
    return libraries, embedded, credits, dex


def backup_rules(args, path):
    # Read the compiled manifest reference and all variants of its resource.
    # The release APK may rename the XML file during resource shrinking.
    require(args.bundletool, 'Supply --bundletool to inspect compiled backup rules')
    with tempfile.TemporaryDirectory() as tmp:
        package = path
        if path.suffix == '.apk':
            package = Path(tmp) / 'converted.zip'
            run(args.build_tools/'aapt2','convert','--output-format','proto','-o',package,path)
        count = int(run('java','-cp',args.bundletool,Path(__file__).with_name('CheckBackup.java'),package))
        require(count > 0, 'No backup rules verified')
        return dict(variants=count, allowBackup=False, fullBackupContent=False,
                    cloudBackupExclusions=9, deviceTransferExclusions=9)


def verify(args):
    result = {}
    verified = {}
    for path in args.packages:
        alignments, embedded, credits, dex = inspect_archive(path, args.abi, args.assets_target, verified)
        report = {'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                  'load_alignments': alignments, 'verified_credit_files': credits, 'dex_sha256': dex}
        if args.assets_target:
            report['embedded'] = embedded
        if path.suffix == '.aab':
            require(args.bundletool, 'Supply --bundletool for bundles')
            def bundle(*command):
                return run('java','-jar',args.bundletool,*command,'--bundle='+str(path))
            bundle('validate')
            config = json.loads(bundle('dump','config'))
            alignment = config['optimizations']['uncompressNativeLibraries']
            require(alignment.get('enabled') and alignment.get('alignment') == 'PAGE_ALIGNMENT_16K',
                    f'Invalid bundle alignment {alignment}')
            manifest = ElementTree.fromstring(bundle('dump','manifest','--module=base'))
            require(manifest.get('package') == APP, 'Unexpected app identifier')
            app = manifest.find('application')
            for attribute in ['allowBackup','usesCleartextTraffic']:
                require(app.get(ANDROID+attribute) == 'false', f'Expected {attribute}=false')
            require(app.get(ANDROID+'dataExtractionRules'), 'No device transfer rules')
            require(app.get(ANDROID+'debuggable','false') == 'false', 'Debuggable release')
            permissions = sorted(node.get(ANDROID+'name') for node in manifest if node.tag.startswith('uses-permission'))
            require(not {'android.permission.INTERNET','android.permission.RECORD_AUDIO'}.intersection(permissions),
                    f'Unexpected permissions {permissions}')
            report.update(package=APP, versionCode=manifest.get(ANDROID+'versionCode'),
                          permissions=permissions, alignment=alignment['alignment'])
        elif path.suffix == '.apk':
            require(args.build_tools, 'Supply --build-tools for APKs')
            run(args.build_tools/'zipalign','-c','-P','16','4',path)
            badging = run(args.build_tools/'aapt','dump','badging',path)
            require(f"package: name='{APP}'" in badging, 'Unexpected APK identifier')
            require('application-debuggable' not in badging, 'Debuggable APK')
            for permission in ['INTERNET','RECORD_AUDIO']:
                require('android.permission.'+permission not in badging, 'Unexpected '+permission+' permission')
            report.update(package=APP,zipalign='passed')
        else:
            raise ValueError('Expected .aab or .apk')
        report['backup_rules'] = backup_rules(args, path)
        result[str(path)] = report
    bundles = [report['dex_sha256'] for path,report in result.items() if path.endswith('.aab')]
    for path,report in result.items():
        if path.endswith('.apk'):
            require(all(report['dex_sha256'] == dex for dex in bundles),
                    f'{path}: APK and AAB contain different DEX. Rebuild from a clean export.')
    return result


def publish_report(path, text):
    # Keep the previous complete report visible until verification succeeds.
    # Consumers still check its digest against the bundle they are reviewing.
    with tempfile.TemporaryDirectory(dir=path.parent) as folder:
        pending = Path(folder)/'packages.json'
        pending.write_text(text, encoding='utf-8')
        pending.replace(path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('packages', type=Path, nargs='+')
    parser.add_argument('--bundletool',type=Path)
    parser.add_argument('--build-tools',type=Path)
    parser.add_argument('--assets-target',type=Path,help='Compare embedded assets against app/dist and Cargo release outputs')
    parser.add_argument('--abi', action='append', required=True)
    parser.add_argument('--report', type=Path, help='Atomically replace the JSON report after verification')
    args = parser.parse_args()
    text = json.dumps(verify(args),indent=2)+'\n'
    if args.report:
        publish_report(args.report, text)
    print(text, end='')
