"""Compare two unsigned Android output trees, including all archive metadata and payloads."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

ARTIFACTS = (
    'rehearsal/classroom-unsigned.aab',
    'apk/universal/release/app-universal-release-unsigned.apk',
)


def digest(stream):
    return hashlib.file_digest(stream, 'sha256').hexdigest()


def entries(path):
    with ZipFile(path) as archive:
        result = {}
        for entry in archive.infolist():
            if entry.filename in result:
                raise ValueError(f'Duplicate entry in {path}: {entry.filename}')
            with archive.open(entry) as stream:
                result[entry.filename] = digest(stream)
    return result


def compare(left, right):
    with left.open('rb') as a, right.open('rb') as b:
        first, second = digest(a), digest(b)
    report = dict(reference=first, rebuild=second, identical=first == second)
    if first != second:
        before, after = entries(left), entries(right)
        report.update(only_reference=sorted(before.keys() - after.keys()),
                      only_rebuild=sorted(after.keys() - before.keys()),
                      changed=sorted(k for k in before.keys() & after.keys() if before[k] != after[k]))
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference',type=Path,help='Reference Gradle app/build/outputs directory')
    parser.add_argument('rebuild',type=Path,help='Fresh Gradle app/build/outputs directory')
    args = parser.parse_args()
    report = {}
    for name in ARTIFACTS:
        a, b = args.reference/name, args.rebuild/name
        if a.samefile(b):
            parser.error(f'Identical input file for {name}')
        report[name] = compare(a,b)
    print(json.dumps(report,indent=2))
    if not all(item['identical'] for item in report.values()):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
