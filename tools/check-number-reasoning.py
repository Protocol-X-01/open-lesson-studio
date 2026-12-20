"""Exercise answer-plus-reason turns, optional reason choices and review effects."""
import argparse
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
parser.add_argument('--baseline',action='store_true')
parser.add_argument('--measure-questions',action='store_true',
                    help='Measure how often a question previews a choice, reveals an answer or updates review')
parser.add_argument('--measure-uncertainty',action='store_true',
                    help='Count grades on tentative language and worked answers after two hints')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640}, offline=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    result = page.evaluate("""([baseline,measure,uncertainty])=>{
      const get=id=>document.getElementById(id), answer=()=>get('tutor-answer').textContent;
      const select=label=>[...get('teacher-decisions').children].find(b=>b.textContent===label).click();
      const speak=text=>{
        get('tutor-question').value=text;
        get('tutor-form').requestSubmit();
      };
      const reasons=()=>[...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent);
      const result={questions:0,missed:0,cases:0,previews:0,reveals:0,scheduled:0};
      const queries=['answer?','wrong?','combined?','mixed?','reason?','misconception?'];
      const uncertain=['maybe','checking','hedge','mixedGuess','unsureReason','stuck','twoHints','reasonHints'];
      const counts={tentativeChoices:0,tentativeRecords:0,workedAfterHints:0,offers:0};
      const teachers=[...document.querySelectorAll('#teachers [data-teacher]')];
      const used=new Set();
      for(const course of schoolLibrary.courses) for(const [i,l] of course.lessons.entries()) if(l.checkpoint){
        const teacher=teachers[(result.questions/2)%teachers.length];
        get('choose-teacher').click();
        teacher.click();
        used.add(get('teacher-name').textContent.trim());
        const key=course.id+'/'+i;
        const record=()=>studioReview.snapshot().records[key];
        for(const phase of ['method','transfer']){
          const step=l.checkpoint[phase], why=step.reasoning;
          result.questions++;
          for(const path of uncertainty ? uncertain : measure ? queries : baseline ? ['exact'] : [...uncertain,...queries,'why','whyReason','exact','idea','paraphrase','unknown','negated','misconception','wrong','button','help']){
            const check=(ok,msg)=>{ if(!ok) throw Error([key,phase,path,msg,answer()].join(' ')); };
            studioReview.restore({version:1,records:{}});
            studioLibrary.openCourse(course,i);
            get('course-discuss').click();
            select('Check my method');
            if(phase==='transfer'){
              select(l.checkpoint.method.answer);
              if(l.checkpoint.requireReason) select(l.checkpoint.method.reasoning.idea);
              select('Try a new example');
            }
            check(!record(),'premature schedule');
            if(uncertain.includes(path)){
              const comparing=path==='unsureReason'||path==='reasonHints';
              if(comparing){
                if(!l.checkpoint.requireReason) select('Let me explain');
                select(step.answer);
              }
              const order=reasons().join();
              const hints=['twoHints','reasonHints','stuck'].includes(path);
              if(!hints){
                const text={
                  maybe:'Maybe the first one.',
                  checking:'Could it be '+step.answer,
                  hedge:step.answer+' because I am not sure',
                  mixedGuess:step.choices.find(c=>c!==step.answer)+' because I guess so',
                  unsureReason:'I’m not sure because '+why.misconception
                }[path];
                const preview=studioReplyDraft(text);
                if(preview?.choice) counts.tentativeChoices++;
                speak(text);
                if(record()) counts.tentativeRecords++;
                const offered=[...get('teacher-decisions').children].some(b=>b.textContent==='Give me a clue');
                if(offered) counts.offers++;
                if(!uncertainty){
                  check(preview?.uncertain && !preview.choice && offered && !record(),'tentative reply');
                  check(!answer().includes(step.reason) && reasons().join()===order,'tentative reveal or reorder');
                }
              }
              if(hints || path==='maybe'){
                if(path==='maybe' && !uncertainty) select('Give me a clue');
                else speak(path==='stuck'?'I do not know':'hint');
                if(!uncertainty) check(answer().includes(comparing ? why.probe : step.retry),'first clue');
                speak(path==='stuck'?'I’m still stuck':'hint');
                if(hints && answer().includes(step.reason)) counts.workedAfterHints++;
                if(!uncertainty){
                  check(answer().includes(comparing ? step.retry : why.probe),'second clue');
                  speak('Another clue');
                  check(!answer().includes(step.reason) && !record() && reasons().join()===order,'clue changed exercise');
                  if(path==='twoHints'){
                    select('Show the working');
                    check(answer().includes(step.reason) && !record(),'explicit explanation');
                  }
                }
              }
              if(!uncertainty) speak(comparing ? why.idea : step.answer+' because '+why.idea);
            } else if(queries.includes(path)){
              const comparing=path==='reason?' || path==='misconception?';
              if(comparing){
                if(!l.checkpoint.requireReason) select('Let me explain');
                select(step.answer);
              }
              const text=({
                'answer?':step.answer,
                'wrong?':step.choices.find(c=>c!==step.answer),
                'combined?':step.answer+' because '+why.idea,
                'mixed?':step.answer+' because '+why.misconception,
                'reason?':why.idea,
                'misconception?':why.misconception
              })[path]+'?';
              const order=reasons().join();
              const preview=studioReplyDraft(text);
              if(preview?.choice) result.previews++;
              speak(text);
              if(answer()===step.reason) result.reveals++;
              if(record()) result.scheduled++;
              if(!measure){
                check(preview?.asking && !preview.choice && !record(),'question treated as an attempt');
                check(answer().includes('question') && !answer().includes(step.reason),'question revealed working');
                check(reasons().join()===order,'question changed choices');
                speak(comparing ? why.idea : step.answer+' because '+why.idea);
              }
            } else if(path==='why'||path==='whyReason'){
              const comparing=path==='whyReason';
              if(comparing){
                if(!l.checkpoint.requireReason) select('Let me explain');
                select(step.answer);
              }
              const order=reasons().join();
              speak('Why?');
              check(answer().includes(why.dialogue?.guide || (comparing ? why.probe : step.retry)),'no clue');
              check(!answer().includes(step.reason) && !record() && reasons().join()===order,'premature working');
              speak('Show the working');
              check(answer().includes(step.reason) && !record() && reasons().join()===order,'explicit working');
              speak(comparing ? why.idea : step.answer+' because '+why.idea);
            } else if(path==='exact'){
              speak(step.answer+' because '+step.reason);
              if(answer().startsWith('Choose first or second')) result.missed++;
            } else if(path==='button'||path==='help'){
              if(!l.checkpoint.requireReason){
                if(path==='help') speak('Let me explain');
                else select('Let me explain');
              }
              select(step.answer);
              check(!record() && reasons().includes(why.idea),'premature completion');
              if(path==='help'){
                speak('hint?');
                check(answer().includes(why.probe) && !record(),'hint');
              }
              select(why.idea);
            } else if(path==='wrong'){
              speak(step.choices.find(c=>c!==step.answer)+' because '+why.idea);
              check(answer().includes(step.retry) && record()?.gap===1,'accepted wrong result');
              speak('hint');
              check(answer().includes(why.probe) && !answer().includes(step.reason),'repeated retry clue');
              select(step.answer);
              if(l.checkpoint.requireReason) select(why.idea);
            } else {
              const reason=path==='negated'?'not '+why.idea:path==='unknown'?'I drew a picture':why[path];
              const text='I think '+step.answer+(path==='paraphrase'?', since ':' because ')+reason;
              const draft=studioReplyDraft(text);
              check(draft.choice===step.answer && draft.because && !record(),'preview');
              speak(text);
              if(['misconception','unknown','negated'].includes(path)){
                const missed=path==='misconception';
                check(missed ? answer().includes(why.probe) && record()?.gap===1 :
                  answer().includes('couldn’t check') && !record(),'unexpected judgement');
                check(!answer().includes(step.reason) && !answer().includes(l.check),'early reveal');
                if(missed){
                  speak('hint');
                  check(answer().includes(step.retry) && !answer().includes(step.reason),'repeated reason clue');
                }
                const order=reasons().join();
                check(reasons().includes(why.idea) && reasons().includes(why.misconception),'missing reasons');
                speak('not '+why.idea);
                check(reasons().join()===order && Boolean(record())===missed,'ambiguous correction');
                select('Read the question again');
                check(answer().includes(step.prompt) && reasons().join()===order,'order changed');
                if(!missed){
                  select(why.misconception);
                  check(answer().includes(why.probe) && record()?.gap===1,'missed reason');
                }
                check(document.documentElement.scrollWidth <= innerWidth,'overflow');
                speak('Because '+why.paraphrase);
              }
            }
            if(!baseline && !measure && !uncertainty){
              check(answer()===step.reason,'missing worked explanation');
              const assisted=['unknown','negated','wrong','misconception'].includes(path);
              const expected=assisted?1:phase==='transfer'?(['why','whyReason','help','maybe','twoHints','reasonHints','stuck'].includes(path)?1:3):undefined;
              check(record()?.gap===expected,'interval '+record()?.gap);
            }
            get('stage-close').click();
            check(!studioReplyDraft('first'),'stale preview');
            result.cases++;
          }
        }
      }
      return {...result,...counts,teachers:used.size};
    }""",[args.baseline,args.measure_questions,args.measure_uncertainty])
    print(result,flush=True)
    assert not errors,errors
    assert result['teachers']==8
    assert result['questions']==72 or (args.baseline and result['questions'] in (54,60,66))
    if not (args.baseline or args.measure_questions or args.measure_uncertainty):
        assert result['cases']==1800 and result['missed']==0
    browser.close()
