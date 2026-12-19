"""Check offline teacher practice and keyboard reach at phone widths."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--measure', action='store_true')
args = parser.parse_args()
courses = json.loads((root/'courses/pathways.json').read_text())
scan = next(c for c in courses if c['id'] == 'us-ks3-computing')
bounds = """() => {
    const box = selector => document.querySelector(selector).getBoundingClientRect();
    const top = box('.stage-board').top, input = box('#tutor-question');
    const ask = box('#ask-tutor'), h = visualViewport.height;
    return {top, end:ask.bottom, input:input.top, fits:ask.bottom-top<=h,
      visible:top>=-0.5 && ask.bottom<=h+.5, focus:document.activeElement.id,
      usable:input.top>=0 && ask.bottom<=h && ask.height>=44,
      overflow:document.documentElement.scrollWidth>innerWidth};
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    errors = []
    for width,height,scale in [(411,840,100),(393,780,100),(360,740,100),
                               (320,640,100),(320,480,100),(320,640,200)]:
        page = browser.new_page(viewport=dict(width=width,height=height),is_mobile=True,
                                has_touch=True,offline=True,reduced_motion='reduce')
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(args.page.resolve().as_uri())
        page.add_style_tag(content='html {overflow-anchor:none;font-size:%d%% !important}' % scale)
        page.click('#welcome-skip')
        assert page.evaluate('()=>parseFloat(getComputedStyle(document.documentElement).fontSize)')==16*scale/100
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('c=>window.studioLibrary.openCourse(c,1)',scan)
        page.click('#course-claim')
        for label in ['Check the event codes before dropping a row','Two crossings',
                      'The minute repeats','The minute repeats','Yes, the times match','Yes, the times match']:
            page.locator('#teacher-decisions').get_by_text(label,exact=True).click()
        def measure():
            page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
            return page.evaluate(bounds)
        prompt = measure()
        page.focus('#tutor-question')
        page.keyboard.type('no')
        page.set_viewport_size(dict(width=width,height=360))
        typing = measure()
        page.keyboard.press('Tab')
        submit = measure()
        print(width,height,scale,prompt,'typing',typing['usable'],'submit',submit['focus'],submit['end'])
        assert submit['focus']=='ask-tutor'
        page.keyboard.press('Enter')
        assert 'Which detail links' in page.inner_text('#teacher-reply')
        assert measure()['focus']=='teacher-reply'
        if not args.measure:
            assert prompt['focus']=='teacher-reply' and not prompt['overflow']
            assert prompt['visible'] if prompt['fits'] else 0<=prompt['top']<50
            assert typing['usable'] and submit['usable']
        if width == 411:
            page.set_viewport_size(dict(width=width,height=height))
            page.click('#stage-close')
            results = page.evaluate("""async courses => {
              const measure = """ + bounds + """;
              const get = id => document.getElementById(id);
              const pick = label => [...get('teacher-decisions').children]
                .find(button=>button.textContent===label).click();
              const rows = [];
              for (const course of courses) for (const [i,lesson] of course.lessons.entries()) {
                window.studioLibrary.openCourse(course,i);
                get('course-discuss').click();
                pick('Check my method');
                const method = lesson.coach.method;
                for (const step of [method,method.practice]) {
                  pick(step.alternative);
                  pick(step.alternative);
                }
                await new Promise(requestAnimationFrame);
                if (!get('tutor-answer').textContent.includes(method.practice.rethink))
                  throw Error(lesson.title);
                rows.push({title:lesson.title,...measure()});
                get('stage-close').click();
              }
              return rows;
            }""",courses)
            print('Second clues',len(results),'fit',sum(r['fits'] for r in results),
                  'visible',sum(r['visible'] for r in results))
            assert len(results)==72
            if not args.measure:
                for row in results:
                    assert not row['overflow'] and row['focus']=='teacher-reply', row
                    assert (row['visible'] if row['fits'] else 0<=row['top']<50), row
        page.close()
    assert not errors, errors
    browser.close()
