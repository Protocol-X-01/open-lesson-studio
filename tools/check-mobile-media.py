"""Check real media playback at iPhone, iPad and Android tablet viewports."""

import argparse
import json
import os
import re
import shutil
from pathlib import Path

from playwright.sync_api import TimeoutError, expect, sync_playwright


def audio_probe():
    return """
      window.mediaStarts = [];
      window.storyHighlights = [];
      new MutationObserver(records => {
        for (const {target} of records) {
          if (target.hasAttribute('data-speaking') && target.dataset.storyRecording) {
            storyHighlights.push(target.dataset.storyRecording);
          }
        }
      }).observe(document, {subtree:true, attributes:true, attributeFilter:['data-speaking']});
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        return play.apply(this, args).then(() => {
          mediaStarts.push(this.currentSrc || this.src);
          window.lastMedia = this;
        });
      };
    """


def open_section(page, section):
    details = page.locator('#'+section)
    if details.get_attribute('open') is None:
        details.locator('summary').first.tap()
    expect(details).to_have_attribute('open','')


def set_region(page, region):
    open_section(page,'school-courses')
    page.locator('#course-path').select_option(region)


def check_cards(page, locale):
    open_section(page,'first-cards')
    for stage,word in (('baby','bell'),('toddler','cat'),('reader','sun')):
        page.locator('#first-card-stage').select_option(stage)
        hear = page.locator('#first-card-speak')
        expect(hear).to_be_enabled()
        assert hear.bounding_box()['height'] >= 44
        assert page.locator('#first-card-next').bounding_box()['height'] >= 44
        if stage == 'reader':
            expect(page.locator('#first-card-word')).to_be_empty()
            page.locator('#first-card-reveal').tap()
        expect(page.locator('#first-card-word')).to_have_text(word)
        offset = page.evaluate('mediaStarts.length')
        hear.tap()
        page.wait_for_function("""({locale,word,offset}) =>
            mediaStarts.slice(offset).includes('data:audio/mpeg;base64,'+studioFirstCardAudio[locale][word])
        """,arg=dict(locale=locale,word=word,offset=offset))
    page.locator('#first-card-stage').select_option('baby')
    page.locator('#first-card-sound').tap()
    expect(page.locator('#first-card-audio-status')).to_have_text('Playing a sound pattern.')
    page.locator('#first-card-stop').tap()
    expect(page.locator('#first-card-stop')).to_be_hidden()


def advance_recording(page, offset, suffix):
    try:
        page.wait_for_function("""({offset, suffix}) =>
            mediaStarts.slice(offset).some(src => src.endsWith(suffix))
        """,arg=dict(offset=offset,suffix=suffix))
    except TimeoutError as error:
        started = page.evaluate('offset => mediaStarts.slice(offset)',offset)
        status = page.locator('#story-speech-status').text_content()
        raise AssertionError(f'Expected {suffix}; started {started}; status {status}') from error
    page.evaluate('lastMedia.playbackRate = 4')


def check_story_pause(page, read, start, track):
    pause = page.locator('#story-pause')
    status = page.locator('#story-speech-status')
    expect(pause).to_be_hidden()
    read.tap()
    page.wait_for_function("""track => window.lastMedia?.currentSrc.endsWith(track)
      && !lastMedia.paused && lastMedia.currentTime >= 0.15""",arg=track)
    assert pause.bounding_box()['height'] >= 44
    pause.tap()
    expect(pause).to_have_text('Resume reading')
    expect(status).to_have_text('Reading paused.')
    expect(page.locator('#story-reader [data-speaking]')).to_have_count(1)
    mark = page.evaluate('lastMedia.currentTime')
    assert page.evaluate('lastMedia.paused')
    pause.tap()
    expect(pause).to_have_text('Pause reading')
    page.wait_for_function('mark => !lastMedia.paused && lastMedia.currentTime > mark',arg=mark)
    assert page.evaluate('lastMedia.currentSrc').endswith(track)
    pause.tap()
    expect(pause).to_have_text('Resume reading')
    start.select_option('0')
    expect(pause).to_be_hidden()
    expect(read).to_have_attribute('aria-pressed','false')
    assert page.evaluate('lastMedia.paused')
    expect(page.locator('#story-reader [data-speaking]')).to_have_count(0)


def check_stories(page, locale):
    open_section(page,'reading-shelf')
    family = page.locator('#family-mode')
    family.uncheck()
    page.locator('#story-select').select_option('pocket-for-a-pea')
    page.locator('#story-language').select_option('en')
    read = page.locator('[data-read-lesson=story]')
    assert read.bounding_box()['height'] >= 44
    start = page.get_by_role('combobox',name='Start listening at')
    assert start.bounding_box()['height'] >= 44
    start.select_option('')
    toward = 'robin__'+locale
    parts = page.locator('#story-body p').count()
    tracks = ['story__pocket-for-a-pea__'+track
              for track in ('title', *(f'part-{i}' for i in range(parts)), 'question')]
    offset = page.evaluate('mediaStarts.length')
    highlight_offset = page.evaluate('storyHighlights.length')
    read.tap()
    for key in tracks:
        advance_recording(page,offset,key+'__'+toward+'.mp3')
    expect(page.locator('#story-speech-status')).to_have_text('Finished reading.')
    assert page.evaluate('offset => storyHighlights.slice(offset)', highlight_offset) == tracks
    expect(page.locator('#story-reader [data-speaking]')).to_have_count(0)
    read.tap()
    expect(read).to_have_attribute('aria-pressed','true')
    read.tap()
    expect(read).to_have_attribute('aria-pressed','false')
    last = parts - 1
    start.select_option(str(last))
    expect(read).to_have_text(f'🔊 Read aloud from part {parts}')
    offset = page.evaluate('mediaStarts.length')
    read.tap()
    for track in (f'part-{last}', 'question'):
        key = 'story__pocket-for-a-pea__'+track
        advance_recording(page,offset,key+'__'+toward+'.mp3')
    expect(page.locator('#story-speech-status')).to_have_text('Finished reading.')
    played = page.evaluate('offset => mediaStarts.slice(offset)',offset)
    assert [Path(url).name for url in played] == [
        f'story__pocket-for-a-pea__part-{last}__{toward}.mp3',
        f'story__pocket-for-a-pea__question__{toward}.mp3',
    ]
    check_story_pause(page,read,start,f'story__pocket-for-a-pea__part-{last}__{toward}.mp3')
    family.check()
    expect(start).to_be_hidden()
    expect(page.locator('#story-body p')).to_have_count(1)
    expect(read).to_contain_text('Read this part aloud')
    page.locator('#story-pass').tap()
    offset = page.evaluate('mediaStarts.length')
    read.tap()
    advance_recording(page,offset,'story__pocket-for-a-pea__part-1__'+toward+'.mp3')
    expect(read).to_have_attribute('aria-pressed','false')
    assert len(page.evaluate('({offset})=>mediaStarts.slice(offset)',{'offset':offset})) == 1
    page.locator('#story-language').select_option('es')
    expect(read).to_be_hidden()
    expect(start).to_be_hidden()
    expect(page.locator('#story-reader [data-speaking]')).to_have_count(0)
    page.locator('#story-language').select_option('en')
    family.uncheck()
    expect(start).to_have_value('0')


def check_story_teacher_choices(page):
    read = page.locator('[data-read-lesson=story]')
    start = page.locator('#story-start')
    teachers = page.locator('#teachers [data-teacher]').evaluate_all('buttons => buttons.map(button => button.dataset.teacher)')
    assert len(teachers) == 8
    for region, locale in (('england','en-gb'),('us','en-us')):
        set_region(page,region)
        expect(read).to_have_attribute('aria-pressed','false')
        for teacher in teachers:
            page.locator('#choose-teacher').tap()
            page.locator(f'#teachers [data-teacher="{teacher}"]').tap()
            expect(read).to_have_attribute('aria-pressed','false')
            expect(start).to_have_value('0')
            offset = page.evaluate('mediaStarts.length')
            read.tap()
            key = 'story__pocket-for-a-pea__part-0'
            advance_recording(page,offset,f'{key}__{teacher.lower()}__{locale}.mp3')
            expect(page.locator('#story-speech-status')).to_have_text(f'{teacher} is reading aloud.')
            expect(page.locator(f'[data-story-recording="{key}"]')).to_have_attribute('data-speaking','')


def check_story_continue(page):
    set_region(page,'england')
    open_section(page,'reading-shelf')
    select = page.locator('#story-select')
    read = page.locator('[data-read-lesson=story]')
    continuation = page.locator('#story-continue')
    start = page.locator('#story-start')
    status = page.locator('#story-speech-status')
    page.locator('#choose-teacher').tap()
    page.locator('#teachers [data-teacher=Robin]').tap()
    select.select_option('pocket-for-a-pea')
    page.locator('#story-language').select_option('en')
    start.select_option('0')
    before = page.evaluate('studioLibrary.snapshot()')
    expect(continuation).to_be_hidden()
    offset = page.evaluate('mediaStarts.length')
    read.tap()
    advance_recording(page,offset,'pocket-for-a-pea__part-0__robin__en-gb.mp3')
    advance_recording(page,offset,'pocket-for-a-pea__part-1__robin__en-gb.mp3')
    read.tap()
    expect(continuation).to_have_text('Continue from part 2')
    assert continuation.bounding_box()['height'] >= 44
    assert page.evaluate('studioLibrary.snapshot()') == before

    select.select_option(index=0 if select.evaluate('(el) => el.selectedIndex') else 1)
    expect(continuation).to_be_hidden()
    select.select_option('pocket-for-a-pea')
    expect(continuation).to_be_visible()
    page.locator('#story-language').select_option('es')
    expect(continuation).to_be_hidden()
    page.locator('#story-language').select_option('en')
    page.locator('#family-mode').check()
    expect(continuation).to_be_hidden()
    page.locator('#family-mode').uncheck()
    expect(continuation).to_be_visible()

    set_region(page,'us')
    expect(continuation).to_be_visible()
    page.locator('#choose-teacher').tap()
    page.locator('#teachers [data-teacher=Maya]').tap()
    offset = page.evaluate('mediaStarts.length')
    continuation.press('Enter')
    expect(read).to_be_focused()
    expect(continuation).to_be_hidden()
    expect(start).to_have_value('0')
    parts = page.locator('#story-body p').count()
    for track in (*(f'part-{i}' for i in range(1,parts)), 'question'):
        advance_recording(page,offset,f'pocket-for-a-pea__{track}__maya__en-us.mp3')
    expect(status).to_have_text('Finished reading.')
    expect(continuation).to_be_hidden()
    played = page.evaluate('offset => mediaStarts.slice(offset)',offset)
    story_tracks = [Path(url).name for url in played if Path(url).name.startswith('story__')]
    assert story_tracks == [
        f'story__pocket-for-a-pea__{track}__maya__en-us.mp3'
        for track in (*(f'part-{i}' for i in range(1,parts)), 'question')
    ], story_tracks
    offset = page.evaluate('mediaStarts.length')
    read.tap()
    advance_recording(page,offset,'pocket-for-a-pea__part-0__maya__en-us.mp3')
    page.locator('#reading-shelf > summary').tap()
    expect(read).to_have_attribute('aria-pressed','false')
    open_section(page,'reading-shelf')
    expect(continuation).to_have_text('Continue from part 1')
    if page.url.startswith(('http://','https://')):
        def confirm_switch(dialog):
            if dialog.message.startswith('Switch notebooks and leave your unsaved changes?'):
                dialog.accept()
            else:
                dialog.dismiss()

        page.on('dialog',confirm_switch)
        notebook_panel = page.locator('details.notebook')
        if notebook_panel.get_attribute('open') is None:
            notebook_panel.locator('summary').tap()
        notebook = page.locator('#learner-notebook')
        previous_notebook = notebook.input_value()
        page.locator('#new-notebook').tap()
        page.locator('#notebook-nickname').fill('Story rehearsal')
        page.locator('#new-notebook-form button').tap()
        assert notebook.input_value() != previous_notebook
        page.locator('#welcome-skip').tap()
        open_section(page,'reading-shelf')
        select.select_option('pocket-for-a-pea')
        expect(continuation).to_be_hidden()
        notebook.select_option(previous_notebook)
        expect(notebook).to_have_value(previous_notebook)
        page.locator('#welcome-skip').tap()
        open_section(page,'reading-shelf')
        select.select_option('pocket-for-a-pea')
        expect(continuation).to_be_hidden()
        page.remove_listener('dialog',confirm_switch)
    page.reload()
    page.locator('#welcome-skip').tap()
    open_section(page,'reading-shelf')
    select.select_option('pocket-for-a-pea')
    expect(continuation).to_be_hidden()


def check_fraction_lines(page):
    set_region(page,'us')
    page.locator('#course-stage').select_option(label='Grade 3')
    page.locator('#course-subject').select_option('Mathematics')
    page.locator('#course-picker').select_option(label='Mark a park trail')
    figure = page.locator('#course-figure')
    read = page.locator('[data-read-lesson=course]')
    for index, (marker, steps, whole) in enumerate([('A',1,4), ('T',4,6), ('Q',4,8)]):
        page.locator('#course-steps button').nth(index).tap()
        trace = figure.get_by_role('button',name='Trace to '+marker,exact=True)
        assert trace.bounding_box()['height'] >= 44
        trace.tap()
        expect(trace).to_have_attribute('aria-pressed','true')
        unit = 'step' if steps == 1 else 'equal steps'
        expect(figure.get_by_role('status')).to_have_text(
            f'Marker {marker} is {steps} {unit} from 0. The whole line has {whole} equal steps.')
        expect(figure.locator('[data-traced]')).to_have_count(steps+1)
        offset = page.evaluate('mediaStarts.length')
        read.tap()
        page.wait_for_function("""([offset, suffix]) =>
          mediaStarts.slice(offset).some(src => src.endsWith(suffix))
        """,arg=[offset,f'c__us-grade3-fraction-lines__{index}.mp3'])
        expect(read).to_have_attribute('aria-pressed','true')
        read.tap()
        expect(read).to_have_attribute('aria-pressed','false')
    practice = page.locator('#course-line-practice')
    practice.locator(':scope > summary').tap()
    reference = practice.locator('#line-practice-reference')
    expect(reference).to_be_visible()
    for parts, point in (('6','3'),('8','4')):
        practice.locator('#line-practice-spaces').fill(parts)
        practice.locator('#line-practice-landing').fill(point)
        practice.get_by_role('button',name='Check my line').tap()
        expect(practice.get_by_role('status')).to_contain_text(f'{point}/{parts} lands at R.')
    expect(practice.locator('#line-practice-matches')).to_have_text('Matches found: 3/6, 4/8.')
    practice.locator('#line-practice-task').select_option('transfer')
    practice.locator('#line-practice-spaces').fill('8')
    practice.locator('#line-practice-landing').fill('6')
    practice.get_by_role('button',name='Check my line').tap()
    expect(practice.get_by_role('status')).to_contain_text('6/8 lands at R.')
    worked = practice.locator('#line-practice-worked')
    expect(worked).to_be_hidden()
    practice.get_by_text('Compare my explanation',exact=True).tap()
    expect(worked).to_contain_text('Each fourth fits exactly two eighths.')
    page.locator('#course-discuss').tap()
    page.locator('#tutor-question').fill('Give me a clue: Are 3/6 and 4/8 equal?')
    page.locator('#ask-tutor').tap()
    expect(page.locator('#tutor-answer')).to_have_text(
        'How could you mark both fractions from zero on two lines with the same whole?')


def check_geometry(page):
    for region,year,course,title,choice in (
        ('england','Year 4','england-year4-shape-properties','Design a puppet theatre','Tile R'),
        ('us','Grade 4','us-grade4-angle-measure','Plan a robot’s turns','120 degrees'),
    ):
        set_region(page,region)
        page.locator('#course-stage').select_option(label=year)
        page.locator('#course-subject').select_option('Mathematics')
        picker = page.locator('#course-picker')
        if picker.is_visible():
            picker.select_option(course)
        expect(page.locator('#course-title')).to_have_text(title)
        page.locator('#course-steps button').nth(1).tap()
        figure = page.locator('#course-figure')
        canvas = figure.get_by_role('img')
        expect(canvas).to_be_visible()
        assert canvas.bounding_box()['width'] <= page.viewport_size['width']
        expect(figure.get_by_role('rowheader')).to_have_count(3)
        audio_start = page.evaluate('mediaStarts.length')
        read = page.locator('[data-read-lesson=course]')
        read.tap()
        page.wait_for_function("([offset,suffix])=>mediaStarts.slice(offset).some(src=>src.endsWith(suffix))",
            arg=[audio_start,f'c__{course}__1.mp3'])
        read.tap()
        if region == 'us':
            practice = page.locator('#course-protractor')
            practice.locator('summary').tap()
            check = practice.get_by_role('button',name='Check my measurement')
            check.tap()
            expect(practice.locator('#protractor-feedback')).to_contain_text('Move the center mark')
            practice.locator('#protractor-center').select_option('0')
            practice.locator('#protractor-rotation').select_option('0')
            practice.locator('#protractor-scale').select_option('right')
            practice.locator('#protractor-reading').fill('70')
            check.tap()
            expect(practice.locator('#protractor-feedback')).to_contain_text('70 degrees.')
        page.locator('#course-discuss').tap()
        question = page.locator('#tutor-question')
        question.fill(choice)
        page.locator('#ask-tutor').tap()
        expect(page.locator('#tutor-answer')).to_contain_text(
            'square corner' if region == 'england' else 'Estimate the opening first')
        page.locator('#stage-close').tap()
        if region == 'england':
            page.locator('#course-steps button').nth(2).tap()
            practice = page.locator('#course-mirror')
            practice.locator('summary').tap()
            check = practice.get_by_role('button',name='Check my pattern')
            check.tap()
            expect(practice.locator('#mirror-feedback')).to_contain_text('choose a square')
            grid = practice.locator('#mirror-grid')
            for index,(row,column) in enumerate(((1,5),(4,4),(3,3))):
                practice.locator('#mirror-bead').select_option(str(index))
                grid.get_by_role('button',name=f'Row {row}, column {column}',exact=False).tap()
            check.tap()
            expect(practice.locator('#mirror-feedback')).to_contain_text('All three beads match')


def check_primary_data(page):
    courses = Path(__file__).resolve().parents[1]/'courses'/'primary-data.json'
    page.locator('#choose-teacher').tap()
    page.get_by_role('button',name='Meet and hear Robin',exact=True).tap()
    for course in json.loads(courses.read_text()):
        set_region(page,course['path'])
        page.locator('#course-stage').select_option(label=course['year'])
        page.locator('#course-subject').select_option(course['subject'])
        page.locator('#course-picker').select_option(course['id'])
        expect(page.locator('#course-title')).to_have_text(course['title'])
        for index,lesson in enumerate(course['lessons']):
            page.locator('#course-steps button').nth(index).tap()
            figure = lesson['figure']
            model = page.locator('#course-figure')
            expect(model).to_contain_text(figure['caption'])
            expect(model.get_by_role('rowheader')).to_have_count(len(figure['rows']))
            if figure.get('connected'):
                model.get_by_role('button',name='Plot the readings').tap()
                time, value = figure['rows'][1]
                trace = model.get_by_role('button',name=re.compile(rf'^Trace \({time}, {value}\)'))
                trace.tap()
                expect(trace).to_have_attribute('aria-pressed','true')
                expect(model.locator('.figure-reading')).to_contain_text(f'{value} (Temperature (°C))')
            elif figure['kind'] == 'pictogram':
                assert [row.count('■') for row in model.locator('.picture-graph-row').all_text_contents()] == [
                    value//figure['scale'] for _,value in figure['rows']]
            elif figure['kind'] == 'bars':
                expect(model.locator('.chart-ticks span')).to_have_text([
                    str(tick) for tick in range(0,figure['maximum']+1,figure['scale'])])
            else:
                raise AssertionError('Unexpected figure in '+lesson['title'])
            assert page.evaluate('document.documentElement.scrollWidth === window.innerWidth'),lesson['title']
        inquiry, = course['lessons'][-1]['inquiries']
        page.locator('#course-discuss').tap()
        page.locator('#tutor-question').fill(inquiry['questions'][0])
        page.locator('#ask-tutor').tap()
        expect(page.locator('#tutor-answer')).to_have_text(inquiry['first'])
        page.get_by_role('button',name='Show me another way',exact=True).tap()
        expect(page.locator('#tutor-answer')).to_have_text(inquiry['approaches']['Robin'])
        offset = page.evaluate('mediaStarts.length')
        page.locator('#hear-tutor').tap()
        advance_recording(page,offset,f"c__{course['id']}__2__approach_0_robin.mp3")
        page.get_by_role('button',name='Back to my question',exact=True).tap()
        expect(page.locator('#tutor-answer')).to_have_text(course['lessons'][-1]['try'])
        page.locator('#stage-close').tap()


def check_chemistry(page):
    courses = Path(__file__).resolve().parents[1] / 'courses' / 'upper-chemistry.json'
    course_data = {course['id']: course for course in json.loads(courses.read_text())}
    page.locator('#choose-teacher').tap()
    page.locator('#teachers [data-teacher=Maya]').tap()
    for region, year, key, index, topic, question in (
        ('england', 'Key Stage 4', 'england-ks4-reaction-mass', 1, 0, 'Why did the balance get lighter when gas left?'),
        ('us', 'High school', 'us-hs-atom-accounting', 2, 0, 'Why use the balanced equation before working out the grams?'),
        ('us', 'High school', 'us-hs-atom-accounting', 2, 1, 'How do I convert product moles to grams?'),
    ):
        set_region(page, region)
        page.locator('#course-stage').select_option(label=year)
        page.locator('#course-subject').select_option('Science')
        page.locator('#course-picker').select_option(key)
        page.locator('#course-steps button').nth(index).tap()

        lesson = course_data[key]['lessons'][index]
        inquiry = lesson['inquiries'][topic]
        working = 'My own first attempt'
        response = page.locator('#course-response')
        response.fill(working)
        page.locator('#course-discuss').tap()
        board = page.locator('#tutor-answer')
        decisions = page.locator('#teacher-decisions')

        def choose(label):
            decisions.get_by_role('button', name=label, exact=True).tap()

        choose('Check my method')
        expect(board).to_have_text(lesson['coach']['method']['prompt'])
        choices = decisions.locator('[data-spoken-choice]').all_text_contents()
        assert len(choices) >= 2
        review = page.evaluate("""key => {
            studioReview.restore({version:1, records:{
                [key]:{gap:7, due:Math.floor(Date.now()/86400000)+5, variant:1}
            }});
            return studioReview.snapshot();
        }""", f'{key}/{index}')
        assert review['records'][f'{key}/{index}']['gap'] == 7

        entry = page.locator('#tutor-question')
        entry.fill(question)
        page.locator('#ask-tutor').tap()
        expect(board).to_have_text(inquiry['first'])
        choose('Show me another way')
        expect(board).to_have_text(inquiry['approaches']['Maya'])
        choose('Compare with Daniel')
        expect(board.locator('[data-approach-speaker]')).to_have_text([
            'Maya asks, “' + inquiry['approaches']['Maya'] + '”',
            'Daniel asks, “' + inquiry['approaches']['Daniel'] + '”',
        ])
        offset = page.evaluate('mediaStarts.length')
        hear = page.locator('#hear-tutor')
        hear.tap()
        tracks = [f'c__{key}__{index}__approach_{topic}_{speaker}.mp3' for speaker in ('maya', 'daniel')]
        for track in tracks:
            advance_recording(page, offset, track)
        expect(hear).to_have_attribute('aria-pressed', 'false')
        assert [Path(url).name for url in page.evaluate('offset => mediaStarts.slice(offset)', offset)] == tracks

        choose('Back to the explanation')
        choose('Show me another way')
        choose('Try it with numbers')
        practice = inquiry['practice'][0]
        expect(board).to_have_text(practice['prompt'])
        tentative = f"Could it be {practice['answer']} {practice['units'][-1]}?"
        viewport = page.viewport_size
        page.set_viewport_size({**viewport, 'height': min(viewport['height'], 320)})
        try:
            entry.fill(tentative)
            page.locator('#ask-tutor').tap()
            expect(board).to_have_text(practice['prompt'])
            expect(page.locator('#tutor-status')).to_contain_text('Share one value')
            expect(entry).to_have_value(tentative)
            expect(entry).to_be_focused()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        finally:
            page.set_viewport_size(viewport)
        choose('Back to my question')
        expect(board).to_have_text(lesson['coach']['method']['prompt'])
        expect(decisions.locator('[data-spoken-choice]')).to_have_text(choices)
        assert page.evaluate('studioReview.snapshot()') == review
        page.locator('#stage-close').tap()
        expect(response).to_have_value(working)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('page',help='An extracted classroom HTML file or an HTTP preview URL')
    parser.add_argument('--chromium-only',action='store_true',help='Run the Android tablet viewport without WebKit')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--stories',action='store_true',help='Also check the recorded English stories')
    mode.add_argument('--story-continue',action='store_true',help='Check that interrupted English stories can continue from the current part')
    mode.add_argument('--fraction-lines',action='store_true',help='Check the California fraction course instead')
    mode.add_argument('--primary-geometry',action='store_true',help='Check both primary geometry courses instead')
    mode.add_argument('--primary-data',action='store_true',help='Check the primary time, picture and bar graphs')
    mode.add_argument('--chemistry',action='store_true',help='Check regional chemistry inquiry, recordings and interrupted practice')
    args = parser.parse_args()
    offline = not args.page.startswith(('http://','https://'))
    url = Path(args.page).resolve().as_uri() if offline else args.page
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--mute-audio'])
        profiles = []
        if not args.chromium_only:
            webkit = pw.webkit.launch(env={**os.environ,'GST_AUDIO_SINK':'fakesink'})
            profiles.extend((webkit,name,pw.devices[name]) for name in (
                'iPhone 15','iPhone 15 landscape','iPad Mini','iPad Pro 11 landscape'
            ))
        profiles.append((chromium,'Android tablet',dict(viewport={'width':800,'height':1280},
                                                       is_mobile=True,has_touch=True)))
        for browser,name,device in profiles:
            # WebKit's offline emulation can block file URL navigation. Block HTTP
            # traffic directly for local pages and still fail on attempted requests.
            context = browser.new_context(**device,offline=offline and browser.browser_type.name == 'chromium')
            if offline:
                context.route(re.compile(r'^https?://'),lambda route:route.abort())
            page = context.new_page()
            width = device['viewport']['width']
            page.set_default_timeout(15000)
            page.add_init_script(audio_probe())
            errors,requests = [],[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.on('request',lambda request:requests.append(request.url))
            page.goto(url)
            page.locator('#welcome-skip').tap()
            if args.fraction_lines:
                check_fraction_lines(page)
                features = 'fraction tracing, equivalence, playback and teacher hint'
            elif args.primary_geometry:
                check_geometry(page)
                features = 'regional geometry diagrams, narration and misconception feedback'
            elif args.primary_data:
                check_primary_data(page)
                features = 'regional graphs, touch tracing and recorded teacher coaching'
            elif args.chemistry:
                check_chemistry(page)
                features = 'regional chemistry inquiry, both teacher recordings and preserved working'
            elif args.story_continue:
                check_story_continue(page)
                features = 'story continuation, regional teacher choice and session isolation'
            else:
                if args.stories:
                    page.locator('#choose-teacher').tap()
                    page.locator('#teachers [data-teacher=Robin]').tap()
                set_region(page,'england')
                check_cards(page,'en')
                if args.stories:
                    check_stories(page,'en-gb')
                assert page.evaluate('document.documentElement.scrollWidth') <= width, name
                set_region(page,'us')
                check_cards(page,'en-US')
                if args.stories:
                    check_stories(page,'en-us')
                    if name in ('iPhone 15','Android tablet'):
                        check_story_teacher_choices(page)
                        print(browser.browser_type.name, name, 'all eight story teachers in both accents passed',flush=True)
                features = 'flashcards and story in both accents' if args.stories else 'flashcards in both accents'
            assert page.evaluate('document.documentElement.scrollWidth') <= width, name
            assert not errors,errors
            if offline:
                assert not [request for request in requests if request.startswith(('http:','https:'))],requests
            print(browser.browser_type.name, name, features, 'passed',flush=True)
            context.close()


if __name__ == '__main__':
    main()
