"""Check offline figurative reading, or one confirmed microphone answer through local speech."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
import wave

from playwright.sync_api import expect, sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--port',type=int,help='Use local speech and a synthetic microphone')
args = parser.parse_args()
sound = 'Can you explain what “the room swallowed the sound” means in my story?'
zoo = 'What does the classroom was a zoo mean in my story'
unknown = 'What does the metaphor the evening folded its wings mean?'

with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    origin = f'http://127.0.0.1:{args.port}' if args.port else args.page.resolve().as_uri()
    flags = []
    if args.port:
        speech = synthetic(origin,folder,'The children all talked at once.',teacher='Maya')
        with wave.open(speech) as file:
            duration = file.getnframes()/file.getframerate()
        flags = ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                 '--use-file-for-fake-audio-capture='+speech]
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
    page = browser.new_page(offline=not args.port,viewport={'width':320,'height':700},
                            reduced_motion='reduce',permissions=['microphone'] if args.port else [])
    issues,posts,spoken = [],[],[]
    page.on('pageerror',lambda error:issues.append(str(error)))
    def watch(request):
        if request.url.endswith('/api/tutor'):
            posts.append(request.url)
        if request.url.endswith('/api/speech/speak'):
            spoken.append(request.post_data_json)
        if not args.port and request.url.startswith(('https:','http:')):
            issues.append(request.url)
    page.on('request',watch)
    page.goto(origin)
    page.click('#welcome-skip')
    page.locator('#review-list summary').press('Enter')
    page.check('#review-opt-in')
    schedule = page.evaluate('studioReview.snapshot()')
    board = page.locator('#tutor-answer')
    field = page.locator('#tutor-question')
    decisions = page.locator('#teacher-decisions')

    def choose(label):
        decisions.get_by_role('button',name=label,exact=True).press('Enter')

    def ask(text):
        field.fill(text)
        page.locator('#ask-tutor').press('Enter')

    def start(text):
        page.fill('#study-query',text)
        page.get_by_role('button',name='Look in lessons',exact=True).press('Enter')
        expect(page.locator('#study-result')).to_contain_text('From the written reading guide')
        page.locator('#study-to-tutor').press('Enter')
        expect(field).to_have_value(text)
        page.locator('#ask-tutor').press('Enter')
        expect(page.locator('#stage-board-label')).to_have_text('Maya · Written reading guide')

    if args.port:
        start(zoo)
        choose('Try a new line')
        before = board.inner_text()
        page.click('[data-speak-answer=tutor]')
        status = page.locator('#spoken-status')
        expect(status).to_contain_text('Start when you’re ready.')
        page.locator('#mic-start').click()
        expect(status).to_contain_text('Listening.')
        page.wait_for_timeout(int((duration-2)*1000))
        page.locator('#mic-finish').click()
        confirm = page.locator('#spoken-use')
        confirm.wait_for(timeout=90000)
        transcript = page.input_value('#spoken-draft')
        expect(page.locator('#spoken-match')).to_contain_text('The children all talked at once')
        expect(board).to_have_text(before)
        expect(field).to_have_value('')
        confirm.click()
        expect(field).to_have_value(transcript)
        expect(board).to_have_text(before)
        page.locator('#ask-tutor').press('Enter')
        expect(board).to_contain_text('Which words tell you how the people sounded together?')
        with page.expect_request('**/api/speech/speak',timeout=30000):
            page.click('#hear-tutor')
        expect(page.locator('#tutor-speech-status')).to_contain_text('Finished reading.',timeout=90000)
        assert spoken[0] == {'teacher':'Maya','text':board.inner_text()},spoken
        print(json.dumps({'transcript':transcript,'teacher':'Maya','confirmedBeforeUse':True,
                          'reply':board.inner_text()}))
    else:
        start(sound)
        expect(board).to_contain_text('listener’s point of view')
        expect(board).not_to_contain_text('seemed to disappear')
        choose('Read one interpretation')
        expect(board).to_contain_text('seemed to disappear or became hard to hear')
        choose('Another way')
        expect(board).to_contain_text('Predict what the listener could notice next')
        choose('Try a new line')
        expect(board).to_contain_text('The snow swallowed their voices')
        expect(board).not_to_contain_text('very little of the voices reached Eli')
        ask('Second')
        expect(board).to_contain_text('Read the words just after')
        assert decisions.locator('[data-spoken-choice]').count() == 2
        ask('I choose first.')
        expect(board).to_contain_text('Which words from the second sentence')
        ask('Could barely hear his friends.')
        expect(board).to_contain_text('evidence about what reached Eli')
        choose('Compare with a worked reading')
        expect(board).to_contain_text('very little of the voices reached Eli')
        page.locator('#stage-close').press('Enter')
        start(zoo)
        choose('Try a new line')
        ask('Second')
        expect(board).to_contain_text('Which words tell you how the people sounded together?')
        page.locator('#stage-close').press('Enter')
        start(unknown)
        expect(board).to_contain_text('point to one detail that supports your reading')
        expect(board).not_to_contain_text('the sun has set')
        assert decisions.get_by_role('button',name='Compare with a worked reading').count() == 0
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        print('Offline keyboard reading, fresh example, revision, worked comparison and unfamiliar figurative language passed.')
    assert page.evaluate('studioReview.snapshot()') == schedule
    assert not posts and not issues,(posts,issues)
    browser.close()
