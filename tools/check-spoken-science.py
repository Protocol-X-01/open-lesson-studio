"""Test a synthetic free explanation, explicit approval and spoken evidence choices."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
import wave
from synthetic_voice import synthetic
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',required=True,type=int)
parser.add_argument("--primary",action="store_true")
parser.add_argument('--reason',action='store_true',help='Explain the follow-up choice')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
courses = json.loads((Path(__file__).resolve().parents[1]/'courses/pathways.json').read_text())
course = next(c for c in courses if c['id']==("england-ks2-science" if args.primary else "england-ks3-science"))
lab = course['lessons'][2]['coach']['investigation']
step = lab['evidence']
with sync_playwright() as pw, tempfile.TemporaryDirectory() as directory:
    claim = "I would change both settings." if args.primary else 'I think the north gets more daylight because it is closer to the sun.'
    if args.reason:
        claim = ('Keep it fixed because I should change both settings.' if args.primary else
                 'The southern station because it is closer to the sun.')
    audio = synthetic(origin,directory,claim)
    with wave.open(audio) as recording:
        duration = recording.getnframes()/recording.getframerate()
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
        '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+audio])
    page = browser.new_page(viewport={'width':360,'height':740}, reduced_motion='reduce')
    spoken, posts = [], []
    def observe(request):
        if request.url.endswith('/api/speech/speak'):
            spoken.append(request.post_data_json)
        elif request.method=='POST' and not request.url.endswith('/api/speech/transcribe'):
            posts.append(request.url)
    page.on('request',observe)
    page.goto(origin+'/#meet-teachers')
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.evaluate('course=>window.studioLibrary.openCourse(course,2)',course)
    page.click('#course-discuss')
    choices = page.locator('#teacher-decisions button')
    choices.get_by_text('Investigate together',exact=True).click()
    choices.get_by_text('Test a prediction',exact=True).click()
    if args.reason:
        for label in [lab['answer'],'Teach it back','Test my reasoning']:
            choices.get_by_text(label,exact=True).click()
        order = choices.all_inner_texts()[:2]
    before = page.inner_text('#tutor-answer')
    assert before==(step if args.reason else lab)['experiment']
    schedule = page.evaluate('window.studioReview.snapshot()')
    page.click('[data-speak-answer=tutor]')
    page.click('#mic-start')
    page.wait_for_timeout(int((duration-2)*1000))
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=90000)
    transcript = page.input_value('#spoken-draft')
    assert page.inner_text('#tutor-answer')==before and not page.input_value('#tutor-question')
    assert not page.evaluate('s=>window.studioReplyPreview(s)',transcript)
    page.click('#spoken-use')
    assert page.inner_text('#tutor-answer')==before and page.input_value('#tutor-question')==transcript
    page.click('#ask-tutor')
    reply = page.inner_text('#tutor-answer')
    expected = step['reasoning']['probe'] if args.reason else step['challenge']+' '+step['experiment']
    assert reply==expected,(transcript,reply)
    if args.reason:
        assert choices.all_inner_texts()[:2]==order
    original = choices.all_inner_texts()[:2]
    assert set(original)=={step['answer'],step['alternative']}
    assert page.evaluate('window.studioReview.snapshot()')==schedule
    page.click('#hear-tutor')
    page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
    assert [r['text'] for r in spoken] == [' '.join(reply.split()),'First. '+original[0],'Second. '+original[1]]
    assert all(r['teacher']=='Maya' for r in spoken) and not posts
    page.check('#speak-replies')
    choices.get_by_text('Try the model',exact=True).click()
    with page.expect_request('**/api/speech/speak',timeout=30000):
        page.click('#check-lab-setup')
    guide = page.inner_text('#setup-guidance').split(' · ',1)[1]
    page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
    assert spoken[-1]['text']==guide and spoken[-1]['teacher']=='Maya' and not posts
    assert page.inner_text('#tutor-answer')==reply and choices.all_inner_texts()[:2]==original
    print(json.dumps(dict(transcript=transcript,reply=reply,choices=original,voice='Maya',setup=guide,otherPosts=posts)))
    browser.close()
