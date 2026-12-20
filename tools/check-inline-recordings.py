"""Check the actual offline audio getters against the media index in Chromium."""
import argparse
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=root/'index.html')
args = parser.parse_args()
index = json.loads((root/'docs/evaluation/media-index.json').read_text())
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.wait_for_selector('#welcome-skip')
    result = page.evaluate("""async () => {
        const ctx = new OfflineAudioContext(1, 1, 22050);
        const hash = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
            b => b.toString(16).padStart(2,'0')).join('');
        async function decode(base64) {
            const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
            const digest = await hash(bytes);
            const clip = await ctx.decodeAudioData(bytes.buffer);
            if (!(clip.duration > 0)) throw Error('Empty clip');
            return digest;
        }
        const count = () => document.querySelectorAll('script[id^="recording-"]').length;
        const initial = count();
        const embedded = {}, cards = {};
        for (const [name, url] of Object.entries(studioTeacherVoices)) {
            const [locale, teacher] = name.includes('/') ? name.split('/') : ['', name];
            const filename = teacher.toLowerCase() + (locale ? '-'+locale.toLowerCase() : '');
            embedded['voices/'+filename+'.mp3'] = await decode(url.split(',')[1]);
        }
        for (const [key, group] of Object.entries(studioEarlyLessonAudio)) {
            const [, subject, i, part] = key.split('/');
            const stem = subject.toLowerCase()+'-'+(Number(i)+1)+'-'+(part ? part+'-' : '');
            for (const [name, url] of Object.entries(group)) {
                embedded['early-lesson-voices/'+stem+name.toLowerCase()+'.mp3'] = await decode(url.split(',')[1]);
            }
        }
        for (const [lang, group] of Object.entries(studioFirstCardAudio)) {
            for (const base64 of Object.values(group)) await decode(base64);
            cards[lang] = {words:Object.keys(group).length,
                sha256:await hash(new TextEncoder().encode(JSON.stringify(group)))};
        }
        return {initial, remaining:count(), embedded, cards};
    }""")
    assert not errors, errors
    assert result['initial'] > 0 and result['remaining'] == 0, result['remaining']
    assert result['embedded'] == {path: entry['sha256'] for path, entry in index['embedded'].items()}
    assert result['cards'] == index['flashcards']
    print('Decoded and verified',len(result['embedded']),'teacher clips and',
          sum(group['words'] for group in result['cards'].values()),'card clips offline.')
    browser.close()
