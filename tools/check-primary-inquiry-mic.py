"""Exercise synthetic spoken questions, explicit submission and teacher playback."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
import wave

from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', required=True, type=int)
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
root = Path(__file__).resolve().parents[1]
courses = json.loads((root/'courses/primary-physical.json').read_text())

with sync_playwright() as pw, tempfile.TemporaryDirectory() as directory:
    cases = [(courses[0],1,'Anika','Does a stronger pluck change the pitch?'),
             (courses[1],1,'Samira','Is the energy gone when the carts stop?')]
    for course,step,teacher,question in cases:
        lesson = course['lessons'][step]
        inquiry = lesson['inquiries'][0]
        for spoken_question, expected in [(question,inquiry['first']),
                                          ('Can you show me another way?',inquiry['again'])]:
            audio = synthetic(origin,directory,spoken_question,teacher)
            with wave.open(audio) as recording:
                seconds = recording.getnframes()/recording.getframerate()
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
                '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                '--use-file-for-fake-audio-capture='+audio])
            page = browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
            replies, model_posts = [], []
            def capture(request):
                if request.url.endswith('/api/speech/speak'):
                    replies.append(request.post_data_json)
                if request.url.endswith('/api/tutor'):
                    model_posts.append(request.url)
            page.on('request',capture)
            page.goto(origin)
            page.click('#welcome-skip')
            page.click('a[href="#school-courses"]:not([data-stage])')
            page.evaluate('([id,i])=>studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id===id),i)',[course['id'],step])
            page.click('#course-discuss')
            page.click('#choose-teacher')
            page.locator(f'#teachers [data-teacher="{teacher}"]').click()
            page.evaluate('studioReview.restore({version:1,records:{}})')
            page.click('#course-discuss')
            if expected==inquiry['again']:
                page.fill('#tutor-question',question)
                page.click('#ask-tutor')
                assert page.inner_text('#tutor-answer')==inquiry['first']
            before = page.inner_text('#tutor-answer')
            schedule = page.evaluate('studioReview.snapshot()')
            page.click('[data-speak-answer=tutor]')
            page.click('#mic-start')
            page.wait_for_timeout(int((seconds-2)*1000))
            page.click('#mic-finish')
            page.wait_for_selector('#spoken-use',timeout=90000)
            transcript = page.input_value('#spoken-draft')
            assert page.inner_text('#tutor-answer')==before and not page.input_value('#tutor-question')
            corrected = page.evaluate('s=>studioReplyDraft(s)?.request',transcript)!='Explore this idea'
            if corrected:
                page.fill('#spoken-draft',spoken_question)
            draft = page.input_value('#spoken-draft')
            assert page.evaluate('s=>studioReplyDraft(s)?.request',draft)=='Explore this idea',draft
            page.click('#spoken-use')
            assert page.inner_text('#tutor-answer')==before and page.input_value('#tutor-question')==draft
            page.click('#ask-tutor')
            assert page.inner_text('#tutor-answer')==expected
            page.click('#hear-tutor')
            page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
            assert replies and all(r['teacher']==teacher for r in replies),replies
            script = ' '.join(expected.split())
            if expected==inquiry['first']:
                script += ' You can also say, “Show me another way”.'
            assert ' '.join(r['text'] for r in replies)==script,replies
            assert not model_posts and page.evaluate('studioReview.snapshot()')==schedule
            page.locator('#teacher-decisions').get_by_role('button',name='Back to my question').click()
            assert page.inner_text('#tutor-answer')==lesson['try']
            print(json.dumps(dict(course=course['id'],teacher=teacher,synthetic=spoken_question,
                                  transcript=transcript,confirmed=draft,edited=corrected,reply=expected)),flush=True)
            browser.close()
