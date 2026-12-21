"""Check paired primary courses from an offline classroom."""

import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess

from playwright.sync_api import expect, sync_playwright


root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
parser.add_argument('--primary-data',action='store_true',help='Check the primary time, picture and bar graphs')
args = parser.parse_args()
courses = json.loads((root/'courses'/('primary-data.json' if args.primary_data else 'primary-ecosystems.json')).read_text())

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--mute-audio'])
    for course in courses:
        page = browser.new_page(viewport={'width':320,'height':720},offline=True,reduced_motion='reduce')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.on('request',lambda request: errors.append(request.url) if request.url.startswith(('http:','https:')) else None)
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
        page.select_option('#course-subject',course['subject'])
        page.select_option('#course-picker',course['id'])
        expect(page.locator('#course-title')).to_have_text(course['title'])
        choices = page.locator('#teacher-decisions')
        board = page.locator('#tutor-answer')

        def choose(label):
            choices.get_by_role('button',name=label,exact=True).press('Enter')

        def ask(value):
            page.locator('#tutor-question').fill(value)
            page.locator('#ask-tutor').press('Enter')

        def heard(key):
            page.wait_for_function('suffix => played.some(src => src.endsWith(suffix))',arg=key+'.mp3')

        for index,lesson in enumerate(course['lessons']):
            page.locator('#course-steps button').nth(index).press('Enter')
            figure = lesson['figure']
            expect(page.locator('#course-figure')).to_contain_text(figure['caption'])
            expect(page.locator('#course-figure').get_by_role('rowheader')).to_have_count(len(figure['rows']))
            model = page.locator('#course-figure')
            if figure.get('connected'):
                model.get_by_role('button',name='Plot the readings').press('Enter')
                expect(model.get_by_role('img',name=re.compile('Time graph'))).to_be_visible()
                line = model.locator('polyline.time-graph-line')
                assert len(line.get_attribute('points').split()) == len(figure['rows'])
                time, value = figure['rows'][1]
                model.get_by_role('button',name=re.compile(rf'^Trace \({time}, {value}\)')).press('Enter')
                expect(model.locator('.figure-reading')).to_contain_text(f'{time} (Time (min))')
            if figure['kind'] == 'pictogram':
                symbols = model.locator('.picture-graph-row')
                assert [row.count('■') for row in symbols.all_text_contents()] == [
                    value//figure['scale'] for _,value in figure['rows']]
            if figure['kind'] == 'bars':
                expect(model.locator('.chart-ticks span')).to_have_text([
                    str(tick) for tick in range(0,figure['maximum']+1,figure['scale'])])
                assert [float(width.removesuffix('%')) for width in model.locator('.scaled-bar').evaluate_all(
                    "bars => bars.map(bar => bar.style.getPropertyValue('--chart-length'))")] == [
                        100*value/figure['maximum'] for _,value in figure['rows']]
            recording = f"c__{course['id']}__{index}"
            listen = page.locator('[data-read-lesson=course]')
            listen.press('Enter')
            heard(recording)
            listen.press('Enter')
            working = page.locator('#course-response')
            working.fill('I am checking one link.')
            page.locator('#course-discuss').press('Enter')
            coach = lesson['coach']
            ask('Is it '+coach['answer']+'?')
            expect(board).to_contain_text('Share one choice')
            expect(board).not_to_contain_text(coach['reason'])
            page.locator('#stage-close').press('Enter')
            page.locator('#course-discuss').press('Enter')
            choose(coach['figureStep']['label'])
            expect(board).to_have_text(coach['figureStep']['prompt'])
            expect(page.locator('#teacher-figure').get_by_role('rowheader')).to_have_count(len(figure['rows']))
            choose(coach['figureStep']['answer'])
            expect(board).to_have_text(coach['figureStep']['reason'])
            choose('New problem')
            expect(board).to_have_text(coach['transfer'])
            for retry in coach['transferRetry']:
                ask(retry['values'][0])
                expect(board).to_have_text(retry['feedback'])
                ask(retry['values'][0])
                expect(board).to_have_text(retry['rethink'])
            ask(coach['transferAnswers'][0])
            expect(board).to_contain_text(coach['transferMethod']['prompt'])
            expect(board).not_to_contain_text(coach['worked'])
            choose(coach['transferMethod']['answer'])
            choose('Compare my working')
            expect(board).to_have_text(coach['worked'])
            page.locator('#stage-close').press('Enter')
            expect(working).to_have_value('I am checking one link.')
            assert page.evaluate('studioReview.snapshot()') is None

        for index,lesson in enumerate(course['lessons']):
            page.locator('#course-steps button').nth(index).press('Enter')
            inquiry, = lesson['inquiries']
            for teacher,prompt in inquiry['approaches'].items():
                page.locator('#course-discuss').press('Enter')
                page.locator('#stage-choose-teacher').press('Enter')
                page.get_by_role('button',name='Meet and hear '+teacher,exact=True).press('Enter')
                ask(inquiry['questions'][0])
                expect(board).to_have_text(inquiry['first'])
                choose('Show me another way')
                expect(board).to_have_text(prompt)
                page.locator('#hear-tutor').press('Enter')
                heard(f"c__{course['id']}__{index}__approach_0_{teacher.lower()}")
                choose('Show me another way')
                expect(board).to_have_text(inquiry['again'])
                choose('Back to my question')
                expect(board).to_have_text(lesson['try'])
                page.locator('#stage-close').press('Enter')
                expect(page.locator('#course-response')).to_have_value('I am checking one link.')
                assert page.evaluate('studioReview.snapshot()') is None
        assert page.evaluate('document.documentElement.scrollWidth') == 320
        page.locator('#print-course').press('Enter')
        pdf = page.pdf(format='A4' if course['path'] == 'england' else 'Letter')
        text = subprocess.check_output(['pdftotext','-layout','-','-'],input=pdf).decode()
        questions,answers = re.sub(r'\s+',' ',text).split('Checks and feedback',1)
        for lesson in course['lessons']:
            assert lesson['figure']['caption'] in questions
            assert lesson['coach']['worked'] not in questions and lesson['coach']['worked'] in answers
            if 'practical' in lesson:
                assert lesson['practical']['title'] in questions
        assert not errors,errors
        print(f"{course['title']}: three lessons and eight recorded approaches per lesson, plus workbook.",flush=True)
        page.close()
    browser.close()
