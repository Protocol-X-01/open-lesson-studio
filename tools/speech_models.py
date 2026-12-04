"""Model identities and teacher voices shared by recording, setup and playback."""

import os
from pathlib import Path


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

ASR_FILES = {
    "config.json": "14b1b421a90349bc551b881461426b561a874049cb9e4c4864f2ca384f6a7cc5",
    "model.bin": "1a5afae06a4db91c975c9a9d78be5cc110ee4ea022ad57d55492e4550e936b2a",
    "tokenizer.json": "929c5252409436dce1b38a75d1abbcb5e132d170d8e324e4e04ed915fa2d22df",
    "vocabulary.txt": "ff77588746d3a2595d32ab5b69ffd7b95ce2441ac57533cb66fc3eb575a115cf",
}

MODEL_BYTES = {
    "kokoro-v1.0.int8.onnx": 92_361_271,
    "voices-v1.0.bin": 28_214_398,
    "config.json": 2_317,
    "model.bin": 75_537_502,
    "tokenizer.json": 2_128_466,
    "vocabulary.txt": 422_309,
}

KOKORO_RELEASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
WHISPER_REVISION = "0d3d19a32d3338f10357c0889762bd8d64bbdeba"
WHISPER_RELEASE = "https://huggingface.co/Systran/faster-whisper-tiny.en/resolve/" + WHISPER_REVISION + "/"


def use_local_dictionaries():
    """Select this process's bundled pronunciation data after resolving CLI paths."""
    import espeakng_loader

    # eSpeak's native data-path buffer is short. Its relative lookup succeeds even
    # if the classroom is installed deep inside a user's home directory.
    dictionaries = Path(espeakng_loader.get_data_path())
    os.chdir(dictionaries.parent)
    os.environ["ESPEAK_DATA_PATH"] = dictionaries.name
