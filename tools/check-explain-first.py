"""Offline typed reasoning, including speech scripts and draft isolation."""
import argparse
import json
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()
source = Path(__file__).resolve().parents[1] / 'courses'
authored = [card for path in source.glob('*.json')
            for course in json.loads(path.read_text())
            for lesson in course['lessons'] if (review := lesson.get('review'))
            for card in (review, review['alternate'], review['extension'])]
with_examples = sum('example' in card for card in authored)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce',viewport={'width':320,'height':640})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.evaluate(Path(__file__).with_name('review-audio-expectations.js').read_text())
    counts=page.evaluate("""()=>{
      const get=id=>document.getElementById(id), plan=studioReview, field=get('review-writing');
      const options=()=>[...get('review-options').children];
      const choose=text=>options().find(b=>b.textContent===text).click();
      const audio=[];
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>['en-GB','en-US'].map(lang=>({localService:true,lang})),
        cancel(){},addEventListener(){},removeEventListener(){},
        speak(utterance){audio.push(utterance.text);utterance.onend();}
      }});
      Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text;}}});
      let cards=0, paths=0, examples=0, choiceExamples=0;
      for (const course of schoolLibrary.courses) for (const [i,{review}] of course.lessons.entries()) if(review){
        const key=course.id+'/'+i;
        for(const [variant,card] of [review,review.alternate,review.extension].entries()){
          cards++;
          const example=card.example;
          if(example)for(const path of ['answer','alternative','unsure','reset','guided']){
            const check=(ok,msg)=>{if(!ok)throw Error([key,variant,path,msg].join(' '))};
            plan.restore({version:1,records:{[key]:{due:1,gap:3,variant}}});
            get('review-list').open=true;
            get('review-start').click();
            get('review-first').click();
            if(path==='guided')choose(card.alternatives[0]);
            choose(card.answer);
            field.value='private marker';
            get('review-explain').requestSubmit();
            check(!get('review-example').hidden,'missing example');
            get('review-example').click();
            const clue=get('review-clue'), saved=plan.snapshot(), row=saved.records[key];
            check(row.gap===1&&(row.variant||0)===(variant+1)%3,'support');
            check(!JSON.stringify(saved).includes('private marker'),'saved draft');
            check(document.activeElement===clue&&clue.textContent.includes(example.prompt),'example question');
            check(get('review-explain').hidden&&get('review-step').hidden&&options().length===3,'example controls');
            check(!clue.textContent.includes(example.explain)&&!get('review-feedback').textContent,'early response');
            check(document.body.scrollWidth<=innerWidth,'example overflow');
            audio.length=0;
            document.querySelector('[data-read-lesson=recall]').click();
            const lines=[clue.textContent,...options().map(b=>b.getAttribute('aria-label'))];
            check(JSON.stringify(audio)===window.expectedReviewAudio(key,lines),'example narration '+JSON.stringify(audio));
            if(path==='reset'){
              const stale=options()[0];
              plan.restore(null);
              stale.click();
              check(!field.value&&!clue.textContent&&!options().length&&!get('review-options').dataset.example,'reset');
            }else{
              const wrong=path==='alternative';
              choose(path==='unsure'?options()[2].textContent:wrong?example.alternative:example.answer);
              const response=path==='unsure'?'Let’s work it out.':wrong?example.retry:example.confirm;
              check(clue.textContent.includes(response)&&clue.textContent.includes(example.explain)&&
                    clue.textContent.includes(card.reasoning.probe),'example reply');
              check(document.activeElement===clue&&!get('review-explain').hidden&&get('review-example').hidden&&
                    field.value==='private marker'&&!options().length&&!get('review-options').dataset.example,'return');
              field.value=card.reasoning.answer;
              get('review-explain').requestSubmit();
              check(JSON.stringify(saved)===JSON.stringify(plan.snapshot())&&!field.value&&
                    get('review-feedback').textContent.includes('tomorrow'),'example double credit');
            }
            examples++;
          }
          if(example)for(const wrongFirst of [false,true]){
            const check=(ok,msg)=>{if(!ok)throw Error([key,variant,wrongFirst,msg].join(' '))};
            const clue=get('review-clue'), button=get('review-example');
            plan.restore({version:1,records:{[key]:{due:1,gap:3,variant}}});
            get('review-list').open=true;
            get('review-start').click();
            choose(card.answer);
            const original=options();
            if(wrongFirst)choose(card.reasoning.alternative);
            const before=JSON.stringify(plan.snapshot());
            check(!button.hidden&&get('review-explain').hidden,'missing choice help');
            button.click();
            const saved=plan.snapshot(), row=saved.records[key];
            check(row.gap===1&&(row.variant||0)===(variant+1)%3,'choice support');
            if(wrongFirst)check(JSON.stringify(saved)===before,'support counted twice');
            original[0].click();
            check(document.activeElement===clue&&clue.textContent.includes(example.prompt)&&
                  !get('review-feedback').textContent,'choice help interrupted');
            check(!clue.textContent.includes(example.explain),'example shown before attempt');
            choose(wrongFirst?example.alternative:example.answer);
            check(document.activeElement===clue&&clue.textContent.includes(example.explain)&&
                  clue.textContent.includes(card.reasoning.probe)&&button.hidden,'choice help reply');
            check(get('review-explain').hidden&&options().length===original.length&&
                  options().every((node,index)=>node===original[index]),'reason order changed');
            choose(card.reasoning.answer);
            check(JSON.stringify(saved)===JSON.stringify(plan.snapshot())&&
                  get('review-feedback').textContent.includes('tomorrow'),'choice example double credit');
            choiceExamples++;
          }
          for(const path of ['sound','misconception','mixed','rephrase','help','reset','guided','clue','revise','repeat','clue-reset','two-misses','reflect']){
            const why=card.reasoning, guided=['guided','two-misses'].includes(path);
            const assert=(ok,msg)=>{if(!ok)throw Error([key,variant,path,msg].join(' '))};
            const record=()=>plan.snapshot().records[key];
            plan.restore({version:1,records:{[key]:{due:1,gap:3,variant}}});
            get('review-list').open=true;
            get('review-start').click();
            assert(!get('review-first').checked,'stale checkbox');
            get('review-first').click();
            if(guided)choose(card.alternatives[0]);
            choose(card.answer);
            assert(!options().length&&document.activeElement===field&&!field.value,'premature options');
            assert(!get('review-feedback').textContent&&get('review-first-label').hidden,'early feedback');
            assert(document.body.scrollWidth<=innerWidth,'overflow');
            const before=JSON.stringify(plan.snapshot());
            const wrong=['misconception','revise','repeat','two-misses'].includes(path);
            const side=wrong?'alternative':'answer';
            const text=why.wording?.[side].at(-1)||why[side];
            field.value=['mixed','rephrase','clue','clue-reset','reflect'].includes(path)?'not '+text:path==='reset'?'private example':'Because '+text+'.';
            field.dispatchEvent(new Event('input',{bubbles:true}));
            audio.length=0;
            document.querySelector('[data-read-lesson=recall]').click();
            assert(audio.length===2&&!audio.join(' ').includes('private example'),'speech leak');
            assert(JSON.stringify(plan.snapshot())===before,'draft change');
            if(path==='reset'){
              plan.restore(null);
              assert(!field.value&&get('review-explain').hidden&&!get('review-first').checked,'reset');
            }else{
              if(path==='help')get('review-compare').click();
              else get('review-explain').requestSubmit();
              if(['mixed','rephrase','clue','clue-reset','reflect'].includes(path)){
                assert(get('review-clue').textContent.includes('couldn’t check'),'missing clarification');
                assert(field.value==='not '+text&&!options().length&&before===JSON.stringify(plan.snapshot()),'unknown graded');
                if(path==='reflect'){
                  const reflect=get('review-reflect'),clue=get('review-clue');
                  for(const label of ['Try another way','Try with a partner']){
                    assert(!reflect.hidden&&reflect.textContent===label,'reflection control');
                    reflect.click();
                    assert(document.activeElement===clue&&!clue.hidden&&clue.textContent.includes('?'),'reflection');
                    assert(!get('review-feedback').textContent&&!options().length,'reflection leak');
                    assert(field.value==='not '+text&&before===JSON.stringify(plan.snapshot()),'reflection graded');
                    audio.length=0;
                    document.querySelector('[data-read-lesson=recall]').click();
                    assert(JSON.stringify(audio)===window.expectedReviewAudio(key,[card.prompt,get('review-step').textContent,clue.textContent]),'reflection speech');
                  }
                  assert(reflect.hidden&&get('review-discuss').hidden,'stale reflection');
                }
                if(path==='mixed')get('review-compare').click();
                else if(path.startsWith('clue'))get('review-coach').click();
                else {
                  field.value=text;
                  get('review-explain').requestSubmit();
                }
              }
              if(wrong||path.startsWith('clue')){
                const clue=get('review-clue'), supported=JSON.stringify(plan.snapshot()), draft=field.value;
                assert(!get('review-explain').hidden&&draft.includes(text)&&!options().length,'lost draft');
                assert(document.activeElement===clue&&clue.textContent.includes(why.probe),'no follow-up');
                assert(!get('review-feedback').textContent&&get('review-coach').hidden,'premature finish');
                assert(record().gap===1&&(record().variant||0)===(variant+1)%3,'support not recorded');
                if(guided)assert(before===supported,'double support');
                audio.length=0;
                document.querySelector('[data-read-lesson=recall]').click();
                assert(JSON.stringify(audio)===window.expectedReviewAudio(key,[card.prompt,get('review-step').textContent,clue.textContent]),'wrong follow-up speech');
                if(path==='clue-reset'){
                  plan.restore(null);
                  assert(!field.value&&!clue.textContent&&get('review-explain').hidden,'supported draft survived');
                  paths++;
                  continue;
                }
                if(path==='misconception')get('review-compare').click();
                else {
                  if(path==='clue'){
                    get('review-explain').requestSubmit();
                    assert(clue.textContent.includes(why.probe)&&field.value===draft,'lost clue after unknown');
                  }
                  const calculationRetry = path==='repeat' && why.calculation &&
                    /\\b(?:plus|minus|times)\\b|[+×−]/.test(text);
                  if(path!=='repeat')field.value=why.answer;
                  get('review-explain').requestSubmit();
                  if(calculationRetry){
                    assert(!get('review-explain').hidden && !get('review-work').hidden &&
                      field.value===draft && clue.textContent.includes(why.probe) &&
                      !get('review-feedback').textContent,'calculation retry lost the draft or showed the answer');
                    field.value=why.answer;
                    get('review-explain').requestSubmit();
                  }
                }
                assert(supported===JSON.stringify(plan.snapshot()),'second rotation');
              }
              if(['mixed','help','misconception'].includes(path)){
                assert(field.value&&get('review-explain').hidden,'draft missing during comparison');
                assert(options().length===3&&!get('review-feedback').textContent,'early feedback');
                if(path==='misconception'){
                  assert(record().gap===1,'lost supported interval');
                }else{
                  assert(before===JSON.stringify(plan.snapshot()),'unknown graded');
                  assert(get('review-clue').hidden,'stale clue');
                }
                choose(why.answer);
              }
              assert(!field.value&&get('review-explain').hidden,'retained draft after the review');
              assert(get('review-feedback').textContent.includes(card.explanation),'worked explanation');
              assert(record().gap===(guided||wrong||path==='clue'?1:7),'interval');
              assert((record().variant||0)===(variant+1)%3,'rotation');
            }
            paths++;
          }
        }
      }
      return {cards,paths,examples,choiceExamples};
    }""")
    print(counts)
    assert counts == dict(cards=len(authored),paths=13*len(authored),
                          examples=5*with_examples,choiceExamples=2*with_examples) and not errors,(counts,errors)
    page.evaluate("studioReview.restore({version:1,records:{'england-ks2-mathematics/0':{due:1,gap:3}}})")
    page.click('#review-list summary')
    page.click('#review-start')
    page.check('#review-first')
    page.locator('#review-options').get_by_text('9:08 pm',exact=True).click()
    page.fill('#review-writing','draft marker 5173')
    page.click('.notebook summary')
    page.click('#save-progress')
    assert 'draft marker' not in page.evaluate('JSON.stringify(localStorage)')
    assert page.evaluate('JSON.parse(localStorage.getItem("open-lesson-studio.progress.v1")).library.reviews.records')=={
        'england-ks2-mathematics/0':dict(due=1,gap=3)}
    page.click('#review-coach')
    assert 'long hand' in page.inner_text('#review-clue')
    page.click('#save-progress')
    assert 'draft marker' not in page.evaluate('JSON.stringify(localStorage)')
    stored=page.evaluate('JSON.parse(localStorage.getItem("open-lesson-studio.progress.v1")).library.reviews')
    assert stored==page.evaluate('studioReview.snapshot()')
    assert stored['records']['england-ks2-mathematics/0']['gap']==1
    page.click('#new-notebook')
    page.fill('#notebook-nickname','Finch')
    page.click('#new-notebook-form button')
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    assert not page.input_value('#review-writing') and not page.is_checked('#review-first')
    assert page.evaluate('studioReview.snapshot()') is None
    assert not errors,errors
    print('Saved schedule excludes the draft and a new notebook starts clear.')
    browser.close()
