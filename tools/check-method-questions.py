"""Check tentative questions in regional teacher rounds, with reviews enabled."""
import argparse
import shutil
import tempfile
from synthetic_voice import synthetic
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--measure', action='store_true')
parser.add_argument('--speech-port', type=int, help='Also try two synthetic microphone replies on loopback')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':720}, offline=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request',lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    result = page.evaluate("""async measure => {
      const get=id=>document.getElementById(id);
      const board=()=>get('tutor-answer').textContent;
      const order=()=>[...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent);
      const pick=label=>{
        const button=[...get('teacher-decisions').children].find(b=>b.textContent===label);
        if(!button) throw Error('Missing '+label+' after '+board());
        button.click();
      };
      const submit=async text=>{
        get('tutor-question').value=text;
        get('tutor-form').requestSubmit();
        await Promise.resolve();
      };
      const snapshot=()=>JSON.stringify(studioReview.snapshot());
      const teachers=[...document.querySelectorAll('#teachers [data-teacher]')];
      const used=new Set();
      const counts={rounds:0,questions:0,selected:0,scheduleChanges:0,advanced:0,offers:0,clueSchedules:0,clues:0};
      for(const course of schoolLibrary.courses.filter(c=>c.path)) for(const [i,l] of course.lessons.entries()){
        const c=l.coach, p=c.discussion?.prediction, hunt=c.reading?.hunt;
        get('choose-teacher').click();
        teachers[counts.rounds%teachers.length].click();
        used.add(get('teacher-name').textContent.trim());
        for(const [key,step] of Object.entries({method:c.method,original:c.method,figure:c.figureStep,
          transfer:c.transferMethod,reasoning:c.reasoningStep,claim:c.discussion?.test,
          prediction:p,evidence:p?.evidence,quote:hunt,why:hunt?.why})){
          if(!step) continue;
          counts.rounds++;
          // Keep the baseline reproducible, with both option orders represented.
          Math.random=()=>counts.rounds%2 ? .1 : .9;
          const check=(ok,msg)=>{if(!ok) throw Error([course.id,i,key,msg,board()].join(' / '))};
          const probes = ['first?', 'second?', 'Maybe the first one', 'I am guessing because I lost track',
                          step.answer+' because I am not sure',step.alternative+' because I guess so','I am not sure'];
          if(['method','original','figure','transfer','reasoning'].includes(key)) probes.push('I think '+step.answer);
          for(const input of probes){
            studioReview.restore({version:1,records:{}});
            studioLibrary.openCourse(course,i);
            const claim=['prediction','evidence','claim'].includes(key);
            get(claim?'course-claim':'course-discuss').click();
            if(claim){
              if(key!=='claim') pick(c.discussion.test.answer);
              if(key==='evidence') pick(p.answer);
            } else if(key==='quote'||key==='why'){
              get('teacher-game').click();
              if(key==='why') pick(hunt.answer);
            } else if(key==='figure') pick(step.label);
            else if(key==='original') await submit(c.answer);
            else {
              pick('Check my method');
              if(key!=='method'){
                pick(c.method.answer);
                pick('New problem');
                await submit(c.transferAnswers[0]+(key==='reasoning'?' because I added everything':''));
              }
            }
            const choices=order(), before=snapshot();
            check(choices.includes(step.answer)&&choices.includes(step.alternative),'setup');
            if(!measure && step.answer.endsWith('?')){
              check(!studioReplyDraft(step.answer).choice,'quoted question graded');
              check(studioReplyPreview('I choose '+step.answer)===step.answer,'explicit quotation rejected');
            }
            const preview=studioReplyDraft(input);
            check(snapshot()===before,'preview scheduled');
            if(input==='I am not sure'){
              await submit(input);
              if(snapshot()!==before) counts.clueSchedules++;
              if(board().includes(step.clue)) counts.clues++;
              if(!measure){
                check(preview?.request==='Give me a clue' && board().includes(step.clue),'clue');
                check(snapshot()===before && choices.join('|')===order().join('|'),'premature grade');
                pick(step.answer);
                if(['original','transfer','claim'].includes(key))
                  check(studioReview.snapshot().records[course.id+'/'+i]?.gap===1,'assisted interval');
              }
              get('stage-close').click();
              continue;
            }
            counts.questions++;
            if(preview?.choice) counts.selected++;
            await submit(input);
            if(before!==snapshot()) counts.scheduleChanges++;
            if(order().join('|')!==choices.join('|')) counts.advanced++;
            if(board().includes('before you decide')) counts.offers++;
            if(!measure){
              check(!preview?.choice && (preview?.asking||preview?.uncertain),'preview '+input);
              check(before===snapshot() && order().join('|')===choices.join('|'),'changed '+input);
              check(board().includes('before you decide') && board().includes(key==='claim'?step.claim:step.prompt||step.claim),'lost task');
              check(!step.reason || !board().includes(step.reason),'revealed answer');
              check(document.documentElement.scrollWidth<=innerWidth,'overflow');
              await submit(choices[0]===step.answer?'first':'second');
              check(order().join('|')!==choices.join('|'),'definite answer ignored');
            }
            get('stage-close').click();
          }
        }
      }
      return {...counts,teachers:used.size};
    }""", args.measure)
    print(result, flush=True)
    assert not errors, errors
    expected, ordinary = page.evaluate('''() => schoolLibrary.courses.filter(course => course.path)
      .flatMap(course => course.lessons).reduce(([total,ordinary], {coach}) => {
        const prediction = coach.discussion?.prediction;
        const hunt = coach.reading?.hunt;
        const ordinaryLessonRounds = 2 * Number(Boolean(coach.method)) +
          [coach.figureStep, coach.transferMethod, coach.reasoningStep].filter(Boolean).length;
        return [total + ordinaryLessonRounds +
          [coach.discussion?.test, prediction, prediction?.evidence, hunt, hunt?.why].filter(Boolean).length,
          ordinary + ordinaryLessonRounds];
      }, [0,0])''')
    assert result['teachers'] == 8 and result['rounds'] == expected
    assert result['questions'] == 6 * expected + ordinary
    if not args.measure:
        assert result['clues'] == expected
    browser.close()
    if args.speech_port:
        origin=f'http://127.0.0.1:{args.speech_port}'
        for region,words in [('england','Maybe the first one.'),('us','I am guessing because I lost track.')]:
            with tempfile.TemporaryDirectory() as folder:
                wave=synthetic(origin,folder,words)
                browser=pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
                    '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                    '--use-file-for-fake-audio-capture='+wave])
                page=browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
                page.on('pageerror',lambda e: errors.append(str(e)))
                page.on('request',lambda r: errors.append(r.url) if r.url.endswith('/api/tutor') else None)
                page.goto(origin)
                page.click('#welcome-skip')
                page.click('a[href="#school-courses"]:not([data-stage])')
                page.evaluate('''id=>{
                  studioReview.restore({version:1,records:{}});
                  studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id===id),0);
                }''',region+'-ks1-mathematics')
                page.click('#course-discuss')
                page.locator('#teacher-decisions').get_by_text('Check my method',exact=True).press('Enter')
                def state():
                    return page.evaluate('''()=>[document.getElementById('tutor-answer').textContent,
                      [...document.querySelectorAll('#teacher-decisions button')].map(b=>b.textContent),
                      studioReview.snapshot()]''')
                before=state()
                page.click('[data-speak-answer=tutor]')
                page.click('#mic-start')
                page.wait_for_selector('#mic-finish')
                page.wait_for_timeout(5000)
                page.click('#mic-finish')
                page.wait_for_selector('#spoken-use',timeout=60000)
                raw=page.input_value('#spoken-draft')
                print(region,repr(raw),page.inner_text('#spoken-match'),flush=True)
                assert 'still deciding' in page.inner_text('#spoken-match')
                page.click('#spoken-use')
                assert page.input_value('#tutor-question')==raw and state()==before
                page.click('#ask-tutor')
                after=state()
                assert 'before you decide' in after[0] and after[1:]==before[1:]
                assert not errors,errors
                browser.close()
