"""Check spoken lesson questions with local synthetic audio and explicit submission."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile
import wave
from playwright.sync_api import expect, sync_playwright
from synthetic_voice import synthetic

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
parser.add_argument('--course', choices=['england','us'], help='Check only one regional route')
mode = parser.add_mutually_exclusive_group()
mode.add_argument('--maths', action='store_true', help='Check Year 1 and Grade 1 maths instead of science')
mode.add_argument('--primary-evidence', action='store_true', help='Check the Year 6 and Grade 4 English evidence courses')
mode.add_argument('--algebra', action='store_true', help='Check the KS3 equations and Grade 8 functions')
mode.add_argument('--matter', action='store_true', help='Check the Year 5 and Grade 5 matter courses')
parser.add_argument('--compare', action='store_true', help='Speak a comparison command in the maths lessons')
step = parser.add_mutually_exclusive_group()
step.add_argument('--revision', action='store_true', help='Speak a revised choice in a secondary maths method check')
step.add_argument('--table-reading', action='store_true', help='Ask about an authored function table during the method check')
step.add_argument('--practical-evidence',action='store_true',help='Ask about the evidence from the two matter investigations')
args = parser.parse_args()
if args.compare and not args.maths:
    parser.error('--compare requires --maths')
if (args.revision or args.table_reading) and not args.algebra:
    parser.error('--revision and --table-reading require --algebra')
if args.practical_evidence and not args.matter:
    parser.error('--practical-evidence requires --matter')
origin = f'http://127.0.0.1:{args.port}'
root = Path(__file__).resolve().parents[1]
course_file = 'pathways.json' if args.primary_evidence or args.matter or args.algebra else 'primary-foundations.json'
courses = json.loads((root/'courses'/course_file).read_text())
cases = [
    ('england-year1-measure', 2, 'Anika'), ('us-grade1-length', 2, 'Maya')
] if args.maths else [
    ('england-ks1-science', 1, 'Anika'), ('us-ks1-science', 2, 'Maya')
]

if args.primary_evidence:
    cases = [('england-year6-evidence',0,'Anika'),('us-grade4-accounts',0,'Maya')]
if args.matter:
    cases = [('england-year5-mixtures',1,'Anika'),('us-grade5-matter',0 if args.practical_evidence else 1,'Maya')]

if args.algebra:
    cases = [('england-ks3-equations',0,'Anika'),('us-grade8-functions',0,'Maya')]
if args.table_reading:
    cases = [('us-grade8-functions',0,'Elena'),('us-grade8-functions',1,'Daniel'),('us-grade8-functions',2,'Rafael')]
    table_prompts = [
        ('What does the first row show?', 'Cedar under “Trail code” with 2'),
        ('How do I read row two?', '5 under “Time in minutes” with 20'),
        ('What does the volume column measure?', 'column gives the output'),
    ]

with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    for course_id, index, teacher in cases:
        course = next(course for course in courses if course['id'] == course_id)
        if args.course and course['path'] != args.course:
            continue
        lesson = course['lessons'][index]
        inquiry = lesson['inquiries'][1 if args.practical_evidence else 0]
        guest = next((name for name in inquiry.get('approaches',{}) if name != teacher),None)
        method = lesson['coach']['figureStep' if args.table_reading else 'method']
        command = f'Compare with {guest}' if args.compare else inquiry['questions'][1]
        if args.revision:
            command = f"I first thought {method['alternative'].lower()}, but now I choose {method['answer'].lower()}."
        if args.table_reading:
            command, expected_cell = table_prompts[index]
        if args.practical_evidence:
            command = inquiry['questions'][0]
        recording = synthetic(origin, folder, command, teacher=teacher)
        capture_ms = 4100
        if args.revision or args.practical_evidence:
            # Synthetic clips include four seconds of padding. Keep one
            # second past the final word, including for the longer choice.
            with wave.open(recording) as sample:
                capture_ms = max(capture_ms, (sample.getnframes() / sample.getframerate() - 3) * 1000)
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
            '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture='+recording])
        page = browser.new_page(viewport={'width':320,'height':640}, permissions=['microphone'])
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        model_requests = []
        page.on('request', lambda req: model_requests.append(req.url) if req.url.endswith('/api/tutor') else None)
        page.goto(origin)
        page.click('#welcome-skip')
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{teacher}"]')
        page.click('a[href="#school-courses"]:not([data-stage])')
        page.evaluate('([course, index])=>studioLibrary.openCourse(course,index)', [course,index])
        page.click('#course-discuss')
        page.get_by_role('button', name=method['label'] if args.table_reading else 'Check my method', exact=True).click()
        board = page.locator('#tutor-answer')
        original = method['prompt']
        options = page.locator('#teacher-decisions [data-spoken-choice]').all_text_contents()
        expect(board).to_have_text(original)
        schedule = page.evaluate('studioReview.snapshot()')
        if args.compare:
            page.fill('#tutor-question',inquiry['questions'][0])
            page.click('#ask-tutor')
            expect(board).to_have_text(inquiry['first'])
        before_recording = board.inner_text()
        page.click('[data-speak-answer=tutor]')
        status = page.locator('#spoken-status')
        expect(status).to_contain_text('Start when you’re ready.')
        page.locator('#mic-start').press('Enter')
        expect(status).to_contain_text('Listening.')
        page.wait_for_timeout(capture_ms)
        page.click('#mic-finish')
        confirm = page.locator('#spoken-use')
        confirm.wait_for(timeout=90000)
        draft = page.locator('#spoken-draft')
        transcript = draft.input_value()
        replacement = False
        used_suggestion = False
        if args.table_reading:
            if 'call a measure' in transcript.lower():
                expect(page.locator('#spoken-match')).to_contain_text('Check the suggested wording')
                assert not page.evaluate('input => studioReplyPreview(input)', transcript)
                expect(draft).to_have_value(transcript)
                suggestion = page.get_by_role('button',name=f'Edit question to “{command}”',exact=True)
                expect(suggestion).to_be_visible()
                unrelated = 'Which axis shows time?'
                draft.fill(unrelated)
                expect(suggestion).not_to_be_visible()
                expect(draft).to_have_value(unrelated)
                draft.fill(transcript)
                suggestion.click()
                expect(draft).to_have_value(command)
                expect(suggestion).not_to_be_visible()
                page.get_by_role('button',name='Restore my draft',exact=True).click()
                expect(draft).to_have_value(transcript)
                suggestion.click()
                expect(draft).to_have_value(command)
                replacement = True
            expect(page.locator('#spoken-match'), f'Spoken table draft {transcript!r}').to_contain_text('Explore this idea')
        if args.revision:
            assert 'but now' in transcript.lower(), transcript
            expect(page.locator('#spoken-match')).to_contain_text(method['answer'])
        if args.compare:
            match = page.locator('#spoken-match')
            if command not in match.inner_text():
                page.locator('#spoken-replacements').get_by_role('button',name=command,exact=True).click()
                expect(draft).to_have_value(command)
                replacement = True
            expect(match).to_contain_text(command)
        if args.practical_evidence and draft.input_value().lower().rstrip('.?!') != command.lower().rstrip('.?!'):
            expect(board).to_have_text(before_recording)
            suggested = page.get_by_role('button',name=f'Edit question to “{command}”',exact=True)
            if course_id == 'us-grade5-matter' and 'the rapper weighs nothing' in transcript.lower():
                expect(suggested).to_be_visible()
                expect(draft).to_have_value(transcript)
                suggested.click()
                expect(draft).to_have_value(command)
                expect(suggested).not_to_be_visible()
                page.get_by_role('button',name='Restore my draft',exact=True).click()
                expect(draft).to_have_value(transcript)
                suggested.click()
                used_suggestion = True
            else:
                draft.fill(command)
            expect(draft).to_have_value(command)
            replacement = True
        confirmed = draft.input_value()
        expect(board).to_have_text(before_recording)
        expect(page.locator('#tutor-question')).to_have_value('')
        confirm.click()
        expect(page.locator('#tutor-question')).to_have_value(confirmed)
        expect(board).to_have_text(before_recording)
        if args.revision or args.table_reading:
            assert page.evaluate('studioReview.snapshot()') == schedule
        page.click('#ask-tutor')
        if args.table_reading:
            expect(board).to_contain_text(expected_cell)
            expect(board).not_to_contain_text(method['reason'])
            expect(page.locator('#teacher-figure').get_by_role('table')).to_be_visible()
            reply = board.inner_text()
            page.get_by_role('button',name='Back to my question',exact=True).click()
            expect(board).to_have_text(original)
            assert page.locator('#teacher-decisions [data-spoken-choice]').all_text_contents() == options
            assert page.evaluate('studioReview.snapshot()') == schedule
            assert not model_requests and not errors, (model_requests,errors)
            print(json.dumps({'lesson':lesson['title'],'transcript':transcript,'confirmed':confirmed,
                              'reply':reply,'restored':original,'usedReplacement':replacement}),flush=True)
            browser.close()
            continue
        if args.revision:
            expect(board).to_contain_text(method['reason'])
            assert not model_requests
            assert not errors, errors
            print(json.dumps({'course':course_id,'transcript':transcript,'confirmed':confirmed,
                              'choice':method['answer'],'reply':board.inner_text()}),flush=True)
            browser.close()
            continue
        if args.compare:
            compare = ' '.join(f'{name} asks, “{inquiry["approaches"][name]}”' for name in (teacher,guest))
            expect(board, f'Spoken command {transcript!r}').to_have_text(compare)
            page.get_by_role('button',name='Back to the explanation',exact=True).click()
        expect(board, f'Spoken draft {transcript!r}').to_have_text(inquiry['first'])
        page.fill('#tutor-question','Can you show me another way?')
        page.click('#ask-tutor')
        follow_up = inquiry.get('approaches',{}).get(teacher,inquiry['again'])
        expect(board).to_have_text(follow_up)
        page.get_by_role('button', name='Back to my question', exact=True).click()
        expect(board).to_have_text(original)
        assert page.locator('#teacher-decisions [data-spoken-choice]').all_text_contents() == options
        assert page.evaluate('studioReview.snapshot()') == schedule
        assert not model_requests
        assert not errors,errors
        print(json.dumps({'course':course['id'],'transcript':transcript,
                          'confirmed':confirmed,'usedReplacement':replacement,'usedSuggestion':used_suggestion,
                          'reply':inquiry['first'],'followUp':follow_up}),flush=True)
        browser.close()
