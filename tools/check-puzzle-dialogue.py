"""Probe the two puzzles with each teacher using synthetic learner explanations."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
import wave
from synthetic_voice import synthetic
from playwright.sync_api import sync_playwright

cases = {
    'Maya': ('Two because I only counted the first pair', 'Six because the pause counts as a tap'),
    'Daniel': ('The gate because I saw it first', 'The tree because I remember the first walk'),
    'Anika': ('Water temperature because it has to be fair', 'Yes because both cups have sugar'),
    'Robin': ('It disappears because there is no sound', 'Three because I counted the last tap'),
    'Samira': ('The wall gets brighter because the torch is on', 'It stays in place because the wall is still there'),
    'Rafael': ('It must stay visible because it is part of the leaf', 'It certainly ends here because I cannot see it'),
    'Alex': ('Two quarters is longer because two is bigger than one', 'Two sixths because we shaded two before'),
    'Elena': ('A full-size football because it is round', 'It proves it because peas are green'),
}
# Anchors from the teacher's counterexample, absent in the generic check.
cues = {
    'Maya': ('later taps', 'long breath'),
    'Daniel': ('turn around', 'old map'),
    'Anika': ('everything identical', 'both cups are cold'),
    'Robin': ('Hum a steady tune', 'Freeze your hands'),
    'Samira': ('passes beside it', 'one spot on the wall'),
    'Rafael': ('A hair', 'end of a pencil'),
    'Alex': ('toast', 'swap quarters'),
    'Elena': ('bowling ball', 'green marble')
}
checks = {
    'Maya': ('Keep them up','Hearing a tap'),
    'Daniel': ('At the bench','Tree to bench'),
    'Anika': ('How warm the water is','How fast we stir'),
    'Robin': ('Keep swaying in the gap','Boxes with a tap'),
    'Samira': ('The coaster','Nothing'),
    'Rafael': ('A magnifying glass','Possibly'),
    'Alex': ('One quarter','Two groups'),
    'Elena': ('The size of the pocket','It could')
}
variations = {
    'Maya': ('I counted in pairs.', 'Just the grouping'),
    'Daniel': ('I drew the route.', 'The pond'),
    'Anika': ('I kept the cups the same.', 'Water temperature'),
    'Robin': ('I used my fingers.', 'Three'),
    'Samira': ('I imagined the light.', 'Yes'),
    'Rafael': ('I looked at the edge.', 'Look from the other side'),
    'Alex': ('I made a fold.', 'No'),
    'Elena': ('I thought of a green bead.', 'A thread runs through it')
}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--revisions',action='store_true')
parser.add_argument('--baseline',action='store_true')
parser.add_argument('--port',type=int)
parser.add_argument('--speech', action='store_true')
parser.add_argument('--spoken-reasons', action='store_true')
args = parser.parse_args()
if (args.speech or args.spoken_reasons) and (not args.port or args.baseline):
    parser.error('Use --speech with --port on the current classroom')
with tempfile.TemporaryDirectory() as directory, sync_playwright() as pw:
    origin = f'http://127.0.0.1:{args.port}'
    if args.spoken_reasons:
        corrections = dict(zip(cases, ['four taps', 'the tree', 'cube size and water amount',
            'the beat continues', 'a dark patch appears', 'it can fade from view', 'they match', 'a pea'], strict=True))
        for name, attempts in cases.items():
            phrase = 'Wait, I meant ' + corrections[name] if args.revisions else attempts[0]
            audio = synthetic(origin, directory, phrase + '.', teacher=name)
            with wave.open(audio, 'rb') as recording:
                duration = recording.getnframes() / recording.getframerate()
            flags = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
                     '--use-file-for-fake-audio-capture=' + audio]
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags)
            page = browser.new_page(viewport={'width':360,'height':800})
            posts = []
            page.on('request', lambda req: posts.append(req.url) if req.url.endswith('/api/tutor') else None)
            page.goto(origin + '/#meet-teachers')
            page.click('#welcome-skip')
            page.click('#choose-teacher')
            page.click(f'#teachers [data-teacher="{name}"]')
            page.click('#teacher-game')
            if args.revisions:
                page.locator('#teacher-decisions').get_by_text(attempts[0].split(' because')[0],exact=True).click()
                assert page.get_attribute('#teacher-stage','data-puzzle') == 'question'
            prompt = page.inner_text('#tutor-answer')
            page.click('[data-speak-answer=tutor]')
            assert not page.is_checked('#count-only')
            page.click('#mic-start')
            page.wait_for_timeout(int(1000 * (duration - 2)))
            page.click('#mic-finish')
            page.wait_for_selector('#spoken-use', timeout=90000)
            draft = page.input_value('#spoken-draft')
            submitted = draft
            if args.revisions:
                replacements = page.locator('#spoken-replacements')
                choices = page.locator('#teacher-decisions [data-spoken-choice]').all_text_contents()
                assert replacements.locator('button:visible').all_text_contents() == choices
                assert page.eval_on_selector('#spoken-answer-dialog','el=>el.scrollWidth<=el.clientWidth')
                right = next(c for c in choices if c != attempts[0].split(' because')[0])
                replacement = replacements.get_by_text(right,exact=True)
                replacement.press('Enter')
                assert page.input_value('#spoken-draft') == right
                assert not page.input_value('#tutor-question') and page.inner_text('#tutor-answer') == prompt
                replacements.get_by_text('Restore my draft',exact=True).click()
                assert page.input_value('#spoken-draft') == draft
                if draft.strip('.,!?').lower() != phrase.lower():
                    replacement.click()
                    submitted = right
            page.click('#spoken-use')
            assert submitted and page.input_value('#tutor-question') == submitted
            assert not page.input_value('#spoken-draft') and not page.inner_text('#spoken-replacements')
            assert page.inner_text('#tutor-answer') == prompt
            page.click('#ask-tutor')
            reply = page.inner_text('#tutor-answer')
            print(json.dumps(dict(teacher=name, transcript=draft, submitted=submitted, reply=reply, posts=len(posts)),
                             ensure_ascii=False), flush=True)
            assert not posts
            if args.revisions:
                assert page.get_attribute('#teacher-stage','data-puzzle') == 'result', (name, draft)
            else:
                assert prompt in reply and cues[name][0] in reply, (name, draft)
            browser.close()
        raise SystemExit(0)
    if args.speech:
        flags = ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                 '--use-file-for-fake-audio-capture='+synthetic(origin,directory)]
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
        page = browser.new_page(viewport={'width':360,'height':800})
        spoken, languages, requests = [], [], []
        def observe(request):
            if request.url.endswith('/api/speech/speak'):
                spoken.append(request.post_data_json['text'])
            elif request.url.endswith('/api/speech/transcribe'):
                languages.append(request.headers.get('content-language'))
            elif request.url.endswith('/api/tutor'):
                requests.append(request.url)
        page.on('request',observe)
        page.goto(origin+'/#meet-teachers')
        page.click('#welcome-skip')
        page.click('#choose-teacher')
        page.click('#teachers [data-teacher=Maya]')
        page.click('#teacher-game')
        page.fill('#tutor-question', cases['Maya'][0])
        page.click('#ask-tutor')
        options = page.locator('#teacher-decisions button').all_inner_texts()
        before = page.inner_text('#tutor-answer')
        assert checks['Maya'][0] in options
        page.click('#hear-tutor')
        page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
        assert spoken == [' '.join(before.split()),'First. '+options[0],'Second. '+options[1]],spoken
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_timeout(4100)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=90000)
        draft = page.input_value('#spoken-draft')
        assert 'first' in draft.lower() and languages==['en'],(draft,languages)
        page.click('#spoken-use')
        assert page.input_value('#tutor-question')==draft and page.inner_text('#tutor-answer')==before
        page.click('#ask-tutor')
        expected = 'Keep those fingers up' if options[0]==checks['Maya'][0] else 'remember the taps'
        assert expected in page.inner_text('#tutor-answer') and not requests,(draft,options,page.inner_text('#tutor-answer'))
        print('Synthetic voice, two spoken choices, reviewed transcript and selected step passed',draft)
        browser.close()
        raise SystemExit(0)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':360,'height':800},reduced_motion='reduce')
    page.set_default_timeout(10000)
    posts, errors = [], []
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('request',lambda r:posts.append(r.url) if r.method=='POST' else None)
    url = f'http://127.0.0.1:{args.port}/' if args.port else args.page.resolve().as_uri()
    page.goto(url+'#meet-teachers')
    page.click('#welcome-skip')
    board = page.locator('#tutor-answer')
    choices = page.locator('#teacher-decisions button')
    def ask(text):
        page.fill('#tutor-question', text)
        page.click('#ask-tutor')
        page.locator('#ask-tutor:enabled').wait_for(timeout=120000)
    for name, attempts in cases.items():
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{name}"]')
        for i, attempt in enumerate(attempts):
            page.click('#teacher-game')
            if args.port:
                page.get_by_text('Local model detected',exact=False).first.wait_for()
            if i:
                wrong = attempts[0].split(' because')[0]
                right = next(c for c in choices.all_inner_texts() if c!=wrong)
                page.locator('#teacher-decisions').get_by_text(right,exact=True).click()
                page.get_by_text('Try the next puzzle',exact=True).click()
            prompt = board.inner_text()
            original = choices.all_inner_texts()
            wrong = attempt.split(' because')[0]
            assert wrong in original
            if args.revisions:
                right_answer = next(c for c in original if c != wrong)
                def restart_round():
                    page.click('#teacher-game')
                    if i:
                        page.locator('#teacher-decisions').get_by_text(right,exact=True).click()
                        page.get_by_text('Try the next puzzle',exact=True).click()
                def result():
                    return page.get_attribute('#teacher-stage','data-puzzle') == 'result'
                ask('Clue.')
                hint = not result() and prompt in board.inner_text() and sorted(choices.all_inner_texts()) == sorted(original)
                restart_round()
                ask(wrong)
                ask('Wait, I meant ' + right_answer + '.')
                revised = result()
                restart_round()
                ask(attempt)
                ask('Can I try again?')
                returned = prompt in board.inner_text() and sorted(choices.all_inner_texts()) == sorted(original)
                restart_round()
                ask('I didn’t mean ' + right_answer + '.')
                rejected = not result()
                restart_round()
                ask('I meant ' + wrong + ' or ' + right_answer + '.')
                ambiguous = not result()
                restart_round()
                ask(attempt)
                ask('Actually, I meant ' + checks[name][i] + '.')
                step = prompt in board.inner_text() and sorted(choices.all_inner_texts()) == sorted(original)
                restart_round()
                ask('I meant ' + right_answer + ' because I guessed zebra.')
                ungraded = not result() and 'zebra' not in board.inner_text() and checks[name][i] in choices.all_inner_texts()
                outcomes = dict(hint=hint,revised=revised,returned=returned,rejected=rejected,
                                ambiguous=ambiguous,step=step,ungraded=ungraded)
                print(json.dumps(dict(teacher=name,round=i+1,**outcomes)),flush=True)
                assert not errors and not posts
                if not args.baseline:
                    assert all(outcomes.values()), (name, i, outcomes)
                continue
            if not args.baseline:
                # Same claim, different reason. Test that the claim alone
                # cannot trigger a diagnosis or expose the private text.
                ask(wrong + ' because I guessed zebra')
                assert cues[name][i] not in board.inner_text() and 'zebra' not in board.inner_text()
                assert board.inner_text().count(prompt)==1
                ask('Could we try another way?')
                assert 'Try another example' in page.text_content('#stage-board-label')
                assert checks[name][i] in choices.all_inner_texts()
                assert board.inner_text().count(prompt)==1
                ask(attempt.replace(' because ', ', since ') + '.')
                assert cues[name][i] in board.inner_text()
                assert board.inner_text().count(prompt)==1
                page.click('#teacher-game')
                if i:
                    page.locator('#teacher-decisions').get_by_text(right,exact=True).click()
                    page.get_by_text('Try the next puzzle',exact=True).click()
            ask(attempt)
            print(json.dumps(dict(teacher=name,round=i+1,retained=prompt in board.inner_text(),
                reply=board.inner_text(),posts=len(posts)),ensure_ascii=False),flush=True)
            if args.baseline:
                if args.port: break
                continue
            assert prompt in board.inner_text() and not posts
            check = checks[name][i]
            options = choices.all_inner_texts()
            assert len(options)==2 and check in options
            assert page.locator('#teacher-decisions [data-spoken-choice]').count()==2
            initial = board.inner_text()
            assert cues[name][i] in initial and initial.count(prompt)==1
            ask('First.' if options[0]!=check else 'Second.')
            assert board.inner_text().startswith(initial) and board.inner_text()!=initial
            assert choices.all_inner_texts()==options
            ask('I don’t know.')
            assert choices.all_inner_texts()==options
            ask('I choose the first one.' if options[0]==check else 'Option two.')
            assert prompt in board.inner_text() and sorted(choices.all_inner_texts())==sorted(original)
            ask('2' if name=='Maya' and i==0 else wrong)
            assert prompt in board.inner_text()
            ask(wrong)
            assert check in choices.all_inner_texts()
            ask(check)
            answer = next(c for c in original if c!=wrong)
            ask(answer)
            assert ('Nicely reasoned' if i else 'Compare ideas') in page.text_content('#stage-board-label')
            ask('Why?')
            assert check in choices.all_inner_texts()
            ask(check)
            ask(answer)
            idea, prediction = variations[name]
            if i:
                page.get_by_text('Test my idea',exact=True).click()
            else:
                ask(idea)
            assert prediction in choices.all_inner_texts()
            task = board.inner_text()
            assert task!=prompt
            assert page.locator('#teacher-rhythm').is_visible() == (name in ('Maya','Robin'))
            ask(next(text for text in choices.all_inner_texts() if text!=prediction))
            assert board.inner_text().startswith(task) and board.inner_text()!=task
            ask(prediction)
            assert 'Compare your prediction' in page.text_content('#stage-board-label')
            ask('Why?')
            assert board.inner_text().startswith(task)
            ask(prediction)
            if not i:
                ask('Next puzzle.')
                assert attempts[1].split(' because')[0] in choices.all_inner_texts()
            assert page.evaluate('document.body.scrollWidth <= innerWidth')
            assert not posts
        if args.baseline and args.port: break
    if not args.baseline and not args.revisions:
        page.click('#teacher-game')
        ask('I think a pea because the football is tiny.')
        assert checks['Elena'][0] in choices.all_inner_texts()
        page.click('#leave-puzzle')
        assert page.locator('#tutor-question').evaluate('e=>e===document.activeElement')
        assert not posts
        ask('9 x 4')
        assert '36' in board.inner_text()
        if args.port:
            assert len(posts)==1 and posts[0].endswith('/api/tutor')
        page.click('#stage-close')
        assert not board.text_content()
    assert not errors,errors
    browser.close()
