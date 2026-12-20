"""Rehearse a course pilot in its hash-pinned offline download."""
import argparse
from hashlib import file_digest
from importlib import import_module
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
evaluation = root/'docs/evaluation'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--protocol',choices=['matter','maths'],default='matter')
parser.add_argument('--archive',type=Path,default=root/'examples/Open-Lesson-Studio-offline.zip')
args = parser.parse_args()
prefix, regional = {
    'matter': ('primary-matter', {'england':'england-year5-mixtures','us':'us-grade5-matter'}),
    'maths': ('secondary-maths', {'england':'england-ks3-equations','us':'us-grade8-functions'}),
}[args.protocol]
protocol = (evaluation/f'{prefix}-pilot.md').read_text(encoding='utf-8')
cards = (evaluation/f'{prefix}-learner-cards.md').read_text(encoding='utf-8')
key = (evaluation/f'{prefix}-observer-key.md').read_text(encoding='utf-8')
valid_routes = import_module('summarize-teacher-comparison').PROTOCOLS[args.protocol][0]
routes = [row for row in re.findall(r'^\| ([a-z]+) \| ([^|]+?) \| ([^|]+?\?) \|$',protocol,re.MULTILINE)
          if row[0] in valid_routes]
assert len(routes) == len(valid_routes) and {route[0] for route in routes} == valid_routes
headings = [(route.lower(),card) for route,card in re.findall(r'^### ([A-Za-z]+) · ([ABC])$',cards,re.MULTILINE)]
score_rows = [(route.lower(),card) for route,card in re.findall(r'^\| ([A-Za-z]+) ([ABC]) \|',key,re.MULTILINE)]
expected = {(route,card) for route,_,_ in routes for card in 'ABC'}
assert set(headings) == set(score_rows) == expected
assert len(headings) == len(score_rows) == len(expected)
digest = re.search(r'`([a-f0-9]{64})`',protocol).group(1)
with args.archive.open('rb') as file:
    assert file_digest(file,'sha256').hexdigest() == digest,'Use the archive listed in the protocol'

with TemporaryDirectory() as folder, sync_playwright() as pw:
    entry = 'Open-Lesson-Studio.html'
    with ZipFile(args.archive) as package:
        package.extractall(folder)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    errors = []
    played_routes = set()
    for region,course_id in regional.items():
        page = browser.new_page(offline=True,viewport={'width':320,'height':720},reduced_motion='reduce')
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.on('request',lambda req: errors.append(req.url) if req.url.startswith(('https:','http:')) else None)
        page.goto(Path(folder,entry).as_uri())
        course = page.evaluate('id => schoolLibrary.courses.find(course => course.id === id)',course_id)
        page.locator('#welcome-skip').press('Enter')
        page.locator('a[href="#school-courses"]:not([data-stage])').press('Enter')
        page.select_option('#course-path',region)
        page.select_option('#course-stage',label=course['year'])
        page.select_option('#course-subject',course['subject'])
        picker = page.locator('#course-picker')
        if picker.is_visible():
            picker.select_option(course['id'])
        expect(picker).to_have_value(course['id'])
        decisions = page.locator('#teacher-decisions')
        board = page.locator('#tutor-answer')
        assert page.evaluate('studioReview.snapshot()') is None
        titles = {lesson['title']:i for i,lesson in enumerate(course['lessons'])}
        for route,title,inquiry in routes:
            if title not in titles:
                continue
            index = titles[title]
            lesson = course['lessons'][index]
            if route in ('residue','resolution','cancel'):
                authored, = [topic for topic in lesson['inquiries'] if inquiry in topic['questions']]
            else:
                authored = lesson['inquiries'][0]
            page.locator('#course-steps button').nth(index).press('Enter')
            expect(page.locator('#course-lesson-title')).to_have_text(title)
            narration = page.locator('[data-read-lesson="course"]')
            narration.press('Enter')
            expect(page.locator('#course-speech-status')).to_contain_text('Playing the lesson recording')
            narration.press('Enter')
            page.locator('#course-discuss').press('Enter')
            if route == 'interval':
                method = lesson['coach']['figureStep']
                decisions.get_by_role('button',name=method['label'],exact=True).press('Enter')
                figure = page.locator('#teacher-figure')
                figure.get_by_role('button',name='Plot the readings').press('Enter')
                trace = figure.get_by_role('button',name=re.compile(r'^Trace \(4, 16\)'))
                trace.press('Enter')
            else:
                method = lesson['coach']['method']
                decisions.get_by_role('button',name='Check my method',exact=True).press('Enter')
            original = method['prompt']
            expect(board).to_have_text(original)
            initial = decisions.locator('[data-spoken-choice]').all_text_contents()
            page.locator('#tutor-question').fill(inquiry)
            page.locator('#ask-tutor').press('Enter')
            if route == 'interval':
                expect(board).to_contain_text('That gives the average change per minute.')
                expect(trace).to_have_attribute('aria-pressed','true')
            else:
                expect(board).to_have_text(authored['first'])
            decisions.get_by_role('button',name='Show me another way',exact=True).press('Enter')
            if route == 'interval':
                expect(board).to_contain_text('Both finish at 24 gallons.')
                expect(board).not_to_contain_text(method['reason'])
            else:
                expect(board).to_have_text(authored['approaches']['Maya'])
            decisions.get_by_role('button',name='Back to my question',exact=True).press('Enter')
            expect(board).to_have_text(original)
            if route == 'interval':
                expect(trace).to_have_attribute('aria-pressed','true')
            assert decisions.locator('[data-spoken-choice]').all_text_contents() == initial
            assert page.evaluate('studioReview.snapshot()') is None
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
            page.locator('#stage-close').press('Enter')
            assert route not in played_routes
            played_routes.add(route)
            print(f'{route}: {title} · restored the unfinished method with review off')
        page.close()
    assert not errors,errors
    assert played_routes == valid_routes
    browser.close()
