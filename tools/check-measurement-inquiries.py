"""Check unfamiliar lesson questions and returning to a method offline."""

import argparse
import json
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--listen', action='store_true', help='Play a pair of comparison recordings and check cancellation')
args = parser.parse_args()
courses = {
    course['id']: course for filename in ['pathways.json','primary-foundations.json']
    for course in json.loads((root/'courses'/filename).read_text())
}
cases = [
    ('england-year1-measure',0,0,'Could the book make the top of the cup higher?'),
    ('england-year1-measure',1,1,'Does the lower pan show how much heavier it is?'),
    ('england-year1-measure',2,1,'Can I count the pours when I used two different cups?'),
    ('us-grade1-length',0,0,'Which line is shorter if the starts differ but the ends are at the same place?'),
    ('us-grade1-length',1,1,'Does it matter that the strip is folded?'),
    ('us-grade1-length',2,1,'Can I measure it if my pieces overlap?'),
    ('us-ks3-english',1,0,'Could something else cause a shorter wait if I checked on a different day?'),
]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport={'width':320, 'height':700})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda req: errors.append(req.url) if req.url.startswith('http') else None)
    if args.listen:
        page.add_init_script("""(() => {
          const AudioElement = Audio;
          window.approachAudio = [];
          window.Audio = function(src) {
            const audio = new AudioElement(src);
            if (src.includes('__approach_')) {
              audio.addEventListener('loadedmetadata',() => {
                audio.playbackRate = 2;
                approachAudio.push({url:audio.currentSrc,audio,ended:false});
              });
              audio.addEventListener('ended',() => {
                approachAudio.at(-1).ended = true;
              });
            }
            return audio;
          };
        })();""")
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    answer = page.locator('#tutor-answer')
    for course_id, step, topic, question in cases:
        course = courses[course_id]
        lesson = course['lessons'][step]
        inquiry = lesson['inquiries'][topic]
        page.evaluate('([course,step])=>studioLibrary.openCourse(course,step)',[course,step])
        page.click('#course-discuss')
        page.get_by_role('button',name='Check my method',exact=True).click()
        original = answer.inner_text()
        reasons = page.locator('#teacher-decisions [data-spoken-choice]')
        order = reasons.all_text_contents()
        assert len(order)==2 and lesson['coach']['method']['prompt'] in original
        schedule = page.evaluate('studioReview.snapshot()')
        teacher = page.inner_text('#teacher-name').strip()
        for text, response in [(question,inquiry['first']),('Why?',inquiry['approaches'][teacher]),('Why?',inquiry['again'])]:
            page.fill('#tutor-question',text)
            page.click('#ask-tutor')
            expect(answer).to_have_text(response)
            assert lesson['coach']['worked'] not in answer.inner_text()
        compare = page.get_by_role('button',name='Compare with ',exact=False)
        guest = compare.inner_text().removeprefix('Compare with ')
        page.fill('#tutor-question','My unfinished thought')
        compare.focus()
        page.keyboard.press('Enter')
        expect(page.locator('#teacher-reply')).to_be_focused()
        expect(answer).to_contain_text(inquiry['approaches'][guest])
        expect(page.locator('#tutor-question')).to_have_value('My unfinished thought')
        back = page.get_by_role('button',name='Back to the explanation',exact=True)
        back.focus()
        page.keyboard.press('Enter')
        expect(answer).to_have_text(inquiry['again'])
        expect(page.locator('#tutor-question')).to_have_value('My unfinished thought')
        page.get_by_role('button',name='Back to my question',exact=True).click()
        expect(answer).to_have_text(original)
        expect(page.locator('#tutor-question')).to_have_value('My unfinished thought')
        assert reasons.all_text_contents()==order
        assert page.evaluate('studioReview.snapshot()')==schedule
        page.click('#stage-close')

    approaches = page.evaluate("""() => {
      const get = id => document.getElementById(id);
      const board = () => get('tutor-answer').textContent;
      const buttons = () => [...get('teacher-decisions').children];
      const order = () => buttons().filter(button=>button.dataset.spokenChoice).map(button=>button.textContent).join('|');
      const choose = label => buttons().find(button=>button.textContent===label).click();
      const ask = text => {
        get('tutor-question').value = text;
        get('tutor-form').requestSubmit();
      };
      const check = (pass, message) => { if (!pass) throw Error(message+' / '+board()); };
      let count = 0;
      let comparisons = 0;
      for (const teacher of document.querySelectorAll('#teachers [data-teacher]')) {
        get('choose-teacher').click();
        teacher.click();
        const name = teacher.dataset.teacher;
        for (const course of schoolLibrary.courses) for (const [step,lesson] of course.lessons.entries()) {
          if (!lesson.inquiries?.some(topic=>topic.approaches)) continue;
          studioLibrary.openCourse(course,step);
          for (const topic of lesson.inquiries.filter(item=>item.approaches)) {
            get('course-discuss').click();
            choose('Check my method');
            const original = board(), choices = order(), schedule = JSON.stringify(studioReview.snapshot());
            ask(topic.questions[0]);
            check(board() === topic.first, name+' first inquiry');
            if (count % 2) choose('Show me another way');
            else ask('Why?');
            check(board() === topic.approaches[name], name+' approach');
            const key = 'c__'+course.id+'__'+step+'__approach_'+lesson.inquiries.indexOf(topic)+'_';
            check(get('tutor-answer').firstElementChild?.dataset.recording === key+name.toLowerCase(),
              name+' individual approach recording');
            for (const guest of Object.keys(topic.approaches).filter(teacher=>teacher!==name)) {
              const action = 'Compare with '+guest;
              const button = buttons().find(button=>button.textContent===action);
              check(button?.dataset.spokenAction === 'true', name+' voice command for '+guest);
              check(studioReplyDraft(action)?.request === action, name+' speech preview for '+guest);
              if (comparisons % 2) ask(action);
              else choose(action);
              check(board() === [name,guest].map(teacher=>teacher+' asks, “'+topic.approaches[teacher]+'”').join(String.fromCharCode(10,10)),
                name+' comparison with '+guest);
              const lines = [...get('tutor-answer').querySelectorAll('[data-approach-speaker]')];
              check(lines.length === 2 && lines.every((line,index)=>{
                const speaker = [name,guest][index];
                return line.dataset.approachSpeaker === speaker && line.dataset.recording === key+speaker.toLowerCase() &&
                  studioLessonVoiceFiles[line.dataset.recording];
              }),name+' comparison recordings');
              check(get('teacher-name').textContent.trim() === name,name+' changed teacher');
              check(JSON.stringify(studioReview.snapshot()) === schedule,name+' comparison changed review');
              comparisons++;
            }
            if (count % 2) {
              ask('Back to the explanation');
              check(board() === topic.approaches[name],name+' restored inquiry');
              choose('Show me another way');
            } else {
              ask('Why?');
            }
            check(board() === topic.again, name+' summary');
            choose('Back to my question');
            check(board() === original && order() === choices, name+' method return');
            check(JSON.stringify(studioReview.snapshot()) === schedule, name+' changed review');
            get('stage-close').click();
            count++;
          }
        }
      }
      return [count,comparisons];
    }""")
    assert approaches==[360,2520],approaches

    hint_sample = (root/'docs/evaluation/unfinished-maths-before.jsonl').read_text().splitlines()
    for i, trial in enumerate(row for row in map(json.loads,hint_sample) if row['i']=='unfinished'):
        _, course_id, step_text = trial['subject'].split('/')
        step = int(step_text)
        course = courses[course_id]
        coach = course['lessons'][step]['coach']
        page.evaluate('([course,step])=>studioLibrary.openCourse(course,step)',[course,step])
        page.click('#course-discuss')
        page.get_by_role('button',name='Check my method',exact=True).click()
        original = answer.inner_text()
        choices = page.locator('#teacher-decisions [data-spoken-choice]').all_text_contents()
        schedule = page.evaluate('studioReview.snapshot()')
        page.fill('#tutor-question',trial['question'])
        page.click('#ask-tutor')
        expect(answer).to_have_text(coach['practiceHelp']['first'])
        if i % 2:
            page.fill('#tutor-question','Can I have another clue?')
            page.click('#ask-tutor')
        else:
            page.get_by_role('button',name='Show me another way',exact=True).press('Enter')
        expect(answer).to_have_text(coach['practiceHelp']['next'])
        expect(page.locator('#model-reply-note')).to_be_hidden()
        page.get_by_role('button',name='Back to my question',exact=True).press('Enter')
        expect(answer).to_have_text(original)
        assert page.locator('#teacher-decisions [data-spoken-choice]').all_text_contents()==choices
        assert page.evaluate('studioReview.snapshot()')==schedule
        page.click('#stage-close')
    print('All six unfinished maths prompts received two clues and restored the original method.',flush=True)

    if args.listen:
        course = courses['us-grade1-length']
        page.click('#choose-teacher')
        page.click('#teachers [data-teacher=Alex]')
        page.evaluate('course=>studioLibrary.openCourse(course,2)',course)
        page.click('#course-discuss')
        page.get_by_role('button',name='Check my method',exact=True).click()
        original = answer.inner_text()
        page.fill('#tutor-question',course['lessons'][2]['inquiries'][1]['questions'][0])
        page.click('#ask-tutor')
        compare = page.get_by_role('button',name='Compare with Maya',exact=True)
        assert page.evaluate('approachAudio.length') == 0
        compare.click()
        hear = page.locator('#hear-tutor')
        speaker = answer.locator('[data-speaking]')
        status = page.locator('#tutor-speech-status')
        hear.press('Enter')
        expect(hear).to_have_attribute('aria-pressed','true')
        expect(speaker).to_have_attribute('data-approach-speaker','Alex')
        page.wait_for_function("approachAudio[0]?.audio.currentTime > .2")
        assert page.evaluate("approachAudio[0].url").endswith('__approach_1_alex.mp3')
        expect(speaker).to_have_attribute('data-approach-speaker','Maya',timeout=20000)
        page.wait_for_function("approachAudio[0].ended && approachAudio[1]?.audio.currentTime > .2")
        assert page.evaluate("approachAudio[1].url").endswith('__approach_1_maya.mp3')
        expect(status).to_have_text('Finished reading.',timeout=20000)
        assert page.evaluate("approachAudio.every(audio=>audio.ended)")
        expect(speaker).to_have_count(0)
        hear.press('Enter')
        page.wait_for_function("approachAudio[2]?.audio.currentTime > .2")
        page.get_by_role('button',name='Back to my question',exact=True).click()
        expect(answer).to_have_text(original)
        expect(hear).to_have_attribute('aria-pressed','false')
        assert page.evaluate("approachAudio.length === 3 && approachAudio[2].audio.paused")
        page.fill('#tutor-question',course['lessons'][2]['inquiries'][1]['questions'][0])
        page.click('#ask-tutor')
        page.check('#speak-replies')
        compare.click()
        page.wait_for_function("approachAudio[3]?.audio.currentTime > .2")
        hear.press('Enter')
        assert page.evaluate("approachAudio.length === 4 && approachAudio[3].audio.paused")
        expect(speaker).to_have_count(0)
        page.click('#stage-close')

    page.click('#open-teacher-stage')
    page.select_option('#tutor-mode','hint')
    page.fill('#tutor-question','Which ribbon is longer if I measured them with blocks of different sizes?')
    page.click('#ask-tutor')
    expect(answer).to_contain_text('same size piece')
    page.select_option('#tutor-mode','challenge')
    prompt = 'Give me a problem comparing lengths in craft stick units.'
    page.fill('#tutor-question',prompt)
    page.click('#ask-tutor')
    expect(answer).to_contain_text('toy rabbit')
    page.check('#use-previous')
    page.fill('#tutor-question',prompt)
    page.click('#ask-tutor')
    expect(answer).to_contain_text('two ribbons')
    assert not errors,errors
    print(f'{len(cases)} lesson inquiries, {approaches[0]} teacher approaches, {approaches[1]} comparisons and independent practice passed offline.')
    browser.close()
