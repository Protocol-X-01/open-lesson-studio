"""Exercise the classroom drawings in a fresh Chromium profile, offline or via loopback."""
import argparse
from pathlib import Path
import shutil
import tempfile
from synthetic_voice import synthetic
from playwright.sync_api import sync_playwright

# Each entry checks an observable change, not just whether an SVG appeared.
cases = {
    'Maya': ('Four','Two', [
        ('aaaaa','tap, tap, rest, tap, tap.'), ('aaaaaa','tap, tap, tap, rest, tap, tap.'),
        ('aaaaa','tap, rest, tap, tap, tap.')]),
    'Daniel': ('The tree','The gate', [
        ('a','at the tree.'), ('a','at the pond.'), ('aa','at the pond.')]),
    'Anika': ('Cube size and water amount','Water temperature', [
        ('a','B is cold, stirred slowly.'), ('a','B is cold, stirred quickly.'),
        ('a','B is warm, stirred quickly.')]),
    'Robin': ('The beat continues','It disappears', [
        ('aaaa','tap, rest, tap, tap.'), ('aaaa','tap, rest, rest, tap.'),
        ('aaaaaa','tap, rest, tap, rest, rest, tap.')]),
    'Samira': ('A dark patch appears','The wall gets brighter', [
        ('a','Wall spot dark.'), ('b','Wall spot lit.'), ('ab','Wall spot dark.')]),
    'Rafael': ('It can fade from view','It must stay visible', [
        ('a','divides into smaller lines'), ('b','Fine branches'), ('b','No dark spot on the back.')]),
    'Alex': ('They match','Two quarters is longer', [
        ('abb','Top, 1 of 2 shaded. Bottom, 2 of 4 shaded.'),
        ('abbb','Top, 1 of 2 shaded. Bottom, 3 of 6 shaded.'),
        ('aaaabbbbbb','Top, 4 of 8 shaded. Bottom, 6 of 12 shaded.')]),
    'Elena': ('A pea','A full-size football', [
        ('aab','wider than the pocket opening. At the opening.'), ('ab','Inside the pocket.'),
        ('ab','Imagine a thread')])
}

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--port',type=int)
args = parser.parse_args()
url = f'http://127.0.0.1:{args.port}/' if args.port else args.page.resolve().as_uri()
with tempfile.TemporaryDirectory() as directory, sync_playwright() as pw:
    flags = []
    if args.port:
        flags = ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                 '--use-file-for-fake-audio-capture='+synthetic(url.rstrip('/'),directory,'Walk back.','Maya')]
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags)
    page = browser.new_page(viewport={'width':320,'height':740},offline=not args.port,reduced_motion='reduce')
    page.add_init_script("""window.rhythmStarts = [];
        const resume = AudioContext.prototype.resume;
        AudioContext.prototype.resume = function () {
          if (window.blockRhythmAudio) return new Promise(() => {});
          if (window.delayRhythmAudio) {
            return resume.call(this).then(() => new Promise(resolve => setTimeout(resolve, 450)));
          }
          return resume.call(this);
        };
        const createOscillator = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function () {
          const tone = createOscillator.call(this);
          const start = tone.start.bind(tone);
          tone.start = time => {
            window.rhythmStarts.push(time);
            start(time);
          };
          return tone;
        };""")
    errors, posts, speech = [], [], []
    page.on('dialog',lambda d:d.accept())
    page.on('pageerror',lambda e:errors.append(str(e)))
    languages = []
    def observe(req):
        if req.url.endswith('/api/speech/speak'):
            speech.append(req.post_data_json)
        elif req.url.endswith('/api/speech/transcribe'):
            languages.append(req.headers.get('content-language'))
        elif req.method=='POST':
            posts.append(req.url)
    page.on('request',observe)
    page.goto(url+'#meet-teachers')
    page.click('#welcome-skip')
    board = page.locator('#puzzle-board')
    observation = page.locator('#puzzle-observation')
    choices = page.locator('#teacher-decisions')
    def ask(value):
        page.fill('#tutor-question',value)
        page.click('#ask-tutor')
        assert not page.input_value('#tutor-question')
    def act(which):
        page.locator('#puzzle-'+which).press('Enter')
    def clear():
        assert board.is_hidden() and not observation.text_content()
        assert not page.locator('#puzzle-sketch svg').count()
    for name,(right,wrong,tasks) in cases.items():
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{name}"]')
        clear()
        for index,(actions,expected) in enumerate(tasks):
            page.click('#teacher-game')
            if index:
                choices.get_by_text(right,exact=True).click()
                clear()
                choices.get_by_text('Test my idea' if index==2 else 'Try the next puzzle').click()
            answers = choices.all_inner_texts()
            assert not board.evaluate('e=>e.open') and name in page.inner_text('#puzzle-tool')
            if index==0:
                ask('Show me.')
            else:
                act('tool')
            initial = observation.inner_text()
            assert expected not in initial, (name,index,initial)
            before = page.inner_html('#puzzle-sketch')
            if name == 'Robin' and index < 2:
                reply = page.inner_text('#tutor-answer')
                page.evaluate('rhythmStarts.length = 0')
                ask('Play the rhythm.')
                assert page.inner_text('#play-rhythm') == 'Stop rhythm'
                offsets = [0,.96,1.44] if index == 0 else [0,1.44]
                page.wait_for_function('length => rhythmStarts.length === length',arg=len(offsets))
                times = page.evaluate('rhythmStarts')
                assert [round(t - times[0],2) for t in times] == offsets, times
                ask('Stop rhythm.')
                assert page.inner_text('#play-rhythm') == 'Play rhythm'
                assert 'Rhythm stopped.' in page.inner_text('#puzzle-rhythm-status')
                assert page.inner_text('#tutor-answer') == reply
                assert choices.all_inner_texts() == answers
                assert observation.inner_text() == initial
                assert page.inner_html('#puzzle-sketch') == before
            if name == 'Robin' and index == 2:
                assert page.locator('#beat-pattern span').all_inner_texts() == [
                    '1 Tap', '2 Rest', '3 Tap', '4 Rest', '5 Rest', '6 Tap']
                spoken = ('Beats in order. Beat 1, tap. Beat 2, rest. Beat 3, tap. '
                          'Beat 4, rest. Beat 5, rest. Beat 6, tap.')
                assert page.get_by_role('group', name=spoken, exact=True).count() == 1
                page.evaluate("""() => {
                  window.beatsSeen = [];
                  window.sketchBeats = [];
                  new MutationObserver(records => {
                    for (const {target} of records) {
                      if (!target.hasAttribute('aria-current')) continue;
                      beatsSeen.push(target.textContent);
                      const cells = [...document.querySelectorAll('#puzzle-sketch rect')];
                      sketchBeats.push(cells.findIndex(cell => cell.getAttribute('fill') === '#ffcc68') + 1);
                    }
                  }).observe(document.querySelector('#beat-pattern'), {
                    attributes: true, subtree: true, attributeFilter: ['aria-current']
                  });
                }""")
                board_play = page.locator('#puzzle-play-rhythm')
                page.evaluate('window.delayRhythmAudio = true; rhythmStarts.length = 0')
                board_play.click()
                assert page.inner_text('#play-rhythm') == board_play.inner_text() == 'Stop rhythm'
                page.wait_for_function('rhythmStarts.length === 3')
                times = page.evaluate('rhythmStarts')
                assert [round(t - times[0],2) for t in times] == [0,.96,2.4], times
                page.wait_for_function("document.querySelector('#play-rhythm').textContent === 'Play rhythm'")
                assert page.evaluate('beatsSeen') == [
                    '1 Tap', '2 Rest', '3 Tap', '4 Rest', '5 Rest', '6 Tap']
                assert page.evaluate('sketchBeats') == [1,2,3,4,5,6]
                assert 'Rhythm finished.' in page.inner_text('#puzzle-rhythm-status')
                assert not page.locator('#beat-pattern [aria-current]').count()
                assert initial == observation.inner_text()
                assert before == page.inner_html('#puzzle-sketch')
                assert page.get_by_role('group', name=spoken, exact=True).count() == 1
                page.locator('#play-rhythm').press('Enter')
                page.locator('#play-rhythm').press('Enter')
                page.evaluate('window.delayRhythmAudio = false; rhythmStarts.length = 0')
                page.locator('#play-rhythm').press('Enter')
                page.wait_for_selector('#beat-pattern [aria-current]')
                page.locator('#play-rhythm').press('Enter')
                assert not page.locator('#beat-pattern [aria-current]').count()
                page.evaluate('rhythmStarts.length = 0')
                act('a')
                page.wait_for_function('rhythmStarts.length === 1')
                act('a')
                assert 'Beat 2 of 6. So far, tap, rest.' in observation.inner_text()
                assert page.evaluate('rhythmStarts.length') == 1
                act('a')
                page.wait_for_function('rhythmStarts.length === 2')
                manual_drawing = page.inner_html('#puzzle-sketch')
                manual_observation = observation.inner_text()
                page.evaluate("""() => {
                  blockRhythmAudio = true;
                  rhythmStarts.length = beatsSeen.length = sketchBeats.length = 0;
                }""")
                board_play.press('Enter')
                fallback = 'Sound is unavailable. Follow the highlighted taps and rests.'
                page.wait_for_function("(message) => document.querySelector('#puzzle-rhythm-status').textContent === message",arg=fallback)
                page.wait_for_function("window.beatsSeen.length === 6")
                page.wait_for_function("document.querySelector('#puzzle-play-rhythm').textContent === 'Play rhythm'")
                assert page.evaluate('rhythmStarts') == []
                assert page.evaluate('sketchBeats') == [1,2,3,4,5,6]
                assert 'Visual rhythm finished.' in page.inner_text('#puzzle-rhythm-status')
                assert page.inner_html('#puzzle-sketch') == manual_drawing
                assert observation.inner_text() == manual_observation
                page.evaluate('window.blockRhythmAudio = false')
                act('reset')
            if args.port and name=='Daniel' and index==0:
                page.click('[data-speak-answer=tutor]')
                page.click('#mic-start')
                page.wait_for_timeout(3600)
                page.click('#mic-finish')
                page.wait_for_selector('#spoken-use',timeout=90000)
                draft = page.input_value('#spoken-draft')
                print('Synthetic map command',draft,flush=True)
                assert draft.lower().strip(' .!?')=='walk back' and languages==['en']
                page.click('#spoken-use')
                assert page.input_value('#tutor-question')==draft and observation.inner_text()==initial
                page.click('#ask-tutor')
            else:
                for action in actions:
                    act(action)
            changed = observation.inner_text()
            assert expected in changed, (name,index,changed)
            assert before != page.inner_html('#puzzle-sketch')
            drawing = page.inner_html('#puzzle-sketch')
            for label in ['Why?', 'Another example']:
                assert page.inner_text('#puzzle-why') == label
                page.press('#puzzle-why','Enter')
                assert observation.inner_text() == changed and board.evaluate('e=>e.open')
                assert drawing == page.inner_html('#puzzle-sketch')
                assert choices.all_inner_texts() == answers
            assert choices.all_inner_texts()==answers
            assert page.locator('#teacher-stage').get_attribute('data-puzzle')!='result'
            if name=='Alex':
                widths = page.eval_on_selector_all('#puzzle-sketch rect', '''rects=>[24,83].map(y=>rects.filter(r=>
                  +r.getAttribute('y')===y && r.getAttribute('fill')!=='#fffdf3').reduce((n,r)=>n+ +r.getAttribute('width'),0))''')
                assert widths == ([88,132] if index==2 else [132,132]),widths
            if name=='Samira' and index==2:
                act('a')
                assert 'Wall spot lit.' in observation.inner_text()
                act('a')
            if index==0:
                act('return')
                assert page.locator('#teacher-decisions button:focus').count()==1
                choices.get_by_text(wrong,exact=True).click()
                assert observation.inner_text()==changed and board.evaluate('e=>e.open')
                assert choices.all_inner_texts()==answers
                page.click('#teacher-clue')
                assert observation.inner_text()==changed
                if args.port and name=='Daniel':
                    page.click('#puzzle-read')
                    page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('Finished reading')",timeout=90000)
                    assert [r['text'] for r in speech]==[page.inner_text('#puzzle-guide'),changed],speech
                    assert all(r['teacher']=='Daniel' for r in speech)
                ask('Reset drawing.')
                assert initial==observation.inner_text()
                ask(page.inner_text('#puzzle-'+actions[0]))
                assert initial!=observation.inner_text()
            act('reset')
            assert initial==observation.inner_text()
            page.evaluate("document.documentElement.style.fontSize='200%'")
            assert page.evaluate('''()=> document.body.scrollWidth<=innerWidth &&
              [...document.querySelectorAll('#puzzle-board, #puzzle-board button, #puzzle-tool')].every(e=>
                e.scrollWidth<=e.clientWidth+1 && e.getBoundingClientRect().right<=innerWidth)'''),name
            page.evaluate("document.documentElement.style.fontSize=''")
        page.click('#leave-puzzle')
        clear()
        print(name,'passed both rounds and the new prediction',flush=True)
    page.click('#teacher-game')
    act('tool')
    act('a')
    page.keyboard.press('Escape')
    clear()
    if not args.port:
        page.click('#choose-teacher')
        page.click('#teachers [data-teacher="Maya"]')
        page.click('#teacher-game')
        ask('Four')
        ask('Next puzzle')
        ask('3.5 feet in inches')
        assert '42 inches' in page.inner_text('#tutor-answer')
        clear()
        page.click('#stage-close')
        page.click('.notebook summary')
        page.click('#new-notebook')
        page.fill('#notebook-nickname','Sky')
        page.click('#new-notebook-form button')
        page.click('#welcome-skip')
        key = page.input_value('#learner-notebook')
        assert key
        page.click('#open-teacher-stage')
        page.click('#teacher-game')
        act('tool')
        initial = observation.inner_text()
        act('a')
        assert initial!=observation.inner_text()
        page.click('#save-progress')
        page.select_option('#learner-notebook','')
        clear()
        if page.is_visible('#welcome-skip'):
            page.click('#welcome-skip')
        page.select_option('#learner-notebook',key)
        if page.is_visible('#welcome-skip'):
            page.click('#welcome-skip')
        if page.is_hidden('#teacher-stage'):
            page.click('#open-teacher-stage')
        page.click('#teacher-game')
        act('tool')
        assert initial==observation.inner_text()
        print('Saved notebook switch cleared the drawing')
    assert not errors and not posts,(errors,posts)
    browser.close()
