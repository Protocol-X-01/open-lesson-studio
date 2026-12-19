"""Exercise the local bike counter speech mode with synthetic recordings only."""
import base64
import json
from pathlib import Path
import subprocess
import tempfile

from lesson_speech import Speech, VOICES, NoSpeech

PHRASES = (
    'The code P is repeated.', 'The time repeats.', 'Both have the same letter.',
    'The code does not repeat.', 'The minute does not repeat.', 'I do not know.',
    'The cold weather is here.', 'The letter Q appears twice.', 'The times match.',
    'The event codes are different.',
)


def normal(text):
    return text.casefold().rstrip('.,!?')


def main():
    worker = Speech()
    counts = dict(trials=0, original=0, offered=0, recovered=0)
    differences = []
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder).resolve() / 'synthetic.wav'
        for phrase in PHRASES:
            for voice in VOICES:
                sample = worker.speak(voice, phrase)
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'pipe:0', '-af',
                                'adelay=600:all=1,apad=pad_dur=1', '-ar', '16000', '-ac', '1', str(path)],
                               input=base64.b64decode(sample['audio']), check=True)
                try:
                    result = worker.handle(dict(op='transcribe', language='en', topic='bike-counter',
                                                audio=base64.b64encode(path.read_bytes()).decode()))
                except NoSpeech:
                    result = {'text': ''}
                counts['trials'] += 1
                matched = normal(result['text']) == normal(phrase)
                counts['original'] += matched
                counts['offered'] += 'alternative' in result
                counts['recovered'] += not matched and normal(result.get('alternative','')) == normal(phrase)
                if not matched or 'alternative' in result:
                    differences.append(dict(voice=voice, phrase=phrase, **result))
    print(json.dumps(dict(counts=counts, voices=list(VOICES), phrases=PHRASES,
                          differences=differences), indent=2))


if __name__ == '__main__':
    main()
