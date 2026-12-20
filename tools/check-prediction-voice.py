"""Send a synthetic learner explanation through the real loopback microphone path."""
import argparse
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
parser.add_argument('--reason',action='store_true',help='Speak the revised reason after a mistaken choice')
parser.add_argument('--edit',action='store_true',help='Practise editing a short code transcription before confirmation')
parser.add_argument('--compare',action='store_true',help='Check the two local readings of the short code phrase')
parser.add_argument('--primary',action='store_true',help='Check a Grade 4 collision prediction and its reason')
args = parser.parse_args()
if args.primary and (args.reason or args.edit or args.compare):
    parser.error('Run the primary science prediction on its own')
if args.edit or args.compare:
    args.reason = True
origin = f'http://127.0.0.1:{args.port}'
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    phrase = ('Yes, because there was no sound.' if args.primary else
              'Both have the same letter.' if args.reason else 'Two crossings because the code P is repeated.')
    sample = synthetic(origin, folder, 'The code P is repeated.' if args.edit or args.compare else phrase)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
        '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture=' + sample])
    page = browser.new_page(viewport={'width':360,'height':720}, reduced_motion='reduce')
    posted = []
    page.on('request', lambda req: posted.append(req.url) if req.method=='POST' else None)
    page.goto(origin)
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.select_option('#course-path','us')
    page.select_option('#course-stage',label='Grade 4' if args.primary else 'Grade 7')
    page.select_option('#course-subject','Science' if args.primary else 'Computing')
    page.locator('#course-steps button').nth(1).click()
    choices = page.locator('#teacher-decisions')
    if args.primary:
        page.click('#course-discuss')
        page.fill('#tutor-question','New problem')
        page.click('#ask-tutor')
        choices.get_by_text('Test a prediction',exact=True).click()
    else:
        page.click('#course-claim')
        choices.get_by_text('Check the event codes before dropping a row',exact=True).click()
    if args.reason:
        choices.get_by_text('Two crossings',exact=True).click()
        choices.get_by_text('The minute repeats',exact=True).click()
        assert 'Compare the letters' in page.inner_text('#tutor-answer')
    before = page.inner_text('#tutor-answer')
    page.click('[data-speak-answer=tutor]')
    assert page.inner_text('#spoken-question') == before
    assert page.inner_text('#spoken-accept-label') == 'Add to reply'
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout(4700)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=60000)
    draft = page.input_value('#spoken-draft')
    print('Synthetic transcript',repr(draft),flush=True)
    assert page.inner_text('#tutor-answer') == before
    if args.primary:
        assert page.evaluate('s=>studioReplyDraft(s)?.choice',draft)=='Yes the cup began moving',draft
    if args.compare:
        alternative = page.get_by_role('button',name='Another possible transcript',exact=False)
        original = draft
        assert page.locator('#spoken-answer-dialog').evaluate('d => d.scrollWidth <= d.clientWidth')
        # The simulated microphone may deliver an accurate first transcript.
        # Require the intended phrase in the raw results either way.
        correct = 'the code p is repeated'
        if not alternative.is_visible():
            assert original.casefold().rstrip('.') == correct, original
            replacement = page.locator('#spoken-replacements').get_by_text('The minute repeats',exact=True)
        else:
            replacement = alternative
        replacement.focus()
        page.keyboard.press('Enter')
        changed = page.input_value('#spoken-draft')
        assert changed != original and page.inner_text('#tutor-answer') == before
        page.get_by_role('button',name='Restore my draft').click()
        assert page.input_value('#spoken-draft') == original
        if original.casefold().rstrip('.') != correct:
            assert changed.casefold().rstrip('.') == correct, changed
            alternative.click()
            draft = changed
            print('Alternate transcript',repr(draft),flush=True)
        assert page.input_value('#spoken-draft') == draft
        assert page.inner_text('#tutor-answer') == before
    if args.edit:
        # The test acts as the learner. No automatic transcript repair in the app.
        draft = 'The code P is repeated.'
        page.fill('#spoken-draft',draft)
        assert page.inner_text('#tutor-answer') == before
        print('Edited draft',repr(draft),flush=True)
    page.click('#spoken-use')
    assert page.input_value('#tutor-question')==draft
    assert not page.text_content('#spoken-question')
    assert not page.input_value('#spoken-draft') and not page.inner_text('#spoken-replacements')
    assert page.inner_text('#tutor-answer') == before
    page.click('#ask-tutor')
    if args.primary:
        feedback = page.inner_text('#tutor-answer')
        assert 'no soundtrack' in feedback and 'Which detail best supports' in feedback,feedback
        assert 'The cup gains energy of motion' not in feedback
        choices.get_by_text('The cup makes a loud noise',exact=True).click()
        assert 'silent video' in page.inner_text('#tutor-answer')
        page.fill('#tutor-question','The cup starts moving after the bump.')
        page.click('#ask-tutor')
        assert 'The cup gains energy of motion' in page.inner_text('#tutor-answer')
    elif not args.reason:
        assert 'Which detail links' in page.inner_text('#tutor-answer'), page.inner_text('#tutor-answer')
        choices.get_by_text('The minute repeats',exact=True).click()
        assert 'Compare the letters' in page.inner_text('#tutor-answer')
        page.fill('#tutor-question','The event code repeats.')
        page.click('#ask-tutor')
    if not args.primary:
        assert 'P occurs twice' in page.inner_text('#tutor-answer')
    assert posted==[origin+'/api/speech/transcribe'], posted
    print('Draft confirmed, evidence requested, clue and revision passed. Only local transcription requested.')
    browser.close()
