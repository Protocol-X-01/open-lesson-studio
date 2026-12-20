"""Exercise recorded and generated read-aloud on the hosted and Android classroom surfaces."""

import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('root', type=Path, help='Classroom directory containing index.html and assets')
args = parser.parse_args()
root = args.root.resolve()
html=root/'index.html'
native_setup="""
Object.defineProperty(window,'speechSynthesis',{value:undefined});
window.voiceCalls=[];
window.studioNativeVoice={
  postMessage(raw) {
    let command=JSON.parse(raw);
    voiceCalls.push(command);
    if (command.stop) return;
    setTimeout(() => this.onmessage?.({data:'99999:failed'}),10);
    setTimeout(() => this.onmessage?.({data:command.id+':'+(window.missingVoice?'unavailable':'started')}),30);
  }
};
"""
recordings_setup = """
window.playedClips = [];
const play = HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play = function () {
  playedClips.push(this.src);
  return play.call(this);
};
"""


def check_regional_clips(page, requested):
    page.locator('#choose-teacher').press('Enter')
    page.locator('#teachers [data-teacher=Robin]').press('Enter')
    expect(page.locator('#teacher-name')).to_have_text('Robin')
    page.locator('#stage-close').press('Enter')
    page.locator('#first-cards > summary').press('Enter')
    for path, teacher_clip, card_language in [('england','Robin','en'), ('us','en-US/Robin','en-US')]:
        page.select_option('#course-path', path)
        locale = 'en-GB' if path == 'england' else 'en-US'
        for section in ['#course-lesson','.hero','#guided-check','#first-card-word','#teacher-stage']:
            expect(page.locator(section)).to_have_attribute('lang', locale)
        page.locator('#open-teacher-stage').press('Enter')
        page.locator('#stage-voice').press('Enter')
        assert page.evaluate('(key) => playedClips.at(-1) === studioTeacherVoices[key]', teacher_clip)
        page.locator('#stage-close').press('Enter')
        page.locator('#first-card-speak').press('Enter')
        assert page.evaluate("""(locale) => Object.values(studioFirstCardAudio[locale])
            .some(clip => playedClips.at(-1) === 'data:audio/mpeg;base64,' + clip)""", card_language)
        read = page.locator('.hero [data-read-lesson=guided]')
        read.press('Enter')
        expect(page.locator('#hero-speech-status')).to_have_text('Playing the lesson recording with Maya.')
        assert requested[-1].split('/')[-1].startswith('u__')
        assert requested[-1].endswith('__en-gb.mp3') == (path == 'england')
        read.press('Enter')
        expect(page.locator('#teacher-name')).to_have_text('Robin')
    page.select_option('#first-card-language','es')
    page.select_option('#course-path','england')
    expect(page.locator('#first-card-word')).to_have_attribute('lang','es')
    page.select_option('#course-path','')
    for section in ['#course-lesson','.hero','#guided-check','#teacher-stage']:
        assert page.locator(section).get_attribute('lang') is None


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for origin in ('http://tauri.localhost','https://lesson.example'):
        page=browser.new_page()
        errors=[]
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.add_init_script(recordings_setup)
        if 'tauri' in origin: page.add_init_script(native_setup)
        else: page.add_init_script("Object.defineProperty(window,'speechSynthesis',{value:undefined});")
        recording_unavailable = False
        requested = []
        def route_asset(route):
            name=route.request.url.removeprefix(origin+'/')
            if not name:
                route.fulfill(path=html,content_type='text/html')
            elif name.startswith('assets/lesson-voices/') and (root/name).is_file():
                requested.append(name)
                if recording_unavailable:
                    route.fulfill(status=404)
                else:
                    route.fulfill(path=root/name,content_type='audio/mpeg')
            else:
                route.abort()
        page.route(origin+'/**',route_asset)
        page.goto(origin)
        page.locator('#welcome-skip').press('Enter')
        page.locator('a[href="#school-courses"]:not([data-stage])').press('Enter')
        check_regional_clips(page, requested)
        page.evaluate("studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id==='england-ks4-circuits'),2)")
        expect(page.locator('#course-narrator')).to_have_text('Lesson recording with Anika.')
        page.locator('button[data-read-lesson=course]').press('Enter')
        expect(page.locator('#course-speech-status')).to_have_text('Playing the lesson recording with Anika.')
        page.locator('button[data-read-lesson=course]').press('Enter')
        recording_unavailable = True
        page.locator('button[data-read-lesson=course]').press('Enter')
        expect(page.locator('#course-speech-status')).to_contain_text('The recording could not play.')
        assert page.locator('#course-speech-status a').count() == 0
        page.locator('#course-discuss').press('Enter')
        page.locator('#tutor-question').fill('Why repeat the readings with a reference resistor?')
        page.locator('#ask-tutor').press('Enter')
        page.locator('#hear-tutor').press('Enter')
        status=page.locator('#tutor-speech-status')
        if 'tauri' in origin:
            expect(status).to_have_text('Reading with an offline device voice.')
            assert page.evaluate("voiceCalls[0].text.length > 0 && voiceCalls[0].locale === 'en-GB'")
            page.locator('#hear-tutor').press('Enter')
            assert page.evaluate('voiceCalls[1].stop === voiceCalls[0].id')
            page.evaluate('window.missingVoice=true')
            page.locator('#hear-tutor').press('Enter')
            expect(status).to_contain_text('No offline British English voice found.')
            assert status.locator('a').count()==0
        else:
            expect(status).to_contain_text('This device has no voice available to read this text.')
            expect(status.get_by_role('link')).to_have_attribute('href','https://github.com/Protocol-X-01/open-lesson-studio/blob/main/docs/spoken-lessons.md')
            expect(status.get_by_role('link')).to_have_attribute('target','_blank')
        assert not errors, errors
        print(origin,'bundled audio and missing-voice instructions passed',flush=True)
        page.close()
    browser.close()
