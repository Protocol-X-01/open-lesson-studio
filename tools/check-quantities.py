"""Exercise visible quantity questions in Chromium, optionally against the local server."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()
targets = [args.page.resolve().as_uri()]
if args.port:
    targets.append(f'http://127.0.0.1:{args.port}/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for url in targets:
        page = browser.new_page(viewport={'width':320,'height':760},reduced_motion='reduce')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(url)
        page.click('#welcome-skip')
        for question,answer in [('0.7 minus 0.55','0.15'),('3.5 feet to inches','42 inches'),
                                ('250 cm to m²','not possible'),('5 + 3 × 4','17')]:
            page.fill('#study-query',question)
            page.click('#study-question-form button[type=submit]')
            expect(page.locator('#study-result h3')).to_contain_text(answer)
        page.fill('#study-query','Why?')
        page.click('#study-question-form button[type=submit]')
        expect(page.locator('#study-result')).to_contain_text('3 × 4 = 12')
        page.click('#talk-teacher')
        if url.startswith('http:'):
            expect(page.locator('#tutor-status')).to_contain_text('Local model detected')
        board = page.locator('#tutor-answer')
        status = page.locator('#tutor-status')
        decisions = page.locator('#teacher-decisions')
        composer = page.locator('#tutor-question')
        review = page.evaluate('JSON.stringify(studioReview.snapshot())')
        def ask(question, expected):
            page.fill('#tutor-question',question)
            page.press('#ask-tutor','Enter')
            expect(board).to_contain_text(expected)
            expect(page.locator('#teacher-reply')).to_be_focused()
            assert page.evaluate('document.body.scrollWidth <= innerWidth')
        def hesitate(draft):
            composer.fill(draft)
            page.press('#ask-tutor','Enter')
            expect(status).to_contain_text('Share one result when you’re ready.')
            expect(composer).to_have_value(draft)
            expect(composer).to_be_focused()
            expect(composer).to_have_attribute('aria-describedby','tutor-status')
        ask('0.25 m² in cm²','2500 cm²')
        decisions.get_by_text('Try a similar calculation').click()
        expect(board).to_contain_text('2.25 m² in cm²')
        options = decisions.get_by_role('button').all_inner_texts()
        for draft in ['22500 cm²?', 'I think it is 22500 cm²', 'What is 22500 cm²?',
                      'What is 22500 cm²',
                      '22500 cm² or 2500 cm²']:
            hesitate(draft)
            preview = page.evaluate('draft=>studioReplyDraft(draft)',draft)
            assert 'tentative' in preview['practiceDraft']
            expect(board).to_contain_text('2.25 m² in cm²')
            assert '22500' not in board.inner_text()
            assert decisions.get_by_role('button').all_inner_texts() == options
        ask('Why?', 'both edges')
        assert '22500' not in board.inner_text()
        ask('22500 cm','Give your answer in cm²')
        ask('225 cm²','both edges')
        assert '22500' not in board.inner_text()
        ask('22500 square centimeters','22500 cm²')
        expect(page.locator('#stage-board-label')).to_contain_text('Your result matches')
        decisions.get_by_text('Ask another question').click()
        ask('Give me a hint: what is 12 + 3?','matching place values')
        assert '15' not in board.inner_text()
        page.select_option('#tutor-mode','hint')
        ask('12.5% of 96','per hundred')
        assert '12' not in board.inner_text()
        page.select_option('#tutor-mode','challenge')
        ask('2 ÷ 6','4 ÷ 6')
        hesitate('8/12?')
        assert '2/3' not in board.inner_text()
        ask('8/12','2/3')
        expect(composer).not_to_have_attribute('aria-describedby','tutor-status')
        expect(status).not_to_contain_text('Share one result')
        decisions.get_by_text('Try another').click()
        page.click('#teacher-clue')
        assert '=' not in board.inner_text()
        ask('Show the working','6 ÷ 6 = 1')
        page.keyboard.press('Escape')
        assert page.evaluate('JSON.stringify(studioReview.snapshot())') == review
        assert not page.inner_text('#tutor-answer') and not errors, errors
        print(url.split(':')[0], 'search, inverse, tentative drafts, unit retry, equivalent fraction, hint and reset passed')
        page.close()
    browser.close()
