"""Rehearse the six private teacher-comparison activities from an offline archive."""

import argparse
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright


ROUTES = (
    ('cups', 'england', 'Year 1', 'Mathematics', 'Measure at the play café',
     'Stand the cups side by side', 'Why must the cups start together?'),
    ('tiles', 'us', 'Grade 1', 'Mathematics', 'Build a trail for toy animals',
     'Measure a path in equal tiles', 'What if the tiles overlap?'),
    ('editorial', 'us', 'Grade 7', 'English', 'Grade 7 · Edit a student editorial',
     'Evaluate evidence', 'Can I say the new crossing caused the shorter wait?'),
)


def rehearse(page, route, compare):
    label, region, year, subject, course, lesson, question = route
    page.locator('#welcome-skip').press('Enter')
    page.locator('a[href="#school-courses"]:not([data-stage])').press('Enter')
    page.locator('#course-path').select_option(region)
    page.locator('#course-stage').select_option(label=year)
    page.locator('#course-subject').select_option(label=subject)
    picker = page.locator('#course-picker')
    if picker.is_visible():
        picker.select_option(label=course)
    else:
        expect(picker.locator('option:checked')).to_have_text(course)
    page.get_by_role('button', name=lesson, exact=False).press('Enter')
    expect(page.locator('#course-lesson-title')).to_have_text(lesson)
    authored = page.evaluate("""question => {
        const course = studioLibrary.currentCourse();
        const step = course.lessons.findIndex(lesson => lesson.inquiries?.some(item => item.questions.includes(question)));
        const lesson = course.lessons[step];
        const topic = lesson.inquiries.findIndex(item => item.questions.includes(question));
        return {id:course.id, step, topic, inquiry:lesson.inquiries[topic], worked:lesson.coach.worked};
    }""", question)
    schedule = page.evaluate('studioReview.snapshot()')
    page.locator('#course-discuss').press('Enter')
    choices = page.locator('#teacher-decisions')
    choices.get_by_role('button', name='Check my method', exact=True).press('Enter')
    board = page.locator('#tutor-answer')
    original = board.inner_text()
    options = choices.locator('[data-spoken-choice]')
    order = options.all_text_contents()
    assert len(order) == 2

    page.locator('#tutor-question').fill(question)
    page.locator('#ask-tutor').press('Enter')
    expect(board).to_have_text(authored['inquiry']['first'])
    action = 'Compare with Daniel' if compare else 'Show me another way'
    choices.get_by_role('button', name=action, exact=True).press('Enter')
    speakers = ['Maya', 'Daniel'] if compare else ['Maya']
    segments = board.locator('[data-approach-speaker]')
    expect(segments).to_have_count(len(speakers))
    for i, name in enumerate(speakers):
        expect(segments.nth(i)).to_have_attribute('data-approach-speaker', name)
        expect(segments.nth(i)).to_contain_text(authored['inquiry']['approaches'][name])
    expect(board).not_to_contain_text(authored['worked'])
    expect(page.locator('#teacher-name')).to_have_text('Maya')

    page.locator('#hear-tutor').press('Enter')
    expect(page.locator('#tutor-speech-status')).to_have_text('Finished reading.', timeout=30000)
    tracks = page.evaluate('played.map(src => new URL(src).pathname.split("/").at(-1))')
    prefix = f"c__{authored['id']}__{authored['step']}__approach_{authored['topic']}_"
    assert tracks == [prefix + name.lower() + '.mp3' for name in speakers], tracks
    choices.get_by_role('button', name='Back to my question', exact=True).press('Enter')
    expect(board).to_have_text(original)
    assert options.all_text_contents() == order
    assert page.evaluate('studioReview.snapshot()') == schedule
    print(label, 'compare' if compare else 'single', 'prompt, playback and method return passed', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('page', type=Path, help='HTML page from the fully extracted offline ZIP')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        for route in ROUTES:
            for compare in (False, True):
                page = browser.new_page(offline=True, viewport={'width': 320, 'height': 700})
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.on('request', lambda request: errors.append(request.url) if request.url.startswith('http') else None)
                page.add_init_script("""window.played = [];
                  const play = HTMLMediaElement.prototype.play;
                  HTMLMediaElement.prototype.play = function () {
                    if (this.src.includes('__approach_')) {
                      this.playbackRate = 3;
                      played.push(this.src);
                    }
                    return play.call(this);
                  };""")
                page.goto(args.page.resolve().as_uri())
                rehearse(page, route, compare)
                assert not errors, errors
                page.close()
        browser.close()


if __name__ == '__main__':
    main()
