"""Build a private rights worksheet for an exact classroom distribution."""
import argparse
from base64 import b64decode
from collections import Counter
import csv
from importlib import import_module
import json
import os
from pathlib import Path
import re
import subprocess
import spoken_package as spoken
from tempfile import TemporaryDirectory
from review_fingerprint import IDENTITY_COLUMNS, REVIEW_COLUMNS, cell, inventory_digest

rehearsal = import_module('assemble-rehearsal')
native = import_module('android-inventory')
ROOT, digest, require = native.ROOT, native.digest, native.require


def encoded(item):
    return json.dumps(item, sort_keys=True, ensure_ascii=False, separators=(',',':')).encode()


def classroom_items(*, include_android=True):
    # Review teaching prompts, illustrations and examples embedded in the
    # classroom scripts as well as the separate course and media collections.
    sources = json.loads(subprocess.check_output([
        'node','--input-type=module','-e',
        "import {classroomSources} from './build.mjs'; console.log(JSON.stringify(classroomSources));"
    ], cwd=ROOT))
    for label,path in sources.items():
        yield 'classroom source', path, label, digest((ROOT/path).read_bytes())
    for teacher,intro in json.loads((ROOT/'teacher-introductions.json').read_bytes()).items():
        yield 'teacher introduction', 'teacher-introductions.json#'+teacher, teacher, digest(encoded(intro))
    # Hash the complete lesson, including discussion and review tasks, together
    # with its course context. Preserve the source path and JSON array index.
    for path in sorted((ROOT/'courses').glob('*.json')):
        for i,course in enumerate(json.loads(path.read_bytes())):
            lessons = course.pop('lessons')
            for j,lesson in enumerate(lessons):
                yield 'course', f'{path.relative_to(ROOT)}#{i}/lessons/{j}', lesson['title'], digest(encoded([course,lesson]))
    for path in sorted((ROOT/'curriculum').glob('*.json')):
        for i,lesson in enumerate(json.loads(path.read_bytes())):
            yield 'guided', f'{path.relative_to(ROOT)}#{i}', lesson['title'], digest(encoded(lesson))
    for book in json.loads((ROOT/'books.json').read_bytes()):
        for locale,edition in book['editions'].items():
            yield 'reading', f"books.json#{book['id']}/{locale}", edition['title'], digest(encoded(edition))
    media = json.loads((ROOT/'docs/evaluation/media-index.json').read_bytes())
    for section,folder in [('tracks','lesson-voices/'),('embedded','')]:
        for name,item in media[section].items():
            path = 'assets/'+folder+name+('.mp3' if folder else '')
            yield section, path, item['teacher'], item['sha256']
    clips = json.loads(re.search(r'const studioFirstCardAudio = (\{.*\});',
                                 (ROOT/'first-card-audio.js').read_text(),re.S)[1])
    for language,items in clips.items():
        for word,data in items.items():
            yield 'card', f'first-card-audio.js#{language}/{word}', word, digest(b64decode(data,validate=True))
    for path,key in media['artwork'].items():
        yield 'art',path,'',key
    if include_android:
        for group,pattern in [('launcher','app/src-tauri/gen/android/app/src/main/res/*/*.png'),
                              ('store','store/play/**/*.png')]:
            for path in sorted(ROOT.glob(pattern)):
                yield group, str(path.relative_to(ROOT)), '', digest(path.read_bytes())


def components(report):
    for record in report['android']['components']:
        source = record['parent'] or record
        names = ', '.join(x['name'] for x in source['declarations'])
        if record['parent']:
            names += ' (parent POM)'
        kind = 'Maven artifact' if record['sha256'] else 'Maven metadata'
        yield kind,record['coordinate'],names,record['sha256'] or record['pom_sha256']
    for record in report['rust']['components']:
        yield 'Rust crate',record['crate']+' '+record['version'],record['declared'],record['sha256']


def distribution(folder, packages, page, items):
    # Bind the review to all four frozen files, including the two launchers
    # generated in spoken_package.py and the renamed quick start guide.
    manifest = (folder/'REHEARSAL.txt').read_text()
    match = re.search(r'^Source revision ([0-9a-f]{40})$', manifest, re.M)
    require(match is not None, 'Missing source revision')
    revision = match[1]
    require(rehearsal.archived(revision, 'index.html') == page, 'Different source classroom')
    hashes = {}
    for path in rehearsal.ANDROID:
        package = packages[(rehearsal.OUTPUTS/path).as_posix()]
        name = Path(path).name
        hashes[name] = rehearsal.digest(folder/name)
        require(hashes[name] == package['sha256'], 'Different Android file '+name)
        require(set(package['embedded']) == set(native.TARGETS) and all(
            entry['html_sha256'] == digest(page) for entry in package['embedded'].values()),
            'Different Android classroom '+name)
    hashes.update(browser_distribution(folder, revision, page, items, loose_notices=True))
    return dict(revision=revision,sha256=hashes)


def browser_distribution(folder, revision, page, items, *, loose_notices=False):
    """Verify both browser ZIPs and add package-only source rows to the inventory."""
    hashes = {}
    runtime = spoken.runtime_files()
    credits = ('LICENSE', 'NOTICE', 'MEDIA-NOTICES.txt')
    if loose_notices:
        for name in credits:
            require((folder/name).read_bytes() == runtime[name], 'Different notice '+name)
    tracks = {name:key for group,name,_,key in items if group == 'tracks'}
    require({name:digest(data) for name,data in runtime.items() if name.endswith('.mp3')} == tracks,
            'Recording inventory differs from downloads')
    for name,html in rehearsal.BROWSER.items():
        path = folder/name
        files = runtime if html == 'index.html' else {key:runtime[key] for key in (*credits,*tracks)}
        spoken.verify_archive(path, {html:page, **files})
        hashes[name] = rehearsal.digest(path)
    for name, matches in rehearsal.check_browser_downloads(revision, folder).items():
        require(matches, 'Different archive from source revision '+name)
    sources = {name:key for group,name,_,key in items if group == 'classroom source'}
    origins = {'START HERE.txt':'docs/spoken-quickstart.txt',
               'Start classroom.command':'tools/spoken_package.py (Unix)',
               'Start classroom.cmd':'tools/spoken_package.py (Windows)'}
    for name,data in runtime.items():
        if name in tracks or sources.get(name) == digest(data):
            continue
        group = 'download notice' if name in credits else 'spoken download'
        items.append((group,name,origins.get(name,name),digest(data)))
    return hashes


def verified_page():
    # Verify the actual built classroom, including inline images and audio.
    page = (ROOT/'index.html').read_bytes()
    subprocess.run(['node','--input-type=module','-e',
        "import {buildPage} from './build.mjs'; import {readFile} from 'node:fs/promises';"
        "if (await buildPage() !== await readFile('index.html','utf8')) throw Error('Rebuild index.html');"],
        cwd=ROOT,check=True)
    return page


def prepare(bundle, folder):
    report, files = native.inventory(bundle, Path(os.environ.get('GRADLE_USER_HOME',Path.home()/'.gradle')),
                                     Path(os.environ.get('CARGO_HOME',Path.home()/'.cargo')))
    page = verified_page()
    packages = json.loads((bundle.parent/'packages.json').read_bytes())
    package = packages['app/src-tauri/gen/android/app/build/outputs/rehearsal/classroom-unsigned.aab']
    require(report['bundle_sha256']==package['sha256'], 'Mismatched rehearsal bundle')
    require(set(package['embedded'])==set(native.TARGETS),'Unexpected ABI set')
    for abi,item in package['embedded'].items():
        require(item['html_sha256']==digest(page) and item['library_sha256']==report['rust']['native'][abi],
                'Rehearsal does not contain this classroom')
    items = list(classroom_items())
    report['distribution'] = distribution(bundle.parent, packages, page, items)
    return write_review(folder, page, report, [*items, *components(report)], files)


def prepare_browser(downloads, folder):
    revision = subprocess.check_output(['git','rev-parse','HEAD'], cwd=ROOT, text=True).strip()
    require(subprocess.run(['git','diff','--quiet',revision,'--'], cwd=ROOT).returncode == 0,
            'Use a clean checkout of the browser revision being reviewed')
    page = verified_page()
    require(rehearsal.archived(revision,'index.html') == page, 'Different source classroom')
    items = list(classroom_items(include_android=False))
    hashes = browser_distribution(downloads,revision,page,items)
    report = dict(bundle_sha256=None, distribution=dict(scope='browser',revision=revision,sha256=hashes))
    return write_review(folder, page, report, items, {})


def write_review(folder, page, report, items, files):
    folder.mkdir(mode=0o700)
    texts = folder/'source-texts'
    texts.mkdir(mode=0o700)
    for key,data in files.items():
        (texts/key).write_bytes(data)
    (folder/'components.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    counts = Counter()
    seen = set()
    rows = []
    with (folder/'review.csv').open('w',newline='',encoding='utf-8') as out:
        writer = csv.writer(out)
        writer.writerow(IDENTITY_COLUMNS + REVIEW_COLUMNS)
        for group,name,label,key in items:
            require((group,name) not in seen, 'Duplicate review row '+name)
            seen.add((group,name))
            counts[group] += 1
            rows.append([group,cell(name),cell(label),key])
            writer.writerow(rows[-1]+['Unreviewed']+['']*7)
    summary = dict(distribution=report['distribution'],bundle_sha256=report['bundle_sha256'],html_sha256=digest(page),rows=counts,
                   total=sum(counts.values()),source_files=len(files))
    summary['inventory_sha256'] = inventory_digest(summary['html_sha256'],report,rows,files)
    (folder/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
    return summary


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path,help='Android bundle, or directory with both browser ZIPs when using --browser')
    parser.add_argument('--browser',action='store_true',help='Prepare a worksheet for the two browser ZIPs')
    parser.add_argument('destination',type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    if args.destination.exists():
        parser.error('Use a new private directory to preserve existing decisions')
    try:
        with TemporaryDirectory(dir=args.destination.parent) as scratch:
            output = Path(scratch)/'review'
            prepare_review = prepare_browser if args.browser else prepare
            summary = prepare_review(args.source,output)
            output.rename(args.destination)
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        parser.error(str(error))
    print(json.dumps(summary,indent=2))
