"""Use synthetic schoolwork and an isolated browser profile. No user files or site data."""
from pathlib import Path
import argparse
import shutil
import subprocess
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
source = parser.parse_args().page.resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    context = browser.new_context(offline=True)
    errors = []
    cancel = set()
    # A shared simulated origin gives two tabs the same local storage, even on
    # browsers that isolate file URLs. Serve the exact archive page from disk.
    origin = 'https://classroom.invalid/'
    context.route(origin+'**',lambda route:route.fulfill(path=source,content_type='text/html'))
    def new_tab(start=True):
        page = context.new_page()
        page.set_default_timeout(5000)
        page.set_default_navigation_timeout(30000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda dialog:dialog.dismiss() if page in cancel else dialog.accept())
        page.goto(origin)
        if start:
            page.click('#welcome-skip')
        page.evaluate('window.print = () => {}')
        return page

    def create(page,name):
        page.click('#new-notebook')
        page.fill('#notebook-nickname',name)
        page.click('#new-notebook-form button')
        page.click('#welcome-skip')
        return page.input_value('#learner-notebook')

    def course(page):
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.select_option('#course-path','england')

    def stale_fields(page):
        return page.evaluate("""()=>[...document.querySelectorAll('body *:not(script)')].filter(e=>
          [e.value,...[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent)]
          .some(s=>/BirchNote|BirchQuery|BirchDraft|BirchTutor|BirchLanguage/.test(s))).map(e=>e.id||e.tagName)""")

    def printed(page,button):
        page.click(button)
        data = page.pdf(format='A4')
        assert not page.locator('#print-sheet').text_content()
        return subprocess.check_output(['pdftotext','-','-'],input=data).decode()

    native = new_tab()
    native.add_init_script("""window.commands = []
      window.studioNativePrint = {postMessage: data => commands.push(data)}""")
    native.reload()
    native.click('#welcome-skip')
    course(native)
    native.fill('#course-response','BirchNative')
    native.click('#print-with-answers')
    assert 'BirchNative' in native.text_content('#print-sheet')
    native.click('#print-course')
    assert native.evaluate('commands') == ['preview']
    assert 'BirchNative' in native.text_content('#print-sheet')
    # WebView can render the preview, then start a new layout for Save as PDF.
    native.evaluate("dispatchEvent(new Event('beforeprint')); dispatchEvent(new Event('afterprint')); dispatchEvent(new Event('beforeprint'))")
    assert 'BirchNative' in native.text_content('#print-sheet')
    assert 'Checks and feedback' in native.text_content('#print-sheet')
    with native.expect_event('dialog') as interrupted:
        native.evaluate("studioNativePrint.onmessage({data:'interrupted'})")
    assert 'check Downloads before trying again' in interrupted.value.message
    native.evaluate("dispatchEvent(new Event('beforeprint'))")
    assert not native.text_content('#print-sheet')
    expect(native.locator('#course-response')).to_have_value('BirchNative')
    native.evaluate("studioNativePrint.onmessage({data:'closed'})")
    native.click('#print-course')
    assert native.evaluate('commands') == ['preview','preview']
    assert 'Checks and feedback' in native.text_content('#print-sheet')
    assert 'BirchNative' not in native.text_content('#print-sheet')
    native.evaluate("dispatchEvent(new Event('studio:notebook-change')); dispatchEvent(new Event('beforeprint'))")
    assert not native.text_content('#print-sheet')
    native.evaluate("studioNativePrint.onmessage({data:'unavailable'})")
    assert not native.text_content('#print-sheet')
    native.evaluate("() => { studioNativePrint.postMessage = () => { throw Error() } }")
    if native.is_visible('#welcome-skip'):
        native.click('#welcome-skip')
    native.locator('#school-courses').evaluate('panel => { panel.open = true; }')
    native.click('#print-with-answers')
    assert not native.text_content('#print-sheet')
    native.close()
    print('Simulated native relayout, interrupted preview, blank retry, cancellation and failure passed')

    recovery = new_tab()
    recovery.add_init_script("""window.studioPendingRemovals = JSON.parse(sessionStorage.pending || '[]')
      window.studioNotebookRemoval = {
        postMessage(message) {
          const [command, token] = message.split(':')
          if (command === 'absent') sessionStorage.removeItem('pending')
          if (command === 'forget') {
            if (!/^[a-f0-9]{32}$/.test(token)) throw Error('invalid token')
            sessionStorage.pending = JSON.stringify([token])
            setTimeout(() => this.onmessage({data:'saved:' + token}), 50)
          }
        }
      }""")
    recovery.reload()
    recovery.click('#welcome-skip')
    original = create(recovery,'Fern')
    recovery.click('#save-progress')
    saved = recovery.evaluate('key => localStorage.getItem(key)',original)
    recovery.click('#forget-notebook')
    expect(recovery.locator('#welcome-skip')).to_be_visible()
    assert recovery.evaluate('sessionStorage.pending') and saved
    assert recovery.evaluate('key => localStorage.getItem(key)',original) is None
    # Simulate the WebView restarting with its previous on-disk snapshot.
    recovery.evaluate('([key,value]) => localStorage.setItem(key,value)',[original,saved])
    recovery.reload()
    assert recovery.evaluate('key => localStorage.getItem(key)',original) is None
    assert recovery.evaluate('sessionStorage.pending')
    recovery.reload()
    assert not recovery.evaluate("sessionStorage.getItem('pending')")
    recovery.close()
    print('Simulated interrupted Android removal, replay and retirement passed')

    confirmed = new_tab()
    confirmed.add_init_script("""window.studioPendingRemovals = [];
      window.studioNotebookRemoval = {
        postMessage(message) { window.waitingRemoval = message.split(':')[1]; }
      };
      window.confirmRemoval = () => studioNotebookRemoval.onmessage({data:'saved:' + waitingRemoval});""")
    confirmed.reload()
    confirmed.click('#welcome-skip')
    key = create(confirmed,'PendingBirch')
    course(confirmed)
    confirmed.fill('#course-response','Draft from the deleting tab')
    confirmed.click('#save-progress')
    peer = new_tab(False)
    peer.select_option('#welcome-notebook',key)
    peer.click('#welcome-resume')
    course(peer)
    confirmed.click('#forget-notebook')
    confirmed.wait_for_function('window.waitingRemoval')
    peer.fill('#course-response','Draft saved while the journal replies')
    peer.click('#save-progress')
    assert 'while the journal replies' in peer.evaluate('key => localStorage.getItem(key)',key)
    confirmed.evaluate('window.confirmRemoval()')
    expect(confirmed.locator('#learner-notebook')).to_have_value('')
    expect(peer.locator('#learner-notebook')).to_have_value('')
    assert peer.evaluate('key => localStorage.getItem(key)',key) is None
    assert 'while the journal replies' not in peer.input_value('#course-response')
    peer.close()
    print('Simulated Android journal acknowledgement cleared the selected identity after a save in another tab')

    confirmed.click('#welcome-skip')
    key = create(confirmed,'ReusedBirch')
    confirmed.click('#save-progress')
    peer = new_tab(False)
    peer.select_option('#welcome-notebook',key)
    peer.click('#welcome-resume')
    confirmed.evaluate('delete window.waitingRemoval')
    confirmed.click('#forget-notebook')
    confirmed.wait_for_function('window.waitingRemoval')
    peer.click('#forget-notebook')
    expect(confirmed.locator('#learner-notebook')).to_have_value('')
    peer.click('#welcome-skip')
    assert create(peer,'ReusedBirch') == key
    course(peer)
    peer.fill('#course-response','Work from the replacement notebook')
    peer.click('#save-progress')
    confirmed.evaluate('window.confirmRemoval()')
    assert 'replacement notebook' in peer.evaluate('key => localStorage.getItem(key)',key)
    expect(peer.locator('#course-response')).to_have_value('Work from the replacement notebook')
    expect(confirmed.locator('#learner-notebook')).to_have_value('')
    confirmed.close()
    peer.close()
    print('A late acknowledgement left a new notebook with the reused nickname intact')

    owner = new_tab()
    owner.evaluate("localStorage.setItem('unrelated','keep')")
    key = create(owner,'BirchLearner')
    course(owner)
    owner.fill('#course-response','BirchNote <example>')
    owner.fill('#study-query','BirchQuery')
    owner.click('#keep-question')
    owner.click('#save-progress')
    before = owner.evaluate('k => localStorage.getItem(k)',key)
    owner.fill('#course-response','BirchDraft')
    owner.click('#print-with-answers')
    cancel.add(owner)
    owner.click('#discard-drafts')
    assert owner.input_value('#course-response') == 'BirchDraft'
    cancel.remove(owner)
    owner.click('#discard-drafts')
    assert owner.input_value('#course-response') == 'BirchNote <example>'
    assert 'BirchDraft' not in owner.text_content('#print-sheet')
    assert owner.evaluate('k => localStorage.getItem(k)',key) == before
    owner.click('a[href="#school-courses"]:not([data-stage])')
    assert 'BirchNote' not in printed(owner,'#print-course')
    personal = printed(owner,'#print-with-answers')
    assert 'BirchNote <example>' in personal and 'BirchQuery' not in personal
    assert 'BirchNote' not in printed(owner,'#print-course')
    # Simulate a host that never sends afterprint.
    owner.click('#print-with-answers')
    assert 'BirchNote' in owner.text_content('#print-sheet')
    owner.select_option('#learner-notebook','')
    owner.click('#welcome-skip')
    assert not stale_fields(owner)
    owner.select_option('#learner-notebook',key)
    assert owner.input_value('#course-response').startswith('BirchNote')
    print('Blank, personal and subsequent blank PDFs, missed afterprint and notebook switch passed')

    other = new_tab(False)
    other.select_option('#welcome-notebook',key)
    other.click('#welcome-resume')
    expect(other.locator('#course-response')).to_have_value('BirchNote <example>')
    other.click('a[href="#school-courses"]:not([data-stage])')
    other.fill('#course-response','BirchDraft')
    other.click('#print-with-answers')
    other.click('#course-discuss')
    other.fill('#tutor-question','BirchTutor')
    unrelated = new_tab()
    another_key = create(unrelated,'RowanLearner')
    course(unrelated)
    unrelated.fill('#course-response','RowanDraft')
    waiting = new_tab(False)
    waiting.select_option('#welcome-notebook',key)
    owner.click('a[href="#school-courses"]:not([data-stage])')
    owner.fill('#course-response','BirchNote revised')
    owner.click('#save-progress')
    expect(waiting.locator('#welcome-notebook')).to_have_value(key)
    expect(other.locator('#course-response')).to_have_value('BirchDraft')
    # Leave the document before removal so it cannot receive a storage event.
    # Chromium can restore edited fields on Back after the app has initialised.
    away = new_tab(False)
    away.select_option('#welcome-notebook',key)
    away.click('#welcome-resume')
    course(away)
    unprotected = away.evaluate("""()=>[...document.querySelectorAll('input,textarea,select')]
        .filter(e => e.getAttribute('autocomplete') !== 'off' ||
          (e.matches('textarea,input[type=text],input:not([type])') && e.spellcheck))
        .map(e => e.id)""")
    assert not unprotected,unprotected
    away.fill('#course-response','BirchDraft in history')
    away.fill('#study-query','BirchQuery in history')
    away.fill('#study-language','BirchLanguage')
    away.click('#course-discuss')
    away.fill('#tutor-question','BirchTutor in history')
    away.goto(origin+'away')
    owner.click('#forget-notebook')
    expect(other.locator('#learner-notebook')).to_have_value('')
    expect(waiting.locator('#welcome-notebook option',has_text='BirchLearner')).to_have_count(0)
    away.go_back()
    expect(away.locator('#learner-notebook')).to_have_value('')
    assert not stale_fields(away), stale_fields(away)
    away.click('#welcome-skip')
    course(away)
    away.fill('#course-response','Shared work after Back')
    away.click('#save-progress')
    saved = away.evaluate("localStorage.getItem('open-lesson-studio.progress.v1')")
    assert saved and 'Shared work after Back' in saved and 'Birch' not in saved
    away.click('#clear-progress')
    assert away.input_value('#course-response') == 'Shared work after Back'
    away.click('#review-list > summary')
    away.check('#review-opt-in')
    away.click('#course-discuss')
    away.click('#teacher-clue')
    expect(away.locator('#tutor-answer')).not_to_be_empty()
    away.fill('#tutor-question','BirchTutor temporary')
    away.click('#discard-drafts')
    away.click('#welcome-skip')
    assert not stale_fields(away)
    assert away.input_value('#course-response') == ''
    assert not away.is_checked('#review-opt-in')
    assert not away.text_content('#tutor-answer')
    assert away.evaluate("localStorage.getItem('open-lesson-studio.progress.v1')") is None
    print('Cancel, discard, named restore and fresh shared session after Back passed')
    for page in [owner,other,waiting,unrelated,away]:
        assert not stale_fields(page)
        assert 'BirchLearner' not in page.text_content('body')
        assert page.evaluate('k => localStorage.getItem(k)',key) is None
    assert unrelated.input_value('#learner-notebook') == another_key
    assert unrelated.input_value('#course-response') == 'RowanDraft'
    assert unrelated.evaluate("localStorage.getItem('unrelated')") == 'keep'
    owner.click('#welcome-skip')
    assert create(owner,'BirchLearner') == key
    assert other.input_value('#learner-notebook') == ''
    assert not stale_fields(owner)
    assert not errors,errors
    print('Five tabs, stale selection, open drafts, unrelated edits, erasure and nickname reuse passed')
    context.close()

    # A response already decoded when the learner leaves can still resolve
    # after abort(). Hold that boundary so the next question is in flight.
    race = browser.new_page(offline=True)
    race.on('pageerror',lambda error:errors.append(str(error)))
    race.on('dialog',lambda dialog:dialog.accept())
    race.set_default_timeout(8000)
    race.add_init_script("""{
        const fetchOriginal = window.fetch;
        window.requests = [];
        window.fetch = async (url, options) => {
            if (url !== '/api/tutor') return fetchOriginal(url, options);
            const request = {body: JSON.parse(options.body), signal: options.signal};
            return {ok:true, json:() => new Promise(resolve => {
                request.reply = answer => resolve({answer, source:'model'});
                requests.push(request);
            })};
        };
    }""")
    def simulated(route):
        if route.request.url.endswith('/api/tutor/status'):
            route.fulfill(json={'available':True})
        elif route.request.url == 'http://127.0.0.1:4178/':
            route.fulfill(path=source,content_type='text/html')
        else:
            route.fulfill(json={})
    race.route('**/*',simulated)
    race.goto('http://127.0.0.1:4178/',timeout=30000)
    for index,question in enumerate(['How does a rainbow form?', 'How do clouds form?']):
        race.click('#welcome-skip')
        race.click('#talk-teacher')
        race.fill('#tutor-question',question)
        race.click('#ask-tutor')
        race.wait_for_function('n=>requests.length === n',arg=index+1)
        if index == 0:
            race.click('#discard-drafts')
            assert race.evaluate('requests[0].signal.aborted')
    assert 'rainbow' not in race.evaluate('JSON.stringify(requests[1].body)').lower()
    race.evaluate("requests[0].reply('BirchTutor stale response')")
    expect(race.locator('#cancel-tutor')).to_be_visible()
    assert not stale_fields(race)
    race.evaluate("requests[1].reply('Current cloud response')")
    expect(race.locator('#tutor-answer')).to_contain_text('Current cloud response')
    assert not stale_fields(race)
    assert not errors,errors
    print('Discard blocked a delayed model reply while a new question was pending')
    browser.close()
