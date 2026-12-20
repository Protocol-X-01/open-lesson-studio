"""Probe offline short answers and reasoning with both orders of the choices."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--measure', action='store_true')
parser.add_argument('--primary', action='store_true', help='Exercise Year 4 and Grade 4 physical science')
args = parser.parse_args()
courses = [c for c in json.loads((root/'courses/pathways.json').read_text())
           if c['stage']=='ks3' and c['subject']=='Computing']
cases = {
    'Read a light panel': ['up by one', 'I think it goes up by one because two replaces one', 'same', 'not up by one'],
    'Build a ticket code': ['yes', 'Yes, because I can use 000 for the first seat', 'no', 'yes or no'],
    'Carry to the next light': ['0-0-0-1', '0001 because the fifth bit is hidden', '0010', '1'],
    'Count a busy bike rack': ['two', 'Two bikes because leaving is not an arrival', 'one', 'two or one'],
    'Repair a double scan': ['2', 'Two crossings because P is repeated', 'three', 'not two'],
    'Publish the rack report': ['red', 'Red because four times three is twelve', 'blue', 'red and blue']
}
# Independent learner wording, never taken from the course answer labels.
reasons = {
    'Read a light panel': ['The two came on and the one went off.', 'One replaced two'],
    'Build a ticket code': ['We can use zero as a label', 'Leave out zero'],
    'Carry to the next light': ['Keep the last four bits', 'Keep the first four bits'],
    'Count a busy bike rack': ['It stays the same', 'Subtract one'],
    'Repair a double scan': ['Because P appears twice.', 'They have the same time'],
    'Publish the rack report': ['Use each bar’s own scale', 'Use the same key for both']
}
if args.primary:
    courses = json.loads((root/'courses/primary-physical.json').read_text())
    cases = {
        'Find what is vibrating': ['It stops sooner', 'It fades sooner because the hand blocks the air', 'It rings for longer', 'It fades sooner or lasts longer'],
        'Change the pitch': ['Five vibrations', 'The one with five vibrations because it moves farther', 'Three vibrations', 'Not five vibrations'],
        'Make a fair loudness comparison': ['Cannot tell', 'There is not enough information because the louder recording makes me wonder', 'The second was stronger', 'Perhaps the second clap'],
        'Compare two runs of the same cart': ['The heavier wagon', 'The wagon with a load because only speed matters', 'The lighter wagon', 'The loaded wagon or the empty wagon'],
        'Ask a question about a collision': ['Yes', 'Yes the cup moved because I thought there was no sound', 'No', 'Yes or no'],
        'Find evidence across an air gap': ['The clear sheet', 'With the transparent sheet because it touches the cell', 'The thick card', 'Not the clear sheet']
    }
    reasons = {
        'Find what is vibrating': ['The movement died down.', 'The color changed.'],
        'Change the pitch': ['Count cycles in the same time.', 'Compare the width of the swings.'],
        'Make a fair loudness comparison': ['Keep the microphone in the same place.', 'Change the distance again.'],
        'Compare two runs of the same cart': ['Greater mass at the same speed.', 'Its paint makes it faster.'],
        'Ask a question about a collision': ['The cup starts moving after the bump.', 'You could hear the crash.'],
        'Find evidence across an air gap': ['Check how much light gets through.', 'Weigh both sheets.']
    }
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':620},offline=True,reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    counts = page.evaluate("""async ({courses,cases,reasons,measure,primary}) => {
      const get = id => document.getElementById(id);
      const board = () => get('tutor-answer').textContent;
      const plan = window.studioReview;
      const ask = async text => {
        get('tutor-question').value = text;
        get('tutor-form').requestSubmit();
        await Promise.resolve();
      };
      const labels = () => [...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent);
      const counts = {rounds:0,short:0,explained:0,wrong:0,ambiguous:0,misdirected:0,recognised:0,corrected:0,unsafe:0};
      if (primary) counts.unavailable=0;
      const random = Math.random;
      try {
        for (const course of courses) for (const [i,l] of course.lessons.entries()) {
          const {test,prediction:p} = l.coach.discussion;
          const check = (ok,detail) => {if(!ok) throw Error(l.title+' '+detail+' '+board())};
          for (const flip of [false,true]) {
            Math.random = () => flip ? .1 : .9;
            counts.rounds++;
            for (const [j,input] of cases[l.title].entries()) {
              plan.restore({version:1,records:{}});
              window.studioLibrary.openCourse(course,i);
              if (primary) {
                get('course-discuss').click();
                await ask('New problem');
                check(board()===l.coach.transfer,'new problem');
                const offered=[...get('teacher-decisions').children].some(b=>b.textContent==='Test a prediction');
                if (measure && !offered) {
                  counts.unavailable++;
                  get('stage-close').click();
                  continue;
                }
                check(offered,'missing prediction control');
                check(window.studioReplyDraft('Could we try a prediction?')?.request==='Test a prediction','prediction preview');
                check(board()===l.coach.transfer&&!Object.keys(plan.snapshot().records).length,'preview changed the board');
                await ask('Could we try a prediction?');
              } else {
                get('course-claim').click();
                await ask(test.answer);
              }
              const before = JSON.stringify(plan.snapshot());
              check(labels()[flip?1:0]===p.answer,'prediction order');
              await ask(input);
              const matched = board()===p.reason || (p.evidence && board().includes(p.evidence.prompt));
              if (j===0 && matched) counts.short++;
              if (j===1 && matched) counts.explained++;
              if (j===2 && board().startsWith(p.clue)) counts.wrong++;
              if (j===3 && board().includes(p.prompt) && !matched &&
                  (board().includes('couldn’t match') || board().includes('You can ask for a clue before you decide'))) counts.ambiguous++;
              if ((j===0 && board().startsWith(p.clue)) || (j>=2 && matched)) counts.misdirected++;
              if (j===0 && matched && p.evidence) {
                const [right,wrong] = reasons[l.title];
                for (const unclear of ['not '+right, right+' or '+wrong, right+' but also '+wrong]) {
                  await ask(unclear);
                  if (!board().includes(p.evidence.rephrase || p.evidence.prompt) || board().includes(p.reason) ||
                      board().includes(p.evidence.clue)) counts.unsafe++;
                }
                await ask(wrong);
                if (board().startsWith(p.evidence.clue) && !board().includes(p.reason)) counts.corrected++;
                await ask(right);
                if (board().endsWith(p.reason)) counts.recognised++;
              }
              if (!measure && j===0) {
                check(board().endsWith(p.reason),'revision after paraphrase');
                check(document.body.scrollWidth<=innerWidth,'overflow after revision');
              }
              if (!measure && j===1) {
                const e = p.evidence;
                check(board().includes(e.prompt) && !board().includes(p.reason),'premature grading');
                check(labels().length===2 && labels().includes(e.answer),'missing reasons');
                await ask(e.alternative);
                check(board().startsWith(e.clue) && !board().includes(p.reason),'reason retry');
                await ask(e.answer);
                check(board().endsWith(p.reason),'solution');
                check(document.body.scrollWidth<=innerWidth,'overflow');
              }
              if (!measure && primary && j===2) {
                const original = labels();
                await ask(p.alternative);
                check(board().includes(p.practice.prompt)&&!board().includes(p.reason),'missing smaller example');
                await ask(p.practice.answer);
                check(board().includes(p.practice.reason)&&board().includes(p.prompt)&&!board().includes(p.reason),'lost original after practice');
                check(labels().join('|')===original.join('|'),'choice order changed');
                await ask(p.answer);
                check(board().includes(p.evidence.prompt)&&!board().includes(p.reason),'practice skipped evidence');
              }
              if (!measure && j===3) {
                await ask(p.answer+' because '+p.probe.terms[0]);
                check(board().startsWith(p.probe.question) && board().endsWith(p.evidence.prompt),'countercheck');
                await ask('why');
                check(board()===p.evidence.reason+' '+p.reason,'explicit explanation');
                get('teacher-decisions').querySelector('button').click();
                check(board().includes(p.prompt),'restart after explanation');
                await ask('option '+(flip ? 2 : 1));
                check(board()===p.evidence.prompt,'explicit position');
              }
              check(JSON.stringify(plan.snapshot())===before,'changed schedule');
              get('stage-close').click();
            }
          }
        }
      } finally {Math.random = random;}
      return counts;
    }""", dict(courses=courses,cases=cases,reasons=reasons,measure=args.measure,primary=args.primary))
    print(json.dumps(counts))
    assert not errors,errors
    if not args.measure:
        expected = dict(rounds=12,short=12,explained=12,wrong=12,ambiguous=12,misdirected=0,recognised=12,corrected=12,unsafe=0)
        if args.primary:
            expected['unavailable'] = 0
        assert counts == expected,(counts,expected)
    browser.close()
