"""Compare two private review inventories without copying decisions or reviewer data."""
import argparse
from collections import Counter
import csv
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path
import re
from review_fingerprint import IDENTITY_COLUMNS, inventory_digest


def fingerprint(value):
    if not isinstance(value,str) or not re.fullmatch('[a-f0-9]{64}',value):
        raise ValueError('Expected a SHA-256 digest')
    return value


def read_inventory(folder, expected=None, *, csv_text=None):
    summary = json.loads((folder/'summary.json').read_bytes())
    components = json.loads((folder/'components.json').read_bytes())
    distribution = components.get('distribution')
    browser = isinstance(distribution,dict) and distribution.get('scope') == 'browser'
    bundle = components['bundle_sha256']
    if browser and bundle is not None:
        raise ValueError('Component inventory and summary refer to different builds')
    if summary['bundle_sha256'] != (None if browser else fingerprint(bundle)):
        raise ValueError('Component inventory and summary refer to different builds')
    if components.get('distribution') != summary.get('distribution'):
        raise ValueError('Download evidence differs from the summary')
    items = {}
    if csv_text is None:
        csv_text = (folder/'review.csv').read_bytes().decode('utf-8-sig')
    with StringIO(csv_text,newline='') as stream:
        rows = csv.reader(stream)
        if tuple(next(rows,[])[:4]) != IDENTITY_COLUMNS:
            raise ValueError('Expected the original inventory columns')
        for row in rows:
            if len(row)<4 or not row[0] or not row[1]:
                raise ValueError('Incomplete inventory row')
            group,source,label,key = row[:4]
            if (group,source) in items:
                raise ValueError('Duplicate inventory row')
            items[group,source] = (label,fingerprint(key))
    if len(items)!=summary['total'] or Counter(g for g,_ in items)!=summary['rows']:
        raise ValueError('Inventory row counts changed')
    texts = set()
    for path in (folder/'source-texts').iterdir():
        if path.is_symlink() or not path.is_file() or fingerprint(path.name)!=sha256(path.read_bytes()).hexdigest():
            raise ValueError('Source text does not match its digest')
        texts.add(path.name)
    if len(texts)!=summary['source_files']:
        raise ValueError('Source text count changed')
    identity = dict(bundle=bundle,html=fingerprint(summary['html_sha256']))
    if 'inventory_sha256' in summary:
        rows = [(*key,*value) for key,value in items.items()]
        actual = inventory_digest(identity['html'],components,rows,texts)
        if actual != fingerprint(summary['inventory_sha256']):
            raise ValueError('Review inventory differs from the prepared evidence')
        identity['inventory_sha256'] = actual
    else:
        identity['inventory_sha256'] = None  # legacy inventory, count checks only
    if expected is not None:
        pinned = json.loads(expected.read_bytes()) if isinstance(expected,Path) else expected
        if pinned.get('distribution') != summary.get('distribution'):
            raise ValueError('Download evidence differs from the expected summary')
        expected_bundle = pinned['bundle_sha256'] if browser else fingerprint(pinned['bundle_sha256'])
        if (bundle != expected_bundle or
                any(identity[name]!=fingerprint(pinned.get(field)) for name,field in (
                    ('html','html_sha256'),('inventory_sha256','inventory_sha256')))):
            raise ValueError('Review inventory does not match the expected summary')
    return identity,items,texts


def compare(before,after,expected=None):
    old,previous,older = read_inventory(before)
    new,current,newer = read_inventory(after,expected)
    groups = {}
    for key in sorted(previous.keys() | current.keys()):
        counts = groups.setdefault(key[0],dict(added=0,removed=0,changed=0,same=0))
        status = ('added' if key not in previous else 'removed' if key not in current else
                  'changed' if previous[key]!=current[key] else 'same')
        counts[status] += 1
    return dict(before=old,after=new,groups=groups,
                source_texts=dict(added=len(newer-older),removed=len(older-newer),same=len(older & newer)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('before',type=Path)
    parser.add_argument('after',type=Path)
    parser.add_argument('--expected-summary',type=Path,help='Require the new inventory to match a separately retained summary')
    args = parser.parse_args()
    print(json.dumps(compare(args.before,args.after,args.expected_summary),indent=2))
