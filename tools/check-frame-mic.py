"""Exercise ten-frame dialogue with local speech and a synthetic Chromium microphone."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--fractions',action='store_true',help='Check a correct reason and a misconception about equal shares')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
root = Path(__file__).resolve().parents[1]
course_id = 'ks2/Mathematics' if args.fractions else 'ks1/Mathematics'
course = next(c for c in json.loads((root/'courses/stem.json').read_text()) if c.get('id')==course_id)
step = course['lessons'][0]['checkpoint']['method']
why = step['reasoning']
if args.fractions:
    cases = [
        ('Three because both halves have the same number of lengths.', 'Daniel', step['reason']),
        ('Three because the word half means shade two lengths.', 'Robin', why['probe'])
    ]
else:
    cases = [
        ('Why not six?', 'Daniel', why['dialogue']['guide']),
        ('Four because six plus four is ten.', 'Robin', step['reason']),
        ('Ten equals four plus six.', 'Maya', step['reason']),
        ('Four plus six equals eleven.', 'Anika', 'both sides')
    ]
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    for text,teacher,expected in cases:
        revise = (args.fractions and teacher=='Robin') or teacher=='Anika'
        wav = synthetic(origin,folder,text,teacher)
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+wav])
        page = browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('c=>window.studioLibrary.openCourse(c,0)',course)
        assert page.evaluate('studioReview.snapshot()') is None
        if revise:
            page.evaluate("document.getElementById('review-opt-in').click()")
        page.click('#course-discuss')
        decisions = page.locator('#teacher-decisions')
        def choose(label):
            decisions.get_by_text(label,exact=True).click()
        choose('Check my method')
        if teacher in ('Maya','Anika'):
            choose(step['answer'])

        def state():
            return (page.inner_text('#tutor-answer'),page.inner_text('#teacher-decisions'),
                    page.evaluate('studioReview.snapshot()'))
        before = state()
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(4800)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=60000)
        heard = page.input_value('#spoken-draft')
        print(teacher,repr(heard),page.inner_text('#spoken-match'),flush=True)
        if teacher in ('Maya','Anika'):
            assert 'Check the numbers' in page.inner_text('#spoken-match')
        assert state()==before and not page.input_value('#tutor-question')
        if args.fractions and heard.startswith('3 because both have '):
            # The recogniser omitted what the two groups represent.
            # Exercise an explicit edit while the teacher is still waiting.
            page.fill('#spoken-draft',text)
            heard = page.input_value('#spoken-draft')
            assert state()==before
            print('Confirmed an edit to restore “both halves”.',flush=True)
        page.click('#spoken-use')
        assert state()==before and page.input_value('#tutor-question')==heard
        page.click('#ask-tutor')
        assert expected in state()[0],state()[0]
        if revise:
            review = state()[2]
            assert review['records'][course['id']+'/0']['gap']==1
            page.fill('#tutor-question',why['idea'] if args.fractions else '10 = 4 + 6')
            page.click('#ask-tutor')
            assert state()[0]==step['reason'] and state()[2]==review
        else:
            assert state()[2]==before[2]
        assert not errors,errors
        browser.close()
