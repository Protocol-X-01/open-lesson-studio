"""Compare exact browser downloads with a retained private rights inventory."""
import argparse
from collections import Counter, defaultdict
import csv
from hashlib import file_digest
from importlib import import_module
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

review = import_module('prepare-rights-review')
read_inventory = import_module('compare-rights-review').read_inventory
NATIVE_GROUPS = {'Maven artifact', 'Maven metadata', 'Rust crate', 'launcher', 'store'}


def browser_delta(review_folder, expected_summary, rehearsal_folder, *, current_downloads=None):
    review.require(not expected_summary.samefile(review_folder/'summary.json'),
                   'Use a separately retained review summary')
    pinned = json.loads(expected_summary.read_bytes())
    identity, before, _ = read_inventory(review_folder, pinned)
    baseline = pinned['distribution']
    for name in review.rehearsal.BROWSER:
        with (rehearsal_folder/name).open('rb') as stream:
            review.require(file_digest(stream, 'sha256').hexdigest() == baseline['sha256'][name],
                           'Baseline browser download differs from its retained summary: '+name)

    revision = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=review.ROOT, text=True).strip()
    clean = subprocess.run(['git', 'diff', '--quiet', revision, '--'], cwd=review.ROOT)
    review.require(clean.returncode == 0, 'Use a clean checkout of the browser revision being compared')
    page = review.verified_page()
    items = list(review.classroom_items(include_android=False))
    if current_downloads is None:
        with TemporaryDirectory() as work:
            folder = Path(work)
            review.rehearsal.build_browser_downloads(revision,folder)
            downloads = review.browser_distribution(folder,revision,page,items)
    else:
        downloads = review.browser_distribution(current_downloads,revision,page,items)
    after = {(group, review.cell(name)): (review.cell(label), key) for group, name, label, key in items}
    review.require(len(after) == len(items), 'Duplicate current browser review row')

    groups = defaultdict(Counter)
    changes = []
    for group, name in sorted(before.keys() | after.keys()):
        if group in NATIVE_GROUPS:
            continue
        key = group, name
        old, new = before.get(key), after.get(key)
        status = 'added' if old is None else 'removed' if new is None else 'changed' if old != new else 'same'
        groups[group][status] += 1
        if status != 'same':
            changes.append(dict(group=group, source=name, status=status))
    return dict(
        scope='Browser downloads only. This comparison records no rights decisions.',
        baseline=dict(revision=baseline['revision'], inventory_sha256=identity['inventory_sha256']),
        current=dict(revision=revision, html_sha256=review.digest(page), sha256=downloads),
        totals=dict(sum(groups.values(), Counter())),
        groups={group: dict(counts) for group, counts in sorted(groups.items())},
        changes=changes,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('review_folder', type=Path)
    parser.add_argument('expected_summary', type=Path)
    parser.add_argument('rehearsal_folder', type=Path)
    parser.add_argument('--current-downloads', type=Path,
                        help='Verify the two retained browser ZIPs instead of rebuilding them')
    args = parser.parse_args()
    try:
        result = browser_delta(args.review_folder, args.expected_summary, args.rehearsal_folder,
                               current_downloads=args.current_downloads)
    except (OSError, ValueError, KeyError, TypeError, csv.Error, subprocess.CalledProcessError) as error:
        parser.error(str(error))
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
