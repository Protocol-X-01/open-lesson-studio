"""Check local speech recognition and confirmation for fractions inquiries."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
import wave

from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
origin = f'http://127.0.0.1:{parser.parse_args().port}'
root = Path(__file__).resolve().parents[1]
course = next(course for course in json.loads((root/'courses/stem.json').read_text())
              if course.get('id') == 'ks2/Mathematics')
cases = [
    ('Maya', 0, 0, 'Do the halves have to be equal?'),
    ('Anika', 0, 1, 'Does one quarter mean four pieces?'),
    ('Robin', 1, 0, 'Why does a bigger denominator give a smaller piece?'),
    ('Alex', 1, 1, 'What if the two strips are different lengths?'),
    ('Samira', 2, 0, 'Why does the bottom number stay the same when I make more batches?'),
    ('Elena', 2, 1, 'Show me another way'),
]
misses = []
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    for teacher,lesson,index,utterance in cases:
        inquiry = course['lessons'][lesson]['inquiries'][index]
        step = course['lessons'][lesson]['checkpoint']['method']
        wav = synthetic(origin,folder,utterance,teacher)
        # Chromium loops a fake input once the file reaches its end.
        with wave.open(wav,'rb') as recording:
            duration = recording.getnframes() / recording.getframerate()
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+wav])
        page = browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
        errors = []
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('([course,lesson])=>studioLibrary.openCourse(course,lesson)',[course,lesson])
        page.evaluate("studioReview.restore({version:1,records:{}})")
        page.click('#course-discuss')
        decisions = page.locator('#teacher-decisions')
        if teacher != 'Maya':
            decisions.get_by_text('Check my method', exact=True).click()
        def ask(text):
            page.fill('#tutor-question',text)
            page.click('#ask-tutor')
        followup = utterance == 'Show me another way'
        if followup:
            decisions.get_by_text(step['answer'], exact=True).click()
            ask(inquiry['questions'][0])
        def state():
            return (page.inner_text('#tutor-answer'),
                    decisions.locator('[data-spoken-choice]').all_text_contents(),
                    page.evaluate('studioReview.snapshot()'))
        before = state()
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(round((duration-2)*1000))
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=60000)
        heard = page.input_value('#spoken-draft')
        preview = page.inner_text('#spoken-match')
        print(teacher,repr(heard),preview,flush=True)
        assert state()==before and not page.input_value('#tutor-question')
        if teacher == 'Maya':
            # The open activity has a suggested question without two answer choices.
            label = inquiry['questions'][0]
            page.fill('#spoken-draft','I heard a different question.')
            replacement = page.locator('#spoken-replacements').get_by_text(label,exact=True)
            replacement.click()
            assert state()==before and page.input_value('#spoken-draft')==label
            page.locator('#spoken-replacements').get_by_text('Restore my draft',exact=True).click()
            assert page.input_value('#spoken-draft')=='I heard a different question.'
            page.fill('#spoken-draft',heard)
        if 'Explore this idea' not in preview:
            misses.append((teacher,heard))
            browser.close()
            continue
        page.click('#spoken-use')
        assert state()==before and page.input_value('#tutor-question')==heard
        page.click('#ask-tutor')
        reply,choices,schedule = state()
        assert inquiry['again' if followup else 'first'] in reply,reply
        assert step['reason'] not in reply and choices==before[1] and schedule==before[2]
        assert not errors, errors
        browser.close()
assert not misses, misses
