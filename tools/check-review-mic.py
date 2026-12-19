"""Run synthetic speech through the real loopback classroom and Chromium microphone."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import urllib.request
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', required=True, type=int)
origin = f'http://127.0.0.1:{parser.parse_args().port}'
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    wav = Path(folder)/'option.wav'
    request = urllib.request.Request(origin+'/api/speech/speak',
        json.dumps(dict(teacher='Daniel',text='I choose option two.')).encode(),
        {'Content-Type':'application/json','Origin':origin})
    with urllib.request.urlopen(request,timeout=100) as audio:
        subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:0','-af','adelay=600:all=1,apad=pad_dur=5',
                        '-ar','48000','-ac','1',str(wav)],input=audio.read(),check=True)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
        '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+str(wav)])
    page = browser.new_page(viewport={'width':320,'height':640}, reduced_motion='reduce')
    errors, posts = [], []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('request',lambda req: posts.append(req.url) if req.method=='POST' else None)
    page.goto(origin)
    page.click('#welcome-skip')
    snapshot = 'window.studioReview.snapshot()'
    key = 'england-ks4-mathematics/1'
    page.evaluate("key => window.studioReview.restore({version:1,records:{[key]:{gap:3,due:1}}})",key)
    page.click('#review-list summary')
    page.click('#review-start')
    speak = page.locator('[data-speak-answer=recall]')
    draft = page.locator('#spoken-draft')
    confirm = page.locator('#spoken-use')
    match = page.locator('#spoken-match')
    choices = page.locator('#review-options button')

    def dictate():
        before = page.evaluate(snapshot)
        speak.click()
        page.click('#mic-start')
        page.wait_for_timeout(3600)
        with page.expect_request('**/api/speech/transcribe') as audio:
            page.click('#mic-finish')
        assert audio.value.headers['content-language'] == 'en'
        draft.wait_for(timeout=90000)
        print('Synthetic transcript',draft.input_value(),match.inner_text(),flush=True)
        assert page.evaluate(snapshot) == before
        assert page.locator('#spoken-answer-dialog').evaluate('d => d.scrollWidth <= d.clientWidth')
        labels = [line for line in page.inner_text('#spoken-question').splitlines() if line.startswith('Option ')]
        assert labels == page.locator('#review-options button:enabled').evaluate_all(
            "buttons => buttons.map(button => button.getAttribute('aria-label'))")
        assert confirm.get_attribute('aria-describedby') == 'spoken-match'
        assert page.locator('#spoken-match:focus').count()

    def choose(text):
        target = page.locator('#review-options').get_by_text(text,exact=True)
        draft.fill('option ' + target.get_attribute('data-number'))
        assert text in match.inner_text() and confirm.is_enabled()
        confirm.press('Enter')
        assert draft.input_value() == '' and match.text_content() == ''

    original = page.evaluate(snapshot)
    dictate()
    assert choices.nth(1).get_attribute('aria-label') in match.inner_text(), draft.input_value()
    expected = choices.nth(1).get_attribute('aria-label')
    with page.expect_request('**/api/speech/speak') as replay:
        page.click('#spoken-replay')
    assert replay.value.post_data_json['text'] == expected
    page.wait_for_function("document.getElementById('spoken-status').textContent.includes('before you confirm')",timeout=90000)
    assert page.evaluate(snapshot) == original
    for unclear in ['two','option 2 or 3','not option two','11.5 minutes','-11 minutes']:
        draft.fill(unclear)
        assert confirm.is_disabled() and 'No clear match' in match.inner_text()
    draft.fill('11 minutes')
    assert confirm.is_enabled()
    page.keyboard.press('Escape')
    assert page.evaluate(snapshot) == original and draft.input_value() == ''
    dictate()
    choose('11 minutes')
    assert page.evaluate(snapshot) == original and page.is_visible('#review-step')
    dictate()
    assert page.inner_text('#review-step') in page.inner_text('#spoken-question')
    draft.fill("I'm not sure")
    assert 'Show me why' in match.inner_text()
    choose('The slowest time is far from the others')
    scheduled = page.evaluate(snapshot)
    assert scheduled['records'][key]['gap']==1 and speak.is_visible()
    assert not page.inner_text('#review-feedback')
    assert 'Replace 31 with 19' in page.inner_text('#review-clue')
    dictate()
    assert page.inner_text('#review-clue') in page.inner_text('#spoken-question')
    choose('There are six times in the ordered list')
    assert page.evaluate(snapshot)==scheduled and speak.is_hidden()
    assert 'revised your reasoning' in page.inner_text('#review-feedback')
    assert 'tomorrow' in page.inner_text('#review-feedback')
    assert posts == [origin+'/api/speech/'+action for action in ['transcribe','speak','transcribe','transcribe','transcribe']] and not errors, (posts,errors)
    print('Cancellation, ambiguity, edits, confirmed choice, reasoning and interval passed')
    for variant, answer, practice, hidden, wrong, explanation in [
        (0,'9:08 pm','19:42','21:08','7:30 pm','move the minute hand'),
        (1,'18:25','4:37 pm','6:25 pm','04:37','early morning'),
        (2,'00:15','12:48 am','12:15 am','12:48','after noon')
    ]:
        clock = 'england-ks2-mathematics/0'
        page.evaluate("s=>studioReview.restore(s)",dict(version=1,records={clock:dict(due=1,gap=3,variant=variant)}))
        page.click('#review-list summary')
        page.click('#review-start')
        page.check('#review-first')
        page.locator('#review-options').get_by_text(answer,exact=True).click()
        page.fill('#review-writing','private draft')
        page.click('#review-example')
        supported = page.evaluate(snapshot)
        assert supported['records'][clock].get('variant',0)==(variant+1)%3
        dictate()
        question = page.inner_text('#spoken-question')
        assert practice in question and hidden not in question and 'private draft' not in question
        assert choices.nth(1).get_attribute('aria-label') in match.inner_text()
        draft.fill("I'm not sure")
        assert 'Show me why' in match.inner_text() and page.is_hidden('#review-explain')
        choose(wrong)
        assert explanation in page.inner_text('#review-clue')
        assert page.input_value('#review-writing')=='private draft' and page.evaluate(snapshot)==supported
        assert not page.inner_text('#review-feedback') and not errors
        print('Spoken example, explicit confirmation and return to the draft passed',variant,flush=True)
    # Exercise failure and interruption without sending further recordings.
    page.evaluate('saved => window.studioReview.restore(saved)', original)
    page.click('#review-list summary')
    page.click('#review-start')
    wrong = page.locator('#review-options').get_by_text('12 minutes',exact=True)
    number = wrong.get_attribute('data-number')
    wrong.click()
    saved = page.evaluate(snapshot)
    assert saved['records'][key]['gap'] == 1
    page.route('**/api/speech/transcribe',lambda r:r.fulfill(json={'text':'Option '+number}))
    speak.click()
    assert f'Option {number}.' not in page.inner_text('#spoken-question')
    def record():
        page.click('#mic-start')
        page.wait_for_timeout(700)
        page.click('#mic-finish')
    record()
    draft.wait_for()
    assert confirm.is_disabled()
    replacements = page.locator('#spoken-replacements')
    assert f'Option {number}.' not in replacements.inner_text()
    stale = replacements.locator('button').first.element_handle()
    stale.click()
    assert confirm.is_enabled() and page.evaluate(snapshot)==saved
    replacements.get_by_text('Restore my draft').click()
    assert confirm.is_disabled()
    draft.fill('11 minutes')
    assert confirm.is_enabled()
    page.route('**/api/speech/transcribe',lambda r:r.fulfill(status=422, json={}))
    record()
    page.wait_for_function("document.getElementById('spoken-status').textContent.includes('couldn’t hear')")
    stale.evaluate('button=>button.click()')
    assert not replacements.text_content()
    assert draft.input_value() == '' and confirm.is_hidden()
    assert page.evaluate(snapshot) == saved
    page.route('**/api/speech/transcribe',lambda r:r.fulfill(json={'text':'11 minutes'}))
    record()
    draft.wait_for()
    assert confirm.is_enabled()
    page.evaluate("window.studioReview.restore(null)")
    assert page.is_hidden('#spoken-answer-dialog') and not replacements.text_content()
    assert draft.input_value() == '' and not match.text_content() and not page.text_content('#spoken-question')
    assert page.evaluate(snapshot) is None and not errors, errors
    print('Simulated disabled option, failed retake and notebook reset passed')
    browser.close()
