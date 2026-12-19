"""Ask a spoken follow-up to a typed answer using a local synthetic voice."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
origin = f'http://127.0.0.1:{parser.parse_args().port}'
courses = json.loads((Path(__file__).resolve().parents[1]/'courses/pathways.json').read_text())
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    for phrase in ['I disagree.', 'I choose the first one.']:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+synthetic(origin,folder,phrase)])
        page = browser.new_page(viewport={'width':360,'height':720})
        requests = []
        page.on('request', lambda req: requests.append(req.url) if req.url.endswith('/api/tutor') else None)
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.select_option('#course-path','england')
        page.select_option('#course-stage','ks1')
        page.click('#course-steps button:nth-child(2)')
        page.evaluate('window.studioReview.restore({version:1, records:{}})')
        page.click('#course-discuss')
        page.wait_for_function("document.getElementById('tutor-status').textContent.includes('Local model detected')")
        page.fill('#tutor-question','fifteen pence')
        with page.expect_response('**/api/tutor') as first:
            page.click('#ask-tutor')
        coach = courses[0]['lessons'][1]['coach']
        method = coach['method']
        board = page.locator('#tutor-answer')
        record = "window.studioReview.snapshot().records['england-ks1-mathematics/1']"
        assert first.value.json()['source']=='lesson'
        page.wait_for_function("prompt => document.getElementById('tutor-answer').textContent.includes(prompt)",arg=method['prompt'])
        assert not page.evaluate(record)
        options = page.locator('#teacher-decisions [data-spoken-choice]')
        order = options.all_text_contents()
        assert set(order)=={method['answer'],method['alternative']}
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(4100)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=60000)
        draft = page.input_value('#spoken-draft')
        page.click('#spoken-use')
        assert page.input_value('#tutor-question')==draft and not page.evaluate(record)
        page.click('#ask-tutor')
        if phrase.startswith('I disagree'):
            assert 'disagree' in draft.lower(),draft
            assert method['clue'] in board.inner_text() and not page.evaluate(record)
            assert order==options.all_text_contents()
            options.get_by_text(method['answer'],exact=True).click()
            gap=1
        else:
            assert 'first' in draft.lower(),draft
            gap = 3 if order[0]==method['answer'] else 1
            if gap==1:
                assert method['clue'] in board.inner_text()
                options.get_by_text(method['answer'],exact=True).click()
        assert coach['reason'] in board.inner_text() and page.evaluate(record)['gap']==gap
        assert len(requests)==1
        print(json.dumps(dict(transcript=draft, choices=order, gap=gap, result=board.inner_text())),flush=True)
        browser.close()
