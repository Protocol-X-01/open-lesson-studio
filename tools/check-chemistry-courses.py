"""Exercise both regional chemistry courses using local files and no model."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1] / 'index.html')
args = parser.parse_args()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, reduced_motion='reduce', viewport={'width': 320, 'height': 640})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: errors.append(request.url) if request.url.startswith('http') else None)
    page.add_init_script("""
      window.playedRecordings = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        return play.call(this).then(() => playedRecordings.push(this.currentSrc));
      };
    """)
    page.set_default_timeout(8000)
    page.goto(args.page.resolve().as_uri())
    page.locator('#welcome-skip').press('Enter')
    page.locator('a[href="#school-courses"]:not([data-stage])').press('Enter')
    keys = ['england-ks4-reaction-mass', 'us-hs-atom-accounting']
    for course_id, path, year in zip(keys, ['england', 'us'], ['Key Stage 4', 'High school'], strict=True):
        page.select_option('#course-path', path)
        page.select_option('#course-stage', label=year)
        page.select_option('#course-subject', 'Science')
        page.select_option('#course-picker', course_id)
        steps = page.locator('#course-steps button')
        assert steps.count() == 3
        for index in range(3):
            steps.nth(index).press('Enter')
            page.locator('[data-read-lesson="course"]').press('Enter')
            page.wait_for_function(
                'suffix => playedRecordings.some(url => url.endsWith(suffix))',
                arg=f'/assets/lesson-voices/c__{course_id}__{index}.mp3')
            page.locator('[data-read-lesson="course"]').press('Enter')

    journeys = page.evaluate("""async keys => {
      const get = id => document.getElementById(id);
      const board = () => get('tutor-answer').textContent;
      const submit = async text => {
        get('tutor-question').value = text;
        get('tutor-form').requestSubmit();
        await Promise.resolve();
      };
      const choose = label => {
        const button = [...get('teacher-decisions').children].find(b => b.textContent === label);
        if (!button) throw Error('Missing choice: ' + label + ' after ' + board());
        button.click();
      };
      const courses = schoolLibrary.courses.filter(course => keys.includes(course.id));
      const teachers = [...document.querySelectorAll('#teachers [data-teacher]')];
      let journeys = 0;
      for (const teacher of teachers) {
        get('choose-teacher').click();
        teacher.click();
        for (const course of courses) for (const [index, lesson] of course.lessons.entries())
        for (const [topicIndex, topic] of lesson.inquiries.entries()) {
          const {coach} = lesson;
          const check = (condition, stage) => {
            if (!condition) throw Error([teacher.dataset.teacher, lesson.title, stage, board()].join(' / '));
          };
          studioLibrary.openCourse(course, index);
          get('course-discuss').click();
          check(get('teacher-name').textContent.trim() === teacher.dataset.teacher, 'selected teacher');
          const order = () => [...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')]
            .map(button => button.textContent).join('|');
          get('course-response').value = 'private work in progress';
          choose('Check my method');
          const choices = order();
          studioReview.restore({version:1,records:{[course.id+'/'+index]:{gap:7,due:Math.floor(Date.now()/86400000)+5,variant:1}}});
          const saved = JSON.stringify(studioReview.snapshot());
          check(studioReview.snapshot().records[course.id+'/'+index]?.gap === 7, 'seeded review');
          const stillWorking = () => JSON.stringify(studioReview.snapshot()) === saved &&
            get('course-response').value === 'private work in progress';
          const exact = topic.questions[1];
          studioReplyDraft(exact);
          check(board() === coach.method.prompt && order() === choices && stillWorking(), 'inquiry preview');
          await submit(exact);
          check(board() === topic.first && stillWorking(), 'local inquiry');
          choose('Show me another way');
          const active = teacher.dataset.teacher;
          const recording = speaker => 'c__'+course.id+'__'+index+'__approach_'+topicIndex+'_'+speaker.toLowerCase();
          check(board().includes(topic.approaches[active]), 'individual approach');
          let speakers = [...get('tutor-answer').querySelectorAll('[data-approach-speaker]')];
          check(speakers.length === 1 && speakers[0].dataset.recording === recording(active), 'individual recording');
          const other = Object.keys(topic.approaches).find(name => name !== active);
          choose('Compare with '+other);
          speakers = [...get('tutor-answer').querySelectorAll('[data-approach-speaker]')];
          check(speakers.length === 2 && speakers.every((node, position) => {
            const expected = position ? other : active;
            return node.dataset.recording === recording(expected) && node.textContent.includes(topic.approaches[expected]);
          }) && stillWorking(), 'comparison');
          choose('Back to the explanation');
          choose('Show me another way');
          choose('Try it with numbers');
          for (const [practiceIndex, step] of topic.practice.entries()) {
            const before = board();
            check(before.endsWith(step.prompt) && stillWorking(), 'optional new practice');
            await submit('Could it be '+step.answer+' '+step.units.at(-1)+'?');
            check(board() === before && get('tutor-status').textContent.includes('Share one value') &&
              get('tutor-question').value.startsWith('Could it be ') && stillWorking(), 'tentative practice');
            const [mistake, hint] = Object.entries(step.retry)[0];
            await submit(mistake+' '+step.units.at(-1));
            check(board().includes(hint) && !board().includes(step.worked) && stillWorking(), 'practice misconception');
            await submit(step.answer+' '+step.units.at(-1));
            const next = topic.practice[practiceIndex+1];
            check(board() === step.worked+(next ? ' '+next.prompt : '') && stillWorking(), 'practice explanation');
          }
          choose('Back to my question');
          check(board() === coach.method.prompt && order() === choices && stillWorking(), 'return to assigned method');
          choose('Back to the problem');
          const [wrong] = Object.keys(coach.retry);
          await submit(wrong);
          check(board().includes(coach.retry[wrong]) && !board().includes(coach.reason), 'original misconception');
          await submit('Why doesn’t that work?');
          check(board().includes(coach.rethink[wrong]), 'second clue');
          await submit(coach.answer);
          check(board().includes(coach.method.prompt) && !board().includes(coach.method.reason), 'original reasoning');
          choose(coach.method.answer);
          choose('New problem');
          check(board() === coach.transfer, 'fresh task');
          const [attempt] = coach.transferRetry;
          await submit(attempt.values[0]);
          check(board() === attempt.feedback && !board().includes(coach.worked), 'fresh misconception');
          const unchanged = board();
          studioReplyDraft(coach.transferAnswers[0]);
          check(board() === unchanged, 'preview left the question open');
          await submit(coach.transferAnswers[0]);
          check(board().includes(coach.transferMethod.prompt) && !board().includes(coach.worked), 'fresh reasoning');
          choose(coach.transferMethod.answer);
          check(board().includes(coach.transferMethod.reason) && !board().includes(coach.worked), 'method feedback');
          choose('Compare my working');
          check(board().includes(coach.worked), 'worked result');
          check(document.documentElement.scrollWidth <= innerWidth, 'horizontal overflow');
          get('stage-close').click();
          journeys++;
        }
      }
      return journeys;
    }""", keys)
    assert journeys == 56 and not errors, (journeys, errors)
    for key, step, topic, prompt in (
        (keys[0], 0, 0, 'Why can a piece of iron get heavier in air?'),
        (keys[1], 0, 0, 'Why count oxygen in water as well as the oxygen molecule?'),
        (keys[1], 2, 1, 'How do I convert product moles to grams?'),
    ):
        page.evaluate('([key, step]) => studioLibrary.openCourse(schoolLibrary.courses.find(c => c.id === key), step)',
                      [key, step])
        page.locator('#course-discuss').press('Enter')
        choices = page.locator('#teacher-decisions')
        choices.get_by_role('button', name=prompt, exact=True).press('Enter')
        choices.get_by_role('button', name='Compare with Maya', exact=True).press('Enter')
        page.evaluate('playedRecordings.length = 0')
        page.locator('[data-read-lesson=tutor]').press('Enter')
        expected = [f'/assets/lesson-voices/c__{key}__{step}__approach_{topic}_{name}.mp3' for name in ['elena', 'maya']]
        page.wait_for_function('suffixes => playedRecordings.length === 2 && '
                               'suffixes.every((suffix, index) => playedRecordings[index].endsWith(suffix))',
                               arg=expected, timeout=20000)
        page.locator('#stage-close').press('Enter')
    assert not errors, errors
    print('Six lesson recordings and three teacher comparisons played. All 56 offline inquiry and transfer journeys passed.')
