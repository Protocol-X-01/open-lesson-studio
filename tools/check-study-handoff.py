"""Check the four formerly misrouted activities while local AI is available."""
import argparse
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,default=4173)
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
    posts, errors = [], []
    page.on('request',lambda r:posts.append(r.url) if r.method=='POST' else None)
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(origin)
    page.click('#welcome-skip')
    for title in ['Evaluate evidence','Who answered the poll?','Check the source trail','Build a ticket code']:
        lesson = page.evaluate('title=>schoolLibrary.courses.flatMap(c=>c.lessons).find(l=>l.title===title)',title)
        page.fill('#study-query',lesson['try'])
        page.click('#study-question-form button[type=submit]')
        assert title in page.inner_text('#study-result')
        page.click('#study-to-tutor')
        page.wait_for_function("document.querySelector('#tutor-status').innerText.includes('Local model detected')",timeout=15000)
        assert title in page.inner_text('#tutor-source')
        page.click('#ask-tutor')
        first = page.inner_text('#tutor-answer')
        assert first and lesson['check'] not in first
        page.fill('#tutor-question','Why?')
        page.click('#ask-tutor')
        second = page.inner_text('#tutor-answer')
        assert second and first!=second and lesson['check'] not in second
        assert not posts and not errors,(posts,errors)
        page.click('#stage-close')
        print(title,'matched, two different clues and no POSTs')
    browser.close()
