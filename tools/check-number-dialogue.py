"""Replay synthetic voice transcripts through offline transfer exercises and confirm ambiguous units."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import expect, sync_playwright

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
    page.on('request',lambda r: errors.append(r.url) if r.url.startswith('http') else None)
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
    for title in ['Change from a pound','Same path, different numbers']:
        course,step = next((c,i) for c in courses for i,l in enumerate(c['lessons']) if l['title']==title)
        coach = course['lessons'][step]['coach']
        correct, wrong = coach['transferAnswers'][0],coach['transferRetry'][0]['values'][0]
        for teacher in page.locator('#teachers [data-teacher]').evaluate_all('buttons=>buttons.map(b=>b.dataset.teacher)'):
            page.locator('#choose-teacher').press('Enter')
            page.locator(f'#teachers [data-teacher={teacher}]').press('Enter')
            page.evaluate('([course,i])=>window.studioLibrary.openCourse(course,i)',[course,step])
            page.evaluate('studioReview.restore({version:1,records:{}})')
            page.locator('#course-discuss').press('Enter')
            choose('Check my method')
            choose(coach['method']['answer'])
            choose('New problem')
            schedule = page.evaluate('studioReview.snapshot()')
            buttons = page.locator('#teacher-decisions button').all_text_contents()
            drafts = ['I think it is '+correct, 'I got '+wrong+', is that right?',correct+' or '+wrong]
            if title=='Change from a pound':
                drafts.append('I think it is 33 pens')
            for draft in drafts:
                preview = page.evaluate('value=>studioReplyDraft(value)',draft)
                assert 'Your draft sounds tentative' in preview['practiceDraft'] and not preview.get('choice')
                submit(draft)
                assert answer.inner_text()==coach['transfer'],(title,teacher,draft,answer.inner_text())
                assert field.input_value()==draft and field.evaluate('el=>el===document.activeElement')
                expect(page.locator('#tutor-status')).to_contain_text('Your draft sounds tentative')
                assert field.get_attribute('aria-describedby')=='tutor-status'
                assert page.locator('#teacher-decisions button').all_text_contents()==buttons
                assert page.evaluate('studioReview.snapshot()')==schedule
            submit(correct)
            assert field.get_attribute('aria-describedby') is None
            assert answer.inner_text()=='That result matches. '+coach['transferMethod']['prompt']
            choose(coach['transferMethod']['answer'])
            key = f"{course['id']}/{step}"
            assert page.evaluate('studioReview.snapshot()')['records'][key]['gap']==3
            page.locator('#stage-close').press('Enter')
    assert len(samples)==15 and not errors,errors
    print('15 transcript replays reached method checks, including 4 explicit confirmations and one wrong-value retry')
    print('All eight teachers in both curricula preserved tentative result drafts and the independent review interval')
    browser.close()
