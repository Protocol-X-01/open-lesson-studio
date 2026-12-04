#!/usr/bin/env python3
"""Prepare local lesson narration and spoken replies. Re-run to repair an installation."""

import argparse
from contextlib import contextmanager
import hashlib
from http.client import HTTPException
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
from urllib.request import Request, urlopen
import venv

from speech_models import ASR_FILES, KOKORO_RELEASE, MODEL_BYTES, MODEL_FILES, ROOT, WHISPER_RELEASE


def ensure_python():
    if sys.version_info[:2] in ((3, 12), (3, 13)):
        return
    candidates = (["py", "-3.13"], ["py", "-3.12"]) if os.name == "nt" else (["python3.13"], ["python3.12"])
    for command in candidates:
        if shutil.which(command[0]):
            probe = subprocess.run([*command, "-c", "import sys; print(sys.version_info[:2])"],
                                   capture_output=True, text=True)
            if probe.stdout.strip() in ("(3, 12)", "(3, 13)"):
                raise SystemExit(subprocess.call([*command, __file__, *sys.argv[1:]]))
    uv = shutil.which("uv")
    if uv:
        for version in ("3.13", "3.12"):
            probe = subprocess.run([uv, "python", "find", "--no-python-downloads", version],
                                   capture_output=True, text=True)
            if probe.returncode == 0 and Path(probe.stdout.strip()).is_file():
                raise SystemExit(subprocess.call([probe.stdout.strip(), __file__, *sys.argv[1:]]))
    raise SystemExit("Install Python 3.12 or 3.13 and run this setup again.")


@contextmanager
def setup_lock(folder):
    with (folder / "setup.lock").open("a+b") as lock:
        try:
            if os.name == "nt":
                import msvcrt
                if lock.tell() == 0:
                    lock.write(b"0")
                    lock.flush()
                lock.seek(0)
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            raise SystemExit("Another voice setup is running in this classroom. Let it finish first.") from None
        yield


def verified(path, checksum):
    if not path.is_file():
        return False
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest() == checksum


def download_model(partial, url, expected_size, checksum):
    for attempt in range(4):
        offset = partial.stat().st_size
        if offset == expected_size:
            if verified(partial, checksum):
                return
            partial.write_bytes(b"")
            offset = 0
        headers = {"User-Agent": "Open-Lesson-Studio-setup", "Accept-Encoding": "identity"}
        if offset:
            headers["Range"] = f"bytes={offset}-"
        try:
            with urlopen(Request(url, headers=headers), timeout=60) as source:
                if source.status == 206:
                    span = re.fullmatch(r"bytes (\d+)-(\d+)/(\d+)", source.headers.get("Content-Range", ""))
                    if not span or int(span[1]) != offset or int(span[3]) != expected_size:
                        raise OSError("Unexpected model download range.")
                elif source.status == 200:
                    offset = 0  # A server may ignore Range and resend the entire file.
                else:
                    raise OSError("Unexpected model download response.")
                with partial.open("r+b") as output:
                    output.seek(offset)
                    output.truncate()
                    while chunk := source.read(min(256 * 1024, expected_size - output.tell() + 1)):
                        if output.tell() + len(chunk) > expected_size:
                            raise OSError("Unexpected model download size.")
                        output.write(chunk)
            if partial.stat().st_size == expected_size:
                if verified(partial, checksum):
                    return
                partial.write_bytes(b"")
        except (OSError, HTTPException):
            if attempt == 3:
                raise
        if attempt < 3:
            print("Retrying this model download.", flush=True)
    raise OSError("Model download is incomplete or has a different checksum.")


def install_model(target, checksum, url, local_file):
    if verified(target, checksum):
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    print("Preparing " + target.name, flush=True)
    if local_file and not verified(local_file, checksum):
        raise SystemExit("This model file is missing or has a different checksum: " + str(local_file))
    with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as staged:
        partial = Path(staged.name)
    try:
        if local_file:
            shutil.copyfile(local_file, partial)
            if not verified(partial, checksum):
                raise OSError("The local copy has a different checksum.")
        else:
            download_model(partial, url, MODEL_BYTES[target.name], checksum)
        partial.replace(target)
    finally:
        partial.unlink(missing_ok=True)


def install_packages(folder):
    interpreter = folder / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    uv = shutil.which("uv")
    if not interpreter.is_file():
        if uv:
            subprocess.run([uv, "venv", "--python", sys.executable, str(folder)], check=True)
        else:
            venv.EnvBuilder(with_pip=True).create(folder)
    if uv:
        install = [uv, "pip", "install", "--python", str(interpreter)]
    else:
        install = [str(interpreter), "-m", "pip", "install"]
    subprocess.run([*install, "-r", str(ROOT / "tools" / "lesson-speech-requirements.txt")], check=True)
    return interpreter


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument("--model-source", type=Path, help="Copy previously downloaded models from this directory.")
    args = arg.parse_args()
    ensure_python()
    folder = ROOT / ".lesson-speech"
    folder.mkdir(exist_ok=True)
    models = Path(os.environ.get("OPEN_LESSON_SPEECH_MODELS", folder / "models")).resolve()
    with setup_lock(folder):
        interpreter = install_packages(folder / "venv")
        for subfolder, manifest, prefix in (("", MODEL_FILES, KOKORO_RELEASE), ("asr", ASR_FILES, WHISPER_RELEASE)):
            for filename, checksum in manifest.items():
                relative = Path(subfolder) / filename
                cached = args.model_source / relative if args.model_source else None
                install_model(models / relative, checksum, prefix + filename, cached)
        print("Checking a short synthetic teacher / learner exchange on this computer.", flush=True)
        subprocess.run([str(interpreter), str(ROOT / "tools" / "check-lesson-speech.py")],
                       env={**os.environ, "OPEN_LESSON_SPEECH_MODELS": str(models)}, check=True)
    print("The teaching voices and microphone reader are ready. Start the classroom with: node serve.mjs")


if __name__ == "__main__":
    try:
        main()
    except (OSError, subprocess.CalledProcessError) as exc:
        raise SystemExit("Voice setup could not finish. Resolve the error and run setup again. " + str(exc)) from None
