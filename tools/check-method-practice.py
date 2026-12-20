"""Measure automatic explanations and recovery after repeated method mistakes."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument("--measure",action="store_true")
args = parser.parse_args()
courses = json.loads((root/'courses/pathways.json').read_text())
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':720},offline=True,reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    result = page.evaluate("""async ([courses,measure]) => {
      const get = id => document.getElementById(id);
      const board = () => get('tutor-answer').textContent;
      const buttons = () => [...get('teacher-decisions').children];
      const labels = () => buttons().slice(0,2).map(b=>b.textContent).join('|');
      const pick = label => {
        const button = buttons().find(b=>b.textContent===label);
        if (!button) throw Error('Missing '+label+' after '+board());
        button.click();
      };
      const enter = async value => {
        get('tutor-question').value = value;
        get('tutor-form').requestSubmit();
        await Promise.resolve();
      };
      const rows = {};
      const random = Math.random;
      try {
        for (const course of courses) for (const [i,l] of course.lessons.entries()) {
          const c = l.coach;
          for (const [key,step] of Object.entries({method:c.method, original:c.method,
            transfer:c.transferMethod, reasoning:c.reasoningStep, claim:c.discussion?.test, figure:c.figureStep})) {
            if (!step) continue;
            const row = rows[key] ||= {attempts:0,leaks:0,returns:0,repeated:0,counterchecks:0};
            for (const flip of [true,false]) {
              Math.random = () => flip ? .1 : .9;
              const check = (ok,msg) => {if (!ok) throw Error(l.title+' '+key+' '+msg+' / '+board())};
              const snapshot = () => JSON.stringify(window.studioReview.snapshot());
              window.studioReview.restore({version:1,records:{}});
              window.studioLibrary.openCourse(course,i);
              get(key==='claim'?'course-claim':'course-discuss').click();
              if (key==='original') await enter(c.answer);
              else if (key==='figure') pick(step.label);
              else if (key!=='claim') {
                pick('Check my method');
                if (key!=='method') {
                  pick(c.method.answer);
                  pick('New problem');
                  await enter(c.transferAnswers[0]+(key==='reasoning'?' because I added everything':''));
                }
              }
              const order = labels();
              pick(step.alternative);
              check(board().includes(step.clue) && !board().includes(step.reason),'first clue');
              const before = snapshot();
              pick(step.alternative);
              row.attempts++;
              if (board().includes(step.reason)) row.leaks++;
              const mini = step.practice || c.method.practice;
              if (mini && board().includes(mini.prompt)) {
                check(document.activeElement===get('teacher-reply'),'focus');
                check(!board().includes(mini.reason),'mini solution');
                if (flip) {
                  pick('Return to my question');
                  pick(step.alternative);
                  check(board().includes(step.clue) && !board().includes(step.countercheck),'skip counted as solved');
                  pick(step.alternative);
                  check(board().includes(mini.prompt) && snapshot()===before,'skipped example not offered again');
                }
                if (!measure) {
                  const miniOrder = labels();
                  await enter('first?');
                  check(labels()===miniOrder && board().includes(mini.prompt) &&
                        !board().includes(mini.reason) && snapshot()===before,'tentative smaller example');
                }
                await enter('not '+mini.answer);
                check(!board().includes(mini.reason) && board().includes(mini.prompt),'negation');
                pick(mini.alternative);
                check(board().includes(mini.clue),'clue');
                pick(mini.alternative);
                check(board().includes(mini.rethink),'different clue');
                if (flip) {
                  await enter('why');
                  check(board()===mini.reason,'mini explanation');
                  pick('Try the example again');
                  await enter('second');
                } else await enter(mini.aliases.answer[0]);
                check(board().includes(step.prompt || step.claim) && !board().includes(step.reason),'resume');
                check(order===labels() && snapshot()===before,'order or schedule');
                check(document.body.scrollWidth<=innerWidth,'overflow');
                pick(step.alternative);
                if (step.countercheck && board().includes(step.countercheck)) row.counterchecks++;
                check(!board().includes(step.reason) && order===labels(),'countercheck leaked or reordered');
                pick(step.alternative);
                if (board().includes(mini.prompt)) {
                  row.repeated++;
                  pick(mini.answer);
                } else {
                  check(buttons().some(b=>b.textContent==='Revisit the smaller example'),'no optional repeat');
                  check(order===labels() && !board().includes(step.reason),'second retry');
                  check(!board().includes('undefined') && document.body.scrollWidth<=innerWidth,'comparison');
                  if (flip) pick('Revisit the smaller example');
                  else await enter('revisit the smaller example');
                  check(board().includes(mini.prompt) && !board().includes(mini.reason),'optional example');
                  pick('Return to my question');
                  check(order===labels() && board().includes(step.prompt || step.claim),'optional return');
                }
                check(snapshot()===before,'review changed on retry');
                pick(step.answer);
                check(board().includes(step.reason),'worked reason');
                if (key==='reasoning') pick(c.transferMethod.answer);
                const record = window.studioReview.snapshot().records[course.id+'/'+i];
                if (!['method','figure'].includes(key)) check(record?.gap===1,'support lost');
                row.returns++;
              }
              get('stage-close').click();
            }
          }
        }
      } finally {Math.random=random;}
      return rows;
    }""",[courses,args.measure])
    print(json.dumps(result,indent=2))
    assert not errors, errors
    if not args.measure:
        coaches = [lesson['coach'] for course in courses for lesson in course['lessons']]
        expected = {
            'method': 2 * sum('method' in coach for coach in coaches),
            'original': 2 * sum('method' in coach for coach in coaches),
            'transfer': 2 * sum('transferMethod' in coach for coach in coaches),
            'reasoning': 2 * sum('reasoningStep' in coach for coach in coaches),
            'claim': 2 * sum('test' in coach.get('discussion', {}) for coach in coaches),
            'figure': 2 * sum('figureStep' in coach for coach in coaches),
        }
        assert {key: row['attempts'] for key, row in result.items()} == expected
        assert all(r['attempts']==r['returns']==r['counterchecks'] and not r['leaks'] and not r['repeated'] for r in result.values())
    browser.close()
