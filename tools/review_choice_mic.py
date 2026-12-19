"""Exercise review choice previews with synthetic speech on the local server."""
import json
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic


def check_choices(origin, cases, teacher, measure_only, wrong_choices, guidance, *, require_match=False, digit_cases=None):
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
        for key,variant,first,utterance,target in cases:
            sample = synthetic(origin,folder,utterance,teacher=teacher)
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
                '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
                '--use-file-for-fake-audio-capture='+sample])
            page = browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(origin)
            page.click('#welcome-skip')
            page.evaluate('s=>studioReview.restore(s)',dict(version=1,records={key:dict(due=1,gap=3,variant=variant)}))
            page.click('#review-list summary')
            page.click('#review-start')
            options = page.locator('#review-options')
            if first:
                page.check('#review-first')
                options.get_by_text(first,exact=True).click()
                page.fill('#review-writing','private draft')
                page.click('#review-example')
            saved = page.evaluate('studioReview.snapshot()')
            labels = options.locator('button').evaluate_all("bs=>bs.map(b=>[b.textContent,b.getAttribute('aria-label')])")
            page.click('[data-speak-answer=recall]')
            if digit_cases is not None:
                digit = (key,variant) in digit_cases
                assert page.is_visible('#count-mode') == digit
                assert not page.is_checked('#count-only')
                if digit:
                    page.check('#count-only')
            page.click('#mic-start')
            page.wait_for_timeout(4100)
            page.click('#mic-finish')
            draft = page.locator('#spoken-draft')
            draft.wait_for(timeout=90000)
            confirm = page.locator('#spoken-use')

            def preview():
                text = page.inner_text('#spoken-match')
                if confirm.is_disabled():
                    assert 'No clear match' in text, text
                    return None
                return next(value for value,label in labels if text.endswith(label))

            raw = draft.input_value()
            matched = preview()
            print(json.dumps(dict(utterance=utterance,target=target,transcript=draft.input_value(),preview=matched)),flush=True)
            assert page.evaluate('studioReview.snapshot()')==saved and not page.inner_text('#review-feedback')
            if not measure_only:
                assert matched == target or (matched is None and not require_match), (matched,target)
                replacements = page.locator('#spoken-replacements button:visible')
                assert replacements.all_text_contents()==[label for _,label in labels]
                assert page.locator('#spoken-answer-dialog').evaluate('d=>d.scrollWidth<=d.clientWidth')
                for index,(value,label) in enumerate(labels):
                    replacements.nth(index).press('Enter')
                    assert page.locator('#spoken-match:focus').count()
                    assert preview()==value
                    assert page.evaluate('studioReview.snapshot()')==saved
                replacements.last.press('Enter')
                assert draft.input_value()==raw and preview()==matched
                if digit_cases is not None and target and target.startswith('0') and set(target) <= {'0','1'}:
                    draft.fill(target.lstrip('0'))
                    assert preview() is None
                for invalid in ['not '+utterance,utterance+' or option two','-'+utterance]:
                    draft.fill(invalid)
                    assert preview() is None
                draft.fill(utterance)
                assert preview()==target,utterance
                assert page.evaluate('studioReview.snapshot()')==saved
                if target:
                    if matched:
                        draft.fill(raw)
                        assert preview()==target
                    else:
                        draft.fill(raw)
                        replacements.nth([value for value,_ in labels].index(target)).click()
                        assert preview()==target
                    confirm.click()
                    if first:
                        assert page.input_value('#review-writing')=='private draft' and page.is_visible('#review-explain')
                        assert page.evaluate('studioReview.snapshot()')==saved
                    elif target in wrong_choices:
                        assert page.is_visible('#review-clue') and page.evaluate('studioReview.snapshot()')!=saved
                    else:
                        assert page.is_visible('#review-step') and page.evaluate('studioReview.snapshot()')==saved
                else:
                    assert guidance in page.inner_text('#spoken-match')
                    page.keyboard.press('Escape')
                    assert page.evaluate('studioReview.snapshot()')==saved
                assert not page.text_content('#spoken-replacements') and not draft.input_value()
            assert not errors,errors
            browser.close()
