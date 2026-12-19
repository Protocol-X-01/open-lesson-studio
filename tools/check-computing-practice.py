"""Measure second-miss leaks, smaller examples and returns to the original question."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--measure',action='store_true')
args = parser.parse_args()
courses = [c for c in json.loads((root/'courses/pathways.json').read_text())
           if c['stage']=='ks3' and c['subject']=='Computing']
assert {c['id'] for c in courses} == {'england-ks3-computing','us-ks3-computing'}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':360,'height':740}, reduced_motion='reduce',offline=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(args.page.resolve().as_uri() + '#meet-teachers')
    page.click('#welcome-skip')
    records = []
    for teacher in ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']:
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        records.extend(page.evaluate("""async ({courses,teacher}) => {
          const get = id => document.getElementById(id);
          const board = () => get('tutor-answer').textContent;
          const labels = () => [...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent);
          const snapshot = () => JSON.stringify(window.studioReview.snapshot());
          const ask = async text => {
            get('tutor-question').value = text;
            get('tutor-form').requestSubmit();
            await Promise.resolve();
          };
          const rows = [];
          const random = Math.random;
          try {
            for (const course of courses) for (const [i,lesson] of course.lessons.entries()) {
              const {test,prediction:p} = lesson.coach.discussion;
              for (const evidence of [false,true]) for (const flip of [false,true]) {
                Math.random = () => flip ? .1 : .9;
                const step = evidence ? p.evidence : p, mini = p.practice;
                const check = (pass,msg) => {
                  if (!pass) throw Error(teacher+' '+lesson.title+' '+msg+' / '+board());
                };
                window.studioReview.restore({version:1,records:{}});
                window.studioLibrary.openCourse(course,i);
                get('course-claim').click();
                await ask(test.answer);
                if (evidence) await ask(p.answer);
                const before = snapshot(), order = labels().join();
                check(get('teacher-name').textContent.trim()===teacher,'teacher');
                await ask(step.alternative);
                check(board().includes(step.clue) && !board().includes(step.reason),'first retry');
                await ask(step.alternative);
                const row = {teacher,lesson:lesson.title,evidence,flip,leak:board().includes(step.reason),
                             guided:board().includes(mini.prompt),resumed:false,countercheck:false,repeated:false};
                if (row.guided) {
                  const options = labels().join();
                  check(labels()[flip?1:0]===mini.answer,'choice order');
                  await ask('not '+mini.answer);
                  check(labels().join()===options && !board().includes(mini.reason),'negation');
                  await ask(mini.aliases.alternative[0]);
                  check(board().includes(mini.clue) && !board().includes(mini.reason),'practice clue');
                  await ask('hint');
                  check(board().includes(mini.clue) && labels().join()===options,'hint');
                  await ask(mini.alternative);
                  check(board().includes(mini.rethink) && !board().includes(mini.reason),'second practice clue');
                  if (flip) {
                    await ask('why');
                    check(board()===mini.reason,'small explanation');
                    get('teacher-decisions').firstElementChild.click();
                    check(board().includes(mini.prompt),'restart practice');
                    await ask('second');
                  } else await ask(mini.aliases.answer[0]);
                  check(board().includes(p.prompt) && board().includes(step.prompt) && board().includes(mini.reason) &&
                        !board().includes(step.reason) && labels().join()===order,'return');
                  check(document.body.scrollWidth<=innerWidth,'overflow');
                  await ask(step.alternative);
                  row.countercheck = Boolean(step.countercheck && board().includes(step.countercheck));
                  check(!board().includes(step.reason) && labels().join()===order,'countercheck');
                  await ask(step.alternative);
                  row.repeated = board().includes(mini.prompt);
                  if (row.repeated) await ask(mini.answer);
                  else {
                    check(labels().join()===order && !board().includes(step.reason),'second retry');
                    check(!board().includes('undefined') && document.body.scrollWidth<=innerWidth,'comparison');
                    await ask('revisit the smaller example');
                    check(board().includes(mini.prompt) && !board().includes(mini.reason),'optional example');
                    await ask('return to my question');
                    check(labels().join()===order && board().includes(step.prompt),'optional return');
                  }
                  await ask(step.answer);
                  if (!evidence) await ask(p.evidence.answer);
                  row.resumed = board().endsWith(p.reason);
                }
                check(before===snapshot(),'review changed');
                rows.push(row);
                get('stage-close').click();
              }
            }
          } finally {Math.random=random;}
          return rows;
        }""",dict(courses=courses,teacher=teacher)))
    summary = dict(rounds=len(records), **{key:sum(r[key] for r in records) for key in ['leak','guided','resumed','countercheck','repeated']})
    print(json.dumps(dict(summary=summary,records=records),indent=2))
    assert not errors, errors
    if not args.measure:
        assert summary == dict(rounds=192,leak=0,guided=192,resumed=192,countercheck=192,repeated=0), summary
        # Use real keyboard events to leave an unfinished exercise at each stage.
        page.set_viewport_size({'width':320,'height':640})
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.set_default_timeout(4000)
        for course in courses:
            for i,lesson in enumerate(course['lessons']):
                discussion = lesson['coach']['discussion']
                prediction = discussion['prediction']
                page.evaluate('([course,i])=>window.studioLibrary.openCourse(course,i)',[course,i])
                page.click('#course-claim')
                def enter(value):
                    page.locator('#tutor-question').fill(value)
                    page.locator('#ask-tutor').press('Enter')
                enter(discussion['test']['answer'])
                for step in [prediction,prediction['evidence']]:
                    buttons = page.locator('#teacher-decisions [data-spoken-choice]')
                    order = buttons.all_text_contents()
                    enter(step['alternative'])
                    enter(step['alternative'])
                    assert page.locator('#teacher-reply:focus').count()
                    for _ in range(10):
                        page.keyboard.press('Tab')
                        if page.locator(':focus').text_content() == 'Return to my question':
                            break
                    else:
                        raise AssertionError('Return control unreachable')
                    page.keyboard.press('Enter')
                    assert page.locator('#teacher-reply:focus').count()
                    assert buttons.all_text_contents() == order
                    text = page.locator('#tutor-answer').text_content()
                    assert step['prompt'] in text and prediction['practice']['reason'] not in text
                    enter(step['answer'])
                page.click('#stage-close')
        assert not errors, errors
    browser.close()
