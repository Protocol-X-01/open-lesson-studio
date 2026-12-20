"""Verify separate workbook questions and feedback in exported PDFs."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import unicodedata
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
NOTE = 'Synthetic workbook observation 726'
COURSES = {course['id']: course for source in ('pathways.json','upper-physical.json')
           for course in json.loads((ROOT/'courses'/source).read_text())}


def compact(text):
    return ''.join(unicodedata.normalize('NFKC', text).split())


def check(course, pdf, *, personal=False):
    text = subprocess.check_output(['pdftotext','-layout','-','-'], input=pdf).decode()
    raw_pages = text.rstrip('\f\n').split('\f')
    pages = [compact(page) for page in raw_pages]
    assert all(pages), (course['id'], 'Empty page in workbook')
    starts = [i for i,text in enumerate(pages) if text.startswith('Checksandfeedback')]
    assert len(starts) == 1 and starts[0] > 0, (course['id'], 'Expected a separate answer section')
    work, answers = ''.join(pages[:starts[0]]), ''.join(pages[starts[0]:])
    assert compact(course['title']) in work, (course['id'], 'Missing workbook title')
    markers = [compact(f"{i}. {lesson['title']}") for i,lesson in enumerate(course['lessons'],1)]
    positions = [work.find(marker) for marker in markers]
    assert all(position >= 0 for position in positions) and positions == sorted(set(positions)), (course['id'],markers)
    for index, (lesson, start) in enumerate(zip(course['lessons'],positions,strict=True)):
        block = work[start:positions[index+1] if index+1 < len(positions) else len(work)]
        coach = lesson['coach']
        step = coach.get('discussion',{}).get('test') or coach['reasoningStep']
        prompts = [lesson['teach'],lesson['try'],coach['answer'],*coach['retry'],coach['transfer'],
                   step.get('claim') or step['prompt'],step['answer'],step['alternative']]
        explanations = [lesson['check'], coach['worked'], step['reason']]
        prediction = coach.get('discussion',{}).get('prediction')
        if prediction:
            for part in (prediction, prediction['evidence']):
                prompts.extend(part[key] for key in ('prompt','answer','alternative'))
                explanations.append(part['reason'])
        figure = lesson.get('figure')
        if figure:
            prompts.extend([figure['caption'],*figure['columns']])
            prompts.extend(''.join(str(value) for value in row) for row in figure['rows'])
        for phrase in prompts:
            assert compact(phrase) in block, (course['id'],index+1,'Missing prompt or data',phrase)
        for phrase in explanations:
            assert compact(phrase) in answers, (course['id'],index+1,'Missing feedback',phrase)
            assert compact(phrase) not in work, (course['id'],index+1,'Early solution',phrase)
        if practical := lesson.get('practical'):
            for phrase in (practical['title'],practical['table']['caption'],*practical['questions']):
                assert compact(phrase) in work, (course['id'],index+1,'Missing investigation prompt',phrase)
            for phrase in practical.get('worked',[]):
                assert compact(phrase) in answers, (course['id'],index+1,'Missing investigation feedback',phrase)
                assert compact(phrase) not in work, (course['id'],index+1,'Early investigation solution',phrase)
        assert block.count(compact(NOTE)) == int(personal and index == 0), (course['id'],index+1,'Wrong working in print')
    assert compact(NOTE) not in answers, (course['id'],'Working leaked into answer pages')
    return len(pages)


def render(source, courses, papers, destination, include_personal):
    from playwright.sync_api import expect, sync_playwright

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        page = browser.new_page(offline=True)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('request', lambda request: errors.append(request.url) if request.url.startswith(('https:','http:')) else None)
        page.add_init_script('window.print = () => {}')
        page.goto(source.resolve().as_uri())
        page.locator('#welcome-skip').press('Enter')
        page.locator('a[href="#school-courses"]:not([data-stage])').press('Enter')
        for course in courses:
            page.evaluate('id => studioLibrary.openCourse(schoolLibrary.courses.find(course => course.id === id),0)',
                          course['id'])
            response = page.locator('#course-response')
            if include_personal:
                response.fill(NOTE)
            for paper in papers:
                for personal in ((True, False) if include_personal else (False,)):
                    page.locator('#print-with-answers' if personal else '#print-course').press('Enter')
                    figures = page.locator('#print-sheet > .worksheet:not(.practical-worksheet) > .lesson-figure')
                    expected = [unit['figure'] for unit in course['lessons'] if 'figure' in unit]
                    expect(figures).to_have_count(len(expected))
                    for frame, figure in zip(figures.all(),expected,strict=True):
                        expect(frame.locator('table tr')).to_have_count(len(figure['rows'])+1)
                        expect(frame.locator('svg')).to_have_count(int(figure['kind']=='scatter' or figure.get('plot',False)))
                        assert frame.get_by_role('button').count() == 0
                    pdf = page.pdf(format=paper)
                    pages = check(course,pdf,personal=personal)
                    if include_personal:
                        expect(response).to_have_value(NOTE)
                    suffix = '-personal' if personal else ''
                    if destination:
                        destination.writestr(f"{paper}/{course['id']}{suffix}.pdf",pdf)
                    print(course['id'],paper,'personal' if personal else 'blank',pages,'pages',flush=True)
        assert not errors,errors
        browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--page', type=Path, default=ROOT/'index.html')
    parser.add_argument('--course', action='append', choices=COURSES, help='Limit the check to these course IDs')
    parser.add_argument('--paper', action='append', choices=['A4','A5','Letter'], help='Check the selected size')
    parser.add_argument('--include-personal', action='store_true', help='Check personal and blank exports after entering synthetic working')
    parser.add_argument('--output', type=Path, help='New ZIP file in which to save the browser PDFs')
    parser.add_argument('--pdf', type=Path, help='Verify an existing PDF instead of rendering it')
    parser.add_argument('--with-answers', action='store_true', help='The existing PDF should include synthetic working')
    args = parser.parse_args()
    if args.pdf:
        if not args.course or len(args.course) != 1 or args.output or args.include_personal or args.paper:
            parser.error('--pdf requires one --course and checks a single existing PDF')
        print(args.course[0],check(COURSES[args.course[0]],args.pdf.read_bytes(),personal=args.with_answers),'pages')
        return
    if args.with_answers:
        parser.error('--with-answers requires --pdf')
    courses = [COURSES[key] for key in (args.course or COURSES)]
    papers = args.paper or ['A4','Letter']
    if args.output:
        with ZipFile(args.output,'x',compression=ZIP_DEFLATED) as destination:
            try:
                render(args.page,courses,papers,destination,args.include_personal)
            except BaseException:
                destination.close()
                args.output.unlink()
                raise
    else:
        render(args.page,courses,papers,None,args.include_personal)


if __name__ == '__main__':
    main()
