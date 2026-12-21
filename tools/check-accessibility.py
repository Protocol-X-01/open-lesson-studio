"""Keyboard-only classroom journeys, optionally with an installed axe-core script."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--axe', type=Path, help='Path to local axe.min.js')
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1] / 'index.html')
args = parser.parse_args()
issues = []
errors = []


def scan(name):
    if not args.axe:
        return
    for problem in page.evaluate("""async () => (await axe.run({runOnly:{type:'tag',
        values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations
        .map(v => [v.id, v.nodes.map(n => n.target)])"""):
        issues.append((width, name, problem))


def focused(selector):
    return page.evaluate('selector => document.activeElement.matches(selector)', selector)


def expect_focus(selector):
    assert focused(selector), (selector, page.evaluate('document.activeElement.id'))
    assert page.locator(':focus').evaluate("""e => {
        const r = e.getBoundingClientRect();
        return r.bottom > 0 && r.top < innerHeight && r.left < innerWidth && r.right > 0;
    }"""), ('focus off screen', selector)


def tab_to(selector, backwards=False):
    for _ in range(48):
        if focused(selector):
            expect_focus(selector)
            return
        press('Shift+Tab' if backwards else 'Tab')
    raise AssertionError('Cannot reach ' + selector)


def activate(selector):
    tab_to(selector)
    press('Enter')


def choose_course_stage(label):
    press('Home')
    for _ in range(page.locator('#course-stage option').count()):
        if page.inner_text('#course-stage option:checked') == label:
            return
        press('ArrowDown')
    raise AssertionError('Cannot select course stage ' + label)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width in [320, 1280]:
        page = browser.new_page(viewport={'width':width,'height':800}, reduced_motion='reduce')
        page.on('pageerror',lambda error: errors.append(str(error)))
        press = page.keyboard.press
        page.goto(args.page.resolve().as_uri())
        if args.axe:
            page.add_script_tag(path=args.axe)
        scan('welcome')
        activate('#welcome-privacy summary')
        assert page.locator('#welcome-privacy').get_by_role('heading',name='Voice features').is_visible()
        scan('welcome privacy')
        press('Enter')
        assert not page.locator('#welcome-privacy').get_by_role('heading',name='Voice features').is_visible()
        activate('#welcome-skip')
        expect_focus('#classroom')
        footer_policy = page.locator('#classroom-privacy')
        footer_policy.locator('summary').press('Enter')
        expect_focus('#classroom-privacy summary')
        assert footer_policy.get_by_role('heading',name='Voice features').is_visible()
        assert not footer_policy.get_by_role('link').count()
        scan('footer privacy')
        press('Enter')
        page.focus('#classroom')
        scan('lesson')
        activate('#open-teacher-stage')
        expect_focus('#stage-name')
        scan('stage')
        assert not page.locator('#stage-description').evaluate(
            "e => e.closest('[role=status],[aria-live]') !== null")
        activate('#stage-wave')
        assert 'Movement is off' in page.inner_text('#stage-request')
        tab_to('#teacher-game', backwards=True)
        activate('#teacher-game')
        expect_focus('#teacher-reply')
        assert page.inner_text('#stage-description')
        assert not page.inner_text('#stage-request')
        scan('puzzle')
        activate('#puzzle-tool')
        activate('#puzzle-a')
        assert 'Beat 1 of 5' in page.inner_text('#puzzle-observation')
        scan('drawing')
        activate('#puzzle-return')
        expect_focus('#teacher-decisions button')
        tab_to('#teacher-decisions button')
        if page.locator(':focus').inner_text() != 'Two':
            press('Tab')
        press('Enter')
        expect_focus('#teacher-reply')
        assert 'first pair' in page.inner_text('#tutor-answer')
        tab_to('#tutor-question')
        page.keyboard.type('9 x 4')
        activate('#ask-tutor')
        expect_focus('#teacher-reply')
        assert '36' in page.inner_text('#tutor-answer')
        tab_to('#tutor-question')
        page.keyboard.type('Group A got 8 correct out of 10. Group B got 18 correct out of 30. What percentage were correct overall?')
        activate('#ask-tutor')
        tab_to('#teacher-decisions button:nth-child(2)')
        assert page.locator(':focus').inner_text() == 'Try a new combined rate'
        press('Enter')
        expect_focus('#teacher-reply')
        assert page.get_by_role('textbox', name='Choose first, second or third, or ask a question', exact=True).is_visible()
        options = page.locator('#teacher-decisions [data-spoken-choice]')
        assert options.all_inner_texts() == ['80%', '70%', '90%']
        assert page.locator('#teacher-figure').get_by_role('rowheader', name='D').is_visible()
        scan('combined-rate practice')
        activate('#teacher-decisions [data-spoken-choice]')
        expect_focus('#teacher-reply')
        assert page.get_by_role('textbox', name='Choose first or second, or ask a question', exact=True).is_visible()
        assert options.count() == 2
        press('Escape')
        expect_focus('#open-teacher-stage')
        activate('#choose-teacher')
        scan('chooser')
        press('Escape')
        expect_focus('#choose-teacher')
        tab_to('a[href="#school-courses"]:not([data-stage])',backwards=True)
        press('Enter')
        tab_to('#course-path')
        press('End')
        assert page.input_value('#course-path') == 'us'
        tab_to('#course-stage')
        choose_course_stage('Grades 9–10')
        activate('#course-steps button:nth-child(3)')
        assert 'Check the source trail' in page.inner_text('#course-lesson-title')
        activate('#course-discuss')
        for prompt, expected in [('Are these three reports independent?', 'arrows end'),
                                 ('Three different riders', 'Who supplied their times'),
                                 ('The same student', 'What makes a second report independent')]:
            tab_to('#tutor-question')
            page.keyboard.type(prompt)
            activate('#ask-tutor')
            expect_focus('#teacher-reply')
            assert expected in page.inner_text('#tutor-answer')
            scan('source trail ' + expected)
        tab_to('#teacher-decisions button')
        if page.locator(':focus').inner_text() != 'It uses a different headline':
            press('Tab')
        press('Enter')
        expect_focus('#teacher-reply')
        assert 'Follow the reporting back' in page.inner_text('#tutor-answer')
        tab_to('#teacher-decisions button')
        if page.locator(':focus').inner_text() != 'It gathers its own observations':
            press('Tab')
        press('Enter')
        expect_focus('#teacher-reply')
        assert 'Fresh observations' in page.inner_text('#tutor-answer')
        scan('source trail revision')
        press('Escape')
        expect_focus('#course-discuss')
        tab_to('#course-path', backwards=True)
        press('Home')
        press('ArrowDown')
        assert page.input_value('#course-path') == 'england'
        tab_to('#course-stage')
        choose_course_stage('Year 1')
        tab_to('#course-subject')
        press('m')
        assert page.input_value('#course-subject') == 'Mathematics'
        assert page.inner_text('#course-lesson-title') == 'Stand the cups side by side'
        coach = page.evaluate('studioLibrary.currentCourse().lessons[0].coach')
        activate('#coach-hint')
        expect_focus('#coach-line')
        assert coach['hint'] in page.inner_text('#coach-line')
        wrong = next(iter(coach['retry']))
        tab_to('#coach-choices button')
        for _ in range(page.locator('#coach-choices button').count()):
            if page.locator(':focus').inner_text() == wrong:
                break
            press('Tab')
        assert page.locator(':focus').inner_text() == wrong
        press('Enter')
        expect_focus('#coach-line')
        assert coach['retry'][wrong] in page.inner_text('#coach-line')
        activate('#coach-why')
        expect_focus('#coach-line')
        assert coach['rethink'][wrong] in page.inner_text('#coach-line')
        tab_to('#course-steps button:nth-child(3)', backwards=True)
        press('Enter')
        expect_focus('#course-lesson-title')
        activate('#course-practical > summary')
        assert 'Scoop record' in page.inner_text('#course-practical')
        scan('Year 1 maths practical')
        tab_to('#course-subject', backwards=True)
        press('s')
        assert page.input_value('#course-subject') == 'Science'
        scan('Year 1 science')
        tab_to('#course-stage', backwards=True)
        choose_course_stage('Year 2')
        tab_to('#course-subject')
        press('e')
        assert page.input_value('#course-subject') == 'English'
        activate('#course-discuss')
        expect_focus('#teacher-reply')
        activate('#teacher-game')
        expect_focus('#teacher-reply')
        scan('reading evidence')
        tab_to('#teacher-decisions button')
        if page.locator(':focus').inner_text() != 'At dusk':
            press('Tab')
        press('Enter')
        expect_focus('#teacher-reply')
        assert 'How can we tell it was getting dark?' in page.inner_text('#tutor-answer')
        scan('reading reason')
        press('Escape')
        expect_focus('#course-discuss')
        tab_to('#course-subject',backwards=True)
        press('m')
        assert page.input_value('#course-subject') == 'Mathematics'
        activate('#course-claim')
        expect_focus('#teacher-reply')
        assert 'Fictional AI claim' in page.inner_text('#tutor-answer')
        scan('claim')
        activate('#teacher-decisions button')
        expect_focus('#teacher-reply')
        scan('claim response')
        press('Escape')
        expect_focus('#course-claim')
        tab_to('#course-steps button:nth-child(2)',backwards=True)
        press('Enter')
        expect_focus('#course-lesson-title')
        assert 'Change from a pound' in page.inner_text('#course-lesson-title')
        scan('pathway')
        activate('#course-discuss')
        expect_focus('#teacher-reply')
        tab_to('#tutor-question')
        page.keyboard.type('100 + 85 = 15')
        activate('#ask-tutor')
        expect_focus('#teacher-reply')
        assert 'unequal' in page.inner_text('#tutor-answer')
        press('Escape')
        expect_focus('#course-discuss')
        tab_to('#course-complete',backwards=True)
        press('Enter')
        scan('completed')
        tab_to('#review-list summary',backwards=True)
        press('Enter')
        tab_to('#review-opt-in')
        press('Space')
        scan('review')
        assert page.is_checked('#review-opt-in')
        page.evaluate("""window.studioReview.restore({version:1,records:{'england-ks4-mathematics/1':{gap:3,due:1}}})""")
        tab_to('#review-list summary',backwards=True)
        press('Enter')
        activate('#review-start')
        expect_focus('#review-prompt')
        tab_to('#review-first')
        press('Space')
        tab_to('#review-options button')
        for _ in range(2):
            if page.locator(':focus').inner_text() == '11 minutes':
                break
            press('Tab')
        press('Enter')
        expect_focus('#review-writing')
        scan('review explanation')
        page.keyboard.type('I made a list')
        activate('#review-explain button[type=submit]')
        expect_focus('#review-clue')
        assert page.input_value('#review-writing')=='I made a list'
        scan('review rephrase')
        activate('#review-compare')
        expect_focus('#review-step')
        scan('review reasoning')
        tab_to('#review-options button')
        if page.locator(':focus').inner_text() != 'The slowest time is far from the others':
            press('Tab')
        assert page.locator(':focus').inner_text() == 'The slowest time is far from the others'
        press('Enter')
        expect_focus('#review-clue')
        assert 'Replace 31 with 19' in page.inner_text('#review-clue')
        assert not page.inner_text('#review-feedback')
        scan('review reasoning retry')
        activate('#review-options button:last-child')
        expect_focus('#review-feedback')
        assert 'tomorrow' in page.inner_text('#review-feedback')
        scan('review working')
        page.evaluate("studioReview.restore({version:1,records:{'england-ks2-mathematics/0':{gap:3,due:1}}})")
        page.locator('#review-list summary').focus()
        press('Enter')
        activate('#review-start')
        tab_to('#review-first')
        press('Space')
        tab_to('#review-options button')
        for _ in range(2):
            if page.locator(':focus').inner_text() == '9:08 pm':
                break
            press('Tab')
        press('Enter')
        expect_focus('#review-writing')
        page.keyboard.type('The little numbers after the dots are still eight')
        activate('#review-explain button[type=submit]')
        expect_focus('#review-clue')
        assert 'digits after the dots' in page.inner_text('#review-clue')
        scan('clarify a clock explanation')
        activate('#review-topics button:last-child')
        expect_focus('#review-clue')
        assert 'digits before the dots' in page.inner_text('#review-clue')
        assert page.evaluate("studioReview.snapshot().records['england-ks2-mathematics/0'].due")==1
        for activity in ['solo reflection','partner reflection']:
            activate('#review-reflect')
            expect_focus('#review-clue')
            assert page.inner_text('#review-clue').endswith('?')
            assert page.is_hidden('#review-discuss') and not page.inner_text('#review-feedback')
            scan(activity)
        assert page.evaluate("studioReview.snapshot().records['england-ks2-mathematics/0'].due")==1
        activate('#review-coach')
        expect_focus('#review-clue')
        assert 'long hand' in page.inner_text('#review-clue')
        assert not page.locator('#review-options button').count()
        scan('private reason clue')
        press('Tab')
        expect_focus('#review-writing')
        assert page.input_value('#review-writing')=='The little numbers after the dots are still eight'
        press('Control+a')
        page.keyboard.type('The minutes stay the same')
        activate('#review-explain button[type=submit]')
        expect_focus('#review-feedback')
        assert 'tomorrow' in page.inner_text('#review-feedback')
        assert not page.input_value('#review-writing')
        river=dict(version=1,records={'us-ks3-science/0':dict(gap=3,due=1,variant=1)})
        page.evaluate("s=>studioReview.restore(s)",river)
        page.locator('#review-list summary').focus()
        press('Enter')
        activate('#review-start')
        tab_to('#review-first')
        press('Space')
        tab_to('#review-options button')
        for _ in range(2):
            if page.locator(":focus").inner_text() == "Survey the bank again at the same water level":
                break
            press("Tab")
        press('Enter')
        expect_focus('#review-writing')
        draft='I keep thinking about the storm'
        page.keyboard.type(draft)
        activate('#review-explain button[type=submit]')
        expect_focus('#review-clue')
        assert 'high river' in page.inner_text('#review-clue')
        activate('#review-topics button:last-child')
        expect_focus('#review-clue')
        assert 'soil ended' in page.inner_text('#review-clue')
        assert page.input_value('#review-writing')==draft and page.evaluate('studioReview.snapshot()')==river
        scan('switch riverbank discussion topic')
        press('Tab')
        expect_focus('#review-writing')
        press('Control+a')
        page.keyboard.type('Can a sundial work at night?')
        activate('#review-explain button[type=submit]')
        expect_focus('#review-clue')
        assert page.evaluate('studioReview.snapshot()')==river
        activate('#review-inquiry button:first-child')
        expect_focus('#review-clue')
        assert 'solar time' in page.inner_text('#review-clue')
        activate('#review-inquiry button:first-child')
        expect_focus('#review-clue')
        assert 'pencil' in page.inner_text('#review-clue')
        activate('#review-inquiry button:first-child')
        expect_focus('#review-clue')
        assert 'blocked light' in page.inner_text('#review-clue')
        scan('investigate a sundial during review')
        activate('#review-inquiry button:last-child')
        expect_focus('#review-writing')
        assert page.input_value('#review-writing')=='Can a sundial work at night?'
        assert page.evaluate("studioReview.snapshot().records['us-ks3-science/0'].gap")==1
        press('Control+a')
        page.keyboard.type('My own draft')
        activate('#review-ask')
        expect_focus('#review-clue')
        tab_to('#review-reply')
        page.keyboard.type('Can a sundial work at night?')
        activate('#review-dialogue button[type=submit]')
        expect_focus('#review-clue')
        activate('#review-inquiry button:first-child')
        expect_focus('#review-clue')
        for expected in ['moving the lamp', 'solar time', 'moving the lamp']:
            activate('#review-inquiry button:nth-last-child(2)')
            expect_focus('#review-clue')
            assert expected in page.inner_text('#review-clue')
        scan('simpler science explanation')
        tab_to('#review-reply')
        page.keyboard.type('What about moonlight?')
        activate('#review-dialogue button[type=submit]')
        expect_focus('#review-clue')
        assert 'Bright moonlight' in page.inner_text('#review-clue')
        scan('science follow-up during review')
        tab_to('#review-reply')
        page.keyboard.type('Maybe both')
        activate('#review-dialogue button[type=submit]')
        expect_focus('#review-reply')
        assert 'couldn’t match' in page.inner_text('#review-reply-note')
        assert 'I need a clue' in page.inner_text('#review-reply-note')
        scan('unrecognised inquiry reply')
        press('Control+a')
        page.keyboard.type('I am unsure about this')
        assert not page.inner_text('#review-reply-note')
        activate('#review-dialogue button[type=submit]')
        expect_focus('#review-clue')
        assert 'incoming moonlight' in page.inner_text('#review-clue')
        activate('#review-inquiry button:last-child')
        expect_focus('#review-writing')
        assert page.input_value('#review-writing')=='My own draft'
        for course, variant, answer, prompt, correction in [
            ('england-ks4-mathematics/1',0,'11 minutes','Six jumps','Half their sum'),
            ('us-ks4-mathematics/1',1,'−4 gallons per minute','A pool','negative 3 gallons'),
            ('england-ks3-mathematics/1',2,'The drawing needs 1 cm more','30 metre stage','line needs 6 cm'),
            ('us-ks3-mathematics/2',2,'$150','$64 jacket','then use the $5 coupon'),
            ('us-ks2-mathematics/1',0,'54 cubic inches','7 cubes','28 cubic inches'),
            ('us-ks2-mathematics/1',1,'6 layers','40 cubes','5 layers'),
            ('us-ks2-mathematics/1',2,'3 inches','40 cubic inches','10 square inches'),
            ('england-ks2-science/0',1,'A bright circle','outside beams','middle one'),
            ('us-ks2-science/2',0,'The carts stopped short of touching','model bus','earlier crossing'),
            ('england-ks3-science/0',0,'Thirteen hours','bird','another five'),
            ('us-ks3-science/2',2,'Many local deposits can build up over time','thin layer','twenty millimeters'),
            ('england-ks2-computing/2',1,'Check the exact time with the organiser','by the gate','Where in the garden'),
            ('us-ks2-computing/2',2,'A written clue and a labeled Replay button','spoken direction','second step')
        ]:
            page.evaluate("s=>studioReview.restore(s)",dict(version=1,records={course:dict(gap=3,due=1,variant=variant)}))
            page.locator('#review-list summary').focus()
            press('Enter')
            activate('#review-start')
            tab_to('#review-first')
            press('Space')
            tab_to('#review-options button')
            review_options = page.locator('#review-options button')
            for _ in range(review_options.count()):
                if page.locator(':focus').inner_text() == answer:
                    break
                press('Tab')
            else:
                raise AssertionError((course, variant, answer, review_options.all_inner_texts()))
            press('Enter')
            expect_focus('#review-writing')
            page.keyboard.type('My sketch')
            activate('#review-example')
            expect_focus('#review-clue')
            assert prompt in page.inner_text('#review-clue')
            scan('guided example '+course+str(variant))
            activate('#review-options button:last-child')
            expect_focus('#review-clue')
            assert correction in page.inner_text('#review-clue'),(course,page.inner_text('#review-clue'))
            scan('return from guided example '+course+str(variant))
            press('Tab')
            expect_focus('#review-writing')
            assert page.input_value('#review-writing')=='My sketch'
        page.evaluate("studioReview.restore({version:1,records:{'early/Science/0':{gap:3,due:1}}})")
        page.locator('#review-list summary').focus()
        press('Enter')
        activate('#review-start')
        expect_focus('#review-prompt')
        scan('picture review')
        activate('#review-options button:first-child')
        expect_focus('#review-clue')
        scan('picture review retry')
        activate('#review-options button:enabled')
        expect_focus('#review-prompt')
        scan('picture evidence')
        tab_to('#review-options button')
        if page.locator(':focus').text_content()!='Down':
            press('Tab')
        assert page.locator(':focus').text_content()=='Down'
        press('Enter')
        expect_focus('#review-feedback')
        scan('picture explanation')
        assert 'tomorrow' in page.inner_text('#review-feedback')
        page.close()
        print(width, 'keyboard journey passed')
    # Keep the model pending to exercise cancellation without depending on inference speed.
    page = browser.new_page(viewport={'width':320,'height':640})
    page.on('pageerror',lambda error: errors.append(str(error)))
    press = page.keyboard.press
    pending = []
    def local_classroom(route):
        path = route.request.url.split(':4178')[-1]
        if path == '/':
            route.fulfill(path=args.page,content_type='text/html')
        elif path == '/api/tutor/status':
            route.fulfill(json={'available':True})
        elif path == '/api/tutor':
            pending.append(route)
        else:
            route.fulfill(json={})
    page.route('**/*',local_classroom)
    page.goto('http://127.0.0.1:4178/')
    activate('#welcome-skip')
    activate('#open-teacher-stage')
    tab_to('#tutor-question')
    page.keyboard.type('How does a rainbow form?')
    with page.expect_request(lambda request: request.method == 'POST' and request.url.endswith('/api/tutor')):
        activate('#ask-tutor')
    page.wait_for_selector('#cancel-tutor:focus', timeout=4000)
    expect_focus('#cancel-tutor')
    assert pending
    press('Enter')
    expect_focus('#tutor-question')
    assert page.input_value('#tutor-question') == 'How does a rainbow form?'
    assert page.is_hidden('#cancel-tutor')
    pending.pop().abort()
    page.close()
    print('Keyboard cancellation and question recovery passed')
    browser.close()
assert not errors, errors
assert not issues, issues
if args.axe:
    print('No axe violations in the scanned states')
