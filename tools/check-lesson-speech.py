#!/usr/bin/env python3
"""Check the local worker using only a synthetic answer, without a microphone or network."""

import base64
import io
import json
from pathlib import Path
import subprocess
import sys
import wave

import numpy as np


def send(child, op, **params):
    child.stdin.write(json.dumps(dict(op=op, id=op, **params)) + "\n")
    child.stdin.flush()
    reply = json.loads(child.stdout.readline())
    if reply.get("id") != op:
        raise RuntimeError("Unexpected response from the local speech worker.")
    return reply


def main():
    command = [sys.executable, "-u", str(Path(__file__).with_name("lesson_speech.py"))]
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding="utf-8") as worker:
        try:
            if not send(worker, "status").get("ready"):
                raise RuntimeError("Complete setup for the two speech models.")
            answer = "The answer is four."
            spoken = send(worker, "speak", teacher="Maya", text=answer)
            if not spoken.get("ok"):
                raise RuntimeError("This computer could not load its teaching voices.")
            with wave.open(io.BytesIO(base64.b64decode(spoken["audio"])), "rb") as recording:
                samples = np.frombuffer(recording.readframes(recording.getnframes()), dtype="<i2")
                rate = recording.getframerate()
            times = np.arange(0, len(samples), rate / 16000)
            microphone = np.interp(times, np.arange(len(samples)), samples).astype("<i2")
            wav = io.BytesIO()
            with wave.open(wav, "wb") as writer:
                writer.setparams((1, 2, 16000, 0, "NONE", "not compressed"))
                writer.writeframes(microphone.tobytes())
            result = send(worker, "transcribe", audio=base64.b64encode(wav.getvalue()).decode())
            transcript = result.get("text", "").casefold()
            if not any(word in transcript for word in ("four", "4")):
                raise RuntimeError("The local reader did not recognise the synthetic test answer.")
            print("Local narration and transcription completed successfully.")
        finally:
            worker.stdin.close()
            worker.wait(timeout=20)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, RuntimeError) as exc:
        raise SystemExit(str(exc)) from None
