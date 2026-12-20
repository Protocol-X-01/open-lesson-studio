"""Exercise large-number practice and the shared checkpoint voice controls, optionally with a synthetic microphone."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--port', type=int, help='Loopback speech server')
readings = {'decimal':(4,0,'Six point two.'), 'group':(1,0,'Zero zero five.'),
            'thousands':(1,1,'Eighty one thousand and two.')}
mode = parser.add_mutually_exclusive_group()
mode.add_argument('--reading',choices=readings,help='Speak the number instead of the choice position')
mode.add_argument('--reason',choices=['scale','tens','water'],help='Speak a choice and a reason via the loopback microphone')
mode.add_argument('--uncertain',choices=['maybe','unsure','guess'],help='Try a tentative reply before choosing help')
args = parser.parse_args()
if (args.reason or args.reading or args.uncertain) and not args.port:
    parser.error('Speech checks require --port')
courses = json.loads((root/'courses/large-numbers.json').read_text())
if args.reason=='water':
    courses = [c for c in json.loads((root/'courses/stem.json').read_text()) if c.get('id')=='ks2/Science']
origin = f'http://127.0.0.1:{args.port}' if args.port else args.page.resolve().as_uri()
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    flags = []
    if args.port:
        prompts = {'water':'Solid because the cube kept its shape.', 'tens':'Ten because ten tens make a hundred.', 'scale':'Yes, because the two scales use different values.'}
        words = readings[args.reading][2] if args.reading else prompts.get(args.reason,'I choose the first one.')
        if args.uncertain:
            words = {'maybe':'Maybe the first one.', 'unsure':'I am not sure because I lost count.',
                     'guess':'Ten because I am guessing.'}[args.uncertain]
        wav = synthetic(origin,folder,words)
        flags = ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                 '--use-file-for-fake-audio-capture='+wav]
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
    page = browser.new_page(viewport={'width':320,'height':640},offline=not args.port,reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.endswith('/api/tutor') or
            (r.url.startswith('http') and not r.url.startswith(origin+'/')) else None)
    page.goto(origin)
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    def keyboard(label):
        page.locator('#teacher-decisions').get_by_text(label,exact=True).press('Enter')
    def say(text):
        page.fill('#tutor-question',text)
        page.click('#ask-tutor')
    def answer():
        return page.text_content('#tutor-answer')
    def review():
        return page.evaluate('studioReview.snapshot()')
    if args.port:
        if args.reason or args.uncertain:
            page.evaluate('studioReview.restore({version:1,records:{}})')
        c,i = readings[args.reading][:2] if args.reading else (3,1) if args.reason=='scale' else (0,0)
        page.evaluate('([c,i])=>studioLibrary.openCourse(c,i)',[courses[c],i])
        page.click('#course-discuss')
        keyboard('Check my method')
        before = answer(),review()
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(5200 if args.reason or args.uncertain else 3400)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=60000)
        raw = page.input_value('#spoken-draft')
        print('Synthetic draft',repr(raw),page.inner_text('#spoken-match'),flush=True)
        if args.uncertain:
            method = courses[c]['lessons'][i]['checkpoint']['method']
            assert 'still deciding' in page.inner_text('#spoken-match')
            page.click('#spoken-use')
            assert page.input_value('#tutor-question')==raw and (answer(),review())==before
            page.click('#ask-tutor')
            assert 'before you decide' in answer() and review()==before[1]
            keyboard('Give me a clue')
            assert method['retry'] in answer() and method['reason'] not in answer()
            keyboard('Another clue')
            assert method['reasoning']['probe'] in answer() and method['reason'] not in answer()
            assert review()==before[1]
            keyboard(method['answer'])
            assert answer()==method['reason'] and not errors, errors
            print('Tentative transcript confirmed, two keyboard clues, no grading before choice.')
            browser.close()
            raise SystemExit(0)
        page.fill('#spoken-draft',raw.rstrip('.!?')+'?')
        assert 'This is a question' in page.inner_text('#spoken-match')
        assert (answer(),review()) == before
        page.fill('#spoken-draft','not first')
        assert 'No single choice' in page.inner_text('#spoken-match')
        page.fill('#spoken-draft',raw)
        method = courses[c]['lessons'][i]['checkpoint']['method']
        target = method['answer'] if args.reading else page.locator('#teacher-decisions [data-spoken-choice]').first.inner_text()
        if args.reading=='group' and raw.rstrip('.!?')=='0-0-5':
            assert 'dashes between digits' in page.inner_text('#spoken-match')
            edit = page.locator('#spoken-replacements').get_by_text('005 · zero zero five',exact=True)
            edit.click()
            assert page.input_value('#spoken-draft')==target
            page.click('#spoken-replacements button:text-is("Restore my draft")')
            assert page.input_value('#spoken-draft')==raw and (answer(),review())==before
            edit.click()
            raw = target
            print('Confirmed digit group after explicit correction and undo.',flush=True)
        if args.reason:
            assert 'gave a reason' in page.inner_text('#spoken-match')
            assert '“'+method['answer']+'”' in page.inner_text('#spoken-match')
        else:
            assert '“'+target+'”' in page.inner_text('#spoken-match')
        page.click('#spoken-use')
        assert (answer(),review()) == before and page.input_value('#tutor-question')==raw
        page.click('#ask-tutor')
        if args.reason:
            print('Response to synthetic reason',answer(),flush=True)
            if args.reason=='tens' and 'tends' in raw:
                assert 'couldn’t check' in answer() and review()==before[1]
                say('Because 10 tens make a hundred.')
                print('Corrected the misheard word in the reasoning step.',flush=True)
            assert method['reason']==answer()
            assert review()==before[1] and not errors, errors
        else:
            assert method['reason' if target==method['answer'] else 'retry'] in answer()
        page.click('#stage-close')
        print('Ambiguous draft rejection, restored preview, separate confirmation and submission passed.')
        if args.reading:
            assert not errors, errors
            browser.close()
            raise SystemExit(0)
        if args.reason:
            # Repeat via keyboard with an unrecognised reason and a correction.
            page.click('#course-discuss')
            keyboard('Check my method')
            if not courses[c]['lessons'][i]['checkpoint'].get('requireReason'):
                keyboard('Let me explain')
            keyboard(method['answer'])
            assert method['reasoning']['idea'] in page.inner_text('#teacher-decisions')
            say('not '+method['reasoning']['idea'])
            assert review()==before[1]
            keyboard(method['reasoning']['misconception'])
            assert method['reasoning']['probe'] in answer()
            keyboard(method['reasoning']['idea'])
            assert answer()==method['reason'] and not errors, errors
            assert review()['records'][courses[c]['id']+'/'+str(i)]['gap']==1
            print('Keyboard comparison, negation, misconception and supported correction passed.')
            browser.close()
            raise SystemExit(0)
    teachers = page.locator('#teachers [data-teacher]').evaluate_all('els=>els.map(el=>el.dataset.teacher)')
    assert len(set(teachers))==8,teachers
    for index,course in enumerate(courses):
        teacher = teachers[index%8]
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        assert page.text_content('#teacher-name').strip()==teacher
        for i,lesson in enumerate(course['lessons']):
            page.evaluate('([c,i])=>studioLibrary.openCourse(c,i)',[course,i])
            page.click('#course-discuss')
            before = review()
            cp = lesson['checkpoint']
            keyboard('Give me a clue')
            assert answer()==cp['hint']
            keyboard('Another clue')
            assert answer()==cp['nextHint']
            keyboard('Check my method')
            for phase in ['method','transfer']:
                step = cp[phase]
                assert answer()==step['prompt'],answer()
                order = page.locator('[data-spoken-choice]').all_text_contents()
                assert sorted(order)==sorted(step['choices'])
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                for draft in ['first or second','not first','Verst.']:
                    assert not page.evaluate('draft=>studioReplyPreview(draft)',draft)
                say('first or second')
                assert step['prompt'] in answer() and step['reason'] not in answer()
                wrong = next(v for v in step['choices'] if v!=step['answer'])
                keyboard(wrong)
                assert step['retry'] in answer() and step['reason'] not in answer()
                say(wrong)
                assert step['reason'] in answer() and step['prompt'] in answer()
                assert page.locator('[data-spoken-choice]').all_text_contents()==order
                say(['I choose the first one.','I choose the second one.'][order.index(step['answer'])])
                assert answer()==step['reason'] and lesson['check'] not in answer()
                keyboard('Try a new example' if phase=='method' else 'Compare my working')
            assert answer()==lesson['check'] and before==review()
            keyboard('Back to the activity')
            say('Quiz me')
            say(cp['method']['answer'])
            keyboard('Try a new example')
            keyboard(cp['transfer']['answer'])
            assert answer()==cp['transfer']['reason'] and before==review()
            page.click('#stage-close')
            assert not page.evaluate('studioReplyDraft("first")')
            assert not errors,errors
        print(teacher,course['id'],'passed',flush=True)
    browser.close()
