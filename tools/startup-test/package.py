"""Measure the installed classroom on a dedicated offline 16 KB Android emulator."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from time import monotonic, sleep

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('serial')
parser.add_argument('rehearsal', type=Path, help='Directory containing classroom-unsigned.aab and packages.json')
parser.add_argument('--runs', type=int, default=5)
args = parser.parse_args()
if not re.fullmatch(r'emulator-\d+', args.serial) or args.runs < 1:
    parser.error('Use the disposable OLSLaunch emulator and a positive run count')
app = 'org.openlessonstudio.classroom'


def adb(*parts):
    return subprocess.check_output(['adb','-s',args.serial,*parts],text=True,timeout=40).strip()


def shell(command):
    return adb('shell',command)


def check_device():
    if (adb('emu','avd','name').splitlines()[0] != 'OLSLaunch' or
            shell('getprop ro.kernel.qemu') != '1' or shell('getconf PAGE_SIZE') != '16384' or
            shell('cmd connectivity airplane-mode') != 'enabled' or shell('settings get global wifi_on') != '0'):
        parser.error('Use the offline 16 KB OLSLaunch emulator')


def renderers():
    return re.findall(r'^\s*(\d+)\s+com\.google\.android\.webview:sandboxed_process',
                      shell('ps -A -o PID,NAME'), re.M)


def peak(pid):
    return int(re.search(r'VmHWM:\s+(\d+) kB',shell(f'grep VmHWM /proc/{pid}/status'))[1])


def visible(node):
    if not node.get('off-screen'):
        yield node
        for child in node.get('children',node.get('content',[])):
            yield from visible(child)


def welcome():
    with TemporaryDirectory() as directory:
        dest = Path(directory)/'layout.json'
        subprocess.run(['android','--sdk='+os.environ['ANDROID_HOME'],'layout','--no-idle',
                        '--device='+args.serial,'-o',dest],check=True,timeout=30,stdout=subprocess.DEVNULL)
        windows = json.loads(dest.read_text())
    return any(node.get('resource-id') == 'welcome-skip'
               for window in windows if window.get('package') == app and window.get('focused')
               for node in visible(window))


def exit_reason(pid):
    history = shell('dumpsys activity exit-info '+app)
    for section in history.split('ApplicationExitInfo #'):
        if f' pid={pid} ' in section:
            match = re.search(r'reason=\d+ \(([A-Z_]+)\)',section)
            if match:
                return match[1]
    return 'unknown'


def measure():
    check_device()
    shell(f'am force-stop {app}')
    sleep(1)
    if renderers():
        raise RuntimeError('Another WebView is active')
    available = int(re.search(r'MemAvailable:\s+(\d+) kB',shell('cat /proc/meminfo'))[1])
    start = shell(f'am start -W -n {app}/.MainActivity')
    if 'LaunchState: COLD' not in start:
        raise RuntimeError(start)
    pid = shell('pidof '+app+' || true')
    if not pid:
        return dict(availableBeforeKiB=available, failed=True, activityExit='missing after launch')
    if not pid.isdigit():
        raise RuntimeError('Activity process missing')
    deadline = monotonic()+40
    renderer = None
    while True:
        active = renderers()
        if len(active) == 1:
            renderer = active[0]
        if shell('pidof '+app+' || true') != pid:
            break
        if welcome():
            sleep(1)
            break
        if monotonic() > deadline:
            raise RuntimeError('Welcome unavailable')
        sleep(.5)
    if shell('pidof '+app+' || true') != pid:
        return dict(availableBeforeKiB=available, failed=True, activityExit=exit_reason(pid),
                    rendererExit=exit_reason(renderer) if renderer else 'unknown')
    if app+'/' not in shell('dumpsys window | grep mCurrentFocus'):
        raise RuntimeError('Classroom lost focus')
    renderer, = renderers()
    return dict(availableBeforeKiB=available, rendererKiB=peak(renderer), activityKiB=peak(pid))


check_device()
bundle = args.rehearsal/'classroom-unsigned.aab'
installed = json.loads(subprocess.check_output([
    'python3',Path(__file__).resolve().parents[1]/'check-installed-splits.py','--device',args.serial,
    '--package-report',args.rehearsal/'packages.json',bundle],text=True))
print(json.dumps(dict(bundle=installed['bundle_sha256'],
                      webview=shell('dumpsys webviewupdate | grep "Current WebView package"'),
                      memory=shell('grep MemTotal /proc/meminfo'))),flush=True)
failures = 0
for _ in range(args.runs):
    sample = measure()
    print(json.dumps(sample),flush=True)
    failures += int(sample.get('failed', False))
if failures:
    raise SystemExit(f'{failures} classroom exits during {args.runs} starts')
