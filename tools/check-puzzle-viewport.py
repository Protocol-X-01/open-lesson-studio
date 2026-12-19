"""Keep the counting explanation in view without automatic scroll anchoring."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1] / 'index.html')
args = parser.parse_args()


def visible_reply(expected):
    reply = page.locator('#tutor-answer')
    assert expected in reply.inner_text()
    page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))')
    box = reply.bounding_box()
    assert box and box['y'] >= 0 and box['y'] + box['height'] <= height, (width, height, expected, box)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width, height in [(393,845), (360,690), (320,640), (320,480)]:
        page = browser.new_page(viewport={'width':width,'height':height}, is_mobile=True, has_touch=True)
        page.goto(args.page.resolve().as_uri() + '#meet-teachers')
        page.add_style_tag(content='html, body {overflow-anchor:none}')
        for selector in ['#welcome-skip','#choose-teacher','#teachers [data-teacher=Maya]','#teacher-game']:
            page.click(selector)
        choices = page.locator('#teacher-decisions')
        choices.get_by_text('Four', exact=True).click()
        choices.get_by_text('Try the next puzzle', exact=True).click()
        page.fill('#tutor-question','Six because the pause counts as a tap')
        page.locator('#ask-tutor').evaluate("el => el.scrollIntoView({block:'center',behavior:'instant'})")
        page.click('#ask-tutor')
        visible_reply('long breath')
        choices.get_by_text('Every beat, even a rest', exact=True).click()
        visible_reply('touch the table')
        choices.get_by_text('Hearing a tap', exact=True).click()
        visible_reply('Count just your marks')
        choices.get_by_text('Five', exact=True).click()
        visible_reply('Three and two make five')
        print(width, height, 'explanation, retry, return and solution in view', flush=True)
        page.close()
    browser.close()
