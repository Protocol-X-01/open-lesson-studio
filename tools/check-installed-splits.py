"""Read back this classroom's installed APKs from an offline ARM64-translating test emulator."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import tempfile
from time import sleep
from zipfile import ZipFile

APP = 'org.openlessonstudio.classroom'
LIB = 'lib/arm64-v8a/libopen_lesson_studio_lib.so'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def contents(archive, bundle):
    # Compare the executable and untransformed assets. Android recompiles
    # the manifest and resources and adds a baseline profile to the APK.
    result = {}
    for entry in archive.infolist():
        name = entry.filename
        if bundle:
            if not name.startswith('base/'):
                continue
            name = name[5:].removeprefix('dex/')
            if name.startswith('lib/armeabi-v7a/'):
                continue
        if entry.is_dir() or (not bundle and name in ('assets/dexopt/baseline.prof','assets/dexopt/baseline.profm')):
            continue
        if name.startswith(('lib/', 'assets/')) or name.endswith('.dex'):
            require(name not in result,'Duplicate executable or asset')
            result[name] = sha256(archive.read(entry)).hexdigest()
    return result


def verify(bundle, splits):
    with ZipFile(bundle) as archive:
        expected = contents(archive, True)
    require('classes.dex' in expected and LIB in expected and any(n.startswith('assets/credits/') for n in expected),
            'Missing expected bundle payload')
    found = {}
    for apk in splits:
        with ZipFile(apk) as archive:
            part = contents(archive, False)
        require(not found.keys() & part.keys(), 'Conflicting split payloads')
        found.update(part)
    require(found==expected, 'Installed code or assets differ from the bundle')
    return dict(bundle_sha256=sha256(bundle.read_bytes()).hexdigest(),splits=sorted(p.name for p in splits),
                library_sha256=found[LIB],dex={k:v for k,v in found.items() if k.endswith('.dex')},
                assets=sum(n.startswith('assets/') for n in found),
                credits=sum(n.startswith('assets/credits/') for n in found))


def package_state(dump, report, installed):
    """Match API 36 package-manager state to the exact inspected AAB."""
    matches = [entry for path,entry in report.items() if path.endswith('.aab')
               and entry.get('sha256') == installed['bundle_sha256']]
    require(len(matches)==1 and matches[0].get('package')==APP, 'Missing unique bundle report')
    expected = matches[0]
    require(expected['embedded']['arm64-v8a']['library_sha256']==installed['library_sha256'],
            'Installed library does not match report')
    # Keep paths, user records and other package-manager details out of the evidence.
    bodies = re.findall(r'^  Package \['+re.escape(APP)+r'\] [^\n]*\n((?:^    [^\n]*\n)+)',
                        dump+'\n', re.MULTILINE)
    require(len(bodies)==1,'Expected one installed classroom package')
    def field(pattern):
        values = re.findall(r'^    '+pattern+r'$',bodies[0],re.MULTILINE)
        require(len(values)==1, 'Missing or ambiguous package field '+pattern)
        return values[0]
    code, minimum, target = field(r'versionCode=(\d+) minSdk=(\d+) targetSdk=(\d+)')
    require(code==expected['versionCode'], 'Installed version differs from bundle')
    abi = field(r'primaryCpuAbi=(\S+)')
    require(abi=='arm64-v8a', 'Expected the ARM64 split')
    flags = field(r'pkgFlags=\[([^\]]*)\]').split()
    require('HAS_CODE' in flags and not {'ALLOW_BACKUP','DEBUGGABLE'}.intersection(flags),
            'Unexpected application flags')
    receiver = APP+'.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'
    for kind, suffix in [('requested',''),('declared',': prot=signature'),('install',': granted=true')]:
        blocks = re.findall('^    '+kind+r' permissions:\n((?:      [^\n]*\n)+)',bodies[0],re.MULTILINE)
        require(len(blocks)==1 and blocks[0].splitlines()==['      '+receiver+suffix],
                'Unexpected '+kind+' permissions')
    require(expected['permissions']==[receiver], 'Unexpected bundle permissions')
    return dict(versionCode=code,minSdk=int(minimum),targetSdk=int(target),primaryCpuAbi=abi,
                flags=flags,requested=[receiver],receiverProtection='signature')


def pull_split(adb,source,apk):
    # Under emulator startup pressure a transport read can end early.
    # Retry only a failed transfer. Never accept a partial APK or
    # retry a mismatched digest, asset set or package-manager report.
    for attempt in range(3):
        try:
            adb('pull',source,str(apk))
            break
        except subprocess.CalledProcessError as error:
            apk.unlink(missing_ok=True)
            if attempt == 2:
                raise RuntimeError('ADB could not read '+apk.name) from error
            sleep(2)


def inspect(device,bundle,package_report=None):
    require(re.fullmatch(r'emulator-\d+',device),'Only disposable emulators are supported')
    def adb(*args):
        return subprocess.check_output(['adb','-s',device,*args],text=True).strip()
    require(adb('shell','getprop','ro.kernel.qemu')=='1','Expected an emulator')
    require(adb('shell','getconf','PAGE_SIZE')=='16384','Expected 16 KB pages')
    require(adb('shell','cmd','connectivity','airplane-mode')=='enabled' and
            adb('shell','settings','get','global','wifi_on')=='0','Use offline mode')
    with tempfile.TemporaryDirectory() as tmp:
        files = []
        for line in adb('shell','pm','path',APP).splitlines():
            source = line.removeprefix('package:')
            require(source.startswith('/data/app/') and '/'+APP+'-' in source and
                    re.fullmatch(r'[\w.]+\.apk',Path(source).name),'Unexpected application path')
            apk = Path(tmp)/Path(source).name
            require(not apk.exists(),'Duplicate split name')
            pull_split(adb,source,apk)
            files.append(apk)
        result = verify(bundle,files)
        if package_report:
            require(adb('shell','getprop','ro.build.version.sdk')=='36','Use the tested API 36 image')
            dump = adb('shell','dumpsys','package',APP)
            result['package_manager'] = package_state(dump,json.loads(package_report.read_text()),result)
        return result


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--device',required=True)
    parser.add_argument('bundle',type=Path)
    parser.add_argument('--package-report',type=Path,help='Compare API 36 package state to packages.json')
    args = parser.parse_args()
    print(json.dumps(inspect(args.device,args.bundle,args.package_report),indent=2))
