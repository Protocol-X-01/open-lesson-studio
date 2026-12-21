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
mode.add_argument('--upper-maths', action='store_true', help='Exercise GCSE quadratic graphs and California Algebra I growth models')
parser.add_argument('--interval', action='store_true', help='Check the two-pump practice after the sensor explanation')
parser.add_argument('--cancellation', action='store_true', help='Check the workshop plans where both variable terms cancel')
parser.add_argument('--android-announcements', action='store_true', help='Exercise the fresh-row announcement with a simulated Android bridge')
args = parser.parse_args()
if args.interval and not args.algebra:
    parser.error('--interval requires --algebra')
if args.cancellation and not args.algebra:
    parser.error('--cancellation requires --algebra')
if args.android_announcements and not args.upper_maths:
    parser.error('--android-announcements requires --upper-maths')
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

if args.upper_maths:
    paraphrases = {
        'england-ks4-quadratics':[
            'Could the highest point still be a root?',
            'Can the same height be reached at two positions?',
            'Would checking the middle height be enough?'],
        'us-algebra1-growth':[
            'Will the amounts we add match when there is a fixed factor?',
            'Does a weekly factor just divide the overall change by two?',
            'Can demand go above the capacity?'],
    }

upper_practice = {
    ('england-ks4-quadratics',0): (['0 cm','4.5 cm','11.75 cm'],
                                  ['six centimetres','four point six cm','twelve point five centimetres']),
    ('england-ks4-quadratics',2): (['18.5','17.5','21.5'], ['seventeen point five centimetres','16 cm','21']),
    ('us-algebra1-growth',1): (['5 weeks','eight divided by three','39 readers'], ['three weeks','2 times','36']),
    ('us-algebra1-growth',2): (['72 requests','60 requests','16 requests'],
                              ['twelve requests','seventy-eight requests','seven requests']),
}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320,'height':720}, reduced_motion='reduce')
    if args.android_announcements:
        page.add_init_script('window.studioNativeVoice = {}')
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

    def check_plot_contrast(panel):
        ratios = panel.locator('button[aria-expanded], .figure-plot-controls button').evaluate_all(
            r"""buttons => buttons.map(button => {
                const linear = value => {
                    const fraction = value / 255;
                    return fraction <= 0.04045 ? fraction / 12.92 : ((fraction + 0.055) / 1.055) ** 2.4;
                };
                const luminance = color => {
                    const match = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
                    if (!match) throw new Error('Expected opaque RGB, received ' + color);
                    const [red, green, blue] = match.slice(1).map(linear);
                    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
                };
                const {color, backgroundColor} = getComputedStyle(button);
                const values = [luminance(color), luminance(backgroundColor)];
                return [button.textContent.trim(), (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)];
            })""")
        assert len(ratios) > 1, ratios
        failures = [(label,round(ratio,2)) for label,ratio in ratios if ratio < 4.5]
        assert not failures, failures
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
                page.locator('#course-practical > summary').press('Enter')
                panel = page.locator('#course-practical')
                expect(panel.get_by_role('heading',name=practical['title'])).to_be_visible()
                results = panel.get_by_role('table',name=practical['table']['caption'])
                expect(results).to_be_visible()
                assert results.get_by_role('columnheader').all_text_contents() == practical['table']['columns']
                assert results.get_by_role('rowheader').all_text_contents() == [row[0] for row in practical['table']['rows']]
                assert results.get_by_role('cell').all_text_contents() == [''] * sum(len(row)-1 for row in practical['table']['rows'])
                if args.matter:
                    expect(panel.get_by_text(practical['questions'][-1],exact=True)).to_be_visible()
                    scan()
                page.locator('#course-practical > summary').press('Enter')
            listen = page.locator('[data-read-lesson="course"]')
            listen.press('Enter')
            expect(page.locator('#course-speech-status')).to_contain_text('Playing the lesson recording')
            listen.press('Enter')
            page.locator('#course-discuss').press('Enter')
            if args.matter and len(lesson['inquiries']) > 1:
                expect(decisions.get_by_role('button',name=lesson['inquiries'][1]['questions'][0],exact=True)).to_be_visible()
            if args.upper_maths and lesson.get('figure'):
                figure = lesson['figure']
                method = lesson['coach']['figureStep']
                choose(method['label'])
                panel = page.locator('#teacher-figure')
                table = panel.get_by_role('table',name=figure['caption'])
                assert table.get_by_role('columnheader').all_text_contents() == figure['columns']
                expect(table.get_by_role('rowheader')).to_have_count(len(figure['rows']))
                panel.get_by_role('button',name='Plot the readings').press('Enter')
                check_plot_contrast(panel)
                x,y = figure['rows'][-1]
                across,up = figure['columns']
                reading = f'Read across to {x} ({across}), then up to {y} ({up}).'
                trace = panel.get_by_role('button',name=f'Trace ({x}, {y}). {reading}',exact=True)
                trace.press('Enter')
                expect(trace).to_have_attribute('aria-pressed','true')
                expect(panel.locator('.figure-reading')).to_have_text(reading)
                check_plot_contrast(panel)
                scan()
                order = decisions.locator('[data-spoken-choice]').all_text_contents()
                initial_review = page.evaluate('studioReview.snapshot()')
                page.evaluate("key => studioReview.restore({version:1,records:{[key]:{gap:7,due:1,variant:2}}})",
                              f'{course_id}/{step}')
                before_help = page.evaluate('studioReview.snapshot()')
                assert before_help['records'][f'{course_id}/{step}']['gap'] == 7
                ask(f"Which axis shows {up.lower().split(' in ')[0]}?")
                expect(answer).to_contain_text(f'“{up}” up the vertical axis')
                ask('What does each point represent?')
                expect(answer).to_contain_text(f'Read across for “{across}”, then up for “{up}”')
                choose('Show me another way')
                practice = 'Try data row 3.' if course['path'] == 'england' else 'Try data row 2.'
                expect(answer).to_contain_text(practice)
                row = figure['rows'][2] if course['path'] == 'england' else figure['rows'][1]
                ask('Read ' + practice.removeprefix('Try ').rstrip('.'))
                expect(answer).to_contain_text(practice)
                expect(answer).not_to_contain_text(' pairs ')
                ask(f'I think it is {row[0]} and {row[1]}?')
                expect(answer).to_contain_text('Your pair sounds tentative')
                expect(answer).not_to_contain_text('That matches')
                ask(f'{row[1]} and {row[0]}')
                expect(answer).to_contain_text('Swap their order')
                expect(answer).to_contain_text(practice)
                expect(answer).not_to_contain_text(lesson['coach']['reason'])
                ask(f'{row[0]},{row[1]:03d}')
                expect(answer).to_contain_text('That could be one number')
                ask(f'{row[0]}, {row[1]}')
                expect(answer).to_contain_text('That matches data row')
                choose('Try a different row')
                fresh = 1 if course['path'] == 'england' else 3
                expect(answer).to_contain_text(f'Try data row {fresh}.')
                announcement = page.locator('#teacher-announcement')
                if args.android_announcements:
                    expect(announcement).to_have_text(answer.inner_text())
                    expect(announcement).to_have_attribute('lang','en-GB' if course['path'] == 'england' else 'en-US')
                else:
                    expect(announcement).to_be_empty()
                ask(f'{row[0]} and {row[1]}')
                expect(announcement).to_be_empty()
                expect(answer).to_contain_text(f'Try data row {fresh}.')
                expect(answer).not_to_contain_text('That matches')
                across_value, up_value = figure['rows'][fresh-1]
                ask('two and one hundred' if course['path'] == 'us' else f'{across_value} and {up_value}')
                expect(answer).to_contain_text('That matches data row')
                expect(trace).to_have_attribute('aria-pressed','true')
                choose('Back to my question')
                expect(answer).to_have_text(method['prompt'])
                assert decisions.locator('[data-spoken-choice]').all_text_contents() == order
                assert page.evaluate('studioReview.snapshot()') == before_help
                ask(question)
                expect(answer).to_have_text(lesson['inquiries'][0]['first'])
                expect(trace).to_have_attribute('aria-pressed','true')
                choose('Show me another way')
                decisions.get_by_role('button',name='Compare with',exact=False).press('Enter')
                expect(answer.locator('[data-approach-speaker]')).to_have_count(2)
                expect(trace).to_have_attribute('aria-pressed','true')
                choose('Back to the explanation')
                expect(trace).to_have_attribute('aria-pressed','true')
                choose('Back to my question')
                expect(answer).to_have_text(method['prompt'])
                expect(panel.locator('.figure-reading')).to_have_text(reading)
                check_plot_contrast(panel)
                assert decisions.locator('[data-spoken-choice]').all_text_contents() == order
                assert page.evaluate('studioReview.snapshot()') == before_help
                scan()
                page.evaluate('studioReview.restore',initial_review)
                choose(method['answer'])
                choose('Try the original problem')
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
                if figure.get('plot'):
                    panel = page.locator('#teacher-figure')
                    plot = panel.get_by_role('img',name=figure['caption']+'. Coordinate plot of the readings. Values in the table.')
                    toggle = panel.get_by_role('button',name='Plot the readings')
                    expect(toggle).to_have_attribute('aria-expanded','false')
                    toggle.press('Enter')
                    expect(plot).to_be_visible()
                    expect(table).to_be_visible()
                    expect(plot.locator('circle')).to_have_count(len(figure['rows']))
                    minute,gallons = figure['rows'][-1]
                    trace_name = f'Trace ({minute}, {gallons})'
                    coordinates = f'Read across to {minute} (Time in minutes), then up to {gallons} (Volume in gallons).'
                    trace = panel.get_by_role('button', name=f'{trace_name}. {coordinates}', exact=True)
                    expect(trace).to_have_attribute('aria-pressed','false')
                    trace.press('Enter')
                    expect(panel.locator('.figure-reading')).to_have_text(coordinates)
                    expect(trace).to_have_attribute('aria-pressed','true')
                    expect(answer).to_contain_text(method['clue'])
                    scan()
                    ask('Which axis shows time?')
                    expect(answer).to_contain_text('“Time in minutes” across the horizontal axis')
                    expect(plot).to_be_visible()
                    expect(trace).to_have_attribute('aria-pressed','true')
                    expect(answer).not_to_contain_text(method['reason'])
                    choose('Back to my question')
                    expect(answer).to_have_text(method['prompt'])
                    assert decisions.locator('[data-spoken-choice]').all_text_contents() == options
                    assert page.evaluate('studioReview.snapshot()') == before_help
                    if args.interval:
                        ask('Does the plot prove a constant rate?')
                        choose('Show me another way')
                        expect(answer).to_contain_text('Both finish at 24 gallons.')
                        ask('18 and 18')
                        expect(answer).to_contain_text('The steady reading fits.')
                        ask('I’m still stuck')
                        expect(answer).to_contain_text('tank with the power off')
                        ask('Eighteen gallons and twelve gallons')
                        expect(answer).to_contain_text('Try a different log.')
                        ask('24 and 24')
                        expect(answer).to_contain_text('would agree with the steady model')
                        ask('Show me another way')
                        expect(answer).to_contain_text('does less of its work in the first half')
                        ask('24 and 20')
                        expect(answer).to_contain_text('20 gallons could occur')
                        expect(answer).not_to_contain_text(method['reason'])
                        expect(trace).to_have_attribute('aria-pressed','true')
                        choose('Back to my question')
                        expect(answer).to_have_text(method['prompt'])
                        assert decisions.locator('[data-spoken-choice]').all_text_contents() == options
                        assert page.evaluate('studioReview.snapshot()') == before_help
                    misconception, guidance, example = (
                        ('Can I divide the volume by the time?', 'elapsed time between the same two readings', 'five gallons per minute')
                        if step == 1 else
                        ('Does a higher final reading mean it fills faster?', 'could have started with more water', 'even though the first still holds more'))
                    ask(misconception)
                    expect(answer).to_contain_text(guidance)
                    if step == 1:
                        ask('I’m still stuck')
                    else:
                        choose('Show me another way')
                    expect(answer).to_contain_text(example)
                    expect(answer).not_to_contain_text(method['reason'])
                    expect(trace).to_have_attribute('aria-pressed','true')
                    choose('Back to my question')
                    expect(answer).to_have_text(method['prompt'])
                    assert decisions.locator('[data-spoken-choice]').all_text_contents() == options
                    assert page.evaluate('studioReview.snapshot()') == before_help
                    panel.get_by_role('button',name='Hide plotted readings').press('Enter')
                    expect(plot).to_be_hidden()
                    assert page.evaluate('''figure => {
                        const panel = document.createElement('div');
                        studioLibrary.renderFigure(figure,panel,{interactive:false});
                        return Boolean(panel.querySelector('svg')) && Boolean(panel.querySelector('table')) && !panel.querySelector('button');
                    }''',figure)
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
            if args.upper_maths:
                route = 'Could the highest point still be a route?'
                suggested = page.evaluate('input => studioQuestionSuggestion(input)',route)
                if course_id == 'england-ks4-quadratics' and step == 0:
                    assert suggested == 'Could the highest point still be a root?'
                    assert not page.evaluate('input => studioReplyPreview(input)',route)
                    assert page.evaluate('studioQuestionSuggestion("Which route leads to the school?")') is None
                else:
                    assert suggested is None
                topic = lesson['inquiries'][0]
                if topic.get('practice'):
                    page.evaluate("key => studioReview.restore({version:1,records:{[key]:{gap:7,due:1,variant:2}}})",
                                  f'{course_id}/{step}')
                    seeded = page.evaluate('studioReview.snapshot()')
                    assert seeded['records'][f'{course_id}/{step}']['gap'] == 7
                    ask(topic['questions'][0])
                    expect(answer).to_have_text(topic['first'])
                    choose('Show me another way')
                    decisions.get_by_role('button',name='Compare with',exact=False).press('Enter')
                    expect(answer.locator('[data-approach-speaker]')).to_have_count(2)
                    choose('Back to the explanation')
                    choose('Show me another way')
                    expect(answer).to_have_text(topic['again'])
                    ask('Try it with numbers')
                    wrong, right = upper_practice[(course_id,step)]
                    for mini, incorrect, correct in zip(topic['practice'], wrong, right, strict=True):
                        expect(answer).to_contain_text(mini['prompt'])
                        expect(answer).not_to_contain_text(mini['worked'])
                        prior = answer.inner_text()
                        draft = 'I think it is ' + correct
                        ask(draft)
                        expect(field).to_have_value(draft)
                        expect(field).to_be_focused()
                        expect(page.locator('#tutor-status')).to_contain_text('Share one value')
                        expect(answer).to_have_text(prior)
                        page.locator('#teacher-clue').press('Enter')
                        expect(answer).to_have_text(mini['clue']+' '+mini['prompt'])
                        expect(field).to_have_value(draft)
                        ask(incorrect)
                        expect(answer).to_contain_text(mini['prompt'])
                        expect(answer).not_to_contain_text(mini['worked'])
                        assert any(clue in answer.inner_text() for clue in mini['retry'].values())
                        ask(correct)
                        expect(answer).to_contain_text(mini['worked'])
                        expect(answer).not_to_contain_text(coach['worked'])
                    choose('Back to my question')
                    expect(answer).to_have_text(coach['method']['prompt'])
                    assert decisions.locator('[data-spoken-choice]').all_text_contents() == original_choices
                    assert page.evaluate('studioReview.snapshot()') == seeded
                    page.evaluate('studioReview.restore',schedule)
            if args.cancellation and course_id == 'england-ks3-equations' and step == 2:
                topic = lesson['inquiries'][1]
                teacher = page.locator('#teacher-name').inner_text().strip()
                ask(topic['questions'][0])
                expect(answer).to_have_text(topic['first'])
                choose('Show me another way')
                expect(answer).to_have_text(topic['approaches'][teacher])
                decisions.get_by_role('button',name='Compare with',exact=False).press('Enter')
                speakers = answer.locator('[data-approach-speaker]')
                expect(speakers).to_have_count(2)
                for speaker in speakers.all():
                    name = speaker.get_attribute('data-approach-speaker')
                    expect(speaker).to_have_attribute('data-recording',f'c__{course_id}__{step}__approach_1_{name.lower()}')
                page.locator('#hear-tutor').press('Enter')
                expect(speakers.nth(0)).to_have_attribute('data-speaking','')
                expect(speakers.nth(1)).to_have_attribute('data-speaking','',timeout=15000)
                expect(page.locator('#tutor-speech-status')).to_have_text('Finished reading.',timeout=15000)
                choose('Back to the explanation')
                request = 'No solutions and every value works?'
                shown = answer.inner_text()
                preview = page.evaluate('input => studioReplyDraft(input)', request)
                assert 'tentative' in preview['practiceDraft']
                expect(answer).to_have_text(shown)
                ask(request)
                expect(answer).to_contain_text('Share one choice for each plan')
                expect(answer).not_to_contain_text('Both choices fit')
                ask('Plan A: no values. Plan A: every value.')
                expect(answer).to_contain_text('Label both choices')
                ask('One solution and every value works')
                expect(answer).to_contain_text('can a different value of x make unequal fixed lengths match?')
                expect(answer).not_to_contain_text('6 = 2')
                ask('Plan B: every value. Plan A: no values.')
                expect(answer).to_contain_text('Try two new workshop plans.')
                ask('What are the answers?')
                expect(answer).to_contain_text('Compare the numbers left')
                expect(answer).to_contain_text('Try two new workshop plans.')
                expect(answer).not_to_contain_text('Plan A leaves')
                ask('No solution for Plan B and every value for A')
                expect(answer).to_contain_text('Plan A leaves −5 = −5')
                expect(answer).not_to_contain_text(coach['reason'])
                choose('Back to my question')
                expect(answer).to_have_text(coach['method']['prompt'])
                assert decisions.locator('[data-spoken-choice]').all_text_contents() == original_choices
                assert page.evaluate('studioReview.snapshot()') == schedule
            if args.algebra and 'algebra' in lesson:
                wrong, revised = [('4x = 27','4x = 20'),('4x + 3','4x + 12'),
                                  ('6x + 4 = 20','6x = 2x + 16')][step]
                preview = page.evaluate('input => studioReplyDraft(input)', revised)
                assert preview['request'] == 'Check this algebra step' and not preview['choice']
                ask(wrong)
                expect(answer).to_contain_text('different totals' if step == 1 else 'changes which value')
                expect(answer).not_to_contain_text(coach['reason'])
                if step == 0:
                    choose('Show me another way')
                elif step == 1:
                    request = 'I’m still stuck'
                    preview = page.evaluate('input => studioReplyDraft(input)', request)
                    assert preview['request'] == 'Try a smaller algebra example' and not preview['choice']
                    expect(answer).to_contain_text('different totals')
                    ask(request)
                else:
                    ask(wrong)
                expect(answer).to_contain_text(['3n + 4 = 25','two bags','5n + 1 = 2n + 22'][step])
                expect(answer).not_to_contain_text(coach['reason'])
                assert page.evaluate('studioReview.snapshot()') == schedule
                ask(revised)
                expect(answer).to_contain_text('same value' if step == 1 else 'keeps the same solution')
                expect(answer).not_to_contain_text(coach['reason'])
                if step == 0:
                    ask('27.00 = 4x + 7.0')
                    expect(answer).to_contain_text('Swapping the sides keeps the same solution')
                    ask('0.100000x = 0.500001')
                    expect(answer).to_contain_text('changes which value solves the equation')
                    decimal = 'point five x equals two point five'
                    preview = page.evaluate('input => studioReplyDraft(input)', decimal)
                    assert preview['request'] == 'Check this algebra step' and not preview['choice']
                    expect(answer).to_contain_text('changes which value solves the equation')
                    assert page.evaluate('studioReview.snapshot()') == schedule
                    ask(decimal)
                    expect(answer).to_contain_text('This equation keeps the same solution')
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
            if args.upper_maths:
                speakers = answer.locator('[data-approach-speaker]')
                for speaker in speakers.all():
                    name = speaker.get_attribute('data-approach-speaker')
                    expect(speaker).to_contain_text(inquiry['approaches'][name])
                    expect(speaker).to_have_attribute('data-recording',f'c__{course_id}__{step}__approach_0_{name.lower()}')
                if step == 0:
                    read = page.locator('#hear-tutor')
                    read.press('Enter')
                    expect(speakers.nth(0)).to_have_attribute('data-speaking','')
                    expect(speakers.nth(1)).to_have_attribute('data-speaking','',timeout=15000)
                    expect(page.locator('#tutor-speech-status')).to_have_text('Finished reading.',timeout=15000)
            choose('Back to my question')
            expect(answer).to_have_text(coach['method']['prompt'])
            assert decisions.locator('[data-spoken-choice]').all_text_contents() == original_choices
            assert page.evaluate('studioReview.snapshot()') == schedule
            if args.matter and len(lesson['inquiries']) > 1:
                evidence = lesson['inquiries'][1]
                heard = 'Does the same reading mean the rapper weighs nothing?'
                suggested = page.evaluate('input => studioQuestionSuggestion(input)',heard)
                if course_id == 'us-grade5-matter':
                    assert suggested == evidence['questions'][0]
                    assert not page.evaluate('input => studioReplyPreview(input)',heard)
                    assert not page.evaluate('input => studioQuestionSuggestion(input)', 'Does the rapper live nearby?')
                else:
                    assert suggested is None
                ask(evidence['questions'][0])
                expect(answer).to_have_text(evidence['first'])
                choose('Show me another way')
                expect(answer).to_have_text(evidence['approaches'][teacher])
                decisions.get_by_role('button',name='Compare with',exact=False).press('Enter')
                speakers = answer.locator('[data-approach-speaker]')
                expect(speakers).to_have_count(2)
                for line in speakers.all():
                    name = line.get_attribute('data-approach-speaker')
                    expect(line).to_contain_text(evidence['approaches'][name])
                    expect(line).to_have_attribute('data-recording',f'c__{course_id}__{step}__approach_1_{name.lower()}')
                read = page.locator('#hear-tutor')
                read.press('Enter')
                expect(speakers.nth(0)).to_have_attribute('data-speaking','')
                expect(speakers.nth(1)).to_have_attribute('data-speaking','',timeout=12000)
                read.press('Enter')
                choose('Back to the explanation')
                ask('Why?')
                expect(answer).to_have_text(evidence['again'])
                expect(answer).not_to_contain_text(coach['worked'])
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
            elif args.upper_maths:
                method = coach['method']
                choose(method['alternative'])
                expect(answer).to_contain_text(method['clue'])
                expect(answer).not_to_contain_text(method['reason'])
                scan()
                choose(method['alternative'])
                example = method['practice']
                expect(answer).to_contain_text(example['prompt'])
                expect(answer).not_to_contain_text(method['reason'])
                choose(example['alternative'])
                expect(answer).to_contain_text(example['clue'])
                expect(answer).not_to_contain_text(example['reason'])
                choose(example['answer'])
                expect(answer).to_contain_text(example['reason'])
                expect(answer).to_contain_text(method['prompt'])
                assert decisions.locator('[data-spoken-choice]').all_text_contents() == original_choices
                assert page.evaluate('studioReview.snapshot()') == schedule
                choose(method['answer'])
                expect(answer).to_contain_text(method['reason'])
            else:
                choose(coach['method']['answer'])
            choose('New problem')
            expect(answer).to_have_text(coach['transfer'])
            expect(answer).not_to_contain_text(coach['worked'])
            if args.matter and course_id == 'us-grade5-matter' and step == 0:
                assert not page.evaluate('input => studioQuestionSuggestion(input)',heard)
            if args.algebra and 'algebra' in lesson:
                if step == 1:
                    ask('3x - 2 = 21')
                    ask('Why?')
                    expect(answer).to_contain_text('For the new problem. Try a smaller example.')
                    expect(answer).not_to_contain_text(coach['worked'])
                ask(['6x = 24','x - 2 = 7','3x = 18'][step])
                expect(answer).to_contain_text('For the new problem. This equation keeps the same solution.')
                if step == 1:
                    ask('0.5x - 1 = 3.5')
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
    if args.axe and (args.algebra or args.matter or args.upper_maths):
        print('No axe-core A or AA violations in the checked lesson states.')
