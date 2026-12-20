"""Measure ten-frame equation feedback without a model or a saved learner."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--baseline', action='store_true')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width':320,'height':640})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    stats = page.evaluate("""baseline=>{
      const course=schoolLibrary.courses.find(c=>c.id==='ks1/Mathematics');
      const get=id=>document.getElementById(id);
      const click=(id,label)=>[...get(id).children].find(b=>b.textContent===label).click();
      const choose=label=>click('teacher-decisions',label);
      const say=line=>{get('tutor-question').value=line;get('tutor-form').requestSubmit()};
      const check=(value,msg)=>{if(!value) throw Error(msg)};
      const stats={correct:0,arithmetic:0,unrelated:0,unearned:0,revised:0};
      const groups=[[[6,4],[8,2],[3,7],[9,1],[4,6]],[[8,2],[3,4],[9,6],[8,8],[6,8]],
                    [[9,5],[7,9],[8,5],[9,8],[6,12]]];
      for(const [i,l] of course.lessons.entries()) for(const [j,[a,b]] of groups[i].entries()){
        const live=j<2, key=course.id+'/'+i;
        const step=[l.checkpoint.method,l.checkpoint.transfer,l.review,l.review.alternate,l.review.extension][j];
        const record=()=>studioReview.snapshot().records[key];
        if(live && !baseline){
          studioReview.restore({version:1,records:{}});
          studioLibrary.openCourse(course,i);
          get('course-discuss').click();
          choose('Check my method');
          if(j){
            choose(l.checkpoint.method.answer);
            choose(l.checkpoint.method.reasoning.idea);
            choose('Try a new example');
          }
          const sum=(a+b)+' minus '+a+' is '+b;
          const draft=studioReplyDraft(sum);
          check(draft.equation && !draft.choice && !record(),'preview chose an answer');
          say(sum);
          check(!record() && get('tutor-answer').textContent.includes('Which answer does it support?'),'equation alone advanced');
          choose(step.answer);
          check(get('tutor-answer').textContent===step.reason && (j?record()?.gap===3:!record()),'equation first');
          get('stage-close').click();
        }
        for(const separate of live?[true,false]:[true]) for(const [kind,line] of [
          ['correct',(a+b)+' = '+b+' + '+a],['arithmetic',a+' + '+b+' = '+(a+b+1)],
          ['unrelated','19 - 1 = 18'],['question',a+' + '+b+' = '+(a+b)+'?'],
          ['mixed',a+' + '+b+' = '+(a+b)+' or maybe 7']]){
          studioReview.restore({version:1,records:live?{}:{[key]:{gap:3,due:1,variant:j-2}}});
          if(live){
            studioLibrary.openCourse(course,i);
            get('course-discuss').click();
            choose('Check my method');
            if(j){
              choose(l.checkpoint.method.answer);
              choose(l.checkpoint.method.reasoning.idea);
              choose('Try a new example');
            }
            if(separate) choose(step.answer);
            const input=separate?line:step.answer+' because '+line;
            const draft=studioReplyDraft(input);
            if(!baseline && separate && ['correct','arithmetic','unrelated'].includes(kind)){
              check(draft.equation && !draft.choice,'preview reworded an equation');
            }
            check(!record(),'preview changed schedule');
            say(input);
          } else {
            get('review-list').open=true;
            get('review-start').click();
            get('review-first').checked=true;
            click('review-options',step.answer);
            get('review-writing').value=line;
            get('review-explain').requestSubmit();
          }
          const feedback=()=>get(live?'tutor-answer':'review-feedback').textContent;
          const done=()=>feedback().includes(live?step.reason:step.explanation);
          const hint=get(live?'tutor-answer':'review-clue').textContent;
          if(kind==='correct'){
            if(done()) stats.correct++;
            if(!baseline) check(done() && (live ? (j?record()?.gap===3:!record()) : record().gap>3),key+' '+j+' '+feedback());
          } else {
            if(done()) stats.unearned++;
            if(['arithmetic','unrelated'].includes(kind)){
              if(hint.includes(kind==='arithmetic'?'both sides':'fits together')) stats[kind]++;
              if(!baseline){
                check(!done() && record()?.gap===1,key+' '+kind+' '+hint);
                const correction=b+' plus '+a+' makes '+(a+b);
                if(live) say(correction);
                else {
                  check(get('review-writing').value===line,'lost draft');
                  get('review-writing').value=correction;
                  get('review-explain').requestSubmit();
                }
                check(done() && record()?.gap===1,key+' '+j+' '+feedback());
                stats.revised++;
              }
            } else check(live?!record():record().gap===3,'question or mixed claim scheduled');
          }
          if(live) get('stage-close').click();
        }
      }
      return stats;
    }""",args.baseline)
    print(stats)
    assert not errors,errors
    if not args.baseline:
        assert stats==dict(correct=21,arithmetic=21,unrelated=21,unearned=0,revised=42)
    browser.close()
