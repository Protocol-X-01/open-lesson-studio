"""Check spoken quantities in the offline tutor's ice and echo comparisons."""
import argparse
import json
import shutil
import tempfile
import wave

from playwright.sync_api import expect, sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
cases = [
    ('How much longer will my ice cube last if I wrap it in a cloth?',
     'What if I time just the wrapped cube?', 'Twelve minutes.', '12 minutes', '12 extra minutes'),
    ('How is a mirror image like a sound echo?', 'What if I move away from the wall?',
     'Eight meters.', '8 metres', 'another 4 metres back'),
]

with tempfile.TemporaryDirectory() as directory, sync_playwright() as pw:
    for question,prediction,spoken,choice,explanation in cases:
        audio = synthetic(origin,directory,spoken,teacher='Maya')
        with wave.open(audio) as file:
            duration = file.getnframes()/file.getframerate()
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+audio])
        page = browser.new_page(viewport={'width':320,'height':700}, permissions=['microphone'])
        posts,voices = [],[]
        def observe(request):
            if request.url.endswith('/api/tutor'):
                posts.append(request.url)
            if request.url.endswith('/api/speech/speak'):
                voices.append(request.post_data_json)
        page.on('request',observe)
        page.goto(origin)
        page.click('#welcome-skip')
        page.fill('#study-query',question)
        page.locator('#study-to-tutor').press('Enter')
        page.locator('#ask-tutor').press('Enter')
        decisions = page.locator('#teacher-decisions')
        for label in (prediction,'Test my idea'):
            decisions.get_by_role('button',name=label,exact=True).press('Enter')
        board = page.locator('#tutor-answer')
        before = board.inner_text()
        schedule = page.evaluate('studioReview.snapshot()')
        page.click('[data-speak-answer=tutor]')
        status = page.locator('#spoken-status')
        expect(status).to_contain_text('Start when you’re ready.')
        page.locator('#mic-start').click()
        expect(status).to_contain_text('Listening.')
        page.wait_for_timeout(int((duration-2)*1000))
        page.click('#mic-finish')
        confirm = page.locator('#spoken-use')
        confirm.wait_for(timeout=90000)
        transcript = page.input_value('#spoken-draft')
        assert page.evaluate('text=>studioReplyPreview(text)',transcript) == choice,transcript
        expect(page.locator('#tutor-question')).to_have_value('')
        expect(board).to_have_text(before)
        confirm.click()
        expect(page.locator('#tutor-question')).to_have_value(transcript)
        expect(board).to_have_text(before)
        page.locator('#ask-tutor').press('Enter')
        expect(board).to_contain_text(explanation)
        with page.expect_request('**/api/speech/speak',timeout=30000):
            page.click('#hear-tutor')
        expect(page.locator('#tutor-speech-status')).to_contain_text('Finished reading.',timeout=90000)
        assert voices and all(item['teacher']=='Maya' for item in voices),voices
        assert voices[0]['text'] == ' '.join(board.inner_text().split()),voices
        assert page.evaluate('studioReview.snapshot()') == schedule
        assert not posts,posts
        print(json.dumps({'question':question,'transcript':transcript,'choice':choice,
                          'confirmedBeforeUse':True,'teacher':voices[0]['teacher'],'reply':board.inner_text()}),flush=True)
        browser.close()
