"""Check all eight teacher activities and a delayed review without a server."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

answers = {
    'Maya': ('Four', 'Five'), 'Daniel': ('The tree', 'The pond'),
    'Anika': ('Cube size and water amount', 'No'), 'Robin': ('The beat continues', 'Two'),
    'Samira': ('A dark patch appears', 'It disappears'), 'Rafael': ('It can fade from view', 'I cannot see it beyond here'),
    'Alex': ('They match', 'Three sixths'), 'Elena': ('A pea', 'It is a clue')
}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce')
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog', lambda dialog: dialog.accept())
    today = datetime(2026, 12, 15, 12, tzinfo=timezone.utc)
    page.clock.set_fixed_time(today)
    page.goto((Path(__file__).resolve().parents[1] / 'index.html').as_uri() + '#meet-teachers')
    page.click('#welcome-skip')
    choices = page.locator('#teacher-decisions')
    for name, rounds in answers.items():
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{name}"]')
        page.click('#teacher-game')
        for i, right in enumerate(rounds):
            if name in ('Maya', 'Robin'):
                page.click('#play-rhythm')
            prompt = page.inner_text('#tutor-answer')
            buttons = choices.locator('button').all_inner_texts()
            assert len(buttons) == 2 and right in buttons
            wrong = next(option for option in buttons if option != right)
            choices.get_by_text(wrong, exact=True).click()
            assert prompt in page.inner_text('#tutor-answer') != prompt
            page.click('#teacher-clue')
            page.fill('#tutor-question', '4' if right == 'Four' else right)
            page.press('#ask-tutor', 'Enter')
            assert ('Nicely reasoned' if i else 'Compare ideas') in page.text_content('#stage-board-label'), (name, right, page.text_content('#stage-board-label'), errors)
            if not i:
                choices.get_by_text('Try the next puzzle').click()
        assert page.evaluate('document.body.scrollWidth <= innerWidth')
    page.fill('#tutor-question', '9 x 4')
    page.click('#ask-tutor')
    assert '36' in page.inner_text('#tutor-answer')
    page.click('#stage-close')
    assert not page.inner_text('#tutor-answer')
    print('All eight teachers passed both rounds and offline calculation')
    page.evaluate("history.replaceState(null, '', location.pathname)")
    page.click('#review-list summary')
    assert not page.is_checked('#review-opt-in')
    page.check('#review-opt-in')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.select_option('#course-path', 'england')
    page.select_option('#course-stage', 'ks1')
    page.select_option('#course-subject', 'Mathematics')
    for answer in ['20p and 5p', '20p and 10p']:
        page.locator('#coach-choices').get_by_text(answer, exact=True).click()
    page.click('.notebook summary')
    page.click('#save-progress')
    assert page.is_hidden('#review-start')
    page.clock.set_fixed_time(today + timedelta(days=1))
    page.reload()
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    page.click('#review-list summary')
    page.click('#review-start')
    page.locator('#review-options').get_by_text('20p', exact=True).click()
    assert page.locator('#review-step:focus').count() == 1
    assert not page.inner_text('#review-feedback')
    page.keyboard.press('Tab')
    assert page.locator('#review-options button:focus').count() == 1
    page.locator('#review-options').get_by_text('Add it to both tens and the five',exact=True).press('Enter')
    assert '3 days' in page.inner_text('#review-feedback')
    page.click('.notebook summary')
    page.click('#save-progress')
    page.clock.set_fixed_time(today + timedelta(days=4))
    page.reload()
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    page.click('#review-list summary')
    page.click('#review-start')
    assert 'badge costs 35p' in page.inner_text('#review-prompt')
    page.locator('#review-options').get_by_text('Two 10p coins', exact=True).press('Enter')
    assert page.locator('#review-clue:focus').count() == 1
    assert 'Would putting another twenty pence beside the first twenty go past the price?' in page.inner_text('#review-clue')
    assert not page.inner_text('#review-feedback')
    page.keyboard.press('Tab')
    assert page.locator('#review-first:focus').count() == 1
    page.keyboard.press('Tab')
    assert page.locator('#review-options button:enabled:focus').count() == 1
    page.locator('#review-options').get_by_text('10p and 5p', exact=True).press('Enter')
    page.locator('#review-options').get_by_text('The gap from 20p to 35p', exact=True).press('Enter')
    assert 'revised' in page.inner_text('#review-feedback')
    assert 'tomorrow' in page.inner_text('#review-feedback')
    assert page.is_hidden('#review-start')
    page.click('.notebook summary')
    page.click('#save-progress')
    page.clock.set_fixed_time(today + timedelta(days=5))
    page.reload()
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    page.click('#review-list summary')
    page.click('#review-start')
    assert 'paintbrush' in page.inner_text('#review-prompt')
    for choice in ['50p, 5p and 5p', 'Fill the gap from 50p to 60p']:
        page.locator('#review-options').get_by_text(choice, exact=True).press('Enter')
    assert '3 days' in page.inner_text('#review-feedback')
    page.click('.notebook summary')
    page.click('#save-progress')
    page.clock.set_fixed_time(today + timedelta(days=8))
    page.reload()
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    page.click('#review-list summary')
    page.click('#review-start')
    assert 'total 45p' in page.inner_text('#review-prompt')
    page.locator('#review-options').get_by_text('10p', exact=True).click()
    page.locator('#review-options').get_by_text('50p', exact=True).click()
    assert '20p' in page.inner_text('#review-feedback')
    assert 'tomorrow' in page.inner_text('#review-feedback')
    page.click('.notebook summary')
    page.click('#save-progress')
    page.click('#new-notebook')
    page.fill('#notebook-nickname', 'Sky')
    page.click('#new-notebook-form button')
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    assert not page.is_checked('#review-opt-in') and not page.inner_text('#review-feedback')
    page.select_option('#learner-notebook', '')
    assert page.is_checked('#review-opt-in')
    page.click('#review-list summary')
    page.uncheck('#review-opt-in')
    page.reload()
    assert not page.is_checked('#review-opt-in')
    assert not errors, errors
    print('Delayed review, notebook isolation and erasure passed')
    if page.is_visible('#welcome-skip'):
        page.click('#welcome-skip')
    solo,partner=set(),set()
    for name in answers:
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{name}"]')
        if page.is_visible('#stage-close'):
            page.click('#stage-close')
        page.evaluate("studioReview.restore({version:1,records:{'england-ks2-mathematics/0':{gap:3,due:1}}})")
        page.click('#review-list summary')
        page.click('#review-start')
        page.check('#review-first')
        page.locator('#review-options').get_by_text('9:08 pm',exact=True).click()
        page.fill('#review-writing','I have a different idea')
        page.click('#review-explain button[type=submit]')
        for seen in [solo,partner]:
            page.click('#review-reflect')
            prompt=page.inner_text('#review-clue')
            assert prompt.startswith(name+' · ') and prompt.endswith('?'),prompt
            seen.add(prompt.split(' · ',1)[1])
            assert page.input_value('#review-writing')=='I have a different idea'
            assert page.evaluate("studioReview.snapshot().records['england-ks2-mathematics/0'].due")==1
        page.fill('#review-writing','The hour stays the same')
        page.click('#review-explain button[type=submit]')
        clue = page.inner_text('#review-clue')
        assert clue.startswith(name+' · ') and 'long hand' in clue, (name, clue)
        assert page.input_value('#review-writing')=='The hour stays the same'
        assert not page.locator('#review-options button').count()
        page.fill('#review-writing','The minutes stay the same')
        page.click('#review-explain button[type=submit]')
        feedback = page.inner_text('#review-feedback')
        assert feedback.startswith(name+' · ') and 'revised your reasoning' in feedback, (name,feedback)
        assert 'tomorrow' in feedback and not page.input_value('#review-writing')
    assert not errors, errors
    assert len(solo|partner)==16
    print('All eight individual and partner prompts were distinct.')
    print('All eight teachers supported a private correction without showing the reasons.')
