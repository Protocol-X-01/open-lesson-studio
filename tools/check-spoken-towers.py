"""Check editable tower predictions with synthetic voices and a Chromium microphone."""
import argparse
import json
import shutil
import tempfile
import wave
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
origin = f'http://127.0.0.1:{parser.parse_args().port}'
question = 'How can I tell which tower is taller?'
follow = 'What if one tower stands on a book?'
cases = [
    (0,question,'side by side'),
    (1,follow,'Has the red tower itself grown taller?'),
    (2,'I think it got taller.','Count the blocks'),
    (2,'It looks taller.','Count the blocks'),
    (2,'No, the book lifted it.','has not grown'),
    (3,'The yellow tower.','the yellow tower is taller'),
    (3,'The green tower.','Imagine sliding the book out'),
    (4,'From the table to each top.','Start your finger at the bottom block'),
]
voices = ['Maya', 'Daniel', 'Anika', 'Robin', 'Samira', 'Rafael', 'Alex', 'Elena']


def run(pw, directory, voice, stage, phrase, expected):
    audio = synthetic(origin, directory, phrase, voice)
    with wave.open(audio) as recording:
        duration = recording.getnframes() / recording.getframerate()
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
        '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture=' + audio])
    page = browser.new_page(viewport={'width': 360, 'height': 740}, reduced_motion='reduce')
    errors, questions = [], []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('request',lambda r: questions.append(r.post_data_json) if r.url.endswith('/api/tutor') else None)
    page.goto(origin)
    page.click('#welcome-skip')
    page.click('#choose-teacher')
    page.click(f'#teachers [data-teacher="{voice}"]')
    page.click('#talk-teacher')
    for text in [question,follow,'Test my idea','Check my reasoning'][:stage]:
        page.fill('#tutor-question',text)
        page.press('#ask-tutor','Enter')
    before = page.evaluate('studioReview.snapshot()')
    prompt = page.inner_text('#tutor-answer')
    page.click('[data-speak-answer=tutor]',timeout=5000)
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout((duration - 2.5) * 1000)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=90000)
    transcript = page.input_value('#spoken-draft')
    preview = page.inner_text('#spoken-match')
    if stage==2:
        group = page.locator('#spoken-replacements')
        for label in ['Yes','No']:
            group.get_by_text(label,exact=True).press('Enter')
            assert page.input_value('#spoken-draft')==label
            assert f'selects “{label}”' in page.inner_text('#spoken-match')
        group.get_by_text('Restore my draft',exact=True).press('Enter')
        assert page.input_value('#spoken-draft')==transcript
        assert page.inner_text('#spoken-match')==preview
    # Never treat a homophone as a confirmed yes or no.
    if transcript.lower().startswith(('know ','now ')):
        assert 'selects' not in preview
    def normal(text):
        return text.lower().rstrip('!.?').replace(',','')
    edited = normal(phrase)!=normal(transcript)
    if edited:
        page.fill('#spoken-draft',phrase)
    assert not questions and not page.input_value('#tutor-question')
    page.press('#spoken-use','Enter')
    assert page.input_value('#tutor-question') == (phrase if edited else transcript)
    assert not questions and page.inner_text('#tutor-answer') == prompt
    assert page.evaluate('studioReview.snapshot()') == before
    page.press('#ask-tutor','Enter')
    assert expected in page.inner_text('#tutor-answer'),page.inner_text('#tutor-answer')
    assert not questions and not errors,(questions,errors)
    print(json.dumps(dict(voice=voice,phrase=phrase,transcript=transcript,preview=preview,
                          edited=edited,confirmed=True)),flush=True)
    browser.close()


with sync_playwright() as pw, tempfile.TemporaryDirectory() as directory:
    for voice,case in zip(voices,cases,strict=True):
        run(pw,directory,voice,*case)
