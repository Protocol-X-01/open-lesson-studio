"""Test a spoken misconception and typed follow-up with every classroom teacher."""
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
phrase = 'Twelve cubic inches because I counted the cubes.'
voices = ['Maya', 'Daniel', 'Anika', 'Robin', 'Samira', 'Rafael', 'Alex', 'Elena']


def run(pw, directory, voice):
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
    page.click('a[href="#school-courses"]:not([data-stage])', timeout=4000)
    page.select_option('#course-path','us')
    page.select_option('#course-stage',label='Grade 5')
    page.select_option('#course-subject','Mathematics')
    page.click('#course-steps button:nth-child(2)')
    page.click('#course-discuss')
    prompt = page.inner_text('#tutor-answer')
    page.click('[data-speak-answer=tutor]',timeout=5000)
    page.click('#mic-start')
    page.wait_for_selector('#mic-finish')
    page.wait_for_timeout((duration - 2.5) * 1000)
    page.click('#mic-finish')
    page.wait_for_selector('#spoken-use',timeout=90000)
    transcript = page.input_value('#spoken-draft')
    recognised = page.evaluate("""text => {
        const lesson = studioLibrary.currentCourse().lessons[1];
        return studioWrittenReply(lesson,text,'auto') === 'Try again. '+lesson.coach.retry['12 cubic inches'];
    }""", transcript)
    if not recognised:
        page.fill('#spoken-draft', phrase)
    assert not questions and not page.input_value('#tutor-question')
    page.click('#spoken-use')
    assert page.input_value('#tutor-question') == (transcript if recognised else phrase)
    assert not questions and page.inner_text('#tutor-answer') == prompt
    page.press('#ask-tutor','Enter')
    page.wait_for_function("document.querySelector('#tutor-answer').textContent.includes('Twelve cubes fill the bottom layer')",timeout=5000)
    page.fill('#tutor-question','Why doesn’t that work?')
    page.press('#ask-tutor','Enter')
    page.wait_for_function("""document.querySelector('#tutor-answer').textContent ===
        studioLibrary.currentCourse().lessons[1].coach.rethink['12 cubic inches']""",timeout=5000)
    assert len(questions) <= 1 and all(q['teacher']==voice for q in questions), questions
    assert not errors, errors
    print(json.dumps(dict(voice=voice,transcript=transcript,edited=not recognised,
                          confirmed=True,second_clue=True)),flush=True)
    browser.close()


with sync_playwright() as pw, tempfile.TemporaryDirectory() as directory:
    for voice in voices:
        run(pw,directory,voice)
