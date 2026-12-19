"""Offline secondary teacher inquiries and changes of quantity."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce',viewport={'width':320,'height':640})
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    count = page.evaluate("""async ()=>{
      const get=id=>document.getElementById(id);
      const board=()=>get('tutor-answer').textContent;
      const buttons=()=>[...get('teacher-decisions').children];
      const order=()=>buttons().filter(b=>b.dataset.spokenChoice).map(b=>b.textContent).join('|');
      const click=text=>{
        const b=buttons().find(b=>b.textContent===text);
        if(!b) throw Error('Missing '+text+' / '+buttons().map(b=>b.textContent));
        b.click();
      };
      const ask=async text=>{get('tutor-question').value=text;get('tutor-form').requestSubmit();await Promise.resolve()};
      const teachers=[...document.querySelectorAll('#teachers [data-teacher]')];
      if(teachers.length!==8) throw Error('teacher count');
      let count=0;
      for (const teacher of teachers) {
        get('choose-teacher').click();
        teacher.click();
        for(const course of schoolLibrary.courses.filter(c=>/^(england|us)-ks[34]-mathematics$/.test(c.id))){
          for(const [i,lesson] of course.lessons.entries()){
            const {concept,method}=lesson.coach, {inquiry,variation}=concept;
            const check=(ok,msg)=>{if(!ok) throw Error([course.id,i,msg,board(),order()].join(' / '))};
            studioReview.restore({version:1,records:{}});
            const snapshot=()=>JSON.stringify(studioReview.snapshot());
            const start=snapshot();
            studioLibrary.openCourse(course,i);
            get('course-discuss').click();
            check(get('teacher-name').textContent.trim()===teacher.dataset.teacher,'teacher');
            const misheard=variation.example.replace('What if','One of');
            check(studioQuestionSuggestion(misheard)===variation.example && !studioPanelPreview(misheard),'edit suggestion');
            check(!studioQuestionSuggestion(misheard+' or another amount?'),'mixed claim');
            click(variation.example);
            const task=studioWrittenReply.variation(lesson.coach,variation.example);
            check(board()===task.prompt,'example');
            click('Back to my question');
            await ask(inquiry.questions[count%4]);
            check(board().startsWith(inquiry.first),'inquiry');
            const original=order();
            await ask('Show me another way');
            check(board().startsWith(inquiry.again) && order()===original,'follow');
            check(studioPanelPreview(variation.example)?.includes(task.prompt) && !studioReplyPreview(variation.example),'preview');
            await ask(variation.example);
            const before=order();
            check(board()===task.prompt && before.includes(task.answer),'task');
            await ask(task.answer+'?');
            check(!board().includes(task.reason) && before===order(),'question scored');
            await ask('Why?');
            check(board().includes(task.clue) && before===order(),'why');
            click(task.alternative);
            check(board().includes(task.clue) && !board().includes(task.reason) && before===order(),'retry');
            await ask(task.answer);
            check(board().includes(task.reason),'correction');
            if(task.claim){
              for(const sound of [false,true]){
                if(sound){
                  await ask(variation.example);
                  click(task.answer);
                }
                const claim=task.claim;
                const random=Math.random;
                try {
                  Math.random=()=>sound?.1:.9;
                  if(sound) click('Check an AI claim');
                  else await ask('Check an AI claim');
                } finally {Math.random=random;}
                const statement=sound?claim.sound:claim.flawed;
                const verdict=sound?'Supported':'Not supported';
                const attempt=count%2 ? verdict : sound?'Not supported':'Supported';
                check(board().includes(statement) && !board().includes(claim.explain),'claim');
                const vote=order();
                check(!studioReplyPreview(attempt+'?'),'question preview');
                await ask(attempt+'?');
                check(order()===vote && board().includes(statement) && !board().includes(claim.explain),'tentative');
                await ask(attempt);
                check(board().includes('Explain how') && !board().includes(claim.explain),'early judgement');
                const evidence=order();
                click(claim.trap);
                check(order()===evidence && board().includes(claim.clue) && !board().includes(claim.explain),'evidence clue');
                const phrase=claim.evidence[Math.floor(count/12)%2];
                const draft=studioReplyDraft(phrase);
                check(draft.evidence && !draft.choice && snapshot()===start,'reason preview');
                await ask(phrase+'?');
                check(order()===evidence && !board().includes(claim.explain),'reason question');
                await ask('Not '+phrase);
                check(order()===evidence && board().includes('couldn’t match'),'negated evidence');
                await ask(phrase+' or '+claim.misconception);
                check(order()===evidence && board().includes('couldn’t match'),'mixed evidence');
                await ask(claim.misconception);
                check(order()===evidence && board().includes(claim.clue) && !board().includes(claim.explain),'reason misconception');
                await ask(sound ? 'Because '+phrase : claim.proof);
                check(order()===vote && board().includes('Keep or change') && !board().includes(claim.explain),'revision');
                const final=count%3 ? verdict : attempt;
                click(final);
                check(board().includes(claim.explain) && board().includes(verdict+'.') &&
                  board().includes(final===verdict?'judgement and check fit':'different judgement'),'verdict');
                await ask('Why?');
                check(board().includes(claim.explain),'claim follow-up');
                check(snapshot()===start,'audit scored');
              }
            }
            const changed=studioWrittenReply.variation(lesson.coach,'What about six?',true);
            await ask('What about six?');
            check(board()===changed.prompt && !board().includes(task.reason),'new sample');
            await ask('Show the working');
            check(board().includes(changed.reason),'working');
            click(changed.next);
            check(document.documentElement.scrollWidth<=innerWidth,'overflow');
            if(teacher===teachers[0]){
              for(let n=variation.kind==='sponsor'?0:2;n<=20;n++){
                if(n===1) continue;
                const input='What about '+n+'?';
                const sample=studioWrittenReply.variation(lesson.coach,input,true);
                await ask(input);
                check(board()===sample.prompt,'wrong quantity '+n);
                check(studioReplyPreview(sample.answer)===sample.answer,'quantity preview '+n);
                await ask(sample.answer);
                check(board().includes(sample.reason),'working '+n);
                check(document.documentElement.scrollWidth<=innerWidth,'overflow '+n);
              }
            }
            await ask('Back to my question');
            check(order()===original && board().includes(method.prompt),'return');
            check(!studioPanelPreview('What about six?'),'stale');
            check(snapshot()===start,'practice scheduled a review');
            get('stage-close').click();
            count++;
          }
        }
      }
      return count;
    }""")
    assert count==96 and not errors,(count,errors)
    print(count,'offline teacher and lesson combinations passed')
    browser.close()
