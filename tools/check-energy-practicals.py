"""Check practical instructions, empty records and printable workbooks offline."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()
with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce',viewport={'width':320,'height':640})
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('request',lambda request: errors.append(request.url) if request.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.evaluate("""() => {
      window.print=()=>{};
      window.utterances=[];
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>[{localService:true,lang:'en-GB'}],
        addEventListener(){},removeEventListener(){},cancel(){},
        speak(part){utterances.push(part.text);part.onend();}
      }});
      window.SpeechSynthesisUtterance = class {constructor(text){this.text=text;}};
      studioReview.restore({version:1,records:{}});
    }""")
    before = page.evaluate('studioReview.snapshot()')
    for key,step in [('england-ks4-science',1),('us-ks4-science',0)]:
        practical = page.evaluate("""([key,i])=>{
          const course=schoolLibrary.courses.find(c=>c.id===key);
          studioLibrary.openCourse(course,i);
          document.getElementById('school-courses').open=true;
          return course.lessons[i].practical;
        }""",[key,step])
        details = page.locator('#course-practical')
        assert details.is_visible() and not details.evaluate('item=>item.open'),(key,details.evaluate('el=>[el.hidden,el.open]'),errors)
        details.locator(':scope > summary').press('Enter')
        body = details.locator('#course-practical-body')
        count = len(practical['table']['rows'])
        assert body.get_by_role('rowheader').count()==count
        assert body.locator('tbody td').all_text_contents()==['']*(count*(len(practical['table']['columns'])-1))
        if len(practical['table']['columns'])==4:
            widths = body.get_by_role('columnheader').evaluate_all('cells=>cells.map(cell=>cell.offsetWidth)')
            assert widths[0] > 1.5 * max(widths[1:]),widths
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        details.get_by_role('button',name='Hear the investigation').press('Enter')
        speech = ' '.join(page.evaluate('utterances')).strip()
        assert practical['title'] in speech and practical['questions'][-1] in speech
        page.evaluate('utterances.length=0')
        form = details.locator('.measurement-form')
        assert form.is_visible()
        form.get_by_role('button',name='Compare readings').press('Enter')
        assert 'smallest thermometer step' in form.get_by_role('status').inner_text()
        values = ({'resolution':'0.5','room0':'27','wrappedStart0':'18','wrappedEnd0':'20',
                   'bareStart0':'18','bareEnd0':'24','room1':'27','wrappedStart1':'19',
                   'wrappedEnd1':'21.1','bareStart1':'19.2','bareEnd1':'24.2'}
                  if step else
                  {'resolution':'1','coolMass0':'100','roomMass0':'100','coolStart0':'16',
                   'roomStart0':'22','mixed0':'20','coolMass1':'100','roomMass1':'100',
                   'coolStart1':'16','roomStart1':'22','mixed1':'19.5','coolMass2':'200',
                   'roomMass2':'100','coolStart2':'15','roomStart2':'24','mixed2':'17.5'})
        for name,value in values.items():
            form.locator(f'input[name="{name}"]').fill(value)
        form.get_by_role('button',name='Compare readings').press('Enter')
        status = form.get_by_role('status')
        assert ('supports slower warming' if step else 'Ideal prediction about 18 degrees') in status.inner_text()
        if not step:
            assert 'Third mix' in status.inner_text() and 'how consistent your procedure was' in status.inner_text()
            optional = [name for name in values if name.endswith('2')]
            for name in optional:
                form.locator(f'input[name="{name}"]').fill('')
            form.get_by_role('button',name='Compare readings').press('Enter')
            assert status.locator('li').count()==2
            form.locator('input[name="coolMass2"]').fill('200')
            form.get_by_role('button',name='Compare readings').press('Enter')
            assert 'Enter every reading' in status.inner_text()
            for name in optional:
                form.locator(f'input[name="{name}"]').fill(values[name])
        changed = 'room0' if step else 'mixed0'
        reading = form.locator(f'input[name="{changed}"]')
        reading.fill('23' if step else '23.1')
        assert status.inner_text()==''
        form.get_by_role('button',name='Compare readings').press('Enter')
        assert ('above the room' if step else 'outside the two starting temperatures') in status.inner_text()
        reading.fill(values[changed])
        form.get_by_role('button',name='Compare readings').press('Enter')
        assert page.evaluate('studioReview.snapshot()')==before
        saved = page.evaluate('studioLibrary.snapshot()')
        page.click('#print-course')
        sheet = page.locator('#print-sheet')
        assert sheet.locator('.worksheet .practical-table').count()==1
        assert sheet.locator('.answer-key .practical-table').count()==0
        assert sheet.locator('.worksheet .practical-table tbody td').all_text_contents()==['']*(count*(len(practical['table']['columns'])-1))
        for size in ['A4','Letter']:
            page.click('#print-course')
            destination = Path(temp)/'workbook.pdf'
            page.pdf(path=str(destination),format=size)
            rendered = subprocess.check_output(['pdftotext','-layout',str(destination),'-'],text=True)
            assert 'Compare your readings' not in rendered and 'Bare minus wrapped' not in rendered
            pages = rendered.split('\f')
            matches = [i for i,text in enumerate(pages) if practical['title'] in text]
            assert len(matches)==1 and 'Checks and feedback' in rendered,(size,key)
            title_page = matches[0]
            assert practical['table']['columns'][0] in pages[title_page]
            assert 'Explain your evidence' in pages[title_page],(size,key,title_page)
        page.fill('#course-response','Synthetic work for a personal copy.')
        page.click('#print-with-answers')
        assert 'Synthetic work for a personal copy.' in sheet.text_content()
        assert 'Compare your readings' not in sheet.text_content()
        assert sheet.locator('.practical-table tbody td').all_text_contents()==['']*(count*(len(practical['table']['columns'])-1))
        page.fill('#course-response','')
        page.evaluate("dispatchEvent(new Event('afterprint'))")
        assert sheet.locator('*').count()==0
        form.locator('input[name="resolution"]').fill('0.1')
        assert status.inner_text()==''
        form.get_by_role('button',name='Clear readings').press('Enter')
        assert not any(form.locator('input').evaluate_all('inputs=>inputs.map(input=>input.value)'))
        form.locator('input[name="resolution"]').fill('1')
        page.evaluate('saved=>studioLibrary.restore(saved)',saved)
        details.locator(':scope > summary').press('Enter')
        assert not any(form.locator('input').evaluate_all('inputs=>inputs.map(input=>input.value)'))
        page.locator('#course-steps button').nth(2).press('Enter')
        assert not details.is_visible()
        assert page.evaluate('studioReview.snapshot()')==before
    assert not errors,errors
    print('Two offline practicals passed keyboard, simulated read-aloud, blank logs and A4/Letter workbooks.')
    browser.close()
