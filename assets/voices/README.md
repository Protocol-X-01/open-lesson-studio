# Teacher voices

Each MP3 speaks the teacher’s English greeting from [the introduction scripts](../../teacher-introductions.json). Each teacher has two stock synthetic voices rendered locally with Kokoro v1.0. The classroom can play the resulting files offline.

| Teacher | British English | American English |
| --- | --- | --- |
| Maya | `bf_lily` | `af_heart` |
| Daniel | `bm_daniel` | `am_michael` |
| Anika | `bf_isabella` | `af_nova` |
| Robin | `bm_george` | `am_adam` |
| Samira | `bf_emma` | `af_sarah` |
| Rafael | `bm_lewis` | `am_fenrir` |
| Alex | `bm_fable` | `am_eric` |
| Elena | `bf_alice` | `af_bella` |

Hexgrad distributes the model weights under Apache 2.0. The model card credits the training sources, including the SIWIS and Koniwa datasets. The ONNX runtime wrapper is MIT-licensed. [Kokoro model card and credits](https://huggingface.co/hexgrad/Kokoro-82M) · [Voice catalogue](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) · [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx)

## Record the greetings again

Download `kokoro-v1.0.int8.onnx` and `voices-v1.0.bin` from the [v1.0 model release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) into one directory. The generator checks both files against their SHA-256 digests. Using Python 3.13 with `kokoro-onnx==0.5.0` and FFmpeg available, run this from the repository root.

```sh
python tools/generate-teacher-voices.py /path/to/model-directory
```

The generator records mono MP3s at 24 kHz with a common dialogue loudness target. Run the same command with `--regional-greetings` to record the alternate accent for each teacher.

Use the same command with `--early-lessons` to record the six child-facing early science and physics scripts in each teacher’s voice. The 48 MP3s are stored in `assets/early-lesson-voices/`. [Spoken lesson setup](../../docs/spoken-lessons.md)

Use `--pictures` to generate the additional 144 question, hint and explanation clips for Point and play. The two scenes in each lesson share the same three lines per teacher. Use `--describe first` and `--describe second` to record the two starting scenes separately (96 clips in all). Check the recordings before refreshing the media inventory.
