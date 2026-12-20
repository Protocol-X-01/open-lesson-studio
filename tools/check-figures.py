"""Exercise the teacher's data-reading steps without connectivity at narrow width."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
source = parser.parse_args().page
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':720}, offline=True, reduced_motion='reduce')
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(source.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.select_option('#course-path','england')
    board = page.locator('#tutor-answer')
    controls = page.locator('#teacher-decisions')
    data = page.locator('#teacher-figure')
    def choose(label):
        controls.get_by_role('button', name=label, exact=True).press('Enter')
    def submit(text):
        page.fill('#tutor-question',text)
        page.click('#ask-tutor')
    for stage, label, question, wrong, clue, correct, reason in [
        ('ks2','Walk to the platform','I arrive at 16:00','No time left','eight jumps','4 minutes','four minutes to go'),
        ('ks4','Compare two runners','Why are there two dots at 40 minutes?','6 km','both heights','4 km','difference is 4 km')
    ]:
        page.select_option('#course-stage',stage)
        page.click('#course-steps button:nth-child(3)')
        page.click('#course-discuss')
        choose(label)
        expect(data.locator('table')).to_have_count(1)
        choose('Back to the problem')
        submit(question)
        expect(controls.locator('[data-spoken-choice]')).to_have_count(2)
        submit(wrong)
        expect(board).to_contain_text(clue)
        expect(data.locator('table')).to_have_count(1)
        if stage == 'ks4':
            data.locator('summary').press('Enter')
            expect(data.locator('table')).to_be_visible()
        assert page.evaluate('document.body.scrollWidth <= innerWidth')
        submit(correct)
        expect(board).to_contain_text(reason)
        choose('New problem')
        expect(data.locator('table')).to_have_count(0)
        choose('Back to the first problem')
        expect(data.locator('table')).to_have_count(1)
        page.click('#stage-close')
    assert not errors, errors
    print('Timetable and scatter graph passed keyboard selection, typed retry, correction and transfer reset at 320 px')
    browser.close()
