"""Exercise regional maths variations with local speech and a synthetic Chromium microphone."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
import wave
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--upper',action='store_true',help='Use the survey and rental lessons')
parser.add_argument('--evidence',action='store_true',help='Dictate an evidence check in the survey and rental exercises')
parser.add_argument('--energy',action='store_true',help='Use the meter and water mixing examples')
args = parser.parse_args()
if sum([args.upper,args.evidence,args.energy])>1:
    parser.error('Choose one group of science or maths questions')
origin = f'http://127.0.0.1:{args.port}'
root = Path(__file__).resolve().parents[1]

courses = json.loads((root/'courses'/('energy.json' if args.energy else 'pathways.json')).read_text())
cases = [
    ('Maya','What if the route is eight centimetres?'),
    ('Daniel','What if the wall is ten metres?'),
    ('Anika','What if the yard is seven centimetres wide?'),
    ('Robin','What if we fold twelve programs?'),
    ('Samira','What if the starting donation is five dollars?'),
    ('Rafael','What if the tip is eighteen percent?')
]
if args.upper:
    cases = [
        ('Alex','What if we ask eleven members?'),
        ('Elena','What if the last session lasts seven minutes?'),
        ('Maya','What if the last score is eight points?'),
        ('Daniel','What if the unlock fee is seven dollars?'),
        ('Anika','What if the bill rises by twelve dollars?'),
        ('Robin','What if we ride for five hours?')
    ]
if args.evidence:
    cases = [
        ('Maya','Only the last value moves and the middle pair stays the same'),
        ('Daniel','I would add the same increase once because it covers two more hours')
    ]
if args.energy:
    cases = [
        ('Maya','What if the heater runs for eight minutes?'),
        ('Anika','What if the cool sample starts at fourteen degrees?')
    ]
misses = []
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    for n,(teacher,text) in enumerate(cases):
        key = ('england' if n<3 else 'us')+('-ks4-mathematics' if args.upper else '-ks3-mathematics')
        if args.energy:
            key = ['england-ks4-science','us-ks4-science'][n]
        course = next(c for c in courses if c.get('id')==key)
        index = 0 if args.energy else n%3
        if args.evidence:
            key = ['england-ks4-mathematics','us-ks4-mathematics'][n]
            course = next(c for c in courses if c.get('id')==key)
            index = 1
        coach = course['lessons'][index]['coach']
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
        page.evaluate('([c,i])=>studioLibrary.openCourse(c,i)',[course,index])
        page.click('#course-discuss')
        page.locator('#teacher-decisions').get_by_text('Check my method',exact=True).click()
        if args.evidence:
            task = page.evaluate('c=>studioWrittenReply.variation(c,c.concept.variation.example)',coach)
            page.fill('#tutor-question',task['question'])
            page.click('#ask-tutor')
            for label in [task['answer'],'Check an AI claim','Supported']:
                page.locator('#teacher-decisions').get_by_text(label,exact=True).click()
            assert page.inner_text('#tutor-answer').find(task['claim']['explain']) < 0
        prompt = 'Keep or change your judgement' if args.evidence else page.evaluate('([c,q])=>studioWrittenReply.variation(c,q).prompt',[coach,text])
        def state():
            return (page.inner_text('#tutor-answer'),page.inner_text('#teacher-decisions'),
                    page.evaluate('studioReview.snapshot()'))
        before = state()
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        duration_ms = 5400
        if args.energy:
            with wave.open(wav,'rb') as recording:
                duration_ms = round((recording.getnframes()/recording.getframerate()-2)*1000)
        page.wait_for_timeout(duration_ms)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=60000)
        heard = page.input_value('#spoken-draft')
        print(teacher,repr(heard),page.inner_text('#spoken-match'),flush=True)
        assert state()==before and not page.input_value('#tutor-question')
        suggestion = page.locator('#spoken-replacements').get_by_text('Edit question to “'+coach['concept']['variation']['example']+'”',exact=True)
        if suggestion.count():
            assert prompt not in page.inner_text('#spoken-match')
            suggestion.click()
            assert state()==before and prompt in page.inner_text('#spoken-match')
            page.locator('#spoken-replacements').get_by_text('Restore my draft',exact=True).click()
            assert state()==before and page.input_value('#spoken-draft')==heard
            suggestion.click()
            heard = page.input_value('#spoken-draft')
            print('Explicit edit after undo',repr(heard),flush=True)
        if args.evidence:
            assert 'Check your explanation' in page.inner_text('#spoken-match')
        elif prompt not in page.inner_text('#spoken-match'):
            misses.append((teacher,heard))
            browser.close()
            continue
        page.click('#spoken-use')
        assert state()==before and page.input_value('#tutor-question')==heard
        page.click('#ask-tutor')
        if args.evidence:
            assert prompt in state()[0] and task['claim']['explain'] not in state()[0],state()[0]
            assert state()[2]==before[2] and not errors,errors
            browser.close()
            continue
        assert state()[0]==prompt and not errors,errors
        page.locator('#teacher-decisions').get_by_text('Back to my question',exact=True).click()
        assert state()==before
        browser.close()
assert not misses,misses
