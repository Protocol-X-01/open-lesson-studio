"""Exercise the offline study lookup, written investigations and clarification in Chromium."""

import argparse
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()

cases = [
    ('Why can a paper shopping bag stand up by itself after its bottom has been unfolded?',
     'flat base', 'What if I only open the top?', 'flat base on the table?',
     'The bag fully on the table', 'fully supported bag', 'Use the same bag and move it relative to the table edge',
     'changes how much of its base'),
    ('Why is a block tower with a wide base harder to tip?',
     'line passes beyond', 'What if I move the weight higher?', 'larger or smaller distance?',
     'The right side', 'extending far enough to the right', 'Move the same weight higher on the same tower',
     'change only the weight’s position'),
    ('Why does a pinwheel turn in a breeze?',
     'slanted blade', 'What if the blades are folded the other way?', 'opposite directions?',
     'No, the air is still moving past the blades', 'card keeps the wheel still',
     'Keep the breeze the same and mirror the blade folds', 'Keeping the wind and the viewing side fixed'),
    ('What happens to the shadow on the screen when I move the flashlight closer to the puppet?',
     'wider spread of light', 'What if I move the light farther away?', 'when the light moves farther',
     'The screen farther from the toy', 'keep spreading apart', 'Keep the toy and light still and move the screen',
     'changing the screen position is the only change'),
    ('How can a steel ship float when a solid steel block sinks?',
     'hollow hull', 'What if the hull fills with water?', 'when its inside was dry?',
     'The wide foil boat', 'takes up much less space',
     'Fold the same amount of foil into different shapes and use the same water',
     'Comparing their shapes in the same water'),
    ('This room is longer than that room. Does that mean the carpet will cover a bigger area?',
     'multiply length by width', 'What if both rooms are the same width?', 'square metres now?',
     'The workshop', 'or 20 square metres', 'Keep both widths the same and change one length',
     'Changing width too'),
    ('How much longer will my ice cube last if I wrap it in a cloth?',
     'depends on the cloth', 'What if I time just the wrapped cube?', 'how many extra minutes',
     '12 minutes', '12 extra minutes in this trial', 'Use matching cubes on matching plates in the same room',
     'the wrap as the planned difference'),
    ('How is a mirror image different from an echo?',
     'sound reaches your ears', 'What if I move away from the wall?', 'get longer or shorter?',
     '8 metres', 'another 4 metres back to the bat', 'Make the same sound at two distances from the same wall',
     'length of the sound’s route'),
]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320,'height':700}, reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('request',lambda request: errors.append(request.url) if request.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    board = page.locator('#tutor-answer')
    search = page.locator('#study-query')
    decisions = page.locator('#teacher-decisions')

    def choose(label):
        decisions.get_by_role('button',name=label,exact=True).press('Enter')

    def ask(text):
        page.fill('#tutor-question',text)
        page.locator('#ask-tutor').press('Enter')

    for question,explanation,step,prediction,choice,observed,method,worked in cases:
        search.fill(question)
        page.get_by_role('button',name='Look in lessons',exact=True).press('Enter')
        expect(page.locator('#study-result')).to_contain_text(explanation)
        page.locator('#study-to-tutor').press('Enter')
        expect(page.locator('#tutor-question')).to_have_value(question)
        page.locator('#ask-tutor').press('Enter')
        expect(board).to_contain_text(explanation)
        schedule = page.evaluate('studioReview.snapshot()')
        choose(step)
        expect(board).to_contain_text(prediction)
        expect(page.locator('#teacher-reply')).to_be_focused()
        choose('Test my idea')
        expect(board).not_to_contain_text(observed)
        choose('Another way')
        expect(board).not_to_contain_text(observed)
        quantities = {'12 minutes':'Twelve minutes.', '8 metres':'Eight meters.'}
        if choice in quantities:
            ask(choice.split()[0])
            expect(board).not_to_contain_text(observed)
            expect(board).to_contain_text('unit')
            ask(quantities[choice])
        else:
            choose(choice)
        expect(board).to_contain_text(observed)
        choose('Check my reasoning')
        expect(board).not_to_contain_text(worked)
        choose(method)
        expect(board).to_contain_text(worked)
        assert schedule == page.evaluate('studioReview.snapshot()')
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        page.locator('#stage-close').press('Enter')

    page.locator('#open-teacher-stage').press('Enter')
    page.select_option('#tutor-mode','hint')
    ask('Why does a pinwheel turn in a breeze?')
    expect(board).to_contain_text('change about its slant')
    expect(board).not_to_contain_text('sideways')
    page.locator('#stage-close').press('Enter')
    unclear = 'Why did it stop moving when I did that?'
    search.fill(unclear)
    page.locator('#study-to-tutor').press('Enter')
    page.select_option('#tutor-mode','auto')
    page.locator('#ask-tutor').press('Enter')
    expect(board).to_have_text('What was moving, and what changed just before it moved differently?')
    expect(page.locator('#model-reply-note')).to_be_hidden()
    choose('Edit my question')
    expect(page.locator('#tutor-question')).to_have_value(unclear)
    expect(page.locator('#tutor-question')).to_be_focused()
    expect(page.locator('#use-previous')).not_to_be_checked()
    assert not errors,errors
    print('Eight offline investigations, the separate pinwheel clue and keyboard editing of a clarification passed.')
    browser.close()
