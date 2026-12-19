"""Check paired regional courses in a narrow offline classroom."""
import argparse
import json
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--axe', type=Path, help='Scan the function tables and method feedback with a local axe.min.js')
mode = parser.add_mutually_exclusive_group()
mode.add_argument('--matter', action='store_true', help='Exercise the Year 5 and Grade 5 science courses')
mode.add_argument('--algebra', action='store_true', help='Exercise the KS3 equation and Grade 8 function courses')
args = parser.parse_args()
courses = {course['id']:course for course in json.loads((root/'courses/pathways.json').read_text())}
paraphrases = {
    'england-year6-evidence':[
        'A claim has a number in it. Could that statement still be wrong?',
        'Do four replies in that tally tell us what everyone thinks?',
        'Does the booking really support the draft’s permanent promise?'],
    'us-grade4-accounts':[
        'If a reporter includes a quotation, are they a witness?',
        'Can the accounts disagree in focus without giving different facts?',
        'Can a witness still be the best source for some questions only?'],
}
if args.matter:
    paraphrases = {
        'england-year5-mixtures':[
            'Why do some grains of sand fall through this mesh?',
            'Did the salt go away when it dissolved in the water?',
            'Could I change the order and use evaporation first on the grit?'],
        'us-grade5-matter':[
            'Would the sugar weigh less if I could not see it after stirring?',
            'The ice looks bigger in the pot after it freezes. Would it weigh more?',
            'Why was there water missing from the dish after the test?'],
    }

if args.algebra:
    paraphrases = {
        'england-ks3-equations':[
            'Can I subtract the loose clips from one side only?',
            'When I expand the bracket do I multiply both terms?',
            'Should I subtract two x from both sides first?'],
        'us-grade8-functions':[
            'In this example can two inputs have the same output?',
            'Does the first row really show the initial value?',
            'If a tank starts higher, does it have a faster rate?'],
    }

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320,'height':720}, reduced_motion='reduce')
    page.set_default_timeout(6000)
    issues = []
    page.on('pageerror',lambda error: issues.append(str(error)))
    page.on('request',lambda req: issues.append(req.url) if req.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    if args.axe:
        page.add_script_tag(path=args.axe.resolve())

    def scan():
        if args.axe:
            violations = page.evaluate("""async () => (await axe.run({runOnly:{type:'tag',
                values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations
                .map(violation => [violation.id, violation.nodes.map(node => node.target)])""")
            assert not violations, violations
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    answer = page.locator('#tutor-answer')
    decisions = page.locator('#teacher-decisions')
    field = page.locator('#tutor-question')

    def choose(label):
        decisions.get_by_role('button',name=label,exact=True).press('Enter')

    def ask(text):
        field.fill(text)
        page.locator('#ask-tutor').press('Enter')

    for course_id, questions in paraphrases.items():
        course = courses[course_id]
        page.select_option('#course-path',course['path'])
        page.select_option('#course-stage',label=course['year'])
        page.select_option('#course-subject',course['subject'])
        picker = page.locator('#course-picker')
        if picker.is_visible():
            picker.select_option(course_id)
        expect(picker).to_have_value(course_id)
        for step,(lesson,question) in enumerate(zip(course['lessons'],questions,strict=True)):
            page.locator('#course-steps button').nth(step).press('Enter')
            expect(page.locator('#course-lesson-title')).to_have_text(lesson['title'])
            if practical := lesson.get('practical'):
                page.locator('#course-practical summary').press('Enter')
                expect(page.get_by_role('heading',name=practical['title'])).to_be_visible()
                expect(page.get_by_role('table',name=practical['table']['caption'])).to_be_visible()
                page.locator('#course-practical summary').press('Enter')
            listen = page.locator('[data-read-lesson="course"]')
            listen.press('Enter')
            expect(page.locator('#course-speech-status')).to_contain_text('Playing the lesson recording')
            listen.press('Enter')
            page.locator('#course-discuss').press('Enter')
            if args.algebra and lesson.get('figure'):
                figure = lesson['figure']
                method = lesson['coach']['figureStep']
                choose(method['label'])
                table = page.locator('#teacher-figure').get_by_role('table',name=figure['caption'])
                expect(table).to_be_visible()
                assert table.get_by_role('columnheader').all_text_contents() == figure['columns']
                expect(table.get_by_role('rowheader')).to_have_count(len(figure['rows']))
                scan()
                choose(method['alternative'])
                expect(answer).to_contain_text(method['clue'])
                expect(answer).not_to_contain_text(method['reason'])
                scan()
                options = decisions.locator('[data-spoken-choice]').all_text_contents()
                before_help = page.evaluate('studioReview.snapshot()')
                asr_safe = ['What does the first row show?', 'How do I read row two?',
                            'What does the volume column tell me?'][step]
                expected = ['Cedar under “Trail code” with 2', '5 under “Time in minutes” with 20',
                            '“Volume in gallons” column gives the output'][step]
                expect_result = page.evaluate('input => studioReplyDraft(input)', asr_safe)
                assert expect_result['request'] == 'Explore this idea' and not expect_result['choice']
                if step == 2:
                    draft = 'What does the volume call a measure?'
                    assert not page.evaluate('input => studioReplyPreview(input)', draft)
                    assert page.evaluate('input => studioQuestionSuggestion(input)', draft) == 'What does the volume column measure?'
                    assert not page.evaluate('input => studioQuestionSuggestion(input)', 'What does the height call a measure?')
                ask(asr_safe)
                expect(answer).to_contain_text(expected)
                expect(table).to_be_visible()
                expect(answer).not_to_contain_text(method['reason'])
                scan()
                if step == 1:
                    ask('Show me another way')
                else:
                    choose('Show me another way')
                expect(answer).to_contain_text('Predict what you would read across the next row')
                expect(table).to_be_visible()
                choose('Back to my question')
                expect(answer).to_have_text(method['prompt'])
                assert decisions.locator('[data-spoken-choice]').all_text_contents() == options
                assert page.evaluate('studioReview.snapshot()') == before_help
                choose(method['alternative'])
                expect(answer).to_contain_text(method['practice']['prompt'])
                choose('Return to my question')
                choose(method['answer'])
                expect(answer).to_have_text(method['reason'])
                choose('Try the original problem')
            choose('Check my method')
            coach = lesson['coach']
            expect(answer).to_have_text(coach['method']['prompt'])
            original_choices = decisions.locator('[data-spoken-choice]').all_text_contents()
            schedule = page.evaluate('studioReview.snapshot()')
            if args.algebra and 'algebra' in lesson:
                wrong, revised = [('4x = 27','4x = 20'),('4x + 3','4x + 12'),
                                  ('6x + 4 = 20','6x = 2x + 16')][step]
                preview = page.evaluate('input => studioReplyDraft(input)', revised)
                assert preview['request'] == 'Check this algebra step' and not preview['choice']
                ask(wrong)
                expect(answer).to_contain_text('different totals' if step == 1 else 'changes which value')
                expect(answer).not_to_contain_text(coach['reason'])
                ask(revised)
                expect(answer).to_contain_text('same value' if step == 1 else 'keeps the same solution')
                expect(answer).not_to_contain_text(coach['reason'])
                choose('Back to my question')
                expect(answer).to_have_text(coach['method']['prompt'])
                assert decisions.locator('[data-spoken-choice]').all_text_contents() == original_choices
                assert page.evaluate('studioReview.snapshot()') == schedule
            ask(question)
            inquiry = lesson['inquiries'][0]
            expect(answer).to_have_text(inquiry['first'])
            choose('Show me another way')
            teacher = page.locator('#teacher-name').inner_text().strip()
            expect(answer).to_contain_text(inquiry['approaches'][teacher])
            decisions.get_by_role('button',name='Compare with',exact=False).press('Enter')
            expect(answer.locator('[data-approach-speaker]')).to_have_count(2)
            choose('Back to my question')
            expect(answer).to_have_text(coach['method']['prompt'])
            assert decisions.locator('[data-spoken-choice]').all_text_contents() == original_choices
            assert page.evaluate('studioReview.snapshot()') == schedule
            if args.algebra:
                method = coach['method']
                current = method['answer']
                abandoned = method['alternative']
                mixed = f"I first thought {abandoned.lower()}, but now I think {current.lower()} or {abandoned.lower()}."
                assert not page.evaluate('window.studioReplyPreview', mixed)
                ask(mixed)
                expect(answer).to_contain_text('Which step would you use now?')
                expect(answer).not_to_contain_text(method['reason'])
                assert decisions.locator('[data-spoken-choice]').all_text_contents() == original_choices
                assert page.evaluate('studioReview.snapshot()') == schedule
                revised = f"I first thought {abandoned.lower()}, but now I think {current.lower()}."
                for wording in [revised, f"Actually, {current.lower()}.",
                                f"I chose {abandoned.lower()}. I meant {current.lower()}."]:
                    assert page.evaluate('window.studioReplyPreview', wording) == current
                for wording in [f"Actually, maybe {current.lower()}.",
                                f"Actually, {current.lower()}?",
                                f"Actually, do not {current.lower()}.",
                                f"Could you say, actually, {current.lower()}"]:
                    assert not page.evaluate('window.studioReplyPreview', wording)
                assert page.evaluate('studioReview.snapshot()') == schedule
                ask(revised)
                expect(answer).to_contain_text(method['reason'])
            else:
                choose(coach['method']['answer'])
            choose('New problem')
            expect(answer).to_have_text(coach['transfer'])
            expect(answer).not_to_contain_text(coach['worked'])
            if args.algebra and 'algebra' in lesson:
                ask(['6x = 24','x - 2 = 7','3x = 18'][step])
                expect(answer).to_contain_text('For the new problem. This equation keeps the same solution.')
                expect(answer).not_to_contain_text(coach['worked'])
                choose('Back to my question')
                expect(answer).to_have_text(coach['transfer'])
                assert page.evaluate('studioReview.snapshot()') == schedule
            if args.algebra and course_id == 'us-grade8-functions':
                assert not page.evaluate('studioQuestionSuggestion("What does the volume call a measure?")')
            ask(coach['discussion']['ideas'][0]['terms'][0])
            expect(answer).to_have_text(coach['discussion']['ideas'][0]['ask'])
            choose('Read the problem again')
            expect(answer).to_have_text(coach['transfer'])
            choose('Compare my working')
            expect(answer).to_have_text(coach['worked'])
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
            page.locator('#stage-close').press('Enter')
    assert not issues,issues
    print('Both regional selectors and six keyboard journeys used recorded lessons, different teacher approaches and unseen transfer tasks.')
    if args.axe and args.algebra:
        print('No axe-core A or AA violations in the three function table prompts or their retry states.')
