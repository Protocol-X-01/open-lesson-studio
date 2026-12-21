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

    page.locator('#course-discuss').press('Enter')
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
    assert page.evaluate('studioReview.snapshot().records') == schedule
    assert not errors, errors
    print('Three equal-step layouts, keyboard tracing, regional recordings and the lesson-to-review path passed.')
    browser.close()
