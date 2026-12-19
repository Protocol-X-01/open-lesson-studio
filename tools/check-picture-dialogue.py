"""Check the shared picture and the teacher's next turn in offline Chromium."""
import argparse
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
parser.add_argument('--axe',type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,viewport={'width':320,'height':640},reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.set_default_timeout(6000)
    page.goto(args.page.resolve().as_uri())
    if args.axe:
        page.add_script_tag(path=str(args.axe))
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    teachers = page.locator('#teachers [data-teacher]').evaluate_all('els=>els.map(b=>b.dataset.teacher)')
    assert len(teachers)==8
    for name in teachers:
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{name}"]')
        page.evaluate("""name=>{
          const get=id=>document.getElementById(id);
          const check=(ok,msg)=>{if(!ok)throw Error(name+' '+msg+' '+get('tutor-answer').textContent)};
          const ask=text=>{
            get('tutor-question').value=text;
            get('tutor-form').requestSubmit();
            return get('tutor-answer').textContent;
          };
          const start=JSON.stringify(studioReview.snapshot());
          const probes={
            stream:[1,'Why does the water go that way?','Water always goes right'],
            leaf:[0,'What is a vein?','Do all leaves look like this?'],
            sky:[1,'Did the tree move?','The tree moved'],
            shade:[0,'Why is a shadow dark?','All shadows are round'],
            roll:[0,'Why does it roll?','It needs a push'],
            buzz:[1,'What is the buzz?','Is every bump a hum?']
          };
          for(const c of schoolLibrary.courses.filter(c=>c.stage==='early' && ['Science','Physics'].includes(c.subject))){
            c.lessons.forEach((lesson,i)=>{
              const p=lesson.picture;
              const [first,probe,compare]=probes[p.scene];
              studioLibrary.openCourse(c,i);
              check(get('picture-talk').textContent==='Ask '+name,'teacher');
              get('picture-talk').click();
              const reply=()=>get('tutor-answer').textContent;
              const buttons=()=>[...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')];
              check(reply()===p.first+' '+p.ask,'initial evidence');
              check(!studioReplyDraft('How do veins in my arm work?').request,'unrelated vein question');
              check(!studioReplyDraft('Where does water go after it evaporates?').request,'unrelated water question');
              check(ask(probe).startsWith(p.talk.idea),'concept');
              check(ask('Why?').startsWith(p.talk.more),'follow-up');
              check(ask('Try it for real').startsWith(p.talk.real),'real example');
              check(ask(compare).startsWith(p.talk.compare),'misconception');
              for(let n=0;n<2;n++){
                const answer=first^n,opts=buttons();
                check(opts.length===2 && opts.every(b=>b.querySelector('svg')),'icons');
                const labels=opts.map(b=>b.textContent);
                const before=reply();
                check(studioReplyDraft(labels[answer]).choice===labels[answer] && reply()===before,'preview');
                check(!studioReplyDraft('not '+labels[answer]).choice,'negation');
                check(!studioReplyDraft(labels.join(' or ')).choice,'two choices');
                ask('not '+labels[answer]);
                check(!get('picture-reply').textContent,'no guessed answer');
                check(ask(labels[1-answer]).startsWith(p.hint),'hint');
                buttons()[1-answer].click();
                check(reply().startsWith(p.talk.retry),'repeated mistake');
                check(!reply().includes(p.explain),'early explanation');
                ask(answer?'the second one':'the first one');
                check(reply().startsWith(p.explain) && !buttons().length,'match');
                check(get('picture-reply').textContent===p.explain,'return state');
                check(ask('why').startsWith(p.talk.idea),'reason');
                check(get('teacher-figure').querySelector('svg').innerHTML===get('picture-scene').querySelector('svg').innerHTML,'same scene');
                if(!n) check(ask('Next picture')===p.second+' '+p.ask,'changed picture');
              }
              get('stage-close').click();
              check(document.activeElement===get('picture-talk'),'focus');
              get('course-discuss').click();
              check(reply().startsWith(p.explain) && !buttons().length,'resume solved');
              get('stage-close').click();
            });
          }
          check(start===JSON.stringify(studioReview.snapshot()),'scheduled review');
        }""",name)
    page.evaluate("studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.stage==='early' && c.subject==='Science'),0)")
    page.press('#picture-talk','Enter')
    page.locator('#teacher-decisions button').first.press('Enter')
    assert 'Look at both ends' in page.inner_text('#tutor-answer')
    assert page.evaluate('()=>document.documentElement.scrollWidth<=innerWidth')
    if args.axe:
        violations = page.evaluate("""async()=>(await axe.run('#teacher-stage',{runOnly:{type:'tag',
          values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])""")
        assert not violations,violations
    page.keyboard.press('Escape')
    assert page.evaluate("document.activeElement.id==='picture-talk'")
    page.click('#course-discuss')
    page.fill('#tutor-question','What is 6 + 7?')
    page.click('#ask-tutor')
    page.wait_for_function("document.getElementById('tutor-answer').textContent.includes('13')")
    assert not page.locator('#teacher-decisions[data-picture]').count()
    assert not errors,errors
    print('8 teachers × 6 activities × 2 scenes passed offline, with preview, retry, explanation and return.')
    browser.close()
