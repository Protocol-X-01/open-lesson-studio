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
courses = json.loads((root/'courses/pathways.json').read_text())
samples = {
    'Change from a pound':'Thirty-three pence',
    'Can we afford it?':'Five pence left',
    'Same path, different numbers':'Twenty-four inches',
    'Compare two shoots':'Eight inches',
    'Read the board':'Nineteen forty',
    'Cross the hour':'Forty-nine minutes',
    'Make a connection':'Nine twelve',
    'Count one layer':'Twenty-four cubes',
    'Stack the layers':'Six inches',
    'Join two cartons':'Twenty-two cubic feet',
    'Choose a scale':'Twenty-four metres',
    'Work backwards':'Six centimetres',
    'Compare areas':'Sixty square metres',
    'Find a unit rate':'Sixty gallons per hour',
    'Estimate a tip':'Fifty-one dollars',
}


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


count = 0
for course in courses:
    for i, lesson in enumerate(course['lessons']):
        coach = lesson['coach']
        if not coach.get('transferAnswers'):
            continue
        teacher = teachers[count % len(teachers)]
        title = lesson['title']
        text = 'I got '+samples[title].lower()+'.'
        transcript = listen(teacher,text)
        question = dict(question=transcript, subject=f"course/{course['id']}/{i}", mode='check',
                        teacher=teacher,level='Primary',previous=dict(question='New problem',answer=coach['transfer']))
        reply = json.loads(post('tutor',json.dumps(question).encode()))
        matched = reply == dict(source='lesson',answer='That result matches. '+coach['transferMethod']['prompt'])
        print(json.dumps(dict(title=title,teacher=teacher,text=text,transcript=transcript,matched=matched)),flush=True)
        count += 1
assert count == len(samples)
