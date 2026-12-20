"""Check that teacher discussions use the selected computing run offline."""
from pathlib import Path
import sys
from playwright.sync_api import expect, sync_playwright

TEACHERS = ['Maya', 'Daniel', 'Anika', 'Robin', 'Samira', 'Rafael', 'Alex', 'Elena']


def open_lab(page, region, stage, course):
    page.locator('a[href="#school-courses"]:not([data-stage])').press('Enter')
    page.select_option('#course-path', region)
    page.select_option('#course-stage', label=stage)
    page.select_option('#course-subject', 'Computing')
    picker = page.locator('#course-picker')
    if picker.is_visible():
        picker.select_option(course)
    else:
        expect(picker).to_have_value(course)
    page.locator('#course-steps button').first.press('Enter')
    coach = page.evaluate('studioLibrary.currentCourse().lessons[0].coach')
    flow = page.locator('#coach-choices')
    for label in (coach['answer'], coach['method']['answer']):
        flow.get_by_role('button', name=label, exact=True).press('Enter')
    lab = page.locator('#computing-lab')
    lab.locator('summary').press('Enter')
    return lab


def ask(page, words):
    page.fill('#tutor-question', words)
    page.locator('#ask-tutor').press('Enter')


def choose(page, name):
    page.locator('#teacher-decisions').get_by_role('button', name=name, exact=True).press('Enter')


def talk(page, locale, name):
    page.locator('#discuss-computing-run').press('Enter')
    expect(page.locator('#teacher-stage')).to_have_attribute('lang', locale)
    expect(page.locator('#stage-board-label')).to_have_text(name + ' · Discuss this run')
    expect(page.locator('#model-reply-note')).to_be_hidden()
    return page.locator('#tutor-answer')


def preserve_work(page, snapshot):
    expect(page.locator('#course-response')).to_have_value('My working stays in the lesson.')
    assert page.evaluate('studioReview.snapshot()') == snapshot


def check_cue(page, name):
    lab = open_lab(page, 'england', 'Key Stage 4', 'england-ks4-theatre-cues')
    rule = lab.get_by_label('Third term after Rehearsal AND Ready')
    discuss = lab.locator('#discuss-computing-run')
    expect(discuss).to_be_hidden()
    notes = page.locator('#course-response')
    notes.fill('My working stays in the lesson.')
    snapshot = page.evaluate('studioReview.snapshot()')
    rule.select_option('direct')
    lab.get_by_role('button', name='Run all eight cases').press('Enter')
    reply = talk(page, 'en-GB', name)
    expect(reply).to_contain_text('On, On, On')
    expect(reply).to_contain_text('gave Lights and the target was Dark')
    expect(reply).to_contain_text('2 of eight tested outputs disagreed')
    opening = reply.inner_text()
    assert page.evaluate("studioReplyDraft('first').choice") == 'Paused'
    assert page.evaluate("studioReplyDraft('I choose the first one.').choice") == 'Paused'
    assert page.evaluate("studioReplyDraft('I choose the second one.').choice") == 'NOT Paused'
    assert page.evaluate("studioReplyDraft('Could it be the first one?').asking")
    assert not page.evaluate("studioReplyDraft('Could it be the first one?').choice")
    expect(reply).to_have_text(opening)
    ask(page, 'Could it be first?')
    expect(reply).to_contain_text('Did it reverse the pause flag')
    expect(reply).not_to_contain_text('New case')
    ask(page, 'First')
    expect(reply).to_contain_text('Paused, which was true')
    expect(reply).to_contain_text('New case')
    ask(page, 'First')
    expect(reply).to_contain_text('Both other values are already true')
    ask(page, 'Second')
    expect(reply).to_contain_text('This disagrees with the lighting policy')
    choose(page, 'Back to my run')
    expect(discuss).to_be_focused()
    expect(lab.get_by_role('status')).to_contain_text('2 of eight outputs')
    preserve_work(page, snapshot)
    rule.select_option('negated')
    expect(discuss).to_be_hidden()
    lab.get_by_role('button', name='Run this case').press('Enter')
    reply = talk(page, 'en-GB', name)
    expect(reply).to_contain_text('gave Dark and the target was Dark')
    expect(reply).not_to_contain_text('2 of eight')
    page.locator('#stage-close').press('Enter')
    return opening


def check_trace(page, name):
    lab = open_lab(page, 'us', 'Grades 9–12', 'us-ks4-library-pickup')
    field = lab.get_by_label('Pickup counts in order')
    discuss = lab.locator('#discuss-computing-run')
    page.locator('#course-response').fill('My working stays in the lesson.')
    snapshot = page.evaluate('studioReview.snapshot()')
    field.fill('4, 0, 6')
    for _ in range(2):
        lab.get_by_role('button', name='Trace one slot').press('Enter')
    reply = talk(page, 'en-US', name)
    expect(reply).to_contain_text('visited 2 of 3 slots. The total so far is 4')
    expect(reply).to_contain_text('last visited slot added 0.')
    opening = reply.inner_text()
    ask(page, 'It resets to zero')
    expect(reply).to_contain_text('carries the previous total')
    ask(page, 'It stays the same')
    expect(reply).to_contain_text('A new list is empty')
    ask(page, 'Zero times')
    expect(reply).to_contain_text('after zero iterations')
    choose(page, 'Back to my run')
    expect(discuss).to_be_focused()
    expect(field).to_have_value('4, 0, 6')
    expect(lab.locator('tbody tr')).to_have_count(3)
    preserve_work(page, snapshot)
    field.fill('4,,6')
    expect(discuss).to_be_hidden()
    lab.get_by_role('button', name='Run remaining slots').press('Enter')
    expect(discuss).to_be_hidden()
    field.fill('')
    lab.get_by_role('button', name='Trace one slot').press('Enter')
    reply = talk(page, 'en-US', name)
    expect(reply).to_contain_text('visited 0 of 0 slots. The total so far is 0')
    expect(reply).not_to_contain_text('last visited slot')
    ask(page, 'First')
    expect(reply).to_contain_text('A new list contains a single zero count')
    ask(page, 'Second')
    expect(reply).to_contain_text('after one iteration')
    page.locator('#stage-close').press('Enter')
    return opening


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    for source in sys.argv[1:]:
        page = browser.new_page(offline=True, viewport={'width': 320, 'height': 740})
        issues = []
        page.on('pageerror', lambda error: issues.append(str(error)))
        page.on('request', lambda request: issues.append(request.url) if request.url.startswith('http') else None)
        page.goto(Path(source).resolve().as_uri())
        page.locator('#welcome-skip').press('Enter')
        prompts = {check_cue: set(), check_trace: set()}
        for name in TEACHERS:
            page.click('#choose-teacher')
            page.locator(f'#teachers [data-teacher="{name}"]').press('Enter')
            for check in prompts:
                prompts[check].add(check(page, name))
            print(Path(source).name, name, 'cue and pickup discussions passed', flush=True)
        assert all(len(unique) == len(TEACHERS) for unique in prompts.values())
        assert not issues, issues
        page.close()
