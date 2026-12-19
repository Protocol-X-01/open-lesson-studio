"""Test schedule changes, notebook boundaries and three real UI recalls on a synthetic calendar."""
import argparse
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
args = parser.parse_args()
courses = json.loads((root/'courses/large-numbers.json').read_text())
today = datetime(2026,12,15,12,tzinfo=timezone.utc)
day = int(today.timestamp()//86400)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':720},timezone_id='UTC',offline=True,reduced_motion='reduce')
    page.clock.set_fixed_time(today)
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    count = page.evaluate("""({courses,day})=>{
      const get = id=>document.getElementById(id), plan = studioReview;
      const pick = label=>[...get('teacher-decisions').children].find(b=>b.textContent===label).click();
      const close = ()=>get('stage-close').click();
      let count=0;
      for (const course of courses) for (const [i,l] of course.lessons.entries()) {
        const key = course.id+'/'+i;
        const {method,transfer} = l.checkpoint;
        for (const path of ['clean','initial hint','method hint','miss','transfer miss','worked','open check','overdue']) {
          const prior = path==='overdue' ? {[key]:{due:day-2,gap:14,variant:2}} : {};
          plan.restore({version:1,records:prior});
          studioLibrary.openCourse(course,i);
          const expect = expected=>{
            const actual=plan.snapshot().records;
            if (JSON.stringify(actual)!==JSON.stringify(expected)) throw Error(key+' '+path+' '+JSON.stringify(actual));
          };
          const soon = {[key]:{gap:1,due:day+1}};
          const overdue = {[key]:{gap:1,due:day-2,variant:2}};
          if (path==='open check') get('course-check').open=true;
          get('course-discuss').click();
          if (path==='initial hint') pick('Give me a clue');
          pick('Check my method');
          if (path==='method hint') get('teacher-clue').click();
          if (path==='worked') get('teacher-example').click();
          if (path==='miss'||path==='overdue') {
            pick(method.choices.find(c=>c!==method.answer));
            expect(path==='overdue'?overdue:soon);
          }
          pick(method.answer);
          if (!['miss','overdue'].includes(path)) expect({});
          pick('Try a new example');
          if (path==='transfer miss') {
            pick(transfer.choices.find(c=>c!==transfer.answer));
            expect(soon);
          }
          pick(transfer.answer);
          expect(path==='overdue'?overdue:path==='clean'?{[key]:{gap:3,due:day+3}}:soon);
          close();
          count++;
        }
      }
      plan.restore(null);
      return count;
    }""",dict(courses=courses,day=day))
    assert count==216 and not errors,errors
    print(count,'teacher scheduling paths passed',flush=True)
    def expand(selector):
        if not page.locator(selector).evaluate('el=>el.open'):
            page.click(selector+' summary')
    def save():
        expand('.notebook')
        page.click('#save-progress')
    def records():
        return page.evaluate('studioReview.snapshot()?.records || {}')
    def choose(label):
        page.locator('#review-options').get_by_text(label,exact=True).press('Enter')
    def reload_at(offset):
        page.clock.set_fixed_time(today+timedelta(days=offset))
        page.reload()
        if page.is_visible('#welcome-skip'):
            page.click('#welcome-skip')
        expand('#review-list')
    expand('#review-list')
    page.check('#review-opt-in')
    course = courses[7]
    lesson = course['lessons'][2]
    key = course['id']+'/2'
    page.fill('#study-query',lesson['try'])
    page.click('#study-question-form button[type=submit]')
    page.locator('#study-result').get_by_text('Help me start',exact=True).click()
    page.click('#study-to-tutor')
    actions = page.locator('#teacher-decisions')
    for label in ['Check my method',lesson['checkpoint']['method']['answer'],
                  'Try a new example',lesson['checkpoint']['transfer']['answer']]:
        actions.get_by_text(label,exact=True).press('Enter')
    assert records()=={key:dict(gap=1,due=day+1)},records()
    page.click('#stage-close')
    save()
    saved = page.evaluate('localStorage.getItem("open-lesson-studio.progress.v1")')
    assert lesson['try'] not in saved and json.loads(saved)['library']['reviews']['records']==records()
    page.click('#new-notebook')
    page.fill('#notebook-nickname','Finch')
    page.click('#new-notebook-form button')
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    assert not records() and not page.is_checked('#review-opt-in')
    expand('.notebook')
    page.select_option('#learner-notebook','')
    assert records()=={key:dict(gap=1,due=day+1)}
    reload_at(0)
    assert page.is_hidden('#review-start')
    review = lesson['review']
    for offset,gap,variant,card in [(1,3,1,review),(4,1,2,review['alternate']),(5,3,0,review['extension'])]:
        reload_at(offset)
        page.click('#review-start')
        assert page.inner_text('#review-prompt')==card['prompt']
        choose(card['answer'])
        assert records()[key]['due']==day+offset
        choose(card['reasoning']['alternative' if offset==4 else 'answer'])
        if offset==4:
            assert card['reasoning']['probe'] in page.inner_text('#review-clue')
            assert not page.inner_text('#review-feedback')
            assert records()[key]==dict(due=day+offset+1,gap=1,variant=2)
            choose(card['reasoning']['answer'])
            assert 'revised your reasoning' in page.inner_text('#review-feedback')
        assert card['explanation'] in page.inner_text('#review-feedback')
        record = dict(due=day+offset+gap,gap=gap)
        if variant:
            record['variant']=variant
        assert records()=={key:record},records()
        save()
    page.click('#review-back')
    assert page.inner_text('#course-lesson-title')==lesson['title']
    expand('#review-list')
    page.uncheck('#review-opt-in')
    reload_at(8)
    assert not records() and not page.is_checked('#review-opt-in')
    assert not errors,errors
    print('Study hint, save, notebook switch, three delayed variants, wrong reasoning, revisit and erasure passed')
    browser.close()
