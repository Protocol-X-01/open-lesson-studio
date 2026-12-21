"""Prepare a temporary loopback recording for Chromium microphone tests."""
from pathlib import Path
import json
import subprocess
import tempfile
import urllib.request


def synthetic(origin, directory, text='I choose the first one.', teacher='Daniel', locale=None):
    body = dict(teacher=teacher, text=text)
    if locale:
        body['locale'] = locale
    request = urllib.request.Request(origin+'/api/speech/speak', json.dumps(body).encode(),
        {'Content-Type':'application/json','Origin':origin})
    destination = Path(tempfile.mkdtemp(dir=directory))/'sample.wav'
    with urllib.request.urlopen(request, timeout=90) as audio:
        subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:0','-af','adelay=600:all=1,apad=pad_dur=4',
                        '-ar','48000','-ac','1',str(destination)],input=audio.read(),check=True)
    return str(destination)
