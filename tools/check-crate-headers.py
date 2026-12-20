"""Inspect locked archives lacking a named licence text without extracting files to disk."""
import argparse
import subprocess
import json
import os
from pathlib import Path
import re
import tarfile
import tomllib
from importlib import import_module

native = import_module('android-inventory')
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--repositories', type=Path, help='Local bare repositories named by the full upstream commit')
parser.add_argument('--evidence', type=Path, help='New private folder for upstream root texts')
args = parser.parse_args()
if args.evidence:
    if not args.repositories:
        parser.error('Need --repositories to collect root texts')
    os.umask(0o077)
    args.evidence.mkdir(mode=0o700)


def compare_sources(vcs, files):
    rev = vcs['git']['sha1']
    folder = vcs['path_in_vcs']
    native.require(re.fullmatch('[a-f0-9]{40}',rev) and not vcs['git'].get('dirty'), 'Need a clean source revision')
    native.component(folder)
    def git(*command):
        return subprocess.check_output(['git','--no-replace-objects','-C',args.repositories/rev,*command])
    native.require(git('rev-parse',rev+'^{commit}').decode().strip() == rev, 'Wrong commit')
    matched, changed, missing = [], [], []
    tree = set(git('ls-tree','-r','--name-only',rev).decode().splitlines())
    for name, data in sorted(files.items()):
        path = folder+'/'+name
        if path not in tree:
            missing.append(name)
        elif git('cat-file','blob',rev+':'+path) != data:
            changed.append(name)
        else:
            matched.append(name)
    texts = {}
    for path in sorted(tree):
        if '/' not in path and native.NOTICE.search(path):
            data = git('cat-file','blob',rev+':'+path)
            texts[path] = native.digest(data)
            if args.evidence:
                (args.evidence/texts[path]).write_bytes(data)
    return dict(identical=len(matched),changed=changed,missing=missing,root_texts=texts)


cache = Path(os.environ.get('CARGO_HOME', Path.home()/'.cargo'))/'registry/cache'
inventory = json.loads((native.ROOT/'docs/evaluation/android/scan-components.json').read_text())
native.require(native.digest((native.APP/'Cargo.lock').read_bytes()) == inventory['rust']['lock_sha256'],
               'Refresh the component inventory for this lockfile')
results = []
for item in inventory['rust']['components']:
    if item['texts']:
        continue
    label = native.component(item['crate'])+'-'+native.component(item['version'])
    matches = [p for p in cache.glob('*/'+label+'.crate') if native.digest(p.read_bytes()) == item['sha256']]
    native.require(len(matches) == 1, 'Expected one matching archive for '+label)
    with tarfile.open(matches[0]) as archive:
        package = tomllib.loads(archive.extractfile(label+'/Cargo.toml').read().decode())['package']
        vcs = json.load(archive.extractfile(label+'/.cargo_vcs_info.json'))
        native.require(package['license'] == item['declared'], 'Declaration mismatch for '+label)
        hits = {}
        sources = {}
        count = 0
        for entry in archive:
            if not entry.isfile() or not entry.name.endswith(('.rs','.c','.h','.cpp','.sh','.py')):
                continue
            count += 1
            data = archive.extractfile(entry).read()
            sources[entry.name.removeprefix(label+'/')] = data
            lines = [i for i,line in enumerate(data.splitlines(),1)
                     if re.search(rb'copyright|\blicen[sc]e\b|SPDX|Mozilla Public|\(c\) [12]\d{3}',line,re.I)]
            if lines:
                hits[entry.name.removeprefix(label+'/')] = lines
        results.append(dict(crate=label,sha256=item['sha256'],declared=package['license'],
                            repository=package['repository'],vcs=vcs,files_scanned=count,matching_lines=hits))
        if args.repositories:
            results[-1]['upstream'] = compare_sources(vcs,sources)
print(json.dumps(results,indent=2))
