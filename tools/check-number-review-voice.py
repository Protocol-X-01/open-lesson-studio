"""Synthetic mic and edited transcripts for three delayed classroom reviews."""
import argparse
import shutil
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--baseline',type=Path,help='Serve a prior classroom HTML file for comparison')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
cases = [
    ('maths-ks2-thousand/0','Six hundred.', '600',
     ['six hundred','I choose six hundred','600'], ['six','minus six hundred','six hundred or ten'], 'five hundred and ninety','590'),
    ('maths-ks4-standard/0','Eight point three times ten to the power minus four.', '8.3 × 10^-4',
     ['eight point three times ten to the power minus four','8.3 times 10 to the power of negative 4','8.3 × 10^-4'],
     ['eight point three','8.3 × 10','8.3 × 10^--4'], 'eight point three times ten to the power four','8.3 × 10^4'),
    ('comp-post16-data/1','Thirty megabytes.', '30 MB',
     ['thirty megabytes','30 megabytes','30 MB'], ['thirty','thirty megabits','30 Mb','30 mB'], 'three megabytes','3 MB'),
]
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    for key,phrase,label,valid,invalid,other,wrong in cases:
        wav = synthetic(origin,folder,phrase)
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+wav])
        page = browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
        if args.baseline:
            page.route(origin+'/',lambda route:route.fulfill(path=args.baseline,content_type='text/html'))
        page.goto(origin)
        page.click('#welcome-skip')
        page.evaluate('key=>studioReview.restore({version:1,records:{[key]:{gap:3,due:1}}})',key)
        page.click('#review-list summary')
        page.click('#review-start')
        before = page.evaluate('studioReview.snapshot()')
        page.click('[data-speak-answer=recall]')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(6200 if 'power' in phrase else 3400)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=90000)
        draft,confirm = page.locator('#spoken-draft'),page.locator('#spoken-use')
        raw = draft.input_value()
        def selected(target):
            button = page.locator('#review-options').get_by_text(target,exact=True)
            return confirm.is_enabled() and button.get_attribute('aria-label') in page.inner_text('#spoken-match')
        print(key,repr(raw),page.inner_text('#spoken-match'),flush=True)
        if not args.baseline:
            assert selected(label),raw
        misses = []
        for text in invalid:
            draft.fill(text)
            if confirm.is_enabled(): misses.append(text)
        draft.fill(other)
        if not selected(wrong): misses.append(other)
        for text in valid:
            draft.fill(text)
            if not selected(label): misses.append(text)
        print('Unexpected results for edited drafts:',misses,flush=True)
        assert page.evaluate('studioReview.snapshot()')==before and not page.is_visible('#review-step')
        if not args.baseline:
            assert not misses
            draft.fill(raw)
            assert selected(label)
            confirm.press('Enter')
            assert page.is_visible('#review-step') and page.evaluate('studioReview.snapshot()')==before
            assert not page.inner_text('#review-feedback')
            if key=='maths-ks2-thousand/0':
                options = page.locator('#review-options')
                original = options.locator('button').all_text_contents()
                options.get_by_text('Only tens',exact=True).press('Enter')
                assert page.locator('#review-clue').is_visible() and not page.inner_text('#review-feedback')
                assert options.locator('button').all_text_contents()==original
                scheduled = page.evaluate('studioReview.snapshot()')
                assert scheduled['records'][key]['gap']==1
                page.click('[data-speak-answer=recall]')
                assert page.inner_text('#review-clue') in page.inner_text('#spoken-question')
                page.click('#mic-start')
                page.wait_for_selector('#mic-finish')
                page.wait_for_timeout(3400)
                page.click('#mic-finish')
                page.wait_for_selector('#spoken-use',timeout=90000)
                draft.fill('Tens and hundreds')
                assert selected('Tens and hundreds') and not page.inner_text('#review-feedback')
                confirm.press('Enter')
                assert 'revised your reasoning' in page.inner_text('#review-feedback')
                assert page.evaluate('studioReview.snapshot()')==scheduled
                print('Keyboard misconception, spoken prompt and edited correction passed.',flush=True)
        browser.close()
