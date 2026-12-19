"""Check both paper sizes offline in a fresh Chromium profile. Optionally save the PDFs."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import unicodedata
from zipfile import ZipFile, ZIP_DEFLATED

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--output', type=Path, help='New ZIP file to create after all checks pass')
args = parser.parse_args()
courses = json.loads((root/'courses/pathways.json').read_text())
files = {}


def compact(text):
    return ''.join(unicodedata.normalize('NFKC',text).split())


def check(course, size, pdf):
    text = subprocess.check_output(['pdftotext','-layout','-','-'], input=pdf).decode()
    pages = [compact(page) for page in text.split('\f') if page.strip()]
    key = course['id'], size
    assert len(pages) == 5 and pages[4].startswith('Checksandfeedback'), (key,len(pages))
    for i, lesson in enumerate(course['lessons'],1):
        coach = lesson['coach']
        step = coach.get('reasoningStep') or coach['discussion']['test']
        prompts = [lesson['title'],lesson['try'],coach['answer'],*coach['retry'],coach['transfer'],
                   step.get('claim') or step['prompt'],step['answer'],step['alternative']]
        if 'figure' in lesson:
            prompts.extend(str(value) for row in lesson['figure']['rows'] for value in row)
        for phrase in prompts:
            assert compact(phrase) in pages[i], (key,i,phrase)
        for phrase in [lesson['check'],coach['worked'],step['reason']]:
            assert compact(phrase) in pages[4], (key,'missing feedback',phrase)
            assert compact(phrase) not in pages[i], (key,'early solution',phrase)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True)
    page.goto(args.page.resolve().as_uri())
    page.evaluate('window.print = () => {}')
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    for course in courses:
        for size in ['A4','Letter']:
            page.evaluate('course => window.studioLibrary.openCourse(course,0)',course)
            page.click('#print-course')
            assert page.locator('#print-sheet svg').count() == sum(
                unit.get('figure',{}).get('kind') == 'scatter' for unit in course['lessons'])
            pdf = page.pdf(format=size)
            check(course,size,pdf)
            files[size+'/'+course['id']+'.pdf'] = pdf
    browser.close()

if args.output:
    with ZipFile(args.output,'x',compression=ZIP_DEFLATED) as archive:
        for name, pdf in files.items():
            archive.writestr(name,pdf)
print(len(files),'five-page workbooks checked on A4 and Letter with separate answer pages')
