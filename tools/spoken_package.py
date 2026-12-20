"""Package a ready-built classroom and its local speech setup. Models install separately."""

import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = (
    "LICENSE", "NOTICE", "MEDIA-NOTICES.txt", "serve.mjs", "science.js", "reading-guide.js", "quantity.js", "algebra.js", "lesson-dialogue.js", "speech-worker.mjs", "build.mjs", "library-data.mjs",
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


def recordings():
    return {entry.relative_to(ROOT).as_posix(): entry.read_bytes()
            for entry in sorted((ROOT / "assets/lesson-voices").glob("*.mp3"))}


def runtime_files():
    files = {name: (ROOT / name).read_bytes() for name in RUNTIME}
    for folder in ("courses", "curriculum"):
        for entry in sorted((ROOT / folder).glob("*.json")):
            files[entry.relative_to(ROOT).as_posix()] = entry.read_bytes()
    files["START HERE.txt"] = (ROOT / "docs/spoken-quickstart.txt").read_bytes()
    files["Start classroom.command"] = UNIX.encode()
    files["Start classroom.cmd"] = WINDOWS.replace("\n", "\r\n").encode()
    files.update(recordings())
    return files


def package(output, offline=False, check=False):
    page = (ROOT / "index.html").read_bytes()
    if offline:
        files = {"Open-Lesson-Studio.html": page}
        for name in ("LICENSE", "NOTICE", "MEDIA-NOTICES.txt"):
            files[name] = (ROOT / name).read_bytes()
        files.update(recordings())
    else:
        files = {"index.html": page, **runtime_files()}
    if not check:
        write_archive(output, files)
    verify_archive(output, files)
    print(f"Verified {len(files)} files in {output.name}.")


def verify_archive(output, files):
    with ZipFile(output) as archive:
        names = archive.namelist()
        if len(names) != len(files) or set(names) != set(files):
            raise ValueError(f"Unexpected, duplicate or missing files in {output}")
        for name, data in files.items():
            if archive.read(name) != data:
                raise ValueError(f"Outdated {name} in {output}")
            if name.endswith(".command") and not (archive.getinfo(name).external_attr >> 16 & 0o100):
                raise ValueError(f"Missing launcher execute bit in {output}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Output ZIP path, defaulting to the selected edition in examples/")
    editions = parser.add_mutually_exclusive_group()
    editions.add_argument("--both", action="store_true", help="Also build the standalone offline HTML download")
    editions.add_argument("--offline", action="store_true", help="Build or check only the standalone offline HTML download")
    parser.add_argument("--check", action="store_true", help="Compare existing downloads with the built classroom and runtime files without writing")
    args = parser.parse_args()
    output = args.output or ROOT / "examples" / (
        "Open-Lesson-Studio-offline.zip" if args.offline else "Spoken-Classroom.zip")
    package(output, offline=args.offline, check=args.check)
    if args.both:
        package(output.with_name("Open-Lesson-Studio-offline.zip"), offline=True, check=args.check)


def write_archive(output, files):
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
