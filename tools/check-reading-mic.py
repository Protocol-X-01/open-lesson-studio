"""Exercise reading questions with synthetic Chromium input and the local voice pack."""
import argparse
import json
from pathlib import Path
import re
import shutil
import tempfile

from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--measure',action='store_true',help='Record previews without submitting')
modes = parser.add_mutually_exclusive_group()
modes.add_argument('--discussion',action='store_true',help='Ask about a quotation and a reason together')
modes.add_argument('--corrections',action='store_true',help='Listen to choices before repairing two recorded mismatches')
modes.add_argument('--follow-up',action='store_true',help='Speak a quotation with a reason on fresh passages')
modes.add_argument('--reasons',action='store_true',help='Speak a quotation with a supporting or conflicting reason')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
root = Path(__file__).resolve().parents[1]
courses = [c for c in json.loads((root/'courses/pathways.json').read_text()) if c['lessons'][0].get('readingPassage')]
teachers = list(json.loads((root/'teacher-introductions.json').read_text()))
cases = [
    (0,0,False,'alternative','What about the seafront?'),
    (0,1,False,'answer','What about tapping along?'),
    (0,2,False,'alternative','What about the star?'),
    (1,0,False,'answer','What about the room tag?'),
    (1,1,False,'answer','What about the door?'),
    (1,2,False,'alternative','What about another week?'),
    (0,0,True,'alternative','Why not?'),
    (1,2,True,'alternative','Why was that wrong?'),
]
if args.discussion:
    teachers = ['Robin','Maya']
    cases = [(0,0,False,'answer','Is it at dusk because it gets dark at dusk?'),
             (1,2,False,'answer','Could it be on Friday because it tells us how long?')]
elif args.corrections:
    rotation = [json.loads(line) for line in (root/'docs/evaluation/reading-rotation.jsonl').read_text().splitlines()]
    samples = [next(row for row in rotation if row['phrase']==phrase)
               for phrase in ('At dusk','Hear the sea below')]
    teachers = [row['voice'] for row in samples]
    cases = [(0,i,False,row['side'],row['phrase']) for i,row in enumerate(samples)]
elif args.follow_up:
    cases = [
        (0,0,False,'answer','At dawn because the sun is coming up.'),
        (1,2,False,'answer','Thirty minutes because it lasts half an hour.'),
    ]
    teachers = ['Daniel','Maya']
elif args.reasons:
    cases = [
        (1,0,False,'answer','Room tag because it shows the room number.'),
        (1,2,False,'answer','On Friday because it tells us how long.'),
    ]
    teachers = ['Daniel','Maya']
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    for teacher,(region,index,reason,side,text) in zip(teachers,cases,strict=True):
        course = courses[region]
        reading = course['lessons'][index]['coach']['reading']
        hunt = reading['nextHunt' if args.follow_up else 'hunt']
        task = hunt['why'] if reason else hunt
        wav = synthetic(origin,folder,text,teacher)
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+wav])
        page = browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        spoken = []
        page.on('request',lambda r: spoken.append(r.post_data_json) if r.url==origin+'/api/speech/speak' else None)
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        page.click('#stage-close')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('([c,i])=>window.studioLibrary.openCourse(c,i)',[course,index])
        page.click('#course-discuss')
        page.click('#teacher-game')
        assert page.inner_text('#teacher-name').strip()==teacher
        choices = page.locator('#teacher-decisions [data-spoken-choice]')
        if args.follow_up:
            page.click('#teacher-clue')
            choices.get_by_text(reading['hunt']['answer'],exact=True).click()
            choices.get_by_text(reading['hunt']['why']['answer'],exact=True).click()
            page.get_by_role('button',name='Try the same skill',exact=True).click()
            assert hunt['guide'] in page.inner_text('#tutor-answer')
        if reason:
            choices.get_by_text(hunt['answer'],exact=True).click()
            choices.get_by_text(task[side],exact=True).click()
        before = page.inner_text('#tutor-answer')
        order = choices.all_text_contents()
        page.click('[data-speak-answer=tutor]')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(6900 if args.discussion else 5600 if args.reasons or args.follow_up else 4200)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=60000)
        heard = page.input_value('#spoken-draft')
        preview = page.inner_text('#spoken-match')
        expected = 'Think about “'+task[side]+'”'
        if args.reasons or args.follow_up:
            expected = 'You chose “'+task[side]+'” and gave a reason'
        if args.corrections:
            assert task[side]==text
            expected = 'selects “'+text+'”'
        matched = expected in preview
        print(json.dumps(dict(teacher=teacher,text=text,heard=heard,preview=preview,matched=matched),ensure_ascii=False),flush=True)
        assert page.inner_text('#tutor-answer')==before and not page.input_value('#tutor-question')
        if args.discussion and not args.measure:
            assert not page.evaluate('input=>window.studioReplyDraft(input).choice',heard),heard
            group = page.locator('#spoken-replacements')
            parts = re.fullmatch(r'(is it |could it be )(.+?)([?,]? because .+)',heard,re.I)
            assert parts,heard
            prefix,_,suffix = parts.groups()
            # A mid-sentence question mark must survive a correction.
            page.fill('#spoken-draft','The wrong words? Because I think so.')
            group.get_by_text(task[side],exact=True).press('Enter')
            assert page.input_value('#spoken-draft')==task[side]+'? Because I think so.'
            assert 'Think about' in page.inner_text('#spoken-match')
            group.get_by_text('Restore my draft',exact=True).press('Enter')
            page.fill('#spoken-draft',heard)
            for label in order:
                group.get_by_text(label,exact=True).press('Enter')
                assert page.input_value('#spoken-draft')==prefix+label+suffix
                assert 'Think about “'+label+'”' in page.inner_text('#spoken-match')
                assert page.inner_text('#tutor-answer')==before and not page.input_value('#tutor-question')
            group.get_by_text('Restore my draft',exact=True).press('Enter')
            assert page.input_value('#spoken-draft')==heard
            group.get_by_text(task[side],exact=True).press('Enter')
            page.click('#spoken-use')
            assert page.input_value('#tutor-question')==prefix+task[side]+suffix and page.inner_text('#tutor-answer')==before
            page.click('#ask-tutor')
            board = page.inner_text('#tutor-answer')
            assert (task['askAnswer'] if region==0 else task['link']['probe']) in board,board
            assert board.endswith(task['prompt']) and hunt['explain'] not in board and choices.all_text_contents()==order
            print(json.dumps(dict(edited=prefix+task[side]+suffix,board=board),ensure_ascii=False),flush=True)
        elif args.corrections and not args.measure:
            assert matched or 'No single choice' in preview, preview
            original = samples[index]['heard']
            page.fill('#spoken-draft',original)
            assert 'No single choice' in page.inner_text('#spoken-match')
            group = page.locator('#spoken-replacements')
            for number,label in enumerate(order,1):
                listen = group.get_by_role('button',name=f'Hear {number}',exact=True)
                listen.press('Enter')
                page.wait_for_function('document.querySelector("#spoken-status").textContent.startsWith("Check the words before")')
                assert spoken[-1]==dict(teacher=teacher,text=label),spoken
                assert listen.get_attribute('aria-pressed')=='false'
                assert page.input_value('#spoken-draft')==original and not page.input_value('#tutor-question')
                assert page.inner_text('#tutor-answer')==before and choices.all_text_contents()==order
            assert group.evaluate('g=>g.scrollWidth<=g.clientWidth')
            group.get_by_role('button',name='Hear 1',exact=True).press('Enter')
            page.wait_for_selector('#spoken-replacements [aria-pressed=true]')
            choose = group.get_by_text(text,exact=True)
            choose.press('Enter')
            assert not group.locator('[aria-pressed=true]').count()
            assert expected in page.inner_text('#spoken-match')
            group.get_by_text('Restore my draft',exact=True).press('Enter')
            assert page.input_value('#spoken-draft')==original
            choose.press('Enter')
            page.click('#spoken-use')
            assert page.input_value('#tutor-question')==text and page.inner_text('#tutor-answer')==before
            page.click('#ask-tutor')
            board = page.inner_text('#tutor-answer')
            assert (hunt['why']['prompt'] if side=='answer' else hunt['clue']) in board,board
            assert hunt['explain'] not in board
            print(json.dumps(dict(replayed=original,options=order,confirmed=text,board=board),ensure_ascii=False),flush=True)
        elif not args.measure:
            assert 'selects' not in preview
            group = page.locator('#spoken-replacements')
            if args.follow_up:
                assert matched or 'No single choice' in preview
                page.fill('#spoken-draft','Adorn because the sun is coming up.')
                assert 'No single choice' in page.inner_text('#spoken-match')
                group.get_by_text(task['answer'],exact=True).click()
                assert page.input_value('#spoken-draft')==task['answer']+' because the sun is coming up.'
                group.get_by_text('Restore my draft',exact=True).click()
                page.fill('#spoken-draft',heard)
            else:
                assert matched
            if args.reasons or args.follow_up:
                group.get_by_text(task['alternative'],exact=True).click()
                revised = page.input_value('#spoken-draft')
                assert revised.startswith(task['alternative']) and revised.split('because')[-1]==heard.split('because')[-1]
                assert 'gave a reason' in page.inner_text('#spoken-match') and page.inner_text('#tutor-answer')==before
                group.get_by_text('Restore my draft',exact=True).click()
            for label in order:
                group.get_by_text('What about “'+label+'”?',exact=True).click()
                assert 'Think about “'+label+'”' in page.inner_text('#spoken-match')
                assert page.inner_text('#tutor-answer')==before
            group.get_by_text('Restore my draft',exact=True).click()
            assert page.input_value('#spoken-draft')==heard and page.inner_text('#spoken-match')==preview
            if not matched:
                group.get_by_text(task['answer'],exact=True).click()
                assert expected in page.inner_text('#spoken-match')
            confirmed = page.input_value('#spoken-draft')
            page.click('#spoken-use')
            assert page.input_value('#tutor-question')==confirmed and page.inner_text('#tutor-answer')==before
            page.click('#ask-tutor')
            board = page.inner_text('#tutor-answer')
            if args.follow_up or (args.reasons and index==0):
                assert board==hunt['explain']
            elif args.reasons:
                assert hunt['link']['probe'] in board and board.endswith(hunt['why']['prompt'])
                assert hunt['explain'] not in board
            else:
                assert task['ask'+side.title()] in board and board.endswith(task['prompt'])
                assert hunt['explain'] not in board and choices.all_text_contents()==order
        assert not errors,errors
        browser.close()
