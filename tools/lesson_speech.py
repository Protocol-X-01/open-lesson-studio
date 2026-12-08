#!/usr/bin/env python3
"""Private JSON-lines worker used by the local classroom server."""

import base64
import binascii
import io
import json
import logging
import os
from importlib.util import find_spec
from pathlib import Path
import sys
import textwrap
import wave

from speech_models import ASR_FILES, MODEL_FILES, ROOT, VOICES, use_local_dictionaries

MAX_TEXT = 1400
MAX_SECONDS = 45
MIC_RATE = 16000
MAX_WAV_BYTES = MIC_RATE * 2 * MAX_SECONDS + 4096
MAX_LINE = 4 * ((MAX_WAV_BYTES + 2) // 3) + 8192
MODELS = Path(os.environ.get("OPEN_LESSON_SPEECH_MODELS", ROOT / ".lesson-speech" / "models")).resolve()
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["ORT_DISABLE_TELEMETRY"] = "1"
os.environ["TOKENIZERS_PARALLELISM"] = "false"
for variable in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[variable] = "2"
logging.disable(logging.CRITICAL)


class Unavailable(Exception):
    pass


class NoSpeech(Exception):
    pass


def pcm_audio(encoded):
    if not isinstance(encoded, str) or len(encoded) > 4 * ((MAX_WAV_BYTES + 2) // 3):
        raise ValueError()
    raw = base64.b64decode(encoded, validate=True)
    if len(raw) > MAX_WAV_BYTES or len(raw) < 44:
        raise ValueError()
    try:
        with wave.open(io.BytesIO(raw), "rb") as reader:
            frames = reader.getnframes()
            if (reader.getnchannels() != 1 or reader.getsampwidth() != 2
                    or reader.getframerate() != MIC_RATE or reader.getcomptype() != "NONE"
                    or not 0 < frames <= MAX_SECONDS * MIC_RATE):
                raise ValueError()
            data = reader.readframes(frames)
            if len(data) != frames * 2:
                raise ValueError()
            return data
    except (EOFError, wave.Error) as exc:
        raise ValueError() from exc


def available(directory, files, packages):
    return all((directory / name).is_file() for name in files) and all(find_spec(name) for name in packages)


class Speech:
    def __init__(self):
        self.narrator = None
        self.listener = None
        self.refresh()

    def refresh(self):
        self.tts_ready = self.narrator is not None or available(
            MODELS, MODEL_FILES, ("kokoro_onnx", "numpy", "onnxruntime"))
        self.stt_ready = self.listener is not None or available(
            MODELS / "asr", ASR_FILES, ("faster_whisper", "numpy", "onnxruntime"))

    def speak(self, teacher, text):
        if not isinstance(teacher, str) or teacher not in VOICES or not isinstance(text, str):
            raise ValueError()
        if not 0 < len(text) <= MAX_TEXT or not text.strip():
            raise ValueError()
        if not self.tts_ready:
            raise Unavailable()
        if self.narrator is None:
            try:
                import onnxruntime as ort
                from kokoro_onnx import Kokoro

                use_local_dictionaries()
                ort.disable_telemetry_events()
                config = ort.SessionOptions()
                config.intra_op_num_threads = 2
                config.inter_op_num_threads = 1
                model = ort.InferenceSession(str(MODELS / "kokoro-v1.0.int8.onnx"), config,
                                             providers=["CPUExecutionProvider"])
                self.narrator = Kokoro.from_session(model, str(MODELS / "voices-v1.0.bin"))
            except Exception as exc:
                self.tts_ready = False
                raise Unavailable() from exc
        import numpy as np

        voice, locale, speed = VOICES[teacher]
        phonemes = self.narrator.tokenizer.phonemize(text, locale)
        # Kokoro otherwise truncates an individual clause longer than its 510-token window.
        passages = textwrap.wrap(phonemes, width=490, break_on_hyphens=False)
        if not passages:
            raise ValueError()
        output = io.BytesIO()
        with wave.open(output, "wb") as writer:
            for index, passage in enumerate(passages):
                samples, rate = self.narrator.create(passage, voice=voice, lang=locale, speed=speed, is_phonemes=True)
                if not samples.size or not np.isfinite(samples).all():
                    raise RuntimeError()
                if index == 0:
                    writer.setparams((1, 2, int(rate), 0, "NONE", "not compressed"))
                writer.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
        return {"audio": base64.b64encode(output.getvalue()).decode("ascii"), "mime": "audio/wav"}

    def transcribe(self, audio):
        data = pcm_audio(audio)
        if not self.stt_ready:
            raise Unavailable()
        if self.listener is None:
            try:
                import onnxruntime as ort
                from faster_whisper import WhisperModel

                ort.disable_telemetry_events()
                self.listener = WhisperModel(str(MODELS / "asr"), device="cpu", cpu_threads=2,
                                             compute_type="int8", local_files_only=True)
            except Exception as exc:
                self.stt_ready = False
                raise Unavailable() from exc
        import numpy as np

        samples = np.frombuffer(data, dtype="<i2").astype("float32") / 32768
        if not np.any(samples):
            raise NoSpeech()
        segments, _ = self.listener.transcribe(
            samples, language=None, beam_size=3, temperature=0, condition_on_previous_text=False,
            vad_filter=True, vad_parameters={"threshold": 0.35, "min_speech_duration_ms": 100,
                                             "min_silence_duration_ms": 350, "speech_pad_ms": 220},
        )
        text = " ".join(segment.text.strip() for segment in segments).strip()
        if not text:
            raise NoSpeech()
        return {"text": text}

    def handle(self, request):
        if not isinstance(request, dict):
            raise ValueError()
        operation = request.get("op")
        if operation == "status":
            self.refresh()
            return {"tts": self.tts_ready, "stt": self.stt_ready, "ready": self.tts_ready and self.stt_ready}
        if operation == "speak":
            return self.speak(request.get("teacher"), request.get("text"))
        if operation == "transcribe":
            return self.transcribe(request.get("audio"))
        raise ValueError()


def main():
    worker = Speech()
    source = sys.stdin.buffer
    while line := source.readline(MAX_LINE + 1):
        request_id = None
        try:
            if len(line) > MAX_LINE:
                while line and not line.endswith(b"\n"):
                    line = source.readline(MAX_LINE + 1)
                raise ValueError()
            request = json.loads(line)
            if isinstance(request, dict):
                request_id = request.get("id")
                if not isinstance(request_id, (int, str, type(None))) or len(str(request_id)) > 100:
                    request_id = None
                    raise ValueError()
            response = {"ok": True, **worker.handle(request)}
        except Unavailable:
            response = {"ok": False, "error": "unavailable"}
        except NoSpeech:
            response = {"ok": False, "error": "no_speech"}
        except (ValueError, binascii.Error, RecursionError):
            response = {"ok": False, "error": "invalid"}
        except Exception:
            # The worker protocol never echoes learners' words or microphone input in errors.
            response = {"ok": False, "error": "failed"}
        if request_id is not None:
            response["id"] = request_id
        sys.stdout.write(json.dumps(response, separators=(",", ":")) + "\n")
        sys.stdout.flush()
        # Avoid keeping request and response audio in memory while waiting for another turn.
        del response, line
        request = None


if __name__ == "__main__":
    main()
