"""Create a private audio-to-written-source cross-reference for a frozen rehearsal."""
import argparse
from collections import Counter, defaultdict
import csv
from importlib import import_module
import json
from pathlib import Path
import subprocess
import tarfile
from tempfile import TemporaryDirectory

from review_fingerprint import cell

audit = import_module('check-rights-decisions').audit
read_inventory = import_module('compare-rights-review').read_inventory
ROOT = Path(__file__).resolve().parents[1]
AUDIO_GROUPS = {'tracks', 'embedded', 'card'}


def link_audio(items, links):
    """Join by immutable inventory keys and reject missing or changed audio."""
    rows, seen = [], set()
    source_uses = defaultdict(Counter)
    clip_uses = defaultdict(list)
    links = [tuple(link) for link in links]
    for (group, source), (label, digest) in items.items():
        if group == 'card':
            locale = source.split('#', 1)[1].split('/', 1)[0]
            links.append((group, source, digest, 'Flashcard word', '', locale, '',
                          'classroom source', 'flashcards.js'))
    for group, source, digest, kind, teacher, locale, words, parent_group, parent in sorted(links):
        key = group, source
        if group not in AUDIO_GROUPS or key in seen or items.get(key, ('', ''))[1] != digest:
            raise ValueError('Audio link differs from the frozen inventory: '+source)
        label = items[key][0]
        parent_key = parent_group, parent
        if parent_key not in items:
            raise ValueError('Written source is missing from the frozen inventory: '+parent)
        parent_label, parent_digest = items[parent_key]
        rows.append((group,source,label,digest,kind,teacher,locale,words,
                     parent_group,parent,parent_label,parent_digest))
        seen.add(key)
        source_uses[parent_key][group] += 1
        clip_uses[digest].append((group,source,parent_group,parent))
    if seen != {key for key in items if key[0] in AUDIO_GROUPS}:
        raise ValueError('Some frozen audio recordings have no written-source link.')
    sources = [(*key,*items[key],uses['tracks'],uses['embedded'],uses['card'])
               for key,uses in sorted(source_uses.items())]
    shared = [(digest,len(uses),*use) for digest,uses in sorted(clip_uses.items())
              if len(uses) > 1 for use in uses]
    return rows,sources,shared


def write_csv(path, fields, rows):
    with path.open('w',encoding='utf-8',newline='') as stream:
        writer = csv.writer(stream)
        writer.writerow(fields)
        writer.writerows(tuple(cell(str(value)) for value in row) for row in rows)


def prepare(review, expected_summary, rehearsal, output, *, browser=False):
    if output.exists() or output.is_symlink() or output.resolve().is_relative_to(ROOT):
        raise ValueError('Choose a new private evidence directory outside the repository.')
    pinned = json.loads(expected_summary.read_bytes())
    audit_result = audit(review,expected_summary,rehearsal,browser=browser)
    if (pinned['distribution']['revision'] != audit_result['revision'] or
            pinned['inventory_sha256'] != audit_result['inventory_sha256']):
        raise ValueError('Retained review evidence changed during verification.')
    _, items, _ = read_inventory(review,pinned)
    with TemporaryDirectory(dir=output.parent,prefix='.audio-rights-') as temporary:
        work = Path(temporary)
        checkout = work/'source'
        checkout.mkdir()
        revision = audit_result['revision']
        with subprocess.Popen(['git','archive',revision],cwd=ROOT,stdout=subprocess.PIPE) as process:
            with tarfile.open(fileobj=process.stdout,mode='r|') as archive:
                archive.extractall(checkout,filter='data')
            if process.wait():
                raise ValueError('Could not export the frozen source.')
        links = json.loads(subprocess.check_output(
            ['node',ROOT/'tools/audio-review-locators.mjs',checkout],cwd=ROOT))
        rows,sources,shared = link_audio(items,links)
        staging = work/'packet'
        staging.mkdir(mode=0o700)
        write_csv(staging/'audio-to-source.csv',
                  ('Audio group','Audio source','Inventory label','Audio SHA-256','Use','Expected teacher',
                   'Expected locale or card locale','Current script SHA-256','Written group','Written source',
                   'Written label','Written SHA-256'),rows)
        write_csv(staging/'source-to-audio.csv',
                  ('Written group','Written source','Written label','Written SHA-256','Lesson tracks',
                   'Embedded clips','Flashcard clips'),sources)
        write_csv(staging/'shared-audio.csv',
                  ('Audio SHA-256','Use count','Audio group','Audio source','Written group','Written source'),shared)
        summary = {
            'scope':'Written-source linkage for the frozen files. No decisions or render provenance inferred.',
            'revision':revision,
            'inventory_sha256':audit_result['inventory_sha256'],
            'downloads_sha256':pinned['distribution']['sha256'],
            'audio_rows':len(rows),
            'audio_by_group':dict(sorted(Counter(row[0] for row in rows).items())),
            'written_source_rows':len(sources),
            'audio_without_inventory_locale':sum(not row[6] for row in rows),
            'shared_audio_digests':len({row[0] for row in shared}),
        }
        (staging/'summary.json').write_text(json.dumps(summary,indent=2)+'\n',encoding='utf-8')
        output.mkdir(mode=0o700)
        try:
            staging.replace(output)
        except OSError:
            output.rmdir()
            raise
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('review',type=Path)
    parser.add_argument('expected_summary',type=Path)
    parser.add_argument('rehearsal',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--browser',action='store_true',help='Use the exact two browser ZIPs')
    args = parser.parse_args()
    try:
        result = prepare(args.review,args.expected_summary,args.rehearsal,args.output,browser=args.browser)
    except (OSError,ValueError,KeyError,TypeError,csv.Error,tarfile.TarError,subprocess.CalledProcessError) as error:
        parser.error(str(error))
    print(json.dumps(result,indent=2))


if __name__ == '__main__':
    main()
