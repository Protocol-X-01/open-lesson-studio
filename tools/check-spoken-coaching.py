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
parser.add_argument('--unsure', action='store_true')
args = parser.parse_args()
phrase = "I'm not sure." if args.unsure else 'Another way.'
action = 'Give me a clue' if args.unsure else 'Another way'
origin = f'http://127.0.0.1:{args.port}'
voices = ['Maya', 'Daniel', 'Anika', 'Robin', 'Samira', 'Rafael', 'Alex', 'Elena']


def run(pw, directory, voice):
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
    page.click('#talk-teacher')
    page.fill('#tutor-question', 'How does a violin make sound?')
    page.click('#ask-tutor')
    decisions = page.locator('#teacher-decisions')
    decisions.get_by_text('What does the finger change?', exact=True).click()
    decisions.get_by_text('Test my idea', exact=True).click()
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
    recognised = f'Your request is “{action}”' in preview
    replacements = page.locator('#spoken-replacements')
    replacements.get_by_text('Show me why', exact=True).click()
    assert 'Your request is “Show me why”' in page.inner_text('#spoken-match')
    replacements.get_by_text('It gets longer', exact=True).click()
    assert 'selects “It gets longer”' in page.inner_text('#spoken-match')
    replacements.get_by_text('Restore my draft', exact=True).click()
    assert page.input_value('#spoken-draft') == transcript
    assert page.inner_text('#spoken-match') == preview
    if not recognised:
        replacements.get_by_text(action, exact=True).click()
    assert f'Your request is “{action}”' in page.inner_text('#spoken-match')
    assert not page.input_value('#tutor-question')
    assert page.inner_text('#tutor-answer') == prompt
    page.click('#spoken-use')
    assert page.input_value('#tutor-question') == (transcript if recognised else action)
    assert page.inner_text('#tutor-answer') == prompt
    page.click('#ask-tutor')
    expected = page.evaluate("([prompt,teacher,action])=>scienceReply.respond(action,prompt,teacher).text",
                             [prompt, voice, action])
    if args.unsure:
        assert 'Compare the two gaps' in expected and 'higher pitch' not in expected
    assert page.inner_text('#tutor-answer') == expected
    assert decisions.locator('[data-spoken-choice]').all_inner_texts() == ['It gets longer', 'It gets shorter']
    assert page.evaluate('studioReview.snapshot()') == before
    assert posts == [origin + '/api/speech/transcribe'], posts
    assert not errors, errors
    browser.close()
    print(json.dumps(dict(voice=voice, phrase=phrase, transcript=transcript,
                          recognised=recognised, confirmed=True)), flush=True)
    return recognised


with sync_playwright() as pw, tempfile.TemporaryDirectory() as directory:
    missed = [voice for voice in voices if not run(pw, directory, voice)]
    assert not missed, f"Required manual transcript correction for {missed}"
