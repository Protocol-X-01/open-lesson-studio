"""Offline early science review, including delayed scheduling, picture keys and reading order."""
import argparse
from pathlib import Path
from datetime import datetime,timedelta,timezone
import shutil
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
args=parser.parse_args()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    page=browser.new_page(viewport={'width':320,'height':640},offline=True,reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.set_default_timeout(5500)
    page.on('dialog',lambda d:d.accept())
    today=datetime(2026,12,15,12,tzinfo=timezone.utc)
    page.clock.set_fixed_time(today)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    count=page.evaluate("""()=>{
      const get=id=>document.getElementById(id), plan=studioReview;
      const voice=[];
      window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
      window.speechSynthesis.getVoices=()=>[{localService:true,lang:'en-GB'}];
      window.speechSynthesis.speak=u=>{voice.push(u.text);u.onend()};
      window.speechSynthesis.cancel=()=>{};
      const expected={
        stream:[['Right','Left'],['Down','Down']],roll:[['Left','Right'],['Down','Down']],
        leaf:[['Circle','Triangle'],['Left','Right']],sky:[['House','Tree'],['Right','Left']],
        shade:[['Circle','Triangle'],['No corners','Three corners']],
        buzz:[['Two hums','One hum'],['A gap','No gap']]
      };
      const buttons=()=>[...get('review-options').children];
      const record=key=>plan.snapshot().records[key];
      let count=0;
      for(const course of schoolLibrary.courses)for(const [i,lesson] of course.lessons.entries()){
        const pic=lesson.picture;
        if(!pic)continue;
        const key='early/'+course.subject+'/'+i;
        const check=(ok,msg)=>{if(!ok)throw Error(key+' '+msg)};
        const [answers,evidence]=expected[pic.scene];
        for(const outcome of ['off','direct','miss']){
          plan.restore(outcome==='off'?null:{version:1,records:{}});
          studioLibrary.openCourse(course,i);
          const choices=[...get('picture-options').children];
          choices.find(b=>(b.textContent===answers[0])!==(outcome==='miss')).click();
          if(outcome==='off')check(!plan.snapshot(),'opt out');
          else check(record(key)?.gap===(outcome==='direct'?3:1),'schedule '+outcome);
        }
        for(let variant=0;variant<3;variant++)for(const result of ['both','first miss','second miss','two misses','leave']) {
          plan.restore({version:1,records:{[key]:{gap:3,variant,due:1}}});
          get('review-list').open=true;
          get('review-start').click();
          const image=get('review-picture');
          const alt=image.getAttribute('aria-label');
          const side=[pic.first,pic.second].indexOf(alt);
          check(side>=0 && (variant===2 || side===variant) && !!image.querySelector('svg'),'description');
          const pair=[answers[variant===2?1-side:side], evidence[side]];
          if(variant===1) pair.reverse();
          const choose=(label,right)=>{
            const options=buttons();
            check(options.length===2 && options.every(b=>b.querySelector('svg')),'icons');
            check(options.some(b=>b.textContent===label),'expected '+label);
            options.find(b=>(b.textContent===label)===right).click();
          };
          for(let n=0;n<2;n++){
            const prompt=get('review-prompt').textContent.replaceAll('\\u00a0',' ');
            check(prompt.startsWith(alt+' '),'scene before question');
            check(document.activeElement===get('review-prompt') && get('review-explain').hidden,'focus');
            check(image.getBoundingClientRect().top>=-1 && get('review-options').getBoundingClientRect().bottom<=innerHeight,'picture and targets');
            check(!get('review-feedback').textContent && document.body.scrollWidth<=innerWidth,'early feedback or overflow');
            voice.length=0;
            get('review-card').querySelector('[data-read-lesson]').click();
            const read=voice.join(' ');
            check(read.split(alt).length===2 && read.includes(prompt) && read.includes('Option 2') && !read.includes(pic.review.explain),'reading '+read);
            if((!n && ['first miss','two misses','leave'].includes(result)) || (n && ['second miss','two misses'].includes(result))){
              choose(pair[n],false);
              check(record(key).gap===1,'miss');
              if(result==='leave'||(n && result==='two misses'))break;
              check(get('review-clue').textContent.includes(pic.review.hint),'hint');
            }
            choose(pair[n],true);
            if(n===0 && ['both','second miss'].includes(result))check(record(key).due===1,'early advance');
          }
          const saved=record(key);
          check(saved.gap===(result==='both'?7:1) && (saved.variant||0)===(variant+1)%3,'rotate '+result);
          check(!Object.keys(saved).some(k=>!['gap','due','variant'].includes(k)),'data');
          if(result!=='leave')check(get('review-feedback').textContent.includes(pic.review.explain),'explanation');
          plan.restore(null);
          check(image.hidden && !image.children.length && !image.hasAttribute('aria-label') && !buttons().length,'clear');
          count++;
        }
      }
      return count;
    }""")
    assert count==90 and not errors,(count,errors)
    print('Six picture lessons, 90 delayed review paths, offline speech scripts and reset passed')
    def expand(selector):
        if not page.locator(selector).evaluate('el=>el.open'):
            page.click(selector+' summary')
    page.reload()
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    expand('#review-list')
    page.check('#review-opt-in')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.evaluate("studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.lessons[0].picture?.scene==='stream'),0)")
    page.click('#course-discuss')
    page.click('#teacher-game')
    page.click('#teacher-clue')
    page.locator('#teacher-decisions').get_by_text('Right',exact=True).click()
    saved=page.evaluate('studioReview.snapshot()')
    assert saved['records']=={'early/Science/0':dict(gap=1,due=int(today.timestamp()//86400)+1)},saved
    page.click('#stage-close')
    expand('.notebook')
    page.click('#save-progress')
    page.clock.set_fixed_time(today+timedelta(days=1))
    page.reload()
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    expand('#review-list')
    page.click('#review-start')
    assert page.is_visible('#review-picture svg') and page.is_hidden('#review-first-label')
    page.locator('#review-options').get_by_text('Right',exact=True).press('Enter')
    assert 'gravity' in page.inner_text('#review-prompt') and page.evaluate('studioReview.snapshot()')==saved
    expand('.notebook')
    page.click('#new-notebook')
    page.fill('#notebook-nickname','Moss')
    page.click('#new-notebook-form button')
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    assert page.evaluate('studioReview.snapshot()') is None and page.locator('#review-picture svg').count()==0
    expand('.notebook')
    page.select_option('#learner-notebook','')
    assert page.evaluate('studioReview.snapshot()')==saved
    expand('#review-list')
    page.click('#review-start')
    page.uncheck('#review-opt-in')
    page.reload()
    assert page.evaluate('studioReview.snapshot()') is None and not errors,errors
    print('Teacher clue, save, next-day return, keyboard, notebook switch and erasure passed')
    browser.close()
