"""Replay stored synthetic drafts in the displayed choice order without submitting them."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
args = parser.parse_args()
courses = json.loads((root/'courses/pathways.json').read_text())
records = [json.loads(line) for line in (root/'docs/evaluation/practice-speech.jsonl').read_text().splitlines()]
requests = [json.loads(line) for line in (root/'docs/evaluation/practice-requests.jsonl').read_text().splitlines()]
assert len(requests)==len({(r['voice'],r['phrase']) for r in requests})==40
assert len({r['voice'] for r in requests})==8
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    result = page.evaluate("""([courses,records,requests])=>{
      const get = id=>document.getElementById(id);
      const decisions = get('teacher-decisions');
      const labels = ()=>[...decisions.querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent);
      const pick = text=>[...decisions.children].find(b=>b.textContent===text).click();
      const preview = window.studioReplyPreview;
      const stats = [];
      const random = Math.random;
      try {
        for(const flip of [true,false]) {
          Math.random = ()=>flip ? .1 : .9;
          const counts = {matched:0,unmatched:0,requests:0,negations:0};
          for(const c of courses) for(const [i,l] of c.lessons.entries()) {
            const coach = l.coach;
            for(const [kind,step] of Object.entries({method:coach.method,figure:coach.figureStep,prediction:coach.discussion?.prediction})) {
              if (!step) continue;
              window.studioLibrary.openCourse(c,i);
              if (kind==='prediction') {
                get('course-claim').click();
                pick(coach.discussion.test.answer);
              } else {
                get('course-discuss').click();
                pick(kind==='figure'?step.label:'Check my method');
              }
              pick(step.alternative);
              pick(step.alternative);
              const before = ()=>JSON.stringify([labels(),get('tutor-answer').textContent,window.studioReview.snapshot()]);
              const state = before();
              if(preview('first')!==labels()[0] || preview('second')!==labels()[1]) throw Error(l.title+' position');
              for(const row of records.filter(r=>r.title===l.title && r.kind===kind)) {
                const choice = preview(row.heard);
                if (choice===row.phrase) counts.matched++;
                else if (choice==='') counts.unmatched++;
                else throw Error(JSON.stringify({row,choice}));
              }
              if(state!==before()) throw Error(l.title+' preview changed the lesson');
              const inspect = (revisit) => {
                const snapshot = before();
                const action = revisit ? 'Revisit the smaller example' : 'Return to my question';
                const visible = decisions.querySelector('[data-spoken-action]')?.textContent;
                if (action!==visible) throw Error(l.title+' spoken control');
                for (const row of requests) {
                  const negative = row.phrase==='Do not revisit the smaller example';
                  if (revisit !== (negative || row.phrase==='Revisit the smaller example')) continue;
                  const draft = window.studioReplyDraft(row.heard);
                  if (draft.choice || draft.request!==(negative ? '' : row.phrase))
                    throw Error(JSON.stringify({title:l.title,row,draft}));
                  counts[negative?'negations':'requests']++;
                }
                if (snapshot!==before()) throw Error(l.title+' request preview changed the lesson');
              };
              inspect(false);
              pick(step.practice.answer);
              pick(step.alternative);
              pick(step.alternative);
              inspect(true);
              get('stage-close').click();
              if(preview('first')!==undefined) throw Error('stale preview');
            }
          }
          stats.push(counts);
        }
      } finally {Math.random=random;}
      return stats;
    }""",[courses,records,requests])
    print(result)
    assert not errors,errors
    assert result[0]==result[1]
    assert result[0]['matched']>=123 and result[0]['matched']+result[0]['unmatched']==148
    assert result[0]['requests']==80*32 and result[0]['negations']==80*8
    browser.close()
