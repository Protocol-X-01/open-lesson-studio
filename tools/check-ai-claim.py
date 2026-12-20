"""Check the local-model reply workflow with scripted API responses."""
import argparse
from io import BytesIO
from pathlib import Path
import shutil
import wave

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--axe', type=Path, help='Path to a local axe.min.js for the open claim panel')
args = parser.parse_args()
source = args.page.resolve()
origin = 'http://127.0.0.1:4179/'
question = 'Why do bicycle tires have grooves?'
generated = 'One suggestion is that surface water lowers the air pressure inside a bicycle tire.'
audio = BytesIO()
with wave.open(audio,'wb') as recording:
    recording.setparams((1,2,16000,0,'NONE','not compressed'))
    recording.writeframes(b'\x00\x00'*800)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320,'height':640}, reduced_motion='reduce')
    page.set_default_timeout(7000)
    requests = []
    spoken = []
    errors = []
    page.on('pageerror',lambda error:errors.append(str(error)))

    def serve(route):
        url = route.request.url
        if url == origin:
            route.fulfill(path=source,content_type='text/html')
        elif url == origin+'api/tutor/status':
            route.fulfill(json={'available':True})
        elif url == origin+'api/speech/status':
            route.fulfill(json={})
        elif url == origin+'api/speech/speak':
            spoken.append(route.request.post_data_json['text'])
            route.fulfill(body=audio.getvalue(),content_type='audio/wav')
        elif url == origin+'api/tutor':
            requests.append(route.request.post_data_json)
            if len(requests) == 2:
                response = {'answer':'Try making one observation.', 'fallback':True}
            elif len(requests) == 3:
                response = {'answer':'9 × 4 = 36', 'source':'calculation'}
            else:
                response = {'answer':generated}
            route.fulfill(json=response)
        else:
            errors.append(url)
            route.abort()

    page.route('**/*',serve)
    page.goto(origin)
    page.click('#welcome-skip')
    page.fill('#study-query',question)
    page.click('#study-to-tutor')
    expect(page.locator('#tutor-status')).to_contain_text('Local model detected')
    page.click('#ask-tutor')
    board = page.locator('#tutor-answer')
    note = page.locator('#model-reply-note')
    panel = page.locator('#reply-claim-check')
    field = page.locator('#reply-claim')
    launch = page.locator('#open-claim-check')
    expect(board).to_have_text(generated)
    expect(note).to_be_visible()
    expect(page.locator('#teacher-reply')).to_have_attribute('aria-describedby','model-reply-note')
    assert requests[0]['subject'] == 'Independent question'
    assert 'previous' not in requests[0]
    page.click('#hear-tutor')
    expect(page.locator('#tutor-speech-status')).to_have_text('Finished reading.')
    assert spoken == [note.inner_text(),generated]

    storage = page.evaluate('JSON.stringify(localStorage)')
    page.fill('#tutor-question','A teacher question still in progress')
    launch.press('Enter')
    expect(field).to_be_focused()
    expect(launch).to_have_attribute('aria-expanded','true')
    expect(board).to_have_text(generated)
    find = panel.get_by_role('button',name='Look in written lessons')
    source = panel.locator('#reply-claim-source')
    summary = panel.locator('#reply-claim-summary')
    field.fill('9 x 4')
    find.press('Enter')
    expect(summary).to_contain_text('No close match')
    expect(source).to_be_empty()

    field.fill('ruler vibration sound')
    find.press('Enter')
    expect(summary).to_contain_text('What does each one actually say about the claim?')
    written = source.locator('details').filter(has_text='Find what is vibrating')
    expect(written.locator('summary')).to_contain_text('England · Year 4 · Science · Test the sounds you hear')
    expect(written.locator('p')).to_contain_text('vibrating tip makes nearby air vibrate')
    written.locator('summary').press('Enter')
    expect(written.locator('p')).to_be_hidden()
    written.locator('summary').press('Enter')
    expect(written.locator('p')).to_be_visible()

    field.fill('vibration')
    find.press('Enter')
    expect(summary).to_contain_text('3 written lessons found')
    expect(source.locator('details')).to_have_count(3)
    second = source.locator('details').nth(1)
    expect(second.locator('p')).to_be_hidden()
    second.locator('summary').press('Enter')
    expect(second.locator('p')).to_be_visible()
    expect(source.locator('details').first.locator('p')).to_be_visible()
    if args.axe:
        page.add_script_tag(path=args.axe)
        violations = page.evaluate("""async () => (await axe.run('#reply-claim-check', {
          runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
        })).violations.map(({id, nodes}) => [id, nodes.map(node => node.target)])""")
        assert not violations, violations
    panel.get_by_role('button',name='My source disagrees').press('Enter')
    expect(panel.locator('#reply-claim-reflect')).to_contain_text('Which part of the reply would you change?')
    field.fill('bicycle tires grooves')
    expect(panel.locator('#reply-claim-reflect')).to_be_empty()
    expect(summary).to_be_empty()
    expect(source).to_be_empty()
    find.press('Enter')
    expect(summary).to_contain_text('No close match')
    panel.get_by_role('button',name='I still need evidence').press('Enter')
    expect(panel.locator('#reply-claim-reflect')).to_contain_text('What evidence is missing?')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert len(requests) == 1 and page.evaluate('JSON.stringify(localStorage)') == storage

    panel.get_by_role('button',name='Back to the reply').press('Enter')
    expect(panel).to_be_hidden()
    expect(launch).to_be_focused()
    expect(page.locator('#tutor-question')).to_have_value('A teacher question still in progress')
    page.fill('#tutor-question','Check a claim in this reply')
    page.click('#ask-tutor')
    expect(field).to_be_focused()
    expect(field).to_have_value('bicycle tires grooves')
    assert len(requests) == 1

    page.fill('#tutor-question','Why does a zither have a bridge?')
    page.click('#ask-tutor')
    expect(board).to_have_text('Try making one observation.')
    expect(note).to_be_hidden()
    expect(panel).to_be_hidden()
    expect(field).to_have_value('')
    expect(launch).to_be_hidden()
    assert len(requests) == 2 and 'bicycle tires grooves' not in str(requests)
    page.fill('#tutor-question','9 x 4')
    page.click('#ask-tutor')
    expect(board).to_contain_text('36')
    expect(launch).to_be_hidden()
    assert len(requests) == 3
    page.fill('#tutor-question','Why do bicycle tires have grooves?')
    page.click('#ask-tutor')
    expect(launch).to_be_visible()
    launch.press('Enter')
    field.fill('Draft claim from the current notebook')
    page.evaluate("dispatchEvent(new Event('studio:notebook-change'))")
    expect(panel).to_be_hidden()
    expect(field).to_have_value('')
    expect(note).to_be_hidden()
    assert 'Draft claim' not in page.evaluate('JSON.stringify(localStorage)')
    assert not errors, errors
    print('Generated reply labelled and announced. Evidence search, reflection and clearing stayed local.')
    browser.close()
