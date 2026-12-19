"""Loopback microphone, explicit transcript confirmation and an offline follow-up."""
import argparse
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
parser.add_argument('--voice', default='Maya')
parser.add_argument('--playback', action='store_true')
requests = parser.add_mutually_exclusive_group()
requests.add_argument('--simple', action='store_true')
requests.add_argument('--help-me', action='store_true')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
question = 'Can you help me?' if args.help_me else ('Say it simply.' if args.simple else 'What about moonlight?')
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    sample = synthetic(origin, folder, question, teacher=args.voice)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
        '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+sample])
    page = browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
    page.set_default_timeout(6000)
    posts, errors = [], []
    page.on('request',lambda r: posts.append(r.url) if r.method=='POST' else None)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(origin)
    page.click('#welcome-skip')
    key = 'england-ks2-mathematics/0'
    saved = dict(version=1,records={key:dict(gap=3,due=1)})
    original = 'private clock sketch'
    page.evaluate('s=>studioReview.restore(s)',saved)
    page.click('#review-list summary')
    page.click('#review-start')
    page.check('#review-first')
    page.locator('#review-options').get_by_text('9:08 pm',exact=True).press('Enter')
    page.fill('#review-writing',original)
    page.click('#review-ask')
    page.locator('#review-inquiry').get_by_text('Can a sundial work at night?',exact=True).click()
    assert page.evaluate('studioReview.snapshot()')==saved
    page.click('#review-inquiry button:first-child')
    helped = page.evaluate('studioReview.snapshot()')
    assert helped['records'][key]['gap']==1
    if args.playback:
        spoken = []
        page.on('request',lambda r: spoken.append(r.post_data_json) if r.url==origin+'/api/speech/speak' else None)
        page.fill('#review-reply','private thought')
        page.click('#review-dialogue button[type=submit]')
        note = page.inner_text('#review-reply-note')
        assert 'Say it simply' in note and 'lamp' in note
        lines = [page.inner_text('#review-clue'),note,*page.locator('#review-inquiry button').all_inner_texts()]
        page.click('[data-read-lesson=recall]')
        page.wait_for_function("document.getElementById('recall-speech-status').textContent==='Finished reading.'",timeout=120000)
        assert [data['text'] for data in spoken]==lines
        assert all('private' not in line for line in lines)
        assert posts==[origin+'/api/speech/speak']*len(lines) and not errors
        assert page.input_value('#review-reply')=='private thought'
        print('Playback completed for the explanation, recovery guidance and follow-up buttons without either draft.',flush=True)
        posts.clear()
    for mode in ['add','replace','reset']:
        prior = 'private trial' if mode=='replace' else ''
        page.fill('#review-reply',prior)
        before = page.inner_text('#review-clue')
        assert 'solar time' in before
        page.click('[data-speak-answer=recall]')
        assert page.inner_text('#spoken-answer-title')=='Speak a science reply'
        assert 'solar time' in page.inner_text('#spoken-question')
        assert 'private' not in page.inner_text('#spoken-question')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(4100)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=90000)
        text = page.input_value('#spoken-draft')
        print(args.voice,mode,repr(text),flush=True)
        assert page.inner_text('#spoken-accept-label')=='Add to my reply'
        assert page.is_hidden('#spoken-match')
        assert page.input_value('#review-reply')==prior and page.input_value('#review-writing')==original
        if mode=='reset':
            page.evaluate('studioReview.restore(null)')
            assert page.is_hidden('#spoken-answer-dialog')
            for name in ['spoken-draft','review-reply','review-writing']:
                assert not page.input_value('#'+name)
            break
        if text.lower().strip(' .?!')!=question.lower().strip(' .?!'):
            print('Simulated manual transcript edit',flush=True)
            text=question
            page.fill('#spoken-draft',text)
        if mode=='replace':
            assert page.inner_text('#spoken-replace-reason')=='Replace my reply'
            page.click('#spoken-replace-reason')
        else:
            assert page.is_hidden('#spoken-replace-reason')
            page.click('#spoken-use')
        assert page.input_value('#review-reply')==text and page.input_value('#review-writing')==original
        assert page.inner_text('#review-clue')==before and page.evaluate('studioReview.snapshot()')==helped
        assert page.locator('#review-reply:focus').count()
        if mode=='replace':
            page.click('#review-dialogue button[type=submit]')
            assert ('moving the lamp' if args.simple or args.help_me else 'Bright moonlight') in page.inner_text('#review-clue')
            assert page.evaluate('studioReview.snapshot()')==helped
            page.click('#review-inquiry button:last-child')
            assert page.input_value('#review-writing')==original and not page.input_value('#review-reply')
            page.click('#review-ask')
            page.locator('#review-inquiry').get_by_text('Can a sundial work at night?',exact=True).click()
            page.click('#review-inquiry button:first-child')
    assert not errors and posts==[origin+'/api/speech/transcribe']*3,(errors,posts)
    print('Separate confirmation, replacement, reply submission, return and notebook reset passed.')
    browser.close()
