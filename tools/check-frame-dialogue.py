"""Compare offline teacher responses with the ten-frame teaching cases."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--baseline', action='store_true')
args = parser.parse_args()
cases = next(c for c in json.loads((root/'courses/stem.json').read_text()) if c.get('id')=='ks1/Mathematics')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    result = page.evaluate("""([cases,baseline])=>{
      const get=id=>document.getElementById(id);
      const options=()=>[...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent);
      const choose=text=>[...get('teacher-decisions').children].find(b=>b.textContent===text).click();
      const say=text=>{get('tutor-question').value=text;get('tutor-form').requestSubmit()};
      const answer=()=>get('tutor-answer').textContent;
      const course=schoolLibrary.courses.find(c=>c.id===cases.id);
      const stats={idea:0,misconception:0,guide:0,follow:0,first:0,second:0,revealed:0};
      for(const [i,l] of cases.lessons.entries()) for(const phase of ['method','transfer']){
        const step=l.checkpoint[phase], why=step.reasoning, d=why.dialogue;
        const record=()=>studioReview.snapshot().records[cases.id+'/'+i];
        const check=(ok,path)=>{if(!ok) throw Error([i,phase,path,answer()].join(' '))};
        function start(){
          studioReview.restore({version:1,records:{}});
          studioLibrary.openCourse(course,i);
          get('course-discuss').click();
          choose('Check my method');
          if(phase==='transfer'){
            choose(l.checkpoint.method.answer);
            choose(l.checkpoint.method.reasoning.idea);
            choose('Try a new example');
          }
        }
        for(const random of [0.1,0.9]){
          const original=Math.random;
          try { Math.random=()=>random; start(); } finally { Math.random=original; }
          const order=options();
          stats[order[0]===step.answer?'first':'second']++;
          check(studioReplyPreview('first')===order[0],'first preview');
          say(step.choices.find(c=>c!==step.answer));
          check(options().join()===order.join(),'retry reordered');
        }
        for(const side of ['idea','misconception']) for(const line of d[side]){
          for(const separate of [false,true]){
            start();
            if(separate) choose(step.answer);
            const text=separate ? line : step.answer+' because '+line;
            studioReplyDraft(text);
            check(!record(),'preview scheduled');
            say(text);
            if(side==='idea' ? answer()===step.reason : answer().includes(why.probe)&&record()?.gap===1) stats[side]++;
            else if(!baseline) check(false,text);
          }
        }
        for(const q of d.questions) for(const separate of [false,true]){
          start();
          if(separate) choose(step.answer);
          const order=options().join();
          const spoken=q.slice(0,-1);
          const draft=studioReplyDraft(spoken);
          check(!draft.choice && !record(),'question preview');
          if(!baseline) check(draft.request===q,'spoken request');
          if(!baseline && q===d.questions.at(-1)) choose(q); else say(q);
          if(answer().includes(d.guide)) stats.guide++;
          if(!baseline && q===d.questions.at(-1)) choose('Can we try another way?'); else say('Why?');
          if(answer().includes(d.follow)) stats.follow++;
          if(answer().includes(step.reason)) stats.revealed++;
          if(!baseline) check(!record() && !answer().includes(step.reason) && options().join()===order,'follow-up changed question');
          if(!baseline){
            say(separate ? why.idea : step.answer+' because '+why.idea);
            check(answer()===step.reason,'resume');
            if(phase==='transfer') check(record()?.gap===1,'assisted transfer');
          }
        }
        for(const line of ['not '+d.idea[0], d.idea[0]+' or '+d.misconception[0],d.idea[2]+' plus one']){
          start();
          say(step.answer+' because '+line);
          check(!record() && answer().includes('couldn’t check'),'ambiguous');
        }
      }
      return stats;
    }""",[cases,args.baseline])
    print(result)
    assert not errors,errors
    if not args.baseline:
        assert result==dict(idea=48,misconception=24,guide=38,follow=38,first=6,second=6,revealed=0)
    browser.close()
