"""Exercise the same computing misconceptions with each offline teacher."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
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
    reflections = set()
    for teacher in ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']:
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        replies = page.evaluate("""async ({courses,teacher}) => {
          const get = id => document.getElementById(id);
          const board = () => get('tutor-answer').textContent;
          const pick = label => {
            const button = [...get('teacher-decisions').children].find(b => b.textContent===label);
            if (!button) throw Error('Missing '+label+' after '+board());
            button.click();
          };
          const ask = async text => {
            get('tutor-question').value = text;
            get('tutor-form').requestSubmit();
            await Promise.resolve();
          };
          const results = [];
          for (const course of courses) for (const [step,lesson] of course.lessons.entries()) {
            const c = lesson.coach, m = c.method, test = c.discussion.test;
            const key = course.id+'/'+step;
            const check = (pass,what) => {
              if (!pass) throw Error(teacher+' '+key+' '+what+' / '+board());
            };
            window.studioReview.restore({version:1,records:{}});
            window.studioLibrary.openCourse(course,step);
            get('course-discuss').click();
            check(get('teacher-name').textContent.trim()===teacher,'teacher changed');
            const inquiry = c.concept.inquiry;
            const beforeHelp = JSON.stringify(window.studioReview.snapshot());
            const choices = () => [...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent).join('|');
            if(c.concept.binaryPanel) {
              pick('Try my own lights');
              await ask('What if I add 0011 and 0001?');
              await ask('Will it overflow?');
              check(board().includes('fifth lamp?') && !board().includes('0100'),'early result');
              pick('Yes');
              check(board().startsWith('Check again.') && !board().includes('0100'),'carry clue');
              pick('No');
              check(board().includes('makes 0100') && board().includes('inside the board'),'internal carry');
              await ask('What if I change row A to 1111?');
              pick('Yes');
              check(board().includes('makes 10000') && board().includes('only 0000'),'overflow');
              pick('Back to my question');
              check(!get('binary-lab') && board()===lesson.try,'lost lesson');
              check(JSON.stringify(window.studioReview.snapshot())===beforeHelp,'lamp credit');
            }
            if(c.concept.bikeGate) {
              const [start,mistake,revision,reason] = [
                ['Test an arrival time','Yes','No','excluded end'],
                ['Build a gate log','four crossings','three crossings','3 crossings from 4 rows'],
                ['Try a chart key','14 blocks','three and a half blocks','Draw 3.5 blocks']
              ][step];
              pick(start);
              if (step===2) {
                const input = '3.5 blocks because I multiplied by two';
                check(window.studioReplyDraft(input).request==='Check the method for 3.5 blocks','method preview');
                await ask(input);
                check(board().includes('multiplication would count') && !board().includes('3.5'),'premature length');
                const order = choices();
                await ask('Multiply');
                check(board().startsWith('Try again.') && choices()===order,'operation retry');
                await ask('I would divide by the key');
                check(board().includes('Try the length now') && !board().includes('3.5'),'method return');
              }
              await ask(mistake);
              check(board().startsWith('Check again.') && !board().includes(reason),'gate clue');
              await ask(revision);
              check(board().includes(reason) && get('teacher-name').textContent.trim()===teacher,'gate revision');
              if (step===2) {
                await ask('What about four bikes per block?');
                check(board().includes('7 bikes') && board().includes('4 bikes per block'),'lost sample');
                await ask('3½ blocks');
                check(board().includes('fits the first key') && !board().includes('1.75'),'old key clue');
                await ask('1.75 blocks because I divided by four');
                check(board().includes('going backwards') && !board().includes('1.75'),'inverse check');
                pick('Multiply');
                check(board().includes('Multiply the bar length') && !board().includes('1.75'),'inverse rule');
                await ask('one and three quarters');
                check(board().includes('1.75 blocks'),'wrong scale');
              }
              pick('Back to my question');
              check(JSON.stringify(window.studioReview.snapshot())===beforeHelp,'gate credit');
              check(board()===lesson.try && !get('gate-lab'),'lost original problem');
            }
            pick(inquiry.questions[0]);
            check(board()===inquiry.first+' '+m.prompt,'missing explanation');
            const firstOrder = choices();
            const follow = 'What do you mean?';
            const preview = window.studioReplyDraft(follow);
            check(!preview.choice && preview.request==='Explain the idea','speech preview treated question as answer');
            await ask(follow);
            check(board()===inquiry.again+' '+m.prompt && choices()===firstOrder,'follow-up lost method');
            check(JSON.stringify(window.studioReview.snapshot())===beforeHelp,'question counted');
            pick('Back to the problem');
            await ask(inquiry.questions[1]);
            check(board()===inquiry.first+' '+m.prompt,'typed question');
            pick('Show me another way');
            check(board()===inquiry.again+' '+m.prompt,'button follow-up');
            await ask(m.alternative);
            const orderAfterMiss = choices();
            const afterMiss = JSON.stringify(window.studioReview.snapshot());
            await ask(inquiry.questions[2]);
            check(board()===inquiry.first+' '+m.prompt && choices()===orderAfterMiss,'interrupted retry');
            check(JSON.stringify(window.studioReview.snapshot())===afterMiss,'question changed retry plan');
            await ask(m.alternative);
            check(board().endsWith(m.practice.prompt),'lost first miss');
            await ask(inquiry.questions[3]);
            check(board()===inquiry.first+' '+m.practice.prompt,'lost smaller example');
            pick('Return to my question');
            pick('Back to the problem');
            const wrong = Object.keys(c.retry)[0];
            await ask(wrong);
            check(board().includes(c.retry[wrong]) && !board().includes(c.reason),'misconception');
            pick('Why doesn’t that work?');
            check(board()===c.rethink[wrong],'second clue');
            await ask(c.answer);
            check(board().includes(m.prompt) && !board().includes(c.reason),'premature solution');
            await ask(m.answer);
            check(board().includes(c.reason),'missing explanation');
            pick('New problem');
            pick('Check an AI claim');
            check(board().includes(test.claim) && !board().includes(test.reason),'claim');
            await ask(test.alternative);
            check(board().includes(test.clue) && !board().includes(test.reason),'claim retry');
            await ask(test.answer);
            check(board().startsWith(test.reason),'evidence missing');
            check(window.studioReview.snapshot().records[key]?.gap===1,'lost support');
            const p = c.discussion.prediction;
            check(board()===test.reason+' '+p.cues[teacher]+' '+p.prompt,'missing prediction');
            results.push(p.cues[teacher]);
            const before = JSON.stringify(window.studioReview.snapshot());
            const labels = () => [...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent);
            const order = labels();
            check(order.length===2 && order.includes(p.answer) && order.includes(p.alternative),'options');
            if (p.answer==='0001') {
              await ask('1');
              check(board().includes('couldn’t match') && board().includes(p.prompt),'lost leading zeros');
            }
            await ask(p.alternative);
            check(board().startsWith(p.clue) && !board().includes(p.reason),'first retry');
            check(order.join()===labels().join(),'swapped choices');
            await ask(p.answer==='0001' ? 'zero zero zero one' : order[0]===p.answer ? 'first' : 'second');
            check(board()===p.evidence.prompt,'missing evidence check');
            await ask('hint');
            check(board().startsWith(p.evidence.clue),'evidence hint');
            const reasons = p.evidence.aliases;
            const wording = labels();
            await ask('I think '+reasons.alternative[0]+'.');
            check(board().startsWith(p.evidence.clue) && !board().includes(p.reason),'misconception');
            await ask('Maybe both answers');
            check(board().includes('before you decide') && labels().join()===wording.join(),'tentative');
            await ask('The evidence is a green bicycle.');
            check(board().includes(p.evidence.rephrase) && labels().join()===wording.join(),'rephrase');
            await ask('Because '+reasons.answer[0]+'.');
            check(board().endsWith(p.reason),'prediction explanation');
            check(JSON.stringify(window.studioReview.snapshot())===before,'changed progress');
            pick('Back to our discussion');
            check(board()===c.transfer,'lost discussion');
            get('course-claim').click();
            await ask(test.answer);
            const independent = JSON.stringify(window.studioReview.snapshot());
            await ask('hint');
            check(board().startsWith(p.clue),'prediction hint');
            await ask('why');
            check(board()===p.reason,'explain');
            pick('Try the prediction again');
            check(board().includes(p.prompt),'restart');
            pick(p.answer);
            pick(p.evidence.answer);
            check(board().endsWith(p.reason) && JSON.stringify(window.studioReview.snapshot())===independent,'replay credit');
            get('stage-close').click();
          }
          return results;
        }""", {'courses':courses, 'teacher':teacher})
        assert len(replies)==len(set(replies))==6 and all(replies), replies
        reflections.update(replies)
        print(teacher, len(replies), replies[0], flush=True)
    assert len(reflections)==48 and not errors, (reflections,errors)
    browser.close()
