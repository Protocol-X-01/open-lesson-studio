"""Exercise the teacher prediction board offline at phone width."""
import argparse
from itertools import product
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
parser.add_argument('--axe',type=Path,help='Optional local axe.min.js')
parser.add_argument("--primary", action="store_true")
args = parser.parse_args()
courses = [c for c in json.loads((root/'courses/pathways.json').read_text())
           if c['stage']==('ks2' if args.primary else 'ks3') and c['subject']=='Science']
assert {c['path'] for c in courses}=={'england','us'}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},offline=True,reduced_motion='reduce')
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    if args.axe:
        page.add_script_tag(path=str(args.axe))
    def scan(state):
        if args.axe:
            violations = page.evaluate("""async () => (await axe.run({runOnly:{type:'tag',
                values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations
                .map(v => [v.id,v.nodes.map(n => n.target)])""")
            assert not violations,(state,violations)
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    panel = page.locator('#teacher-science-lab')
    board = page.locator('#tutor-answer')
    buttons = page.locator('#teacher-decisions')
    def ask(text):
        page.fill('#tutor-question',text)
        page.click('#ask-tutor')
    def pick(text):
        button = buttons.get_by_text(text,exact=True)
        button.focus()
        page.keyboard.press('Enter')
    def check_setup(task):
        fields = panel.locator('select').all()
        check = panel.locator('#check-lab-setup')
        note = panel.locator('#setup-guidance')
        before = (board.inner_text(),buttons.locator('button').all_inner_texts(),snapshot())
        for target in task['setups']:
            for field,value in zip(fields,target['values'],strict=True):
                field.select_option(value=value)
            check.focus()
            page.keyboard.press('Enter')
            assert note.inner_text().endswith(target['prompt']),note.inner_text()
            assert note.evaluate('el=>document.activeElement===el')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for field in fields:
                original = field.input_value()
                other = field.evaluate('f=>[...f.options].find(o=>o.value!==f.value).value')
                field.select_option(value=other)
                assert note.is_hidden()
                ask('Could you check my settings?')
                guide = note.inner_text()
                assert 'check again' in guide and any(
                    f.evaluate('f=>f.labels[0].firstChild.textContent+` is set to `+f.selectedOptions[0].text') in guide
                    for f in fields),guide
                assert field.input_value()==other
                field.select_option(value=original)
            check.click()
            panel.get_by_text('Reset experiment',exact=True).click()
            assert note.is_hidden()
        assert before==(board.inner_text(),buttons.locator('button').all_inner_texts(),snapshot())
    def snapshot():
        return page.evaluate('window.studioReview.snapshot()')
    cases = json.loads((root/'docs/evaluation/science-cases.json').read_text())
    explanations = json.loads((root/'docs/evaluation/science-reasoning.json').read_text())
    if args.primary:
        rows = json.loads((root/'docs/evaluation/primary-science-cases.json').read_text())
        cases = [(r,i,None,q,'What should I try?') for r,i,q,_,_ in rows]
        explanations = [row[3:] for row in rows]
        expected = {
            ('england',0): [f'Total, {n} out of 5.' for n in [1,3,0,2,3,5,2,4]],
            ('england',1): [f'casts a {n} cm shadow.' for n in [8,12,16]],
            ('england',2): [f'casts a {n} cm shadow.' for n in [8,12,12,18,16,24]],
            ('us',0): ['moved 1 inch' if n else 'stayed still' for n in [1,0,0,0,1,1]],
            ('us',1): ['moving '+d+'.' for d in ['apart','together','together','apart']],
            ('us',2): ['One point.' if n else 'No point.' for n in [0,0,0,1,1,1,0,1]]
        }
    reasons = {row['title']:row for row in json.loads((root/'docs/evaluation/science-explanations.json').read_text())}
    for (region,i,teacher,question,follow),(mistake,observation) in zip(cases,explanations,strict=True):
        course = next(c for c in courses if c['path']==region)
        lesson = course['lessons'][i]
        lab = lesson['coach']['investigation']
        page.evaluate('([c,i])=>window.studioLibrary.openCourse(c,i)',[course,i])
        page.click('#course-discuss')
        schedule = snapshot()
        ask(question)
        assert board.inner_text()==lab['probe'],board.inner_text()
        ask(follow)
        assert board.inner_text()==lab['experiment'],board.inner_text()
        assert page.evaluate("document.activeElement.id")=='teacher-reply'
        assert page.evaluate('s=>window.studioReplyPreview(s)',lab['observations'][0])==lab['answer']
        assert not page.evaluate('s=>window.studioReplyPreview(s)','not '+lab['answer'])
        scan(lesson['title']+' prediction')
        order = buttons.locator('button').all_text_contents()
        pick('Try the model')
        assert panel.locator('summary').evaluate('s=>s===document.activeElement')
        if args.primary:
            fields = panel.locator('select').all()
            settings = product(*(range(f.locator('option').count()) for f in fields))
            for indices,result in zip(settings,expected[region,i],strict=True):
                for field,index in zip(fields,indices,strict=True):
                    field.select_option(index=index)
                actual = panel.locator('[role=status]').inner_text()
                assert result in actual,(region,i,indices,result,actual)
            panel.get_by_text('Reset experiment',exact=True).click()
            assert all(f.evaluate('el=>el.selectedIndex')==0 for f in fields)
        check_setup(lab)
        field = panel.locator('select').last
        field.focus()
        page.keyboard.press('End')
        report = panel.locator('[role=status]').inner_text()
        assert report and page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        scan(lesson['title']+' open model')
        if not args.primary and region=='england' and i==0:
            for prompt,fragment,followup in [
                ('Why do leaves turn yellow?', 'chlorophyll', 'Where was the yellow?'),
                ('Why do puddles disappear on a cool day?', 'evaporate', 'Does it have to boil?'),
                ('How does a violin make sound?', 'bridge', 'What does the finger change?'),
                ('How does a magnet attract a paper clip?', 'steel', 'Do all metals stick?'),
                ('Why does a pencil look bent in water?', 'refraction', 'Is the pencil really bent?'),
                ('What causes thunder?', 'pressure wave', 'Why does it rumble?')]:
                ask(prompt)
                assert fragment in board.inner_text(),board.inner_text()
                pick(followup)
                assert followup not in buttons.locator('button').all_inner_texts()
                if followup=='What does the finger change?':
                    ask('It gets lower')
                    assert 'vibrating stretch' in board.inner_text()
                    ask('It gets higher')
                    assert 'pitch rises' in board.inner_text()
                    pick('Test my idea')
                    assert '30 cm' in board.inner_text()
                    scan('test a violin claim')
                    pick('It gets longer')
                    assert 'Compare the two gaps' in board.inner_text()
                    scan('violin claim retry')
                    pick('Another way')
                    assert '30 cm' in board.inner_text() and 'Compare the two gaps' not in board.inner_text()
                    scan('alternate violin clue')
                    pick('Check my reasoning')
                    assert 'Which measurement' in board.inner_text()
                    scan('reason comparison')
                    pick('The mark under your finger')
                    assert 'Trace just' in board.inner_text() and 'higher pitch' not in board.inner_text()
                    scan('reason retry')
                    ask('second')
                    assert 'fixed bridge' in board.inner_text() and 'higher pitch' in board.inner_text()
                    scan('reason explanation')
                pick('Return to my experiment')
                assert order==buttons.locator('button').all_inner_texts()
                assert panel.locator('[role=status]').inner_text()==report
                assert not page.is_checked('#use-previous')
                assert page.locator('#followup-option').is_hidden()
        ask('How do clouds form over mountains?')
        assert 'water vapour condenses' in board.inner_text()
        ask('Does air condense?')
        assert 'other gases' in board.inner_text()
        pick('What if the air is dry?')
        assert 'Which wind needs less cooling' in board.inner_text()
        ask('What is photosynthesis?')
        assert panel.is_hidden() and not panel.locator('select').count()
        ask('What is a habitat?')
        pick('Return to my experiment')
        assert board.inner_text()==lab['experiment']
        assert buttons.locator('button').all_text_contents()==order
        assert panel.locator('[role=status]').inner_text()==report
        pick(lab['alternative'])
        assert board.inner_text()==lab['retry']
        assert buttons.locator('button').all_text_contents()==order
        assert panel.locator('[role=status]').inner_text()==report
        ask(lab['observations'][0])
        assert board.inner_text()==lab['reason']+' '+lab['extend'],board.inner_text()
        assert snapshot()==schedule
        pick('Back to the lesson question')
        assert panel.is_hidden() and not panel.locator('select').count()
        assert board.inner_text()==lesson['try']
        pick('Investigate together')
        assert board.inner_text()==lab['probe']
        pick('Test a prediction')
        pick(lab['alternative'])
        pick(lab['alternative'])
        assert board.inner_text().startswith(lab['reason']) and snapshot()==schedule
        step = lab['evidence']
        pick('Teach it back')
        sample = reasons[lesson['title']]
        ask(sample['correction'])
        assert board.inner_text()==step['experiment'],board.inner_text()
        evidence_order = buttons.locator('button').all_inner_texts()[:2]
        for kind in ['probe','review']:
            claim = sample[kind][0]
            assert not page.evaluate('s=>window.studioReplyPreview(s)',claim)
            ask(claim)
            assert board.inner_text()==step['reasoning'][kind],board.inner_text()
            assert buttons.locator('button').all_inner_texts()[:2]==evidence_order
            assert snapshot()==schedule
        scan(lesson['title']+' explanation check')
        pick('Compare with the explanation')
        assert board.inner_text()==step['reason']
        pick('Teach it back')
        ask(observation)
        assert board.inner_text()==step['experiment'],board.inner_text()
        pick(step['alternative'])
        assert board.inner_text()==step['retry']
        ask(step['answer'])
        assert board.inner_text()==step['reason']
        pick('Back to the lesson question')
        pick('Investigate together')
        pick('Test a prediction')
        pick('Try the model')
        reading = panel.locator('[role=status]').inner_text()
        ask(mistake)
        assert board.inner_text()==step['challenge']+' '+step['experiment'],board.inner_text()
        assert panel.locator('[role=status]').inner_text()==reading
        assert page.evaluate('s=>window.studioReplyPreview(s)',step['answer'])==step['answer']
        assert not page.evaluate('s=>window.studioReplyPreview(s)','not '+step['answer'])
        assert not page.evaluate('window.studioReplyPreview("two")')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        check_setup(step)
        panel.locator('#check-lab-setup').click()
        scan(lesson['title']+' reasoning')
        pick(step['alternative'])
        pick(step['alternative'])
        assert board.inner_text()==step['reason'] and snapshot()==schedule
        ask('What is a habitat?')
        assert 'Return to my experiment' in buttons.all_inner_texts()[0]
        page.click('#stage-close')
        page.click('#course-discuss')
        ask('What is a habitat?')
        assert 'Return to my experiment' not in buttons.all_inner_texts()[0]
        page.click('#stage-close')
        assert not panel.locator('select').count()
    prompts = set()
    for name in ['Maya','Anika','Daniel','Rafael','Robin','Samira','Alex','Elena']:
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{name}"]')
        page.evaluate('([c,i])=>window.studioLibrary.openCourse(c,i)',[course,i])
        page.click('#course-discuss')
        assert name in page.inner_text('#stage-name')
        pick('Investigate together')
        assert board.inner_text()==lab['probe']
        pick('Test a prediction')
        ask('Check my setup')
        assert panel.locator('#setup-guidance').inner_text().startswith(name+' · ')
        pick(lab['answer'])
        assert not panel.locator('#check-lab-setup').count()
        pick('Teach it back')
        prompts.add(board.inner_text())
        pick('Test my reasoning')
        assert board.inner_text()==lab['evidence']['experiment']
        pick(lab['evidence']['answer'])
        pick('Teach it back')
        pick('See the explanation')
        assert board.inner_text().startswith(lab['reason'])
        page.click('#stage-close')
    assert len(prompts)==8
    assert not errors,errors
    browser.close()
    print('Six offline prediction boards passed keyboard, retry, preview, reset and review checks.')
