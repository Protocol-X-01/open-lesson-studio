"""Exercise local recognition, reversible editing and confirmation using synthetic voices only."""
import argparse
import json
import shutil
import tempfile
import wave

from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
parser.add_argument('--reasons',action='store_true',help='Compare the same choice with two different reasons')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
voices = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']
def run(pw, directory, voice):
    ask = voices.index(voice)%2 == 0
    phrase = 'Why does the water go that way?' if ask else 'I choose the right.'
    if args.reasons:
        phrase = 'I choose the right because it is ' + ('lower.' if ask else 'higher.')
    audio = synthetic(origin, directory, phrase, voice)
    with wave.open(audio) as recording:
        duration = recording.getnframes() / recording.getframerate()
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
        '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture=' + audio])
    page = browser.new_page(viewport={'width': 320, 'height': 640}, reduced_motion='reduce')
    posts, errors = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda r: posts.append(r.url) if r.method == 'POST' else None)
    page.goto(origin)
    page.click('#welcome-skip')
    page.click('#choose-teacher')
    page.click(f'#teachers [data-teacher="{voice}"]')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.evaluate("studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.stage==='early' && c.subject==='Science'),0)")
    page.click('#picture-talk')
    before = page.evaluate('studioReview.snapshot()')
    prompt = page.inner_text('#tutor-answer')
    page.click('[data-speak-answer=tutor]')
    assert page.inner_text('#spoken-question') == prompt
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout((duration - 2.5) * 1000)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use', timeout=90000)
    transcript = page.input_value('#spoken-draft')
    preview = page.inner_text('#spoken-match')
    match = 'Your request is “Why?”' if ask else 'selects “Right”'
    if args.reasons:
        match = 'You chose “Right” and gave a reason'
    recognised = match in preview
    if args.reasons:
        recognised = recognised and transcript.lower().strip(' .!').replace(',','') == phrase.lower().strip('.')
    replacements = page.locator('#spoken-replacements')
    replacements.get_by_text('Left', exact=True).click()
    if args.reasons and 'gave a reason' in preview:
        assert 'You chose “Left” and gave a reason' in page.inner_text('#spoken-match')
        assert page.input_value('#spoken-draft') == 'Left ' + transcript[transcript.lower().index('because'):]
    else:
        assert 'selects “Left”' in page.inner_text('#spoken-match')
    replacements.get_by_text('Give me a clue',exact=True).click()
    assert 'Your request is “Give me a clue”' in page.inner_text('#spoken-match')
    replacements.get_by_text('Restore my draft',exact=True).click()
    assert page.input_value('#spoken-draft') == transcript
    assert page.inner_text('#spoken-match') == preview
    if not recognised and args.reasons:
        page.fill('#spoken-draft',phrase)
    elif not recognised:
        replacements.get_by_text('Why?' if ask else 'Right',exact=True).click()
    assert match in page.inner_text('#spoken-match')
    assert not page.input_value('#tutor-question')
    page.click('#spoken-use')
    assert page.input_value('#tutor-question')
    assert page.inner_text('#tutor-answer') == prompt
    assert not page.text_content('#picture-reply')
    page.click('#ask-tutor')
    if args.reasons:
        expected = 'You used the slope' if ask else 'Think about high and low again'
        assert expected in page.inner_text('#tutor-answer')
        assert bool(page.text_content('#picture-reply')) == ask
    else:
        assert ('Gravity pulls water down' if ask else 'The water runs down') in page.inner_text('#tutor-answer')
        assert bool(page.text_content('#picture-reply')) != ask
    assert page.evaluate('studioReview.snapshot()') == before
    assert not errors and not any(url.endswith('/api/tutor') for url in posts), (errors,posts)
    print(json.dumps(dict(voice=voice,phrase=phrase,transcript=transcript,matched=recognised)),flush=True)
    browser.close()


with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
    for voice in voices:
        run(pw,folder,voice)
