"""Local synthetic practice turns, with no microphone input or saved audio."""
import argparse
import base64
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from lesson_speech import Speech, VOICES, NoSpeech

ROOT = Path(__file__).resolve().parents[1]


def examples():
    for course in json.loads((ROOT/'courses/pathways.json').read_text()):
        for lesson in course['lessons']:
            coach = lesson['coach']
            for kind,step in [('method',coach['method']),('figure',coach.get('figureStep')),
                              ('prediction',coach.get('discussion',{}).get('prediction'))]:
                if step:
                    yield lesson['title'],kind,step['practice']


def samples(requests, reading=False, hunts=False, rotate=False):
    voices = list(VOICES)
    if hunts or rotate:
        courses = json.loads((ROOT/'courses/pathways.json').read_text())
        lessons = [l for c in courses for l in c['lessons'] if l.get('readingPassage')]
        for i,lesson in enumerate(lessons):
            hunt = lesson['coach']['reading']['hunt']
            for j,(kind,turn) in enumerate([('quote',hunt),('why',hunt['why'])]):
                for k,side in enumerate(['answer','alternative']):
                    yield dict(title=lesson['title'],kind=kind,side=side,
                               voice=voices[(4*i+2*j+k+(3 if rotate else 0))%len(voices)],phrase=turn[side])
        return
    if reading:
        cases = json.loads((ROOT/'docs/evaluation/primary-dialogue.json').read_text())
        for i,(title,phrases) in enumerate(cases.items()):
            for j,(kind,phrase) in enumerate(zip(('first','second','mistake','observation'),phrases,strict=True)):
                yield dict(title=title,kind=kind,voice=voices[(i*4+j)%len(voices)],phrase=phrase)
        return
    if requests:
        for phrase in ('Return to my question', 'Revisit the smaller example', 'Give me a clue',
                       'Explain this example', 'Do not revisit the smaller example'):
            for voice in voices:
                yield dict(voice=voice,phrase=phrase)
        return
    for index,(title,kind,step) in enumerate(examples()):
        for offset,side in enumerate(('answer','alternative')):
            voice = voices[(index + 3*offset) % len(voices)]
            yield dict(title=title,kind=kind,side=side,voice=voice,phrase=step[side])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--reading-rotation',action='store_true',help='Repeat reading choices with a different synthetic voice')
    group.add_argument('--reading-hunts',action='store_true',help='Replay both choices in each reading evidence activity')
    group.add_argument('--primary-reading',action='store_true',help='Replay primary reading questions and replies')
    group.add_argument('--requests',action='store_true',help='Replay spoken controls and a negation with all teacher voices')
    args = parser.parse_args()
    worker = Speech()
    with TemporaryDirectory() as folder:
        path = Path(folder)/'synthetic.wav'
        for record in samples(args.requests, args.primary_reading, args.reading_hunts, args.reading_rotation):
            sample = worker.speak(record['voice'],record['phrase'])
            subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-af',
                            'adelay=600:all=1,apad=pad_dur=1','-ar','16000','-ac','1',str(path)],
                           input=base64.b64decode(sample['audio']),check=True)
            try:
                heard = worker.transcribe(base64.b64encode(path.read_bytes()).decode(),'en')['text']
            except NoSpeech:
                heard = ''
            print(json.dumps(dict(**record,heard=heard)),flush=True)


if __name__ == '__main__':
    main()
