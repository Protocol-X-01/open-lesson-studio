"""Exercise hesitant transfer answers with the local speech pack and a synthetic microphone."""
import argparse
import json
import shutil
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from synthetic_voice import synthetic


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--measure',action='store_true',help='Record whether the baseline offers a preview')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
cases = [
    ('Change from a pound','Robin','I think it is thirty-three pence.'),
    ('Same path, different numbers','Maya','I got twelve inches. Is that right?'),
]

with sync_playwright() as pw:
    for title,teacher,words in cases:
        with TemporaryDirectory() as folder:
            recording = synthetic(origin,folder,words,teacher)
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
                '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                '--use-file-for-fake-audio-capture='+recording])
            page = browser.new_page(viewport={'width':320,'height':720},reduced_motion='reduce')
            page.set_default_timeout(12000)
            errors,posts = [],[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.on('request',lambda request:posts.append(request.url) if request.method=='POST' else None)
            page.goto(origin)
            page.locator('#welcome-skip').press('Enter')
            page.locator('a[href="#school-courses"]:not([data-stage])').click()
            page.locator('#choose-teacher').press('Enter')
            page.locator(f'#teachers [data-teacher={teacher}]').press('Enter')
            course = page.evaluate('''title=>{
              const course=schoolLibrary.courses.find(course=>course.lessons.some(lesson=>lesson.title===title));
              const i=course.lessons.findIndex(lesson=>lesson.title===title);
              studioLibrary.openCourse(course,i);
              studioReview.restore({version:1,records:{}});
              return {key:course.id+'/'+i,coach:course.lessons[i].coach};
            }''',title)
            coach = course['coach']
            page.locator('#course-discuss').press('Enter')
            buttons = page.locator('#teacher-decisions')
            for label in ('Check my method',coach['method']['answer'],'New problem'):
                buttons.get_by_role('button',name=label,exact=True).press('Enter')
            choices = buttons.locator('button').all_text_contents()
            saved = page.evaluate('studioReview.snapshot()')
            reply = page.locator('#tutor-answer')
            writing = page.locator('#tutor-question')
            draft = page.locator('#spoken-draft')
            preview = page.locator('#spoken-match')
            use = page.locator('#spoken-use')
            speak = page.locator('[data-speak-answer=tutor]')
            expect(speak).to_be_visible(timeout=20000)
            speak.press('Enter')
            page.locator('#mic-start').click()
            page.wait_for_timeout(5200)
            page.locator('#mic-finish').click()
            expect(use).to_be_visible(timeout=60000)
            raw = draft.input_value()
            assert raw, title
            raw_preview = preview.is_visible()
            if not args.measure:
                expect(preview).to_be_visible()
                expect(preview).to_contain_text('Your draft sounds tentative')
                expect(use).to_have_attribute('aria-describedby','spoken-match')
            expect(writing).to_have_value('')
            assert page.evaluate('studioReview.snapshot()')==saved
            draft.fill(words)
            use.press('Enter')
            expect(writing).to_have_value(words)
            expect(reply).to_have_text(coach['transfer'])
            assert page.evaluate('studioReview.snapshot()')==saved
            page.locator('#ask-tutor').press('Enter')
            expect(page.locator('#tutor-status')).to_contain_text('Your draft sounds tentative')
            expect(writing).to_have_value(words)
            expect(reply).to_have_text(coach['transfer'])
            assert buttons.locator('button').all_text_contents()==choices
            assert page.evaluate('studioReview.snapshot()')==saved
            writing.fill(coach['transferAnswers'][0])
            page.locator('#ask-tutor').press('Enter')
            expect(reply).to_have_text('That result matches. '+coach['transferMethod']['prompt'])
            buttons.get_by_role('button',name=coach['transferMethod']['answer'],exact=True).press('Enter')
            assert page.evaluate('studioReview.snapshot()')['records'][course['key']]['gap']==3
            assert posts==[origin+'/api/speech/transcribe'] and not errors,(posts,errors)
            print(json.dumps(dict(course=course['key'],teacher=teacher,transcript=raw,
                                  preview=raw_preview,independent_gap=3)),flush=True)
            browser.close()
