"""Generate the offline pathway narration with the local classroom voice pack."""
import base64
import json
import sys
import subprocess
from pathlib import Path
from lesson_speech import Speech

root = Path(__file__).resolve().parents[1]
directory = root / 'assets/lesson-voices'
manifest = directory / 'manifest.json'
records = {}
options = sys.argv[1:]
measurement_only = '--measurement-only' in options
approaches_only = '--approaches-only' in options
if measurement_only and approaches_only:
    raise SystemExit('Choose one recording mode')
if measurement_only:
    options.remove('--measurement-only')
if approaches_only:
    options.remove('--approaches-only')
source = {
    '--large-numbers':'large-numbers.json',
    '--energy':'energy.json',
    '--upper-physical':'upper-physical.json',
    '--upper-chemistry':'upper-chemistry.json',
    '--upper-computing':'upper-secondary-computing.json',
    '--primary-physical':'primary-physical.json',
    '--primary-ecosystems':'primary-ecosystems.json',
    '--primary-data':'primary-data.json',
    '--primary-foundations':'primary-foundations.json',
    '--regional-probability':'regional-probability.json',
    '--percentage-change':'percentage-change.json',
}.get(options[0] if options else '')
if source:
    options = options[1:]
else:
    source = 'pathways.json'
courses = json.loads((root / 'courses' / source).read_text())
faculty = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {readLibrary} from './library-data.mjs'; console.log(JSON.stringify(Object.fromEntries("
    "(await readLibrary()).courses.filter(course=>course.narrator).map(course=>[course.id,course.narrator]))));",
], cwd=root))
if options:
    courses = [course for course in courses if course['id'] in options]
    if len(courses) != len(set(options)):
        raise SystemExit('Unknown course in '+source)
engine = Speech()


def record(key, voice, passage, locale):
    target = directory / (key + '.mp3')
    audio = engine.speak(voice, passage, locale)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','pipe:0','-b:a','32k',str(target)],
                   input=base64.b64decode(audio['audio']), check=True)
    duration = subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration',
                                        '-of','csv=p=0',str(target)])
    records[key] = dict(file=target.name, bytes=target.stat().st_size, seconds=round(float(duration),3))
    print(key, records[key], flush=True)


for course in courses:
    voice = faculty.get(course['id'],'Maya')
    locale = {'england':'en-GB','us':'en-US'}.get(course.get('path'))
    for step, lesson in enumerate(course['lessons']):
        key = f"c__{course['id']}__{step}"
        if approaches_only:
            for index, inquiry in enumerate(lesson.get('inquiries', [])):
                for teacher, prompt in inquiry.get('approaches', {}).items():
                    record(f'{key}__approach_{index}_{teacher.lower()}', teacher, f'{teacher} here. {prompt}', locale)
            continue
        if not measurement_only:
            passage = lesson.get('spoken') or '. '.join([lesson['title'], lesson['teach'].rstrip('.'), lesson['try']])
            record(key, voice, passage, locale)
        if model := lesson.get('measurementModel'):
            for state, passage in enumerate(model['observations']):
                record(f'{key}__measure_{state}', voice, passage, locale)
if not records:
    raise SystemExit('No recordings matched this selection')
manifest.write_text(json.dumps({**json.loads(manifest.read_text()), **records}, indent=1) + '\n')
