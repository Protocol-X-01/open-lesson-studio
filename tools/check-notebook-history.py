"""Exercise real Chromium back-forward cache restores with isolated, synthetic notebooks."""
import argparse
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1] / 'index.html')
source = parser.parse_args().page.resolve()
origin = 'https://classroom.invalid/'

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 ignore_default_args=['--disable-back-forward-cache'])
    context = browser.new_context(offline=True)
    context.route(origin + '**', lambda route: route.fulfill(
        body='<title>Away</title>', content_type='text/html') if route.request.url == origin + 'away'
        else route.fulfill(path=source, content_type='text/html'))
    errors = []

    def classroom():
        page = context.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('dialog', lambda dialog: dialog.accept())
        page.set_default_timeout(8000)
        page.set_default_navigation_timeout(30000)
        page.add_init_script("""window.restores = 0
            window.addEventListener('pageshow', event => {
                if (event.persisted) requestAnimationFrame(() => window.restores++)
            })""")
        page.goto(origin)
        return page

    def restore(page, count):
        page.go_back(wait_until='commit')
        # A reload would lose the draft without exercising reconciliation.
        page.wait_for_function('count => window.restores === count', arg=count)

    def create():
        owner.click('#welcome-skip')
        owner.click('#new-notebook')
        owner.fill('#notebook-nickname', 'Finch')
        owner.click('#new-notebook-form button')
        owner.click('#welcome-skip')
        owner.click('a[href="#school-courses"]:not([data-stage])')
        owner.select_option('#course-path', 'england')
        return owner.input_value('#learner-notebook')

    owner = classroom()
    key = create()
    owner.fill('#course-response', 'First learner')
    owner.click('#save-progress')
    learner = classroom()
    learner.select_option('#welcome-notebook', key)
    learner.click('#welcome-resume')
    learner.click('a[href="#school-courses"]:not([data-stage])')
    learner.select_option('#course-path', 'us')
    learner.select_option('#course-stage', label='Grade 3')
    learner.select_option('#course-subject', 'Mathematics')
    learner.select_option('#course-picker', label='Mark a park trail')
    learner.click('#course-line-practice > summary')
    learner.fill('#line-practice-spaces', '8')
    learner.fill('#line-practice-landing', '6')
    learner.fill('#course-response', 'Private working')
    learner.click('#course-discuss')
    learner.fill('#tutor-question', 'Private question')
    waiting = classroom()
    waiting.select_option('#welcome-notebook', key)
    for tab in (waiting, learner):
        tab.goto(origin + 'away')
    owner.fill('#course-response', 'Updated working')
    owner.click('#save-progress')
    restore(waiting, 1)
    restore(learner, 1)
    assert waiting.input_value('#welcome-notebook') == key
    expect(waiting.locator('#welcome-resume')).to_be_enabled()
    assert learner.input_value('#course-response') == 'Private working'
    assert learner.input_value('#tutor-question') == 'Private question'
    assert learner.input_value('#line-practice-spaces') == '8'
    assert learner.input_value('#line-practice-landing') == '6'
    print('Same notebook saved while suspended kept the selection and unsaved drafts')

    learner.click('#stage-close')
    learner.select_option('#course-stage', label='Grade 4')
    learner.select_option('#course-subject', 'Mathematics')
    picker = learner.locator('#course-picker')
    if picker.is_visible():
        picker.select_option(label='Plan a robot’s turns')
    learner.locator('#course-steps button').nth(1).click()
    assert not learner.input_value('#line-practice-spaces')
    assert not learner.input_value('#line-practice-landing')
    learner.click('#course-protractor > summary')
    learner.fill('#protractor-reading','70')

    for tab in (waiting, learner):
        tab.goto(origin + 'away')
    owner.click('#forget-notebook')
    assert create() == key
    owner.fill('#course-response', 'Second learner')
    owner.click('#save-progress')
    restore(learner, 2)
    restore(waiting, 2)
    assert not learner.input_value('#learner-notebook')
    assert not learner.input_value('#course-response')
    assert not learner.input_value('#tutor-question')
    assert not learner.input_value('#protractor-reading')
    assert not waiting.input_value('#welcome-notebook'), 'Resume still selects the replacement notebook'
    expect(waiting.locator('#welcome-resume')).to_be_disabled()
    expect(waiting.locator('#welcome-status')).to_contain_text('choose again')
    waiting.select_option('#welcome-notebook', key)
    expect(waiting.locator('#welcome-status')).to_be_empty()
    waiting.click('#welcome-resume')
    expect(waiting.locator('#course-response')).to_have_value('Second learner')
    assert not errors, errors
    print('Nickname reuse cleared old drafts and required a fresh selection after Back')
    # Model the short interval after replacement but before a storage event.
    # A same-document write deliberately delivers no event to the picker.
    picker = classroom()
    picker.select_option('#welcome-notebook', key)
    replace = '''key => {
        const entry = JSON.parse(localStorage.getItem(key))
        entry.token = crypto.randomUUID().replaceAll('-', '')
        localStorage.setItem(key, JSON.stringify(entry))
    }'''
    picker.evaluate(replace, key)
    picker.click('#welcome-resume')
    expect(picker.locator('#welcome-resume')).to_be_disabled()
    assert not picker.input_value('#welcome-notebook')
    picker.click('#welcome-skip')
    picker.click('a[href="#school-courses"]:not([data-stage])')
    picker.select_option('#course-path', 'england')
    picker.fill('#course-response', 'Shared draft')
    picker.evaluate(replace, key)
    picker.select_option('#learner-notebook', key)
    assert not picker.input_value('#learner-notebook')
    assert picker.input_value('#course-response') == 'Shared draft'
    expect(picker.locator('#notebook-message')).to_contain_text('unavailable')
    picker.select_option('#learner-notebook', key)
    expect(picker.locator('#course-response')).to_have_value('Second learner')
    assert not errors, errors
    print('Both pickers rejected stale identities before notification and allowed explicit reselection')
    browser.close()
