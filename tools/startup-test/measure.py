"""Compare renderer RSS high-water marks on an isolated API 36 emulator."""
import argparse
import json
import re
from statistics import median
from subprocess import check_output
from time import sleep, monotonic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('serial')
args = parser.parse_args()
app = 'org.openlessonstudio.startupcheck'
if not re.fullmatch('emulator-[0-9]+', args.serial):
    parser.error('Use the disposable OLSStartup emulator')


def adb(*args_):
    return check_output(['adb', '-s', args.serial, *args_], timeout=30, text=True).strip()


def shell(command):
    return adb('shell', command)


def renderers():
    return re.findall(r'^\s*(\d+)\s+com\.google\.android\.webview:sandboxed_process',
                      shell('ps -A -o PID,NAME'), re.M)


def peak(pid):
    return int(re.search(r'VmHWM:\s+(\d+) kB', shell(f'grep VmHWM /proc/{pid}/status'))[1])


def measure(version):
    shell(f'am force-stop {app}')
    sleep(1)
    if renderers():
        raise RuntimeError('Another WebView is active')
    flag = 'true' if version == 'before' else 'false'
    start = shell(f'am start -W -n {app}/.Startup --ez baseline {flag}')
    if 'LaunchState: COLD' not in start:
        raise RuntimeError(start)
    pid = shell('pidof ' + app)
    if not pid.isdigit():
        raise RuntimeError('Startup app missing')
    deadline = monotonic() + 25
    while version + ' ready=true' not in adb('logcat','-d','--pid='+pid,'-v','raw','-s','OLSStartup:I'):
        if monotonic() > deadline:
            raise RuntimeError('Welcome did not load')
        sleep(.4)
    sleep(1)
    if app + '/' not in shell('dumpsys window | grep mCurrentFocus'):
        raise RuntimeError('Startup app lost focus')
    renderer, = renderers()
    return dict(page=version, rendererKiB=peak(renderer), activityKiB=peak(pid))


if (adb('emu','avd','name').splitlines()[0] != 'OLSStartup' or
        shell('getprop ro.kernel.qemu') != '1' or shell('getconf PAGE_SIZE') != '16384' or
        shell('cmd connectivity airplane-mode') != 'enabled' or shell('settings get global wifi_on') != '0'):
    parser.error('Use the offline 16 KB OLSStartup emulator')
samples = []
for i in range(5):
    for version in ('before','after')[::1 if i % 2 == 0 else -1]:
        result = measure(version)
        print(json.dumps(result), flush=True)
        samples.append(result)
for version in ('before','after'):
    print(json.dumps(dict(page=version, medianRendererKiB=median(
        row['rendererKiB'] for row in samples if row['page'] == version))))
