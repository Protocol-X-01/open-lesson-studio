"""Exercise the shared KS1 frame in an isolated offline browser with a simulated voice."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width':320,'height':640})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.evaluate("""() => {
      window.audio = [];
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>[{localService:true,lang:'en-GB'}],cancel(){},addEventListener(){},removeEventListener(){},
        speak(part){audio.push(part.text);part.onend();}
      }});
      window.SpeechSynthesisUtterance = class {constructor(text){this.text=text;}};
      studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id==='ks1/Mathematics'),0);
    }""")
    def press(action):
        page.locator('#frame-'+action).press('Space')

    def counts(start, added):
        assert page.locator('#frame-cells .circle').count() == start
        assert page.locator('#frame-cells .square').count() == added
        line = page.inner_text('#frame-count')
        assert line.startswith(f'{start} circles. {added} added. {start+added} in all.'), line
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        return line

    before = page.evaluate('studioReview.snapshot()')
    for i,(start,added) in enumerate([(7,3),(9,4),(8,7)]):
        page.locator('#course-steps button').nth(i).press('Enter')
        assert page.evaluate('studioLibrary.tutorContext().subject') == f'course/ks1/Mathematics/{i}'
        assert page.is_visible('#ten-frame')
        press('remove')
        counts(start,0)
        press('check')
        assert 'gaps' in counts(start,0)
        for n in range(1,added+1):
            press('add')
            counts(start,n)
            if n+start==10 and i:
                press('check')
                assert 'finished' in counts(start,n)
        press('check')
        line = counts(start,added)
        assert f'{10-start} new square{"s" if start != 9 else ""} inside and {start+added-10} below' in line
        assert ('You did it!' if i else 'Exactly ten!') in line
        page.evaluate('audio.length=0')
        page.locator('[data-read-lesson="course-frame"]').press('Enter')
        assert "in all" in page.evaluate("audio.join(' ')")
        assert ('You did it!' if i else 'Exactly ten!') in page.evaluate("audio.join(' ')")
        press('add')
        if i < 2:
            press('check')
            assert 'Too many' in counts(start,added+1)
            press('remove')
        counts(start,added)
        press('reset')
        counts(start,0)
        assert not page.is_visible('#course-answer')
        press('add')
    page.locator('#course-steps button').first.press('Enter')
    counts(7,0)
    assert before == page.evaluate('studioReview.snapshot()')
    assert not errors,errors
    print('All three frames passed offline at 320px with keyboard and simulated voice.')
    browser.close()
