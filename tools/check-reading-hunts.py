"""Check the classroom shortcut, both reading turns and non-grading on a phone viewport."""
from pathlib import Path
import argparse
import json
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
args = parser.parse_args()
courses = json.loads((root/'courses/pathways.json').read_text())
readings = [c for c in courses if c['lessons'][0].get('readingPassage')]
assert len(readings) == 2
samples = [json.loads(row) for row in (root/'docs/evaluation/reading-hunts.jsonl').read_text().splitlines()]
rotation = [json.loads(row) for row in (root/'docs/evaluation/reading-rotation.jsonl').read_text().splitlines()]
assert len(samples)==len(rotation)==24
for batch in (samples,rotation):
    assert len(set(s['voice'] for s in batch))==8
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},offline=True,reduced_motion='reduce')
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    teachers = page.locator('#teachers [data-teacher]').evaluate_all('els=>els.map(e=>e.dataset.teacher)')
    assert len(set(teachers)) == 8
    cues = set()
    for teacher in teachers:
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        game = page.inner_text('#teacher-game')
        page.click('#stage-close')
        page.click('a[href="#school-courses"]:not([data-stage])')
        cue,unmatched = page.evaluate("""({readings,teacher,game,samples,rotation}) => {
          const el = id => document.getElementById(id);
          const click = id => el(id).click();
          const board = () => el('tutor-answer').textContent;
          const caption = () => el('stage-description').textContent;
          const toolbar = () => el('teacher-game').textContent;
          const order = () => [...el('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent);
          const submit = text => {
            el('tutor-question').value=text;
            el('tutor-form').requestSubmit();
          };
          const plan = window.studioReview;
          plan.restore({version:1,records:{}});
          let cue;
          const missed=[];
          for (const course of readings) for (const [step,lesson] of course.lessons.entries()) {
            const check = (ok,why) => {if (!ok) throw Error(teacher+' '+lesson.title+' '+why+' '+board())};
            const {reading:r,transfer} = lesson.coach;
            const h = r.hunt;
            plan.restore({version:1,records:{}});
            const key=course.id+'/'+step+'/evidence';
            const scheduled=()=>plan.snapshot().records[key];
            window.studioLibrary.openCourse(course,step);
            click('course-discuss');
            check(toolbar()==='Find the evidence','shortcut');
            el('teacher-decisions').firstElementChild.click();
            check(board()===r.probe && caption()===teacher+' points to the words on the board.','probe');
            el('teacher-decisions').firstElementChild.click();
            check(board()===r.follow && caption().includes('words on the board'),'follow');
            click('stage-replay');
            check(el('stage-request').textContent===teacher+' points to the words on the board.','replay');
            submit(r.misconceptions[0]);
            check(board()===r.retry && caption().includes('try again'),'retry gesture');
            click('teacher-game');
            check(board().startsWith(lesson.teach) && board().endsWith(h.prompt),'passage');
            cue ??= board().slice(lesson.teach.length+1,-h.prompt.length-1);
            for (const turn of [h,h.why]) {
              const options=order(), prompt=board();
              check(options.length===2 && options.includes(turn.answer) && options.includes(turn.alternative),'choices');
              check(!prompt.includes(h.explain) && !caption().includes('worked example'),'early answer');
              check(window.studioReplyDraft('first').choice===options[0] &&
                window.studioReplyDraft('second').choice===options[1] &&
                !window.studioReplyDraft('not '+turn.answer).choice && board()===prompt,'draft');
              const kind = turn===h ? 'quote' : 'why';
              for (const side of ['answer','alternative']) {
                const sample=samples.find(s=>s.title===lesson.title && s.kind===kind && s.side===side);
                check(sample.phrase===turn[side] && window.studioReplyDraft(sample.heard).choice===sample.phrase,'speech');
                const rotated=rotation.find(s=>s.title===lesson.title && s.kind===kind && s.side===side);
                check(rotated.phrase===sample.phrase && rotated.voice!==sample.voice,'same voice');
                const draft=window.studioReplyDraft(rotated.heard);
                check(!draft.request && (!draft.choice || draft.choice===sample.phrase),'wrong interpretation');
                if(!draft.choice) missed.push(rotated.heard);
                check(!window.studioReplyDraft('not '+sample.heard).choice && board()===prompt,'negated draft');
              }
              for (const [side,key] of [['answer','askAnswer'],['alternative','askAlternative']]) {
                const beforeShort=board();
                for (const term of turn.discussion[side]) {
                  const draft=window.studioReplyDraft('What about '+term+'?');
                  check(!draft.choice && draft.request==='Think about “'+turn[side]+'”','short question');
                  for (const ambiguous of [term,'What about not '+term+'?', 'What about '+term+' or '+turn[side==='answer'?'alternative':'answer']+'?']) {
                    const unresolved=window.studioReplyDraft(ambiguous);
                    check(!unresolved.choice && !unresolved.request,'ambiguous '+ambiguous);
                  }
                }
                check(board()===beforeShort,'short preview changed the board');
                const query='What about “'+turn[side]+'”?';
                const before=board(), draft=window.studioReplyDraft(query);
                check(!draft.choice && draft.request==='Think about “'+turn[side]+'”' && board()===before,'question preview');
                submit(query);
                check(board().includes(turn[key]) && board().endsWith(turn.prompt) &&
                  !board().includes(h.explain) && order().join()===options.join(),'choice discussion');
                submit('Why not?');
                check(board().includes('Which do you mean'),'no assumed rejection');
              }
              submit('Why the first one?');
              check(board().includes(options[0]===turn.answer ? turn.askAnswer : turn.askAlternative),'position question');
              submit('not '+turn.answer);
              check(board().includes('Which do you mean') && !board().includes(h.explain),'clarify');
              click('teacher-clue');
              check(board().includes(turn.clue) && caption().includes('hint'),'hint');
              submit(turn.alternative);
              check(board().includes(turn.rethink) && board().endsWith(turn.prompt) && caption().includes('try again') && !board().includes(h.explain),'retry');
              submit(turn===h ? 'Why?' : 'Why not?');
              check(board().includes(turn.askAlternative) && board().endsWith(turn.prompt) && !board().includes(h.explain),'follow rejected choice');
              check(order().join()===options.join() && document.body.scrollWidth<=innerWidth,'order or overflow');
              submit(step===0 ? turn.answer : options[0]===turn.answer ? 'first' : 'second');
              if(turn===h) check(board().includes(h.answer) && board().endsWith(h.why.prompt),'reason');
            }
            check(board()===h.explain && caption().includes('nods'),'evidence feedback');
            el('teacher-decisions').lastElementChild.click();
            check(board()===transfer && toolbar()==='Back to the first problem','transfer');
            click('teacher-game');
            check(board()===lesson.teach+' '+lesson.try,'original');
            click('teacher-example');
            check(board()===lesson.teach && caption().includes('words on the board'),'reread');
            click('teacher-game');
            submit('Explain the evidence');
            check(board()===h.explain && caption().includes('worked example'),'explicit explanation');
            click('teacher-game');
            function discussReason(task) {
              const terms=task.link || task.why.reasons;
              const orderBefore=order().join();
              for (const [input,cue] of [
                ['Is it '+task.answer+' because '+terms.answer[0]+'?',task.askAnswer],
                ['Could it be '+task.alternative+' since '+terms.answer[0],task.askAlternative],
                [task.answer+' because '+terms.alternative[0]+'?',task.link?.probe || task.why.askAlternative],
                ['What about '+task.answer+' because '+terms.alternative[0],task.link?.probe || task.why.askAlternative]
              ]) {
                const before=board(), draft=window.studioReplyDraft(input);
                check(!draft.choice && draft.request?.startsWith('Think about') && board()===before,'discussion preview '+input);
                submit(input);
                check(board().includes(cue) && board().endsWith(task.prompt) && !board().includes(task.explain) &&
                  order().join()===orderBefore && caption().includes('hint'),'reason question '+input);
              }
              for(const quote of ['not '+task.answer,task.answer+' or '+task.alternative]) {
                const input='Is it '+quote+' because '+terms.answer[0]+'?';
                const draft=window.studioReplyDraft(input);
                check(!draft.choice && !draft.request,'ambiguous reason question');
                submit(input);
                check(board().includes('Which do you mean') && order().join()===orderBefore,'ambiguous discussion');
              }
            }
            discussReason(h);
            const reasons=h.link || h.why.reasons;
            const paired=(quote,reason)=>quote+', because '+reason+'.';
            const startOrder=order().join();
            const badQuote=paired(h.alternative,reasons.answer[0]);
            submit(badQuote);
            check(board().includes(h.askAlternative) && board().endsWith(h.prompt) &&
              order().join()===startOrder && !board().includes(h.explain),'wrong words with plausible reason');
            for (const vague of ['not '+h.answer+' because '+reasons.answer[0],
                'is it '+h.answer+' because '+reasons.answer[0]+'?',h.answer+' or '+h.alternative+' because '+reasons.answer[0]]) {
              check(!window.studioReplyDraft(vague).choice,'uncertain paired choice');
            }
            submit(paired(h.answer,'not '+reasons.answer[0]));
            check(board().includes('put it another way') && board().endsWith(h.why.prompt) &&
              !board().includes(h.explain),'unrecognised reason');
            for(const side of ['answer','alternative']) for(const reason of h.why.reasons[side]) {
              const draft=window.studioReplyDraft('Because '+reason+'.');
              check(draft.choice===h.why[side] && !draft.request,'own words '+reason);
              check(!window.studioReplyDraft('not '+reason).choice,'negated reason');
            }
            submit('Because '+h.why.reasons.alternative[0]);
            check(board().includes(h.why.clue) && !board().includes(h.explain),'reason rethink');
            submit('Because '+h.why.reasons.answer[0]);
            check(board()===h.explain,'revised reason');
            click('teacher-game');
            const conflict=paired(h.answer,reasons.alternative[0]);
            const draft=window.studioReplyDraft(conflict);
            check(draft.choice===h.answer && draft.because && board().endsWith(h.prompt),'paired preview');
            submit(conflict);
            check(board().includes(h.link?.probe || h.why.askAlternative) && board().endsWith(h.why.prompt) &&
              !board().includes(h.explain),'reason conflict');
            submit('Why?');
            check(board().includes(h.why.clue) && !board().includes(h.explain),'follow conflicting reason');
            submit(h.why.answer);
            click('teacher-game');
            submit(paired(order()[0]===h.answer?'first':'second',reasons.answer[0]));
            if(h.link) {
              check(board().endsWith(h.why.prompt) && !board().includes(h.explain),'compare the other phrase');
              submit('a week is seven days');
            }
            check(board()===h.explain && caption().includes('nods'),'paired evidence');
            const next=r.nextHunt;
            const sameSkill=()=>[...el('teacher-decisions').children].find(b=>b.textContent==='Try the same skill');
            for (const route of ['independent','quote','reason','worked']) {
              if(route!=='independent') {
                click('teacher-game');
                if(route==='worked') click('teacher-example');
                else {
                  if(route==='quote') click('teacher-clue');
                  submit(h.answer);
                  if(route==='reason') submit(h.why.alternative);
                  submit(h.why.answer);
                }
              }
              check(board()===h.explain && sameSkill(),'same skill offered');
              check(!scheduled(),'scheduled before second passage');
              sameSkill().click();
              for (const [part,turn] of [['quote',next],['reason',next.why]]) {
                const before=board(), labels=order();
                check(before.endsWith(turn.prompt) && !before.includes(next.explain) &&
                  before.includes(turn.guide)===(route===part || route==='worked'),'guide '+route+' '+part);
                check(labels.includes(turn.answer) && labels.includes(turn.alternative),'fresh choices');
                if(part==='quote') check(before.startsWith(next.passage) && !before.includes(lesson.teach),'fresh text');
                if(route==='worked') {
                  submit('What about '+turn.discussion.alternative[0]+'?');
                  check(board().includes(turn.askAlternative),'fresh discussion');
                  submit(turn.alternative);
                  check(board().includes(turn.clue) && order().join()===labels.join(),'fresh retry');
                  click('teacher-clue');
                  check(board().includes(turn.rethink) && !board().includes(next.explain),'second clue');
                }
                submit(part==='quote' ? turn.answer : 'Because '+turn.reasons.answer[0]);
              }
              check(scheduled()?.gap===(route==='independent'?3:1),'review interval '+route);
              plan.restore({version:1,records:{}});
              check(board()===next.explain && !sameSkill() && caption().includes('nods'),'fresh explanation');
              check(el('stage-board-label').textContent.includes('with support')===(route!=='independent'),'feedback '+route);
            }
            click('teacher-game');
            submit(h.answer);
            submit(h.why.answer);
            sameSkill().click();
            if (next.answer==='thirty minutes') {
              const draft=window.studioReplyDraft('30 minutes, because it lasts half an hour.');
              check(draft.choice===next.answer && draft.because,'spoken duration');
              for(const words of ['not 30 minutes','13 minutes','30','30 minutes or Tuesday']) {
                check(!window.studioReplyDraft(words).choice,'unclear duration');
              }
            }
            submit(paired(next.answer,next.why.reasons.answer[0]));
            check(board()===next.explain && !el('stage-board-label').textContent.includes('with support'),'paired on fresh text');
            click('teacher-game');
            submit(h.answer);
            submit(h.why.answer);
            sameSkill().click();
            check(scheduled()?.gap===3,'paired independent interval');
            discussReason(next);
            check(scheduled()?.gap===3,'discussion changed review before answer');
            submit(paired(next.answer,next.why.reasons.answer[0]));
            check(board()===next.explain && el('stage-board-label').textContent.includes('with support'),'paired after discussion');
            if (lesson.title==='A sail in the wind') {
              click('teacher-game');
              submit('At dusk because every beach is dark all day.');
              check(board().includes(h.why.askAlternative) && !board().includes(h.explain),'contradictory reason');
            }
            click('stage-close');
            check(toolbar()===game && !board() && !window.studioReplyDraft('first'),'reset');
            if(scheduled()?.gap!==1 || Object.keys(plan.snapshot().records).join()!==key) throw Error('Expected only evidence review');
          }
          return [cue,missed];
        }""",dict(readings=readings,teacher=teacher,game=game,samples=samples,rotation=rotation))
        assert len(unmatched)<=2, unmatched
        cues.add(cue)
    assert len(cues)==8 and all(cues)
    page.locator('#teacher-stage').wait_for(state='hidden')
    page.click('#course-discuss')
    page.locator('#teacher-game').press('Enter')
    page.wait_for_selector('#teacher-reply:focus')
    page.keyboard.press('Tab')
    assert page.locator('#teacher-decisions [data-spoken-choice]:focus').count()==1
    page.keyboard.press('Enter')
    page.wait_for_selector('#teacher-reply:focus')
    page.keyboard.press('Escape')
    assert page.locator('#course-discuss:focus').count()==1
    result = page.evaluate('''courses => {
      const el=id=>document.getElementById(id);
      let total=0;
      for(const c of courses) for(const [i,l] of c.lessons.entries()) {
        if (l.readingPassage) continue;
        window.studioLibrary.openCourse(c,i);
        el('course-discuss').click();
        el('teacher-game').click();
        const expected=l.coach.investigation?.probe || l.coach.transfer;
        if(el('tutor-answer').textContent!==expected) throw Error(l.title);
        el('stage-close').click();
        total++;
      }
      return total;
    }''',courses)
    expected = sum(not lesson.get('readingPassage') for course in courses for lesson in course['lessons'])
    assert result == expected, (result, expected)
    assert not errors, errors
    print('Eight teachers, 48 passage activities, 192 follow-up routes, 96 paired follow-up answers, 384 reason questions, 192 ambiguous questions, keyboard and gesture replay passed')
    print('Rotated voice drafts left unmatched',unmatched)
    browser.close()
