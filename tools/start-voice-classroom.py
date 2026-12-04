"""Launch the spoken classroom on this computer. First use offers local speech setup."""

import argparse
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import webbrowser


ROOT = Path(__file__).resolve().parents[1]
SETTINGS = ROOT / ".lesson-speech"
MODELS = ("kokoro-v1.0.int8.onnx", "voices-v1.0.bin", "asr/model.bin",
          "asr/config.json", "asr/tokenizer.json", "asr/vocabulary.txt")


def installed():
    python = SETTINGS / ("venv/Scripts/python.exe" if os.name == "nt" else "venv/bin/python")
    return python.is_file() and all((SETTINGS / "models" / name).is_file() for name in MODELS)


def available_port():
    with socket.socket() as probe:
        if os.name != 'nt':
            probe.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            probe.bind(("127.0.0.1", 4173))
        except OSError:
            return 0  # Ask the OS for a free port; leave the existing service alone.
    return 4173


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-browser", action="store_true", help="Print the local address without opening a browser.")
    args = parser.parse_args()
    node = shutil.which("node")
    if not node:
        sys.exit("Install Node.js 22 or later, then start the classroom again.")
    major = subprocess.check_output([node, "-p", "process.versions.node.split('.')[0]"], text=True).strip()
    if int(major) < 22:
        sys.exit("This edition uses Node.js 22 or later. Update Node.js and start it again.")
    if not installed():
        print("First use installs the English teacher voices and speech recognition on this computer.")
        print("The download includes about 200 MB of models plus the software that runs them.")
        try:
            agreed = input("Download and set up speech now? [y/N] ").strip().casefold()
        except EOFError:
            agreed = ""
        if agreed not in {"y", "yes"}:
            classroom = "index.html" if (ROOT / "index.html").is_file() else "Open-Lesson-Studio.html"
            print(f"Open {classroom} for the classroom and its six recorded early science activities.")
            return
        subprocess.run([sys.executable, str(ROOT / "tools/setup-lesson-speech.py")], cwd=ROOT, check=True)
    server = subprocess.Popen([node, str(ROOT / "serve.mjs")], cwd=ROOT,
                              env={**os.environ, "PORT": str(available_port())},
                              stdout=subprocess.PIPE, text=True, bufsize=1)
    try:
        for line in server.stdout:
            print(line, end="", flush=True)
            address = re.fullmatch(r"Tutor is listening at (http://127\.0\.0\.1:\d+)", line.strip())
            if address:
                url = address.group(1) + "/#meet-teachers"
                print("Open " + url + " to begin. Keep this window open while you learn. Press Ctrl+C to finish.", flush=True)
                if not args.no_browser:
                    webbrowser.open(url)
        if server.wait():
            sys.exit("The local classroom stopped before it was ready. See the message above.")
    except KeyboardInterrupt:
        print("\nClosing the local classroom.")
    finally:
        if server.poll() is None:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()
        server.stdout.close()


if __name__ == "__main__":
    main()
