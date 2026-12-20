"""Move the local date backwards during an offline review without changing the host clock."""
import argparse
from datetime import date, datetime, timezone
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--port',type=int,help='Also check playback on the loopback speech classroom')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=not args.port, timezone_id='Europe/London', viewport={'width':320,'height':640})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def day(number):
        page.clock.set_fixed_time(datetime(2027,1,number,12,tzinfo=timezone.utc))
        page.evaluate("window.dispatchEvent(new Event('focus'))")

    posts = []
    page.on('request',lambda r: posts.append(r) if r.method=='POST' else None)
    origin = f'http://127.0.0.1:{args.port}'
    page.goto(origin if args.port else args.page.resolve().as_uri())
    page.click('#welcome-skip')
    key = 'england-ks2-mathematics/0'
    due = (date(2027,1,2)-date(1970,1,1)).days
    saved = dict(version=1,records={key:dict(gap=3,due=due)})
    for action in ['Explore', 'Check my reason', 'Ask for a clue', 'Try a different example']:
        day(2)
        page.evaluate('s=>studioReview.restore(s)',saved)
        page.click('#review-list summary')
        page.click('#review-start')
        page.check('#review-first')
        page.locator('#review-options').get_by_text('9:08 pm',exact=True).click()
        draft = 'Can a sundial work at night?' if action=='Explore' else 'My own draft'
        if action=='Check my reason':
            draft = page.evaluate("schoolLibrary.courses.find(c=>c.id==='england-ks2-mathematics').lessons[0].review.reasoning.answer")
        page.fill('#review-writing',draft)
        if action=='Explore':
            page.click('#review-explain button[type=submit]')
        target = page.locator('#review-list').get_by_role('button',name=action).first
        day(1)
        target.press('Enter')
        note = page.inner_text('#review-feedback')
        assert '2 Jan 2027' in note and 'device' in note, (action,note)
        assert page.locator('#review-feedback:focus').count()
        assert page.input_value('#review-writing')==draft
        assert page.evaluate('studioReview.snapshot()')==saved
        assert 'direct sunlight' not in page.inner_text('#review-clue')
        if args.port and action=='Explore':
            page.click('[data-read-lesson=recall]')
            page.wait_for_function("document.getElementById('recall-speech-status').textContent==='Finished reading.'",timeout=90000)
            assert len(posts)==1 and posts[0].url==origin+'/api/speech/speak'
            assert posts[0].post_data_json['text']==note
            assert draft not in posts[0].post_data
            print('Only the date notice was sent for local playback.')
        day(2)
        assert not page.inner_text('#review-feedback')
        target.press('Enter')
        record = page.evaluate('studioReview.snapshot()')['records'][key]
        interval = 7 if action=='Check my reason' else 1
        assert record==dict(due=due+interval,gap=interval,variant=1), (action,record)
        if action=='Explore':
            assert 'direct sunlight' in page.inner_text('#review-clue')
            page.click('#review-inquiry button:last-child')
            assert page.input_value('#review-writing')==draft
        print(action,'preserved the draft and scheduled once after date recovery.')
    assert not errors and len(posts)==int(bool(args.port)),errors
    browser.close()
