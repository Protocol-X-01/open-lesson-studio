"""Audit the actual offline search form against every course activity."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
parser.add_argument('--baseline',action='store_true')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},offline=True,reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    result = page.evaluate("""() => {
      const get = id=>document.getElementById(id);
      const ask = input=>{
        get('study-query').value=input;
        get('study-question-form').requestSubmit();
        return get('study-result').textContent;
      };
      const rows = schoolLibrary.courses.flatMap(c=>c.lessons.map((l,i)=>({c,l,i})));
      const count = {activities:rows.length,unique:0,matched:0,firstKey:0,followKey:0,anyKey:0,secondKey:0};
      const keys = new Set(rows.map(({l})=>l.check));
      const missed = [];
      for(const {c,l,i} of rows) {
        const unique = rows.filter(row=>row.l.try.trim()===l.try.trim()).length===1;
        const first = ask(l.try.trim());
        const context = window.studyMatchContext(l.try.trim());
        if(unique) {
          count.unique++;
          if(context?.subject===studioLibrary.tutorContext(c,i).subject) count.matched++;
          else missed.push(l.title);
        }
        const follow = ask('Why?');
        const second = ask('Tell me more');
        if(first.includes(l.check)) count.firstKey++;
        if(follow.includes(l.check)) count.followKey++;
        if(second.includes(l.check)) count.secondKey++;
        if([...keys].some(k=>[first,follow,second].some(v=>v.includes(k)))) count.anyKey++;
      }
      return {count,missed:missed.slice(0,4)};
    }""")
    print(json.dumps(result),flush=True)
    assert not errors,errors[:3]
    if not args.baseline:
        counts = result['count']
        assert counts['unique'] and counts['matched']==counts['unique'] and not counts['anyKey']
        for start in range(0,counts['activities'],48):
            page.evaluate("""start=>{
              const get = id=>document.getElementById(id);
              const submit = text=>{
                get('study-query').value = text;
                get('study-question-form').requestSubmit();
              };
              const rows = schoolLibrary.courses.flatMap(c=>c.lessons.map((l,i)=>({c,l,i})));
              const before = JSON.stringify(studioReview.snapshot());
              for (const {c,l,i} of rows.slice(start,start+48)) {
                const fail = msg=>{throw Error(l.title+' / '+msg)};
                submit(l.try);
                const result = get('study-result');
                if (!result.textContent.includes(l.teach) || !result.textContent.includes(c.title)) fail('source');
                for (const [text,second] of [[l.try,false],['Why?',true]]) {
                  if(second) submit(text);
                  get('study-to-tutor').click();
                  if (!get('tutor-source').textContent.includes(l.title)) fail('teacher source');
                  get('tutor-form').requestSubmit();
                  const actual = get('tutor-answer').textContent;
                  if(actual.includes(l.check) || !actual.includes(studioWrittenReply.activityGuide(l,second))) fail(actual);
                  get('stage-close').click();
                }
                submit('Tell me more');
                if(!result.textContent.includes(studioWrittenReply.activityGuide(l,true))) fail('follow-up');
                const open = [...result.querySelectorAll('button')].find(b=>b.textContent==='Open this lesson');
                if (!open) fail('no link');
                open.click();
                if (get('course-lesson-title').textContent!==l.title ||
                    studioLibrary.tutorContext().subject!==studioLibrary.tutorContext(c,i).subject) fail('wrong link');
                if (get('course-check').open || (l.coach && !studioLibrary.usedHelp())) fail('support flag');
                if (before!==JSON.stringify(studioReview.snapshot())) fail('review changed');
              }
            }""",start)
        def search(text):
            page.fill('#study-query',text)
            page.click('#study-question-form button[type=submit]')
        result = page.locator('#study-result')
        search('Which four bit pattern represents thirteen?')
        assert 'Build a ticket code' in result.inner_text()
        result.get_by_text('Help me start',exact=True).press('Enter')
        assert page.evaluate('document.activeElement.innerText')=='Another clue'
        page.keyboard.press('Enter')
        assert page.evaluate('document.activeElement.innerText')=='Open this lesson'
        page.keyboard.press('Enter')
        assert page.inner_text('#course-lesson-title')=='Build a ticket code'
        assert page.evaluate('studioLibrary.usedHelp()')
        assert not page.locator('#course-check').evaluate('d=>d.open')
        search('How do clouds form over mountains?')
        result.get_by_text('What turns into drops?',exact=True).click()
        assert 'other gases' in result.inner_text()
        page.click('#study-to-tutor')
        page.click('#ask-tutor')
        assert 'other gases' in page.inner_text('#tutor-answer')
        page.click('#stage-close')
        search('xqzzyxqz')
        search('Why?')
        assert 'Which topic' in result.inner_text()
        page.evaluate("window.dispatchEvent(new Event('studio:notebook-change'))")
        assert not result.inner_text() and not page.input_value('#study-query')
        assert not errors,errors[:3]
        print('Teacher handoffs, keyboard clues, source opening, review state and reset passed')
    browser.close()
