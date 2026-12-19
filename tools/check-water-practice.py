"""Verify the shared water course from a legacy notebook and offline teacher dialogue."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
args = parser.parse_args()
course = next(c for c in json.loads((root/'courses/stem.json').read_text()) if c.get('id')=='ks2/Science')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},offline=True,reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.select_option('#course-stage','ks2')
    page.select_option('#course-subject','Science')
    page.select_option('#course-picker','ks2/Science')
    assert page.inner_text('#course-title') == course['title']
    page.evaluate("""course=>{
      const get=id=>document.getElementById(id);
      const say=input=>{get('tutor-question').value=input;get('tutor-form').requestSubmit()};
      const text=()=>get('tutor-answer').textContent;
      const pick=label=>{
        const b=[...get('teacher-decisions').querySelectorAll('button')].find(el=>el.textContent===label);
        if(!b)throw Error('Missing '+label+' in '+get('teacher-decisions').textContent);
        b.click();
      };
      const check=(ok,message)=>{if(!ok)throw Error(message+' '+text())};
      const plan=()=>studioReview.snapshot()?.records;
      for(const [i,lesson] of course.lessons.entries()){
        const key='ks2/Science/'+i;
        for(const mode of ['off','independent','wrong reason','wrong answer']){
          studioLibrary.restore({stage:'ks2',subject:'Science',course:'ks2/Science',
            steps:{'ks2/Science':i},done:{'ks2/Science':3},notes:{[key]:'test note'},
            reviews:mode==='off'?undefined:{version:1,records:{}}});
          check(get('course-lesson-title').textContent===lesson.title,'legacy step');
          check(get('course-response').value==='test note','legacy note');
          check(studioLibrary.snapshot().done['ks2/Science']===3,'completion');
          get('course-discuss').click();
          pick('Check my method');
          for(const phase of ['method','transfer']){
            const q=lesson.checkpoint[phase];
            const why=q.reasoning;
            check(text().includes(q.prompt)&&!text().includes(q.reason),'opening');
            check(studioReplyPreview('first')===q.choices[0],'voice order');
            if(mode==='wrong answer'){
              pick(q.choices.find(x=>x!==q.answer));
              check(text().includes(q.retry)&&!text().includes(q.reason),'first miss');
              check(plan()[key]?.gap===1,'early supported review');
            }
            if(mode==='wrong reason'){
              say(q.answer+' because '+why.misconception);
              check(text().includes(why.probe)&&!text().includes(q.reason),'reason probe');
              check(plan()[key]?.gap===1,'supported reasoning');
              say(why.paraphrase);
            }else{
              pick(q.answer);
              check(text().includes('Which reason supports it')&&!text().includes(q.reason),'bare answer');
              if(mode==='independent')check(!plan()[key],'early credit');
              pick(why.idea);
            }
            check(text()===q.reason,'explanation');
            check(document.body.scrollWidth<=innerWidth,'overflow');
            if(phase==='method')pick('Try a new example');
          }
          if(mode==='off')check(plan()===undefined,'review enabled without request');
          else{
            check(Object.keys(plan()).join()===key,'other course changed');
            check(plan()[key].gap===(mode==='independent'?3:1),'unexpected interval');
          }
          pick('Compare my working');
          check(text()===lesson.check,'original explanation');
          get('stage-close').click();
        }
      }
    }""",course)
    assert not errors,errors
    print('Water course passed legacy restore, method and transfer reasoning, supported retry and opt-in scheduling.')
    browser.close()
