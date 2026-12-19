"""Exercise a smaller example with local speech and a synthetic Chromium microphone."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--request',action='store_true',help='Capture the revisit request through the synthetic microphone')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
root = Path(__file__).resolve().parents[1]
course = next(c for c in json.loads((root/'courses/pathways.json').read_text()) if c['id']=='england-ks3-computing')
method = course['lessons'][0]['coach']['method']
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    wav = synthetic(origin,folder,'Revisit the smaller example.' if args.request else 'One, zero.')
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
        '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+wav])
    page = browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
    errors, spoken = [], []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:spoken.append(r.post_data_json['text']) if r.url.endswith('/api/speech/speak') else None)
    page.goto(origin)
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.evaluate('c=>window.studioLibrary.openCourse(c,0)',course)
    page.click('#course-discuss')
    decisions = page.locator('#teacher-decisions')
    def choose(label):
        decisions.get_by_text(label,exact=True).click()
    choose('Check my method')
    for _ in range(2):
        choose(method['alternative'])
    def state():
        return page.evaluate("""()=>[document.getElementById('tutor-answer').textContent,
          document.getElementById('teacher-decisions').textContent,window.studioReview.snapshot()]""")
    before = state()
    assert method['practice']['prompt'] in before[0]
    page.click('#hear-tutor')
    page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
    labels = decisions.locator('[data-spoken-choice]').all_text_contents()
    names = {'10':'one zero','01':'zero one'}
    assert spoken == [before[0],'First. '+names[labels[0]],'Second. '+names[labels[1]],
                      'You can also say, “Return to my question”.'],spoken
    page.click('[data-speak-answer=tutor]')
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout(3600)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=60000)
    heard = page.input_value('#spoken-draft')
    print('Synthetic draft',repr(heard),page.inner_text('#spoken-match'),flush=True)
    if args.request:
        assert 'No single choice' in page.inner_text('#spoken-match')
    assert state()==before and not page.input_value('#tutor-question')
    for wording,request in [('Hint?', 'Give me a clue'),('WHY?', 'Explain this example'),
                            ('Back to my question.', 'Return to my question')]:
        page.fill('#spoken-draft',wording)
        assert 'Your request is “'+request+'”' in page.inner_text('#spoken-match')
        assert state()==before
    page.fill('#spoken-draft','not one zero')
    assert 'No single choice' in page.inner_text('#spoken-match')
    replacements = page.locator('#spoken-replacements')
    replacements.get_by_text('01',exact=True).click()
    assert '“01”' in page.inner_text('#spoken-match')
    replacements.get_by_text('Restore my draft').click()
    assert page.input_value('#spoken-draft')=='not one zero'
    page.fill('#spoken-draft','zero one')
    assert '“01”' in page.inner_text('#spoken-match')
    page.fill('#spoken-draft','one zero')
    assert '“10”' in page.inner_text('#spoken-match')
    page.click('#spoken-use')
    assert state()==before and page.input_value('#tutor-question')=='one zero'
    page.click('#ask-tutor')
    assert method['prompt'] in state()[0] and method['practice']['reason'] in state()[0]
    assert state()[2]==before[2] and not errors,errors
    print('Both positions read as digits. Draft, correction, undo, preview and separate submission passed.')
    choose(method['alternative'])
    assert method['countercheck'] in state()[0] and method['reason'] not in state()[0]
    choose(method['alternative'])
    assert 'Revisit the smaller example' in state()[1]
    comparison = state()
    spoken.clear()
    page.click('#hear-tutor')
    page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
    assert spoken[-1] == 'You can also say, “Revisit the smaller example”.',spoken
    assert len(spoken)==4 and spoken[0]==comparison[0] and state()==comparison
    page.click('[data-speak-answer=tutor]')
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout(3600)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=60000)
    original = page.input_value('#spoken-draft')
    preview = page.inner_text('#spoken-match')
    print('Second synthetic draft',repr(original),preview,flush=True)
    assert state()==comparison and not page.input_value('#tutor-question')
    if args.request:
        assert 'Your request is “Revisit the smaller example”' in preview
    page.fill('#spoken-draft','do not revisit the smaller example')
    assert 'No single choice' in page.inner_text('#spoken-match')
    replacements.get_by_text('Revisit the smaller example',exact=True).click()
    assert 'Your request is “Revisit the smaller example”' in page.inner_text('#spoken-match')
    if args.request:
        page.fill('#spoken-draft',original)
        assert page.inner_text('#spoken-match')==preview
    confirmed = page.input_value('#spoken-draft')
    assert state()==comparison
    page.click('#spoken-use')
    assert state()==comparison and page.input_value('#tutor-question')==confirmed
    page.click('#ask-tutor')
    assert method['practice']['prompt'] in state()[0] and state()[2]==before[2]
    assert not errors,errors
    print('Read both navigation requests. Hint, explanation, return, negation and confirmed revisit passed.')
    browser.close()
