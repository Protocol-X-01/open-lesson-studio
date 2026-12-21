#!/usr/bin/env bash
set -euo pipefail
site=${1:?Supply a new directory for the Pages site}
site=$(realpath -m -- "$site")
cd "$(dirname "$0")/.."
node --input-type=module -e '
  import {readFile} from "node:fs/promises";
  import {buildPage} from "./build.mjs";
  if (await readFile("index.html", "utf8") !== await buildPage()) throw Error("Rebuild index.html");
'
mkdir -- "$site"
mkdir "$site/assets" "$site/downloads"
cp index.html privacy.html "$site/"
cp -r assets/lesson-voices "$site/assets/"
node tools/stage-web-classroom.mjs "$site"
python3 tools/spoken_package.py --both --output "$site/downloads/Spoken-Classroom.zip"
(
    cd "$site/downloads"
    sha256sum Open-Lesson-Studio-offline.zip Spoken-Classroom.zip > SHA256SUMS
)
