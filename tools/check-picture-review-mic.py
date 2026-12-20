"""Verify explicit speech confirmation at both steps of a picture review."""
import argparse
import shutil
import tempfile
from playwright.sync_api import sync_playwright
from synthetic_voice import synthetic

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
origin=f'http://127.0.0.1:{parser.parse_args().port}'
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    wav=synthetic(origin,folder,'I choose the right.',teacher='Maya')
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
        '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+wav])
    page=browser.new_page(viewport={'width':320,'height':640},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin)
    page.click('#welcome-skip')
    key='early/Science/0'
    saved=dict(version=1,records={key:dict(gap=3,due=1)})
    page.evaluate('s=>studioReview.restore(s)',saved)
    page.click('#review-list summary')
    page.click('#review-start')
    for choice in ['Right','Down']:
        page.click('[data-speak-answer=recall]')
        page.click('#mic-start')
        page.wait_for_selector('#mic-finish')
        page.wait_for_timeout(3600)
        page.click('#mic-finish')
        page.wait_for_selector('#spoken-use',timeout=60000)
        assert page.get_attribute('#review-picture','aria-label') in page.inner_text('#spoken-question')
        draft=page.locator('#spoken-draft')
        print('Synthetic transcript',draft.input_value(),page.inner_text('#spoken-match'),flush=True)
        if choice=='Right':
            assert 'Right' in page.inner_text('#spoken-match')
        else:
            assert page.is_disabled('#spoken-use')
        draft.fill('not '+choice)
        assert page.is_disabled('#spoken-use')
        draft.fill('I choose the '+choice+' or something else')
        assert page.is_disabled('#spoken-use')
        replacements=page.locator('#spoken-replacements')
        prior=draft.input_value()
        replacements.get_by_role('button',name=choice).press('Enter')
        assert choice in page.inner_text('#spoken-match') and page.evaluate('studioReview.snapshot()')==saved
        replacements.get_by_text('Restore my draft').click()
        assert draft.input_value()==prior and page.is_disabled('#spoken-use')
        replacements.get_by_role('button',name=choice).click()
        assert choice in page.inner_text('#spoken-match') and page.evaluate('studioReview.snapshot()')==saved
        page.click('#spoken-use')
    assert page.evaluate('studioReview.snapshot()')['records'][key]['gap']==7
    assert 'Both choices fit' in page.inner_text('#review-feedback') and not errors,errors
    print('Edited and explicitly confirmed both steps, interval increased once')
    browser.close()
