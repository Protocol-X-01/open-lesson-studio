"""Exercise the spoken reasoning step against a running loopback voice classroom."""
import argparse
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
origin = f'http://127.0.0.1:{parser.parse_args().port}'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce')
    requests = []
    page.on('request',lambda r: requests.append(r) if r.method == 'POST' else None)
    page.goto(origin)
    page.click('#welcome-skip')
    page.evaluate("""window.studioReview.restore({version:1,records:{'england-ks4-mathematics/1':{gap:3,due:1}}})""")
    page.click('#review-list summary')
    page.click('#review-start')
    options = page.locator('#review-options')
    options.get_by_text('11 minutes',exact=True).click()
    assert page.is_visible('#review-step') and not page.inner_text('#review-feedback')
    page.click('[data-read-lesson="recall"]')
    page.wait_for_function("document.getElementById('recall-speech-status').textContent === 'Finished reading.'",timeout=120000)
    assert requests and all(req.url == origin+'/api/speech/speak' for req in requests)
    texts = [req.post_data_json['text'] for req in requests]
    assert texts == [page.inner_text('#review-prompt'),page.inner_text('#review-step'),*[f'Option {i}. {label}' for i,label in enumerate(options.locator('button').all_text_contents(),1)]], texts
    options.get_by_text('The slowest time is far from the others',exact=True).click()
    assert not page.inner_text('#review-feedback')
    requests.clear()
    page.click('[data-read-lesson="recall"]')
    page.wait_for_function("document.getElementById('recall-speech-status').textContent === 'Finished reading.'",timeout=120000)
    retry = [req.post_data_json['text'] for req in requests]
    assert retry==texts[:2]+[page.inner_text('#review-clue')]+texts[2:],retry
    options.get_by_text('There are six times in the ordered list',exact=True).click()
    assert 'tomorrow' in page.inner_text('#review-feedback')
    print('Median question, reasoning prompt and three choices played in order. Incorrect reasoning due tomorrow.')
    requests.clear()
    page.evaluate("""window.studioReview.restore({version:1,records:{'england-ks3-computing/2':{gap:1,due:1}}})""")
    page.click('#review-list summary')
    page.click('#review-start')
    assert '0011' in page.inner_text('#review-prompt')
    page.click('[data-read-lesson="recall"]')
    page.wait_for_function("document.getElementById('recall-speech-status').textContent === 'Finished reading.'",timeout=120000)
    texts = [req.post_data_json['text'] for req in requests]
    assert 'zero zero one one' in texts[0] and 'zero zero zero one' in texts[0], texts
    assert any('zero one zero zero' in t for t in texts[1:]), texts
    print('Binary review read each bit, including leading zeros.')
    requests.clear()
    page.evaluate("""window.studioReview.restore({version:1,records:{'maths-ks4-standard/0':{gap:3,due:1}}})""")
    page.click('#review-list summary')
    page.click('#review-start')
    page.click('[data-read-lesson="recall"]')
    page.wait_for_function("document.getElementById('recall-speech-status').textContent === 'Finished reading.'",timeout=120000)
    assert all(req.url == origin+'/api/speech/speak' for req in requests)
    texts = [req.post_data_json['text'] for req in requests]
    assert texts[0]=='Write 0.00083 in standard form.',texts
    assert {line.split('. ',1)[1] for line in texts[1:]}=={
        'eight point three times ten to the power minus four','eight point three times ten to the power four',
        'eighty three times ten to the power minus five'
    },texts
    print('Local narration completed with separate positive and negative exponent scripts.')
    browser.close()
