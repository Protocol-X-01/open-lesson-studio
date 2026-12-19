"""Check independent and supported book-chart reasoning with offline synthetic reviews."""
import argparse
from pathlib import Path
import shutil
import tempfile
from synthetic_voice import synthetic
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--port', type=int, help='Also check synthetic dictation on the local speech server')
args = parser.parse_args()
key = 'us-ks3-computing/2'
saved = dict(version=1, records={key:dict(gap=3, due=1, variant=2)})
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320,'height':640}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')

    def start():
        page.evaluate('s=>studioReview.restore(s)', saved)
        page.click('#review-list summary')
        page.click('#review-start')
        page.check('#review-first')
        page.locator('#review-options').get_by_text('Three and three quarter blocks', exact=True).click()

    def explain(text):
        page.fill('#review-writing', text)
        page.press('#review-writing', 'Tab')
        page.keyboard.press('Enter')

    def snapshot():
        return page.evaluate('studioReview.snapshot()')

    start()
    explain('3.75 × 4 = 15 blocks')
    assert snapshot() == saved and 'Check the last word' in page.inner_text('#review-clue')
    explain('3.75 × 4 = 15')
    assert snapshot()['records'][key]['gap'] == 7 and 'reasoning fits' in page.inner_text('#review-feedback')
    start()
    for draft, hint in [('3.75 × 3 = 15','Which key'), ('3¾ × 4 = 14','whole blocks')]:
        explain(draft)
        clue = page.inner_text('#review-clue')
        assert hint in clue and 'fifteen' not in clue and '15' not in clue, clue
        assert page.locator('#review-clue:focus').count() and page.input_value('#review-writing') == draft
        assert snapshot()['records'][key]['gap'] == 1
        page.keyboard.press('Tab')
        assert page.locator('#review-writing:focus').count()
    explain('three and three quarters times four is fifteen books')
    assert 'revised your reasoning' in page.inner_text('#review-feedback')
    assert 'tomorrow' in page.inner_text('#review-feedback') and snapshot()['records'][key]['gap'] == 1
    assert not errors, errors
    browser.close()
    print('Offline book chart passed independent and supported checks, keyboard revision and scheduling.')

    if not args.port:
        raise SystemExit(0)
    for ending in [' books','']:
        origin = f'http://127.0.0.1:{args.port}'
        with tempfile.TemporaryDirectory() as folder:
            sample = synthetic(origin, folder, 'Three and three quarters times four is fifteen'+ending+'.', teacher='Maya')
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
                '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                '--use-file-for-fake-audio-capture='+sample])
            page = browser.new_page(viewport={'width':320,'height':640}, reduced_motion='reduce')
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(origin)
            page.click('#welcome-skip')
            start()
            page.click('[data-speak-answer=recall]')
            page.click('#mic-start')
            page.wait_for_timeout(5500)
            page.click('#mic-finish')
            draft = page.locator('#spoken-draft')
            draft.wait_for(timeout=90000)
            transcript = draft.input_value()
            print('Synthetic transcript', transcript, flush=True)
            assert snapshot() == saved and not page.input_value('#review-writing')
            page.click('#spoken-use')
            assert snapshot() == saved and page.input_value('#review-writing')
            page.click('#review-explain button[type=submit]')
            if transcript.lower().endswith('bucks.'):
                assert snapshot() == saved and 'Check the last word' in page.inner_text('#review-clue')
                print('Incorrect unit left ungraded. Correcting the unit by keyboard.')
                explain(transcript[:-6]+'books.')
            assert snapshot()['records'][key]['gap'] == 7 and not errors, errors
            print('Confirmed synthetic explanation passed after explicit checking.')
            browser.close()
