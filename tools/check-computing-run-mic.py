"""Exercise real local speech with synthetic audio in the computing discussions."""
import argparse
from pathlib import Path
import shutil
import tempfile
import wave

from playwright.sync_api import expect, sync_playwright

from synthetic_voice import synthetic


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'

routes = [
    ('england', 'Key Stage 4', 'england-ks4-theatre-cues', 'Robin', 'en-GB',
     'I choose the first one.', 'Paused', 'The selected rule used Paused'),
    ('us', 'Grades 9–12', 'us-ks4-library-pickup', 'Rafael', 'en-US',
     'It resets to zero.', 'It resets to zero', 'Adding zero keeps the previous total')
]

with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    for region, stage, course, teacher, locale, utterance, preview, explanation in routes:
        wav = synthetic(origin, folder, utterance, teacher)
        with wave.open(wav) as recording:
            duration_ms = 1000 * recording.getnframes() // recording.getframerate()
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
            '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+str(Path(wav).resolve())
        ])
        page = browser.new_page(viewport={'width': 360, 'height': 740}, reduced_motion='reduce',
                                permissions=['microphone'])
        errors, tutor_calls = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('request', lambda request: tutor_calls.append(request.url)
                if request.method == 'POST' and request.url.endswith('/api/tutor') else None)
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('#choose-teacher')
        page.locator(f'#teachers [data-teacher="{teacher}"]').press('Enter')
        page.locator('a[href="#school-courses"]:not([data-stage])').press('Enter')
        page.select_option('#course-path', region)
        page.select_option('#course-stage', label=stage)
        page.select_option('#course-subject', 'Computing')
        if page.locator('#course-picker').is_visible():
            page.select_option('#course-picker', course)
        else:
            expect(page.locator('#course-picker')).to_have_value(course)
        page.locator('#course-steps button').first.press('Enter')
        coach = page.evaluate('studioLibrary.currentCourse().lessons[0].coach')
        for label in (coach['answer'], coach['method']['answer']):
            page.locator('#coach-choices').get_by_role('button', name=label, exact=True).press('Enter')
        lab = page.locator('#computing-lab')
        lab.locator('summary').press('Enter')
        if region == 'england':
            lab.get_by_label('Third term after Rehearsal AND Ready').select_option('direct')
            lab.get_by_role('button', name='Run this case', exact=True).press('Enter')
        else:
            lab.get_by_label('Pickup counts in order').fill('4, 0, 6')
            lab.get_by_role('button', name='Trace one slot', exact=True).press('Enter')
        page.locator('#discuss-computing-run').press('Enter')
        reply = page.locator('#tutor-answer')
        before = reply.inner_text()
        schedule = page.evaluate('studioReview.snapshot()')
        page.locator('[data-speak-answer=tutor]').click()
        page.locator('#mic-start').click()
        expect(page.locator('#spoken-status')).to_contain_text('Listening.')
        page.wait_for_timeout(duration_ms-2300)
        with page.expect_response(origin+'/api/speech/transcribe', timeout=90000) as recognition:
            page.locator('#mic-finish').click()
        result = recognition.value
        assert result.ok and result.request.headers.get('content-language') == 'en'
        draft = page.locator('#spoken-draft')
        expect(draft).to_be_visible(timeout=90000)
        print(teacher, 'heard', repr(draft.input_value()), flush=True)
        expect(page.locator('#spoken-match')).to_contain_text('selects “'+preview+'”')
        expect(reply).to_have_text(before)
        expect(page.locator('#tutor-question')).to_have_value('')
        if region == 'us':
            draft.fill('It stays the same.')
            expect(page.locator('#spoken-match')).to_contain_text('selects “It stays the same”')
        confirmed = draft.input_value()
        page.locator('#spoken-use').click()
        expect(page.locator('#tutor-question')).to_have_value(confirmed)
        expect(reply).to_have_text(before)
        page.locator('#ask-tutor').press('Enter')
        expect(reply).to_contain_text(explanation)
        expect(reply).to_contain_text('New case' if region == 'england' else 'A new list is empty.')
        assert page.evaluate('studioReview.snapshot()') == schedule
        with page.expect_response(origin+'/api/speech/speak', timeout=90000) as speech:
            page.locator('#hear-tutor').press('Enter')
        audio = speech.value
        payload = audio.request.post_data_json
        assert payload['teacher'] == teacher and payload['locale'] == locale
        assert audio.ok and len(audio.body()) > 1000 and audio.body()[:4] == b'RIFF'
        assert explanation in payload['text']
        expect(page.locator('#tutor-speech-status')).to_have_text('Finished reading.', timeout=90000)
        assert not tutor_calls and not errors, (tutor_calls, errors)
        print(teacher, locale, 'checked draft, separate Ask and complete local playback', flush=True)
        browser.close()
