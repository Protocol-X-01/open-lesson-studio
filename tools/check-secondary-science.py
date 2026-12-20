"""Run six regional science investigations and their recordings offline."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
args = parser.parse_args()
courses = [c for c in json.loads((root/'courses/pathways.json').read_text())
           if c['stage']=='ks3' and c['subject']=='Science']
assert {c['path'] for c in courses}=={'england','us'}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},offline=True,reduced_motion='reduce')
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    panel = page.locator('#science-lab')
    report = panel.locator('[role=status]')
    choices = page.locator('#coach-choices')
    def choose(text):
        choices.get_by_text(text,exact=True).click()
    def check(fragment):
        assert fragment in report.inner_text(),report.inner_text()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert page.evaluate('window.studioReview.snapshot()')==schedule
        assert not page.evaluate('document.querySelector("#transfer-check").open')
    for course in courses:
        page.select_option('#course-path',course['path'])
        page.select_option('#course-stage',label=course['year'])
        page.select_option('#course-subject','Science')
        for i,lesson in enumerate(course['lessons']):
            page.locator('#course-steps button').nth(i).click()
            assert page.inner_text('#course-lesson-title')==lesson['title']
            assert panel.is_hidden()
            audio = page.locator('[data-read-lesson=course]')
            audio.click()
            page.wait_for_function("document.querySelector('#course-speech-status').textContent.includes('Playing the lesson recording')")
            audio.click()
            coach = lesson['coach']
            choose(coach['answer'])
            assert panel.is_hidden()
            choose(coach['method']['answer'])
            assert panel.is_visible() and page.locator('#computing-lab').is_hidden()
            schedule = page.evaluate('window.studioReview.snapshot()')
            panel.locator('summary').focus()
            page.keyboard.press('Enter')
            start = report.inner_text()
            fields = panel.locator('select')
            page.keyboard.press('Tab')
            assert fields.first.evaluate('e=>e===document.activeElement')
            page.keyboard.press('ArrowDown')
            assert report.inner_text()!=start
            if course['path']=='england':
                if i==0:
                    check('1 hour longer')
                    fields.nth(1).select_option('17')
                    check('intervals are equal')
                    fields.first.select_option('8')
                    check('2 hours shorter')
                else:
                    if i==2:
                        assert 'North site, 16.1 hours of light. South site, 7.9 hours of light.' in start
                    check('12.0 hours')
                    fields.first.select_option('-1')
                    check('7.9 hours')
                    check('16.1 in darkness' if i==1 else '16.1 hours of light')
                    if i==2:
                        check('North site, 7.9 hours of light. South site, 16.1 hours of light.')
                    fields.nth(1).select_option('0')
                    check('12.0 hours')
                    assert '16.1' not in report.inner_text()
            else:
                if i==0:
                    check('edge stayed put')
                    fields.first.select_option('2')
                    check('retreated two meters')
                elif i==1:
                    check('4 hours')
                    fields.first.select_option('2')
                    check('1 hour')
                    check('exact duration is unknown')
                else:
                    check('B at 5 meters')
                    fields.first.select_option('2')
                    check('B at 6 meters')
                    check('B at 5 meters')
                    check('B at 9 meters')
                    check('B at 8 meters')
                    assert panel.locator('[aria-hidden=true] > div').count()==8
            panel.get_by_text('Reset experiment',exact=True).click()
            assert report.inner_text()==start
            page.click('#coach-again')
            assert panel.is_hidden() and not panel.inner_text()
            print(course['path'],lesson['title'],'passed',flush=True)
    assert not errors,errors
    browser.close()
