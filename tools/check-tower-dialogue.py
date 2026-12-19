"""Exercise the height comparison and reasoning detour offline in both packaged classrooms."""
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


def check(browser, path):
    page = browser.new_page(viewport={'width':320,'height':720}, offline=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.goto(path.as_uri())
    page.press('#welcome-skip','Enter')
    page.press('#talk-teacher','Enter')
    board = page.locator('#tutor-answer')

    def choose(text):
        page.locator('#teacher-decisions').get_by_role('button',name=text,exact=True).press('Enter')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

    def ask(text):
        page.fill('#tutor-question',text)
        page.press('#ask-tutor','Enter')

    panel = page.locator('#teacher-science-lab')
    def compare(left,right,blocks):
        panel.locator('summary').press('Enter')
        move = panel.get_by_role('button')
        before = page.evaluate('studioReview.snapshot()')
        prompt = board.inner_text()
        for raised in [True,False,True]:
            top = panel.locator('i:first-of-type').evaluate_all('(nodes)=>nodes.map(n=>n.getBoundingClientRect().top)')
            assert len(top)==2
            delta = blocks + int(raised) - 4
            height = panel.locator('i').first.bounding_box()['height']
            assert abs((top[1]-top[0]) - delta*height)<1
            expected = 'The tops line up.' if delta==0 else 'The red top is higher.' if delta>0 else 'The green top is lower.'
            text = panel.get_by_role('status').inner_text()
            assert text.startswith(f'{left} has {blocks} blocks') and f'{right} has 4 blocks' in text
            assert text.endswith(expected),text
            assert (move.inner_text()=='Take the book away')==raised
            assert panel.locator('i').count()==blocks+4
            assert panel.evaluate('p=>p.scrollWidth<=p.clientWidth')
            assert board.inner_text()==prompt and page.evaluate('studioReview.snapshot()')==before
            move.press('Enter')
            assert move.evaluate('b=>b===document.activeElement')
        panel.locator('summary').press('Enter')

    ask('How could I compare the heights of two toy towers without a ruler?')
    assert 'side by side' in board.inner_text()
    choose('Can I stack them?')
    assert 'seven and three' in board.inner_text()
    choose('What if one stands on a book?')
    assert panel.is_hidden()
    ask('I think it got taller.')
    compare('Red','Blue',4)
    assert 'Count the blocks' in board.inner_text(),board.inner_text()
    ask('No')
    assert 'has not grown' in board.inner_text()
    choose('Test my idea')
    assert panel.is_hidden() and panel.locator('.tower-table').count()==0
    choose('Another way')
    assert 'Predict where' in board.inner_text()
    choose('Check my reasoning')
    choose('From the table to each top')
    assert 'yellow tower is taller' not in board.inner_text()
    choose('From each tower’s own base to its top')
    assert 'yellow tower is taller' in board.inner_text()
    compare('Green','Yellow',3)
    choose('Say it simply')
    assert 'green top drops' in board.inner_text()
    compare('Green','Yellow',3)
    page.keyboard.press('Escape')
    assert panel.locator('.tower-table').count()==0
    assert not errors,errors
    page.close()
    print(path.name,'offline comparison, prediction, changed answer, coaching and reasoning passed')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for archive, page_name in [('Spoken-Classroom','index.html'),('Open-Lesson-Studio-offline','Open-Lesson-Studio.html')]:
        with TemporaryDirectory() as folder, ZipFile(root/'examples'/(archive+'.zip')) as package:
            package.extractall(folder)
            check(browser,Path(folder)/page_name)
    browser.close()
