"""Measure whether the first correct answer earns a review interval before reasoning."""
import argparse
from pathlib import Path
import json
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--measure', action='store_true')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':720}, offline=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    counts = page.evaluate("""async ({courses,measure}) => {
      const get = id => document.getElementById(id);
      const plan = window.studioReview;
      const counts = {lessons:0, courseEarly:0, teacherEarly:0, wrongChallenge:0, revised:0};
      for (const course of courses) for (const [step,lesson] of course.lessons.entries()) {
        const key = course.id+'/'+step, c = lesson.coach, m = c.method;
        const check = (ok,msg) => { if (!ok) throw Error(key+' '+msg); };
        const record = () => plan.snapshot().records[key];
        const start = () => {
          plan.restore({version:1,records:{}});
          window.studioLibrary.openCourse(course,step);
        };
        const pick = text => [...get('coach-choices').children].find(b=>b.textContent===text).click();
        const ask = async text => {
          get('tutor-question').value = text;
          get('tutor-form').requestSubmit();
          await Promise.resolve();
        };
        start();
        pick(c.answer);
        counts.lessons++;
        if (record()) counts.courseEarly++;
        if (!measure) {
          check(!record() && get('transfer').hidden,'premature credit');
          check(get('coach-line').textContent.includes(m.prompt) && !get('coach-line').textContent.includes(c.reason),'prompt');
          check(document.activeElement===get('coach-line'),'focus');
          pick(m.answer);
          check(record()?.gap===3 && !get('transfer').hidden,'correct method');
          check(get('coach-line').textContent.includes(c.reason),'solution');
          start();
          pick(c.answer);
          pick(m.alternative);
          check(record()?.gap===1 && get('transfer').hidden && get('coach-line').textContent.includes(m.clue),'retry');
          pick(m.answer);
          check(record()?.gap===1 && !get('transfer').hidden,'supported');
          counts.revised++;
        }
        start();
        get('course-discuss').click();
        await ask(c.answer);
        if (record()) counts.teacherEarly++;
        if (!measure) {
          check(!record() && get('tutor-answer').textContent.includes(m.prompt),'teacher prompt');
          await ask(m.answer);
          check(record()?.gap===3 && get('tutor-answer').textContent.includes(c.reason),'teacher credit');
          await ask('Are you sure?');
          check(get('tutor-answer').textContent===c.selfCheck && record()?.gap===3,'test conclusion');
          await ask('I disagree.');
          check(get('tutor-answer').textContent===m.prompt,'reopen reasoning');
        }
        get('stage-close').click();
        start();
        get('course-discuss').click();
        const wrong=Object.keys(c.retry)[0];
        await ask(wrong);
        await ask('I disagree.');
        if (get('tutor-answer').textContent!==c.rethink[wrong]) counts.wrongChallenge++;
        get('stage-close').click();
      }
      return counts;
    }""",dict(courses=json.loads((root/'courses/pathways.json').read_text()),measure=args.measure))
    print(json.dumps(counts))
    assert not errors, errors
    if not args.measure:
        assert counts['lessons']==counts['revised']==72 and not any(counts[k] for k in ['courseEarly','teacherEarly','wrongChallenge'])
        page.select_option('#course-path','england')
        page.select_option('#course-stage','ks1')
        page.select_option('#course-subject','Mathematics')
        page.click('#course-steps button:nth-child(2)')
        buttons = page.locator('#coach-choices')
        buttons.get_by_text('15p',exact=True).press('Enter')
        assert page.locator('#coach-line:focus').count()==1
        assert buttons.get_attribute('aria-labelledby')=='coach-line'
        page.keyboard.press('Tab')
        assert buttons.locator('button:focus').count()==1
        buttons.get_by_text('The price twice',exact=True).press('Enter')
        assert page.locator('#coach-line:focus').count()==1
        page.keyboard.press('Tab')
        assert buttons.locator('button:focus').inner_text()=='The amount you handed over'
        page.keyboard.press('Enter')
        assert page.is_visible('#transfer') and page.locator('#coach-line:focus').count()==1
        print('Keyboard correction and focus passed')
    browser.close()
