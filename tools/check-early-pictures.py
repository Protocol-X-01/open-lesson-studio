"""Exercise picture turns and teacher audio without network or a speech service."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
parser.add_argument('--axe', type=Path)
args = parser.parse_args()
courses = json.loads((root/'courses/early-science.json').read_text())
first = dict(stream=1, leaf=0, sky=1, shade=0, roll=0, buzz=1)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},offline=True,reduced_motion='reduce')
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.on('request', lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    if args.axe:
        page.add_script_tag(path=str(args.axe))
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    teachers = page.locator('#teachers [data-teacher]').evaluate_all('els=>els.map(b=>b.dataset.teacher)')
    assert len(teachers)==8
    def lesson(course,i):
        page.evaluate('([c,i])=>studioLibrary.openCourse(c,i)',[course,i])
        assert page.is_visible('#picture-quiet') is False
        assert page.inner_text('#picture-reply')==''
        assert page.is_visible('#shadow-model') == (course['subject']=='Physics' and i==0)
    def scan():
        assert page.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth &&
          [...document.querySelectorAll('#picture-play button:not([hidden])')].every(b=>{
          const r=b.getBoundingClientRect();return r.width>=44 && r.height>=44 && r.x>=0 && r.right<=innerWidth})""")
        if args.axe:
            violations = page.evaluate("""async ()=>(await axe.run('#picture-play',{runOnly:{type:'tag',
              values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>v.id)""")
            assert not violations,violations
    choices = page.locator('#picture-options button')
    for course in courses:
        for i,activity in enumerate(course['lessons']):
            lesson(course,i)
            picture = activity['picture']
            assert page.inner_text('#picture-question')==picture['ask']
            descriptions = set()
            for turn in range(2):
                expected = picture[['first','second'][turn]]
                assert page.get_attribute('#picture-scene','aria-label') == expected
                assert page.text_content('#picture-start') == expected
                assert page.get_attribute('#picture-describe','aria-describedby') == 'picture-question picture-start'
                descriptions.add(expected)
                answer = first[picture['scene']] ^ turn
                choices.nth(1-answer).press('Enter')
                assert page.inner_text('#picture-reply')==picture['hint']
                scan()
                choices.nth(answer).press('Space')
                assert page.inner_text('#picture-reply')==picture['explain']
                assert not page.is_visible('#picture-quiet')
                scan()
                page.press('#picture-next','Enter')
                assert page.evaluate("()=>document.activeElement.id==='picture-describe'")
                assert not page.inner_text('#picture-reply')
            assert len(descriptions)==2 and None not in descriptions
    # Decode every picture clip independently, then capture the actual bytes
    # the playback path sends to Web Audio for a complete turn per teacher.
    page.evaluate("""async teachers=>{
      const ctx=new AudioContext(), seen=new Set();
      for(const subject of ['Physics','Science']) for(let i=0;i<3;i++)
        for(const part of ['ask','hint','explain','first','second']) for(const teacher of teachers){
          const clip=studioEarlyLessonAudio['early/'+subject+'/'+i+'/'+part][teacher];
          const audio=await ctx.decodeAudioData(Uint8Array.from(atob(clip.split(',')[1]),c=>c.charCodeAt(0)).buffer);
          if(audio.duration<2 || !audio.getChannelData(0).some(x=>Math.abs(x)>.05)) throw Error('bad clip');
          seen.add(clip);
        }
      if(seen.size!==240) throw Error('duplicate clip');
      await ctx.close();
      const decode=AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData=function(bytes,...args){
        window.played=btoa(Array.from(new Uint8Array(bytes),c=>String.fromCharCode(c)).join(''));
        return decode.call(this,bytes,...args);
      };
    }""",teachers)
    for j,name in enumerate(teachers):
        course,i = courses[j%2],j%3
        page.click('#choose-teacher')
        page.click(f'#teachers [data-teacher="{name}"]')
        lesson(course,i)
        assert page.inner_text('#picture-teacher')==name
        answer = first[course['lessons'][i]['picture']['scene']]
        describe = page.locator('#picture-describe')
        for part,control in [('first',describe),('ask',page.locator('#picture-hear')),
                             ('hint',choices.nth(1-answer)),('first',describe),
                             ('explain',choices.nth(answer)),('first',describe),
                             ('ask',page.locator('#picture-next')),('second',describe)]:
            page.evaluate('window.played=null')
            control.click()
            page.wait_for_function("()=>document.getElementById('course-speech-status').textContent.includes('reading aloud')")
            if part in ('first','second'):
                assert describe.get_attribute('aria-pressed') == 'true'
            path = f"early/{course['subject']}/{i}/{part}"
            assert page.evaluate("([key,name])=>studioEarlyLessonAudio[key][name].endsWith(','+window.played)",[path,name])
        describe.click()
        assert describe.get_attribute('aria-pressed') == 'false'
        if j%2:
            page.click('#picture-quiet')
            choices.nth(answer).click()
            assert not page.is_visible('#picture-quiet')
        lesson(course,(i+1)%3)
        assert page.get_attribute('#picture-hear','aria-pressed')!='true'
    page.select_option('#course-stage','ks2')
    assert not page.is_visible('#picture-play')
    assert not errors,errors
    browser.close()
    print('Passed 12 keyboard scenes, 240 decoded clips, 8 teacher playback sequences, reset and offline checks.')
