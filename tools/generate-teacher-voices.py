#!/usr/bin/env python3
"""Record the teachers' authored greetings with local Kokoro model files."""

import argparse
import hashlib
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro


ROOT = Path(__file__).resolve().parents[1]
MODEL_FILES = {
    "kokoro-v1.0.int8.onnx": "6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
VOICES = {
    "Maya": ("af_heart", "en-us", 0.94),
    "Daniel": ("am_michael", "en-us", 0.95),
    "Anika": ("bf_isabella", "en-gb", 0.93),
    "Robin": ("bm_george", "en-gb", 0.94),
    "Samira": ("bf_emma", "en-gb", 0.94),
    "Rafael": ("am_fenrir", "en-us", 0.93),
    "Alex": ("bm_fable", "en-gb", 0.96),
    "Elena": ("af_bella", "en-us", 0.93),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model_directory", type=Path)
    args = parser.parse_args()
    for filename, expected in MODEL_FILES.items():
        with (args.model_directory / filename).open("rb") as source:
            if hashlib.file_digest(source, "sha256").hexdigest() != expected:
                parser.error("Unexpected model file: " + filename)

    introductions = json.loads((ROOT / "teacher-introductions.json").read_text())
    if introductions.keys() != VOICES.keys():
        parser.error("Assign a voice to each teacher in teacher-introductions.json.")

    ort.disable_telemetry_events()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 3
    options.inter_op_num_threads = 1
    model = ort.InferenceSession(str(args.model_directory / "kokoro-v1.0.int8.onnx"),
                                 options, providers=["CPUExecutionProvider"])
    narrator = Kokoro.from_session(model, str(args.model_directory / "voices-v1.0.bin"))
    output = ROOT / "assets" / "voices"
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output) as staging:
        for teacher, (voice, locale, speed) in VOICES.items():
            script = introductions[teacher]["hello"]
            samples, rate = narrator.create(script, voice=voice, speed=speed, lang=locale)
            if not np.isfinite(samples).all() or len(samples) < 2 * rate:
                raise ValueError("Incomplete recording for " + teacher)
            filename = teacher.lower() + ".mp3"
            subprocess.run([
                "ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar",
                str(rate), "-ac", "1", "-i", "pipe:0", "-af",
                "loudnorm=I=-18:TP=-1.5:LRA=7,apad=pad_dur=0.18", "-ar", "24000",
                "-codec:a", "libmp3lame", "-b:a", "64k",
                "-metadata", "title=" + teacher + " says hello",
                "-metadata", "artist=Open Lesson Studio",
                "-metadata", "comment=Kokoro v1.0 synthetic voice " + voice,
                str(Path(staging) / filename),
            ], input=samples.astype("<f4").tobytes(), check=True)
            print(teacher, voice, f"{len(samples) / rate:.1f} seconds", flush=True)
        for recording in Path(staging).glob("*.mp3"):
            recording.replace(output / recording.name)


if __name__ == "__main__":
    main()
