"""Save and check regional matter workbooks with Chromium's PDF renderer."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys

from playwright.sync_api import expect, sync_playwright


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('page', type=Path, help='Extracted standalone or spoken classroom HTML')
parser.add_argument('pdf_directory', type=Path, help='New directory for synthetic test PDFs')
args = parser.parse_args()
args.pdf_directory.mkdir(mode=0o700)

note = 'Synthetic workbook observation 726'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which('chromium'))
    for region, path, year, course in (
        ('england', 'england', 'Year 5', 'england-year5-mixtures'),
        ('us', 'us', 'Grade 5', 'us-grade5-matter'),
    ):
        page = browser.new_page(offline=True)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('request', lambda request: errors.append(request.url) if request.url.startswith(('https:', 'http:')) else None)
        page.add_init_script('window.print = () => {}')
        page.goto(args.page.resolve().as_uri())
        page.locator('#welcome-skip').press('Enter')
        page.locator('a[href="#school-courses"]:not([data-stage])').press('Enter')
        page.select_option('#course-path', path)
        page.select_option('#course-stage', label=year)
        page.select_option('#course-subject', 'Science')
        expect(page.locator('#course-picker')).to_have_value(course)
        field = page.locator('#course-response')
        field.fill(note)
        expect(page.locator('#course-practical-body .writing-space')).to_have_count(0)

        for paper in ('Letter', 'A4', 'A5'):
            for with_answers in (True, False):
                kind = 'personal' if with_answers else 'blank'
                button = '#print-with-answers' if with_answers else '#print-course'
                page.locator(button).press('Enter')
                groups = page.locator('#print-sheet .practical-evidence-questions > li')
                assert groups.count() > 0
                expect(groups.locator(':scope > .writing-space')).to_have_count(groups.count())
                pdf = args.pdf_directory/f'{region}-{paper}-{kind}.pdf'
                page.pdf(path=pdf, format=paper, print_background=True)
                command = [sys.executable, Path(__file__).with_name('check-matter-workbook.py'), region, pdf]
                if with_answers:
                    command.append('--with-answers')
                result = json.loads(subprocess.check_output(command, text=True))
                assert not result['pages_without_text'], (pdf.name, result)
                print(pdf.name, result['pages'], 'pages', result['sha256'], flush=True)
                expect(field).to_have_value(note)
        assert not errors, errors
        page.close()
    browser.close()
