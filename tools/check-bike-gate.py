"""Exercise the bike counter offline using keyboard input and optional axe checks."""
import argparse
from pathlib import Path
import json
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
parser.add_argument('--axe',type=Path)
parser.add_argument('--capture',type=Path)
args = parser.parse_args()
course = next(c for c in json.loads((root/'courses/pathways.json').read_text()) if c['id']=='us-ks3-computing')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce')
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    # Inspect the text supplied to the offline browser voice, without
    # assuming the test machine has an English voice installed.
    page.add_init_script('''
      window.chartSpeech = [];
      window.SpeechSynthesisUtterance = class {constructor(text) {this.text = text;}};
      speechSynthesis.getVoices = () => [{localService:true,lang:'en-US'}];
      speechSynthesis.speak = u => {chartSpeech.push(u.text);u.onend();};
      speechSynthesis.cancel = () => {};
    ''')
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    if args.axe:
        page.add_script_tag(path=str(args.axe))
    board = page.locator('#tutor-answer')
    lab = page.locator('#gate-lab')
    def pick(label):
        page.locator('#teacher-decisions, #gate-lab').get_by_role('button',name=label,exact=True).press('Enter')
    def ask(text):
        page.fill('#tutor-question',text)
        page.locator('#ask-tutor').press('Enter')
    def verify(name):
        assert page.evaluate("document.querySelector('#teacher-stage').scrollWidth<=document.querySelector('#teacher-stage').clientWidth")
        assert lab.count()==1
        if args.capture:
            page.locator('.stage-board').screenshot(path=str(args.capture/f'gate-{width}-{name}.png'))
        if args.axe:
            violations = page.evaluate("""async ()=> (await axe.run('#teacher-stage',{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])""")
            assert not violations,violations
    for width in [320,1280]:
        page.set_viewport_size(dict(width=width,height=740))
        for index,title in enumerate(['Test an arrival time','Build a gate log','Try a chart key']):
            page.evaluate('([c,i])=>studioLibrary.openCourse(c,i)',[course,index])
            page.click('#course-discuss')
            pick(title)
            before = page.evaluate('studioReview.snapshot()')
            verify('start'+str(index))
            if index==0:
                lab.get_by_label('Start').select_option('20')
                pick('Test these times')
                assert 'later' in lab.inner_text()
                lab.get_by_label('Stop before').select_option('21')
                pick('Test these times')
                ask('Yes?')
                assert 'included start' not in board.inner_text()
                ask('Yes')
                assert 'included start' in board.inner_text()
                pick('Two bikes together')
                pick('No')
                assert 'two crossings' in board.inner_text()
            elif index==1:
                pick('New crossing')
                lab.get_by_label('Message to resend').select_option('1')
                pick('Resend')
                pick('No')
                assert 'Check again' in board.inner_text() and not lab.locator('li span').count()
                pick('Yes')
                assert '4 crossings from 6 rows' in board.inner_text()
                assert lab.locator('li span').last.inner_text()=='Copy of 2'
                verify('copies')
                pick('Chart these crossings')
                ask('Yes')
                assert 'Draw 2 blocks' in board.inner_text()
                ask('What if two crossings share the same code?')
                pick('No')
                assert 'independent gate count' in board.inner_text()
            else:
                ask('3.5 blocks because I multiplied by two')
                assert 'multiplication would count' in board.inner_text()
                verify('method')
                pick('Multiply')
                assert 'Try again' in board.inner_text() and '3.5' not in board.inner_text()
                pick('Divide')
                assert 'Try the length now' in board.inner_text()
                pick('No')
                assert '3.5 blocks' in board.inner_text()
                verify('half')
                pick('Compare keys')
                assert 'different number' in lab.inner_text()
                lab.get_by_label('Bikes per block').select_option('4')
                pick('Compare keys')
                ask('3½ blocks')
                assert 'fits the first key' in board.inner_text() and '1.75' not in board.inner_text()
                ask('1 3/4 blocks')
                assert 'Your prediction fits' in board.inner_text()
                assert '1.75 blocks' in board.inner_text()
                assert lab.locator('.gate-bar').count()==2
                verify('compare')
                page.evaluate('chartSpeech.length=0')
                page.locator('#hear-tutor').press('Enter')
                readback = page.evaluate("chartSpeech.join(' ')")
                assert 'three point five blocks' in readback and 'one point seven five blocks' in readback,readback
                assert '1.75 blocks' in board.inner_text()
                ask('What about two bikes per block?')
                assert page.evaluate("studioReplyDraft('7 over 2 blocks.').request")=='Check 7/2 blocks'
                ask('7 over 2 blocks.' if width==320 else '7/2 blocks')
                assert 'new key gives 3.5 blocks' in board.inner_text()
                ask('What about one bike?')
                assert page.evaluate("studioReplyDraft('One-half of a block.').request")=='Check 0.5 blocks'
                ask('One-half of a block.')
                assert 'Draw 0.5 blocks' in board.inner_text()
            pick('Back to my question')
            assert board.inner_text()==course['lessons'][index]['try']
            assert page.evaluate('studioReview.snapshot()')==before
            pick('Check my method')
            m=course['lessons'][index]['coach']['method']
            pick(m['alternative'])
            order=page.locator('#teacher-decisions [data-spoken-choice]').all_text_contents()
            saved=page.evaluate('studioReview.snapshot()')
            ask('How many crossings for P, P, Q, P, R and Q?')
            ask('Maybe yes')
            assert '3 crossings' not in board.inner_text()
            ask('Yes')
            assert '3 crossings from 6 rows' in board.inner_text()
            ask('Back to my question')
            assert order==page.locator('#teacher-decisions [data-spoken-choice]').all_text_contents()
            assert saved==page.evaluate('studioReview.snapshot()')
            pick(m['alternative'])
            assert m['practice']['prompt'] in board.inner_text()
            ask('What if a bike arrives at 8:20?')
            page.click('#stage-close')
            assert not lab.count()
            print(width,title,flush=True)
    assert not errors,errors
    browser.close()
