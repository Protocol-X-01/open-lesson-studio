"""Exercise regional vocabulary and practice with an enlarged root font offline."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
args = parser.parse_args()
courses = json.loads((root/'courses/pathways.json').read_text())

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width, height in [(320,740), (412,840), (640,360)]:
        page = browser.new_page(viewport={'width':width,'height':height},offline=True,reduced_motion='reduce')
        page.goto(args.page.resolve().as_uri())
        def check_dialog(selector):
            dialog = page.locator(selector)
            assert dialog.is_visible()
            for size in (16,24,32):
                page.evaluate("size => document.documentElement.style.fontSize=size+'px'",size)
                clipped = dialog.evaluate("""dialog => [dialog,...dialog.querySelectorAll('h2,button,button span')]
                  .filter(item => item.clientWidth && item.scrollWidth > item.clientWidth+1)
                  .map(item => item.id || item.textContent)""")
                assert not clipped, (width,size,selector,clipped)

        check_dialog('#welcome-dialog')
        page.click('#welcome-skip')
        page.click('#choose-teacher')
        check_dialog('#teacher-dialog')
        assert page.locator('#teachers button').count() == 8
        for teacher in page.locator('#teachers button').all():
            teacher.focus()
            assert teacher.evaluate('e => {const r=e.getBoundingClientRect();return r.top<innerHeight && r.bottom>0}')
        page.keyboard.press('Escape')
        page.evaluate("document.documentElement.style.fontSize=''")
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.select_option('#course-path','england')
        page.select_option('#course-stage','ks1')
        page.click('#course-steps button:nth-child(2)')
        for size in (16,24,32):
            page.evaluate("size => document.documentElement.style.fontSize=size+'px'",size)
            page.click('#course-discuss')
            decisions = page.locator('#teacher-decisions')
            for label in ['Check my method','The amount you handed over','New problem','Explain “change”']:
                decisions.get_by_text(label,exact=True).click()
            assert 'money you get back' in page.inner_text('#tutor-answer')
            assert page.locator('#teacher-reply:focus').count()
            metrics = page.evaluate("""() => {
              const board = document.querySelector('.stage-board');
              const rect = board.getBoundingClientRect();
              const reply = document.getElementById('teacher-reply');
              const clipped = [...document.querySelectorAll('#teacher-stage button, #teacher-reply, #tutor-answer, #coach-title, #coach-line')]
                .filter(e => e.clientWidth && (e.scrollWidth > e.clientWidth+1 || e.getBoundingClientRect().right > innerWidth+1))
                .map(e => e.id || e.textContent);
              return {width:document.documentElement.scrollWidth, clipped, top:rect.top,
                bottom:rect.bottom, height:rect.height, reply:reply.clientWidth};
            }""")
            assert metrics['width'] <= width and not metrics['clipped'], (width,size,metrics)
            assert metrics['reply'] >= min(8*size, width*.6), (width,size,metrics)
            assert metrics['top'] >= -1 and metrics['top'] < height, (width,size,metrics)
            assert metrics['height'] > height or metrics['bottom'] <= height+1, metrics
            page.fill('#tutor-question','33p')
            page.click('#ask-tutor')
            assert page.inner_text('#tutor-answer').startswith('That result matches.')
            page.keyboard.press('Escape')
            assert page.locator('#course-discuss:focus').count()
            print(width,height,size,'px root font · word help, reply and keyboard return passed')
        # Exercise every regional teacher card and its controls at double size.
        page.evaluate("""courses => {
          const get = id => document.getElementById(id);
          const pick = label => [...get('teacher-decisions').children].find(b => b.textContent === label).click();
          const verify = title => {
            const clipped = [...document.querySelectorAll('#teacher-stage button, #teacher-reply, #coach-choices button')]
              .find(e => e.clientWidth && (e.scrollWidth > e.clientWidth+1 || e.scrollHeight > e.clientHeight+1));
            if (clipped || document.documentElement.scrollWidth > innerWidth) {
              throw Error(title + ' overflow ' + (clipped?.textContent || document.documentElement.scrollWidth));
            }
          };
          for (const course of courses) {
            course.lessons.forEach(({title,coach},i) => {
              window.studioLibrary.openCourse(course,i);
              const choose = label => [...get('coach-choices').children].find(b=>b.textContent===label).click();
              choose(coach.answer);
              verify(title+' first method');
              choose(coach.method.alternative);
              verify(title+' first correction');
              choose(coach.method.answer);
              verify(title+' first explanation');
              get('course-discuss').click();
              pick('Check my method');
              verify(title);
              pick(coach.method.answer);
              verify(title);
              pick('New problem');
              pick('Explain “'+coach.concept.terms[0]+'”');
              verify(title);
              if (get('tutor-answer').textContent !== coach.concept.meaning) throw Error(title);
              if (coach.discussion) {
                pick('Read the problem again');
                pick('Check an AI claim');
                verify(title);
                pick(coach.discussion.test.alternative);
                verify(title);
                pick(coach.discussion.test.answer);
                verify(title);
                pick('Back to our discussion');
                verify(title);
              }
              if (coach.transferMethod) {
                const submit = text => {
                  get('tutor-question').value = text;
                  get('tutor-form').requestSubmit();
                };
                submit(coach.transferAnswers[0]);
                verify(title);
                pick(coach.transferMethod.alternative);
                verify(title);
                pick(coach.transferMethod.answer);
                verify(title);
                if (!get('tutor-answer').textContent.startsWith(coach.transferMethod.reason)) throw Error(title);
              }
              get('stage-close').click();
            });
          }
        }""",courses)
        print(width,'all regional word cards passed at 200%')
        page.close()
    browser.close()
