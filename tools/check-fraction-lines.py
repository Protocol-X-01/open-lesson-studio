"""Verify California's offline fraction number lines through the classroom UI."""

import argparse
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--mute-audio'])
    page = browser.new_page(viewport={'width':320,'height':640}, offline=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('request',lambda request: errors.append(request.url) if request.url.startswith('http') else None)
    page.add_init_script("""
      window.numberLineAudio = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        return play.apply(this,args).then(() => numberLineAudio.push(this));
      };
    """)
    page.goto(args.page.resolve().as_uri())
    page.locator('#welcome-skip').click()
    page.locator('#review-list summary').press('Enter')
    page.locator('#review-opt-in').check()
    page.locator('#school-courses summary').first.press('Enter')
    page.select_option('#course-path','us')
    page.select_option('#course-stage',label='Grade 3')
    page.select_option('#course-subject','Mathematics')
    page.select_option('#course-picker',label='Mark a park trail')
    choices = page.locator('#course-steps button')
    expect(choices).to_have_count(3)
    before = page.evaluate('studioReview.snapshot()')
    for index,(marker,step,total) in enumerate([('A',1,4),('T',4,6),('Q',4,8)]):
        choices.nth(index).press('Enter')
        figure = page.locator('#course-figure')
        ticks = figure.locator('.fraction-number-line > div')
        expect(ticks).to_have_count(total+1)
        positions = ticks.evaluate_all('items=>items.map(tick=>tick.getBoundingClientRect().left)')
        gaps = [b-a for a,b in zip(positions,positions[1:])]
        assert min(gaps) > 15 and max(gaps)-min(gaps) < .1
        assert positions[0] > 0 and positions[-1] < 320
        expect(figure.get_by_role('rowheader')).to_have_count(total+1)
        trace = figure.get_by_role('button',name='Trace to '+marker,exact=True)
        assert trace.bounding_box()['height'] >= 44
        trace.press('Enter')
        expect(trace).to_have_attribute('aria-pressed','true')
        expect(trace).to_be_focused()
        expect(figure.locator('[data-traced]')).to_have_count(step+1)
        unit = 'step' if step == 1 else 'equal steps'
        expect(figure.get_by_role('status')).to_have_text(
            f'Marker {marker} is {step} {unit} from 0. The whole line has {total} equal steps.')
        listen = page.locator('[data-read-lesson=course]')
        listen.press('Enter')
        page.wait_for_function("""suffix=>numberLineAudio.some(audio=>audio.currentSrc.endsWith(suffix))""",
                               arg=f'c__us-grade3-fraction-lines__{index}.mp3')
        listen.press('Enter')
        expect(listen).to_have_attribute('aria-pressed','false')
        assert page.evaluate('document.documentElement.scrollWidth') <= 320
        assert page.evaluate('studioReview.snapshot()') == before

    working = page.locator('#course-response')
    working.fill('I will count the spaces between the ticks.')
    page.locator('#course-discuss').press('Enter')
    stage = page.locator('#school-courses + #teacher-stage')
    expect(stage.locator('.stage-heading #tutor-source')).to_have_text('Discussing “Give one spot two names”')
    expect(stage).to_have_accessible_name('In class with Maya Discussing “Give one spot two names”')
    expect(page.locator('#lesson-check-return + #guided-check')).to_have_count(1)
    question = page.locator('#tutor-question')
    response = page.locator('#tutor-answer')

    def ask(text):
        question.fill(text)
        page.locator('#ask-tutor').press('Enter')

    ask('How can one spot have two fraction names?')
    expect(response).to_have_text('Put both ribbons at zero. Can you reach one landing using two different step sizes?')
    page.locator('#teacher-decisions').get_by_role('button',name='Show me another way',exact=True).press('Enter')
    expect(response).to_contain_text('different step size moves the halfway point')
    ask('One half and four eighths')
    expect(response).to_contain_text('What should stay fixed')
    expect(response).not_to_contain_text('Q is halfway')
    ask('The positions of 0 and 1')
    expect(response).to_contain_text('Q is halfway')
    schedule = page.evaluate('studioReview.snapshot().records')
    assert set(schedule) == {'us-grade3-fraction-lines/2'}, schedule
    ask('Are 3/6 and 4/8 equal on this number line?')
    expect(response).to_have_text('They land at the same point. Each fraction reaches halfway along the same whole.')
    board = page.locator('.stage-board')
    teacher_line = board.locator('.fraction-number-line')
    expect(teacher_line).to_be_visible()
    board.get_by_role('button',name='Trace to Q',exact=True).press('Enter')
    expect(board.locator('#teacher-figure').get_by_role('status')).to_have_text(
        'Marker Q is 4 equal steps from 0. The whole line has 8 equal steps.')
    contrast = teacher_line.evaluate(r"""line => {
      const luminance = color => {
        const [r,g,b] = color.match(/\d+/g).map(n => {
          const channel = Number(n)/255;
          return channel <= .04045 ? channel/12.92 : ((channel+.055)/1.055)**2.4;
        });
        return .2126*r + .7152*g + .0722*b;
      };
      const bg = luminance(getComputedStyle(line.closest('.stage-board')).backgroundColor);
      return [line, ...line.querySelectorAll('span')].map(node => {
        const fg = luminance(getComputedStyle(node).color);
        return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
      });
    }""")
    assert min(contrast) >= 4.5, contrast
    print(f'Teacher-board number line minimum contrast: {min(contrast):.2f}:1.')
    ask('Give me a clue: Are 3/6 and 4/8 equal?')
    expect(response).to_have_text('How could you mark both fractions from zero on two lines with the same whole?')
    mode = page.locator('#tutor-mode')
    previous = page.locator('#use-previous')
    guides = set()
    for teacher in ('Maya','Alex','Anika','Daniel','Elena','Rafael','Robin','Samira'):
        if teacher != 'Maya':
            page.locator('#stage-choose-teacher').press('Enter')
            page.get_by_role('button',name='Meet and hear '+teacher,exact=True).press('Enter')
        mode.select_option('hint')
        ask('Are three over four and six eighths equal?')
        expect(response).to_have_text('How could you mark both fractions from zero on two lines with the same whole?')
        expect(previous).not_to_be_checked()
        previous.check()
        mode.select_option('auto')
        ask('Show me another way')
        expect(response).to_contain_text('Compare three over four and six eighths on equal whole lines.')
        guides.add(response.inner_text())
    assert len(guides) == 8
    previous.check()
    ask('I only compared the numerators')
    expect(response).to_contain_text('A count needs a step size.')
    expect(response).not_to_contain_text('They land at the same point')
    expect(previous).not_to_be_checked()
    previous.check()
    ask('What about 3/8 and 1/2?')
    expect(response).to_contain_text('Compare 3/8 and 1/2 on equal whole lines.')
    previous.check()
    ask('Show me the working')
    expect(response).to_contain_text('3/8 lands before halfway, and 1/2 lands at halfway.')
    assert page.evaluate('studioReview.snapshot().records') == schedule
    page.locator('#teacher-reply').press('Escape')
    expect(page.locator('#course-discuss')).to_be_focused()
    expect(working).to_have_value('I will count the spaces between the ticks.')
    expect(page.locator('.hero + #teacher-stage')).to_be_hidden()
    page.locator('#course-discuss').press('Enter')
    courses_summary = page.locator('#school-courses summary').first
    courses_summary.press('Enter')
    expect(stage).to_be_visible()
    page.locator('#stage-close').press('Enter')
    expect(courses_summary).to_be_focused()
    page.locator('#open-teacher-stage').press('Enter')
    expect(page.locator('.hero + #teacher-stage')).to_be_visible()
    expect(page.locator('#stage-lesson #guided-check')).to_be_visible()
    expect(page.locator('#tutor-source')).to_be_hidden()
    page.locator('#stage-close').press('Enter')
    courses_summary.press('Enter')

    practice = page.locator('#course-line-practice')
    spaces = practice.get_by_role('spinbutton',name='Equal spaces from 0 to 1')
    landing = practice.get_by_role('spinbutton',name='Spaces from 0 to your landing')
    result = practice.get_by_role('status')

    def build_line(wrong_parts, parts, wrong_landing, point, parts_hint, landing_hint, working, start=None):
        practice.locator(':scope > summary').press('Enter')
        expect(practice.get_by_role('img',name='Blank number line from 0 to 1.')).to_be_visible()
        expect(spaces).to_have_value('')
        expect(landing).to_have_value('')
        spaces.fill(str(wrong_parts))
        landing.fill(str(wrong_landing))
        check = practice.get_by_role('button',name='Check my line')
        check.press('Enter')
        expect(result).to_contain_text(parts_hint)
        expect(result).not_to_contain_text(working)
        spaces.fill(str(parts))
        expect(result).to_be_empty()
        check.press('Enter')
        expect(result).to_contain_text(landing_hint)
        expect(result).not_to_contain_text(working)
        landing.fill(str(point))
        check.press('Enter')
        expect(result).to_contain_text(working)
        label = f'Number line with {parts} equal spaces.'
        if start is not None:
            label += f' Start at {start} spaces from 0.'
        expect(practice.get_by_role('img',name=label+f' Landing at {point} spaces from 0.')).to_be_visible()
        expect(practice.locator('.fraction-number-line > div')).to_have_count(parts+1)
        assert page.evaluate('studioReview.snapshot().records') == schedule

    choices.nth(0).press('Enter')
    build_line(4,3,0,1,'Look at the denominator','Begin at 0','Two ticks go between the endpoints')
    choices.nth(1).press('Enter')
    build_line(6,8,4,5,'The bottom number','Put your finger on 0','The endpoint of the fifth space')
    choices.nth(0).press('Enter')
    practice.locator(':scope > summary').press('Enter')
    expect(spaces).to_have_value('3')
    expect(landing).to_have_value('1')
    practice.get_by_role('button',name='Clear my line').press('Enter')
    expect(spaces).to_be_focused()
    expect(spaces).to_have_value('')
    expect(practice.get_by_role('img',name='Blank number line from 0 to 1.')).to_be_visible()

    choices.nth(2).press('Enter')
    practice.locator(':scope > summary').press('Enter')
    reference = practice.get_by_role('img',name='Reference 2/4. Number line with 4 equal spaces. Landing at 2 spaces from 0.')
    expect(reference).to_be_visible()
    expect(practice.get_by_role('img',name='Blank number line from 0 to 1.')).to_be_visible()
    matches = practice.locator('#line-practice-matches')
    explanation = practice.locator('#line-practice-explanation')
    worked = explanation.locator('p')
    check = practice.get_by_role('button',name='Check my line')
    for parts, point, hint in ((4,2,'same partition'),(3,1,'before R'),(6,4,'past R'),
                               (8,9,'beyond 1'),(9,4,'Choose 2, 3, 4, 6 or 8')):
        spaces.fill(str(parts))
        landing.fill(str(point))
        check.press('Enter')
        expect(result).to_contain_text(hint)
        expect(result).not_to_contain_text('fractions are equivalent')
        expect(matches).to_be_hidden()
        expect(explanation).to_be_hidden()
        expect(worked).to_be_empty()
    spaces.fill('6')
    landing.fill('3')
    for _ in range(2):
        check.press('Enter')
        expect(result).to_contain_text('Try another number of spaces')
        expect(matches).to_have_text('Matches found: 3/6.')
        expect(explanation).to_be_hidden()
    spaces.fill('8')
    landing.fill('4')
    check.press('Enter')
    expect(result).to_contain_text('How can the landings match when your lines have different numbers of steps?')
    expect(worked).to_be_hidden()
    explanation.locator('summary').press('Enter')
    expect(worked).to_contain_text('the fractions are equivalent')
    expect(matches).to_have_text('Matches found: 3/6, 4/8.')
    ref_tick = reference.locator('.fraction-number-line > div').nth(2)
    learner_tick = practice.locator('#line-practice-drawing .fraction-number-line > div').nth(4)
    assert abs(ref_tick.bounding_box()['x'] - learner_tick.bounding_box()['x']) < 1
    choices.nth(1).press('Enter')
    choices.nth(2).press('Enter')
    practice.locator(':scope > summary').press('Enter')
    expect(matches).to_have_text('Matches found: 3/6, 4/8.')
    task_picker = practice.get_by_role('combobox',name='Choose a practice line')
    task_picker.press('End')
    expect(task_picker).to_have_value('transfer')
    expect(practice.get_by_role('img',name='Reference 3/4. Number line with 4 equal spaces. Landing at 3 spaces from 0.')).to_be_visible()
    expect(spaces).to_have_value('')
    expect(explanation).to_be_hidden()
    spaces.fill('8')
    landing.fill('4')
    check.press('Enter')
    expect(result).to_contain_text('Your landing is before R.')
    expect(worked).to_be_empty()
    landing.fill('6')
    check.press('Enter')
    expect(result).to_contain_text('How could you show that the marks line up even if you covered the fraction labels?')
    expect(matches).to_have_text('Matches found: 6/8.')
    expect(worked).to_be_hidden()
    explanation.locator('summary').press('Enter')
    expect(worked).to_contain_text('Each fourth fits exactly two eighths.')
    task_picker.select_option('first')
    expect(matches).to_have_text('Matches found: 3/6, 4/8.')
    practice.get_by_role('button',name='Clear my line').press('Enter')
    expect(matches).to_be_hidden()
    expect(reference).to_be_visible()
    task_picker.select_option('transfer')
    expect(matches).to_have_text('Matches found: 6/8.')
    expect(worked).to_be_hidden()
    assert page.evaluate('studioReview.snapshot().records') == schedule

    page.select_option('#course-path','england')
    page.select_option('#course-stage',label='Year 3')
    page.select_option('#course-subject','Mathematics')
    if page.locator('#course-picker').is_visible():
        page.select_option('#course-picker',label='Plan a paper gallery')
    expect(page.locator('#course-title')).to_have_text('Plan a paper gallery')
    choices.nth(2).press('Enter')
    build_line(8,10,4,3,'The whole distance','Start at the seventh tick','go back four equal steps',start=7)
    assert page.evaluate('document.documentElement.scrollWidth') <= 320
    assert not errors, errors
    print('Tracing, regional recordings, review, and fresh number-line construction in both curricula passed.')
    browser.close()
