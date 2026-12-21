"""Exercise teacher changes in an offline lesson, a puzzle, and a pending local reply."""

import argparse
from io import BytesIO
from pathlib import Path
import shutil
import wave

from playwright.sync_api import expect, sync_playwright


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()


def select_teacher(page, teacher, *, picker='#stage-choose-teacher'):
    page.locator(picker).press('Enter')
    expect(page.locator('#teacher-dialog')).to_be_visible()
    page.get_by_role('button', name='Meet and hear '+teacher, exact=True).press('Enter')
    expect(page.locator('#stage-name')).to_have_text('In class with '+teacher)
    expect(page.locator('#stage-name')).to_be_focused()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--mute-audio'])
    page = browser.new_page(viewport={'width':360,'height':740},offline=True,reduced_motion='reduce')
    page.goto(args.page.resolve().as_uri())
    page.locator('#welcome-skip').press('Enter')
    page.locator('#school-courses summary').first.press('Enter')
    page.locator('#course-path').select_option('us')
    page.locator('#course-stage').select_option(label='Grade 3')
    page.locator('#course-subject').select_option('Mathematics')
    page.locator('#course-picker').select_option(label='Mark a park trail')
    page.locator('#course-steps button').last.press('Enter')
    page.locator('#course-response').fill('I drew a line from zero to one.')
    page.locator('#course-discuss').press('Enter')
    question = page.locator('#tutor-question')
    reply = page.locator('#tutor-answer')
    draft = 'Give me a clue: Are 3/6 and 4/8 equal?'
    question.fill(draft)
    question.evaluate('field => field.setSelectionRange(5, 9)')
    original_reply = reply.text_content()
    choices = page.locator('#teacher-decisions button')
    original_choices = choices.all_text_contents()
    review = page.evaluate('studioReview.snapshot()')
    for index, teacher in enumerate(('Daniel','Anika','Robin','Samira','Rafael','Alex','Elena','Maya')):
        select_teacher(page,teacher,picker='#choose-teacher' if index == 0 else '#stage-choose-teacher')
        expect(page.locator('#school-courses + #teacher-stage')).to_be_visible()
        expect(page.locator('#tutor-source')).to_have_text('Discussing “Give one spot two names”')
        expect(question).to_have_value(draft)
        assert question.evaluate('field => [field.selectionStart, field.selectionEnd]') == [5,9]
        expect(reply).to_have_text(original_reply)
        expect(reply).to_have_attribute('data-teacher','Maya')
        assert choices.all_text_contents() == original_choices
        assert page.evaluate('studioReview.snapshot()') == review
    picker = page.locator('#stage-choose-teacher')
    picker.press('Enter')
    expect(picker).to_have_attribute('aria-expanded','true')
    page.keyboard.press('Escape')
    expect(picker).to_be_focused()
    expect(picker).to_have_attribute('aria-expanded','false')
    expect(question).to_have_value(draft)
    select_teacher(page,'Robin')
    page.get_by_role('button',name='Ask Robin',exact=True).press('Enter')
    expect(reply).to_have_attribute('data-teacher','Robin')
    expect(reply).to_have_text('How could you mark both fractions from zero on two lines with the same whole?')
    page.locator('#stage-close').press('Enter')
    expect(page.locator('#course-discuss')).to_be_focused()
    expect(page.locator('#course-response')).to_have_value('I drew a line from zero to one.')
    assert page.evaluate('studioReview.snapshot()') == review
    print('All eight teachers preserved the draft, selection, lesson, choices and review schedule.')

    page.locator('#open-teacher-stage').press('Enter')
    page.locator('#teacher-game').press('Enter')
    expect(choices).to_have_count(2)
    original_choices = choices.all_text_contents()
    beats = page.locator('#beat-pattern').get_attribute('aria-label')
    select_teacher(page,'Daniel')
    assert choices.all_text_contents() == original_choices
    expect(page.locator('#beat-pattern')).to_have_attribute('aria-label',beats)
    question.fill('Give me a clue')
    page.locator('#ask-tutor').press('Enter')
    assert set(choices.all_text_contents()) == set(original_choices)
    expect(page.locator('#beat-pattern')).to_have_attribute('aria-label',beats)
    print('Robin’s rhythm and answer choices survived the handoff to Daniel.')
    page.close()

    page = browser.new_page(viewport={'width':360,'height':740},reduced_motion='reduce')
    origin = 'http://127.0.0.1:4186'
    pending = []
    speech = []
    audio = BytesIO()
    with wave.open(audio,'wb') as recording:
        recording.setparams((1,2,16000,0,'NONE','not compressed'))
        recording.writeframes(bytes(1600))

    def serve(route):
        path = route.request.url.removeprefix(origin)
        if path == '/':
            route.fulfill(path=args.page,content_type='text/html')
        elif path == '/api/tutor/status':
            route.fulfill(json={'available':True})
        elif path == '/api/tutor':
            pending.append(route)
        elif path == '/api/speech/speak':
            speech.append(route.request.post_data_json)
            route.fulfill(body=audio.getvalue(),content_type='audio/wav')
        else:
            route.fulfill(json={})

    page.route(origin+'/**',serve)
    page.goto(origin)
    page.locator('#welcome-skip').press('Enter')
    page.locator('#open-teacher-stage').press('Enter')
    question = page.locator('#tutor-question')
    question.fill('How do dolphins rest?')
    with page.expect_request(lambda request: request.url == origin+'/api/tutor') as request:
        page.locator('#ask-tutor').press('Enter')
    assert request.value.post_data_json['teacher'] == 'Maya'
    select_teacher(page,'Daniel')
    expect(question).to_have_value('How do dolphins rest?')
    expect(page.locator('#cancel-tutor')).to_be_hidden()
    pending.pop().fulfill(json={'answer':'The late Maya response should not replace the board.'})
    expect(page.locator('#teacher-reply')).not_to_contain_text('The late Maya response')
    with page.expect_request(lambda request: request.url == origin+'/api/tutor') as request:
        page.locator('#ask-tutor').press('Enter')
    assert request.value.post_data_json['teacher'] == 'Daniel'
    pending.pop().fulfill(json={'answer':'Which kinds of rest do you want to compare?'})
    expect(page.locator('#tutor-answer')).to_have_attribute('data-teacher','Daniel')
    select_teacher(page,'Robin')
    page.locator('#hear-tutor').press('Enter')
    expect(page.locator('#tutor-speech-status')).to_have_text('Finished reading.')
    assert {part['teacher'] for part in speech} == {'Daniel'}
    assert any('Which kinds of rest' in part['text'] for part in speech)
    print('An in-flight reply was cancelled, the draft stayed editable, and replay kept the original reply voice.')
    browser.close()
