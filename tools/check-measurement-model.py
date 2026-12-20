"""Check the geometry, keyboard controls and recordings of the offline models."""

import argparse
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320, 'height':640})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: errors.append(request.url) if request.url.startswith('http') else None)
    page.add_init_script("""(() => {
      const AudioElement = Audio;
      window.measurementClips = [];
      window.Audio = function(src) {
        const recording = new AudioElement(src);
        if (src.includes('__measure_')) measurementClips.push(recording);
        return recording;
      };
    })();""")
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    model = page.locator('#measurement-model')
    describe = model.locator('[data-read-lesson=course-measurement]')
    move = model.locator('#measurement-move')
    observation = model.locator('[role=status]')

    def hear(track, state, narrator):
        describe.press('Enter')
        expect(page.locator('#course-narrator')).to_contain_text(narrator)
        expect(page.locator('#course-speech-status')).to_contain_text('Playing the lesson recording')
        expect(describe).to_have_attribute('aria-pressed','true')
        assert page.evaluate("measurementClips.at(-1).currentSrc").endswith(f'{track}__measure_{state}.mp3')

    def gaps():
        return page.locator('.measurement-tile').evaluate_all("""tiles=>tiles.slice(1).map((tile,i)=>
          tile.getBoundingClientRect().left-tiles[i].getBoundingClientRect().right)""")

    def bottoms():
        return page.locator('.measurement-cup').evaluate_all("cups=>cups.map(cup=>cup.getBoundingClientRect().bottom)")

    for path,year,lesson,track,narrator in [
        ('england','Year 1',0,'c__england-year1-measure__0','Alex'),
        ('us','Grade 1',2,'c__us-grade1-length__2','Maya'),
    ]:
        page.select_option('#course-path',path)
        page.select_option('#course-stage',label=year)
        page.select_option('#course-subject','Mathematics')
        page.locator('#course-steps button').nth(lesson).click()
        expect(model).to_be_visible()
        expect(model).to_have_attribute('data-state','0')
        original = observation.inner_text()
        before = page.evaluate('studioReview.snapshot()')
        if path=='england':
            assert bottoms()[0] < bottoms()[1]
        else:
            assert gaps()[1] > 10 and gaps()[0] == gaps()[2] == 0
        hear(track,0,narrator)
        describe.press('Shift+Tab')
        expect(move).to_be_focused()
        page.keyboard.press('Enter')
        expect(move).to_be_focused()
        expect(model).to_have_attribute('data-state','1')
        assert page.evaluate('measurementClips.at(-1).paused')
        assert observation.inner_text()!=original
        if path=='england':
            assert bottoms()[0] == bottoms()[1]
        else:
            assert gaps() == [0,0,0]
            path_edge = page.locator('.measurement-path').bounding_box()
            far_tile = page.locator('.measurement-tile').last.bounding_box()
            assert path_edge['x']+path_edge['width'] - far_tile['x']-far_tile['width'] > 10
        page.keyboard.press('Tab')
        expect(describe).to_be_focused()
        hear(track,1,narrator)
        assert page.evaluate('studioReview.snapshot()') == before
        assert page.evaluate('document.body.scrollWidth <= innerWidth')
        page.locator('#course-steps button').nth(1).click()
        expect(model).to_be_hidden()
        assert page.evaluate('measurementClips.at(-1).paused')
        page.locator('#course-steps button').nth(lesson).click()
        expect(model).to_have_attribute('data-state','0')
        expect(observation).to_have_text(original)
        print(path,'geometry, keyboard, offline audio and reset passed')
    assert not errors,errors
    browser.close()
