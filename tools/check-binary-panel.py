"""Check personal binary examples in a network-disabled classroom."""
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
course = next(c for c in json.loads((root/'courses/pathways.json').read_text()) if c['id']=='england-ks3-computing')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce')
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    if args.axe:
        page.add_script_tag(path=str(args.axe))
    board = page.locator('#tutor-answer')
    lamps = page.locator('#binary-lab .lamps button')
    def pick(text):
        page.locator('#teacher-decisions').get_by_text(text,exact=True).press('Enter')
    def ask(text):
        page.fill('#tutor-question',text)
        page.locator('#ask-tutor').press('Enter')
    def verify():
        assert page.evaluate("document.querySelector('#teacher-stage').scrollWidth<=document.querySelector('#teacher-stage').clientWidth")
        if args.axe:
            violations = page.evaluate("""async ()=> (await axe.run('#teacher-stage',{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])""")
            assert not violations,violations
    for width in [320,1280]:
        page.set_viewport_size(dict(width=width,height=740))
        for index,lesson in enumerate(course['lessons']):
            page.evaluate('([c,i])=>studioLibrary.openCourse(c,i)',[course,index])
            page.click('#course-discuss')
            pick('Try my own lights')
            assert lamps.count()==8
            verify()
            if args.capture and index==0:
                page.locator('.stage-board').screenshot(path=str(args.capture/f'panel-{width}.png'))
            lamps.first.press('Space')
            assert lamps.first.get_attribute('aria-pressed')=='true' and lamps.first.evaluate('b=>b===document.activeElement')
            assert '1101' in board.inner_text()
            page.locator('#binary-lab').get_by_text('Add the rows').press('Enter')
            assert 'Add 1101 and 1001' in board.inner_text()
            pick('Back to my question')
            assert board.inner_text()==lesson['try']
            m = lesson['coach']['method']
            pick('Check my method')
            pick(m['alternative'])
            choices = page.locator('#teacher-decisions [data-spoken-choice]')
            order = choices.all_text_contents()
            saved = page.evaluate('studioReview.snapshot()')
            ask("But if I add 1, 1, 1, 1, and 0, 0, 0, 1.")
            assert "Add 1111 and 0001" in board.inner_text()
            ask('What happens if I add 1111 and 0001?')
            assert 'carry?' in board.inner_text() and '10000' not in board.inner_text()
            assert page.evaluate("studioReplyDraft('yes?').asking")
            ask('Maybe yes')
            assert '10000' not in board.inner_text()
            ask('No')
            assert 'Check again' in board.inner_text() and '10000' not in board.inner_text()
            ask('Yes')
            assert '10000' in board.inner_text() and 'only 0000' in board.inner_text()
            verify()
            lab = page.locator('#binary-lab')
            ask('Will it overflow?')
            assert 'fifth lamp?' in board.inner_text() and not lab.locator('.sum-bit').count()
            pick('No')
            assert '10000' not in board.inner_text() and not lab.locator('.sum-bit').count()
            pick('Yes')
            assert 'eights reaches the sixteens' in board.inner_text()
            def trace(expected,overflow):
                lab.get_by_text('Trace the carry',exact=True).press('Enter')
                for i,weight in enumerate([1,2,4,8]):
                    if i:
                        page.keyboard.press('Enter')
                    assert lab.locator('[role=status]').inner_text().startswith(f'Column worth {weight}.')
                    assert ''.join(lab.locator('.sum-bit').all_text_contents())=='·'*(3-i)+expected[3-i:]
                    assert lab.locator('.sum-bit.current').count()==1
                    assert lab.locator('.sum-bit').evaluate_all(
                        "cells=>cells.every(c=>c.classList.contains('lit')===(c.textContent==='1'))")
                assert ('outside this display' in lab.locator('[role=status]').inner_text())==overflow
                assert lab.get_by_text('Trace again').evaluate('b=>b===document.activeElement')
                verify()
                if args.capture and index==0:
                    lab.screenshot(path=str(args.capture/f'trace-{width}-{overflow}.png'))
                page.keyboard.press('Enter')
                assert ''.join(lab.locator('.sum-bit').all_text_contents())=='···'+expected[-1]
            trace('0000',True)
            ask('What if row A is 0011?')
            assert 'Add 0011 and 0001' in board.inner_text() and not lab.locator('.sum-bit').count()
            pick('No')
            assert 'inside the board' in board.inner_text()
            trace('0100',False)
            lab.get_by_text('Check for a carry').press('Enter')
            assert 'send a carry?' in board.inner_text()
            lab.get_by_text('Swap the rows').press('Enter')
            assert 'Add 0001 and 0011' in board.inner_text()
            ask('Does 0011 mean the same as 11 in binary?')
            pick('Yes')
            assert 'Their values match.' in board.inner_text()
            ask('What if I change one zero zero zero to zero one one one?')
            ask('No')
            assert '1000 is eight' in board.inner_text() and 'or seven' in board.inner_text()
            ask('Back to my question')
            assert choices.all_text_contents()==order and m['prompt'] in board.inner_text()
            assert page.evaluate('studioReview.snapshot()')==saved
            pick(m['alternative'])
            assert m['practice']['prompt'] in board.inner_text()
            ask('Is 0110 bigger than 1000?')
            pick('Back to my question')
            assert m['practice']['prompt'] in board.inner_text()
            page.click('#stage-close')
            assert not page.locator('#binary-lab').count()
            print(width,lesson['title'],flush=True)
    assert not errors,errors
    browser.close()
