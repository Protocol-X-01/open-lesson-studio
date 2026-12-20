"""Exercise teacher-driven review timing and isolation in the offline classroom."""
import argparse
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
args = parser.parse_args()
courses = [course for name in ('pathways.json','energy.json','primary-physical.json','primary-foundations.json',
                               'regional-probability.json','percentage-change.json')
           for course in json.loads((root/'courses'/name).read_text())]
today = datetime(2026,12,15,12,tzinfo=timezone.utc)
day = int(today.timestamp()//86400)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':720},timezone_id='UTC',offline=True,reduced_motion='reduce')
    page.clock.set_fixed_time(today)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('dialog',lambda d: d.accept())
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    result = page.evaluate("""async ({courses,day}) => {
      const get = id => document.getElementById(id);
      const plan = window.studioReview;
      const assert = (ok,msg) => { if (!ok) throw Error(msg); };
      const pick = label => [...get('teacher-decisions').children].find(b=>b.textContent===label).click();
      const enter = async text => {
        get('tutor-question').value = text;
        get('tutor-form').requestSubmit();
        await Promise.resolve();
      };
      let methods = 0, transfers = 0;
      for (const course of courses) for (const [step,lesson] of course.lessons.entries()) {
        const key = course.id+'/'+step, coach = lesson.coach;
        const record = () => plan.snapshot().records[key];
        const check = gap => assert(record()?.gap === gap && record()?.due === day+gap,
          key+' expected '+gap+' days, got '+JSON.stringify(record()));
        const open = (records={}) => {
          plan.restore({version:1,records});
          window.studioLibrary.openCourse(course,step);
          get('course-discuss').click();
        };
        const close = () => get('stage-close').click();
        open();
        await enter(coach.answer);
        assert(!record(),key+' no interval before method');
        pick(coach.method.answer);
        check(3);
        close();
        open();
        await enter(coach.answer);
        pick(coach.method.alternative);
        check(1);
        pick(coach.method.answer);
        check(1);
        close();
        open();
        await enter(Object.keys(coach.retry)[0]);
        check(1);
        close();
        open();
        const wrong = Object.keys(coach.retry)[0];
        await enter(wrong+' because I counted twice.');
        assert(get('tutor-answer').textContent==='Try again. '+coach.retry[wrong],key+' lost specific clue');
        check(1);
        await enter('Why doesn’t that work?');
        assert(get('tutor-answer').textContent===coach.rethink[wrong],key+' lost second clue');
        await enter(coach.answer);
        pick(coach.method.answer);
        check(1);
        close();
        open();
        pick('Check my method');
        assert(!record(),key+' opening alone');
        pick(coach.method.answer);
        assert(!record(),key+' a step alone is not a result');
        pick('New problem');
        if (coach.transferMethod) {
          await enter(coach.transferAnswers[0]);
          assert(!record(),key+' a result alone is not reasoning');
          assert([...get('teacher-decisions').children].some(b=>b.textContent===coach.transferMethod.answer),
            key+' result did not open the transfer method: '+get('tutor-answer').textContent);
          pick(coach.transferMethod.answer);
          check(3);
          close();
          open({[key]:{gap:7,due:day+6}});
          pick('Check my method');
          pick(coach.method.answer);
          pick('New problem');
          await enter(coach.transferAnswers[0]);
          pick(coach.transferMethod.alternative);
          check(1);
          pick(coach.transferMethod.answer);
          check(1);
          close();
          open();
          pick('Check my method');
          pick(coach.method.answer);
          pick('New problem');
          await enter('unknown transcription');
          assert(!record(),key+' uncertain input graded');
          await enter(coach.transferAnswers[0]);
          pick(coach.transferMethod.answer);
          check(1);
          close();
          open({[key]:{gap:14,due:day+10,alternate:true}});
          pick('Check my method');
          pick(coach.method.answer);
          pick('New problem');
          await enter(coach.transferRetry[0].values[0]+' because I counted twice.');
          assert(get('tutor-answer').textContent===coach.transferRetry[0].feedback,key+' lost transfer clue');
          check(1);
          assert(record().variant===1,key+' lost rotation');
          const saved = JSON.stringify(record());
          pick('Explain it another way');
          assert(get('tutor-answer').textContent===coach.transferRetry[0].rethink,key+' lost second transfer clue');
          await enter(coach.transferRetry[1].values[0]);
          assert(get('tutor-answer').textContent===coach.transferRetry[1].feedback,key+' lost changed choice');
          await enter('Why?');
          assert(get('tutor-answer').textContent===coach.transferRetry[1].rethink,key+' wrong second explanation');
          assert(JSON.stringify(record())===saved,key+' changed review during clues');
          await enter(coach.transferAnswers[0]);
          pick(coach.transferMethod.answer);
          check(1);
          close();
          for (const revised of [false,true]) {
            open();
            pick('Check my method');
            pick(coach.method.answer);
            pick('New problem');
            const step = coach.reasoningStep;
            await enter(coach.transferAnswers[0]+' because I added everything');
            const reply = () => get('tutor-answer').textContent;
            assert(reply().endsWith(step.prompt) && !record(),key+' explanation accepted without evidence');
            const choices = () => [...get('teacher-decisions').children].slice(0,2).map(b=>b.textContent);
            const order = choices();
            await enter('What does '+coach.concept.terms[0]+' mean?');
            assert(reply().endsWith(step.prompt) && !record(),key+' lost step during word help');
            if (revised) {
              await enter(step.alternative);
              check(1);
              assert(reply().includes(step.clue) && !reply().includes(step.reason),key+' clue');
            }
            assert(order.join() === choices().join(),key+' reordered choices');
            assert(document.body.scrollWidth <= innerWidth,key+' overflow');
            await enter(order[0] === step.answer ? 'first' : 'second');
            assert(reply() === step.reason+' '+coach.transferMethod.prompt,key+' missing variation');
            if (!revised) assert(!record(),key+' first step alone advanced schedule');
            pick(coach.transferMethod.answer);
            check(revised ? 1 : 3);
          }
          transfers++;
          close();
          open();
          pick('Check my method');
          pick(coach.method.answer);
          pick('New problem');
        }
        if (coach.discussion) {
          await enter(coach.discussion.ideas[0].terms[0]);
          assert(!record(),key+' topic recognition cannot grade');
          const test = coach.discussion.test;
          const board = () => get('tutor-answer').textContent;
          const prompt = board();
          pick('Check an AI claim');
          assert(board().includes(test.claim) && !board().includes(test.reason),key+' claim or leaked answer');
          await enter('I disagree');
          assert(!record() && board().includes(test.claim) && board().includes(test.clue),key+' free opinion graded or missed');
          await enter(test.answer);
          assert(board().startsWith(test.reason),key+' missing explanation');
          check(1);
          pick('Back to our discussion');
          assert(board() === prompt,key+' lost discussion');
          close();
          open({[key]:{gap:7,due:day+6,alternate:true}});
          pick('Check my method');
          pick(coach.method.answer);
          pick('New problem');
          await enter('Check an AI claim');
          const buttons = () => [...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent);
          const order = buttons();
          assert(order.length === 2 && board().includes(test.claim),key+' missing claim choices');
          await enter(test.alternative);
          assert(board().startsWith(test.clue) && !board().includes(test.reason),key+' wrong claim clue');
          assert(order.join() === buttons().join(),key+' changed option order');
          check(1);
          await enter(order[0] === test.answer ? 'first' : 'second');
          assert(board().startsWith(test.reason) && record().variant===1,key+' missing claim feedback');
          check(1);
          pick('Back to our discussion');
          assert(board() === coach.transfer,key+' transfer not restored');
        }
        close();
        methods++;
      }
      return {methods,transfers};
    }""",dict(courses=courses,day=day))
    assert result == dict(methods=135,transfers=30),result
    print(result)
    # Exercise the visible flow in a clean browser, including opt-in, a pending
    # oral correction, saving, notebook switching and erasure across reloads.
    page = browser.new_page(viewport={'width':320,'height':720},timezone_id='UTC',offline=True,reduced_motion='reduce')
    page.clock.set_fixed_time(today)
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('dialog',lambda d: d.accept())
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    def enter(text):
        page.fill('#tutor-question',text)
        page.locator('#ask-tutor').press('Enter')
    def choose(text):
        page.locator('#teacher-decisions').get_by_text(text,exact=True).press('Enter')
    def open_money():
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.select_option('#course-path','england')
        page.select_option('#course-stage','ks1')
        page.select_option('#course-subject','Mathematics')
        page.click('#course-steps button:nth-child(2)')
        page.click('#course-discuss')
    def expand(selector):
        if not page.locator(selector).evaluate('node=>node.open'):
            page.click(selector+' summary')
    def records():
        return page.evaluate('window.studioReview.snapshot()?.records || {}')
    key = courses[0]['id']+'/1'
    question = courses[0]['lessons'][1]['coach']
    open_money()
    enter('twenty five pence')
    assert not records() and not page.inner_text('#teacher-review-note')
    page.click('#stage-close')
    expand('#review-list')
    page.check('#review-opt-in')
    open_money()
    enter('fifteen pence')
    assert not records() and not page.inner_text('#teacher-review-note')
    assert question['method']['prompt'] in page.inner_text('#tutor-answer')
    choose(question['method']['answer'])
    assert records()=={key:dict(gap=3,due=day+3)},records()
    assert '18 Dec 2026' in page.inner_text('#teacher-review-note')
    choose('Try the original problem')
    enter('fifteen pence')
    choose(question['method']['alternative'])
    assert records()=={key:dict(gap=1,due=day+1)}
    assert '16 Dec 2026' in page.inner_text('#teacher-review-note')
    choose(question['method']['answer'])
    choose('New problem')
    enter('I got 33 pens.')
    assert 'Did you mean' in page.inner_text('#tutor-answer')
    expand('.notebook')
    page.click('#save-progress')
    saved = page.evaluate('localStorage.getItem("open-lesson-studio.progress.v1")')
    assert '33 pens' not in saved and 'fifteen pence' not in saved
    assert json.loads(saved)['library']['reviews']['records']==records()
    page.click('#new-notebook')
    page.fill('#notebook-nickname','Sage')
    page.click('#new-notebook-form button')
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    assert not records() and not page.is_checked('#review-opt-in')
    assert not page.text_content('#teacher-review-note') and not page.text_content('#tutor-answer')
    assert not page.text_content('#teacher-decisions') and not page.input_value('#tutor-question')
    open_money()
    enter('yes')
    assert question['transferMethod']['prompt'] not in page.text_content('#tutor-answer')
    assert not records()
    page.click('#stage-close')
    expand('.notebook')
    page.select_option('#learner-notebook','')
    assert records()=={key:dict(gap=1,due=day+1)}
    page.clock.set_fixed_time(today+timedelta(days=1))
    page.reload()
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    expand('#review-list')
    page.click('#review-start')
    assert page.inner_text('#review-prompt')==courses[0]['lessons'][1]['review']['prompt']
    page.uncheck('#review-opt-in')
    assert 'reviews' not in page.evaluate('JSON.parse(localStorage.getItem("open-lesson-studio.progress.v1")).library')
    page.reload()
    assert not records() and not page.is_checked('#review-opt-in')
    assert not errors,errors
    print('Opt-out, typed answer, revised timing, saved schedule, pending clarification isolation, delayed question and erasure passed')
    browser.close()
