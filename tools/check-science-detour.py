"""Exercise a local model response and cancellation during a guided investigation."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, default=4173)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
course = next(c for c in json.loads((root/'courses/pathways.json').read_text())
              if c['id']=='england-ks3-science')
lab = course['lessons'][1]['coach']['investigation']
origin = f'http://127.0.0.1:{args.port}'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
    errors, posts = [], []
    page.on('pageerror',lambda error:errors.append(str(error)))
    def observe(request):
        if request.url == origin+'/api/tutor':
            posts.append(request.post_data_json)
        elif request.url.startswith('http') and not request.url.startswith(origin+'/'):
            errors.append(request.url)
    page.on('request',observe)
    page.goto(origin)
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.evaluate('c=>window.studioLibrary.openCourse(c,1)',course)
    page.click('#course-discuss')
    page.wait_for_function("document.querySelector('#tutor-status').innerText.includes('Local model detected')",timeout=10000)
    choices = page.locator('#teacher-decisions')
    def pick(label):
        choices.get_by_text(label,exact=True).click()
    pick('Investigate together')
    pick('Test a prediction')
    pick(lab['alternative'])
    pick('Try the model')
    panel = page.locator('#teacher-science-lab')
    panel.locator('select').last.select_option('0')
    report = panel.locator('[role=status]').inner_text()
    order = choices.locator('button').all_inner_texts()
    snapshot = page.evaluate('studioReview.snapshot()')
    def ask(text):
        page.fill('#tutor-question',text)
        with page.expect_request(origin+'/api/tutor'):
            page.click('#ask-tutor')
        assert posts[-1]['subject']=='Independent question',posts[-1]
        assert posts[-1]['question']==text and 'previous' not in posts[-1]
    def restored():
        assert page.inner_text('#tutor-answer') == lab['retry']
        assert choices.locator('button').all_inner_texts()==order
        assert panel.locator('[role=status]').inner_text()==report
        assert page.evaluate('studioReview.snapshot()')==snapshot
        assert page.evaluate('document.activeElement.id')=='teacher-reply'
    page.fill('#tutor-question','How do clouds form over mountains?')
    page.click('#ask-tutor')
    pick('What turns into drops?')
    assert 'other gases' in page.inner_text('#tutor-answer') and not posts
    pick('Return to my experiment')
    restored()
    page.fill('#tutor-question','What causes the sound of thunder?')
    page.click('#ask-tutor')
    assert 'hot air expands' in page.inner_text('#tutor-answer') and not posts
    pick('Why does it rumble?')
    pick('Return to my experiment')
    restored()
    with page.expect_response(origin+'/api/tutor',timeout=125000) as response:
        ask('Can you invent a rhyme about an umbrella?')
    payload = response.value.json()
    assert response.value.ok and not payload.get('fallback') and payload.get('source') in (None,'model'),payload
    pick('Return to my experiment')
    restored()
    ask('Why are rainbows curved?')
    assert page.inner_text('#tutor-answer') == lab['retry']
    assert choices.locator('button').all_inner_texts()==order
    page.click('#cancel-tutor')
    restored()
    assert page.input_value('#tutor-question') == 'Why are rainbows curved?'
    pick(lab['answer'])
    assert page.inner_text('#tutor-answer').startswith(lab['reason'])
    assert not errors and len(posts)==2,(errors,len(posts))
    print(json.dumps(dict(question=posts[0]['question'],answer=payload['answer'],restored=True,cancelled=True)))
    browser.close()
