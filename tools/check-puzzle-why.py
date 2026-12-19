"""Check requests for an explanation before a learner commits to an answer."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
from synthetic_voice import synthetic
from playwright.sync_api import sync_playwright

answers = {
    'Maya': ['Four', 'Five', 'Just the grouping'],
    'Daniel': ['The tree', 'The pond', 'The pond'],
    'Anika': ['Cube size and water amount', 'No', 'Water temperature'],
    'Robin': ['The beat continues', 'Two', 'Three'],
    'Samira': ['A dark patch appears', 'It disappears', 'Yes'],
    'Rafael': ['It can fade from view', 'I cannot see it beyond here', 'Look from the other side'],
    'Alex': ['They match', 'Three sixths', 'No'],
    'Elena': ['A pea', 'It is a clue', 'A thread runs through it']
}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--baseline', action='store_true')
parser.add_argument('--port',type=int,help='Run a synthetic voice follow-up on loopback instead')
args = parser.parse_args()
with sync_playwright() as pw:
    if args.port:
        origin = f'http://127.0.0.1:{args.port}'
        with tempfile.TemporaryDirectory() as directory:
            audio = synthetic(origin,directory,'Can you explain that another way?',teacher='Daniel')
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
                '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                '--use-file-for-fake-audio-capture='+audio])
            page = browser.new_page(viewport={'width':360,'height':740}, reduced_motion='reduce')
            spoken, posts = [], []
            def observe(request):
                if request.url.endswith('/api/speech/speak'):
                    spoken.append(request.post_data_json)
                elif request.method=='POST' and not request.url.endswith('/api/speech/transcribe'):
                    posts.append(request.url)
            page.on('request',observe)
            page.goto(origin+'/#meet-teachers')
            for control in ['#welcome-skip','#choose-teacher','#teachers [data-teacher=Maya]','#teacher-game']:
                page.click(control)
            choices = page.locator('#teacher-decisions button')
            original = choices.all_inner_texts()
            page.locator('#teacher-decisions').get_by_text('Two',exact=True).click()
            page.press('#puzzle-why','Enter')
            before = page.inner_text('#tutor-answer')
            assert 'A pause separates sounds' in before and choices.all_inner_texts()==original
            page.click('[data-speak-answer=tutor]')
            page.click('#mic-start')
            page.wait_for_timeout(4700)
            page.click('#mic-finish')
            page.wait_for_selector('#spoken-use',timeout=90000)
            transcript = page.input_value('#spoken-draft')
            page.click('#spoken-use')
            assert page.inner_text('#tutor-answer')==before and page.input_value('#tutor-question')==transcript
            page.click('#ask-tutor')
            reply = page.inner_text('#tutor-answer')
            assert 'I clap once' in reply and choices.all_inner_texts()==original, (transcript,reply)
            page.click('#hear-tutor')
            page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
            assert [r['text'] for r in spoken] == [' '.join(reply.split()),'First. '+original[0],'Second. '+original[1]]
            assert all(r['teacher']=='Maya' for r in spoken) and not posts
            print(json.dumps(dict(transcript=transcript,reply=reply,choices=original,voice='Maya',otherPosts=posts)))
            browser.close()
        raise SystemExit(0)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640}, reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.on('request',lambda r: errors.append(r.url) if r.method=='POST' else None)
    page.goto(args.page.resolve().as_uri()+'#meet-teachers')
    page.click('#welcome-skip')
    for name, correct in answers.items():
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{name}"]')
        page.click('#teacher-game')
        rows = page.evaluate("""([correct,baseline]) => {
          const id = key => document.getElementById(key);
          const ask = text => { id('tutor-question').value = text; id('ask-tutor').click(); };
          const board = () => id('tutor-answer').textContent;
          const options = () => [...id('teacher-decisions').children].map(b=>b.textContent);
          function pick(text) {
            const target = [...id('teacher-decisions').children].find(b=>b.textContent===text);
            if (!target) throw Error('Expected ' + text + ' in ' + options());
            target.click();
          }
          const rows = [];
          for (const round of [0,1,2]) {
            for (const step of round===2 ? [false] : [false,true]) {
              id('teacher-game').click();
              if (round) { pick(correct[0]); pick(round===1?'Try the next puzzle':'Test my idea'); }
              const goal = board();
              if (step) ask('I guessed because I am unsure');
              const question = board().split(String.fromCharCode(10)).at(-1);
              const order = options();
              const same = () => JSON.stringify(order)===JSON.stringify(options()) && board().includes(goal);
              id('teacher-clue').click();
              const hint = board();
              ask('Why?');
              const why = board(), retained = same();
              ask('Can you explain that another way?');
              const example = board();
              const alternate = same() && example!==why && example!==hint;
              const generic = /Try one of the two choices/.test(why+example);
              rows.push({round,step,retained,alternate,generic,why,example});
              if (!baseline) {
                for (const response of [why,example]) {
                  if (!response.endsWith(question)) throw Error('Wrong final question: '+response);
                  const teaching = response.slice(step ? goal.length : 0, -question.length).trim();
                  if (!teaching || order.some(choice => (' '+teaching.toLowerCase().replace(/[.,?!]/g,' ')+' ')
                      .includes(' '+choice.toLowerCase()+' '))) throw Error('Check for a disclosed choice: '+teaching);
                }
                if (document.body.scrollWidth>innerWidth) throw Error('Overflow');
                const button = id('puzzle-why');
                if (button.hidden) throw Error('Hidden explanation');
                button.click();
                if (!same() || board()!==why) throw Error('Different button response');
                button.click();
                if (!same() || board()!==example) throw Error('Different example');
                if (!step) {
                  pick(correct[round]);
                  if (!button.hidden || id('teacher-stage').dataset.puzzle!=='result') throw Error('Result');
                }
              }
            }
          }
          return rows;
        }""",[correct,args.baseline])
        for row in rows:
            print(json.dumps(dict(teacher=name,**row),ensure_ascii=False),flush=True)
            if not args.baseline:
                assert row['retained'] and row['alternate'] and not row['generic'], row
        assert not errors, errors
    browser.close()
