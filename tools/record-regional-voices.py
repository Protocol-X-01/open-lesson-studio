"""Render regional lesson narration and any comparisons that change accent."""

import argparse
import base64
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path
import subprocess

from lesson_speech import Speech
from speech_models import ROOT, VOICES


def scripts(courses, curriculum):
    for course in courses:
        region = course.get("path")
        if region not in ("england", "us"):
            continue
        locale = "en-GB" if region == "england" else "en-US"
        original_voice = "Anika" if region == "england" else "Maya"
        for step, lesson in enumerate(course["lessons"]):
            key = f"c__{course['id']}__{step}"
            passage = lesson.get("spoken") or ". ".join(
                [lesson["title"], lesson["teach"].rstrip("."), lesson["try"]]
            )
            teacher = course["narrator"]
            if teacher != original_voice:
                yield key, teacher, locale, passage
                for state, line in enumerate(lesson.get("measurementModel", {}).get("observations", [])):
                    yield f"{key}__measure_{state}", teacher, locale, line
            for index, inquiry in enumerate(lesson.get("inquiries", [])):
                for teacher, prompt in inquiry.get("approaches", {}).items():
                    if VOICES[teacher][1] != locale.lower():
                        yield f"{key}__approach_{index}_{teacher.lower()}", teacher, locale, f"{teacher} here. {prompt}"
    for subject, units in curriculum.items():
        for i, unit in enumerate(units):
            passage = " ".join(unit[field] for field in ("title", "question", "teaching", "example"))
            yield f"u__{subject}__{i}__en-gb", "Maya", "en-GB", passage


def early_alternates(courses):
    for course in courses:
        if course["stage"] != "early" or course["subject"] not in ("Physics", "Science"):
            continue
        for number, lesson in enumerate(course["lessons"], 1):
            stem = f"{course['subject'].lower()}-{number}-"
            parts = {"": lesson["spoken"], **{part+"-": lesson["picture"][part]
                     for part in ("ask", "hint", "explain", "first", "second")}}
            for teacher, (_, default, _) in VOICES.items():
                locale = "en-US" if default == "en-gb" else "en-GB"
                for part, text in parts.items():
                    yield stem + part + teacher.lower() + "-" + locale.lower(), teacher, locale, text


def science_approaches():
    approaches = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import science from './science.js'; console.log(JSON.stringify(science.approachRecordings()));",
    ], cwd=ROOT))
    for entry in approaches:
        for locale in ("en-GB", "en-US"):
            yield entry["key"] + "__" + locale.lower(), entry["teacher"], locale, entry["text"]


def stories():
    tracks = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import {readLibrary} from './library-data.mjs'; import {storyTracks} from './tools/media-index.mjs';"
        "console.log(JSON.stringify([...storyTracks(await readLibrary())]));",
    ], cwd=ROOT))
    for entry in tracks:
        yield entry["key"], entry["teacher"], entry["locale"], entry["text"]


def open_voice(output):
    global engine, directory
    engine = Speech(threads=1)
    directory = output


def record(task):
    key, teacher, locale, text = task
    target = directory / (key + ".mp3")
    wav = engine.speak(teacher, text, locale)["audio"]
    bitrate = "16k" if key.startswith("science__") else "24k"
    subprocess.run([
        "ffmpeg", "-v", "error", "-nostdin", "-i", "pipe:0", "-b:a", bitrate,
        "-metadata", "artist=" + teacher, "-metadata", "comment=" + locale,
        str(target),
    ], input=base64.b64decode(wav), check=True)
    duration = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(target),
    ], text=True)
    return key, {"file": target.name, "bytes": target.stat().st_size, "seconds": round(float(duration), 3)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New staging directory for MP3s and the manifest patch")
    parser.add_argument("--workers", type=int, default=3)
    voices = parser.add_mutually_exclusive_group()
    voices.add_argument("--early-alternates", action="store_true",
                        help="Render the alternate accent of each early science and physics recording")
    voices.add_argument("--science-approaches", action="store_true",
                        help="Render the primary science teacher approaches in both accents")
    voices.add_argument("--stories", action="store_true",
                        help="Render all English story editions by section in the eight teachers' two accents")
    args = parser.parse_args()
    if not 1 <= args.workers <= 8:
        parser.error("Use one to eight workers.")
    args.output.mkdir(parents=True)
    if args.science_approaches:
        tasks = list(science_approaches())
    elif args.stories:
        tasks = list(stories())
    else:
        sources = json.loads(subprocess.check_output([
            "node", "--input-type=module", "-e",
            "import {readLibrary} from './library-data.mjs'; import {readCurriculum} from './build.mjs';"
            "console.log(JSON.stringify([(await readLibrary()).courses,await readCurriculum()]));",
        ], cwd=ROOT))
        tasks = list(early_alternates(sources[0]) if args.early_alternates else scripts(*sources))
    entries = {}
    with ProcessPoolExecutor(max_workers=args.workers, initializer=open_voice, initargs=(args.output.resolve(),)) as pool:
        for key, track in pool.map(record, tasks):
            entries[key] = track
            if len(entries) % 30 == 0:
                print(f"Recorded {len(entries)} of {len(tasks)} regional tracks.", flush=True)
    (args.output / "manifest.json").write_text(json.dumps(entries, indent=1) + "\n")
    print(f"Recorded and indexed {len(entries)} regional tracks.", flush=True)


if __name__ == "__main__":
    main()
