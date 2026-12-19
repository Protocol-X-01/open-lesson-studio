"""Exercise the twelve offline computing experiments and their recordings."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
parser.add_argument('--axe',type=Path)
args = parser.parse_args()
courses = [c for c in json.loads((root/'courses/pathways.json').read_text()) if c['subject']=='Computing']
assert [c['year'] for c in courses] == ['Year 4','Grade 4','Key Stage 3','Grade 7']
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':720},offline=True,reduced_motion='reduce')
    page.set_default_timeout(6000)
    requests, errors = [], []
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.on('request',lambda req: requests.append(req.url))
    page.goto(args.page.resolve().as_uri())
    if args.axe:
        page.add_script_tag(path=str(args.axe))
    page.click('#welcome-skip')
    assert page.locator('[data-speak-answer]:not([hidden])').count() == 0
    page.click('a[href="#school-courses"]:not([data-stage])')
    lab = page.locator('#computing-lab')
    def press(name,contains):
        lab.get_by_role('button',name=name,exact=True).press('Enter')
        result = lab.locator('[role=status]').inner_text()
        assert contains in result,(name,result)
    for course in courses:
        page.select_option('#course-path',course['path'])
        page.select_option('#course-stage',label=course['year'])
        page.select_option('#course-subject','Computing')
        assert page.inner_text('#course-title').endswith(course['title'])
        for i,lesson in enumerate(course['lessons']):
            page.locator('#course-steps button').nth(i).press('Enter')
            assert lab.is_hidden() and not lab.text_content()
            requests.clear()
            page.click('[data-read-lesson="course"]')
            page.wait_for_function("document.querySelector('#course-speech-status').textContent.includes('Playing the lesson recording')")
            assert any(url.endswith('/c__'+course['id']+'__'+str(i)+'.mp3') for url in requests),requests
            page.click('[data-read-lesson="course"]')
            page.locator('#coach-choices').get_by_text(lesson['coach']['answer'],exact=True).press('Enter')
            page.locator('#coach-choices').get_by_text(lesson['coach']['method']['answer'],exact=True).press('Enter')
            lab.locator('summary').press('Enter')
            if course['id']=='england-ks3-computing':
                if i==0:
                    press('Swap ends','Same value')
                    press('Weight 1','= 7.')
                    press('Swap ends','Changed from 7. Bits 1 1 1 0.')
                    press('Swap ends','= 7.')
                    # Sweep every pattern, checking both positions after each swap.
                    page.evaluate("""() => {
                      const lab = document.getElementById('computing-lab');
                      const buttons = [...lab.querySelectorAll('button')];
                      function check(n) {
                        const pattern = n.toString(2).padStart(4,'0').split('').join(' ');
                        const line = lab.querySelector('[role=status]').textContent;
                        if (!line.includes('Bits '+pattern+'.') || !line.endsWith('= '+n+'.')) throw Error(line);
                      }
                      for (let n=0; n<16; n++) {
                        for (const b of buttons.filter(b=>b.textContent.startsWith('Weight') && !b.hidden)) {
                          const weight = Number(b.textContent.split(' ')[1]);
                          if ((b.getAttribute('aria-pressed')==='true') !== Boolean(n&weight)) b.click();
                        }
                        check(n);
                        buttons.at(-1).click();
                        check(parseInt(n.toString(2).padStart(4,'0').replace(/(.)(..)(.)/,'$3$2$1'),2));
                      }
                    }""")
                elif i==1:
                    for weight in (8,4,2,1):
                        press('Weight '+str(weight),'0 to 15')
                    assert '= 15.' in lab.inner_text()
                    press('Add a fifth position','0 to 31')
                    press('Weight 16','= 31.')
                    press('Reset printer','= 0.')
                    assert lab.get_by_role('button',name='Weight 16').count()==0
                else:
                    for digits in ['so far 1.', 'so far 01.', 'so far 001.', 'Full sum 10001. Display 0001.']:
                        press('Next column',digits)
                    press('Reset addition','Ready')
            elif course['id']=='us-ks3-computing':
                if i==0:
                    for t,n in zip(['8:09','8:10','8:12','8:20'],[0,1,2,2]):
                        press(t,'count '+str(n)+'.')
                    press('Start at 8:09','count 3.')
                    press('8:12','count 2.')
                    press('Start at 8:10','count 1.')
                elif i==1:
                    press('Group by minute','2 minutes')
                    press('Group by event code','3 event codes')
                    assert lab.locator('tbody tr').count()==4
                else:
                    press('Two bikes per block','Wednesday 4 blocks. Thursday 6 blocks.')
                    assert lab.locator('.arrival-bar span').count()==10
                    press('One bike per block','Wednesday 8 blocks. Thursday 12 blocks.')
                    assert lab.locator('.arrival-bar span').count()==20
            elif course['path']=='england':
                if i==0:
                    press('bat','2 found')
                    press('wing','1 found. Bat wing shapes')
                    press('bird','No titles')
                    press('bat','1 found. Bird wing shapes')
                elif i==1:
                    press('Most visits','1. Film')
                    press('Newest update','1. Museum')
                else:
                    press('Free books for everyone.','promise')
                    press('Bring two books.','two?')
                    press('Bring a book.','matches')
            else:
                if i==0:
                    press('Tap','1 so far')
                    press('Tap','matched')
                    press('Change clue','Ready')
                    press('Tap','1 so far')
                    press('Tap','2 so far')
                    press('Tap','matched')
                elif i==1:
                    press('Confirm basket','Oak')
                    page.locator('#leaf-basket').press('ArrowDown')
                    page.keyboard.press('Tab')
                    assert page.locator(':focus').inner_text()=='Confirm basket'
                    page.keyboard.press('Enter')
                    assert 'is in the Maple basket' in lab.inner_text()
                else:
                    press('Next','Clue 2')
                    press('Replay','Again. Clue 2')
                    press('Back','Clue 1')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            if args.axe:
                problems = page.evaluate("""async () => (await axe.run(document.getElementById('computing-lab'),
                  {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>v.id)""")
                assert not problems,problems
            page.locator('#coach-again').press('Enter')
            assert lab.is_hidden() and not lab.text_content()
            print(course['year'],lesson['title'],'passed')
    page.select_option('#course-path','england')
    page.select_option('#course-stage','ks3')
    page.select_option('#course-subject','Computing')
    page.locator('#course-steps button').nth(1).press('Enter')
    page.click('#course-discuss')
    page.fill('#tutor-question','1-1-0-1.')
    page.click('#ask-tutor')
    prompt = courses[2]['lessons'][1]['coach']['method']['prompt']
    page.wait_for_function("prompt => document.getElementById('tutor-answer').textContent.includes(prompt)", arg=prompt)
    print('Hyphenated binary transcript opened the method question')
    assert not errors,errors
    browser.close()
