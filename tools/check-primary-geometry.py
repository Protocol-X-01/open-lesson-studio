"""Check both geometry courses through the offline classroom and workbook."""

import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess

from playwright.sync_api import expect, sync_playwright


root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--screens', type=Path)
args = parser.parse_args()
courses = json.loads((root/'courses/primary-geometry.json').read_text())

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--mute-audio'])
    for course in courses:
        page = browser.new_page(viewport={'width':320,'height':720},offline=True,reduced_motion='reduce')
        failures = []
        page.on('pageerror',lambda error: failures.append(str(error)))
        page.on('request',lambda request: failures.append(request.url) if request.url.startswith(('https:','http:')) else None)
        page.add_init_script("""
          window.print = () => {};
          window.played = [];
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function (...args) {
            return play.apply(this,args).then(() => played.push(this.currentSrc || this.src));
          };
        """)
        page.goto(args.page.resolve().as_uri())
        page.locator('#welcome-skip').press('Enter')
        page.locator('#school-courses > summary').press('Enter')
        page.select_option('#course-path',course['path'])
        page.select_option('#course-stage',label=course['year'])
        page.select_option('#course-subject','Mathematics')
        picker = page.locator('#course-picker')
        if picker.is_visible():
            picker.select_option(course['id'])
        expect(picker).to_have_value(course['id'])
        expect(page.locator('#course-title')).to_have_text(course['title'])
        choices = page.locator('#teacher-decisions')
        board = page.locator('#tutor-answer')

        def choose(label):
            choices.get_by_role('button',name=label,exact=True).press('Enter')

        def ask(text):
            page.locator('#tutor-question').fill(text)
            page.locator('#ask-tutor').press('Enter')

        for index, lesson in enumerate(course['lessons']):
            page.locator('#course-steps button').nth(index).press('Enter')
            expect(page.locator('#course-lesson-title')).to_have_text(lesson['title'])
            figure = page.locator('#course-figure')
            diagram = figure.get_by_role('img',name=lesson['figure']['diagram']['description'])
            expect(diagram).to_be_visible()
            expect(figure.get_by_role('rowheader')).to_have_count(len(lesson['figure']['rows']))
            assert diagram.evaluate("""canvas => {
              const bytes = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
              return bytes.some((channel,i) => i % 4 === 0 && channel < 100);
            }"""), lesson['title']
            if args.screens:
                diagram.screenshot(path=args.screens/f"{course['id']}-{index}.png")
            if 'protractorPractice' in lesson:
                practice = page.locator('#course-protractor')
                practice.locator('summary').press('Enter')
                tool = practice.locator('#protractor-position')
                feedback = practice.locator('#protractor-feedback')
                check = practice.get_by_role('button',name='Check my measurement')
                center = practice.get_by_role('combobox',name='Center mark')
                rotation = practice.get_by_role('combobox',name='Turn the protractor')
                scale = practice.get_by_role('combobox',name='Scale to read')
                measure = practice.get_by_role('spinbutton',name='Reading in degrees')
                task = practice.get_by_role('combobox',name='Choose an angle')
                expect(tool).to_contain_text('center is on A')
                expect(tool).not_to_contain_text('one-degree ticks')
                check.press('Enter')
                expect(feedback).to_contain_text('Move the center mark')
                center.press('ArrowDown')
                expect(center).to_have_value('0')
                check.press('Enter')
                expect(feedback).to_contain_text('Turn the straight edge')
                rotation.press('ArrowDown')
                expect(rotation).to_have_value('0')
                expect(tool).to_contain_text('10 one-degree ticks past the printed 60 mark')
                scale.select_option('left')
                measure.fill('110')
                check.press('Enter')
                expect(feedback).to_contain_text('Choose the scale that begins with zero on the starting ray')
                scale.select_option('right')
                check.press('Enter')
                expect(feedback).to_contain_text('Count the ticks to the other ray.')
                expect(feedback).not_to_contain_text('70 degrees')
                measure.fill('70')
                check.press('Enter')
                expect(feedback).to_contain_text('70 degrees. The center and zero line are lined up.')
                reason = practice.get_by_role('group',name='Why do the two scales give different readings?')
                reason.get_by_role('button',name='One scale uses smaller degrees.').press('Enter')
                expect(reason.get_by_role('status')).to_contain_text('Each small tick is one degree')
                reason.get_by_role('button',name='They start at opposite ends of the line.').press('Enter')
                expect(reason.get_by_role('status')).to_contain_text('add to 180 degrees')
                task.press('End')
                expect(task).to_have_value('1')
                expect(tool).to_contain_text('center is on C')
                expect(measure).to_have_value('')
                expect(reason).to_be_hidden()
                center.select_option('0')
                rotation.select_option('15')
                scale.select_option('left')
                expect(tool).to_contain_text('5 one-degree ticks past the printed 120 mark')
                if args.screens:
                    practice.get_by_role('img').screenshot(path=args.screens/'aligned-practice.png')
                measure.fill('125')
                check.press('Enter')
                expect(feedback).to_contain_text('125 degrees.')
                task.press('Home')
                expect(measure).to_have_value('70')
                expect(feedback).to_contain_text('70 degrees.')
                expect(reason.get_by_role('status')).to_contain_text('add to 180 degrees')
                page.locator('#course-steps button').nth(0).press('Enter')
                expect(practice).to_be_hidden()
                page.locator('#course-steps button').nth(index).press('Enter')
                practice.locator('summary').press('Enter')
                expect(measure).to_have_value('70')
                assert page.evaluate('studioReview.snapshot()') is None
                assert page.evaluate('document.documentElement.scrollWidth') == 320
            listen = page.locator('[data-read-lesson=course]')
            listen.press('Enter')
            page.wait_for_function("suffix => played.some(url => url.endsWith(suffix))",
                arg=f"c__{course['id']}__{index}.mp3")
            listen.press('Enter')
            expect(listen).to_have_attribute('aria-pressed','false')
            page.locator('#course-discuss').press('Enter')
            coach = lesson['coach']

            choose('Read the drawing')
            figure_step = coach['figureStep']
            expect(board).to_have_text(figure_step['prompt'])
            teacher_figure = page.locator('.stage-board #teacher-figure')
            expect(teacher_figure.get_by_role('img',name=lesson['figure']['diagram']['description'])).to_be_visible()
            choose(figure_step['answer'])
            expect(board).to_have_text(figure_step['reason'])
            choose('New problem')
            expect(board).to_have_text(coach['transfer'])
            for retry in coach['transferRetry']:
                ask(retry['values'][0])
                expect(board).to_have_text(retry['feedback'])
                ask(retry['values'][0])
                expect(board).to_have_text(retry['rethink'])
            transfer_value = coach['transferAnswers'][0]
            ask(transfer_value.replace(' degrees','°'))
            expect(board).to_contain_text(coach['transferMethod']['prompt'])
            expect(board).not_to_contain_text(coach['worked'])
            choose(coach['transferMethod']['answer'])
            choose('Compare my working')
            expect(board).to_have_text(coach['worked'])
            assert page.evaluate('studioReview.snapshot()') is None
            assert page.evaluate('document.documentElement.scrollWidth') == 320
            page.locator('#stage-close').press('Enter')

        index = 1
        lesson = course['lessons'][index]
        inquiry, = lesson['inquiries']
        spoken = set()
        for teacher, hint in inquiry['approaches'].items():
            page.locator('#course-steps button').nth(index).press('Enter')
            page.locator('#course-discuss').press('Enter')
            page.locator('#stage-choose-teacher').press('Enter')
            page.get_by_role('button',name='Meet and hear '+teacher,exact=True).press('Enter')
            choose('Check my method')
            ask(inquiry['questions'][0])
            expect(board).to_have_text(inquiry['first'])
            choose('Show me another way')
            expect(board).to_have_text(hint)
            page.locator('#hear-tutor').press('Enter')
            page.wait_for_function("suffix => played.some(url => url.endsWith(suffix))",
                arg=f"c__{course['id']}__{index}__approach_0_{teacher.lower()}.mp3")
            spoken.add(teacher)
            choose('Back to my question')
            expect(board).to_have_text(lesson['coach']['method']['prompt'])
            page.locator('#stage-close').press('Enter')
        assert len(spoken) == 8
        page.locator('#print-course').press('Enter')
        pdf = page.pdf(format='A4' if course['path'] == 'england' else 'Letter')
        text = subprocess.check_output(['pdftotext','-layout','-','-'],input=pdf).decode()
        questions, answers = re.sub(r'\s+',' ',text).split('Checks and feedback',1)
        for lesson in course['lessons']:
            assert lesson['figure']['caption'] in questions
            assert lesson['coach']['worked'] in answers
            assert lesson['coach']['worked'] not in questions
        assert not failures, failures
        print(f"{course['title']}: diagrams, narration, three transfers, eight teacher recordings and workbook passed.",flush=True)
        page.close()
    browser.close()
