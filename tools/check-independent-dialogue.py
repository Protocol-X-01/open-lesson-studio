"""Check the opt-in follow-up in Chromium against a running local tutor."""
import argparse
import shutil
from tempfile import TemporaryDirectory

from synthetic_voice import synthetic

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
parser.add_argument('--spoken', action='store_true', help='Use the optional local speech service for the follow-up')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'

with TemporaryDirectory() as folder, sync_playwright() as pw:
    response = 'My toy car stopped when it reached the rug.'
    recording = synthetic(origin, folder, response, teacher='Maya') if args.spoken else None
    flags = ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
             '--use-file-for-fake-audio-capture='+recording] if recording else []
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags)
    page = browser.new_page(viewport={'width':320,'height':700}, reduced_motion='reduce',
                            permissions=['microphone'] if recording else [])
    requests = []
    errors = []
    page.on('request', lambda req: requests.append(req.post_data_json)
            if req.url == origin+'/api/tutor' else None)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin)
    page.click('#welcome-skip')
    opening = 'Why did it stop moving when I did that?'
    page.locator('#study-query').fill(opening)
    page.locator('#study-to-tutor').press('Enter')
    composer = page.locator('#tutor-question')
    use_previous = page.locator('#use-previous')
    board = page.locator('#tutor-answer')
    submit = page.locator('#ask-tutor')
    reply = page.get_by_role('button',name='Reply with this exchange',exact=True)

    expect(composer).to_have_value(opening)
    submit.press('Enter')
    expect(reply).to_be_visible(timeout=90000)
    expect(board).to_have_text('What was moving, and what changed just before it moved differently?')
    expect(page.locator('#model-reply-note')).to_be_hidden()
    expect(use_previous).not_to_be_checked()
    assert not requests
    first_reply = board.inner_text()
    notebook = page.evaluate('studioReview.snapshot()')
    page.get_by_role('button',name='Edit my question',exact=True).press('Enter')
    expect(composer).to_be_focused()
    expect(composer).to_have_value(opening)
    assert not requests

    composer.fill('' if recording else response)
    reply.press('Enter')
    expect(composer).to_be_focused()
    expect(composer).to_have_value('' if recording else response)
    expect(use_previous).to_be_checked()
    if recording:
        page.click('[data-speak-answer=tutor]')
        status = page.locator('#spoken-status')
        expect(status).to_contain_text('Start when you’re ready.')
        page.locator('#mic-start').press('Enter')
        expect(status).to_contain_text('Listening.')
        page.wait_for_timeout(5300)
        page.click('#mic-finish')
        confirm = page.locator('#spoken-use')
        confirm.wait_for(timeout=90000)
        response = page.locator('#spoken-draft').input_value()
        print(f'Unsent transcript: {response!r}',flush=True)
        assert 'toy car' in response.lower() and 'rug' in response.lower()
        expect(board).to_have_text(first_reply)
        expect(composer).to_have_value('')
        assert not requests
        confirm.click()
        expect(composer).to_have_value(response)
        expect(use_previous).to_be_checked()

    expect(board).to_have_text(first_reply)
    assert not requests

    with page.expect_response(origin+'/api/tutor',timeout=90000) as result:
        submit.press('Enter')
    assert result.value.ok
    expect(reply).to_be_visible(timeout=90000)
    expect(use_previous).not_to_be_checked()
    assert len(requests) == 1
    assert requests[0]['previous'] == {'question':opening,'answer':first_reply[:2400]}
    assert requests[0]['question'] == response
    assert requests[0]['subject'] == 'Independent question'

    reply.press('Enter')
    expect(use_previous).to_be_checked()
    page.locator('#stage-close').press('Enter')
    page.locator('#study-query').fill('Describe a fictional cloud that looks like a castle.')
    page.locator('#study-to-tutor').press('Enter')
    expect(use_previous).not_to_be_checked()
    expect(page.locator('#followup-option')).to_be_hidden()
    with page.expect_response(origin+'/api/tutor',timeout=90000) as result:
        submit.press('Enter')
    assert result.value.ok
    expect(page.locator('#model-reply-note')).to_be_visible(timeout=90000)
    expect(board).not_to_be_empty()
    assert len(requests) == 2 and 'previous' not in requests[1]
    assert page.evaluate('studioReview.snapshot()') == notebook
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    assert not errors,errors
    print('Clarification stayed in the browser. The follow-up sent one exchange only after submission and cleared it at the next classroom visit.')
