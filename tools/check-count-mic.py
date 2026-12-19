"""Exercise a public FSDD development clip through Chromium and the local teacher."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('dataset',type=Path)
parser.add_argument('--port',type=int,required=True)
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    exact = 0
    clips = sorted((args.dataset/'recordings').glob('[24]_*_5.wav'))
    assert len(clips) == 12
    for clip in clips:
        digit = clip.name[0]
        response = 'first pair' if digit == '2' else 'Try the next puzzle'
        dest = Path(tmp)/clip.name
        subprocess.run(['ffmpeg','-loglevel','error','-i',clip,'-af','adelay=600:all=1,apad=pad_dur=5',
                        '-ar','48000','-ac','1',dest],check=True)
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+str(dest)])
        page = browser.new_page(viewport={'width':360,'height':780},reduced_motion='reduce')
        errors, posts = [], []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:posts.append(r.url) if r.method=='POST' else None)
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('#open-teacher-stage')
        mic = page.locator('[data-speak-answer=tutor]')
        mic.click()
        assert page.is_hidden('#count-mode')
        page.keyboard.press('Escape')
        page.click('#teacher-game')
        original = page.inner_text('#tutor-answer')
        mic.click()
        assert not page.is_checked('#count-only')
        page.check('#count-only')
        page.click('#mic-start')
        assert page.is_disabled('#count-only')
        page.wait_for_timeout(2600)
        with page.expect_request('**/api/speech/transcribe') as req:
            page.click('#mic-finish')
        assert req.value.headers.get('x-classroom-speech') == 'digit'
        assert req.value.headers.get('content-language') == 'en'
        page.wait_for_function("""!document.getElementById('spoken-review').hidden ||
            document.getElementById('spoken-status').textContent.includes('pick out')""",timeout=90000)
        transcript = page.input_value('#spoken-draft')
        print(clip.name, 'transcript',repr(transcript),page.inner_text('#spoken-status'),flush=True)
        if transcript:
            assert transcript == digit
            exact += 1
        else:
            assert 'pick out one digit' in page.inner_text('#spoken-status')
            assert page.locator('#spoken-draft:focus').count() == 1
            page.fill('#spoken-draft',digit)
        assert page.inner_text('#tutor-answer') == original and not page.input_value('#tutor-question')
        page.click('#spoken-use')
        assert page.input_value('#tutor-question') == digit and page.inner_text('#tutor-answer') == original
        assert not page.is_checked('#count-only')
        page.click('#ask-tutor')
        assert response in page.inner_text('.stage-board'), page.inner_text('.stage-board')
        assert not errors and posts == [origin+'/api/speech/transcribe'], (errors,posts)
        browser.close()
    print(f'{exact}/12 exact, {12-exact} typed recoveries')
