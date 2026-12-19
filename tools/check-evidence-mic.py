"""Measure spoken review questions and check deliberate edits using local synthetic speech."""
import argparse
import json
import shutil
import tempfile

from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--measure',action='store_true')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
cases = [('england-ks1-english/0/evidence',1,'Robin','At first light?', 'At first light'),
         ('us-ks1-english/0/evidence',0,'Maya','Is it the name on the handle?', 'name on the handle')]
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    if not args.measure:
        cases.append(('us-ks1-english/0/evidence',0,'Daniel','I choose the first one.',None))
    for key,variant,teacher,question,target in cases:
        sample = synthetic(origin,folder,question,teacher)
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+sample])
        page = browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        page.click('#stage-close')
        page.evaluate('s=>studioReview.restore(s)',dict(version=1,records={key:dict(due=1,gap=3,variant=variant)}))
        page.click('#review-list summary')
        page.click('#review-start')
        snapshot = 'studioReview.snapshot()'
        saved = page.evaluate(snapshot)
        options = page.locator('#review-options button')
        deliberate = target is None
        if deliberate:
            target = options.first.inner_text()
        answer = options.get_by_text(target,exact=True)
        number = answer.get_attribute('data-number')
        draft = page.locator('#spoken-draft')
        confirm = page.locator('#spoken-use')
        match = page.locator('#spoken-match')
        def record():
            page.click('[data-speak-answer=recall]')
            page.click('#mic-start')
            page.wait_for_timeout(4100)
            page.click('#mic-finish')
            draft.wait_for(timeout=90000)
        record()
        heard = draft.input_value()
        live = dict(teacher=teacher,question=question,heard=heard,preview=match.inner_text())
        if deliberate:
            print(json.dumps(live,ensure_ascii=False),flush=True)
            assert confirm.is_enabled() and match.inner_text().endswith(answer.get_attribute('aria-label')),live
            assert page.evaluate(snapshot)==saved and not page.is_visible('#review-step')
            confirm.press('Enter')
            assert page.is_visible('#review-step') or page.is_visible('#review-clue')
            assert not errors,errors
            browser.close()
            continue
        results = {}
        for text in [target+'?', 'Option '+number+'?', 'Is it '+target, 'Maybe '+target, target]:
            draft.fill(text)
            results[text]=confirm.is_enabled()
        print(json.dumps(dict(**live,enabled=results),ensure_ascii=False),flush=True)
        assert page.evaluate(snapshot)==saved and not errors
        if args.measure:
            browser.close()
            continue
        assert not any(results.values())
        draft.fill(heard)
        assert confirm.is_disabled(),live
        group = page.locator('#spoken-replacements')
        def exercise_choices():
            for option in options.all():
                label = option.inner_text()
                position = option.get_attribute('data-number')
                for phrase in [label, label+'?', 'option '+position,'I choose option '+position+'?',
                               'I choose '+label+'？','I choose '+label+'؟','I choose not '+label]:
                    draft.fill(phrase)
                    assert confirm.is_disabled(),phrase
                for phrase in ['I choose option '+position,'I pick '+label+'.']:
                    draft.fill(phrase)
                    assert confirm.is_enabled() and match.inner_text().endswith(option.get_attribute('aria-label')),phrase
            assert page.evaluate(snapshot)==saved
            assert group.evaluate('g=>g.scrollWidth<=g.clientWidth')
        exercise_choices()
        draft.fill(heard)
        label = answer.get_attribute('aria-label')
        with page.expect_request('**/api/speech/speak') as replay:
            group.get_by_role('button',name='Hear '+number,exact=True).press('Enter')
        assert replay.value.post_data_json==dict(teacher=teacher,text=label)
        page.wait_for_function('document.querySelector("#spoken-status").textContent.includes("before you confirm")')
        assert draft.input_value()==heard and confirm.is_disabled()
        group.get_by_text(label,exact=True).press('Enter')
        assert confirm.is_enabled() and match.inner_text().endswith(label)
        group.get_by_text('Restore my draft',exact=True).press('Enter')
        assert draft.input_value()==heard and confirm.is_disabled()
        group.get_by_text(label,exact=True).press('Enter')
        confirm.press('Enter')
        assert page.is_visible('#review-step') and page.evaluate(snapshot)==saved
        record()
        exercise_choices()
        draft.fill("I'm not sure")
        assert confirm.is_enabled() and page.evaluate(snapshot)==saved
        confirm.press('Enter')
        assert 'tomorrow' in page.inner_text('#review-feedback')
        assert page.evaluate(snapshot)['records'][key]['gap']==1
        assert not errors,errors
        browser.close()
