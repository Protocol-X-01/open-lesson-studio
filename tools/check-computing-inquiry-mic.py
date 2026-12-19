"""Synthetic computing questions, explicit confirmation and local teacher audio."""
import argparse
import io
import subprocess
import wave
import json
from pathlib import Path
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
group = parser.add_mutually_exclusive_group()
group.add_argument('--lamp-followup',action='store_true',help='Check follow-ups on an active binary sum')
group.add_argument('--lamps',action='store_true')
group.add_argument('--gate',action='store_true')
group.add_argument('--chart-method',action='store_true',help='Check an explained chart answer before accepting the length')
group.add_argument('--chart',action='store_true',help='Change scale and confirm a synthetic fractional answer with each voice')
args = parser.parse_args()
bike = args.gate or args.chart or args.chart_method
origin = f'http://127.0.0.1:{args.port}'
root = Path(__file__).resolve().parents[1]
courses = [c for c in json.loads((root/'courses/pathways.json').read_text()) if c['id'].endswith('ks3-computing')]
def listen_back(page,audio):
    """Check a synthetic replay through local ASR. No real microphone or saved audio."""
    pcm = subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:0','-ar','16000','-ac','1',
                          '-f','s16le','pipe:1'],input=audio,capture_output=True,check=True).stdout
    buffer = io.BytesIO()
    with wave.open(buffer,'wb') as wav:
        wav.setparams((1,2,16000,0,'NONE','not compressed'))
        wav.writeframes(bytes(8000)+pcm+bytes(16000))
    response = page.request.post(origin+'/api/speech/transcribe',data=buffer.getvalue(),
                                 headers={'Content-Type':'audio/wav','Origin':origin},timeout=90000)
    assert response.ok,response.status
    return response.json()['text']


voices = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Elena','Alex']
pairs = [
    ('What if I change zero one zero one to one one zero one?', '0101','1101'),
    ('Is zero one one zero bigger than one zero zero zero?', '0110','1000'),
    ('What if I add one one one one and zero zero zero one?', '1111','0001')
]
gate = [
    (0,'What if a bike arrives exactly at eight twenty?',None,'Count from'),
    (1,'What if two bikes arrive at the same time?',None,'Two bikes enter'),
    (2,'How many blocks for seven bikes at two bikes per block?',None,'Show 7 bikes'),
    (1,'Three crossings.','Check 3 crossings','Your prediction fits'),
    (2,'Fourteen blocks.','Check 14 blocks','That multiplies'),
    (2,'Three and a half blocks.','Check 3.5 blocks','Your prediction fits')
]
if args.chart:
    gate = [(2,text,'Check '+label+' blocks','fits the first key' if old else 'Your prediction fits')
            for text,label,old in [
                ('Three and a half blocks.','3.5',True),
                ('One and three quarters.','1.75',False),
                ('One and three quarter blocks.','1.75',False),
                ('Three point five blocks.','3.5',True),
                ('One point seven five blocks.','1.75',False),
                ('Three and one half blocks.','3.5',True),
                ('One and three quarters of a block.','1.75',False),
                ('Three and a half blocks.','3.5',True)]]
if args.chart_method:
    gate = [
        (2,'Three and a half blocks because I multiplied by two.','Check the method for 3.5 blocks','multiplication would count'),
        (2,'Three and a half blocks because I divided by two.','Check the method for 3.5 blocks','going backwards')
    ]
if bike:
    voices = voices[:len(gate)]
if args.lamp_followup:
    args.lamps = True
    pairs = [
        ('Will it overflow?','0011','0001'),
        ('Will I need a fifth lamp?','1111','0001'),
        ('What if I swap the rows?','0001','0011')
    ]
if args.lamps:
    voices = voices[:len(pairs)]
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    for n,teacher in enumerate(voices):
        course,index = courses[(n%6)//3],n%3
        if bike:
            index,utterance,preview,fragment = gate[n]
            course = courses[1]
        coach = course['lessons'][index]['coach']
        inquiry = coach['concept']['inquiry']
        follow = n>=6 and not bike
        if not bike:
            utterance = 'What do you mean?' if follow else inquiry['questions'][0]
        if args.lamps:
            utterance,a,b = pairs[n]
        wav = synthetic(origin,folder,utterance,teacher)
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+wav])
        page = browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        page.click('#stage-close')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('([c,i])=>window.studioLibrary.openCourse(c,i)',[course,index])
        page.click('#course-discuss')
        if args.lamp_followup:
            text = 'What if I add '+('1111' if n==1 else '0011')+' and 0001?'
            page.fill('#tutor-question',text)
            page.locator('#ask-tutor').press('Enter')
            if n==2:
                page.locator('#teacher-decisions').get_by_text('Yes',exact=True).click()
                assert 'makes 0100' in page.inner_text('#tutor-answer')
        if follow:
            page.locator('#teacher-decisions').get_by_text(inquiry['questions'][0],exact=True).click()
        if bike and preview:
            label = 'Build a gate log' if index==1 else 'Try a chart key'
            page.locator('#teacher-decisions').get_by_text(label,exact=True).click()
        if args.chart:
            def submit(text):
                page.fill('#tutor-question',text)
                page.locator('#ask-tutor').press('Enter')
            submit('7/2 blocks')
            assert 'Draw 3.5 blocks' in page.inner_text('#tutor-answer')
            submit('What about four bikes per block?')
            assert '7 bikes' in page.inner_text('#tutor-answer') and '4 bikes per block' in page.inner_text('#tutor-answer')
        before = page.inner_text('#tutor-answer')
        saved = page.evaluate('studioReview.snapshot()')
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        # Chromium loops the WAV when it runs out. Stop short replies before
        # the next loop so the recognizer receives only one utterance.
        page.wait_for_timeout(4000 if args.lamp_followup else 6200 if args.chart_method else 4100 if bike and preview else 7500 if args.lamps or bike else 4700)
        page.click('#mic-finish')
        draft = page.locator('#spoken-draft')
        draft.wait_for(timeout=90000)
        heard = draft.input_value()
        matched = page.evaluate('([c,s,b])=>Boolean(studioWrittenReply.inquiry(c,s,b))',[coach,heard,before])
        if args.lamps:
            if args.lamp_followup:
                preview_text = page.inner_text('#spoken-match')
                matched = f'Check row A ({a}) and row B ({b})' in preview_text and ('fifth lamp' if n<2 else 'send a carry') in preview_text
            else:
                panel = page.evaluate('([c,s])=>studioWrittenReply.panelExperiment(c,s)',[coach,heard])
                matched = bool(panel and (panel['a'],panel['b'])==(a,b))
        if bike:
            if preview:
                matched = preview in page.inner_text('#spoken-match')
                if args.chart_method:
                    prompt = page.evaluate('''text=>studioWrittenReply.chartReason(
                        studioWrittenReply.gateTask('chart',[7,2]),text)?.step.prompt''',heard)
                    matched = matched and fragment in (prompt or '')
                if args.chart:
                    accepted = ['Check 3.5 blocks','Check 3½ blocks','Check 3 1/2 blocks'] if '3.5' in preview else [
                        'Check 1.75 blocks','Check 1¾ blocks','Check 1 3/4 blocks']
                    matched = any(x in page.inner_text('#spoken-match') for x in accepted)
            else:
                matched = page.evaluate('([c,s,u])=>studioWrittenReply.gateExperiment(c,s)?.prompt===studioWrittenReply.gateExperiment(c,u).prompt',[coach,heard,utterance])
        if args.lamp_followup:
            controls = page.locator('#spoken-replacements')
            recovery = 'What if I swap the rows?' if n==2 else 'Will it overflow?'
            controls.get_by_text(recovery,exact=True).press('Enter')
            assert draft.input_value()==recovery and page.inner_text('#tutor-answer')==before
            assert f'Check row A ({a}) and row B ({b})' in page.inner_text('#spoken-match')
            controls.get_by_text('Restore my draft',exact=True).press('Enter')
            assert draft.input_value()==heard and page.inner_text('#tutor-answer')==before
            if not matched:
                controls.get_by_text(recovery,exact=True).press('Enter')
            assert page.evaluate('studioReview.snapshot()')==saved
        if args.chart:
            assert page.inner_text('#tutor-answer')==before
            # Simulate a correction even when the recognition succeeded.
            draft.fill('3/4 blocks')
            assert 'Check 3/4 blocks' in page.inner_text('#spoken-match')
            assert page.inner_text('#tutor-answer')==before
            notation,spoken = [('1 3/4','one and three quarter'),('1¾','one and three quarter'),
                               ('3½','three and one half'),('7/2','seven over two'),
                               ('1.75','one point seven five'),('3.5','three point five'),
                               ('¾','three quarters of a block'),('1/2','one half of a block')][n]
            draft.fill(notation+' blocks')
            with page.expect_response(origin+'/api/speech/speak',timeout=90000) as replay:
                page.click('#spoken-replay')
            playback = replay.value
            replay_text = playback.request.post_data_json['text']
            assert playback.ok and len(playback.body())>1000 and spoken in replay_text,replay_text
            replay_heard = listen_back(page,playback.body())
            assert draft.input_value()==notation+' blocks' and page.inner_text('#tutor-answer')==before
            draft.fill(heard if matched else ('3½ blocks' if '3.5' in preview else '1 3/4 blocks'))
            utterance_for_use = draft.input_value()
            preview = next(x for x in accepted if x in page.inner_text('#spoken-match'))
        elif not matched and not args.lamp_followup:
            if args.lamps and not args.lamp_followup and page.evaluate('s=>studioWrittenReply.checkPanelWords(s)',heard) and not panel:
                assert 'Check both patterns' in page.inner_text('#spoken-match')
            draft.fill(utterance)
        if args.lamps:
            assert f'Check row A ({a}) and row B ({b})' in page.inner_text('#spoken-match')
        if bike:
            assert (preview or 'Check your question') in page.inner_text('#spoken-match'),page.inner_text('#spoken-match')
        if follow:
            assert 'Explain the idea' in page.inner_text('#spoken-match')
        page.click('#spoken-use')
        assert page.inner_text('#tutor-answer')==before and page.input_value('#tutor-question')==(utterance_for_use if args.chart else heard if matched else recovery if args.lamp_followup else utterance)
        page.evaluate("document.getElementById('tutor-form').requestSubmit()")
        explanation = inquiry['again' if follow else 'first']
        if args.lamps:
            explanation = 'Use unsigned binary'
            assert a in page.inner_text('#tutor-answer') and b in page.inner_text('#tutor-answer')
            assert page.locator('#binary-lab .lamps button').count()==8
            if args.lamp_followup:
                assert ('fifth lamp' if n<2 else 'send a carry') in page.inner_text('#tutor-answer')
                assert not page.locator('#binary-lab .sum-bit').count()
        elif bike:
            assert page.locator('#gate-lab').count()==1 and fragment in page.inner_text('#tutor-answer')
            explanation = fragment
        else:
            assert page.inner_text('#tutor-answer')==explanation+' '+coach['method']['prompt']
        assert page.evaluate('studioReview.snapshot()')==saved
        with page.expect_response(origin+'/api/speech/speak',timeout=90000) as result:
            page.click('#hear-tutor')
        audio = result.value
        assert audio.ok and audio.request.post_data_json['teacher']==teacher and len(audio.body())>1000
        assert explanation.split('.')[0] in audio.request.post_data_json['text'],audio.request.post_data_json['text']
        if args.lamps:
            for code in [a,b]:
                assert ' '.join('zero' if digit=='0' else 'one' for digit in code) in audio.request.post_data_json['text']
        if args.chart_method:
            assert '3.5' not in page.inner_text('#tutor-answer')
            operation = 'Multiply' if fragment=='going backwards' else 'Divide'
            page.locator('#teacher-decisions').get_by_text(operation,exact=True).press('Enter')
            assert 'Try the length now' in page.inner_text('#tutor-answer')
            page.fill('#tutor-question','3.5 blocks')
            page.locator('#ask-tutor').press('Enter')
            assert 'Draw 3.5 blocks' in page.inner_text('#tutor-answer')
            assert saved==page.evaluate('studioReview.snapshot()')
        if args.chart:
            if fragment=='Your prediction fits':
                assert 'one point seven five blocks' in audio.request.post_data_json['text']
                assert 'three point five blocks' in audio.request.post_data_json['text']
            if fragment=='fits the first key':
                assert '1.75' not in page.inner_text('#tutor-answer')
                submit('1¾ blocks')
            assert 'new key gives 1.75 blocks' in page.inner_text('#tutor-answer')
            assert saved==page.evaluate('studioReview.snapshot()')
            print(json.dumps(dict(teacher=teacher,question=utterance,heard=heard,matched=matched,
                                  confirmed=utterance_for_use,draft=notation,replay=replay_text,replayHeard=replay_heard,audioBytes=len(audio.body()),spoken=audio.request.post_data_json['text'])),flush=True)
        else:
            print(json.dumps(dict(teacher=teacher,question=utterance,heard=heard,edited=not matched,audioBytes=len(audio.body()))),flush=True)
        assert not errors,errors
        browser.close()
