"""Index shared notice evidence for one frozen rehearsal without copying reviewer decisions."""
import argparse
from collections import Counter, defaultdict
import csv
from hashlib import sha256
from importlib import import_module
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from review_fingerprint import cell

audit = import_module('check-rights-decisions').audit
fingerprint = import_module('compare-rights-review').fingerprint
CREDITS = 'base/assets/credits/'


def build_index(report):
    packaged = defaultdict(list)
    for path, digest in sorted(report['packaged_texts'].items()):
        packaged[digest].append(path)

    components, mappings = [], []
    notice_references = defaultdict(set)
    pom_references = defaultdict(set)
    groups = Counter()
    archive_names = Counter(record['file'] for record in report['android']['components'] if record['sha256'])
    for kind, records in (('Maven', report['android']['components']), ('Rust crate', report['rust']['components'])):
        for record in records:
            group = kind
            if kind == 'Maven':
                group = 'Maven artifact' if record['sha256'] else 'Maven metadata'
                name = record['coordinate']
                declaration = record['parent'] or record
                terms = '; '.join(item['name'] for item in declaration['declarations'])
                declaration_paths = [record['pom_sha256']]
                if record['parent']:
                    declaration_paths.append(record['parent']['pom_sha256'])
            else:
                name = record['crate']+' '+record['version']
                terms = record['declared']
                declaration_paths = []

            evidence = Counter()
            for entry, digest in sorted(record['texts'].items()):
                archive = record.get('file')
                candidate = CREDITS+archive+'/'+entry if archive and archive_names[archive] == 1 else None
                paths = packaged.get(digest,[])
                if candidate in paths:
                    match = 'Same archive name and source entry'
                elif paths:
                    match = 'Same bytes at other bundle paths'
                else:
                    match = 'No exact match in indexed bundle texts'
                evidence[match] += 1
                mappings.append((group,name,entry,digest,match,
                                 candidate if candidate in paths else '',json.dumps(paths)))
                notice_references[digest].add((group,name))
            for digest in declaration_paths:
                pom_references[digest].add((group,name))

            if not record['texts']:
                queue = 'No collected licence or notice text'
            elif evidence['No exact match in indexed bundle texts']:
                queue = 'At least one source text without an exact bundle match'
            elif evidence['Same bytes at other bundle paths']:
                queue = 'At least one match needs component attribution checked'
            else:
                queue = 'All collected texts matched at named archive paths'
            groups[group,queue] += 1
            pom, parent = (declaration_paths+['',''])[:2]
            components.append((group,name,terms,record.get('file') or '',record['sha256'] or '',
                               ', '.join(record.get('targets',[])),pom,parent,len(record['texts']),queue))

    texts = []
    for digest in sorted(notice_references.keys() | pom_references.keys() | packaged.keys()):
        count = len(notice_references.get(digest,set()) | pom_references.get(digest,set()))
        texts.append((digest,count,json.dumps(packaged.get(digest,[]))))
    counts = Counter(row[4] for row in mappings)
    return components,mappings,texts,dict(
        components=len(components),
        source_notice_references=len(mappings),
        distinct_source_notice_digests=len(notice_references),
        shared_source_notice_digests=sum(len(components) > 1 for components in notice_references.values()),
        evidence_text_files=len(texts),
        bundle_notice_paths=sum(map(len,packaged.values())),
        notice_matches=dict(sorted(counts.items())),
        component_queues=[dict(group=group,queue=queue,count=count)
                          for (group,queue),count in sorted(groups.items())],
    )


def write_csv(path, columns, rows):
    with path.open('w',encoding='utf-8',newline='') as stream:
        writer = csv.writer(stream)
        writer.writerow(columns)
        for row in rows:
            writer.writerow(cell(str(value)) for value in row)


def prepare(folder, expected_summary, rehearsal, output):
    if output.exists() or output.is_symlink():
        raise ValueError('Choose a new evidence directory.')
    source_report = folder/'components.json'
    report_bytes = source_report.read_bytes()
    result = audit(folder, expected_summary, rehearsal)
    if source_report.read_bytes() != report_bytes:
        raise ValueError('Component evidence changed during verification.')
    report = json.loads(report_bytes)
    with ZipFile(rehearsal/'classroom-unsigned.aab') as archive:
        for path, digest in report['packaged_texts'].items():
            if sha256(archive.read(path)).hexdigest() != digest:
                raise ValueError('Bundle text differs from the component evidence: '+path)
    components,mappings,texts,summary = build_index(report)
    summary.update(revision=result['revision'], bundle_sha256=result['bundle_sha256'],
                   inventory_sha256=result['inventory_sha256'], pending_rows=result['pending_rows'])

    # Validate all copied bytes before publishing the evidence directory.
    with TemporaryDirectory(dir=output.parent,prefix='.component-evidence-') as temporary:
        staging = Path(temporary)/'packet'
        staging.mkdir(mode=0o700)
        source_texts = staging/'source-texts'
        source_texts.mkdir(mode=0o700)
        for digest,_,_ in texts:
            file = folder/'source-texts'/fingerprint(digest)
            data = file.read_bytes()
            if sha256(data).hexdigest() != digest:
                raise ValueError('Evidence text is missing or differs from its digest: '+digest)
            (source_texts/digest).write_bytes(data)
        write_csv(staging/'components.csv', ('Group','Component','Declared terms','Input archive name',
                  'Input archive SHA-256','Rust targets','POM SHA-256','Parent POM SHA-256',
                  'Collected notice paths','Evidence queue'),components)
        write_csv(staging/'component-texts.csv', ('Group','Component','Source entry','Text SHA-256',
                  'Bundle match','Named bundle path','All bundle paths with the same bytes'),mappings)
        write_csv(staging/'text-index.csv', ('Text SHA-256','Components referencing this text',
                  'Bundle paths with the same bytes'),texts)
        (staging/'summary.json').write_text(json.dumps(summary,indent=2)+'\n',encoding='utf-8')
        # Reserve the final name so a parallel run cannot overwrite another packet.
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
    args = parser.parse_args()
    try:
        result = prepare(args.review,args.expected_summary,args.rehearsal,args.output)
    except (OSError,ValueError,KeyError,TypeError,csv.Error) as error:
        parser.error(str(error))
    print(json.dumps(result,indent=2))


if __name__ == '__main__':
    main()
