"""Transcribe the recorded scene descriptions locally to flag lines for listening review."""
import numpy as np
import onnxruntime as ort
import json
import re
import subprocess
from faster_whisper import WhisperModel
from speech_models import ROOT, VOICES

def words(text):
    return re.findall(r'[a-z]+',text.lower())

def main():
    ort.disable_telemetry_events()
    model = WhisperModel(str(ROOT/'.lesson-speech/models/asr'),device='cpu',cpu_threads=2,
                         compute_type='int8',local_files_only=True)
    for course in json.loads((ROOT/'courses/early-science.json').read_text()):
        for index,lesson in enumerate(course['lessons'],1):
            for part in ['first','second']:
                script = lesson['picture'][part]
                for teacher in VOICES:
                    name = f"{course['subject'].lower()}-{index}-{part}-{teacher.lower()}.mp3"
                    clip = ROOT/'assets/early-lesson-voices'/name
                    pcm = subprocess.check_output(['ffmpeg','-v','error','-i',str(clip),'-af',
                                    'adelay=600:all=1,apad=pad_dur=1','-ar','16000','-ac','1','-f','f32le','pipe:1'])
                    segments,_ = model.transcribe(np.frombuffer(pcm,dtype="<f4"),language='en',beam_size=3,
                                                  temperature=0,condition_on_previous_text=False)
                    heard = ' '.join(s.text.strip() for s in segments)
                    print(json.dumps(dict(clip=name,script=script,heard=heard,
                                          match=words(heard)==words(script))),flush=True)

if __name__ == '__main__':
    main()
