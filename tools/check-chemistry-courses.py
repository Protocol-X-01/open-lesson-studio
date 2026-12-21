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
        for (const course of courses) for (const [index, lesson] of course.lessons.entries()) {
          const {coach} = lesson;
          const check = (condition, stage) => {
            if (!condition) throw Error([teacher.dataset.teacher, lesson.title, stage, board()].join(' / '));
          };
          studioLibrary.openCourse(course, index);
          get('course-discuss').click();
          check(get('teacher-name').textContent.trim() === teacher.dataset.teacher, 'selected teacher');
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
    assert journeys == 48 and not errors, (journeys, errors)
    print('Six regional recordings played and 48 offline teacher journeys passed.')
