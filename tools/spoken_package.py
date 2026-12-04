"""Package a ready-built classroom and its local speech setup. Models install separately."""

import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = (
    "serve.mjs", "speech-worker.mjs", "build.mjs", "library-data.mjs",
    "books.json", "teacher-introductions.json", "tools/start-voice-classroom.py",
    "tools/setup-lesson-speech.py", "tools/lesson_speech.py", "tools/speech_models.py",
    "tools/check-lesson-speech.py", "tools/lesson-speech-requirements.txt",
)
UNIX = '''#!/bin/sh
cd "$(dirname "$0")" || exit 1
exec python3 tools/start-voice-classroom.py "$@"
'''
WINDOWS = r"""@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (python tools\start-voice-classroom.py) else (py -3 tools\start-voice-classroom.py)
if errorlevel 1 pause
"""


def runtime_files():
    files = {name: (ROOT / name).read_bytes() for name in RUNTIME}
    for folder in ("courses", "curriculum"):
        for entry in sorted((ROOT / folder).glob("*.json")):
            files[entry.relative_to(ROOT).as_posix()] = entry.read_bytes()
    files["START HERE.txt"] = (ROOT / "docs/spoken-quickstart.txt").read_bytes()
    files["Start classroom.command"] = UNIX.encode()
    files["Start classroom.cmd"] = WINDOWS.replace("\n", "\r\n").encode()
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "examples/Spoken-Classroom.zip")
    output = parser.parse_args().output
    files = {"index.html": (ROOT / "index.html").read_bytes(), **runtime_files()}
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_suffix(".part")
    with ZipFile(temporary, "w") as archive:
        for name, data in files.items():
            info = ZipInfo(name, (2026, 12, 4, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (0o100755 if name.endswith(".command") else 0o100644) << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    temporary.replace(output)
    print(f"Packaged {len(files)} files into {output.name}.")


if __name__ == "__main__":
    main()
