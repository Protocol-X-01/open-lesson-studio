"""Exercise all three sets of offline review questions with isolated synthetic schedules."""
from datetime import datetime, timezone
from pathlib import Path
import argparse
import json
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root / 'index.html')
args = parser.parse_args()
courses = [c for path in sorted((root/'courses').glob('*.json')) for c in json.loads(path.read_text())]
cards = {f"{c['id']}/{i}": l["review"] for c in courses for i,l in enumerate(c["lessons"]) if "review" in l}

evidence = {f"{c['id']}/{i}/evidence": l["coach"]["reading"]["review"]
            for c in courses for i,l in enumerate(c["lessons"]) if l.get("readingPassage")}
assert len(evidence)==6
cards.update(evidence)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640}, reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.evaluate(Path(__file__).with_name('review-audio-expectations.js').read_text())
    # Observe the script passed to a device voice, without recording a child or
    # depending on an installed OS voice. Synthesis itself is outside this test.
    page.evaluate('''() => {
      window.spoken = [];
      const british = {localService:true, lang:'en-GB'};
      const american = {localService:true, lang:'en-US'};
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      window.speechSynthesis.getVoices = () => [{default:true,localService:false,lang:'en-GB'}, british, american];
      window.speechSynthesis.speak = part => {
        const offline = document.getElementById('review-options').dataset.course.startsWith('us-') ? american : british;
        if (part.voice !== offline) throw Error('Expected the matching offline voice');
        spoken.push(part.text);
        part.onend();
      };
      window.speechSynthesis.cancel = () => {};
    }''')
    for variant in range(3):
        for outcome in ['independent', 'wrong reason', 'retry unsure', 'unsure', 'revised', 'guided miss', 'missed']:
            count = page.evaluate("""({cards, variant, outcome}) => {
              const get = id => document.getElementById(id);
              const plan = window.studioReview;
              const records = Object.fromEntries(Object.keys(cards).map((key,i) => [key,{due:i+1,gap:3,variant}]));
              plan.restore({version:1,records});
              get('review-list').open = true;
              const choices = get('review-options');
              const clue = get('review-clue');
              const feedback = get('review-feedback');
              const start = get('review-start');
              const check = (pass, message) => { if (!pass) throw Error(message); };
              const read = () => {
                window.spoken = [];
                document.querySelector('[data-read-lesson="recall"]').click();
                return spoken;
              };
              const visible = () => [...choices.children].filter(b => !b.disabled).map(b => b.getAttribute('aria-label'));
              let count = 0;
              for (const [key, first] of Object.entries(cards)) {
                const narration = lines => window.expectedReviewAudio(key,lines);
                const card = [first,first.alternate,first.extension][variant];
                check(!start.hidden, key + ' skipped');
                start.click();
                const locale = key.startsWith('us-') ? 'en-US' : key.startsWith('england-') ? 'en-GB' : null;
                check(get('review-card').getAttribute('lang') === locale, key + ' review language');
                check(get('review-prompt').textContent === card.prompt, key + ' prompt');
                check(!feedback.textContent && !clue.textContent, key + ' stale response');
                check(JSON.stringify(read()) === narration([card.prompt,...visible()]), key + ' opening speech');
                const choose = text => [...choices.children].find(b => b.textContent === text && !b.disabled).click();
                if (['revised','guided miss','missed'].includes(outcome)) {
                  const wrong = card.alternatives[outcome==='guided miss' ? 1 : 0];
                  const before = [...choices.children].map(b=>b.textContent);
                  choose(wrong);
                  const hint = card.choiceHints?.[wrong] ?? card.hint;
                  check(document.activeElement === clue && clue.textContent.includes(hint), key + ' clue');
                  check([...choices.children].every((b,i)=>b.textContent===before[i] && b.disabled===(b.textContent===wrong)), key+' shuffled retry');
                  check(JSON.stringify(read())===narration([card.prompt,clue.textContent,...visible()]),key+' retry speech');
                  check(!feedback.textContent && start.hidden, key + ' early explanation');
                  check(choices.querySelectorAll(':enabled').length === 2, key + ' retry count');
                }
                choose(outcome === 'missed' ? card.alternatives[1] : card.answer);
                const step = get('review-step');
                if (outcome !== 'missed') {
                  const why = card.reasoning;
                  check(document.activeElement === step && step.textContent.includes(why.prompt), key + ' step');
                  check(!feedback.textContent && start.hidden && clue.hidden, key + ' premature feedback');
                  check(JSON.stringify(read()) === narration([card.prompt,step.textContent,...visible()]), key + ' step speech');
                  check(!step.textContent.includes(why.answer), key + ' leaked reason');
                  check(document.body.scrollWidth <= innerWidth, key + ' reason overflow');
                  const pending = plan.snapshot().records[key];
                  const assisted = ['revised','guided miss'].includes(outcome);
                  check(pending.gap === (assisted ? 1 : 3), key + ' premature promotion');
                  check((pending.variant||0) === (assisted ? (variant+1)%3 : variant), key + ' early rotation');
                  const order = visible().join('|');
                  choose(outcome === 'unsure' ? 'I’m not sure. Show me why.' :
                    ['wrong reason','guided miss','retry unsure'].includes(outcome) ? why.alternative : why.answer);
                  if (['wrong reason','guided miss','retry unsure'].includes(outcome)) {
                    check(!feedback.textContent && !step.hidden && start.hidden, key+' early explanation');
                    check(document.activeElement === clue && clue.textContent.includes(why.probe), key+' probe');
                    check(visible().join('|')===order, key+' changed choice order');
                    check(JSON.stringify(read()) === narration([card.prompt,step.textContent,clue.textContent,...visible()]), key+' probe speech');
                    const supported = plan.snapshot().records[key];
                    check(supported.gap===1 && (supported.variant||0)===(variant+1)%3, key+' unsupported schedule');
                    choose(outcome==='retry unsure' ? 'I’m not sure. Show me why.' :
                      outcome==='wrong reason'?why.answer:why.alternative);
                    if (outcome==='retry unsure') check(feedback.textContent.includes('work through it'),key+' explicit help');
                    check(JSON.stringify(supported)===JSON.stringify(plan.snapshot().records[key]), key+' scheduled twice');
                    check(feedback.textContent.includes('revised your reasoning')===(outcome==='wrong reason'), key+' correction');
                  }
                  check(feedback.textContent.includes(why.answer) && step.hidden, key + ' method explanation');
                  check(!feedback.textContent.includes(why.alternative), key + ' repeated distractor');
                }
                check(!choices.querySelector(':enabled') && clue.hidden, key + ' completion');
                check(document.activeElement === feedback && feedback.textContent.includes(card.explanation), key + ' reasoning');
                check(JSON.stringify(read()) === narration([card.prompt,feedback.textContent]), key + ' feedback speech');
                const saved = plan.snapshot().records[key];
                check(saved.gap === (outcome === 'independent' ? 7 : 1), key + ' interval');
                check((saved.variant||0) === (variant+1)%3, key + ' rotation');
                check(document.body.scrollWidth <= innerWidth, key + ' overflow');
                count++;
              }
              check(start.hidden, 'Unexpected repeat');
              return count;
            }""",dict(cards=cards,variant=variant,outcome=outcome))
            assert count == len(cards) and not errors, (count, errors)
            print(f"{count} questions passed for variant {variant+1} · {outcome}")
    key = 'england-ks1-mathematics/0'
    card = cards[key]
    for stage in ('independent','answer','reason','both'):
        guided = stage!='independent'
        page.evaluate('''key => window.studioReview.restore({version:1,records:{[key]:{due:1,gap:7}}})''',key)
        page.click('#review-list summary')
        page.click('#review-start')
        choices = page.locator('#review-options')
        if stage in ('answer','both'):
            choices.get_by_text(card['alternatives'][0],exact=True).click()
        choices.get_by_text(card['answer'],exact=True).click()
        assert page.is_visible('#review-step')
        if stage in ('reason','both'):
            choices.get_by_text(card['reasoning']['alternative'],exact=True).click()
            assert card['reasoning']['probe'] in page.inner_text('#review-clue')
        page.click('#review-list summary')
        page.wait_for_function("document.getElementById('review-card').hidden")
        assert not page.text_content('#review-step') and not page.text_content('#review-feedback')
        assert not page.text_content('#review-clue') and not choices.locator('button').count()
        saved = page.evaluate('window.studioReview.snapshot()')
        record = saved['records'][key]
        assert record == (dict(due=1,gap=7) if not guided else dict(due=record['due'],gap=1,variant=1))
        page.evaluate('saved => window.studioReview.restore(saved)',saved)
        page.click('#review-list summary')
        assert page.is_visible('#review-start') == (not guided)
    assert not errors, errors
    print('Read-aloud text, interruption before reasoning and guided retry restoration passed')
    # A finished card can stay on screen until its next scheduled day.
    page.clock.set_fixed_time(datetime(2027, 1, 1, 12, tzinfo=timezone.utc))
    page.evaluate('''key => {
        const due = Math.floor(Date.UTC(2027,0,1)/86400000);
        studioReview.restore({version:1,records:{[key]:{due,gap:1}}});
        document.getElementById('review-list').open = true;
    }''', key)
    page.click('#review-start')
    choices.get_by_text(card['answer'], exact=True).click()
    choices.get_by_text(card['reasoning']['answer'], exact=True).click()
    assert not page.is_visible('#review-start')
    day = (datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp() // 86400)
    due = page.evaluate('key=>studioReview.snapshot().records[key].due', key)
    assert due == day + 3
    page.clock.set_fixed_time(datetime(2027, 1, 4, 12, tzinfo=timezone.utc))
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    page.click('#review-start')
    assert page.inner_text('#review-prompt') == card['alternate']['prompt']
    assert not page.is_visible('#review-start')
    print('A completed review left open until the next due day advances to its next question.')
    browser.close()
