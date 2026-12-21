"""Check whether an exact classroom distribution has complete recorded rights decisions."""
import argparse
from collections import Counter, defaultdict
import csv
from datetime import date
from hashlib import file_digest
from importlib import import_module
from io import StringIO
import json
from pathlib import Path
import re

from review_fingerprint import IDENTITY_COLUMNS, REVIEW_COLUMNS

read_inventory = import_module('compare-rights-review').read_inventory
BROWSER_ARTIFACTS = ('Open-Lesson-Studio-offline.zip', 'Spoken-Classroom.zip')
ARTIFACTS = ('classroom-unsigned.aab', 'app-universal-release-unsigned.apk', *BROWSER_ARTIFACTS)
STATUSES = ('Unreviewed', 'In review', 'Blocked', 'Approved')


def audit(folder, expected, rehearsal, *, browser=False):
    if expected.samefile(folder/'summary.json'):
        raise ValueError('Use a separately retained review summary.')
    csv_text = (folder/'review.csv').read_bytes().decode('utf-8-sig')
    pinned = json.loads(expected.read_bytes())
    identity, items, _ = read_inventory(folder, pinned, csv_text=csv_text)
    if not items:
        raise ValueError('The retained inventory contains no review items.')
    distribution = pinned.get('distribution')
    artifacts = BROWSER_ARTIFACTS if browser else ARTIFACTS
    if (not isinstance(distribution, dict) or
            not re.fullmatch(r'[0-9a-f]{40}', distribution.get('revision') or '') or
            set(distribution.get('sha256') or {}) != set(artifacts) or
            distribution.get('scope') != ('browser' if browser else None)):
        raise ValueError('The retained summary must identify the selected distribution scope, its files and source revision.')
    if not browser and distribution['sha256'][ARTIFACTS[0]] != identity['bundle']:
        raise ValueError('The retained bundle hashes disagree.')
    for name in artifacts:
        with (rehearsal/name).open('rb') as stream:
            if file_digest(stream, 'sha256').hexdigest() != distribution['sha256'][name]:
                raise ValueError(f'Frozen file differs from the retained summary: {name}')

    groups = defaultdict(Counter)
    missing = Counter()
    with StringIO(csv_text, newline='') as stream:
        rows = csv.DictReader(stream, strict=True)
        if tuple(rows.fieldnames or ()) != IDENTITY_COLUMNS + REVIEW_COLUMNS:
            raise ValueError('Use the unmodified rights review columns.')
        for row in rows:
            if None in row or None in row.values():
                raise ValueError(f'Row {rows.line_num}: wrong number of columns.')
            status = row['Status'].strip()
            if status not in STATUSES:
                raise ValueError(f'Row {rows.line_num}: unknown rights status.')
            if status == 'Approved':
                gaps = [column for column in REVIEW_COLUMNS[1:] if not row[column].strip()]
                if 'Date' not in gaps:
                    try:
                        value = row['Date'].strip()
                        if date.fromisoformat(value).isoformat() != value:
                            gaps.append('Date')
                    except ValueError:
                        gaps.append('Date')
                if gaps:
                    missing.update(gaps)
                    status = 'Incomplete approval'
            groups[row['Group']][status] += 1

    totals = sum(groups.values(), Counter())
    pending = sum(totals.values()) - totals['Approved']
    return {
        'scope': 'browser' if browser else 'android rehearsal',
        'revision': distribution['revision'],
        'bundle_sha256': identity['bundle'],
        'inventory_sha256': identity['inventory_sha256'],
        'all_decisions_recorded': pending == 0,
        'pending_rows': pending,
        'counts': dict(totals),
        'groups': dict(sorted(groups.items())),
        'missing_or_invalid_approval_fields': dict(missing),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('review', type=Path, help='Private reviewed inventory directory')
    parser.add_argument('expected_summary', type=Path, help='Separately retained inventory summary')
    parser.add_argument('rehearsal', type=Path, help='Directory containing the frozen distribution files')
    parser.add_argument('--browser',action='store_true',help='Check decisions for the two browser ZIPs')
    args = parser.parse_args()
    try:
        result = audit(args.review, args.expected_summary, args.rehearsal, browser=args.browser)
    except (OSError, ValueError, KeyError, TypeError, csv.Error) as error:
        parser.error(str(error))
    print(json.dumps(result, indent=2))
    return 0 if result['all_decisions_recorded'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
