"""Exercise the Grade 4 cart investigation through the classroom and teacher."""
import argparse
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
args = parser.parse_args()

smooth = 'Slow on smooth, 4, 6, 5 inches. Medium on smooth, 8, 6, 7 inches. Fast on smooth, 10, 9, 11 inches.'
rough = 'Slow on rough, 1, 2, 1 inches. Medium on rough, 3, 2, 3 inches. Fast on rough, 4, 3, 4 inches.'
mixed = 'Slow on smooth, 4, 6, 5 inches. Medium on rough, 3, 2, 3 inches. Fast on rough, 4, 3, 4 inches.'

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320,'height':640}, reduced_motion='reduce')
    page.set_default_timeout(6500)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: errors.append(request.url) if request.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.select_option('#course-path','us')
    page.select_option('#course-stage',label='Grade 4')
    page.select_option('#course-subject','Science')
    assert page.inner_text('#course-lesson-title') == 'Compare two runs of the same cart'

    def choose(label, container='#teacher-decisions'):
        page.locator(container).get_by_role('button',name=label,exact=True).press('Enter')

    def ask(text):
        page.fill('#tutor-question',text)
        page.click('#ask-tutor')

    def report(panel, text):
        assert panel.get_by_role('status').inner_text() == text
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    classroom = page.locator('#science-lab')
    assert classroom.is_hidden()
    choose('The quicker run','#coach-choices')
    choose('Compare the block’s movement','#coach-choices')
    classroom.locator('summary').press('Enter')
    page.keyboard.press('Tab')
    assert classroom.get_by_label('Surface under the block').evaluate('e=>e===document.activeElement')
    page.keyboard.press('Tab')
    assert classroom.get_by_label('Runs at each speed').evaluate('e=>e===document.activeElement')
    page.keyboard.press('ArrowDown')
    report(classroom,smooth)
    classroom.get_by_label('Surface under the block').select_option('rough')
    report(classroom,rough)
    classroom.get_by_label('Surface under the block').select_option('mixed')
    report(classroom,mixed)
    classroom.get_by_text('Reset experiment',exact=True).press('Enter')
    report(classroom,'Slow on smooth, 4 inches. Medium on smooth, 8 inches. Fast on smooth, 10 inches.')

    page.evaluate('window.print=()=>{}')
    page.click('#print-course')
    sheet = page.locator('#print-sheet')
    box = sheet.locator('table').filter(has_text='Release point').first
    cells = box.locator('tbody td').all_text_contents()
    assert cells == ['']*9, cells
    assert 'Slow on smooth' not in sheet.inner_text()
    for paper in ['A4','Letter']:
        page.click('#print-course')
        pdf = page.pdf(format=paper)
        text = subprocess.check_output(['pdftotext','-layout','-','-'],input=pdf).decode()
        sections = text.split('\f')
        practical, = (section for section in sections if 'Record three cart arrivals' in section)
        assert 'Release point' in practical and 'Checks and feedback' in text, paper
        assert 'Slow on smooth' not in text

    snapshot = page.evaluate('studioReview.snapshot()')
    teachers = page.locator('#teachers [data-teacher]').evaluate_all('items=>items.map(item=>item.dataset.teacher)')
    assert len(set(teachers)) == 8
    for teacher in teachers:
        page.click('#choose-teacher')
        page.locator(f'#teachers [data-teacher="{teacher}"]').click()
        page.click('#course-discuss')
        choose('Investigate together')
        choose('Test a prediction')
        choose('Try the model')
        panel = page.locator('#teacher-science-lab')
        panel.get_by_text('Check my setup',exact=True).press('Enter')
        assert 'Try All three runs' in panel.locator('#setup-guidance').inner_text()
        panel.get_by_label('Runs at each speed').select_option('3')
        report(panel,smooth)
        ask('The slow and fast distances overlap.')
        assert 'Compare the shortest fast slide' in page.inner_text('#tutor-answer')
        assert '9 inches' not in page.inner_text('#tutor-answer')
        report(panel,smooth)
        ask('The shortest fast slide was longer than the longest slow slide.')
        assert '9 inches' in page.inner_text('#tutor-answer')
        assert '6 inches' in page.inner_text('#tutor-answer')
        choose('Teach it back')
        choose('Test my reasoning')
        panel.get_by_label('Surface under the block').select_option('mixed')
        report(panel,mixed)
        panel.get_by_text('Check my setup',exact=True).press('Enter')
        assert panel.locator('#setup-guidance').inner_text().startswith(teacher+' · Read the surface')
        ask('Only speed can explain the difference because the surface does not matter.')
        assert 'Compare slow on smooth with slow on rough' in page.inner_text('#tutor-answer')
        ask('Only speed can explain the difference.')
        assert 'Did the block slide on the same surface' in page.inner_text('#tutor-answer')
        ask('This comparison cannot isolate speed.')
        assert 'Both the arrival speed and the surface' in page.inner_text('#tutor-answer')
        report(panel,mixed)
        assert page.evaluate('studioReview.snapshot()') == snapshot
        page.click('#stage-close')
        assert panel.is_hidden() and not panel.inner_text()
    assert not errors, errors
    print('Three speeds, three surface setups, blank A4 and Letter records and eight teacher investigations passed.')
    browser.close()
