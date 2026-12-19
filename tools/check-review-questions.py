"""Exercise the review draft input handler offline. No microphone or transcription here."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
args = parser.parse_args()
cards = {}
for path in sorted((root/'courses').glob('*.json')):
    for course in json.loads(path.read_text()):
        for i,lesson in enumerate(course['lessons']):
            if 'review' not in lesson:
                continue
            key = f"{course['id']}/{i}"
            cards[key] = lesson['review']
            if lesson.get('readingPassage'):
                cards[key+'/evidence'] = lesson['coach']['reading']['review']

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce',offline=True)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    results = page.evaluate("""cards=>{
      const el=id=>document.getElementById(id), plan=window.studioReview;
      const draft=el('spoken-draft'), confirm=el('spoken-use'), note=el('spoken-match');
      let rounds=0, quoted=0, held=0, explicit=0;
      el('review-list').open=true;
      for(const [key,root] of Object.entries(cards)) for(const [variant,card] of [root,root.alternate,root.extension].entries()){
        plan.restore({version:1,records:{[key]:{due:1,gap:3,variant}}});
        const saved=JSON.stringify(plan.snapshot());
        el('review-start').click();
        const check=(ok,msg)=>{if(!ok) throw Error(key+' '+variant+' '+msg+' '+note.textContent)};
        check(el('review-prompt').textContent===card.prompt,'prompt');
        for(const part of ['quote','reason']){
          const choices=[...el('review-options').children];
          check(choices.length===3,'choices');
          document.querySelector('[data-speak-answer=recall]').click();
          // Supply text directly to the same input listener used for edits.
          // The offline archive leaves recording and submission unavailable.
          for(const button of choices){
            const label=button.textContent, position='option '+button.dataset.number;
            const preview=(text,valid)=>{
              draft.value=text;
              draft.dispatchEvent(new Event('input',{bubbles:true}));
              check(confirm.disabled!==valid,text);
              if(valid){
                check(note.textContent.endsWith(button.getAttribute('aria-label')),text);
                explicit++;
              }else held++;
            };
            for(const text of [position+'?',label+'?', 'I choose '+position+'？', 'Maybe '+position, 'not '+position])
              preview(text,false);
            if(label.endsWith('?')){
              quoted++;
              preview(label,false);
              preview(label.slice(0,-1),false);
              preview('I choose '+label,true);
            }
            if(key.endsWith('/evidence')){
              preview(label,false);
              preview(position,false);
              preview('I choose '+label,true);
            }
            preview('I choose '+position,true);
          }
          el('spoken-cancel').click();
          check(!draft.value && JSON.stringify(plan.snapshot())===saved,'cancel');
          if(part==='quote') choices.find(b=>b.textContent===card.answer).click();
          rounds++;
        }
      }
      return {rounds,quoted,held,explicit};
    }""",cards)
    print(results)
    assert results['rounds']==648 and results['quoted']==6 and not errors,errors
    browser.close()
