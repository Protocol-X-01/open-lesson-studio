"""Check a synthetic spoken reason with local speech and explicit submission."""
import argparse
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--sundial',action='store_true')
parser.add_argument('--voice',default='Daniel')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    sample = synthetic(origin,folder,'Can a sundial work at night?' if args.sundial else 'The minutes do not change.',teacher=args.voice)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
        '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+sample])
    page = browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
    posts,errors = [],[]
    page.on('request',lambda r: posts.append(r.url) if r.method=='POST' else None)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(origin)
    page.click('#welcome-skip')
    key = 'england-ks2-mathematics/0'
    saved = dict(version=1,records={key:dict(gap=3,due=1)})
    def start():
        page.evaluate('saved=>studioReview.restore(saved)',saved)
        page.click('#review-list summary')
        page.click('#review-start')
        page.check('#review-first')
        page.locator('#review-options').get_by_text('9:08 pm',exact=True).press('Enter')
        assert page.locator('#review-writing:focus').count()
        page.click('[data-speak-answer=recall]')
        assert 'What stays unchanged' in page.inner_text('#spoken-question')
        assert 'minutes past' not in page.inner_text('#spoken-question')
        assert 'Option' not in page.inner_text('#spoken-question')
    start()
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout(4100)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=90000)
    transcript = page.input_value('#spoken-draft')
    print('Synthetic transcript',repr(transcript),flush=True)
    assert page.is_hidden('#spoken-replace-reason')
    assert page.is_hidden('#spoken-match')
    assert page.inner_text('#spoken-accept-label')=='Add to my reason'
    assert page.input_value('#review-writing')==''
    if args.sundial:
        assert page.is_hidden('#review-inquiry')
        assert page.evaluate('studioReview.snapshot()')==saved
        if not page.evaluate('text=>Boolean(scienceReply.lookup(text))',transcript):
            # Simulate an explicit learner correction before confirmation.
            print('Unrecognised question. Testing manual transcript correction.',flush=True)
            transcript='Can a sundial work at night?'
            page.fill('#spoken-draft',transcript)
            assert not page.input_value('#review-writing') and page.is_hidden('#review-inquiry')
    page.click('#spoken-use')
    assert page.input_value('#review-writing')==transcript
    assert page.evaluate('studioReview.snapshot()')==saved
    assert not page.inner_text('#review-feedback') and not page.locator('#review-options button').count()
    page.click('#review-explain button[type=submit]')
    if args.sundial:
        assert page.evaluate('studioReview.snapshot()')==saved
        assert not page.inner_text('#review-feedback')
        assert page.is_visible('#review-inquiry'),transcript
        page.click('#review-inquiry button:first-child')
        assert 'solar time' in page.inner_text('#review-clue')
        assert page.evaluate('studioReview.snapshot()')['records'][key]['gap']==1
        page.click('#review-inquiry button:last-child')
        assert page.input_value('#review-writing')==transcript
        assert not errors and posts==[origin+'/api/speech/transcribe'],(errors,posts)
        page.evaluate('studioReview.restore(null)')
        assert not page.input_value('#review-writing')
        print('Confirmed question, separate help decision, return and reset passed.')
        browser.close()
        raise SystemExit(0)
    assert 'reasoning fits' in page.inner_text('#review-feedback')
    assert page.evaluate('studioReview.snapshot()')['records'][key]['gap']==7
    assert not page.input_value('#review-writing')
    start()
    page.click('#spoken-cancel')
    wrong = 'The hour does not change'
    page.fill('#review-writing',wrong)
    page.click('#review-explain button[type=submit]')
    assert page.input_value('#review-writing')==wrong and 'long hand' in page.inner_text('#review-clue')
    assert not page.locator('#review-options button').count()
    supported = page.evaluate('studioReview.snapshot()')
    assert supported['records'][key]['gap']==1
    page.click('[data-speak-answer=recall]')
    prompt = page.inner_text('#spoken-question')
    assert 'long hand' in prompt and wrong not in prompt and 'minutes past' not in prompt
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout(4100)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-replace-reason',timeout=90000)
    correction = page.input_value('#spoken-draft')
    assert page.input_value('#review-writing')==wrong
    page.click('#spoken-replace-reason')
    assert page.input_value('#review-writing')==correction and wrong not in correction
    assert not page.inner_text('#review-feedback') and page.evaluate('studioReview.snapshot()')==supported
    page.click('#review-explain button[type=submit]')
    assert 'revised your reasoning' in page.inner_text('#review-feedback')
    assert not page.input_value('#review-writing') and page.evaluate('studioReview.snapshot()')==supported
    print('Confirmed spoken replacement after a misconception, then separate submission passed.')
    start()
    page.evaluate('studioReview.restore(null)')
    assert page.is_hidden('#spoken-answer-dialog') and not page.input_value('#spoken-draft')
    assert not errors and posts==[origin+'/api/speech/transcribe']*2,(errors,posts)
    print('Separate confirmation, reason submission, interval, draft clearing and notebook reset passed.')
    browser.close()
