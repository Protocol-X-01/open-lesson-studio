"""Exercise opt-in local model questions and cancellation on the reading board."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
origin = f'http://127.0.0.1:{parser.parse_args().port}'
root = Path(__file__).resolve().parents[1]
course = next(c for c in json.loads((root/'courses/pathways.json').read_text()) if c['id']=='england-ks1-english')
hunt = course['lessons'][0]['coach']['reading']['hunt']
task = hunt['why']
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640}, reduced_motion='reduce')
    posts,errors = [],[]
    page.add_init_script("""{
        const fetchLocal = window.fetch;
        window.readingRedirects = [];
        window.fetch = (url, options) => {
            if (url === '/api/reading-focus') {
                readingRedirects.push(new Request(new URL(url, location.href), options).redirect);
            }
            return fetchLocal(url, options);
        };
    }""")
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('request',lambda r:posts.append(r.post_data_json) if r.url.endswith('/api/reading-focus') else None)
    page.goto(origin)
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.evaluate('c=>studioLibrary.openCourse(c,0)',course)
    page.click('#course-discuss')
    page.wait_for_function("document.querySelector('#tutor-status').textContent.includes('Local model detected')")
    page.click('#teacher-game')
    def submit(text):
        page.fill('#tutor-question',text)
        page.click('#ask-tutor')
    def order():
        return page.locator('#teacher-decisions [data-spoken-choice]').all_text_contents()
    def check_cue(expected):
        page.wait_for_function("cue=>document.querySelector('#tutor-answer').textContent.includes(cue)",arg=expected,timeout=25000)
        text = page.inner_text('#tutor-answer')
        assert text.endswith(task['prompt']) and hunt['explain'] not in text and order()==initial
    ask = page.get_by_role('button',name='Ask local AI about my reason',exact=True)
    before = page.evaluate('studioReview.snapshot()')
    reason = 'The daylight is fading as the evening comes.'
    submit('At dusk because '+reason)
    initial = order()
    assert set(initial)=={task['answer'],task['alternative']} and ask.is_visible() and not posts
    ask.click()
    check_cue(task['askAnswer'])
    assert posts==[dict(subject='course/england-ks1-english/0',reason=reason)]
    submit('The beach stays pitch black even at lunchtime.')
    ask.click()
    check_cue(task['askAlternative'])
    submit('I had toast for breakfast.')
    ask.click()
    check_cue(task['clue'])
    page.route('**/api/reading-focus',lambda route:route.fulfill(status=503,body='unavailable'))
    submit(reason)
    ask.click()
    check_cue('couldn’t get a local suggestion')
    page.unroute('**/api/reading-focus')
    pending = []
    page.route('**/api/reading-focus',lambda route:pending.append(route))
    submit(reason)
    ask.click()
    page.click('#cancel-tutor')
    check_cue(task['clue'])
    assert pending
    pending[0].fulfill(json={'focus':'B'})
    submit(task['answer'])
    assert page.inner_text('#tutor-answer')==hunt['explain']
    assert before==page.evaluate('studioReview.snapshot()') and not errors,errors
    redirects = page.evaluate('readingRedirects')
    assert redirects and all(value=='error' for value in redirects), redirects
    browser.close()
    print('Opt-in, minimal payload, both prompts, uncertain topic, service error, cancellation, completion and unchanged review passed.')
