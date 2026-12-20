"""Model identities and teacher voices shared by recording, setup and playback."""

import json
import os
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
MODEL_FILES = {
    "kokoro-v1.0.int8.onnx": "6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
SPEECH_PROFILES = {
    name: teacher["speech"]
    for name, teacher in json.loads((ROOT / "teacher-introductions.json").read_text(encoding="utf-8")).items()
}


def teacher_voice(teacher, region=None):
    profile = SPEECH_PROFILES[teacher]
    locale = region if region is not None else profile["default"]
    return profile[locale], locale.lower(), profile["speed"]


VOICES = {teacher: teacher_voice(teacher) for teacher in SPEECH_PROFILES}

ASR_FILES = {
    "config.json": "a73a28cdfe1c43ccc7202fa333d1f89c202477271407ae9a7f19afa52039cac8",
    "model.bin": "dcb76c6586fc06cbdac6dd21f14cfd129cc4cdd9dce19bf4ffa62e59cbe6e6d1",
    "tokenizer.json": "fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab",
    "vocabulary.txt": "34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913",
}

MODEL_BYTES = {
    "kokoro-v1.0.int8.onnx": 92_361_271,
    "voices-v1.0.bin": 28_214_398,
    "config.json": 2_249,
    "model.bin": 75_538_270,
    "tokenizer.json": 2_203_239,
    "vocabulary.txt": 459_861,
}

KOKORO_RELEASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
WHISPER_REVISION = "d90ca5fe260221311c53c58e660288d3deb8d356"
WHISPER_RELEASE = "https://huggingface.co/Systran/faster-whisper-tiny/resolve/" + WHISPER_REVISION + "/"


def use_local_dictionaries():
    """Select this process's bundled pronunciation data after resolving CLI paths."""
    import espeakng_loader

    # eSpeak's native data-path buffer is short. Its relative lookup succeeds even
    # if the classroom is installed deep inside a user's home directory.
    dictionaries = Path(espeakng_loader.get_data_path())
    os.chdir(dictionaries.parent)
    os.environ["ESPEAK_DATA_PATH"] = dictionaries.name
