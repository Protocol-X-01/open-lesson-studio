"""Exercise every teacher response in the built classroom with Playwright and Chromium."""
from pathlib import Path
import argparse
import json
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--page', type=Path, default=root / 'index.html')
parser.add_argument('--reading-port', type=int, help='Only check reading exchanges against the local classroom')
args = parser.parse_args()
source = f'http://127.0.0.1:{args.reading_port}' if args.reading_port else args.page.resolve().as_uri()
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    posts = []
    page.on('request', lambda req: posts.append(req.post_data_json) if req.method == 'POST' and req.url.endswith('/api/tutor') else None)
    page.goto(source)
    page.click("#welcome-skip")
    page.click('a[href="#school-courses"]:not([data-stage])')
    page.select_option('#course-path', 'england')
    page.click('[data-read-lesson="course"]')
    page.wait_for_function("document.querySelector('#course-speech-status').textContent.includes('Playing the lesson recording')")
    page.click('[data-read-lesson="course"]')
    readings = [
        ('england', 'Key Stage 4', [
            ('Is the harbour clock broken?', 'fault', 'bite'),
            ('Why repeat off came?', 'fourth line', 'beat'),
            ('Did six passengers land?', 'dot', 'action')]),
        ('us', 'Grades 9–10', [
            ('What about the whole school?', 'late bus', '32 votes'),
            ('How did attendance double?', '100% increase', 'Saturday'),
            ('Do we have independent sources?', 'arrow', 'second rider')])]
    exchanges = [json.loads(line) for line in (root/'docs/evaluation/reading-after.jsonl').read_text().splitlines()]
    for region, year, probes in readings:
        page.select_option('#course-path', region)
        page.select_option('#course-stage', label=year)
        page.select_option('#course-subject', 'English')
        for step, (question, clue, follow) in enumerate(probes, 1):
            page.click(f'#course-steps button:nth-child({step})')
            page.click('[data-read-lesson="course"]')
            page.wait_for_function("document.querySelector('#course-speech-status').textContent.includes('Playing the lesson recording')")
            page.click('[data-read-lesson="course"]')
            page.click('#course-discuss')
            page.fill('#tutor-question', question)
            page.click('#ask-tutor')
            page.wait_for_function("text => document.querySelector('#tutor-answer').textContent.includes(text)", arg=clue)
            page.get_by_role('button', name='Explain it another way', exact=True).click(timeout=3000)
            assert follow in page.inner_text('#tutor-answer')
            cases = [row for row in exchanges if row['subject'] == f'course/{region}-ks4-english/{step-1}']
            observation, misconception = cases
            for case in [misconception, observation]:
                assert not page.is_checked('#use-previous')
                page.fill('#tutor-question', case['question'])
                page.click('#ask-tutor')
                assert page.inner_text('#tutor-answer') == case['answer'], case['question']
            assert page.locator('#teacher-decisions [data-spoken-choice]').count() == 2
            page.keyboard.press('Escape')
    print('Six secondary English recordings started and all six follow-ups passed')
    courses = json.loads((root / 'courses/pathways.json').read_text())
    primary = json.loads((root / 'docs/evaluation/primary-dialogue.json').read_text())
    for region in ('england', 'us'):
        course = next(c for c in courses if c['id'] == region + '-ks1-english')
        page.select_option('#course-path', region)
        page.select_option('#course-stage', label=course['year'])
        page.select_option('#course-subject', 'English')
        for step, lesson in enumerate(course['lessons'], 1):
            page.click(f'#course-steps button:nth-child({step})')
            page.click('[data-read-lesson="course"]')
            page.wait_for_function("document.querySelector('#course-speech-status').textContent.includes('Playing the lesson recording')")
            page.click('[data-read-lesson="course"]')
            page.click('#course-discuss')
            board = page.locator('#tutor-answer')
            assert board.text_content() == lesson['teach'] + ' ' + lesson['try'], board.text_content()
            page.locator('#teacher-decisions').get_by_text('Give me a clue', exact=True).click(timeout=3000)
            assert board.text_content() == lesson['teach'] + ' ' + lesson['coach']['hint'], board.text_content()
            page.keyboard.press('Escape')
            reading = lesson['coach']['reading']
            first, second, mistake, evidence = primary[lesson['title']]
            for opening in (first, second, None):
                page.click('#course-discuss')
                if opening:
                    page.fill('#tutor-question', opening)
                    page.click('#ask-tutor')
                    page.wait_for_function("q => document.querySelector('#tutor-answer').textContent === q",
                                           arg=reading['probe'], timeout=5000)
                else:
                    page.locator('#teacher-decisions').get_by_text('Read together', exact=True).click()
                assert board.text_content() == reading['probe'], (opening, board.text_content())
                page.locator('#teacher-decisions').get_by_text('Explain it another way', exact=True).click()
                assert board.text_content() == reading['follow']
                if opening is None and not args.reading_port:
                    page.fill('#tutor-question', 'Zibzop glip')
                    page.click('#ask-tutor')
                    assert 'not sure' in board.text_content(), board.text_content()
                    page.locator('#teacher-decisions').get_by_text('Read together', exact=True).click()
                    assert board.text_content() == reading['follow']
                for response, expected in [(mistake, reading['retry']),
                                           (evidence, reading['connect'] + ' ' + lesson['coach']['method']['prompt'])]:
                    page.fill('#tutor-question', response)
                    page.click('#ask-tutor')
                    assert board.text_content() == expected, (response, board.text_content())
                assert page.locator('#teacher-decisions [data-spoken-choice]').count() == 2
                page.keyboard.press('Escape')
    print('Six primary recordings and 18 reading exchanges passed through correction and reasoning')
    if args.reading_port:
        assert not errors, errors
        questions = [q for _, _, probes in readings for q, _, _ in probes]
        questions.extend(q for row in primary.values() for q in row[:2])
        assert [post['question'] for post in posts] == questions, posts
        print('Only opening questions sent to local tutor. All corrections stayed in the browser.')
        browser.close()
        raise SystemExit(0)
    count = page.evaluate("""() => {
      const get = id => document.getElementById(id);
      const choose = (id, value) => {
        get(id).value = value;
        get(id).dispatchEvent(new Event('change', {bubbles:true}));
      };
      const values = id => Array.from(get(id).options, o => o.value);
      const save = window.studioLibrary;
      let count = 0;
      for (const path of ['england','us']) {
        choose('course-path', path);
        for (const stage of values('course-stage')) {
          choose('course-stage', stage);
          for (const subject of values('course-subject')) {
            choose('course-subject', subject);
            const course = save.currentCourse();
            if (course.path !== path || course.stage !== stage.split(':')[0] || course.year !== get('course-stage').selectedOptions[0].text || course.subject !== subject) throw Error('Wrong course');
            for (const [step, lesson] of course.lessons.entries()) {
              get('course-steps').children[step].click();
              const coverage = get('course-coverage');
              if (coverage.open) throw Error('Stale coverage');
              coverage.querySelector('summary').click();
              for (const key of ['standard','evidence','gap']) {
                if (!coverage.innerText.includes(lesson.alignment[key])) throw Error('Wrong coverage: '+lesson.title);
              }
              const figure = get('course-figure');
              if (lesson.figure) {
                const data = lesson.figure;
                if (data.kind === 'scatter') {
                  if (figure.querySelectorAll('svg[role=img] circle').length !== data.rows.length) throw Error('Missing points');
                  figure.querySelector('summary').click();
                }
                const cells = [...figure.querySelectorAll('td')].map(td => td.innerText);
                if (cells.join() !== data.rows.flat().join()) throw Error('Missing data');
              } else if (figure.childElementCount) throw Error('Stale figure');
              if (!get('transfer').hidden || get('transfer-worked').textContent) throw Error('Premature solution');
              get('coach-hint').click();
              if (get('coach-line').textContent !== lesson.coach.hint) throw Error('Wrong hint');
              const buttons = [...get('coach-choices').children];
              const click = text => buttons.find(b => b.textContent === text).click();
              for (const [wrong, hint] of Object.entries(lesson.coach.retry)) {
                click(wrong);
                if (!get('coach-line').textContent.includes(hint)) throw Error(wrong);
                if (get('coach-why').hidden) throw Error('Missing question');
                get('coach-why').click();
                if (get('coach-line').textContent !== lesson.coach.rethink[wrong]) throw Error('Wrong second clue: '+wrong);
              }
              click(lesson.coach.answer);
              if (!get('transfer').hidden || !get('coach-line').textContent.includes(lesson.coach.method.prompt)) throw Error('Missing reasoning');
              [...get('coach-choices').children].find(b => b.textContent === lesson.coach.method.answer).click();
              if (!get('coach-why').hidden) throw Error('Stale question');
              if (!get('coach-line').textContent.includes(lesson.coach.extend)) throw Error(lesson.title);
              if (get('transfer').hidden || get('transfer-check').open ||
                  get('transfer-task').textContent !== lesson.coach.transfer ||
                  get('transfer-worked').textContent !== lesson.coach.worked) throw Error('Transfer failed');
              get('transfer-discuss').click();
              const board = () => get('tutor-answer').textContent;
              if (get('teacher-figure').childElementCount) throw Error('Stale teacher figure');
              if (board() !== lesson.coach.transfer) throw Error('Wrong problem');
              get('teacher-clue').click();
              if (board() !== lesson.coach.transferHint) throw Error('Wrong follow-up clue');
              const submit = text => {
                get('tutor-question').value = text;
                get('tutor-form').requestSubmit();
              };
              submit(lesson.coach.answer);
              if (board() !== lesson.coach.transferHint) throw Error('Original task leaked');
              if (lesson.coach.transferAnswers) {
                submit(lesson.coach.transferAnswers[0]);
                if (!board().startsWith('That result matches.')) throw Error('Missed transfer result');
              }
              get('teacher-example').click();
              if (board() !== lesson.coach.worked) throw Error('Wrong solution');
              get('teacher-decisions').lastElementChild.click();
              const opening = lesson.readingPassage ? lesson.teach + ' ' + lesson.try : lesson.try;
              if (board() !== opening || get('tutor-mode').hidden) throw Error('Did not restore original');
              if (get('teacher-figure').textContent !== figure.textContent) throw Error('Missing teacher figure');
              get('stage-close').click();
              if (document.activeElement !== get('transfer-discuss')) throw Error('Lost keyboard focus');
              get('transfer-check').open = true;
              if (document.body.scrollWidth > innerWidth) throw Error('Mobile overflow ' + lesson.title);
              get('coach-again').click();
              if (!get('transfer').hidden || get('transfer-check').open || get('transfer-worked').textContent) throw Error('Stale example');
              if (get('coach-choices').querySelector(':disabled')) throw Error('Stale answer');
              count++;
            }
          }
        }
      }
      return count;
    }""")
    for region, year in [('england','Year 3'), ('us','Grade 3')]:
        page.select_option('#course-path', region)
        page.select_option('#course-stage', label=year)
        assert page.input_value('#course-subject') == 'Science'
        page.click('#course-steps button:first-child')
        page.click('#course-discuss')
        question, concept, follow = (
            ('Why does a clear window cast a faint shadow?', 'less light reaches', 'two halves')
            if region == 'england' else
            ('Can a magnet pull if the boat stays still?', 'Friction', 'smoother track'))
        page.fill('#tutor-question', question)
        page.click('#ask-tutor')
        assert concept in page.inner_text('#tutor-answer')
        page.check('#use-previous')
        page.fill('#tutor-question', 'Why?')
        page.click('#ask-tutor')
        assert follow in page.inner_text('#tutor-answer')
        page.keyboard.press('Escape')
        page.click('#course-steps button:nth-child(2)')
        page.evaluate('''() => {
          const lib = window.studioLibrary;
          const saved = structuredClone(lib.snapshot());
          const course = lib.currentCourse();
          if (saved.stage !== 'ks2' || saved.course !== course.id) throw Error('Wrong notebook key');
          lib.openCourse(course, 0);
          if (lib.currentCourse().id !== course.id) throw Error('Wrong review route');
          lib.restore(saved);
          if (lib.currentCourse().id !== course.id || document.getElementById('course-lesson-title').textContent !== course.lessons[1].title) throw Error('Wrong restored science lesson');
        }''')
        page.locator('#school-courses > summary').click()
    assert count == 72 and not errors, (count, errors)
    print(f"{count} lessons passed both retries, correction, reset and mobile width checks")
    browser.close()
