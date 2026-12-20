"""Check offline Year 4 sound snapshots and teacher reasoning through normal entry points."""
import argparse
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
args = parser.parse_args()

far = 'The far marker moves. The near and middle markers are back at their starts.'
gap = 'Nothing vibrates at the listening end.'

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
    page.select_option('#course-path','england')
    page.select_option('#course-stage',label='Year 4')
    page.select_option('#course-subject','Science')
    assert page.inner_text('#course-lesson-title') == 'Find what is vibrating'

    def choose(label, container='#teacher-decisions'):
        page.locator(container).get_by_role('button',name=label,exact=True).press('Enter')

    def ask(text):
        page.fill('#tutor-question',text)
        page.click('#ask-tutor')

    def read(panel, fragment, moving=None):
        status = panel.get_by_role('status')
        assert fragment in status.inner_text(), status.inner_text()
        assert status.get_attribute('aria-atomic') == 'true'
        marker = panel.locator('.sound-path .moving')
        expected = [] if moving is None else [moving+'Moving']
        assert marker.evaluate_all('els=>els.map(el=>el.parentElement.textContent)') == expected
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    classroom = page.locator('#science-lab')
    assert classroom.is_hidden()
    choose('The ruler tip moves back and forth','#coach-choices')
    choose('Compare the moving and resting tip','#coach-choices')
    classroom.locator('summary').press('Enter')
    page.keyboard.press('Tab')
    assert classroom.get_by_label('Material along the path').evaluate('el=>el===document.activeElement')
    page.keyboard.press('Tab')
    assert classroom.get_by_label('Model snapshot').evaluate('el=>el===document.activeElement')
    for medium, name in [('air','Air'),('wood','Connected wood'),('empty','Empty space')]:
        classroom.get_by_label('Material along the path').select_option(medium)
        for index, moving in enumerate([None,'Near','Middle','Far']):
            classroom.get_by_label('Model snapshot').select_option(str(index))
            if medium == 'empty':
                read(classroom,gap if moving else 'There is no material along the path.')
            else:
                text = name+'. '+('The '+moving.lower()+' marker moves.' if moving else 'Before the tap')
                read(classroom,text,moving)
    classroom.get_by_text('Reset experiment',exact=True).press('Enter')
    read(classroom,'Air. Before the tap, all three markers are at their starts.')

    page.evaluate('window.print=()=>{}')
    for paper in ['A4','Letter']:
        page.click('#print-course')
        sheet = page.locator('#print-sheet')
        table = sheet.locator('table').filter(has_text='String condition')
        assert table.locator('tbody td').all_text_contents() == ['']*4
        rendered = subprocess.check_output(['pdftotext','-layout','-','-'],input=page.pdf(format=paper)).decode()
        practical, = (part for part in rendered.split('') if 'Compare two paths for a tap' in part)
        assert 'String condition' in practical and 'Checks and feedback' in rendered
        assert 'Back at start' not in rendered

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
        assert 'Try At the listening end' in panel.locator('#setup-guidance').inner_text()
        panel.get_by_label('Model snapshot').select_option('3')
        read(panel,far,'Far')
        ask('The same air reached the listener.')
        answer = page.locator('#tutor-answer')
        assert 'Follow just the marker labelled Near' in answer.inner_text()
        assert 'The near marker moves and returns' not in answer.inner_text()
        read(panel,far,'Far')
        ask('The near marker is back at its start.')
        assert 'The disturbance passes through the air' in answer.inner_text()
        choose('Teach it back')
        choose('Test my reasoning')
        panel.get_by_label('Material along the path').select_option('empty')
        read(panel,gap)
        panel.get_by_text('Check my setup',exact=True).press('Enter')
        assert panel.locator('#setup-guidance').inner_text().startswith(teacher+' · Look between')
        ask('The tap still reaches the listening end as sound because sound crosses empty space.')
        assert 'Compare the final snapshots for air and empty space' in answer.inner_text()
        ask('The tap still reaches the listening end as sound.')
        assert 'What material is there to pass its vibration along?' in answer.inner_text()
        ask('No sound reaches the listening end.')
        assert 'There is no material in the gap' in answer.inner_text()
        read(panel,gap)
        assert page.evaluate('studioReview.snapshot()') == snapshot
        page.click('#stage-close')
        assert panel.is_hidden() and not panel.inner_text()
    assert not errors, errors
    print('Twelve sound path snapshots, blank A4 and Letter records, and eight teacher investigations passed.')
    browser.close()
