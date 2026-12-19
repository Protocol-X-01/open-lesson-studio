"""Check that the local voice reads the selected review hint and only remaining options."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--subject',choices=['science','computing','mathematics'],default='science')
parser.add_argument('--port',type=int,required=True)
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
courses = json.loads((Path(__file__).resolve().parents[1]/'courses/pathways.json').read_text())
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
    requests,errors = [],[]
    page.on('request',lambda r:requests.append(r) if r.method=='POST' else None)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin)
    page.click('#welcome-skip')
    for region,miss in [('england',0),('us',1)]:
        key = region+'-ks2-'+args.subject
        lesson = next(c for c in courses if c.get('id')==key)['lessons'][1]
        card = lesson['review']
        saved = dict(version=1,records={key+'/1':dict(gap=3,due=1)})
        page.evaluate('s=>studioReview.restore(s)',saved)
        page.click('#review-list summary')
        page.click('#review-start')
        options = page.locator('#review-options')
        wrong = card['alternatives'][miss]
        options.get_by_text(wrong,exact=True).click()
        remaining = options.locator('button:enabled').evaluate_all('els=>els.map(b=>b.getAttribute("aria-label"))')
        assert len(remaining)==2 and not any(line.endswith(wrong) for line in remaining)
        hint = page.inner_text('#review-clue')
        assert card['choiceHints'][wrong] in hint
        requests.clear()
        page.click('[data-read-lesson=recall]')
        page.wait_for_function("document.getElementById('recall-speech-status').textContent==='Finished reading.'",timeout=120000)
        assert not errors and all(r.url==origin+'/api/speech/speak' for r in requests),errors
        lines = [r.post_data_json['text'] for r in requests]
        assert lines==[card['prompt'],hint,*remaining],lines
        assert not page.inner_text('#review-feedback')
        print(key,hint,flush=True)
    browser.close()
