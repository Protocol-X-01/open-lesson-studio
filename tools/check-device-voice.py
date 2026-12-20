"""Exercise read-aloud voice selection without depending on an installed OS voice."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1] / 'index.html')
parser.add_argument('--native', action='store_true', help='Also speak the puzzle using an installed English voice')
parser.add_argument('--port', type=int, help='Also simulate unavailable loopback speech')
args = parser.parse_args()
mock = """
window.SpeechSynthesisUtterance = class {constructor(text) {this.text = text;}};
window.calls = [];
window.voiceList = [];
window.change = voices => {
  window.voiceList = voices;
  speechSynthesis.dispatchEvent(new Event('voiceschanged'));
};
window.remote = {lang:'en-GB',localService:false,default:true};
window.offline = {lang:'en-US',localService:true};
window.uk = {lang:'en_GB',localService:true};
speechSynthesis.getVoices = () => voiceList;
speechSynthesis.cancel = () => {};
speechSynthesis.speak = u => calls.push(u);
"""


def puzzle(url):
    page.goto(url + '#meet-teachers')
    if page.locator('#welcome-skip').is_visible():
        page.click('#welcome-skip')
    page.click('#choose-teacher')
    page.click('#teachers [data-teacher=Maya]')
    page.click('#teacher-game')


def combined_rate():
    page.fill('#tutor-question', 'Group A got 8 correct out of 10. Group B got 18 correct out of 30. What percentage were correct overall?')
    page.locator('#ask-tutor').click()
    page.get_by_role('button', name='Try a new combined rate', exact=True).click()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    page = browser.new_page()
    page.add_init_script(mock)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    puzzle(args.page.resolve().as_uri())
    button = page.locator('#hear-tutor')
    status = page.locator('#tutor-speech-status')
    js = page.evaluate
    js("change([remote,{lang:'en-GB'}, {lang:'fr',localService:true}])")
    button.click()
    page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('No offline English voice')",timeout=5000)
    assert js('calls.length') == 0 and button.get_attribute('aria-pressed') == 'false'
    js('change([])')
    button.click()
    button.click()
    js('change([offline])')
    assert js('calls.length') == 0
    js('change([])')
    button.click()
    js('change([remote,offline,uk])')
    assert js("calls.length===1 && calls[0].voice===uk && calls[0].lang==='en_GB'")
    js('change([remote]); calls[0].onend()')
    assert 'No offline' in status.inner_text() and js('calls.length') == 1
    js('change([remote,offline]); calls.length=0')
    button.click()
    js('calls[0].onerror(); calls[0].onend()')
    assert 'stopped' in status.inner_text() and js('calls.length') == 1
    assert button.get_attribute('aria-pressed') == 'false'
    js('calls.length=0')
    button.click()
    js('calls[0].onend(); calls[1].onend(); calls[2].onend()')
    assert status.inner_text() == 'Finished reading.'
    assert js("calls.every(c=>c.voice===offline && c.lang==='en-US')")
    choices = page.locator('#teacher-decisions button').all_text_contents()
    assert js('calls.map(c=>c.text)') == [page.inner_text('#tutor-answer'), 'First. '+choices[0], 'Second. '+choices[1]]
    js('calls.length=0')
    button.click()
    page.click('#stage-close')
    js('calls[0].onend()')
    assert js('calls.length') == 1
    print('Remote, unknown and other-language voices skipped. Delay, cancellation, removal, error and ordered playback passed.')
    puzzle(args.page.resolve().as_uri())
    for path,locale,voice in [('england','British English','uk'),('us','American English','offline')]:
        js("path => { const picker = document.getElementById('course-path'); picker.value = path;"
           " picker.dispatchEvent(new Event('change')); }",path)
        wrong = 'offline' if voice == 'uk' else 'uk'
        js(f'change([remote,{wrong}]); calls.length = 0')
        button.click()
        page.wait_for_function("locale => document.getElementById('tutor-speech-status').textContent"
                               ".includes('No offline ' + locale + ' voice')",arg=locale,timeout=5000)
        assert js('calls.length') == 0
        js(f'change([remote,offline,uk])')
        button.click()
        assert js(f'calls.length===1 && calls[0].voice==={voice}')
        button.click()
    print('England and California used their own installed accents and skipped the other accent.')
    combined_rate()
    js('change([offline]); calls.length = 0')
    button.click()
    js('for (let i = 0; i < calls.length; i++) calls[i].onend()')
    assert status.inner_text() == 'Finished reading.'
    assert js('calls.slice(1, 4).map(c => c.text)') == ['First. 80%', 'Second. 70%', 'Third. 90%']
    # A file download hides microphone entry. Invoke the dialog to check how
    # it describes these choices when a local speech service exposes it.
    page.locator('[data-speak-answer=tutor]').evaluate('button => button.click()')
    assert page.locator('#spoken-answer-title').inner_text() == 'Speak a reply'
    assert page.locator('#spoken-accept-label').inner_text() == 'Add to reply'
    page.keyboard.press('Escape')
    print('All three rates were read with distinct ordinals and offered as a reply.')
    page.locator('#stage-close').press('Enter')
    js("document.getElementById('school-courses').open = true")
    for course, voice in [('england-year2-habitats', 'uk'), ('us-grade2-plant-tests', 'offline')]:
        js('id => studioLibrary.openCourse(schoolLibrary.courses.find(course => course.id === id), 0)', course)
        material = js('studioLibrary.currentCourse().lessons[0].coach')
        choices = page.locator('#coach-choices button:enabled')
        read_step = page.locator('[data-read-lesson=course-coach]')

        def hear_step(include_question):
            question = [page.inner_text('#course-task')] if include_question else []
            feedback = page.inner_text('#coach-line')
            expected = question + ([feedback] if feedback else []) + choices.all_inner_texts()
            js(f'change([remote,uk,offline]); calls.length = 0')
            read_step.press('Enter')
            js('for (let i = 0; i < calls.length; i++) calls[i].onend()')
            assert js('calls.map(c=>c.text)') == expected
            assert js(f'calls.every(c=>c.voice==={voice})')
            assert read_step.inner_text().strip().endswith('Read this step aloud')

        hear_step(include_question=True)
        page.locator('#coach-hint').press('Enter')
        hear_step(include_question=True)
        choices.get_by_text(next(iter(material['retry'])), exact=True).press('Enter')
        hear_step(include_question=True)
        choices.get_by_text(material['answer'], exact=True).press('Enter')
        hear_step(include_question=False)
        choices.get_by_text(material['method']['alternative'], exact=True).press('Enter')
        hear_step(include_question=False)
        choices.get_by_text(material['method']['answer'], exact=True).press('Enter')
        hear_step(include_question=False)
    print('Course audio follows the question, available choices, reason check and final feedback in both accents.')
    if args.port:
        origin = f'http://127.0.0.1:{args.port}'
        page.route('**/api/speech/status', lambda route: route.fulfill(json={'stt':True, 'tts':True}))
        puzzle(origin + '/')
        js('change([remote,offline])')
        for code in (429,503):
            page.route('**/api/speech/speak', lambda route: route.fulfill(status=code))
            with page.expect_response('**/api/speech/speak'):
                button.click()
            if code == 429:
                page.wait_for_function("document.querySelector('#tutor-speech-status').innerText.includes('busy')")
                assert not js('calls.length')
            else:
                page.wait_for_function('calls.length===1')
                assert js('calls[0].voice===offline')
            page.unroute('**/api/speech/speak')
        print('Busy service kept separate from missing voice pack. Local fallback passed.')
        button.click()
        js('calls.length=0')
        page.route('**/api/speech/transcribe', lambda route: route.fulfill(json={'text':'A private draft'}))
        page.route('**/api/speech/speak', lambda route: route.fulfill(status=503))
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(1200)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-replay',timeout=8000)
        assert page.input_value('#spoken-draft') == 'A private draft'
        page.click('#spoken-replay')
        page.wait_for_function("document.querySelector('#spoken-status').innerText.includes('unavailable')",timeout=5000)
        assert not js('calls.length')
        print('Synthetic transcript stayed out of device speech when replay failed.')
        page.keyboard.press('Escape')
        combined_rate()
        original_prompt = page.inner_text('#tutor-answer')
        page.unroute('**/api/speech/transcribe')
        page.route('**/api/speech/transcribe', lambda route: route.fulfill(json={'text':'Third'}))
        page.click('[data-speak-answer=tutor]')
        page.locator('#mic-start').click()
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(1200)
        page.locator('#mic-finish').click()
        page.wait_for_selector('#spoken-use')
        assert page.input_value('#spoken-draft') == 'Third'
        assert '90%' in page.inner_text('#spoken-match')
        assert page.inner_text('#tutor-answer') == original_prompt
        page.locator('#spoken-use').click()
        assert page.input_value('#tutor-question') == 'Third'
        assert page.inner_text('#tutor-answer') == original_prompt
        page.locator('#ask-tutor').click()
        assert 'Which answers come from the other group' in page.inner_text('#tutor-answer')
        print('A synthetic third-choice transcript stayed editable until Ask and received its own clue.')
    assert not errors, errors
    browser.close()

    if args.native:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                     args=['--enable-speech-dispatcher'])
        page = browser.new_page(offline=True)
        puzzle(args.page.resolve().as_uri())
        page.evaluate("""() => {
          window.voicesUsed = [];
          const speak = speechSynthesis.speak.bind(speechSynthesis);
          speechSynthesis.speak = u => {
            if (u.voice?.localService !== true) throw Error('Unexpected voice');
            voicesUsed.push([u.lang,u.text]);
            speak(u);
          };
        }""")
        page.click('#hear-tutor')
        page.wait_for_function("document.querySelector('#hear-tutor').getAttribute('aria-pressed')==='false'", timeout=45000)
        assert page.inner_text('#tutor-speech-status') == 'Finished reading.'
        choices = page.locator('#teacher-decisions button').all_text_contents()
        voices = page.evaluate('voicesUsed')
        assert [v[1] for v in voices] == [page.inner_text('#tutor-answer'), 'First. '+choices[0], 'Second. '+choices[1]]
        print('Native speech completed offline', voices)
        browser.close()
