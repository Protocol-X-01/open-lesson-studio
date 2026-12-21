#!/usr/bin/env bash
# Test only. Never install alongside a learner's data.
set -euo pipefail
cd "$(dirname "$0")"
serial=${1:?Pass a fresh emulator reserved for the TalkBack test}
[[ $serial =~ ^emulator-[0-9]+$ ]]
device() { adb -s "$serial" "$@"; }
[[ $(device emu avd name | head -1 | tr -d '\r') =~ ^(OLSPictures|OLSHelp|OLSExplain6|OLSPanels80|OLSDiscard5|OLSHunt|OLSPrimaryA11y|OLSMeasure1FBF|OLSTeacherVoices|OLSPrimary018|OLSMatter3febbcf|OLSAlgebra0bb44a5|OLSMathsNative|OLSUpperMaths|OLSCurrentEngland|OLSPhysicsEngland|OLSChemistryReader)$ ]]
[[ $(device shell getprop ro.kernel.qemu) == 1 ]]
[[ $(device shell cmd connectivity airplane-mode) == enabled ]]
[[ $(device shell settings get global wifi_on) == 0 ]]
[[ $(device shell settings get secure enabled_accessibility_services) == null ]]
[[ $(device shell settings get secure tts_default_synth) == null ]]
export PATH="$ANDROID_HOME/build-tools/${BUILD_TOOLS_VERSION:-37.0.0}:$PATH"
sdk="$ANDROID_HOME/platforms/android-36/android.jar"
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/classes"
python3 - > "$work/Classroom.java" <<'PY'
import json,re
from pathlib import Path
print("package org.openlessonstudio.speechtest; final class Classroom { static final String[][] lines = {")
for course in json.loads(Path("../../courses/early-science.json").read_text()):
    for lesson in course["lessons"]:
        item = lesson["picture"]
        for part in ["ask","first","second","hint","explain"]:
            for i,line in enumerate(re.split(r"(?<=[.!?]) +",item[part])):
                text = re.sub("[^a-z]+"," ",line.lower()).strip()
                print('{"%s-%s-%d","%s"},' % (item["scene"],part,i+1,text))
for course in json.loads(Path("../../courses/pathways.json").read_text()):
    for step,lesson in enumerate(course["lessons"]):
        if not lesson.get("readingPassage"):
            continue
        hunt = lesson["coach"]["reading"]["hunt"]
        prefix = f'{course["path"]}-{step}'
        def emit(key, line):
            text = re.sub("[^a-z]+"," ",line.lower()).strip()
            assert text
            print('{"%s-%s","%s"},' % (prefix,key,text))
        for key, passage in [("passage",lesson["teach"]),("explain",hunt["explain"])]:
            sentences = re.split(r"(?<=[.!?]) +",passage)
            # Identical lines are ambiguous in isolation. Require the complete sequence.
            if len(set(sentences)) < len(sentences):
                emit(key+"-all",passage)
            else:
                for i,line in enumerate(sentences):
                    emit(f"{key}-{i+1}",line)
        for kind,turn in [("quote",hunt),("why",hunt["why"])]:
            emit(kind+"-prompt",turn["prompt"])
            for part in ["clue","rethink"]:
                for i,line in enumerate(re.split(r"(?<=[.!?]) +",turn[part])):
                    emit(f"{kind}-{part}-{i+1}",line)
            for side in ["answer","alternative"]:
                emit(kind+"-"+side,turn[side])
for course in json.loads(Path("../../courses/primary-foundations.json").read_text()):
    for lesson in course["lessons"]:
        model = lesson.get("measurementModel")
        if not model:
            continue
        prefix = "measure-"+course["path"]
        for i, line in enumerate(model["actions"]):
            text = re.sub("[^a-z]+"," ",line.lower()).strip()
            print('{"%s-action-%s","%s"},' % (prefix,i,text))
        for state, passage in enumerate(model["observations"]):
            for i, line in enumerate(re.split(r"(?<=[.!?]) +",passage)):
                text = re.sub("[^a-z]+"," ",line.lower()).strip()
                print('{"%s-observe-%s-%s","%s"},' % (prefix,state,i,text))
tile_course = next(c for c in json.loads(Path("../../courses/primary-foundations.json").read_text())
                   if c["id"] == "us-grade1-length")
tile_lesson = tile_course["lessons"][2]
evidence_lessons = {c["id"]:c["lessons"][0] for c in json.loads(Path("../../courses/pathways.json").read_text())
                    if c["id"] in ("england-year6-evidence", "us-grade4-accounts")}
comparison_lessons = [("tile",tile_lesson), ("evidence-england",evidence_lessons["england-year6-evidence"]),
                      ("evidence-us",evidence_lessons["us-grade4-accounts"])]
for course in json.loads(Path("../../courses/pathways.json").read_text()):
    if course["id"] in ("england-year5-mixtures", "us-grade5-matter"):
        lesson = next(lesson for lesson in course["lessons"] if "practical" in lesson)
        comparison_lessons.append(("matter-"+course["path"],lesson))
for course in json.loads(Path("../../courses/upper-chemistry.json").read_text()):
    region = course["path"]
    lesson = course["lessons"][1 if region == "england" else 2]
    comparison_lessons.append(("chemistry-"+region,lesson))
    for kind in ("prompt","answer","alternative","reason"):
        line = lesson["coach"]["method"][kind]
        text = re.sub("[^a-z]+", " ", line.lower()).strip()
        print('{"chemistry-%s-method-%s","%s"},' % (region,kind,text))
for prefix,lesson in comparison_lessons:
    inquiry = lesson["inquiries"][0]
    parts = {
        "inquiry": inquiry["questions"][0],
        "why": inquiry["first"],
        "maya": "Maya asks. "+inquiry["approaches"]["Maya"],
        "daniel": "Daniel asks. "+inquiry["approaches"]["Daniel"],
        "original": lesson["try"],
    }
    for key,passage in parts.items():
        for i,line in enumerate(re.split(r"(?<=[.!?]) +",passage)):
            text = re.sub("[^a-z]+"," ",line.lower()).strip()
            print('{"%s-%s-%s","%s"},' % (prefix,key,i,text))
course = next(course for course in json.loads(Path("../../courses/pathways.json").read_text())
              if course["id"] == "us-grade8-functions")
step = course["lessons"][0]["coach"]["figureStep"]
for key in ("label", "prompt", "alternative", "answer", "clue", "reason"):
    text = re.sub("[^a-z]+", " ", step[key].lower()).strip()
    print('{"function-table-%s","%s"},' % (key,text))
sensor = course["lessons"][2]
arch = next(course["lessons"][0]
            for course in json.loads(Path("../../courses/pathways.json").read_text())
            if course["id"] == "england-ks4-quadratics")
for name, lesson in (("sensor", sensor), ("arch", arch)):
    question = re.sub("[^a-z]+", " ", lesson["coach"]["figureStep"]["prompt"].lower()).strip()
    print('{"%s-question","%s"},' % (name, question))
circuits = next(course for course in json.loads(Path("../../courses/upper-physical.json").read_text())
                if course["id"] == "england-ks4-circuits")
method = circuits["lessons"][0]["coach"]["method"]
for key in ("prompt","answer","alternative","clue","reason"):
    text = re.sub("[^a-z]+", " ", method[key].lower()).strip()
    print('{"circuits-%s","%s"},' % (key,text))
# Match only fixed authored text. Never record the raw question or draft.
for tag,phrase in {
    "sensor-show":"plot the readings",
    "tile-compare":"compare with daniel",
    "tile-return":"back to my question",
    "badge-prompt":"start at twenty pence where does one jump of five pence land",
    "badge-explain":"twenty plus five makes twenty five pence",
    "badge-bridge":"how many more jumps of five take you to the badge price",
    "step-open":"work through one step",
    "step-show":"show this step",
    "step-return":"back to my reason",
    "step-original":"my reason",
    "notebook-menu":"my notebook printing",
    "notebook-new":"new notebook",
    "discard-button":"discard unsaved work",
    "discard-prompt":"and teacher conversations in this tab",
    "discard-restore":"this reopens the latest saved place",
    "discard-fresh":"or starts fresh if there is none",
    "discard-other":"other tabs keep their work",
    "discard-cancel":"cancel",
    "discard-ok":"ok",
    "discard-welcome":"welcome to open lesson studio",
    "chart-start":"try a chart key",
    "chart-whole":"can you show the exact count using only whole blocks",
    "chart-yes":"yes", "chart-no":"no",
    "chart-group":"make groups the size of the key",
    "chart-full":"can each group be full",
    "chart-half":"bike needs half of a block",
    "chart-check":"check by multiplying that length by",
    "chart-return":"back to my question",
    "chart-original":"how many blocks should tuesday have",
    "box-question":"what is its volume",
    "box-field":"what would you like to ask",
    "box-ask":"ask", "box-why":"why doesn t that work",
    "box-layer":"twelve cubes fill the bottom layer",
    "box-more":"are there more above it",
    "box-rethink":"imagine taking off the bottom layer of twelve cubes",
    "box-height":"how many inches of height still need filling",
    "box-method":"which picture represents the volume of a box",
    "box-cubes":"equal layers of unit cubes",
    "box-reason":"each inch of height adds a full layer",
    "box-solution":"four layers of twelve inch cubes fill the box",
    "box-new":"new problem",
    "box-depth":"how deep is the water",
    "box-units":"depth is a distance",
    "box-ruler":"which unit would you read on a ruler held upright",
    "box-check":"keep the same water but double the base area",
    "box-halves":"it halves",
    "box-double":"each inch now holds twice as much water",
    "box-working":"compare my working",
    "box-complete":"six such layers give",
    "help-simple":"say it simply", "help-detail":"more detail",
    "help-question":"my science question or reply", "help-send":"send to teacher",
    "help-return":"back to my reason", "help-lamp":"could i use a lamp",
    "help-moon":"what about moonlight", "help-offer":"give me choices",
    "help-full-1":"a sundial uses the direction of a shadow to tell local solar time",
    "help-full-2":"once the sun is below the horizon direct sunlight cannot cast that shadow",
    "help-full-3":"a lamp can make a shadow but its direction depends on where you put the lamp",
    "help-easy-1":"a sundial needs the sun to make its shadow",
    "help-easy-2":"at night a lamp can make a shadow too but moving the lamp changes the reading",
    "help-predict-1":"bright moonlight can cast a shadow",
    "help-predict-2":"imagine the moon is in a different part of the sky at the same clock time tomorrow",
    "help-predict-3":"would the shadow have to point to the same mark",
    "help-hint-1":"compare the direction of the incoming moonlight on both nights",
    "help-hint-2":"which sets the shadow direction the clock reading or the position of the moon",
    "skip-welcome":"skip for now",
    "school-courses":"school courses",
    "course-teacher":"talk to my teacher about this lesson",
    "lab-investigate":"investigate together",
    "lab-prediction":"test a prediction",
    "lab-model":"try the model",
    "lab-setup":"check my setup",
    "lab-return":"back to the lesson question",
    "sound-path":"trace the sound path",
    "sound-material":"material along the path",
    "sound-snapshot":"model snapshot",
    "sound-before":"before the tap",
    "sound-end":"at the listening end",
    "sound-marker":"the far marker moves",
    "sound-starts":"the near and middle markers are back at their starts",
    "sound-guide":"which marker is still near the source",
    "sound-original":"press one end of a ruler against a table edge",
    "cart-path":"compare repeated cart runs",
    "cart-surface":"surface under the block",
    "cart-runs":"runs at each speed",
    "cart-first":"first run only",
    "cart-all":"all three runs",
    "cart-shortest":"find the shortest fast slide and the longest slow slide",
    "cart-original":"which run gives evidence of more energy of motion before contact",
}.items():
    print('{"%s","%s"},' % (tag,phrase))
for name in ["find the evidence","back to the passage","try a new passage","read together","check my method","give me a clue","describe the start","next picture","play again","listen","button"]:
    print('{"%s","%s"},' % (name.replace(" ","-"),name))
print("}; static final String[][] quantities = {")
for tags, figure in ((("sensor-first", "sensor-last"), sensor["figure"]),
                     ([f"arch-{index}" for index in range(1, 6)], arch["figure"])):
    horizontal, vertical = [axis.lower() for axis in figure["columns"]]
    for tag, (x, y) in zip(tags, figure["rows"], strict=True):
        print('{"%s","trace %s %s read across to %s %s then up to %s %s"},'
              % (tag, x, y, x, horizontal, y, vertical))
for tag,phrase in {
    "cart-slow-readings":"slow on smooth 4 6 5 inches",
    "cart-medium-readings":"medium on smooth 8 6 7 inches",
    "cart-fast-readings":"fast on smooth 10 9 11 inches",
}.items():
    print('{"%s","%s"},' % (tag,phrase))
print("}; }")
PY
javac --release 11 -classpath "$sdk" -d "$work/classes" TestVoice.java "$work/Classroom.java"
d8 --min-api 30 --lib "$sdk" --output "$work" "$work"/classes/org/openlessonstudio/speechtest/*.class
aapt2 compile --dir res -o "$work/res.zip"
aapt2 link --manifest AndroidManifest.xml -I "$sdk" -o "$work/test.apk" "$work/res.zip"
(cd "$work" && zip -q test.apk classes.dex)
openssl rand -hex 24 > "$work/pass"
keytool -genkeypair -keystore "$work/test.p12" -storepass:file "$work/pass" -alias local \
  -keyalg RSA -keysize 2048 -validity 2 -dname 'CN=Local speech test'
apksigner sign --ks "$work/test.p12" --ks-pass file:"$work/pass" "$work/test.apk"
device install -t "$work/test.apk"
