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
mode = parser.add_mutually_exclusive_group()
mode.add_argument('--upper-maths', action='store_true', help='Ask about roots and multiplicative change')
mode.add_argument('--ecosystems', action='store_true', help='Ask about all six primary ecosystem lessons')
mode.add_argument('--primary-data', action='store_true', help='Ask about a time graph and a picture graph')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
root = Path(__file__).resolve().parents[1]
if args.upper_maths:
    ids = ['england-ks4-quadratics','us-algebra1-growth']
    library = {course['id']:course for course in json.loads((root/'courses/pathways.json').read_text())}
    cases = [(library[ids[0]],0,'Anika','Could the highest point still be a root?'),
             (library[ids[1]],0,'Maya','Does the same percentage give the same increase?')]
elif args.ecosystems:
    courses = json.loads((root/'courses/primary-ecosystems.json').read_text())
    cases = [(courses[0],0,'Anika','Does the arrow mean the predator is chasing its prey?'),
             (courses[0],1,'Robin','Can an animal be both a predator and a prey animal?'),
             (courses[0],2,'Elena','Do fewer sightings mean fewer animals live there?'),
             (courses[1],0,'Daniel','Does light turn into plant matter?'),
             (courses[1],1,'Alex','Does the food an animal takes in all become part of its body?'),
             (courses[1],2,'Samira','Does a rotting leaf lose its matter completely?')]
elif args.primary_data:
    courses = json.loads((root/'courses/primary-data.json').read_text())
    cases = [(courses[0],2,'Robin','Is a value on the line between readings exact?'),
             (courses[1],0,'Maya','Why does one picture stand for more than one item?')]
else:
    courses = json.loads((root/'courses/primary-physical.json').read_text())
    cases = [(courses[0],1,'Anika','Does a stronger pluck change the pitch?'),
             (courses[1],1,'Samira','Is the energy gone when the carts stop?')]
with sync_playwright() as pw, tempfile.TemporaryDirectory() as directory:
    for course,step,teacher,question in cases:
        lesson = course['lessons'][step]
        inquiry = lesson['inquiries'][0]
        turns = [(question,inquiry['first'])]
        if not (args.upper_maths or args.ecosystems or args.primary_data):
            turns.append(('Can you show me another way?',inquiry['again']))
        for spoken_question, expected in turns:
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
            choices = page.locator('#teacher-decisions [data-spoken-choice]')
            original_choices = []
            if args.upper_maths:
                page.locator('#teacher-decisions').get_by_role('button',name='Check my method',exact=True).click()
                original_choices = choices.all_text_contents()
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
            suggested = False
            corrected = page.evaluate('s=>studioReplyDraft(s)?.request',transcript)!='Explore this idea'
            if corrected:
                question_edit = page.locator('#spoken-question-edit')
                if args.upper_maths and question_edit.is_visible():
                    assert question_edit.inner_text() == f'Edit question to “{spoken_question}”'
                    assert page.input_value('#spoken-draft') == transcript
                    question_edit.click()
                    suggested = True
                else:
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
                comparison = page.locator('#teacher-decisions').get_by_role(
                    'button',name='Compare with',exact=False)
                if args.upper_maths:
                    assert comparison.count()==1
                if comparison.count():
                    script += f' You can also say, “{comparison.inner_text()}”.'
            assert ' '.join(r['text'] for r in replies)==script,replies
            assert not model_posts and page.evaluate('studioReview.snapshot()')==schedule
            page.locator('#teacher-decisions').get_by_role('button',name='Back to my question').click()
            restored = lesson['coach']['method']['prompt'] if args.upper_maths else lesson['try']
            assert page.inner_text('#tutor-answer')==restored
            if args.upper_maths:
                assert choices.all_text_contents()==original_choices and len(original_choices)==2
            print(json.dumps(dict(course=course['id'],teacher=teacher,synthetic=spoken_question,
                                  transcript=transcript,confirmed=draft,edited=corrected,suggestion=suggested,
                                  reply=expected)),flush=True)
            browser.close()
