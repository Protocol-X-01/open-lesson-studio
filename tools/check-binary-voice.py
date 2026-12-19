"""Check a fixed-width review answer with a synthetic microphone and local speech."""
import argparse
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
origin = f'http://127.0.0.1:{parser.parse_args().port}'
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    sample = synthetic(origin, folder, 'Zero, one, zero, zero.')
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
        '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture=' + sample])
    page = browser.new_page(viewport={'width':360,'height':720})
    page.goto(origin)
    page.click('#welcome-skip')
    page.evaluate("""window.studioReview.restore({version:1,records:{'england-ks3-computing/2':{gap:1,due:1}}})""")
    page.click('#review-list summary')
    page.click('#review-start')
    page.click('[data-speak-answer=recall]')
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout(4300)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=60000)
    draft = page.input_value('#spoken-draft')
    print('Synthetic microphone transcript', repr(draft))
    assert '0100' in page.inner_text('#spoken-match'), draft
    assert not page.is_visible('#review-step')
    page.fill('#spoken-draft','100')
    assert page.is_disabled('#spoken-use')
    page.fill('#spoken-draft','zero one zero zero')
    page.click('#spoken-use')
    assert 'second carry' in page.inner_text('#review-step')
    assert not page.inner_text('#review-feedback')
    print('Leading zero retained, shortened input rejected, reasoning required.')
    page.evaluate("""window.studioReview.restore({version:1,records:{'england-ks3-computing/2':{gap:7,due:1,variant:2}}})""")
    page.click('#review-list summary')
    page.click('#review-start')
    assert '101' in page.inner_text('#review-prompt')
    page.click('[data-speak-answer=recall]')
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout(4300)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=60000)
    for text in ['01','1','0001','zero one','one hundred and one']:
        page.fill('#spoken-draft',text)
        assert page.is_disabled('#spoken-use'),text
    for text in ['zero zero one','0-0-1','0 0 1']:
        page.fill('#spoken-draft',text)
        assert '001' in page.inner_text('#spoken-match') and page.is_enabled('#spoken-use'),text
    assert not page.is_visible('#review-step')
    page.click('#spoken-use')
    assert page.is_visible('#review-step') and not page.inner_text('#review-feedback')
    print('Three-bit review preserved width on edited speech and waited for confirmation.')
    browser.close()
