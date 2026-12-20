"""Negative controls for local digit decoding. Use the installed speech-pack environment."""
import base64
import io
import wave
from importlib import import_module

from lesson_speech import NoSpeech, Speech
import numpy as np

encode = import_module('check-human-counts').encode
worker = Speech()


def check(label, samples):
    try:
        result = worker.transcribe(encode(samples), digit=True)
    except NoSpeech:
        print('No digit returned for', label, flush=True)
        return
    raise AssertionError((label, result))


check('silence', np.zeros(16000))
for frequency in (220, 440, 880):
    check(f'{frequency} Hz', 6000 * np.sin(2*np.pi*frequency*np.arange(16000)/16000))
for seed in range(4):
    check(f'noise {seed}', np.random.default_rng(seed).normal(0,2000,16000))
for phrase in ['Could you repeat the question?', 'I need help.', 'Please stop.', 'I am not sure.',
               'Why?', 'No.', 'Yes.', 'The answer is four plus two.']:
    data = base64.b64decode(worker.speak('Daniel', phrase)['audio'])
    with wave.open(io.BytesIO(data),'rb') as reader:
        pcm = np.frombuffer(reader.readframes(reader.getnframes()), dtype='<i2')
        check(phrase, np.interp(np.arange(0,len(pcm),reader.getframerate()/16000), np.arange(len(pcm)), pcm))
