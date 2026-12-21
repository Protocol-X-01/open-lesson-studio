"""Exercise saving and reopening a staged classroom at a project-site path."""

import argparse
from base64 import b64encode
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
import socket
from threading import Event, Thread

from playwright.sync_api import expect, sync_playwright


class ClassroomHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.server.offline:
            self.connection.shutdown(socket.SHUT_RDWR)
            self.close_connection = True
            return
        if not self.path.startswith('/classroom/'):
            self.send_error(404)
            return
        self.path = self.path.removeprefix('/classroom')
        if (requests := self.server.requests) is not None:
            requests.append(self.path)
        if self.path == self.server.held_path:
            self.server.request_held.set()
            if not self.server.resume_request.wait(15):
                self.send_error(504)
                return
        if self.server.blocked == self.path:
            self.send_error(503)
        elif self.server.update and self.path in self.server.update:
            body, mime = self.server.update[self.path]
            self.send_response(200)
            self.send_header('Content-Type',mime)
            self.send_header('Content-Length',str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()

    def log_message(self,*args):
        pass


def expect_saved(page):
    expect(page.locator('#offline-status')).to_have_text(
        'The classroom and recordings are saved on this device.',timeout=90000)


def check_recording_range(page, folder, recording):
    response = page.evaluate('''async recording => {
        const response = await fetch(recording,{headers:{Range:'bytes=0-15'}});
        return [response.status,response.headers.get('Content-Range'),
          Array.from(new Uint8Array(await response.arrayBuffer()))];
    }''',recording)
    contents = (folder/recording).read_bytes()
    assert response == [206,f'bytes 0-15/{len(contents)}',list(contents[:16])], response


def check_chemistry_recordings(page, folder, repaired_recording):
    page.locator('#choose-teacher').tap()
    page.locator('#teachers [data-teacher=Maya]').tap()
    if page.locator('#school-courses').get_attribute('open') is None:
        page.locator('#school-courses > summary').tap()
    page.locator('#course-path').select_option('england')
    page.locator('#course-stage').select_option(label='Key Stage 4')
    page.locator('#course-subject').select_option('Science')
    page.locator('#course-picker').select_option('england-ks4-reaction-mass')
    page.locator('#course-steps button').nth(1).tap()
    page.locator('#course-discuss').tap()
    decisions = page.locator('#teacher-decisions')
    decisions.get_by_role('button',name='Can escaped gas still have mass?',exact=True).tap()
    decisions.get_by_role('button',name='Compare with Daniel',exact=True).tap()
    passages = page.locator('#tutor-answer [data-approach-speaker]')
    assert passages.evaluate_all('lines => lines.map(line => line.dataset.approachSpeaker)') == ['Maya','Daniel']
    page.locator('#hear-tutor').tap()
    speaking = page.locator('#tutor-answer [data-speaking]')
    for teacher in ('Maya','Daniel'):
        expect(speaking).to_have_attribute('data-approach-speaker',teacher,timeout=20000)
    expect(page.locator('#tutor-speech-status')).to_have_text('Finished reading.',timeout=20000)
    expect(page.locator('#hear-tutor')).to_have_attribute('aria-pressed','false')
    for recording in (repaired_recording.replace('_daniel.mp3','_maya.mp3'),repaired_recording):
        check_recording_range(page,folder,recording)
    page.locator('#stage-close').tap()


def check(browser, device, server, folder):
    location = f'http://localhost:{server.server_port}/classroom/'
    context = browser.new_context(**device)
    context.add_init_script('''
      window.playedAudio = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        return play.call(this).then(()=>playedAudio.push(this.currentSrc || this.src));
      };
    ''')
    page = context.new_page()
    page.goto(location)
    page.locator('#welcome-skip').tap()
    panel = page.locator('details.notebook')
    if panel.get_attribute('open') is None:
        panel.locator('summary').tap()
    page.locator('#new-notebook').tap()
    page.locator('#notebook-nickname').fill('Offline rehearsal')
    page.locator('#new-notebook-form button').tap()
    notebook = page.locator('#learner-notebook').input_value()
    page.locator('#welcome-skip').tap()
    if page.locator('#school-courses').get_attribute('open') is None:
        page.locator('#school-courses > summary').tap()
    page.locator('#course-path').select_option('england')
    page.locator('#course-response').fill('Keep this saved classroom answer.')
    page.locator('#save-progress').tap()
    saved_notebook = page.evaluate('key=>localStorage.getItem(key)',notebook)
    assert 'Keep this saved classroom answer.' in saved_notebook
    draft = 'Keep this unfinished answer too.'
    page.locator('#course-response').fill(draft)

    peer = context.new_page()
    peer.goto(location)
    peer.locator('#welcome-skip').tap()
    peer.locator('#offline-classroom > summary').tap()
    expect(peer.locator('#save-offline')).to_have_text('Save offline classroom')
    page.locator('#offline-classroom > summary').tap()
    save = page.locator('#save-offline')
    expect(save).to_be_visible()
    assert page.evaluate('(async () => (await caches.keys()).length)()') == 0

    server.blocked = '/index.html'
    save.tap()
    expect(page.locator('#offline-status')).to_contain_text('could not be changed',timeout=90000)
    assert page.evaluate('(async () => (await caches.keys()).length)()') == 0
    server.blocked = None
    server.held_path = '/offline-files.json'
    server.request_held.clear()
    server.resume_request.clear()
    try:
        save.tap()
        assert server.request_held.wait(10), 'The initial save did not request the file list.'
        peer.locator('#save-offline').tap()
        expect(peer.locator('#offline-status')).to_contain_text('being changed in another tab')
    finally:
        server.held_path = None
        server.resume_request.set()
    expect_saved(page)
    expect_saved(peer)

    pack = json.loads((folder/'offline-files.json').read_text())
    counts = page.evaluate('''async () => {
      const keys = await caches.keys();
      const pack = keys.find(key=>key.includes(':pack-'));
      return [(await (await caches.open(pack)).keys()).length, keys.length];
    }''')
    assert counts == [len(pack['entries']),2], counts

    # An incomplete cache is still removable and can be repaired in place.
    repaired_recording = 'assets/lesson-voices/c__england-ks4-reaction-mass__1__approach_0_daniel.mp3'
    original_cache = page.evaluate('''async recording => {
      const name = (await caches.keys()).find(key=>key.includes(':pack-'));
      return await (await caches.open(name)).delete(recording) ? name : null;
    }''',repaired_recording)
    assert original_cache
    repair = context.new_page()
    repair.goto(location)
    if repair.locator('#welcome-skip').is_visible():
        repair.locator('#welcome-skip').tap()
    repair.locator('#offline-classroom > summary').tap()
    expect(repair.locator('#offline-status')).to_contain_text('The offline copy is incomplete')
    expect(repair.locator('#remove-offline')).to_be_visible()
    expect(repair.locator('#save-offline')).to_have_text('Repair offline copy')
    server.blocked = '/'+repaired_recording
    repair.locator('#save-offline').tap()
    expect(repair.locator('#offline-status')).to_contain_text('could not be changed',timeout=90000)
    expect(repair.locator('#save-offline')).to_have_text('Repair offline copy')
    server.blocked = None
    repaired_requests = []
    server.requests = repaired_requests
    try:
        repair.locator('#save-offline').tap()
        expect_saved(repair)
    finally:
        server.requests = None
    # Registration may independently check for a worker update on navigation.
    assert [path for path in repaired_requests if path != '/classroom-worker.js'] == [
        '/offline-files.json','/'+repaired_recording], repaired_requests
    expect_saved(page)
    expect_saved(peer)
    assert repair.evaluate('''async ([recording,name]) => {
      return (await caches.keys()).filter(key=>key.includes(':pack-')).length === 1 &&
        Boolean(await caches.match(recording,{cacheName:name}));
    }''',[repaired_recording,original_cache])
    repair.close()

    # A mismatched update must preserve the already complete pack.
    html = (folder/'index.html').read_bytes()
    updated = html.replace(b'<title>',b'<title>Updated ')
    pack['version'] = '2'*64
    integrity = 'sha256-'+b64encode(sha256(updated).digest()).decode()
    pack['entries'][0][1] = integrity
    server.update = {'/offline-files.json':(json.dumps(pack).encode(),'application/json')}
    save.tap()
    expect(page.locator('#offline-status')).to_contain_text('could not be changed',timeout=90000)

    server.offline = True
    fresh = context.new_page()
    fresh.goto(location)
    assert fresh.title() == 'Open Lesson Studio · Classroom'
    if fresh.locator('#welcome-skip').is_visible():
        fresh.locator('#welcome-skip').tap()
    fresh.locator('#offline-classroom > summary').tap()
    expect_saved(fresh)
    assert fresh.evaluate('document.documentElement.scrollWidth') <= device['viewport']['width']
    check_chemistry_recordings(fresh,folder,repaired_recording)
    fresh.locator('#choose-teacher').tap()
    fresh.locator('#teachers [data-teacher=Robin]').tap()
    for region,locale in [('england','en-gb'),('us','en-us')]:
        if fresh.locator('#school-courses').get_attribute('open') is None:
            fresh.locator('#school-courses > summary').tap()
        fresh.locator('#course-path').select_option(region)
        if fresh.locator('#first-cards').get_attribute('open') is None:
            fresh.locator('#first-cards > summary').tap()
        fresh.locator('#first-card-stage').select_option('baby')
        fresh.locator('#first-card-speak').tap()
        fresh.wait_for_function('''locale=>playedAudio.includes(
          'data:audio/mpeg;base64,'+studioFirstCardAudio[locale].bell)''',
          arg='en' if region == 'england' else 'en-US')
        if fresh.locator('#reading-shelf').get_attribute('open') is None:
            fresh.locator('#reading-shelf > summary').tap()
        fresh.locator('#family-mode').uncheck()
        fresh.locator('#story-select').select_option('pocket-for-a-pea')
        fresh.locator('#story-language').select_option('en')
        fresh.locator('#story-start').select_option('0')
        fresh.locator('[data-read-lesson=story]').tap()
        recording = f'assets/lesson-voices/story__pocket-for-a-pea__part-0__robin__{locale}.mp3'
        fresh.wait_for_function('track=>playedAudio.some(src=>src.endsWith(track))',arg=recording)
        expect(fresh.locator('#story-body p').first).to_have_attribute('data-speaking','')
        expect(fresh.locator('#story-speech-status')).to_have_text('Robin is reading aloud.')
        fresh.locator('#story-pause').tap()
        expect(fresh.locator('#story-speech-status')).to_have_text('Reading paused.')
        fresh.locator('#story-pause').tap()
        expect(fresh.locator('#story-speech-status')).to_have_text('Robin is reading aloud.')
        fresh.locator('[data-read-lesson=story]').tap()
        check_recording_range(fresh,folder,recording)

    server.offline = False
    server.update['/index.html'] = (updated,'text/html; charset=utf-8')
    fresh.locator('#save-offline').tap()
    expect_saved(fresh)
    server.offline = True
    fresh.reload()
    assert fresh.title() == 'Updated Open Lesson Studio · Classroom'
    assert fresh.evaluate('(async () => (await caches.keys()).length)()') == 2
    fresh.evaluate("async () => { await caches.open('another-site-feature') }")
    if fresh.locator('#welcome-skip').is_visible():
        fresh.locator('#welcome-skip').tap()
    fresh.locator('#offline-classroom > summary').tap()
    fresh.locator('#remove-offline').tap()
    expect(fresh.locator('#offline-status')).to_contain_text('Save the classroom')
    assert fresh.evaluate('caches.keys()') == ['another-site-feature']
    expect(page.locator('#remove-offline')).to_be_hidden()
    expect(peer.locator('#save-offline')).to_have_text('Save offline classroom')
    expect(page.locator('#course-response')).to_have_value(draft)
    assert fresh.evaluate('key=>localStorage.getItem(key)',notebook) == saved_notebook
    context.close()
    server.update = None
    server.offline = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('staged_site',type=Path)
    parser.add_argument('--chromium-only',action='store_true')
    args = parser.parse_args()
    with ThreadingHTTPServer(('localhost',0),partial(ClassroomHandler,directory=args.staged_site)) as server:
        server.blocked = None
        server.update = None
        server.offline = False
        server.requests = None
        server.held_path = None
        server.request_held = Event()
        server.resume_request = Event()
        thread = Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:
            with sync_playwright() as pw:
                chromium = pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--mute-audio'])
                check(chromium,dict(viewport={'width':800,'height':1280},has_touch=True,is_mobile=True),
                      server,args.staged_site)
                print('Chromium Android tablet profile passed',flush=True)
                if not args.chromium_only:
                    webkit = pw.webkit.launch()
                    for name in ('iPhone 15','iPad Mini'):
                        check(webkit,pw.devices[name],server,args.staged_site)
                        print(f'WebKit {name} profile passed',flush=True)
        finally:
            server.shutdown()
            thread.join()


if __name__ == '__main__':
    main()
