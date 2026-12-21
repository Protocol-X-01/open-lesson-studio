"""Exercise model request recovery with synthetic questions and controllable replies."""
import argparse
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()
origin = 'http://127.0.0.1:4188/'

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320,'height':640}, reduced_motion='reduce')
    errors, status_reads = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""{
        const network = window.fetch;
        window.turns = [];
        window.localRequests = [];
        window.fetch = (url, options) => {
            const request = new Request(new URL(url, location.href), options);
            if (request.url.startsWith(location.origin + '/api/')) {
                localRequests.push([new URL(request.url).pathname, request.redirect]);
            }
            return url !== '/api/tutor' ? network(url, options) : new Promise(resolve => {
                const turn = {payload: JSON.parse(options.body), signal: options.signal,
                    reply: (status, result) => resolve({status, ok:status===200,
                        json:async()=>typeof result === 'string' ? {answer:result} : result})};
                turns.push(turn);
            });
        };
    }""")

    def simulate(route):
        url = route.request.url
        if url == origin:
            route.fulfill(path=args.page.resolve(), content_type='text/html')
        elif url == origin+'api/tutor/status':
            status_reads.append(url)
            route.fulfill(json={'available':True})
        elif url == origin+'api/speech/status':
            route.fulfill(json={})
        elif url == origin+'api/translation':
            route.fulfill(json={'answer':'Synthetic local translation.'})
        else:
            errors.append(url)
            route.abort()

    page.route('**/*', simulate)
    page.goto(origin)
    page.click('#welcome-skip')
    page.click('#talk-teacher')
    board = page.locator('#tutor-answer')
    model_note = page.locator('#model-reply-note')
    status = page.locator('#tutor-status')
    composer = page.locator('#tutor-question')
    submit = page.locator('#ask-tutor')
    stop = page.locator('#cancel-tutor')
    reconnect = page.locator('#retry-tutor')
    previous = page.locator('#use-previous')
    expect(status).to_contain_text('Local model detected')

    def ask(count):
        submit.press('Enter')
        page.wait_for_function('count=>turns.length===count', arg=count)
        expect(stop).to_be_focused()

    def deliver(index, code, result=''):
        page.evaluate('([index,code,result])=>turns[index].reply(code,result)', [index,code,result])

    def output_limit(index):
        deliver(index,200,{'fallback':True,'reason':'output-limit',
                           'answer':'The local AI did not finish the reply. Try asking about one part.'})
        expect(status).to_contain_text('Try asking about one part')
        expect(composer).to_be_focused()

    opening = 'Why do bicycle tires have grooves?'
    first_reply = 'Grooves can help channel water away from the tread.'
    composer.fill(opening)
    ask(1)
    deliver(0,200,first_reply)
    expect(board).to_have_text(first_reply)
    expect(model_note).to_be_visible()
    reply_with = page.get_by_role('button',name='Reply with this exchange',exact=True)
    reply_with.press('Enter')
    draft = 'How does tread affect this on a gravel path?'
    composer.fill(draft)
    review = page.evaluate('JSON.stringify(studioReview.snapshot())')

    ask(2)
    expect(board).to_have_text(first_reply)
    expect(status).to_contain_text('Waiting for the local AI')
    deliver(1,429)
    expect(status).to_contain_text('The local AI is busy')
    expect(composer).to_be_focused()
    expect(composer).to_have_attribute('aria-describedby','tutor-status')
    expect(composer).to_have_value(draft)
    expect(board).to_have_text(first_reply)
    expect(model_note).to_be_visible()
    expect(reconnect).to_be_hidden()
    expect(previous).to_be_checked()
    page.wait_for_timeout(250)
    assert page.evaluate('turns.length') == 2
    print('Busy reply kept the board, draft and chosen context without sending again.')

    ask(3)
    stop.press('Enter')
    expect(composer).to_be_focused()
    expect(board).to_have_text(first_reply)
    expect(status).to_contain_text('Reply stopped')
    assert page.evaluate('turns[2].signal.aborted')
    deliver(2,200,'This stopped reply must never appear.')

    ask(4)
    deliver(3,502)
    expect(status).to_contain_text('The local AI did not finish the reply')
    expect(board).to_have_text(first_reply)
    expect(composer).to_have_value(draft)
    expect(reconnect).to_be_hidden()
    print('Stop and model failure kept the earlier reply. A delayed stopped reply was ignored.')

    ask(5)
    deliver(4,503)
    expect(reconnect).to_be_visible()
    expect(board).to_have_text(first_reply)
    expect(composer).to_have_value(draft)
    before = len(status_reads)
    reconnect.press('Enter')
    expect(status).to_contain_text('Local model detected')
    assert len(status_reads) == before + 1
    assert page.evaluate('turns.length') == 5

    ask(6)
    assert page.evaluate('turns[1].payload.previous') == {'question':opening,'answer':first_reply}
    output_limit(5)
    expect(board).to_have_text(first_reply)
    expect(composer).to_have_value(draft)
    expect(previous).to_be_checked()
    assert page.evaluate('turns.length') == 6

    previous.uncheck()
    ask(7)
    assert 'previous' not in page.evaluate('turns[6].payload')
    replacement = 'An edited question to keep for later.'
    composer.fill(replacement)
    deliver(6,200,'Loose stones can move as a tire rolls across them.')
    expect(board).to_have_text('Loose stones can move as a tire rolls across them.')
    expect(composer).to_have_value(replacement)
    expect(composer).not_to_have_attribute('aria-describedby','tutor-status')
    expect(previous).not_to_be_checked()
    assert page.evaluate('JSON.stringify(studioReview.snapshot())') == review
    print('Reconnect sent no question. The learner chose when to retry and whether to include context.')

    page.click('#stage-close')
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.evaluate("""() => studioLibrary.openCourse(schoolLibrary.courses.find(
       course=>course.id==='england-ks3-science'),1)""")
    page.click('#course-discuss')
    choices = page.locator('#teacher-decisions')
    choices.get_by_text('Investigate together',exact=True).click()
    choices.get_by_text('Test a prediction',exact=True).click()
    choices.get_by_text('Try the model',exact=True).click()
    panel = page.locator('#teacher-science-lab')
    field = panel.locator('select').last
    order = choices.locator('button').all_inner_texts()
    composer.fill('Can you invent a rhyme about an umbrella?')
    ask(8)
    value = field.locator('option:not(:checked)').first.get_attribute('value')
    field.select_option(value)
    report = panel.locator('[role=status]').inner_text()
    output_limit(7)
    expect(field).to_have_value(value)
    expect(panel.locator('[role=status]')).to_have_text(report)
    expect(composer).to_have_value('Can you invent a rhyme about an umbrella?')
    assert choices.locator('button').all_inner_texts() == order
    assert page.evaluate('turns.length') == 8
    print('Output limits preserved the earlier exchange, question, experiment controls and choice order.')
    ask(9)
    deliver(8,200,'Here is a short synthetic reply.')
    choices.get_by_text('Return to my experiment',exact=True).click()
    expect(field).to_have_value(value)
    expect(panel.locator('[role=status]')).to_have_text(report)
    assert choices.locator('button').all_inner_texts() == order
    assert not errors, errors
    print('An experiment kept settings changed during the wait and restored its original choices.')
    page.click('#stage-close')
    page.fill('#study-language','Français')
    page.click('#course-translate')
    expect(page.locator('#course-translation')).to_contain_text('Synthetic local translation.')
    network = page.evaluate('localRequests')
    assert {path for path,_ in network} >= {'/api/tutor','/api/tutor/status','/api/speech/status','/api/translation'}
    assert all(redirect=='error' for _,redirect in network), network
    assert not errors, errors
    print('Tutoring, translation and local status checks rejected redirects.')
    browser.close()
