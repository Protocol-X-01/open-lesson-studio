"""Check legacy notebook recovery, local playback and licence access in Chromium."""
from pathlib import Path
import json
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
courses = json.loads((root / 'courses/large-numbers.json').read_text())
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 320, "height": 844}, offline=True)
    page.set_default_timeout(4000)
    requests, errors = [], []
    page.on('request', lambda req: requests.append(req.url))
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((root / 'index.html').as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    old, new = 'maths-ks1-thousand', 'maths-ks2-thousand'
    saved = {'stage':'ks1', 'subject':'Mathematics', 'course':old,
             'steps':{old:1}, 'done':{old:1}, 'notes':{old+'/1':'Ten hundreds'}}
    state = page.evaluate("""saved => {
      window.studioLibrary.restore(saved);
      return window.studioLibrary.snapshot();
    }""", saved)
    assert state['course'] == new and state['stage'] == 'ks2'
    assert state['steps'][new] == state['done'][new] == 1
    assert state['notes'] == {new+'/1':'Ten hundreds'}
    page.click("#school-courses > summary")
    for course in courses:
        page.evaluate('course => studioLibrary.openCourse(course,0)',course)
        for i,lesson in enumerate(course['lessons']):
            page.locator('#course-steps button').nth(i).click()
            assert page.text_content('#course-spoken-words p') == lesson['spoken']
            expected = (root / f"assets/lesson-voices/c__{course['id']}__{i}.mp3").as_uri()
            requests.clear()
            page.click('[data-read-lesson="course"]')
            page.wait_for_function("document.querySelector('#course-speech-status').textContent.includes('Playing the lesson recording')")
            assert expected in requests, requests
            page.click('[data-read-lesson="course"]')
    for summary in page.locator('.credits summary').all():
        summary.focus()
        page.keyboard.press('Enter')
    assert page.locator('.credits pre').last.is_visible()
    for pre, source in zip(page.locator('.credits pre').all(), ['NOTICE','MEDIA-NOTICES.txt','LICENSE'], strict=True):
        assert pre.text_content() == (root/source).read_text().removeprefix("\n")
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print('Notebook migration, 27 number transcripts and MP3s, keyboard credits and mobile width passed')
    browser.close()
