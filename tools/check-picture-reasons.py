"""Exercise partial explanations and contradictions against the actual visible picture."""
import argparse
import json
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--measure', action='store_true', help='Report the first response per case on an older classroom')
args = parser.parse_args()
# Each pair is keyed to the depicted scene, independent of the classroom answer variable.
cases = [
    ('stream','Right','it is lower','it is higher'),
    ('stream','Left','the water goes downhill','water runs uphill'),
    ('leaf','Circle','the line bends left','the line bends right'),
    ('leaf','Triangle','the vein goes to the right','the vein goes to the left'),
    ('sky','House','the cloud is on the right','the cloud is on the left'),
    ('sky','Tree','it is under the cloud now','it was under the cloud at the start'),
    ('shade','Circle','it has no corners','it has three corners'),
    ('shade','Triangle','I counted three sides','it is round'),
    ('roll','Left','it is downhill','the ramp goes up that way'),
    ('roll','Right',"it's closer to the floor","it's higher"),
    ('buzz','Two hums','there is a gap','there is no gap'),
    ('buzz','One hum','the line never stops','there is a pause')
]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,viewport={'width':320,'height':640},reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    exercise = """([cases,measure])=>{
      const id=name=>document.getElementById(name);
      const text=()=>id('tutor-answer').textContent;
      const ask=q=>{id('tutor-question').value=q;id('tutor-form').requestSubmit();return text()};
      const results=[];
      const start=JSON.stringify(studioReview.snapshot());
      for(const [n,[scene,choice,good,bad]] of cases.entries()){
        const course=schoolLibrary.courses.find(c=>c.lessons.some(l=>l.picture?.scene===scene));
        const i=course.lessons.findIndex(l=>l.picture?.scene===scene);
        const p=course.lessons[i].picture;
        const open=()=>{
          studioLibrary.openCourse(course,i);
          if(n%2) id('picture-next').click();
          id('picture-talk').click();
        };
        const check=(ok,step)=>{if(!ok) throw Error(scene+' '+choice+' '+step+' '+text())};
        for(const reason of [good,bad,'I like it']){
          open();
          const board=studioPictures.current;
          const input=choice+' because '+reason;
          const draft=studioReplyDraft(input);
          check(!board.solved && !board.mistakes,'preview changed board');
          const reply=ask(input);
          results.push({input,reply,matched:board.solved});
          if(!measure){
            check(draft.choice===choice && draft.because && !draft.action,'preview');
            check(board.solved===(reason===good),'joint match');
            if(reason!==good){
              check(!board.mistakes && !reply.includes(p.explain),'kept open');
              check(reply.includes(reason===bad?p.talk.contrast:p.talk.evidence),'prompt');
              check(ask((reason===bad?'Because ':'')+good).includes(p.talk.link) && board.solved,'revised reason');
            } else {
              check(reply.includes(p.talk.link),'specific acknowledgement');
              check(ask('Because '+bad).includes(p.talk.contrast),'late correction');
              check(!text().includes(p.explain),'false agreement');
            }
          }
          id('stage-close').click();
        }
        if(measure) continue;
        open();
        const board=studioPictures.current;
        const other=board.choices.find(label=>label!==choice);
        for(const input of ['Not '+choice+' because '+good,choice+' or '+other+' because '+good,
              choice+' because '+good+' but '+bad,choice+' because maybe '+good]){
          ask(input);
          check(!board.solved && !board.mistakes && !text().includes(p.explain),'ambiguous '+input);
        }
        ask(other+' because '+good);
        check(!board.solved && !text().includes(p.explain),'wrong choice');
        ask(choice+' because '+bad);
        id('stage-close').click();
        id('picture-talk').click();
        ask('Because '+good);
        check(!board.solved && !board.mistakes,'carried choice across close');
        ask(choice+' because '+bad);
        ask(board.nextLabel);
        ask('Because '+good);
        check(!board.solved && !board.mistakes,'stale choice');
        id('stage-close').click();
      }
      if(JSON.stringify(studioReview.snapshot())!==start) throw Error('Review changed');
      return results;
    }"""
    result = page.evaluate(exercise,[cases,args.measure])
    if not args.measure:
        names = page.locator('#teachers [data-teacher]').evaluate_all('els=>els.map(b=>b.dataset.teacher)')
        assert len(names)==8
        original = page.inner_text('#teacher-name').strip()
        assert original in names
        for name in names:
            if name==original:
                continue
            page.click('#choose-teacher')
            page.click(f'#teachers [data-teacher="{name}"]')
            assert page.inner_text('#teacher-name').strip()==name
            assert page.evaluate(exercise,[cases,False])==result
    assert not errors,errors
    print(json.dumps(result,indent=2,ensure_ascii=False))
    browser.close()
