#!/usr/bin/env python3
"""Record the teachers' authored greetings or early lessons with local Kokoro models."""

import argparse
import hashlib
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

from speech_models import MODEL_FILES, ROOT, VOICES, teacher_voice, use_local_dictionaries


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model_directory", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--pictures", action="store_true", help="Render picture questions, hints and explanations.")
    mode.add_argument("--early-lessons", action="store_true", help="Render the six child-facing science activities.")
    mode.add_argument("--describe", choices=["first","second"], help="Record one scene per activity for all teachers.")
    mode.add_argument("--regional-greetings", action="store_true", help="Record each teacher in their alternate English accent.")
    args = parser.parse_args()
    model_directory = args.model_directory.resolve()
    use_local_dictionaries()
    for filename, expected in MODEL_FILES.items():
        with (model_directory / filename).open("rb") as source:
            if hashlib.file_digest(source, "sha256").hexdigest() != expected:
                parser.error("Unexpected model file: " + filename)

    introductions = json.loads((ROOT / "teacher-introductions.json").read_text())
    if introductions.keys() != VOICES.keys():
        parser.error("Assign a voice to each teacher in teacher-introductions.json.")

    ort.disable_telemetry_events()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 3
    options.inter_op_num_threads = 1
    model = ort.InferenceSession(str(model_directory / "kokoro-v1.0.int8.onnx"),
                                 options, providers=["CPUExecutionProvider"])
    narrator = Kokoro.from_session(model, str(model_directory / "voices-v1.0.bin"))
    early = args.early_lessons or args.pictures or args.describe
    if early:
        courses = json.loads((ROOT / "courses/early-science.json").read_text())
        scripts = [(teacher, f"{course['subject'].lower()}-{number}-{teacher.lower()}", lesson["title"], lesson["spoken"])
                   for course in courses for number, lesson in enumerate(course["lessons"], 1) for teacher in VOICES]
        if args.pictures or args.describe:
            parts = [args.describe] if args.describe else ["ask", "hint", "explain"]
            scripts = [(teacher, f"{course['subject'].lower()}-{number}-{part}-{teacher.lower()}",
                        lesson["title"] + " / " + part, lesson["picture"][part])
                       for course in courses for number, lesson in enumerate(course["lessons"], 1)
                       for part in parts for teacher in VOICES]
        output = ROOT / "assets/early-lesson-voices"
    elif args.regional_greetings:
        scripts = []
        for teacher, data in introductions.items():
            region = "en-US" if VOICES[teacher][1] == "en-gb" else "en-GB"
            scripts.append((teacher, teacher.lower() + "-" + region.lower(), teacher + " says hello", data["hello"]))
        output = ROOT / "assets/voices"
    else:
        scripts = [(teacher, teacher.lower(), teacher + " says hello", data["hello"]) for teacher, data in introductions.items()]
        output = ROOT / "assets/voices"
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output) as staging:
        for teacher, stem, title, script in scripts:
            region = stem[-5:].upper().replace("EN-", "en-") if args.regional_greetings else None
            voice, locale, speed = teacher_voice(teacher, region)
            samples, rate = narrator.create(script, voice=voice, speed=speed, lang=locale)
            if not np.isfinite(samples).all() or len(samples) < 2 * rate:
                raise ValueError("Incomplete recording for " + teacher)
            filename = stem + ".mp3"
            subprocess.run([
                "ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar",
                str(rate), "-ac", "1", "-i", "pipe:0", "-af",
                "loudnorm=I=-18:TP=-1.5:LRA=7,apad=pad_dur=0.18", "-ar", "24000",
                "-codec:a", "libmp3lame", "-b:a", "48k" if early else "64k",
                "-metadata", "title=" + title,
                "-metadata", "artist=Open Lesson Studio",
                "-metadata", "comment=Kokoro v1.0 synthetic voice " + voice,
                str(Path(staging) / filename),
            ], input=samples.astype("<f4").tobytes(), check=True)
            print(stem, voice, f"{len(samples) / rate:.1f} seconds", flush=True)
        for recording in Path(staging).glob("*.mp3"):
            recording.replace(output / recording.name)


if __name__ == "__main__":
    main()
