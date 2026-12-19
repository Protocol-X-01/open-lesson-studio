"""Build the offline gallery ZIP from the current classroom, deck and guides.

Requires beautifulsoup4 and markdown-it-py on the build machine.
Use --output-directory to also write a ready-to-open local copy.
"""
import argparse
import base64
from html import escape
import json
import mimetypes
from pathlib import Path
import re
import shutil
from urllib.parse import unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from bs4 import BeautifulSoup
from markdown_it import MarkdownIt
from spoken_package import runtime_files

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
SHOWCASE = ROOT / 'showcase'
ENTRY = 'Open-Lesson-Studio-Gallery.html'
CLASSROOM = 'Open-Lesson-Studio.html'
WAVE = SHOWCASE / 'images/samira-waves.gif'
STILL = SHOWCASE / 'images/teacher-in-class-still.png'
CARDS = [
    ('early-animals', 'First words and sounds', 'A cat flashcard with its spoken-word control and a prompt about whiskers.',
     'Hear the word, say it together, then let the child turn the card. The first decks also cover counting, shapes and sounds.',
     [('Explore early learning', '#read/classroom~early-years-and-shared-reading')]),
    ('early-shadows', 'A first physics experiment', 'A round coaster blocks some torchlight and casts a shadow on the wall.',
     'A grown-up moves the coaster. The child can point, watch or tell them what changed.',
     [('Try early physics', '#read/subjects/physics~course-early'), ('Explore early science', '#read/subjects/science~course-early')]),
    ('family-reading', 'Read a story together', 'The family reader invites a prediction before passing the reading turn.',
     'In A Pocket for a Pea, Pip sews a pocket for a toy bear. What will happen when the pea goes missing?',
     [('Read in four languages', '#read/reading/pocket-for-a-pea')]),
    ('science-investigation', 'Investigate a science question', 'The GCSE investigation compares repeated sugar-crystal dissolving times.',
     'Would sugar dissolve faster if the grains were smaller? Use the repeated measurements to decide what the results can tell you.',
     [('Open the science course', '#read/subjects/science~course-ks4')]),
    ('masters-flood-survey', 'Work through a master’s project', 'A geography project asks which households are represented in a flood survey.',
     'One neighbourhood returns more survey answers than another. Use household counts to weight the responses, then explain what the estimate can support.',
     [('Read the geography project', '#read/subjects/geography~course-masters'), ('All master’s subjects', '#read/subjects~stage-masters')]),
    ('choose-a-teacher', 'Choose your teacher', 'The eight fictional teachers in the classroom portrait chooser.',
     'Meet each teacher, try their opening question and choose who appears in your lesson.',
     [('Meet all eight teachers', '#read/teachers'), ('Choose in the classroom', CLASSROOM + '#meet-teachers')]),
    ('teacher-in-class', 'Meet Samira in class', 'Samira asks what happens to the shape of water when it is poured.',
     'Watch Samira’s greeting, then visit the classroom to ask for a hint, choose an answer and read her feedback.',
     [('Try the lesson controls', CLASSROOM + '#meet-teachers')]),
]


def data_uri(data, media_type):
    return 'data:' + media_type + ';base64,' + base64.b64encode(data).decode('ascii')


def write_gallery():
    images = {}
    introductions = json.loads((ROOT / 'teacher-introductions.json').read_text())
    voices = {}
    portraits = []
    voice_targets = {}

    def asset(path):
        names = {WAVE: 'wave', STILL: 'still'}
        key = names.get(path, path.relative_to(ROOT).as_posix())
        if key not in images:
            images[key] = data_uri(path.read_bytes(), mimetypes.guess_type(path.name)[0])
        return key

    asset(WAVE)
    asset(STILL)
    for name, introduction in introductions.items():
        slug = name.lower()
        mp3 = ROOT / 'assets/voices' / (slug + '.mp3')
        voices[name] = {'audio': data_uri(mp3.read_bytes(), 'audio/mpeg'), 'hello': introduction['hello']}
        voice_targets[mp3] = voice_targets[SHOWCASE / 'voices' / (slug + '.md')] = name
        portrait = asset(DOCS / 'images/teachers' / (slug + '.webp'))
        portraits.append(f'<button class="voice-portrait" type="button" data-greeting-voice="{escape(name)}" '
                         f'aria-label="Hear {escape(name)}’s greeting" aria-pressed="false">'
                         f'<span class="voice-photo"><img data-asset="{portrait}" alt="">'
                         f'<span class="speaker-mark" aria-hidden="true">🔊</span></span>'
                         f'<span>{escape(name)}</span></button>')
    cards = []
    for name, title, alt, description, actions in CARDS:
        folder = DOCS / 'images/examples' if name == 'early-shadows' else SHOWCASE / 'images'
        screenshot = STILL if name == 'teacher-in-class' else folder / (name + '.png')
        links = ''.join(f'<a href="{escape(url, quote=True)}">{escape(label)}</a>' for label, url in actions)
        motion = ''
        if name == 'teacher-in-class':
            motion = ('<details class="wave" id="greeting"><summary>Watch Samira wave</summary>'
                      '<img alt="Samira raises her hand in greeting." >'
                      '<button type="button" aria-pressed="false">Play greeting</button></details>')
        cards.append(f'<section class="card"><button class="frame" type="button" data-title="{escape(title)}" aria-label="Enlarge {escape(title)}" aria-haspopup="dialog">'
                     f'<img data-asset="{asset(screenshot)}" alt="{escape(alt)}"><span class="expand" aria-hidden="true">⤢</span></button>'
                     f'<h2>{escape(title)}</h2><p>{escape(description)}</p><div class="related">{links}</div>{motion}</section>')

    markdown = MarkdownIt('commonmark', {'html': True}).enable('table')
    sources = sorted(DOCS.rglob('*.md'))
    keys = {p: p.relative_to(DOCS).with_suffix('').as_posix() for p in sources}
    templates = []
    for source in sources:
        key = keys[source]
        page = BeautifulSoup(markdown.render(source.read_text()), 'html.parser')
        if source == DOCS / 'teachers.md':
            # GitHub embeds the online clip. The adjacent speaker control plays the same greeting offline.
            for paragraph in page.select('p'):
                text = paragraph.get_text(strip=True)
                if re.fullmatch(r'https://github\.com/user-attachments/assets/[\w-]+', text):
                    paragraph.decompose()
                elif text.startswith('Pick a face to hear that teacher say hello.'):
                    paragraph.string = 'Tap a face to hear that teacher say hello. Tap it again to stop.'
        for heading in page.find_all(re.compile(r'^h[1-6]$')):
            heading['id'] = re.sub(r'[^\w -]', '', heading.get_text().lower()).replace(' ', '-')
        for img in page.select('img[src]'):
            img['data-asset'] = asset((source.parent / img['src']).resolve())
            del img['src']
        for fallback in page.select('picture source[srcset]'):
            fallback['data-asset-set'] = asset((source.parent / fallback['srcset']).resolve())
            del fallback['srcset']
        for link in page.select('a[href]'):
            href = urlsplit(link['href'])
            if href.scheme or href.netloc:
                continue
            dest = (source.parent / unquote(href.path)).resolve() if href.path else source
            if dest in voice_targets:
                name = voice_targets[dest]
                link.name = 'button'
                del link['href']
                link['type'] = 'button'
                link['data-greeting-voice'] = name
                link['aria-label'] = 'Hear ' + name + '’s greeting'
                link['aria-pressed'] = 'false'
                if not link.find('img'):
                    link.string = '🔊 ' + name
            elif dest in keys:
                link['href'] = '#read/' + keys[dest] + ('~' + href.fragment if href.fragment else '')
            elif dest in (ROOT / 'README.md', SHOWCASE / 'README.md'):
                link['href'] = '#pictures'
            elif dest.name == 'Open-Lesson-Studio-offline.zip':
                link['href'] = CLASSROOM + '#meet-teachers'
                link.string = 'Open the classroom'
            elif dest.name == 'Spoken-Classroom.zip':
                link['href'] = 'START%20HERE.txt'
                link.string = 'Open the spoken classroom setup instructions'
            elif dest.name == 'Primary-Home-Study-Week.pdf':
                link['href'] = dest.name
            elif dest == WAVE:
                link['href'] = '#greeting'
            else:
                raise ValueError(f'Missing offline target {link["href"]} in {source.name}')
        templates.append(f'<template id="guide-{key}">{page}</template>')
    html = (ROOT / 'tools/gallery-template.html').read_text()
    for token, value in [('@@CARDS@@', ''.join(cards)), ('@@GUIDES@@', ''.join(templates)),
                         ('@@VOICE_PORTRAITS@@', ''.join(portraits)),
                         ('@@VOICES@@', json.dumps(voices, ensure_ascii=True, separators=(',', ':')).replace('<', r'\u003c')),
                         ('@@VOICE_PLAYER@@', (ROOT / 'teacher-voice.js').read_text()),
                         ('@@IMAGES@@', json.dumps(images, ensure_ascii=True, separators=(',', ':')))]:
        if html.count(token) != 1:
            raise ValueError(f'Expected one gallery marker {token}')
        html = html.replace(token, value)
    return html.encode('utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output-directory', type=Path)
    output = parser.parse_args().output_directory
    files = {
        ENTRY: write_gallery(), CLASSROOM: (ROOT / 'index.html').read_bytes(),
        'Open-Lesson-Studio-Showcase.pdf': (SHOWCASE / 'Open-Lesson-Studio.pdf').read_bytes(),
        'Open-Lesson-Studio-Showcase.pptx': (SHOWCASE / 'Open-Lesson-Studio.pptx').read_bytes(),
        'Primary-Home-Study-Week.pdf': (ROOT / 'examples/Primary-Home-Study-Week.pdf').read_bytes(),
        **runtime_files(),
    }
    archive = SHOWCASE / 'Interactive-classroom.zip'
    with ZipFile(archive, 'w') as package:
        for filename, contents in files.items():
            entry = ZipInfo(filename, (2020, 1, 1, 0, 0, 0))
            entry.compress_type = ZIP_DEFLATED
            entry.create_system = 3
            entry.external_attr = (0o100755 if filename.endswith('.command') else 0o100644) << 16
            package.writestr(entry, contents, compresslevel=9)
    if output:
        output.mkdir(parents=True, exist_ok=True)
        for filename, contents in files.items():
            path = output / filename
            path.parent.mkdir(parents=True, exist_ok=True)
            if not path.exists() or path.read_bytes() != contents:
                path.write_bytes(contents)
            if filename.endswith('.command'):
                path.chmod(0o755)
        shutil.copyfile(archive, output / archive.name)
    print(f'{archive.name}: {archive.stat().st_size:,} bytes. Open {ENTRY}.')


if __name__ == '__main__':
    main()
