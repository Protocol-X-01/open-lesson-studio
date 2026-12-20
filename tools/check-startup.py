"""Measure the largest Linux Chromium renderer's RSS high-water mark in a fresh offline session."""
import argparse
import json
from pathlib import Path
import re
import shutil
from statistics import median
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('pages', nargs='+', type=Path)
parser.add_argument('--runs', type=int, default=5)
args = parser.parse_args()
if args.runs < 1:
    parser.error('Choose at least one run')


def measure(pw, path):
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    try:
        page = browser.new_page(offline=True, viewport={'width': 390, 'height': 844})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        session = browser.new_browser_cdp_session()
        page.goto(path.resolve().as_uri())
        page.wait_for_selector('#welcome-skip', timeout=10000)
        page.wait_for_timeout(1000)
        assert not errors, errors
        peaks = []
        for process in session.send('SystemInfo.getProcessInfo')['processInfo']:
            if process['type'] != 'renderer':
                continue
            status = Path('/proc', str(process['id']), 'status').read_text()
            peaks.append(int(re.search(r'^VmHWM:\s+(\d+) kB', status, re.M)[1]))
        return max(peaks)
    finally:
        browser.close()


with sync_playwright() as pw:
    samples = {path: [] for path in args.pages}
    for i in range(args.runs):
        for path in args.pages[::1 if i % 2 == 0 else -1]:
            samples[path].append(measure(pw, path))
    print(json.dumps([dict(page=path.name, peakKiB=values, medianKiB=median(values))
                      for path, values in samples.items()], indent=2))
