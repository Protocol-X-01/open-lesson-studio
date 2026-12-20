"""Send synthetic answers through the local classroom voice pack. No captured speech is saved."""
import argparse
import io
import json
from pathlib import Path
import subprocess
import urllib.request
import wave

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
origin = f'http://127.0.0.1:{parser.parse_args().port}'
root = Path(__file__).resolve().parents[1]
teachers = list(json.loads((root/'teacher-introductions.json').read_text()))


def post(path, data, kind='application/json'):
    request = urllib.request.Request(origin+'/api/'+path, data, {'Content-Type':kind,'Origin':origin})
    with urllib.request.urlopen(request, timeout=100) as response:
        return response.read()


def listen(teacher, text):
    audio = post('speech/speak',json.dumps(dict(teacher=teacher,text=text)).encode())
    pcm = subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:0','-ar','16000','-ac','1',
                          '-f','s16le','pipe:1'],input=audio,capture_output=True,check=True).stdout
    buffer = io.BytesIO()
    with wave.open(buffer,'wb') as wav:
        wav.setparams((1,2,16000,0,'NONE','not compressed'))
        wav.writeframes(bytes(8000)+pcm+bytes(16000))
    return json.loads(post('speech/transcribe',buffer.getvalue(),'audio/wav'))['text']

passed = 0
for i, line in enumerate((root/'docs/evaluation/reading-after.jsonl').read_text().splitlines()):
    case = json.loads(line)
    expected = case.pop('answer')
    assert case.pop('source') == 'lesson'
    teacher = teachers[i % len(teachers)]
    text = case['question']
    case.update(teacher=teacher, question=listen(teacher,text))
    reply = json.loads(post('tutor',json.dumps(case).encode()))
    matched = reply == dict(source='lesson', answer=expected)
    print(json.dumps(dict(teacher=teacher,text=text,transcript=case['question'],matched=matched)),flush=True)
    passed += int(matched)
assert passed == 12, f'{passed}/12 transcripts led to the intended reading response'
