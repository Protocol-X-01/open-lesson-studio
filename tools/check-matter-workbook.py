"""Check the text of a matter workbook saved by Android as a PDF."""
import argparse
from hashlib import file_digest
import json
from pathlib import Path
import subprocess


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('region', choices=['england', 'us'])
    parser.add_argument('pdf', type=Path)
    parser.add_argument('--with-answers', action='store_true')
    args = parser.parse_args()

    extracted = subprocess.check_output(['pdftotext', '-layout', args.pdf, '-'], text=True)
    text = ' '.join(extracted.split())
    lines = {' '.join(line.split()) for line in extracted.splitlines()}
    source = Path(__file__).resolve().parents[1]/'courses/pathways.json'
    courses = json.loads(source.read_text(encoding='utf-8'))
    course_id = {'england': 'england-year5-mixtures', 'us': 'us-grade5-matter'}[args.region]
    course = next(course for course in courses if course['id'] == course_id)

    inventory = []
    for lesson in course['lessons']:
        if 'practical' in lesson:
            practical = lesson['practical']
            table = practical['table']
            inventory.append(practical['title'])
            for passage in (practical['title'], *table['columns'], *practical['questions']):
                if passage not in text:
                    raise SystemExit(f'Workbook is missing {passage!r}')
            _, caption, table_section = extracted.partition(table['caption'])
            if not caption:
                raise SystemExit(f'Workbook is missing {table["caption"]!r}')
            table_section = table_section.partition('Explain your evidence')[0]
            table_lines = {' '.join(line.split()) for line in table_section.splitlines()}
            for label, *cells in table['rows']:
                if any(cells) or label not in table_lines:
                    raise SystemExit(f'Expected a blank result row for {label!r}')

    if len(inventory) != 2:
        raise SystemExit('Expected two practicals in this regional course')
    for heading in (course['title'], 'Checks and feedback'):
        if heading not in text:
            raise SystemExit(f'Workbook is missing {heading!r}')
    if 'What can you see?' in lines:
        raise SystemExit('The generic worksheet appeared in the workbook')
    note = 'Synthetic workbook observation 726'
    if text.count(note) != int(args.with_answers):
        raise SystemExit('The PDF contains an unexpected number of copies of the synthetic note')

    with args.pdf.open('rb') as file:
        digest = file_digest(file, 'sha256').hexdigest()
    pages = extracted.removesuffix('\f').split('\f')
    print(json.dumps({
        'course': course_id,
        'practicals': inventory,
        'pages': len(pages),
        'pages_without_text': [index for index, page in enumerate(pages, 1) if not page.strip()],
        'synthetic_note_included': args.with_answers,
        'sha256': digest,
    }, ensure_ascii=False))


if __name__ == '__main__':
    main()
