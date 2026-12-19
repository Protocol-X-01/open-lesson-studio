"""Follow an evidence search through saved, delayed reviews in offline Chromium."""
import argparse
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
args = parser.parse_args()
courses = json.loads((root/'courses/pathways.json').read_text())
course = next(c for c in courses if c['id']=='england-ks1-english')
lesson = course['lessons'][0]
reading = lesson['coach']['reading']
base = course['id']+'/0'
key = base+'/evidence'
start = datetime(2026,12,16,12,tzinfo=timezone.utc)
day = int(start.timestamp()//86400)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':720},timezone_id='UTC',offline=True,reduced_motion='reduce')
    page.clock.set_fixed_time(start)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')

    def expand(selector):
        if not page.locator(selector).evaluate('node=>node.open'):
            page.click(selector+' summary')

    def records():
        return page.evaluate('window.studioReview.snapshot()?.records || {}')

    def pick(text,group='#teacher-decisions'):
        page.locator(group).get_by_text(text,exact=True).press('Enter')

    def later(days):
        page.clock.set_fixed_time(start+timedelta(days=days))
        page.reload()
        if page.is_visible('#welcome-skip'):
            page.click('#welcome-skip')
        expand('#review-list')

    def save():
        expand('.notebook')
        page.click('#save-progress')
        saved = page.evaluate('localStorage.getItem("open-lesson-studio.progress.v1")')
        assert json.loads(saved)['library']['reviews']['records']==records()
        assert 'private draft' not in saved and 'sun has gone down' not in saved

    def complete(worked=False):
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('course=>window.studioLibrary.openCourse(course,0)',course)
        page.click('#course-discuss')
        page.click('#teacher-game')
        for name in ['hunt','nextHunt']:
            h = reading[name]
            if name=='nextHunt':
                pick('Try the same skill')
                if worked:
                    page.click('#teacher-example')
                    assert key not in records()
                    pick('Find the evidence again')
            pick(h['answer'])
            assert key not in records()
            pick(h['why']['answer'])
        page.click('#stage-close')

    complete()
    assert not records()
    expand('#review-list')
    page.check('#review-opt-in')
    complete()
    assert records()=={key:dict(gap=3,due=day+3)}, records()
    # The original lesson and the evidence activity can be due separately.
    page.evaluate('course=>window.studioReview.practise(course,0,true)',course)
    assert records()[base]==dict(gap=1,due=day+1)
    page.evaluate('window.studioReview.restore({version:1,records:{}})')
    complete(worked=True)
    assert records()=={key:dict(gap=1,due=day+1)}, records()
    save()
    later(0)
    assert not page.is_visible('#review-start')
    later(1)
    page.click('#review-start')
    first = reading['review']
    assert page.inner_text('#review-prompt')==first['prompt']
    page.check('#review-first')
    pick(first['answer'],'#review-options')
    page.fill('#review-writing','private draft')
    save()
    page.click('#new-notebook')
    page.fill('#notebook-nickname','Fern')
    page.click('#new-notebook-form button')
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    assert not records() and not page.input_value('#review-writing')
    assert not page.text_content('#review-prompt')
    expand('.notebook')
    page.select_option('#learner-notebook','')
    for when,card,gap,variant in [(1,first,3,1),(4,first['alternate'],7,2),(11,first['extension'],14,0)]:
        later(when)
        page.click('#review-start')
        assert page.inner_text('#review-prompt')==card['prompt']
        page.check('#review-first')
        pick(card['answer'],'#review-options')
        before = records()
        why = card['reasoning']['wording']['answer'][0]
        page.fill('#review-writing',why+'?')
        page.click('#review-explain [type=submit]')
        assert records()==before and not page.inner_text('#review-feedback')
        page.fill('#review-writing','Because '+why+'.')
        page.click('#review-explain [type=submit]')
        assert card['explanation'] in page.inner_text('#review-feedback')
        expected = dict(due=day+when+gap,gap=gap)
        if variant:
            expected['variant']=variant
        assert records()=={key:expected},records()
        save()
    page.uncheck('#review-opt-in')
    later(25)
    assert not records() and not page.is_checked('#review-opt-in')
    assert not errors,errors
    browser.close()
    print('Opt-out, independent and worked timing, separate lesson queue, notebook isolation, three delayed passages and erasure passed')
