"""Check regional synthetic chemistry questions on the real local speech service."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile

from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
source = Path(__file__).resolve().parents[1] / 'courses' / 'upper-chemistry.json'
england, california = json.loads(source.read_text())
cases = [
    (england, 1, 0, 'Robin', 'en-GB', 'What happens to the mass of gas that leaves the container?'),
    (california, 2, 0, 'Maya', 'en-US', 'Why use the balanced equation before converting to grams?'),
    (california, 2, 1, 'Maya', 'en-US', 'How do I convert product moles to grams?'),
]

with tempfile.TemporaryDirectory() as scratch, sync_playwright() as pw:
    for course, index, topic_index, teacher, locale, question in cases:
        topic = course['lessons'][index]['inquiries'][topic_index]
        wav = synthetic(origin, scratch, question, teacher, locale)
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
            '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+wav])
        context = browser.new_context(viewport={'width': 320, 'height': 640}, reduced_motion='reduce')
        context.grant_permissions(['microphone'], origin=origin)
        page = context.new_page()
        errors, posts = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('request', lambda request: posts.append(request.url) if request.method == 'POST' else None)
        page.goto(origin)
        page.locator('#welcome-skip').press('Enter')
        page.locator('#choose-teacher').press('Enter')
        page.locator(f'#teachers [data-teacher="{teacher}"]').press('Enter')
        page.locator('#stage-close').press('Enter')
        page.locator('a[href="#school-courses"]:not([data-stage])').press('Enter')
        page.evaluate('([key, i]) => studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id===key),i)',
                      [course['id'], index])
        page.locator('#course-response').fill('Private learner working')
        page.locator('#course-discuss').press('Enter')
        decision = page.locator('#teacher-decisions')
        decision.get_by_text('Check my method', exact=True).press('Enter')
        board = page.locator('#tutor-answer')
        before = board.inner_text()
        choices = decision.locator('[data-spoken-choice]').all_text_contents()
        page.evaluate('key => studioReview.restore({version:1,records:{[key]:{gap:7,due:Math.floor(Date.now()/86400000)+5,variant:1}}})',
                      course['id']+'/'+str(index))
        saved = page.evaluate('studioReview.snapshot()')
        page.locator('[data-speak-answer=tutor]').press('Enter')
        page.locator('#mic-start').click()
        page.wait_for_function('''() => !document.getElementById('mic-finish').hidden ||
            document.getElementById('spoken-status').textContent.includes('didn’t open')''')
        assert page.locator('#mic-finish').is_visible(), page.locator('#spoken-status').inner_text()
        page.wait_for_timeout(5000)
        page.locator('#mic-finish').press('Enter')
        draft = page.locator('#spoken-draft')
        draft.wait_for(timeout=90000)
        heard = draft.input_value()
        draft.fill('Can you check this?')
        assert board.inner_text() == before and page.evaluate('studioReview.snapshot()') == saved
        draft.fill(heard)
        auto_matched = page.evaluate('([key,i,q])=>studioWrittenReply.lessonInquiry('
                                     'schoolLibrary.courses.find(c=>c.id===key).lessons[i],q)?.text',
                                     [course['id'], index, heard]) == topic['first']
        if not auto_matched:
            draft.fill(question)
        confirmed = draft.input_value()
        page.locator('#spoken-use').press('Enter')
        assert page.locator('#tutor-question').input_value() == confirmed
        assert board.inner_text() == before and page.evaluate('studioReview.snapshot()') == saved
        assert posts == [origin+'/api/speech/transcribe'], posts
        page.locator('#ask-tutor').press('Enter')
        assert board.inner_text() == topic['first']
        decision.get_by_text('Show me another way', exact=True).press('Enter')
        assert topic['approaches'][teacher] in board.inner_text()
        decision.get_by_text('Back to my question', exact=True).press('Enter')
        assert board.inner_text() == before
        assert decision.locator('[data-spoken-choice]').all_text_contents() == choices
        assert page.locator('#course-response').input_value() == 'Private learner working'
        assert page.evaluate('studioReview.snapshot()') == saved
        assert not errors and posts == [origin+'/api/speech/transcribe'], (errors, posts)
        print(locale, teacher, repr(heard), 'matched' if auto_matched else 'matched after edit', flush=True)
        browser.close()
