"""Compare digit recognition on public FSDD clips. Supply a separate pinned checkout."""
import argparse
import base64
import io
import json
from pathlib import Path
import subprocess
import wave

from lesson_speech import NoSpeech, Speech
import numpy as np

REVISION = '26eb9aaf76e81b692f806f9140c2d2777410d7a1'
DIGITS = 'zero one two three four five six seven eight nine'.split()
SPEAKERS = ('george','jackson','lucas','nicolas','theo','yweweler')


def encode(pcm):
    buffer = io.BytesIO()
    with wave.open(buffer,'wb') as target:
        target.setparams((1,2,16000,0,'NONE',''))
        target.writeframes(bytes(16000) + pcm.astype('<i2').tobytes() + bytes(16000))
    return base64.b64encode(buffer.getvalue()).decode()


def prepare(data):
    with wave.open(io.BytesIO(data),'rb') as source:
        if (source.getframerate(),source.getnchannels(),source.getsampwidth()) != (8000,1,2):
            raise ValueError('Expected mono 8 kHz 16-bit WAV')
        samples = np.frombuffer(source.readframes(source.getnframes()),dtype='<i2')
    return encode(np.interp(np.arange(2*len(samples))/2,np.arange(len(samples)),samples))


def recognise(worker, audio, mode):
    try:
        text = worker.transcribe(audio,'en',digit=mode == 'digit')['text'].lower().strip().rstrip('.,!?')
    except NoSpeech:
        return None
    if text in DIGITS:
        return DIGITS.index(text)
    if len(text) == 1 and text in '0123456789':
        return int(text)
    return None


def report(records):
    def scores(rows):
        results = {}
        for mode in ('ordinary','digit'):
            right = sum(row[mode] == row['target'] for row in rows)
            missing = sum(row[mode] is None for row in rows)
            results[mode] = dict(exact=right,wrong_digit=len(rows)-right-missing,no_digit=missing)
        return results
    return dict(revision=REVISION, clips=len(records), total=scores(records),
                counting_puzzles=scores([r for r in records if r['target'] in (2,3,4,5,6)]),
                by_digit={str(n): scores([r for r in records if r['target']==n]) for n in range(10)},
                by_speaker={speaker:scores([r for r in records if r['speaker']==speaker]) for speaker in SPEAKERS})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dataset',type=Path)
    parser.add_argument('--development',action='store_true')
    args = parser.parse_args()
    base = args.dataset.resolve()
    if subprocess.check_output(['git','rev-parse','HEAD'],cwd=base,text=True).strip() != REVISION:
        parser.error('Expected Free Spoken Digit Dataset at '+REVISION)
    worker = Speech()
    records = []
    for index in ([5] if args.development else range(5)):
        for n in range(10):
            for speaker in SPEAKERS:
                key = f'{n}_{speaker}_{index}'
                data = subprocess.check_output(['git','show',f'HEAD:recordings/{key}.wav'],cwd=base)
                audio = prepare(data)
                row = dict(target=n,speaker=speaker,index=index)
                for mode in ('ordinary','digit'):
                    row[mode] = recognise(worker,audio,mode)
                records.append(row)
    print(json.dumps(report(records),indent=2))


if __name__ == '__main__':
    main()
