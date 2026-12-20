"""Replay synthetic challenges against a running local classroom. Write JSON lines to stdout."""
import argparse
import json
from pathlib import Path
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port', type=int, required=True)
origin = f'http://127.0.0.1:{parser.parse_args().port}'
teachers = list(json.loads((root/'teacher-introductions.json').read_text()))
courses = json.loads((root/'courses/pathways.json').read_text())


def ask(data, question):
    request = Request(origin+'/api/tutor', json.dumps(dict(data,question=question)).encode(),
                      {'Content-Type':'application/json','Origin':origin})
    with urlopen(request,timeout=110) as response:
        return json.load(response)


for index, course in enumerate(courses):
    for step, lesson in enumerate(course['lessons']):
        coach = lesson['coach']
        for wrong, hint in coach['retry'].items():
            data = dict(subject=f"course/{course['id']}/{step}", level='Primary',
                        teacher=teachers[(index//2) % len(teachers)], mode='auto')
            first = ask(data, wrong)
            assert first == {'source':'lesson','answer':'Try again. '+hint}, first
            data['previous'] = dict(question=wrong,answer=first['answer'])
            question = "Why doesn't that work?"
            reply = ask(data,question)
            assert reply == {'source':'lesson','answer':coach['rethink'][wrong]}, reply
            print(json.dumps(dict(data,question=question,reply=reply),ensure_ascii=False))
