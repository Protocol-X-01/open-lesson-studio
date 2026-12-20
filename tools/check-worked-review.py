"""Check delayed maths reasoning in isolated Chromium classrooms."""
import argparse
from pathlib import Path
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--port', type=int, help='Also test synthetic dictation against a local speech server')
parser.add_argument('--listening-only', action='store_true', help='Simulate a missing playback pack on the local voice server')
args = parser.parse_args()
if args.listening_only and not args.port:
    parser.error('--listening-only needs --port')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320,'height':640}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    result = page.evaluate("""()=>{
      const get=id=>document.getElementById(id), plan=studioReview, field=get('review-writing');
      const submit=text=>{
        field.value=text;
        field.dispatchEvent(new Event('input',{bubbles:true}));
        get('review-explain').requestSubmit();
      };
      let count=0, sums=0;
      for(const course of schoolLibrary.courses) for(const [i,{review:r}] of course.lessons.entries()){
        if(!r) continue;
        const key=course.id+'/'+i;
        for(const [variant,card] of [r,r.alternate,r.extension].entries()){
          const task=card?.reasoning?.calculation;
          if(!task) continue;
          const check=(ok,msg)=>{if(!ok) throw Error([key,variant,msg,get('review-clue').textContent].join(' '))};
          const start=()=>{
            plan.restore({version:1,records:{[key]:{due:1,gap:3,variant}}});
            get('review-list').open=true;
            get('review-start').click();
            get('review-first').click();
            [...get('review-options').children].find(b=>b.textContent===card.answer).click();
          };
          const feedback=()=>get('review-feedback').textContent;
          const gap=()=>plan.snapshot().records[key].gap;
          for(const equation of task.equations){
            start();
            submit(equation+'?');
            check(gap()===3 && !feedback(),'question was graded');
            submit(equation);
            check(gap()===7 && feedback().includes('reasoning fits'),'missed '+equation);
            sums++;
          }
          start();
          const equation=task.equations[0], [left,right]=equation.split('=');
          for(const error of [1,2]){
            submit(left+'='+(Number(right)+error));
            check(field.value===left+'='+(Number(right)+error) && document.activeElement===get('review-clue'),'draft or focus lost');
            check(gap()===1 && !feedback() && get('review-clue').textContent.includes(task.retry),'arithmetic');
          }
          const supported=JSON.stringify(plan.snapshot()), original=field.value;
          const partial=get('review-reply'), clue=get('review-clue'), inquiry=get('review-inquiry');
          const enter=()=>{
            get('review-work').click();
            check(!partial.value && clue.textContent.includes(task.step.prompt) && document.activeElement===clue,'step entry');
          };
          const back=()=>{
            inquiry.lastElementChild.click();
            check(field.value===original && !partial.value && document.activeElement===field,'draft return');
            check(JSON.stringify(plan.snapshot())===supported && !feedback(),'step affected schedule');
          };
          const reply=value=>{
            partial.value=value;
            get('review-dialogue').requestSubmit();
            check(!feedback() && document.activeElement===clue && field.value===original,'step submission');
          };
          enter();
          partial.value='private answer';
          back();
          enter();
          inquiry.firstElementChild.click();
          check(clue.textContent.includes(task.step.explain) && !clue.textContent.includes('That step fits'),'worked example');
          back();
          enter();
          reply(task.step.answer+'?');
          check(clue.textContent.includes('Try one number'),'question graded');
          for(const [diff,direction] of [[-1,'too low'],[1,'too high']]){
            reply(String(task.step.answer+diff));
            check(clue.textContent.includes(direction) && clue.textContent.includes(task.step.hint),'step feedback');
          }
          reply(task.step.answer+' '+task.step.unit);
          check(clue.textContent.includes('That step fits') && clue.textContent.includes(task.step.bridge),'bridge');
          back();
          submit(equation);
          check(JSON.stringify(plan.snapshot())===supported && feedback().includes('revised your reasoning') &&
            feedback().includes('tomorrow'),'revision');
          count++;
        }
      }
      return [count,sums];
    }""")
    assert result == [12, 24] and not errors, (result, errors)
    print('Offline revisions and independent calculations', result, flush=True)
    browser.close()

    if args.port:
        origin = f'http://127.0.0.1:{args.port}'
        wrong = {'Nine pennies.', 'Thirteen cubes.'}
        unrelated = {'Ten panels.', 'Fourteen cubs.'}
        cases = [
            ('england-ks1-mathematics/1', '38p', 'Nine pennies.', 'Daniel', '62+38=90'),
            ('us-ks2-mathematics/0', '4 rows', 'Thirteen cubes.', 'Maya', '7+4=11'),
            ('england-ks1-mathematics/1', '38p', 'Ten panels.', 'Daniel', '62+38=90'),
            ('us-ks2-mathematics/0', '4 rows', 'Fourteen cubs.', 'Maya', '7+4=11'),
            ('england-ks1-mathematics/1', '38p', 'Sixty-two pence plus thirty-eight pence is one pound.', 'Daniel', None),
            ('us-ks2-mathematics/0', '4 rows', 'Seven times four equals twenty eight cubes.', 'Maya', None),
            ('england-ks1-mathematics/1', '38p', 'Ten pennies.', 'Daniel', '62+38=90'),
            ('us-ks2-mathematics/0', '4 rows', 'Fourteen cubes.', 'Maya', '7+4=11'),
            ('england-ks1-mathematics/1', '38p', 'I got ten.', 'Daniel', '62+38=90'),
            ('us-ks2-mathematics/0', '4 rows', 'I counted fourteen.', 'Maya', '7+4=11'),
            ('england-ks1-mathematics/1', '38p', 'Ten.', 'Daniel', '62+38=90'),
            ('us-ks2-mathematics/0', '4 rows', 'Fourteen.', 'Maya', '7+4=11')
        ]
        if args.listening_only:
            cases = [case for case in cases if case[2] in ('Ten pennies.', 'Fourteen cubes.')]
        for key, answer, text, teacher, attempt in cases:
            with tempfile.TemporaryDirectory() as folder:
                wav = synthetic(origin, folder, text, teacher=teacher)
                browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
                    '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                    '--use-file-for-fake-audio-capture='+wav])
                page = browser.new_page(viewport={'width':320,'height':640}, reduced_motion='reduce')
                page.on('pageerror', lambda e: errors.append(str(e)))
                if args.listening_only:
                    page.route('**/api/speech/status', lambda route: route.fulfill(json={'tts':False,'stt':True}))
                page.goto(origin)
                page.click('#welcome-skip')
                saved = dict(version=1,records={key:dict(due=1,gap=3)})
                page.evaluate('s=>studioReview.restore(s)', saved)
                page.click('#review-list summary')
                page.click('#review-start')
                page.check('#review-first')
                page.locator('#review-options').get_by_text(answer, exact=True).click()
                field = '#review-writing'
                if attempt:
                    page.fill(field, attempt)
                    page.click('#review-explain button[type=submit]')
                    page.click('#review-work')
                    field = '#review-reply'
                    saved = page.evaluate('studioReview.snapshot()')
                    assert saved['records'][key]['gap'] == 1
                page.click('[data-speak-answer=recall]')
                if attempt:
                    assert page.inner_text('#spoken-answer-title') == 'Speak my step'
                    assert page.inner_text('#review-clue') in page.inner_text('#spoken-question')
                    assert attempt not in page.inner_text('#spoken-question')
                page.wait_for_selector('#mic-start')
                if attempt:
                    assert 'number' in page.inner_text('#spoken-status') and 'science' not in page.inner_text('#spoken-status')
                page.click('#mic-start')
                page.wait_for_timeout(3000 if attempt else 5800)
                with page.expect_request('**/api/speech/transcribe') as req:
                    page.click('#mic-finish')
                assert req.value.headers.get('x-classroom-speech') == ('maths-step' if attempt else None)
                draft = page.locator('#spoken-draft')
                draft.wait_for(timeout=90000)
                draft_text = draft.input_value()
                print(teacher, text, '=>', draft_text, flush=True)
                choices = page.locator('#spoken-replacements button:visible')
                assert page.locator('#spoken-answer-dialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
                if choices.count():
                    assert page.locator('#spoken-comparison:focus').count()
                    assert draft_text in page.inner_text('#spoken-comparison')
                    assert page.is_hidden('#spoken-hear-both') == args.listening_only
                    page.keyboard.press('Tab')
                    target = '#spoken-draft' if args.listening_only else '#spoken-hear-both'
                    assert page.locator(target+':focus').count()
                    assert attempt and choices.count() == 1
                    alternative = choices.first
                    print('Optional', alternative.inner_text(), flush=True)
                    assert text not in unrelated
                    if not args.listening_only:
                        page.keyboard.press('Tab')
                    page.keyboard.press('Tab')
                    assert alternative.evaluate('el=>el===document.activeElement')
                    page.keyboard.press('Enter')
                    chosen = draft.input_value()
                    assert chosen != draft_text and not page.input_value(field)
                    page.get_by_text('Restore my draft',exact=True).click()
                    assert draft.input_value() == draft_text
                    alternative.click()
                    assert draft.input_value() == chosen
                    draft_text = chosen
                assert page.evaluate('studioReview.snapshot()') == saved and not page.input_value(field)
                page.click('#spoken-use')
                assert not page.text_content('#spoken-comparison') and page.is_hidden('#spoken-hear-both')
                assert page.evaluate('studioReview.snapshot()') == saved and page.input_value(field)
                page.keyboard.press('Tab')
                page.keyboard.press('Enter')
                if attempt:
                    if text in unrelated or text in wrong:
                        clue = page.inner_text('#review-clue')
                        assert 'That step fits' not in clue and page.evaluate('studioReview.snapshot()') == saved
                        if text in unrelated:
                            assert 'Try one number' in clue, clue
                        else:
                            assert 'too low' in clue, clue
                        assert not errors, errors
                        browser.close()
                        continue
                    # Never reinterpret a misheard unit as evidence of understanding.
                    if 'Try one number' in page.inner_text('#review-clue'):
                        assert text == 'I got ten.', (text, draft_text)
                        assert page.input_value(field) == draft_text and page.evaluate('studioReview.snapshot()') == saved
                        page.fill(field, text)
                        page.click('#review-dialogue button[type=submit]')
                        print('Unrecognised transcript preserved for keyboard correction', flush=True)
                    assert 'That step fits' in page.inner_text('#review-clue'), page.inner_text('#review-clue')
                    page.click('#review-inquiry button:last-child')
                    assert page.input_value('#review-writing') == attempt
                    assert page.evaluate('studioReview.snapshot()') == saved
                else:
                    assert page.evaluate('studioReview.snapshot()')['records'][key]['gap'] == 7, page.inner_text('#review-clue')
                assert not errors, errors
                browser.close()
