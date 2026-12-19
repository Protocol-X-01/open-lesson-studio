"""Check contextual prediction turns in both offline entry points and all teacher selections."""
import argparse
from pathlib import Path
import json
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
args = parser.parse_args()
cases = json.loads((root/'docs/evaluation/science-turns.json').read_text())
results = [json.loads(line) for line in (root/'docs/evaluation/science-retry-choices.jsonl').read_text().splitlines()]
claims = [json.loads(line) for line in (root/'docs/evaluation/science-retry-claims.jsonl').read_text().splitlines()]
reasons = [json.loads(line) for line in (root/'docs/evaluation/science-evidence-after.jsonl').read_text().splitlines()]
assert len(cases)==len(results)==len(claims)==len(reasons)==12
# Independent expected responses, in science-turns.json order.
answers = ['It gets shorter','It stays the same','Blow air over just one','It continues straight',
           'No','Pull together','Before peeling','Yes','They take the same time','In the humid room','No','Sample A']
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},offline=True,reduced_motion='reduce')
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda req:errors.append(req.url) if req.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    teachers=page.locator('#teachers [data-teacher]').evaluate_all('els=>els.map(b=>b.dataset.teacher)')
    assert len(set(teachers))==8
    def run(study):
        page.evaluate("""([cases,results,study,claims,answers,reasons])=>{
          const get=id=>document.getElementById(id);
          const box=get(study?'study-query':'tutor-question'), form=get(study?'study-question-form':'tutor-form');
          const board=get(study?'study-result':'tutor-answer');
          const actions=get(study?'study-result':'teacher-decisions');
          const ask=text=>{box.value=text;form.requestSubmit()};
          const click=label=>{
            const btn=[...actions.querySelectorAll('button')].find(b=>b.textContent===label);
            if(!btn) throw Error(label+' absent '+actions.textContent);
            btn.click();
          };
          const before=JSON.stringify(studioReview.snapshot());
          for(const [i,[question,follow,mistake,correction]] of cases.entries()){
            const check=(ok,msg)=>{if(!ok)throw Error([follow,msg,board.textContent].join(' '))};
            ask(question);
            const full=board.textContent;
            if(!study) check(studioReplyDraft('Say it simply.').request==='Say it simply','simple preview');
            ask('I don’t understand');
            check(board.textContent!==full && actions.textContent.includes('More detail'),'simpler response');
            click('More detail');
            check(board.textContent===full,'detail lost');
            click(follow);
            const prompt=board.textContent;
            if(!study){
              check(studioReplyDraft('I’m not sure.').request==='Give me a clue','uncertainty preview');
              check(studioReplyDraft('Please show me why.').request==='Show me why','solution preview');
            }
            if(study) click('Give me a clue');
            else ask('I’m not sure.');
            check(board.textContent.includes(results[i].answer),'uncertainty revealed answer');
            const retryChoices=[...actions.querySelectorAll('button')].slice(0,2).map(b=>b.textContent);
            if(!study){
              check(actions.querySelectorAll('[data-spoken-choice]').length===2,'spoken retry count');
              check(studioReplyPreview('first')===retryChoices[0]&&studioReplyPreview('second')===retryChoices[1],'retry order');
            }
            ask('first or second');
            check(board.textContent.includes(results[i].answer),'ambiguous retry advanced');
            if(!study) check(studioReplyDraft('I don’t know').request==='Test my idea','second clue preview');
            ask('I don’t know');
            check(board.textContent.includes(claims[i].answer),'missing second clue');
            ask('Can I have a hint, please?');
            const hintText=board.textContent;
            check(actions.textContent.includes('Show me why'),'lost explanation');
            if(!study){
              check(studioReplyDraft('I’m stuck').request==='Another way','teacher preview');
              ask('I’m stuck');
              check(board.textContent!==hintText&&actions.textContent.includes('Show me why'),'lost alternate');
            }
            ask('Please show me why');
            check(!actions.textContent.includes('Show me why'),'explicit solution');
            ask(question);
            click(follow);
            ask(mistake);
            check(board.textContent.includes(results[i].answer),'wrong probe');
            ask(correction);
            const solved=board.textContent;
            click('Say it simply');
            check(board.textContent!==solved && actions.textContent.includes('Test my idea'),'lost test');
            ask('More detail');
            check(board.textContent===solved,'lost prediction explanation');
            check(!actions.textContent.includes('Show me why')&&solved!==prompt,'not resolved');
            check(document.body.scrollWidth<=innerWidth,'overflow');
            ask(question);
            click(follow);
            click('Show me why');
            check(board.textContent===solved,'explanation mismatch');
            ask(question);
            click(follow);
            ask('Give me choices');
            click(retryChoices[[1,0,1,0,1,0,1,0,0,1,1,0][i]]);
            check(board.textContent===solved,'retry selection');
            if(!study){
              ask(question);
              click(follow);
              get('teacher-clue').click();
              check(board.textContent===results[i].answer,'clue left topic');
              ask(mistake);
              check(board.textContent===solved,'repeated miss');
              check(document.activeElement===get('teacher-reply'),'reply focus');
            }
            ask(question);
            click(follow);
            ask(claims[i].question);
            check(board.textContent.includes(claims[i].answer),'missing test');
            const labels=()=>[...actions.querySelectorAll('button')].slice(0,2).map(b=>b.textContent);
            const pair=labels(),right=answers[i],wrong=pair.find(label=>label!==right);
            check(pair.includes(right)&&wrong,'missing options');
            if(!study){
              check(studioReplyPreview('first')===pair[0]&&!studioReplyPreview('not first'),'speech preview');
              check(!studioReplyPreview(right+' because I guessed'),'qualified choice');
            }
            ask('first or second');
            check(board.textContent.includes(claims[i].answer),'ambiguous choice advanced');
            click(wrong);
            check(labels().join()===pair.join()&&!board.textContent.includes(claims[i].answer),'no hint');
            if(!study){
              const hint=board.textContent;
              check(studioReplyDraft('Another way.').request==='Another way','request preview');
              if(i%2) ask('Another way.');
              else click('Another way');
              check(board.textContent!==hint&&labels().join()===pair.join(),'alternate method');
              check(board.textContent===scienceReply.respond('Another way',hint,get('teacher-name').textContent.trim()).text,'wrong teacher');
              check(document.activeElement===get('teacher-reply'),'coaching focus');
              check(document.body.scrollWidth<=innerWidth,'coaching overflow');
            }
            ask(pair[0]===right?'first':'second');
            const worked=board.textContent;
            const explanation=study?board.querySelector('p').textContent:worked;
            check(!actions.textContent.includes('Show me why'),'correction');
            ask(question);
            click(follow);
            click('Test my idea');
            click('Show me why');
            check(board.textContent===worked,'different explanation');
            ask(question);
            click(follow);
            click('Test my idea');
            const reason=reasons[i];
            if(!study){
              const preview=studioReplyDraft(reason.question);
              check(!preview.choice&&preview.request==='Check my reasoning','reason preview');
            }
            ask(reason.question);
            check(board.textContent.includes(reason.answer),'missing reasoning prompt');
            const options=labels(), key=[1,0,0,1,1,0,1,0,0,1,1,0][i];
            check(options.length===2&&options.join()!==pair.join(),'old pair');
            check(document.body.scrollWidth<=innerWidth,'reason overflow');
            click(options[1-key]);
            check(board.textContent.includes(reason.answer)&&!board.textContent.includes(explanation),'solution after one miss');
            check(labels().join()===options.join(),'reason order changed');
            if(!study){
              check(studioReplyPreview('first')===options[0]&&studioReplyPreview('second')===options[1],'reason order');
              check(document.activeElement===get('teacher-reply'),'reason focus');
            }
            ask(key?'second':'first');
            check(board.textContent.includes(explanation)&&!actions.textContent.includes('Show me why'),'reason solution');
            const conclusion=board.textContent;
            ask(question);
            click(follow);
            click('Test my idea');
            click('Check my reasoning');
            click('Show me why');
            check(board.textContent===conclusion,'explicit reason solution');
            check(document.body.scrollWidth<=innerWidth,'test overflow');
            check(JSON.stringify(studioReview.snapshot())===before,'schedule changed');
          }
        }""",[cases,results,study,claims,answers,reasons])
    run(True)
    for teacher in teachers:
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        assert page.inner_text('#teacher-name').strip()==teacher
        page.click('#talk-teacher')
        run(False)
        page.click('#stage-close')
    assert not errors,errors
    print('Study questions and eight teachers passed 12 probes, corrections, requested explanations, claim tests and teacher hints.')
    browser.close()
