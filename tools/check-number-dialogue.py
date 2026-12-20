"""Replay synthetic voice transcripts through offline transfer exercises and confirm ambiguous units."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
args = parser.parse_args()
courses = json.loads((root/'courses/pathways.json').read_text())
samples = [json.loads(line) for line in (root/'docs/evaluation/numbers-before.jsonl').read_text().splitlines()]
corrections = {'Change from a pound':'33p','Can we afford it?':'5p left',
               'Read the board':'19:40','Make a connection':'09:12'}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':720},offline=True,reduced_motion='reduce')
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    field = page.locator('#tutor-question')
    answer = page.locator('#tutor-answer')
    def submit(value):
        field.fill(value)
        page.locator('#ask-tutor').press('Enter')
    def choose(label):
        page.locator('#teacher-decisions').get_by_role('button',name=label,exact=True).press('Enter')
    for sample in samples:
        title, heard = sample['title'], sample['transcript']
        course,step = next((c,i) for c in courses for i,l in enumerate(c['lessons']) if l['title']==title)
        coach = course['lessons'][step]['coach']
        page.evaluate('([course,i])=>window.studioLibrary.openCourse(course,i)',[course,step])
        page.click('#course-discuss')
        choose('Check my method')
        choose(coach['method']['answer'])
        choose('New problem')
        if title=='Change from a pound':
            submit('67 pens')
            choose('Use 67p')
            assert answer.inner_text()==coach['transferRetry'][0]['feedback']
        submit(heard)
        if title in corrections:
            candidate = corrections[title]
            assert answer.inner_text().startswith('Did you mean “'+candidate+'”?'),title
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            submit('No.')
            assert field.input_value()==heard and field.evaluate('el=>el===document.activeElement')
            submit(heard)
            choose('Edit my answer')
            assert field.input_value()==heard
            submit(heard)
            if candidate.endswith('p'):
                choose('Use '+candidate)
            else:
                submit('Yes!')
        assert answer.inner_text()=='That result matches. '+coach['transferMethod']['prompt'],(title,answer.inner_text())
        page.click('#stage-close')
    assert len(samples)==15 and not errors,errors
    print('15 transcript replays reached method checks, including 4 explicit confirmations and one wrong-value retry')
    browser.close()
