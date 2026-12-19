"""A synthetic microphone replies to a written teacher prediction without model calls."""
import argparse
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',required=True,type=int)
mode=parser.add_mutually_exclusive_group()
mode.add_argument('--claim',action='store_true')
mode.add_argument('--reason',action='store_true')
mode.add_argument('--retry',action='store_true')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
    phrase = 'It gets higher because the string gets longer.' if args.claim else 'It gets lower.'
    if args.reason:
        phrase = 'It gets shorter because the bridge moves towards the finger.'
    audio = synthetic(origin,folder,'I choose the second one.' if args.retry else phrase)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
        '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+audio])
    page = browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
    posts=[]
    page.on('request',lambda req: posts.append(req.url) if req.method=='POST' else None)
    page.goto(origin)
    page.click('#welcome-skip')
    page.click('#talk-teacher')
    page.fill('#tutor-question','How does a violin make sound?')
    page.click('#ask-tutor')
    page.locator('#teacher-decisions').get_by_text('What does the finger change?',exact=True).click()
    if args.retry:
        page.click('#teacher-clue')
        assert page.locator('[data-spoken-choice]').all_inner_texts()==['It gets lower','It gets higher']
    if args.reason:
        page.locator('#teacher-decisions').get_by_text('Test my idea',exact=True).press('Enter')
    prompt=page.inner_text('#tutor-answer')
    page.click('[data-speak-answer=tutor]')
    assert page.inner_text('#spoken-question')==prompt and 'bridge' in prompt
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout(6200 if args.reason else 5400 if args.claim else 3800)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=90000)
    transcript=page.input_value('#spoken-draft')
    print('Synthetic draft',repr(transcript),flush=True)
    replacements = page.locator('#spoken-replacements')
    if args.retry:
        assert 'selects “It gets higher”' in page.inner_text('#spoken-match')
        replacements.get_by_text('It gets lower',exact=True).press('Enter')
        assert 'selects “It gets lower”' in page.inner_text('#spoken-match')
    if args.reason:
        assert 'Your request is “Check my reasoning”' in page.inner_text('#spoken-match')
    requests = ['Check my reasoning' if args.reason else 'Test my idea', 'Show me why']
    if not args.retry:
        requests.append('Give me a clue')
    for request in requests:
        replacements.get_by_text(request, exact=True).press('Enter')
        assert f'Your request is “{request}”' in page.inner_text('#spoken-match')
        assert page.inner_text('#tutor-answer') == prompt
    replacements.get_by_text('Restore my draft', exact=True).press('Enter')
    assert page.input_value('#spoken-draft') == transcript
    assert not page.input_value('#tutor-question')
    page.click('#spoken-use')
    assert page.input_value('#tutor-question')==transcript and page.inner_text('#tutor-answer')==prompt
    page.click('#ask-tutor')
    if args.retry:
        assert 'pitch rises' in page.inner_text('#tutor-answer')
    elif args.reason:
        assert 'Which measurement' in page.inner_text('#tutor-answer')
        assert 'higher pitch' not in page.inner_text('#tutor-answer')
        options = page.locator('#teacher-decisions [data-spoken-choice]')
        options.first.press('Enter')
        assert 'Trace just' in page.inner_text('#tutor-answer')
        options.last.press('Enter')
        assert 'fixed bridge' in page.inner_text('#tutor-answer')
        assert 'higher pitch' in page.inner_text('#tutor-answer')
    elif args.claim:
        assert '30 cm' in page.inner_text('#tutor-answer')
        page.locator('#teacher-decisions').get_by_text('It gets longer',exact=True).press('Enter')
        assert 'Compare the two gaps' in page.inner_text('#tutor-answer')
        page.locator('#teacher-decisions').get_by_text('Another way',exact=True).press('Enter')
        assert 'finger reached the bridge' in page.inner_text('#tutor-answer')
        page.fill('#tutor-question','second')
        page.click('#ask-tutor')
        assert 'higher pitch' in page.inner_text('#tutor-answer')
    else:
        assert 'vibrating stretch' in page.inner_text('#tutor-answer')
        page.fill('#tutor-question','It gets higher')
        page.click('#ask-tutor')
        assert 'pitch rises' in page.inner_text('#tutor-answer')
    assert posts==[origin+'/api/speech/transcribe'],posts
    print('Question context, confirmation, correction and no tutor POST passed.')
    browser.close()
