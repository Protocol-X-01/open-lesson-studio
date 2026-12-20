"""Exercise all method branches offline and optional loopback speech using synthetic audio."""
import argparse
from pathlib import Path
import json
import shutil
from functools import partial
import tempfile
from synthetic_voice import synthetic as make_voice
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--speech-port',type=int)
parser.add_argument('--page',type=Path,default=root/'index.html')
args = parser.parse_args()
courses = json.loads((root/'courses/pathways.json').read_text())
method_courses = [*courses, *json.loads((root/'courses/upper-physical.json').read_text())]
origin = f'http://127.0.0.1:{args.speech_port}'

synthetic = partial(make_voice, origin)
with tempfile.TemporaryDirectory() as directory, sync_playwright() as pw:
    flags = []
    if args.speech_port:
        flags = ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                 '--use-file-for-fake-audio-capture='+synthetic(directory)]
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
    page = browser.new_page(viewport={'width':320,'height':720},reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    cases = json.loads((root/'docs/evaluation/discussion-cases.json').read_text())
    count = page.evaluate("""async ([courses,cases]) => {
      const get = id => document.getElementById(id);
      const check = (ok, msg) => { if (!ok) throw Error(msg); };
      const choices = () => [...get('teacher-decisions').children];
      const pick = text => choices().find(b => b.textContent === text).click();
      const answer = () => get('tutor-answer').textContent;
      const submit = input => {
        get('tutor-question').value = input;
        get('tutor-form').requestSubmit();
      };
      let count = 0;
      for (const c of courses) {
        for (const [i,l] of c.lessons.entries()) {
          window.studioLibrary.openCourse(c,i);
          get('course-discuss').click();
          for (const [wrong, clue] of Object.entries(l.coach.rethink)) {
            await submit(wrong);
            check(answer() === 'Try again. '+l.coach.retry[wrong],l.title+' wrong choice');
            if (wrong === Object.keys(l.coach.retry)[0]) pick('Why doesn’t that work?');
            else submit('Why doesn’t that work?');
            check(answer() === clue,l.title+' second clue');
          }
          submit('I still don’t understand');
          check(answer() === l.coach.method.prompt,l.title+' method after second clue');
          const m = l.coach.method;
          check(answer() === m.prompt && document.activeElement === get('teacher-reply'),l.title);
          const order = choices().slice(0,2).map(b => b.textContent);
          const word = l.coach.concept;
          submit('What does '+word.terms[0]+' mean?');
          check(answer() === word.meaning+' '+m.prompt,l.title+' vocabulary in method');
          check(order.every((label,i) => choices()[i].textContent === label),'Swapped during word help');
          submit(m.alternative.endsWith('?')?'I choose '+m.alternative:m.alternative);
          check(answer().includes(m.clue) && !answer().includes(m.reason),l.title+' clue');
          check(order.every((label,i) => choices()[i].textContent === label),'Swapped on retry');
          check(document.body.scrollWidth <= innerWidth,l.title+' overflow');
          submit('I am not sure');
          check(answer().startsWith(m.clue),l.title+' uncertainty');
          submit('a different step');
          check(answer().includes('couldn’t match'),l.title+' unmatched');
          pick(m.alternative);
          check(answer().includes(m.practice.prompt) && !answer().includes(m.reason),l.title+' guided retry');
          pick('Return to my question');
          check(answer().includes(m.prompt) && !answer().includes(m.reason),l.title+' unsolved return');
          check(order.every((label,i) => choices()[i].textContent === label),'Swapped on return');
          submit(order[0] === m.answer ? 'first' : 'second');
          check(answer().startsWith(m.reason) && !answer().includes('undefined'),l.title+' explanation');
          pick('Try the original problem');
          check(answer() === (l.readingPassage ? l.teach+' '+l.try : l.try) && !get('tutor-mode').hidden,l.title+' original');
          pick('Check my method');
          pick(m.answer);
          pick('New problem');
          check(answer() === l.coach.transfer,l.title+' transfer');
          pick('Explain “'+word.terms[0]+'”');
          check(answer() === word.meaning,l.title+' word button');
          pick('Read the problem again');
          check(answer() === l.coach.transfer,l.title+' problem after definition');
          if (l.coach.transferMethod) {
            const follow = l.coach.transferMethod;
            for (const retry of l.coach.transferRetry) {
              submit(retry.values[0]);
              check(answer() === retry.feedback,l.title+' misconception');
              submit(retry.values[0]);
              check(answer() === retry.rethink,l.title+' second approach');
              submit(retry.values[0]);
              check(answer() === l.coach.transferHint,l.title+' return to the transfer hint');
            }
            submit(l.coach.transferAnswers[0]);
            check(answer().endsWith(follow.prompt),l.title+' reasoning question');
            submit('I do not know');
            check(answer().startsWith(follow.clue),l.title+' uncertainty');
            submit('neither');
            check(answer().includes('couldn’t match'),l.title+' unclear response');
            pick(follow.alternative);
            check(answer().startsWith(follow.clue),l.title+' follow-up hint');
            submit(choices()[0].textContent === follow.answer ? 'first' : 'second');
            check(answer().startsWith(follow.reason),l.title+' follow-up reasoning');
            pick('Compare my working');
            check(answer() === l.coach.worked,l.title+' worked solution');
            pick('Back to the first problem');
            check(answer() === (l.readingPassage ? l.teach+' '+l.try : l.try) && !get('tutor-mode').hidden,l.title+' restored');
          } else {
            const {ideas,connect} = l.coach.discussion;
            const [first,second] = cases[l.title];
            get('tutor-question').scrollIntoView({block:'start'});
            await submit(first);
            const board = get('teacher-reply').parentElement.getBoundingClientRect();
            check(board.top >= -1 && (board.height > innerHeight || board.bottom <= innerHeight+1),
              l.title+' board clipped after text entry '+board.top);
            check(answer() === ideas[0].ask,l.title+' first cue');
            submit('Explain '+word.terms[0]);
            check(answer() === word.meaning,l.title+' word during discussion');
            submit(second);
            check(answer() === connect,l.title+' linked discussion');
            pick('Read the problem again');
            submit('I meant something different');
            pick('Choose my topic');
            check(choices()[0].textContent === ideas[0].label,l.title+' topic labels');
            submit('I choose the first one.');
            check(answer() === ideas[0].ask,l.title+' spoken topic');
            pick('Choose my topic');
            pick(ideas[1].label);
            check(answer() === ideas[1].ask,l.title+' change topic');
            submit(first);
            check(answer() === connect,l.title+' link after clarification');
            check(document.activeElement === get('teacher-reply'),l.title+' discussion focus');
            check(document.body.scrollWidth <= innerWidth,l.title+' discussion overflow');
            pick('Read the problem again');
            submit(second);
            check(answer() === ideas[1].ask,l.title+' reset');
            submit(first);
            check(answer() === connect,l.title+' reverse order');
            pick('Compare my working');
            check(answer() === l.coach.worked,l.title+' comparison');
            submit(first);
            check(answer() === ideas[0].ask,l.title+' restart after comparison');
            pick('Back to the first problem');
            check(answer() === (l.readingPassage ? l.teach+' '+l.try : l.try) && !get('tutor-mode').hidden,l.title+' restored');
          }
          get('stage-close').click();
          check(!answer() && !choices().length,'Stale dialogue');
          count++;
        }
      }
      return count;
    }""",[method_courses,cases])
    print(count,'method conversations passed',flush=True)
    assert count == sum(len(c["lessons"]) for c in method_courses) and not errors, errors
    reflections = set()
    claim_reflections = set()
    for teacher in json.loads((root/'teacher-introductions.json').read_text()):
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        page.click('#stage-close')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.select_option('#course-path','england')
        page.select_option('#course-stage','ks1')
        page.select_option('#course-subject','Mathematics')
        page.click('#course-steps button:first-child')
        page.click('#course-discuss')
        decisions = page.locator('#teacher-decisions')
        decisions.get_by_text('Check my method',exact=True).press('Enter')
        method = courses[0]['lessons'][0]['coach']['method']
        decisions.get_by_text(method['answer'],exact=True).press('Enter')
        result = page.inner_text('#tutor-answer')
        assert result.startswith(method['reason']) and 'undefined' not in result, result
        assert page.locator('#teacher-reply:focus').count() == 1
        reflections.add(result)
        page.click('#stage-close')
        page.locator('#course-claim').press('Enter')
        claim = courses[0]['lessons'][0]['coach']['discussion']['test']
        assert claim['claim'] in page.inner_text('#tutor-answer')
        decisions.get_by_text(claim['alternative'],exact=True).press('Enter')
        assert page.inner_text('#tutor-answer').startswith(claim['clue'])
        decisions.get_by_text(claim['answer'],exact=True).press('Enter')
        result = page.inner_text('#tutor-answer')
        assert result.startswith(claim['reason']) and 'undefined' not in result, result
        claim_reflections.add(result)
        page.keyboard.press('Escape')
        assert page.locator('#course-claim:focus').count() == 1
    assert len(reflections) == len(claim_reflections) == 8
    print('Eight teacher reflections passed',flush=True)
    if args.speech_port:
        # Test lesson controls before opening the virtual teacher or requesting a microphone.
        buttons_ready = '[data-speak-answer]:not([hidden])'
        page.route('**/api/speech/status',lambda route: route.fulfill(json={'tts':True,'stt':False}))
        with page.expect_response('**/api/speech/status'):
            page.goto(origin)
        page.click('#welcome-skip')
        assert page.locator(buttons_ready).count() == 0
        page.unroute('**/api/speech/status')
        page.goto(origin)
        page.click('#welcome-skip')
        page.wait_for_function("document.querySelectorAll('[data-speak-answer]:not([hidden])').length === 3")
        print('Listening controls follow local pack availability',flush=True)
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.select_option('#course-path','england')
        page.select_option('#course-stage','ks1')
        page.select_option('#course-subject','Mathematics')
        page.click('#course-steps button:nth-child(2)')
        page.click('#course-discuss')
        page.wait_for_function("document.getElementById('tutor-status').textContent.includes('Local model detected')")
        page.fill('#tutor-question','5p')
        with page.expect_response('**/api/tutor') as retry:
            page.click('#ask-tutor')
        assert retry.value.json()['source'] == 'lesson'
        page.get_by_role('button',name='Why doesn’t that work?',exact=True).click()
        assert page.inner_text('#tutor-answer') == courses[0]['lessons'][1]['coach']['rethink']['5p']
        page.fill('#tutor-question','15p because I added the price to the pound.')
        with page.expect_response('**/api/tutor') as result:
            page.click('#ask-tutor')
        assert result.value.json()['source'] == 'lesson'
        buttons = page.locator('#teacher-decisions button').all_inner_texts()
        spoken = []
        page.on('request',lambda req: spoken.append(req.post_data_json['text'])
                if req.url.endswith('/api/speech/speak') else None)
        page.click('#hear-tutor')
        page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
        assert spoken == [page.inner_text('#tutor-answer'),'First. '+buttons[0],'Second. '+buttons[1]],spoken
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_timeout(4100)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=90000)
        transcript = page.input_value('#spoken-draft')
        assert 'first' in transcript.lower(),transcript
        page.click('#spoken-use')
        assert page.input_value('#tutor-question') == transcript
        page.click('#ask-tutor')
        method = courses[0]['lessons'][1]['coach']['method']
        expected = method['reason'] if buttons[0] == method['answer'] else method['clue']
        assert expected in page.inner_text('#tutor-answer'), (transcript,page.inner_text('#tutor-answer'))
        print('Synthetic spoken first choice and spoken options passed',transcript)
        lesson = courses[0]['lessons'][1]['coach']
        if buttons[0] != method['answer']:
            decisions.get_by_text(method['answer'],exact=True).click()
        decisions.get_by_text('New problem',exact=True).click()
        page.fill('#tutor-question','67p')
        page.click('#ask-tutor')
        assert lesson['transferRetry'][0]['feedback'] in page.inner_text('#tutor-answer')
        page.fill('#tutor-question','33p')
        page.click('#ask-tutor')
        follow = lesson['transferMethod']
        assert follow['prompt'] in page.inner_text('#tutor-answer')
        buttons = decisions.locator('button').all_inner_texts()
        spoken.clear()
        page.click('#hear-tutor')
        page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
        assert spoken == [page.inner_text('#tutor-answer'),'First. '+buttons[0],'Second. '+buttons[1]],spoken
        page.fill('#tutor-question',transcript)
        page.click('#ask-tutor')
        expected = follow['reason'] if buttons[0] == follow['answer'] else follow['clue']
        assert expected in page.inner_text('#tutor-answer')
        print('Spoken transfer choices and replayed transcript passed')
        page.click('#stage-close')
        page.click('#course-steps button:first-child')
        page.click('#course-claim')
        test = courses[0]['lessons'][0]['coach']['discussion']['test']
        buttons = decisions.locator('button').all_inner_texts()
        spoken.clear()
        page.click('#hear-tutor')
        page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
        assert test['claim'] in spoken[0]
        assert spoken == [page.inner_text('#tutor-answer'),'First. '+buttons[0],'Second. '+buttons[1]],spoken
        page.fill('#tutor-question',transcript)
        page.click('#ask-tutor')
        expected = test['reason'] if buttons[0] == test['answer'] else test['clue']
        assert expected in page.inner_text('#tutor-answer')
        print('Spoken fictional claim and both replies matched the visible choices')
    assert not errors, errors
    browser.close()
    if args.speech_port:
        story = next(c for c in courses if c['lessons'][0]['title'] == 'Find a telling detail')
        coach = story['lessons'][0]['coach']
        flags[-1] = '--use-file-for-fake-audio-capture='+synthetic(directory,'Maybe she wants privacy.')
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
        page = browser.new_page(viewport={'width':390,'height':844})
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('course => window.studioLibrary.openCourse(course,0)',story)
        page.click('#course-discuss')
        decisions = page.locator('#teacher-decisions')
        for label in ['Check my method',coach['method']['answer'],'New problem']:
            decisions.get_by_text(label,exact=True).click()
        assert page.inner_text('#tutor-answer') == coach['transfer']
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_timeout(4400)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=90000)
        transcript = page.input_value('#spoken-draft')
        assert 'privacy' in transcript.lower(),transcript
        page.click('#spoken-use')
        page.click('#ask-tutor')
        assert page.inner_text('#tutor-answer') == coach['discussion']['ideas'][0]['ask']
        with page.expect_response('**/api/speech/speak',timeout=90000) as speech:
            page.click('#hear-tutor')
        assert speech.value.ok and speech.value.request.post_data_json['text'] == page.inner_text('#tutor-answer')
        page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
        page.fill('#tutor-question','Or she could be packing up.')
        page.click('#ask-tutor')
        assert page.inner_text('#tutor-answer') == coach['discussion']['connect']
        assert not errors,errors
        print('Synthetic spoken story interpretation, teacher speech and typed alternative passed',transcript)
        browser.close()

        flags[-1] = '--use-file-for-fake-audio-capture='+synthetic(directory,'What does change mean?')
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
        page = browser.new_page(viewport={'width':360,'height':740})
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('course => window.studioLibrary.openCourse(course,1)',courses[0])
        page.click('#course-discuss')
        decisions = page.locator('#teacher-decisions')
        for label in ['Check my method',lesson['method']['answer'],'New problem']:
            decisions.get_by_text(label,exact=True).click()
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_timeout(4400)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=90000)
        transcript = page.input_value('#spoken-draft')
        page.click('#spoken-use')
        page.click('#ask-tutor')
        assert page.inner_text('#tutor-answer') == lesson['concept']['meaning'],transcript
        page.click('#hear-tutor')
        page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
        page.fill('#tutor-question','33p')
        page.click('#ask-tutor')
        assert lesson['transferMethod']['prompt'] in page.inner_text('#tutor-answer')
        assert not errors,errors
        print('Spoken definition and return to transfer passed',transcript)
        browser.close()

        flags[-1] = '--use-file-for-fake-audio-capture='+synthetic(directory,'I got thirty-three pence.','Maya')
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
        page = browser.new_page(viewport={'width':360,'height':780},reduced_motion='reduce')
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('#review-list summary')
        page.check('#review-opt-in')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('course => window.studioLibrary.openCourse(course,1)',courses[0])
        page.click('#course-discuss')
        decisions = page.locator('#teacher-decisions')
        for label in ['Check my method',lesson['method']['answer'],'New problem']:
            decisions.get_by_text(label,exact=True).click()
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_timeout(5100)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=90000)
        transcript = page.input_value('#spoken-draft')
        page.click('#spoken-use')
        assert page.input_value('#tutor-question') == transcript
        page.click('#ask-tutor')
        if page.inner_text('#tutor-answer').startswith('Did you mean'):
            decisions.get_by_text('Use 33p',exact=True).press('Enter')
        assert page.inner_text('#tutor-answer').endswith(lesson['transferMethod']['prompt']),transcript
        page.click('#hear-tutor')
        page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
        assert page.evaluate('window.studioReview.snapshot().records') == {}
        decisions.get_by_text(lesson['transferMethod']['alternative'],exact=True).press('Enter')
        decisions.get_by_text(lesson['transferMethod']['answer'],exact=True).press('Enter')
        plan = page.evaluate('window.studioReview.snapshot().records')
        assert list(plan) == [courses[0]['id']+'/1'] and next(iter(plan.values()))['gap'] == 1,plan
        assert not errors,errors
        print('Spoken money answer and method playback passed',transcript)
        browser.close()

        # One short English reply was misidentified with automatic language detection.
        for course in courses:
            for step, item in enumerate(course['lessons']):
                check = item['coach'].get('figureStep')
                if not check:
                    continue
                flags[-1] = '--use-file-for-fake-audio-capture='+synthetic(directory,check['answer']+'.','Robin')
                browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
                page = browser.new_page(viewport={'width':360,'height':780},reduced_motion='reduce')
                page.on('pageerror',lambda error: errors.append(str(error)))
                page.goto(origin)
                page.click('#welcome-skip')
                page.click('a[href="#school-courses"]:not([data-stage])')
                page.evaluate('([course,step]) => window.studioLibrary.openCourse(course,step)',[course,step])
                page.click('#course-discuss')
                page.locator('#teacher-decisions').get_by_text(check['label'],exact=True).click()
                page.click('[data-speak-answer=tutor]')
                page.click('#mic-start')
                page.wait_for_timeout(3600)
                with page.expect_request('**/api/speech/transcribe') as audio:
                    page.click('#mic-finish')
                assert audio.value.headers.get('content-language') == 'en'
                page.wait_for_selector('#spoken-use',timeout=90000)
                transcript = page.input_value('#spoken-draft')
                page.click('#spoken-use')
                assert page.input_value('#tutor-question') == transcript
                page.click('#ask-tutor')
                assert page.inner_text('#tutor-answer') == check['reason'], transcript
                assert not errors, errors
                print('Spoken figure step passed',check['label'],transcript)
                browser.close()

        # A plausible result can come with a faulty explanation. The learner
        # must justify the operation and then handle a change to the problem.
        box = next(c for c in courses if c['id']=='us-ks2-mathematics')
        coach = box['lessons'][1]['coach']
        phrase = 'I got six inches because I multiplied the numbers.'
        flags[-1] = '--use-file-for-fake-audio-capture='+synthetic(directory,phrase,'Maya')
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
        page = browser.new_page(viewport={'width':360,'height':780},reduced_motion='reduce')
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('course => window.studioLibrary.openCourse(course,1)',box)
        page.click('#course-discuss')
        decisions = page.locator('#teacher-decisions')
        for label in ['Check my method',coach['method']['answer'],'New problem']:
            decisions.get_by_text(label,exact=True).click()
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_timeout(5300)
        with page.expect_request('**/api/speech/transcribe') as audio:
            page.click('#mic-finish')
        assert 'content-language' not in audio.value.headers
        page.wait_for_selector('#spoken-use',timeout=90000)
        transcript = page.input_value('#spoken-draft')
        page.click('#spoken-use')
        assert page.input_value('#tutor-question') == transcript
        page.click('#ask-tutor')
        first = coach['reasoningStep']
        assert page.inner_text('#tutor-answer').endswith(first['prompt']),transcript
        decisions.get_by_text(first['alternative'],exact=True).press('Enter')
        assert page.inner_text('#tutor-answer').startswith(first['clue'])
        decisions.get_by_text(first['answer'],exact=True).press('Enter')
        assert page.inner_text('#tutor-answer') == first['reason']+' '+coach['transferMethod']['prompt']
        decisions.get_by_text(coach['transferMethod']['answer'],exact=True).press('Enter')
        assert page.inner_text('#tutor-answer').startswith(coach['transferMethod']['reason'])
        assert not errors,errors
        print('Spoken explanation, correction and variation passed',transcript)
        browser.close()
