"""Exercise microphone and playback races on a simulated local classroom."""
import argparse
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--measure', action='store_true', help='Report results on a prior classroom')
args = parser.parse_args()
origin = 'http://127.0.0.1:14879'
marker = 'CedarPrivateWords'

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    context = browser.new_context(offline=True)
    context.route(origin+'/**',lambda route: route.fulfill(path=args.page,content_type='text/html')
                  if route.request.url==origin+'/' else route.fulfill(status=404))
    context.add_init_script("""{
      const race = window.voiceRace = {mode:'allow',tracks:[],permissions:[],requests:[],spoken:[],cancellations:0};
      const track = () => {
        const entry = {stopped:false,stop(){this.stopped=true}};
        race.tracks.push(entry);
        return {getTracks:()=>[entry]};
      };
      Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:() => {
        if(race.mode==='deny') return Promise.reject(new DOMException('Test denial','NotAllowedError'));
        if(race.mode==='wait') return new Promise(resolve=>race.permissions.push(()=>resolve(track())));
        return Promise.resolve(track());
      }});
      window.MediaRecorder = class {
        start(){this.state='recording'; this.mimeType='audio/wav'}
        stop(){
          this.state='inactive';
          const bytes = new ArrayBuffer(44+2*800);
          const data = new DataView(bytes);
          const name = (offset,text)=>[...text].forEach((c,i)=>data.setUint8(offset+i,c.charCodeAt(0)));
          name(0,'RIFF'); data.setUint32(4,bytes.byteLength-8,true); name(8,'WAVE');
          name(12,'fmt '); data.setUint32(16,16,true); data.setUint16(20,1,true); data.setUint16(22,1,true);
          data.setUint32(24,16000,true); data.setUint32(28,32000,true); data.setUint16(32,2,true);
          data.setUint16(34,16,true); name(36,'data'); data.setUint32(40,bytes.byteLength-44,true);
          queueMicrotask(()=>{
            this.ondataavailable?.({data:new Blob([bytes],{type:this.mimeType})});
            this.onstop?.();
          });
        }
      };
      window.AudioContext = class { resume(){return Promise.resolve()} close(){return Promise.resolve()} };
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>[{localService:true,lang:'en-GB'}],
        addEventListener(){},removeEventListener(){},
        cancel(){race.cancellations++},speak(part){race.spoken.push(part)}
      }});
      window.SpeechSynthesisUtterance = class {constructor(text){this.text=text}};
      window.fetch = async (url,options) => {
        if(url==='/api/speech/status') return {ok:true,json:async()=>({tts:true,stt:true})};
        if(url==='/api/tutor/status') return {ok:true,json:async()=>({available:false})};
        if(!['/api/speech/speak','/api/speech/transcribe'].includes(url)) throw Error('Unexpected request '+url);
        return new Promise(resolve=>race.requests.push({url,signal:options.signal,
          answer:text=>resolve({status:200,ok:true,json:async()=>({text})}),
          fail:status=>resolve({status,ok:false})
        }));
      };
    }""")
    errors = []

    def open_page():
        page = context.new_page()
        page.set_default_timeout(8000)
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('dialog',lambda dialog:dialog.accept())
        page.goto(origin+'/')
        page.click('#welcome-skip')
        return page

    def new_notebook(page,label):
        page.click('#new-notebook')
        page.fill('#notebook-nickname',label)
        page.click('#new-notebook-form button')
        page.click('#welcome-skip')
        return page.input_value('#learner-notebook')

    owner = open_page()
    listener = open_page()
    key = new_notebook(owner,'Cedar classroom')

    def start_teacher(page):
        if page.is_visible('#welcome-skip'):
            page.click('#welcome-skip')
        page.click('#talk-teacher')
        page.click('[data-speak-answer=tutor]')
        expect(page.locator('#mic-start')).to_be_visible()

    def record(page,count):
        page.click('#mic-start')
        expect(page.locator('#mic-finish')).to_be_visible()
        page.click('#mic-finish')
        page.wait_for_function('count=>voiceRace.requests.length===count',arg=count)

    def no_draft(page):
        expect(page.locator('#spoken-draft')).to_have_value('')
        expect(page.locator('#spoken-answer-dialog')).not_to_be_visible()
        expect(page.locator('#tutor-question')).to_have_value('')
        expect(page.locator('#spoken-question')).to_be_empty()

    start_teacher(listener)
    record(listener,1)
    listener.evaluate('text=>voiceRace.requests[0].answer(text)',marker)
    expect(listener.locator('#spoken-draft')).to_have_value(marker)
    listener.evaluate("voiceRace.mode='deny'")
    listener.click('#mic-start')
    expect(listener.locator('#spoken-status')).to_contain_text('microphone didn’t open')
    old_choice = listener.locator('#spoken-review').is_visible() or listener.input_value('#spoken-draft')!=''
    if not args.measure:
        assert not old_choice, 'A failed retry offered the earlier transcript'
    listener.evaluate("voiceRace.mode='allow'")
    record(listener,2)
    listener.evaluate('text=>voiceRace.requests[1].answer(text)',marker)
    expect(listener.locator('#spoken-draft')).to_have_value(marker)
    record(listener,3)
    listener.evaluate('voiceRace.requests[2].fail(422)')
    expect(listener.locator('#spoken-status')).to_contain_text('couldn’t hear that clearly')
    old_after_silence = listener.locator('#spoken-review').is_visible() or listener.input_value('#spoken-draft')!=''
    if not args.measure:
        assert not old_after_silence, 'A silent retry offered the earlier transcript'
    listener.click('#spoken-cancel')
    listener.evaluate("voiceRace.mode='allow'")

    # Switch the notebook locally while a permission response is still pending.
    listener.click('[data-speak-answer=tutor]')
    listener.evaluate("voiceRace.mode='wait'")
    listener.click('#mic-start')
    listener.wait_for_function('voiceRace.permissions.length===1')
    listener.locator('#learner-notebook').evaluate("(picker,key)=>{picker.value=key;picker.dispatchEvent(new Event('change',{bubbles:true}));}",key)
    no_draft(listener)
    listener.evaluate('voiceRace.permissions[0]()')
    listener.wait_for_function('voiceRace.tracks.at(-1).stopped')
    assert listener.evaluate('voiceRace.requests.length')==3

    # While transcription is outstanding, forget the notebook from another tab.
    start_teacher(listener)
    listener.evaluate("voiceRace.mode='allow'")
    record(listener,4)
    owner.click('#forget-notebook')
    expect(listener.locator('#learner-notebook')).to_have_value('')
    no_draft(listener)
    assert listener.evaluate('voiceRace.requests[3].signal.aborted')
    listener.evaluate('text=>voiceRace.requests[3].answer(text)',marker)
    expect(listener.locator('#welcome-skip')).to_be_visible()
    listener.click('#welcome-skip')
    start_teacher(listener)
    record(listener,5)
    listener.evaluate("voiceRace.requests[4].answer('Fresh learner question')")
    expect(listener.locator('#spoken-draft')).to_have_value('Fresh learner question')
    expect(listener.locator('#tutor-question')).to_have_value('')
    listener.click('#spoken-use')
    expect(listener.locator('#tutor-question')).to_have_value('Fresh learner question')
    listener.click('[data-speak-answer=tutor]')
    listener.evaluate("voiceRace.mode='deny'")
    listener.click('#mic-start')
    expect(listener.locator('#spoken-status')).to_contain_text('microphone didn’t open')
    listener.click('#spoken-cancel')
    expect(listener.locator('#tutor-question')).to_have_value('Fresh learner question')

    # Start a reply with real lesson controls, then discard during read-aloud.
    listener.click('#stage-close')
    expect(listener.locator('#tutor-question')).to_have_value('')
    listener.click('a[href="#school-courses"]:not([data-stage])')
    listener.select_option('#course-path','england')
    listener.select_option('#course-stage',label='Year 4')
    listener.select_option('#course-subject','Science')
    listener.click('#course-discuss')
    expect(listener.locator('#teacher-decisions button').first).to_be_visible()
    listener.click('#hear-tutor')
    listener.wait_for_function('voiceRace.requests.length===6')
    listener.click('#discard-drafts')
    assert listener.evaluate('voiceRace.requests[5].signal.aborted')
    listener.evaluate('voiceRace.requests[5].fail(503)')
    no_draft(listener)
    assert listener.evaluate('voiceRace.spoken.length')==0
    stale_controls = listener.locator('#teacher-decisions button').count()
    stale_read = listener.locator('#hear-tutor').evaluate('button=>!button.hidden')
    if not args.measure:
        assert stale_controls==0 and not stale_read, (stale_controls,stale_read)
    listener.click('#welcome-skip')
    listener.click('a[href="#school-courses"]:not([data-stage])')
    listener.select_option('#course-path','england')
    listener.select_option('#course-stage',label='Year 4')
    listener.select_option('#course-subject','Science')
    listener.click('#course-discuss')
    listener.click('#hear-tutor')
    listener.wait_for_function('voiceRace.requests.length===7')
    listener.evaluate('voiceRace.requests[6].fail(503)')
    listener.wait_for_function('voiceRace.spoken.length===1')
    listener.click('#discard-drafts')
    assert listener.evaluate('voiceRace.cancellations')==1
    listener.evaluate('voiceRace.spoken[0].onend()')
    assert listener.evaluate('voiceRace.spoken.length')==1
    expect(listener.locator('#tutor-speech-status')).to_be_empty()
    no_draft(listener)
    assert listener.evaluate('voiceRace.tracks.every(t=>t.stopped)')
    assert not errors,errors
    assert listener.evaluate('text=>!document.body.textContent.includes(text)',marker)
    print(f'Retry held previous draft after denial: {old_choice}; after silence: {old_after_silence}.')
    print('Pending permission, transcription, read-aloud and device voice cleared during notebook changes.')
    browser.close()
