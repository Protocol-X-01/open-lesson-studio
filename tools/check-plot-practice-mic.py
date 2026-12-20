"""Submit a synthetic spoken coordinate pair after a reversed typed attempt."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
import wave

from playwright.sync_api import expect, sync_playwright

from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', required=True, type=int)
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
root = Path(__file__).resolve().parents[1]
courses = {course['id']:course for course in json.loads((root/'courses/pathways.json').read_text())}

with sync_playwright() as pw, tempfile.TemporaryDirectory() as directory:
    for course_id,teacher,reversed_pair,spoken in [
        ('england-ks4-quadratics','Anika','8 and 4','Four and eight.'),
        ('us-algebra1-growth','Maya','80 and 1','One and eighty.'),
    ]:
        audio = synthetic(origin,directory,spoken,teacher)
        with wave.open(audio) as recording:
            seconds = recording.getnframes()/recording.getframerate()
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+audio])
        page = browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
        ai_requests = []
        page.on('request',lambda request: ai_requests.append(request.url) if request.url.endswith('/api/tutor') else None)
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('id=>studioLibrary.openCourse(schoolLibrary.courses.find(course=>course.id===id),0)',course_id)
        page.click('#course-discuss')
        page.click('#choose-teacher')
        page.locator(f'#teachers [data-teacher="{teacher}"]').click()
        page.click('#course-discuss')

        lesson = courses[course_id]['lessons'][0]
        method = lesson['coach']['figureStep']
        decisions = page.locator('#teacher-decisions')
        answer = page.locator('#tutor-answer')
        field = page.locator('#tutor-question')
        choices = decisions.locator('[data-spoken-choice]')
        figure = page.locator('#teacher-figure')

        def choose(label):
            decisions.get_by_role('button',name=label,exact=True).click()

        def ask(text):
            field.fill(text)
            page.click('#ask-tutor')

        choose(method['label'])
        order = choices.all_text_contents()
        page.evaluate("key => studioReview.restore({version:1,records:{[key]:{gap:7,due:1,variant:2}}})",f'{course_id}/0')
        schedule = page.evaluate('studioReview.snapshot()')
        assert schedule['records'][f'{course_id}/0']['gap'] == 7
        figure.get_by_role('button',name='Plot the readings').click()
        trace = figure.locator('.figure-plot-controls button').last
        trace.click()
        ask('What does each point represent?')
        choose('Show me another way')
        ask(reversed_pair)
        expect(answer).to_contain_text('Swap their order')
        before = answer.inner_text()

        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_timeout(int((seconds-2)*1000))
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=90000)
        transcript = page.input_value('#spoken-draft')
        expect(answer).to_have_text(before)
        expect(field).to_have_value('')
        fits = page.evaluate('([lesson,text,last])=>studioWrittenReply.tableReading(lesson,text,last)?.text.startsWith("That matches data row")',
                             [lesson,transcript,before])
        if not fits:
            page.fill('#spoken-draft',spoken)
        confirmed = page.input_value('#spoken-draft')
        page.click('#spoken-use')
        expect(answer).to_have_text(before)
        expect(field).to_have_value(confirmed)
        page.click('#ask-tutor')
        expect(answer).to_contain_text('That matches data row')
        expect(answer).not_to_contain_text(lesson['coach']['reason'])
        expect(trace).to_have_attribute('aria-pressed','true')
        result = answer.inner_text()
        with page.expect_response(lambda response: response.url.endswith('/api/speech/speak')) as playback:
            page.click('#hear-tutor')
        assert playback.value.ok
        assert result in playback.value.request.post_data_json['text']
        page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
        choose('Back to my question')
        expect(answer).to_have_text(method['prompt'])
        assert choices.all_text_contents() == order
        assert page.evaluate('studioReview.snapshot()') == schedule and not ai_requests
        print(json.dumps(dict(course=course_id,teacher=teacher,synthetic=spoken,transcript=transcript,
                              confirmed=confirmed,edited=not fits,feedback=result)),flush=True)
        browser.close()
