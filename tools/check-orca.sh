#!/bin/bash
# Run only inside a new virtual X display and D-Bus session. Use synthetic input.
set -euo pipefail
cd "$(dirname "$0")/.."
export CLASSROOM="${1:-index.html}"
umask 077
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/runtime" "$tmp/home"
unset AT_SPI_BUS_ADDRESS SESSION_MANAGER DBUS_SESSION_BUS_ADDRESS WAYLAND_DISPLAY
export HOME="$tmp/home" XDG_CONFIG_HOME="$tmp/home/.config" XDG_RUNTIME_DIR="$tmp/runtime"
export XDG_CACHE_HOME="$tmp/home/.cache" XDG_DATA_HOME="$tmp/home/.local/share"
export PULSE_SERVER="unix:$tmp/no-audio" GSETTINGS_BACKEND=memory QA="$tmp" LC_ALL=C.UTF-8
export PYTHON="${PYTHON:-python3}"
if ! xvfb-run -a dbus-run-session -- bash -ec '
  xfwm4 --compositor=off >"$QA/wm.log" 2>&1 &
  orca --debug-file "$QA/orca.log" >"$QA/orca-start.log" 2>&1 &
  reader=$!
  trap "kill $reader || true" EXIT
  for n in {1..180}; do
    if ! kill -0 "$reader" 2>/dev/null; then tail -10 "$QA/orca-start.log" >&2; exit 1; fi
    if grep -q "SPEECH OUTPUT: .*Screen reader on" "$QA/orca.log" 2>/dev/null; then break; fi
    sleep .25
  done
  kill -0 "$reader"
  "$PYTHON" - <<"PY"
from pathlib import Path
from playwright.sync_api import sync_playwright
from time import sleep
import os
import re
import shutil
import subprocess

def announcements():
    log = Path(os.environ["QA"],"orca.log").read_text(errors="replace")
    # Orca indents continuation lines. Compare the full utterance, including
    # apostrophes and any repeated text, up to the voice metadata.
    output = re.findall(r"SPEECH OUTPUT: \x27(.*?)\x27(?=\{|\n)",log,re.S)
    output = [" ".join(x.split()).removesuffix(" clickable") for x in output]
    return output

def wait_for_speech(message, start=0):
    # Do not tab away from a new question before Orca has announced it.
    phrase = " ".join(message.split())
    for _ in range(30):
        recent = announcements()
        if phrase in recent[start:]:
            return
        sleep(.25)
    raise AssertionError(("No announcement before advancing",phrase,recent[-12:]))

if os.environ.get("DISCARD_ORCA") == "1":
    # Chromium must own the native confirmation. Playwright handles a dialog
    # through DevTools before the desktop screen reader can inspect it.
    qa = Path(os.environ["QA"])
    chrome = subprocess.Popen(["chromium","--password-store=basic","--no-first-run",
        "--no-default-browser-check","--disable-background-networking",
        "--host-resolver-rules=MAP * ~NOTFOUND","--user-data-dir="+str(qa/"browser"),
        "--force-renderer-accessibility","--ozone-platform=x11",
        Path(os.environ["CLASSROOM"]).resolve().as_uri()],stderr=subprocess.DEVNULL)

    def native_key(name):
        subprocess.run(["xdotool","key","--clearmodifiers",name],check=True)
        sleep(.7)

    def listen(phrase, offset):
        for _ in range(80):
            if any(phrase in line for line in announcements()[offset:]):
                print(phrase,flush=True)
                return
            sleep(.25)
        raise AssertionError((phrase,announcements()[-10:]))

    try:
        welcome = "Welcome to Open Lesson Studio dialog"
        listen(welcome,0)
        sleep(1)
        native_key("Escape")
        native_key("ctrl+f")
        subprocess.run(["xdotool","type","Discard unsaved work"],check=True)
        sleep(1)
        native_key("Escape")
        for decision in ["Escape","Return"]:
            offset = len(announcements())
            native_key("Return")
            listen("Discard unsaved work and teacher conversations in this tab? This reopens the latest saved place, or starts fresh if there is none. Other tabs keep their work.",offset)
            listen("OK button",offset)
            offset = len(announcements())
            native_key(decision)
            listen("Discard unsaved work" if decision == "Escape" else welcome,offset)
    finally:
        chrome.terminate()
        chrome.wait(timeout=15)
    raise SystemExit(0)

with sync_playwright() as pw:
    reflection = os.environ.get("REFLECTION_ORCA") == "1"
    evidence_correction = os.environ.get("EVIDENCE_CORRECTION_ORCA") == "1"
    step_correction = os.environ.get("STEP_CORRECTION_ORCA") == "1"
    correction = step_correction or evidence_correction or os.environ.get("CORRECTION_ORCA") == "1"
    port = int(os.environ.get("REFLECTION_PORT","0")) if reflection else 0
    args = ["--force-renderer-accessibility","--ozone-platform=x11"]
    if correction:
        port = int(os.environ["CORRECTION_PORT"])
        import sys
        sys.path.insert(0,"tools")
        from synthetic_voice import synthetic
        sample = synthetic(f"http://127.0.0.1:{port}",os.environ["QA"],
                           "Ten pennies." if step_correction else "At first light?" if evidence_correction else "Fifty-four inches.",
                           "Robin" if evidence_correction else "Daniel")
        args.extend(["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream",
                     "--use-file-for-fake-audio-capture="+sample])
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),headless=False,
        ignore_default_args=["--disable-renderer-backgrounding"],args=args)
    page = browser.new_page()
    computing_questions = os.environ.get("COMPUTING_INQUIRY_ORCA") == "1"
    computing_examples = os.environ.get("COMPUTING_EXAMPLE_ORCA") == "1"
    science_examples = os.environ.get("SCIENCE_EXAMPLE_ORCA") == "1"
    primary_examples = os.environ.get("PRIMARY_EXAMPLE_ORCA") == "1"
    energy_examples = os.environ.get("ENERGY_EXAMPLE_ORCA") == "1"
    upper_physics_examples = os.environ.get("UPPER_PHYSICS_EXAMPLE_ORCA") == "1"
    english_examples = os.environ.get("ENGLISH_EXAMPLE_ORCA") == "1"
    first_maths_examples = os.environ.get("FIRST_MATHS_EXAMPLE_ORCA") == "1"
    choice_examples = english_examples or first_maths_examples
    first_science = os.environ.get("FIRST_SCIENCE_ORCA") == "1"
    measurement_models = os.environ.get("MEASUREMENT_MODEL_ORCA") == "1"
    primary_evidence_approaches = os.environ.get("PRIMARY_EVIDENCE_ORCA") == "1"
    teacher_approaches = primary_evidence_approaches or os.environ.get("TEACHER_APPROACH_ORCA") == "1"
    cart_runs = os.environ.get("CART_RUNS_ORCA") == "1"
    sound_path = os.environ.get("SOUND_PATH_ORCA") == "1"
    evidence_reviews = os.environ.get("EVIDENCE_REVIEW_ORCA") == "1"
    delayed_quantities = os.environ.get("DELAYED_QUANTITIES_ORCA") == "1"
    upper_predictions = os.environ.get("UPPER_PREDICTIONS_ORCA") == "1"
    probability = os.environ.get("PROBABILITY_ORCA") == "1"
    tutor_recovery = os.environ.get("TUTOR_RECOVERY_ORCA") == "1"
    worked_review = os.environ.get("WORKED_REVIEW_ORCA") == "1"
    clarify_question = os.environ.get("CLARIFY_QUESTION_ORCA") == "1"
    fraction_lines = os.environ.get("FRACTION_LINES_ORCA") == "1"
    primary_geometry = os.environ.get("PRIMARY_GEOMETRY_ORCA") == "1"
    time_graph = os.environ.get("TIME_GRAPH_ORCA") == "1"
    story = os.environ.get("STORY_ORCA") == "1"
    if (clarify_question or worked_review or reflection or computing_questions or computing_examples or science_examples or
            primary_examples or energy_examples or upper_physics_examples or choice_examples or first_science or measurement_models or
            teacher_approaches or cart_runs or sound_path or evidence_reviews or delayed_quantities or upper_predictions or
            probability or tutor_recovery or fraction_lines or primary_geometry or time_graph or story) and not port:
        page.context.set_offline(True)
    if tutor_recovery:
        origin = "http://127.0.0.1:4178/"
        source = Path(os.environ["CLASSROOM"]).resolve()
        busy_message = "The local AI is busy. You can try your question again."
        output_limit = "The local AI did not finish the reply. Try asking about one part of your question, or ask for a short example."
        replies = iter(((429,{}),(200,{"fallback":True,"reason":"output-limit","answer":output_limit})))
        def reply(route):
            url = route.request.url
            if url == origin:
                route.fulfill(path=source,content_type="text/html")
            elif url == origin+"api/tutor/status":
                route.fulfill(json={"available":True})
            elif url == origin+"api/tutor":
                sleep(.7)
                status, result = next(replies)
                route.fulfill(status=status,json=result)
            else:
                route.fulfill(json={})
        page.route(origin+"**",reply)
        page.goto(origin)
    else:
        page.goto(f"http://127.0.0.1:{port}" if port else Path(os.environ["CLASSROOM"]).resolve().as_uri())
    sleep(3)

    def key(value):
        subprocess.run(["xdotool","key",value],check=True)
        sleep(.42)

    def reach(selector):
        for _ in range(22):
            if page.evaluate("selector=>document.activeElement.matches(selector)",selector):
                return
            key("Tab")
        raise AssertionError(selector)

    def tab(target):
        reach("#" + target)

    def ask(text):
        tab("tutor-question")
        # Allow the screen reader to switch from browse mode before typing.
        sleep(1)
        subprocess.run(["xdotool","type","--delay","180",text],check=True)
        page.wait_for_function("value=>document.getElementById(\"tutor-question\").value===value",arg=text,timeout=5000)
        tab("ask-tutor")
        key("Return")
        page.wait_for_function("document.activeElement.id===\"teacher-reply\"",timeout=6000)

    def pick(text):
        for _ in range(10):
            key("Tab")
            if page.evaluate("document.activeElement.innerText") == text:
                label = page.evaluate("document.activeElement.getAttribute(\"aria-label\")")
                key("Return")
                return label
        raise AssertionError(text)

    if story:
        from playwright.sync_api import expect

        page.bring_to_front()
        page.click("#welcome-skip")
        page.locator("#reading-shelf > summary").click()
        page.select_option("#story-select","pocket-for-a-pea")
        start = len(announcements())
        page.locator("#story-language").focus()
        key("Tab")
        expect(page.locator("#story-start")).to_be_focused()
        wait_for_speech("Start listening at",start)
        parts = page.locator("#story-body p").count()
        key("End")
        expect(page.locator("#story-start")).to_have_value(str(parts - 1))
        start = len(announcements())
        key("Tab")
        expect(page.locator("[data-read-lesson=story]")).to_be_focused()
        wait_for_speech(f"Read aloud from part {parts}",start)
        start = len(announcements())
        key("Return")
        wait_for_speech("Maya is reading aloud.",start)
        expect(page.locator(f"[data-story-recording$=part-{parts - 1}]")).to_have_attribute("data-speaking","")
        start = len(announcements())
        key("Tab")
        expect(page.locator("#story-pause")).to_be_focused()
        wait_for_speech("Pause reading",start)
        start = len(announcements())
        key("space")
        expect(page.locator("#story-pause")).to_have_text("Resume reading")
        wait_for_speech("Reading paused.",start)
        start = len(announcements())
        key("Return")
        expect(page.locator("#story-pause")).to_have_text("Pause reading")
        wait_for_speech("Maya is reading aloud.",start)
        key("Shift+Tab")
        expect(page.locator("[data-read-lesson=story]")).to_be_focused()
        key("Return")
        start = len(announcements())
        key("Tab")
        expect(page.locator("#story-continue")).to_be_focused()
        wait_for_speech(f"Continue from part {parts}",start)
        start = len(announcements())
        key("Return")
        expect(page.locator("[data-read-lesson=story]")).to_be_focused()
        wait_for_speech("Maya is reading aloud.",start)
        expect(page.locator(f"[data-story-recording$=part-{parts - 1}]")).to_have_attribute("data-speaking","")
        print("Keyboard and Orca reached the last passage, paused, resumed, and continued after stopping.",flush=True)
        browser.close()
        raise SystemExit(0)

    if time_graph:
        from playwright.sync_api import expect

        page.bring_to_front()
        page.click("#welcome-skip")
        page.locator("#school-courses summary").first.click()
        page.select_option("#course-path", "england")
        page.select_option("#course-stage", label="Year 4")
        page.select_option("#course-subject", label="Mathematics")
        picker = page.locator("#course-picker")
        if picker.is_visible():
            picker.select_option("england-year4-time-graphs")
        expect(page.locator("#course-title")).to_have_text("Track temperatures at a weather shelter")
        page.locator("#course-steps button").nth(2).click()
        for panel in ("#course-figure", "#teacher-figure"):
            figure = page.locator(panel)
            toggle = figure.locator("button[aria-controls$=-plot]")
            expect(toggle).to_have_accessible_name("Plot the readings")
            toggle.focus()
            key("Return")
            expect(toggle).to_have_attribute("aria-expanded", "true")
            for index, (time, temperature) in enumerate([(20, 15), (40, 20)]):
                name = f"Trace ({time}, {temperature})"
                trace = figure.get_by_role("button", name=re.compile("^" + re.escape(name)))
                if index == 0:
                    trace.focus()
                else:
                    key("Tab")
                expect(trace).to_be_focused()
                sleep(1)
                start = len(announcements())
                key("Return")
                expect(trace).to_be_focused()
                expect(trace).to_have_attribute("aria-pressed", "true")
                phrase = f"Read across to {time} (Time (min)), then up to {temperature} (Temperature (°C))."
                wait_for_speech(phrase, start)
                print(panel + " " + phrase, flush=True)
            if panel == "#course-figure":
                page.locator("#course-discuss").click()
                page.get_by_role("button", name="Find a recorded reading", exact=True).click()
        browser.close()
        raise SystemExit(0)

    if primary_geometry:
        from playwright.sync_api import expect

        page.bring_to_front()
        page.click("#welcome-skip")
        page.locator("#school-courses summary").first.click()
        for region, grade, course, phrase in [
            ("england", "Year 4", "england-year4-shape-properties", "Tile Q is tilted"),
            ("us", "Grade 4", "us-grade4-angle-measure", "The two-scale protractor is centered"),
        ]:
            page.select_option("#course-path",region)
            sleep(1.2)
            for field, label in [("course-stage",grade),("course-subject","Mathematics")]:
                page.select_option("#"+field,label=label)
                sleep(1.2)
            picker = page.locator("#course-picker")
            if picker.is_visible():
                picker.select_option(course)
                sleep(1.2)
            page.locator("#course-steps button").nth(1).click()
            image = page.locator("#course-figure").get_by_role("img")
            start = len(announcements())
            # Direct focus probes the image description without adding a tab stop to the classroom.
            image.evaluate("node=>{node.tabIndex=-1;node.focus()}")
            for _ in range(30):
                requests = announcements()[start:]
                description = next((line for line in requests if phrase in line), None)
                if description:
                    print(grade + ": " + description,flush=True)
                    break
                sleep(.25)
            else:
                raise AssertionError((grade,phrase,requests))
            if region == "england":
                page.locator("#course-steps button").nth(2).click()
                page.locator("#course-mirror > summary").click()
                check_pattern = page.get_by_role("button",name="Check my pattern",exact=True)
                start = len(announcements())
                check_pattern.focus()
                wait_for_speech("Check my pattern",start)
                start = len(announcements())
                key("Return")
                clue = "choose a square for its reflection."
                for _ in range(30):
                    requests = announcements()[start:]
                    spoken = next((line for line in requests if clue in line), None)
                    if spoken:
                        print(grade + ": " + spoken,flush=True)
                        break
                    sleep(.25)
                else:
                    raise AssertionError((grade,clue,requests))
                page.locator("#course-discuss").click()
                page.locator("#tutor-question").fill("Can a point on the mirror move when it is reflected?")
                page.locator("#ask-tutor").focus()
                start = len(announcements())
                key("Return")
                passage = "Mark a dot on the fold of a piece of paper."
                for _ in range(30):
                    requests = announcements()[start:]
                    spoken = next((line for line in requests if passage in line),None)
                    if spoken:
                        print(grade + ": " + spoken,flush=True)
                        break
                    sleep(.25)
                else:
                    raise AssertionError((grade,passage,requests))
                page.locator("#stage-close").click()
        page.locator("#course-protractor > summary").click()
        check = page.get_by_role("button",name="Check my measurement",exact=True)
        start = len(announcements())
        check.focus()
        wait_for_speech("Check my measurement",start)
        start = len(announcements())
        key("Return")
        correction = "Move the center mark to the vertex before reading a scale."
        wait_for_speech(correction,start)
        print(correction,flush=True)
        page.locator("#protractor-center").select_option("0")
        page.locator("#protractor-rotation").select_option("0")
        page.locator("#protractor-scale").select_option("right")
        page.locator("#protractor-reading").fill("70")
        expect(page.locator("#protractor-reading")).to_be_focused()
        sleep(1)
        key("Tab")
        expect(check).to_be_focused()
        start = len(announcements())
        key("Return")
        measurement = "70 degrees. The center and zero line are lined up."
        wait_for_speech(measurement,start)
        expect(page.locator("#protractor-reason")).to_be_visible()
        print(measurement,flush=True)
        browser.close()
        raise SystemExit(0)

    if fraction_lines:
        from playwright.sync_api import expect

        page.bring_to_front()
        page.click("#welcome-skip")
        page.locator("#school-courses summary").first.click()
        for field, label in [
            ("course-path", "US · California standards"),
            ("course-stage", "Grade 3"),
            ("course-subject", "Mathematics"),
            ("course-picker", "Mark a park trail"),
        ]:
            page.select_option("#" + field, label=label)
            # Let Orca process the native selection before opening the next menu.
            sleep(1.4)

        figure = page.locator("#course-figure")
        for index, (marker, distance, whole) in enumerate([
            ("A", "1 step", 4), ("T", "4 equal steps", 6), ("Q", "4 equal steps", 8),
        ]):
            page.locator("#course-steps button").nth(index).click()
            sleep(1)
            table = figure.get_by_role("table")
            expect(table.get_by_role("columnheader", name="Equal steps from 0")).to_have_count(1)
            expect(table.get_by_role("cell", name=marker, exact=True)).to_have_count(1)
            trace = figure.get_by_role("button", name="Trace to " + marker, exact=True)
            start = len(announcements())
            trace.focus()
            wait_for_speech("Trace to " + marker, start)
            start = len(announcements())
            key("Return")
            expect(trace).to_be_focused()
            status = f"Marker {marker} is {distance} from 0. The whole line has {whole} equal steps."
            wait_for_speech(status, start)
            print(status, flush=True)

        start = len(announcements())
        page.click("#course-discuss")
        context = "In class with Maya Discussing “Give one spot two names” region"
        wait_for_speech(context, start)
        print(context, flush=True)
        for question, answer in [
            ("Are 3/6 and 4/8 equal on this number line?",
             "They land at the same point. Each fraction reaches halfway along the same whole."),
            ("Give me a clue: Are 3/6 and 4/8 equal?",
             "How could you mark both fractions from zero on two lines with the same whole?"),
        ]:
            page.fill("#tutor-question", question)
            start = len(announcements())
            page.locator("#ask-tutor").focus()
            wait_for_speech("Ask Maya", start)
            start = len(announcements())
            key("Return")
            expect(page.locator("#tutor-answer")).to_have_text(answer)
            wait_for_speech(answer, start)
            print(answer, flush=True)
        page.locator("#use-previous").check()
        page.fill("#tutor-question", "Show me another way")
        start = len(announcements())
        page.locator("#ask-tutor").focus()
        wait_for_speech("Ask Maya", start)
        start = len(announcements())
        key("Return")
        linked_hint = ("Compare 3/6 and 4/8 on equal whole lines. Align the zeros and the ones on two "
                       "equal strips. Where should you look to compare the two fractions?")
        expect(page.locator("#tutor-answer")).to_have_text(linked_hint)
        wait_for_speech(linked_hint, start)
        print(linked_hint, flush=True)
        draft = "I want to compare two other fractions."
        page.fill("#tutor-question", draft)
        page.locator("#stage-choose-teacher").focus()
        key("Return")
        robin = page.get_by_role("button", name="Meet and hear Robin")
        expect(robin).to_be_visible()
        start = len(announcements())
        robin.focus()
        wait_for_speech("Meet and hear Robin", start)
        start = len(announcements())
        key("Return")
        expect(page.locator("#tutor-question")).to_have_value(draft)
        wait_for_speech(context.replace("Maya", "Robin"), start)
        print(context.replace("Maya", "Robin"), flush=True)
        page.click("#stage-close")
        page.get_by_role("button", name="2. Locate a trail marker").click()
        page.locator("#course-line-practice > summary").click()
        page.locator("#line-practice-spaces").fill("8")
        page.locator("#line-practice-landing").fill("5")
        start = len(announcements())
        page.get_by_role("button", name="Check my line", exact=True).focus()
        wait_for_speech("Check my line", start)
        start = len(announcements())
        key("Return")
        worked = ("Partition the new trail into eight equal spaces. Each one is one eighth. "
                  "Cross five spaces from 0. The endpoint of the fifth space locates five eighths. "
                  "L marks your landing.")
        wait_for_speech(worked, start)
        print(worked, flush=True)
        page.get_by_role("button", name="3. Give one spot two names").click()
        page.locator("#course-line-practice > summary").click()
        page.locator("#line-practice-spaces").fill("6")
        page.locator("#line-practice-landing").fill("3")
        start = len(announcements())
        page.get_by_role("button", name="Check my line", exact=True).focus()
        wait_for_speech("Check my line", start)
        start = len(announcements())
        key("Return")
        match = ("3/6 lands at R. Try another number of spaces to find a second match. "
                 "L marks your landing.")
        wait_for_speech(match, start)
        print(match, flush=True)
        page.locator("#line-practice-task").select_option("transfer")
        page.locator("#line-practice-spaces").fill("8")
        page.locator("#line-practice-landing").fill("6")
        start = len(announcements())
        page.get_by_role("button", name="Check my line", exact=True).focus()
        wait_for_speech("Check my line", start)
        start = len(announcements())
        key("Return")
        reasoning = ("6/8 lands at R. How could you show that the marks line up even if you "
                     "covered the fraction labels? L marks your landing.")
        wait_for_speech(reasoning, start)
        print(reasoning, flush=True)
        browser.close()
        raise SystemExit(0)

    if tutor_recovery:
        page.click("#welcome-skip")
        page.click("#talk-teacher")
        question = "Why do bicycle tires have grooves?"
        page.fill("#tutor-question",question)
        for message in (busy_message,output_limit):
            page.focus("#ask-tutor")
            start = len(announcements())
            key("Return")
            page.wait_for_function("message => document.getElementById(\x22tutor-status\x22).textContent === message",
                                   arg=message)
            wait_for_speech(message,start)
            assert page.locator("#tutor-question:focus").input_value() == question
            print(message,flush=True)
        browser.close()
        raise SystemExit(0)

    if probability:
        import json
        courses = json.loads(Path("courses/regional-probability.json").read_text())
        page.click("#welcome-skip")
        page.click("a[href=\x22#school-courses\x22]:not([data-stage])")
        board = page.locator("#tutor-answer")

        def heard_button(label,start):
            for _ in range(30):
                recent = announcements()[start:]
                if any(line.removesuffix(" push button").removesuffix(" button") == label for line in recent):
                    return
                sleep(.25)
            raise AssertionError(("Choice was not announced",label,recent[-12:]))

        def heard_board(expected,start):
            message = board.inner_text()
            assert expected in message, message
            wait_for_speech(message,start)
            print(message,flush=True)

        for course,index,attempt in [
            (courses[0],0,"6/10 because I counted labels"),
            (courses[1],2,"1 because all totals match"),
        ]:
            coach = course["lessons"][index]["coach"]
            step = coach["reasoningStep"]
            variation = coach["transferMethod"]
            page.evaluate("([course,index])=>studioLibrary.openCourse(course,index)",[course,index])
            for option in [coach["answer"],coach["method"]["answer"]]:
                page.locator("#coach-choices").get_by_role("button",name=option,exact=True).click()
            tab("transfer-discuss")
            start = len(announcements())
            key("Return")
            heard_board(coach["transfer"],start)
            start = len(announcements())
            ask(attempt)
            heard_board(step["prompt"],start)
            choices = page.locator("#teacher-decisions [data-spoken-choice]").all_inner_texts()
            assert set(choices) == {step["answer"],step["alternative"]}
            for label in choices:
                start = len(announcements())
                key("Tab")
                assert page.evaluate("document.activeElement.textContent") == label
                heard_button(label,start)
                print(label,flush=True)
            if choices[-1] != step["alternative"]:
                key("Shift+Tab")
            start = len(announcements())
            key("Return")
            heard_board(step["clue"],start)
            assert page.locator("#teacher-decisions [data-spoken-choice]").all_inner_texts() == choices
            assert step["reason"] not in board.inner_text()
            start = len(announcements())
            pick(step["answer"])
            heard_board(variation["prompt"],start)
            start = len(announcements())
            pick(variation["answer"])
            heard_board(variation["reason"],start)
            key("Escape")
            assert page.locator("#transfer-discuss:focus").count()
            print(course["path"],"retained choice order and returned focus to the lesson",flush=True)
        lab = page.locator("#computing-lab")
        page.evaluate("Math.random = () => .99")
        lab.locator("summary").focus()
        key("Return")
        for tabs,label,expected in [
            (2,"Run 60 trials","This batch had 60 successes in 60 trials."),
            (1,"Reset trials","No trials yet."),
        ]:
            target = lab.get_by_role("button",name=label,exact=True)
            for _ in range(tabs):
                key("Tab")
            assert target.evaluate("node=>node===document.activeElement"), label
            start = len(announcements())
            key("Return")
            message = lab.get_by_role("status").inner_text()
            assert expected in message, message
            wait_for_speech(message,start)
            assert target.evaluate("node=>node===document.activeElement"), label
            print(message,flush=True)
        browser.close()
        raise SystemExit(0)

    if upper_predictions:
        import json
        courses = {course["id"]:course for course in json.loads(Path("courses/pathways.json").read_text())}
        page.click("#welcome-skip")
        page.click("a[href=\x22#school-courses\x22]:not([data-stage])")
        board = page.locator("#tutor-answer")
        for course_id,index in [("england-ks4-quadratics",2),("us-algebra1-growth",1)]:
            course = courses[course_id]
            discussion = course["lessons"][index]["coach"]["discussion"]
            prediction = discussion["prediction"]
            page.evaluate("([course,index])=>studioLibrary.openCourse(course,index)",[course,index])
            page.click("#course-claim")
            for choice, expected in [(discussion["test"]["answer"],prediction["prompt"]),
                                     (prediction["alternative"],prediction["clue"]),
                                     (prediction["answer"],prediction["evidence"]["prompt"]),
                                     (prediction["evidence"]["answer"],prediction["reason"])]:
                start = len(announcements())
                pick(choice)
                message = board.inner_text()
                assert expected in message, message
                wait_for_speech(message,start)
                print(course["path"],message,flush=True)
            key("Escape")
            assert page.locator("#course-claim:focus").count()
        browser.close()
        raise SystemExit(0)

    if measurement_models:
        page.click("#welcome-skip")
        page.click("a[href=\x22#school-courses\x22]:not([data-stage])")
        for path,year,step,fragment in [
            ("england","Year 1",0,"Cup B has the higher rim."),
            ("us","Grade 1",2,"stops short of the far end")
        ]:
            page.select_option("#course-path",path)
            page.select_option("#course-stage",label=year)
            page.select_option("#course-subject","Mathematics")
            page.locator("#course-steps button").nth(step).click()
            start = len(announcements())
            tab("measurement-move")
            label = page.inner_text("#measurement-move")
            wait_for_speech(label,start)
            start = len(announcements())
            key("Return")
            message = page.inner_text("#measurement-observation")
            assert fragment in message
            wait_for_speech(message,start)
            assert page.locator("#measurement-move:focus").count()
            print(path,message,flush=True)
        browser.close()
        raise SystemExit(0)

    if clarify_question:
        page.click("#welcome-skip")
        question = "Why did it stop moving when I did that?"
        page.fill("#study-query",question)
        page.focus("#study-to-tutor")
        key("Return")
        tab("ask-tutor")
        start = len(announcements())
        key("Return")
        prompt = "What was moving, and what changed just before it moved differently?"
        assert page.inner_text("#tutor-answer") == prompt
        wait_for_speech(prompt,start)
        start = len(announcements())
        reach("#teacher-decisions button:first-child")
        wait_for_speech("Edit my question",start)
        key("Return")
        assert page.locator("#tutor-question:focus").input_value() == question
        assert not page.locator("#use-previous").is_checked()
        print(prompt,flush=True)
        print("Orca announced the edit action. Enter restored the original question in the focused field.",flush=True)
        browser.close()
        raise SystemExit(0)

    if teacher_approaches:
        import json
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        source = "pathways.json" if primary_evidence_approaches else "primary-foundations.json"
        courses = {course["id"]:course for course in json.loads(Path("courses",source).read_text())}
        cases = [("england-year6-evidence",0,0,"Anika","Can a factual claim still be wrong?"),
                 ("us-grade4-accounts",0,0,"Maya","Does a quotation make the reporter a witness?")] if primary_evidence_approaches else [
                 ("us-grade1-length",2,1,teacher,"What if the tiles overlap?") for teacher in ["Alex","Anika"]]
        for course_id,step,inquiry,teacher,question in cases:
            course = courses[course_id]
            topic = course["lessons"][step]["inquiries"][inquiry]
            page.click("#choose-teacher")
            page.click(f"#teachers [data-teacher={teacher}]")
            page.evaluate("([course,step])=>studioLibrary.openCourse(course,step)",[course,step])
            page.click("#course-discuss")
            page.get_by_role("button",name="Check my method",exact=True).click()
            original = page.inner_text("#tutor-answer")
            start = len(announcements())
            ask(question)
            wait_for_speech(topic["first"],start)
            start = len(announcements())
            reach("#teacher-decisions button:first-child")
            wait_for_speech("Show me another way",start)
            key("Return")
            wait_for_speech(topic["approaches"][teacher],start)
            start = len(announcements())
            reach("#teacher-decisions button:nth-child(2)")
            label = page.inner_text("#teacher-decisions button:nth-child(2)")
            guest = label.removeprefix("Compare with ")
            wait_for_speech(label,start)
            key("Return")
            comparison = page.inner_text("#tutor-answer")
            assert topic["approaches"][teacher] in comparison and topic["approaches"][guest] in comparison
            wait_for_speech(comparison,start)
            start = len(announcements())
            reach("#teacher-decisions button:nth-child(2)")
            wait_for_speech("Back to the explanation",start)
            key("Return")
            wait_for_speech(topic["approaches"][teacher],start)
            start = len(announcements())
            reach("#teacher-decisions button:last-child")
            key("Return")
            assert page.inner_text("#tutor-answer")==original
            wait_for_speech(original,start)
            print(teacher,topic["approaches"][teacher],flush=True)
            key("Escape")
        browser.close()
        raise SystemExit(0)

    if first_science:
        import json
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        courses = json.loads(Path("courses/primary-foundations.json").read_text())
        courses = [course for course in courses if course["id"] in ("england-ks1-science","us-ks1-science")]
        for course, index in zip(courses,(2,1),strict=True):
            lesson = course["lessons"][index]
            coach = lesson["coach"]
            year = course["year"]
            page.select_option("#course-path",course["path"])
            page.select_option("#course-stage",label=year)
            page.select_option("#course-subject","Science")
            page.locator("#course-steps button").nth(index).click()
            heading = page.locator("#course-lesson-title")
            start = len(announcements())
            heading.focus()
            wait_for_speech(lesson["title"],start)
            read = page.locator("[data-read-lesson=course]")
            start = len(announcements())
            reach("[data-read-lesson=course]")
            wait_for_speech("Read activity aloud",start)
            key("Return")
            page.wait_for_function("document.getElementById(\"course-speech-status\").textContent.includes(\"Playing the lesson recording\")")
            key("Return")
            assert read.inner_text().strip().endswith("Read activity aloud")

            practical = page.locator("#course-practical")
            practical.locator("summary").focus()
            key("Return")
            assert practical.evaluate("node=>node.open")
            assert practical.locator("tbody td").all_text_contents()==[""]*(2*len(lesson["practical"]["table"]["rows"]))
            practical_heading = practical.locator("h4").first
            practical_heading.evaluate("node=>{node.tabIndex=-1}")
            start = len(announcements())
            practical_heading.focus()
            wait_for_speech(lesson["practical"]["title"],start)
            start = len(announcements())
            key("t")
            for _ in range(30):
                table = next((line for line in announcements()[start:] if "table with" in line.lower()),None)
                if table:
                    print(year,table,flush=True)
                    break
                sleep(.25)
            else:
                raise AssertionError((year,"No table announcement",announcements()[-14:]))

            page.focus("#course-discuss")
            start = len(announcements())
            key("Return")
            board = page.locator("#tutor-answer")
            assert board.inner_text()==lesson["try"]
            wait_for_speech(lesson["try"],start)
            wrong = next(iter(coach["retry"]))
            start = len(announcements())
            ask(wrong)
            clue = "Try again. "+coach["retry"][wrong]
            assert board.inner_text()==clue
            wait_for_speech(clue,start)
            print(year,clue,flush=True)
            start = len(announcements())
            ask("Can you explain it another way?")
            rethink = coach["rethink"][wrong]
            assert board.inner_text()==rethink
            wait_for_speech(rethink,start)
            start = len(announcements())
            ask(coach["answer"])
            method = coach["method"]
            assert method["prompt"] in board.inner_text()
            wait_for_speech(board.inner_text(),start)
            start = len(announcements())
            pick("Back to the problem")
            assert board.inner_text()==lesson["try"]
            wait_for_speech(lesson["try"],start)
            key("Escape")
            assert page.locator("#course-discuss:focus").count()
            print(year,"second clue, method and return announced",flush=True)
        browser.close()
        raise SystemExit(0)

    if os.environ.get("PRIMARY_SCIENCE_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        for path,year,wrong in [("england","Year 4","The 10 centimetre overhang"),
                                ("us","Grade 4","The resting marble is round")]:
            page.select_option("#course-path",path)
            page.select_option("#course-stage",label=year)
            page.select_option("#course-subject","Science")
            page.locator("#course-steps button").nth(1).click()
            page.focus("#course-practical > summary")
            key("Return")
            assert page.locator("#course-practical").evaluate("item=>item.open")
            assert page.locator("#course-practical tbody td").all_text_contents()==[""]*4
            heading = page.locator("#course-practical-body h4").first
            heading.evaluate("heading=>{heading.tabIndex=-1}")
            start = len(announcements())
            heading.focus()
            wait_for_speech(heading.inner_text(),start)
            start = len(announcements())
            key("t")
            for _ in range(30):
                table = [line for line in announcements()[start:] if "table with" in line.lower()]
                if table:
                    print(year,*table,flush=True)
                    break
                sleep(.25)
            else:
                raise AssertionError((year,"No table announcement",announcements()[-14:]))
            page.focus("#course-discuss")
            start = len(announcements())
            key("Return")
            wait_for_speech(page.inner_text("#tutor-answer"),start)
            start = len(announcements())
            ask(wrong)
            clue = page.inner_text("#tutor-answer")
            assert clue.startswith("Try again."),clue
            wait_for_speech(clue,start)
            print(clue,flush=True)
            prediction = page.evaluate("""path=>schoolLibrary.courses.find(c=>c.id===
                (path==="england"?"england-year4-sound":"us-grade4-energy")).lessons[1].coach.discussion.prediction""",path)
            if prediction:
                for label,ending in [
                    ("New problem",None),
                    ("Test a prediction",prediction["prompt"]),
                    (prediction["answer"],prediction["evidence"]["prompt"]),
                    (prediction["evidence"]["alternative"],prediction["evidence"]["prompt"]),
                    (prediction["evidence"]["answer"],prediction["reason"])
                ]:
                    start = len(announcements())
                    pick(label)
                    message = page.inner_text("#tutor-answer")
                    assert ending is None or message.endswith(ending),message
                    wait_for_speech(message,start)
                    print(message,flush=True)
            key("Escape")
            assert page.locator("#course-discuss:focus").count()
        browser.close()
        raise SystemExit(0)

    if os.environ.get("FRACTION_INQUIRY_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        page.evaluate("studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id===\"ks2/Mathematics\"),0)")
        page.locator("#course-steps button").first.click()
        page.focus("#course-discuss")
        key("Return")
        wait_for_speech(page.inner_text("#tutor-answer"))
        for label in ["Can I cut a ribbon into any two pieces and call them halves?",
                      "Show me another way", "Check my method"]:
            start = len(announcements())
            pick(label)
            wait_for_speech(page.inner_text("#tutor-answer"),start)
        choices = page.locator("#teacher-decisions [data-spoken-choice]").all_text_contents()
        start = len(announcements())
        ask("Do the halves have to be equal?")
        line = page.inner_text("#tutor-answer")
        assert "finish together" in line
        wait_for_speech(line,start)
        start = len(announcements())
        pick("Show me another way")
        line = page.inner_text("#tutor-answer")
        assert "ends meet exactly" in line
        wait_for_speech(line,start)
        assert page.locator("#teacher-decisions [data-spoken-choice]").all_text_contents()==choices
        start = len(announcements())
        pick("3")
        line = page.inner_text("#tutor-answer")
        wait_for_speech(line,start)
        assert "Which reason supports it?" in line
        print("Orca announced the fraction questions, both examples and the return to reasoning.",flush=True)
        browser.close()
        raise SystemExit(0)

    if os.environ.get("FRAME_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        page.evaluate("studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id===\"ks1/Mathematics\"),1)")
        page.locator("#course-steps button").nth(1).click()
        sleep(1)
        for action in ["add","add","add","add","remove","reset","check"]:
            tab("frame-"+action)
            start = len(announcements())
            key("Return")
            line = page.inner_text("#frame-count")
            wait_for_speech(line,start)
            print(line,flush=True)
        browser.close()
        raise SystemExit(0)

    if os.environ.get("TOWER_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("#talk-teacher")
        page.fill("#tutor-question","How can I tell which tower is taller?")
        page.locator("#ask-tutor").focus()
        key("Return")
        pick("What if one stands on a book?")
        pick("Yes")
        def move_book():
            reach("#teacher-science-lab summary")
            key("Return")
            reach("#teacher-science-lab button")
            for label in ["Take the book away","Put the book back"]:
                assert page.inner_text("#teacher-science-lab button") == label
                start = len(announcements())
                key("Return")
                text = page.inner_text("#teacher-science-lab [role=status]")
                wait_for_speech(text,start)
                print(text,flush=True)
            assert page.locator("#teacher-science-lab button:focus").count()
        move_book()
        page.locator("#teacher-reply").focus()
        pick("No")
        pick("Test my idea")
        pick("The yellow tower")
        move_book()
        browser.close()
        raise SystemExit(0)

    if worked_review:
        page.click("#welcome-skip")
        for subject,answer,attempt,revision in [
            ("england-ks1-mathematics/1","38p","62+38=90","62+38=100"),
            ("us-ks2-mathematics/0","4 rows","7+4=11","7*4=28")
        ]:
            saved = dict(version=1,records={subject:dict(gap=3,due=1)})
            page.evaluate("s=>studioReview.restore(s)",saved)
            page.click("#review-list summary")
            page.click("#review-start")
            page.check("#review-first")
            page.locator("#review-options").get_by_text(answer,exact=True).click()
            for text,target in [(attempt,"review-clue"),(revision,"review-feedback")]:
                tab("review-writing")
                page.fill("#review-writing",text)
                reach("#review-explain button[type=submit]")
                start = len(announcements())
                key("Return")
                message = page.inner_text("#"+target)
                assert message and page.locator("#"+target+":focus").count()
                wait_for_speech(message,start)
                print(message,flush=True)
                if target == "review-clue":
                    tab("review-work")
                    start = len(announcements())
                    key("Return")
                    wait_for_speech(page.inner_text("#review-clue"),start)
                    for value in ["9", "10" if answer=="38p" else "14"]:
                        tab("review-reply")
                        page.fill("#review-reply",value)
                        reach("#review-dialogue button[type=submit]")
                        start = len(announcements())
                        key("Return")
                        response = page.inner_text("#review-clue")
                        wait_for_speech(response,start)
                        assert ("too low" if value=="9" else "That step fits") in response
                        print(response,flush=True)
                    reach("#review-inquiry button:last-child")
                    key("Return")
                    assert page.input_value("#review-writing")==attempt
            assert "tomorrow" in message and "revised your reasoning" in message
        browser.close()
        raise SystemExit(0)

    if step_correction:
        page.click("#welcome-skip")
        saved = dict(version=1,records={"england-ks1-mathematics/1":dict(gap=3,due=1)})
        page.evaluate("s=>studioReview.restore(s)",saved)
        page.click("#review-list summary")
        page.click("#review-start")
        page.check("#review-first")
        page.locator("#review-options").get_by_text("38p",exact=True).click()
        page.fill("#review-writing","62+38=90")
        page.click("#review-explain button[type=submit]")
        page.click("#review-work")
        saved = page.evaluate("studioReview.snapshot()")
        reach("[data-speak-answer=recall]")
        key("Return")
        tab("mic-start")
        key("Return")
        tab("mic-finish")
        sleep(2.3)
        start = len(announcements())
        key("Return")
        page.wait_for_selector("#spoken-draft",timeout=90000)
        raw = page.input_value("#spoken-draft")
        comparison = page.inner_text("#spoken-comparison")
        assert raw.lower().rstrip(".")=="10 panels" and page.locator("#spoken-comparison:focus").count(),(raw,comparison)
        alternative = page.inner_text("#spoken-replacements button:first-child").split(" — ")[1]
        assert alternative.lower().rstrip(".") in ("ten pennies","10 pennies"),alternative
        readings = ["First wording. "+raw.rstrip(".")+".","Second wording. "+alternative.rstrip(".")+"."]
        assert comparison==" ".join(readings),comparison
        wait_for_speech(comparison,start)
        print(comparison,flush=True)
        requests = []
        page.on("request",lambda r: requests.append(r.post_data_json["text"]) if r.url.endswith("/api/speech/speak") else None)
        key("Tab")
        assert page.locator("#spoken-hear-both:focus").count()
        wait_for_speech("Hear both wordings",start)
        key("Return")
        page.wait_for_function("document.getElementById(\"spoken-status\").textContent.includes(\"before you confirm\")",timeout=60000)
        assert requests == readings,requests
        assert page.input_value("#spoken-draft")==raw
        print("Heard both readings without selecting",flush=True)
        for index,expected in [(1,alternative),(2,raw),(1,alternative)]:
            start = len(announcements())
            selector = f"#spoken-replacements button:nth-child({index})"
            reach(selector)
            wait_for_speech(page.inner_text(selector), start)
            start = len(announcements())
            key("Return")
            assert page.locator("#spoken-draft:focus").count()
            assert page.input_value("#spoken-draft")==expected and not page.input_value("#review-reply")
            assert page.evaluate("studioReview.snapshot()")==saved
            wait_for_speech(expected,start)
            print("Draft announced",expected,flush=True)
        tab("spoken-use")
        key("Return")
        assert page.input_value("#review-reply")==alternative and page.input_value("#review-writing")=="62+38=90"
        assert page.evaluate("studioReview.snapshot()")==saved and not page.text_content("#spoken-comparison")
        assert not page.input_value("#spoken-draft") and not page.text_content("#spoken-replacements")
        reach("#review-dialogue button[type=submit]")
        start = len(announcements())
        key("Return")
        feedback = page.inner_text("#review-clue")
        wait_for_speech(feedback,start)
        assert "That step fits" in feedback and page.evaluate("studioReview.snapshot()")==saved
        print(feedback,flush=True)
        browser.close()
        raise SystemExit(0)

    if correction:
        page.click("#welcome-skip")
        if evidence_correction:
            saved = dict(version=1,records={"england-ks1-english/0/evidence":dict(gap=3,due=1,variant=1)})
        else:
            saved = dict(version=1,records={"us-ks2-mathematics/1":dict(gap=3,due=1)})
        page.evaluate("s=>studioReview.restore(s)",saved)
        page.locator("#review-list summary").focus()
        key("Return")
        tab("review-start")
        key("Return")
        wait_for_speech(page.inner_text("#review-prompt"))
        reach("[data-speak-answer=recall]")
        key("Return")
        page.wait_for_selector("#mic-start")
        tab("mic-start")
        key("Return")
        page.wait_for_selector("#mic-finish")
        tab("mic-finish")
        sleep(3.6)
        start = len(announcements())
        key("Return")
        page.wait_for_selector("#spoken-draft",timeout=90000)
        raw = page.input_value("#spoken-draft")
        assert raw and page.is_disabled("#spoken-use"),raw
        assert page.locator("#spoken-match:focus").count()
        print("Heard",raw,flush=True)
        def check_preview(start):
            notice = page.inner_text("#spoken-match")
            wait_for_speech(notice,start)
            previews = [line for line in announcements()[start:] if line.startswith(("No clear match.", "You’re choosing Option"))]
            assert set(previews)=={notice},previews
            assert page.evaluate("studioReview.snapshot()")==saved
            assert not page.inner_text("#review-feedback")
            print(notice,flush=True)
            key("Tab")
            assert page.locator("#spoken-draft:focus").count()
        check_preview(start)
        edits = ["a robin sang","Restore my draft","At first light"] if evidence_correction else [
            "54 square inches","Restore my draft","54 cubic inches"]
        for choice in edits:
            buttons = page.locator("#spoken-replacements button")
            labels = buttons.all_text_contents()
            index = next(i for i,label in enumerate(labels) if label.endswith(choice))
            start = len(announcements())
            if evidence_correction and choice!="Restore my draft":
                number = int(labels[index].split(".")[0].split()[1])
                row = f"#spoken-replacements .spoken-option:nth-child({number})"
                reach(row+" button:first-child")
                wait_for_speech("Hear "+str(number),start)
                with page.expect_request("**/api/speech/speak") as audio:
                    key("Return")
                assert audio.value.post_data_json["text"]==labels[index]
                page.wait_for_function("document.getElementById(\"spoken-status\").textContent.includes(\"before you confirm\")",timeout=60000)
                assert page.input_value("#spoken-draft")==raw and page.is_disabled("#spoken-use")
                print("Heard option without selecting",labels[index],flush=True)
                start = len(announcements())
                reach(row+" button:last-child")
            elif evidence_correction:
                reach("#spoken-replacements > button:last-child")
            else:
                reach(f"#spoken-replacements button:nth-child({index+1})")
            wait_for_speech(labels[index],start)
            start = len(announcements())
            key("Return")
            assert page.locator("#spoken-match:focus").count()
            if choice=="Restore my draft":
                assert page.input_value("#spoken-draft")==raw and page.is_disabled("#spoken-use")
            else:
                assert choice in page.inner_text("#spoken-match") and page.is_enabled("#spoken-use")
            check_preview(start)
        start = len(announcements())
        tab("spoken-use")
        wait_for_speech("Confirm my choice",start)
        key("Return")
        wait_for_speech(page.inner_text("#review-step"),start)
        assert page.evaluate("studioReview.snapshot()")==saved
        assert page.locator("#review-step:focus").count()
        assert not page.input_value("#spoken-draft") and not page.text_content("#spoken-replacements")
        print("Confirmed only after hearing both options and restoring the transcript.")
        browser.close()
        raise SystemExit(0)

    if os.environ.get("SUNDIAL_ORCA") == "1":
        assert not port
        page.context.set_offline(True)
        page.click("#welcome-skip")
        course = "england-ks3-science/0"
        saved = dict(version=1,records={course:dict(gap=3,due=1,variant=2)})
        page.evaluate("s=>studioReview.restore(s)",saved)
        page.locator("#review-list summary").focus()
        key("Return")
        tab("review-start")
        key("Return")
        tab("review-first")
        key("space")
        pick("Same length")
        tab("review-writing")
        sleep(1)
        draft = "Can a sundial work at night?"
        subprocess.run(["xdotool","type","--delay","90",draft],check=True)
        for selector,phrase in [
            ("#review-explain button[type=submit]","counts as help"),
            ("#review-inquiry button:first-child","direct sunlight"),
            ("#review-inquiry button:nth-last-child(2)","moving the lamp"),
            ("#review-inquiry button:nth-last-child(2)","direct sunlight"),
            ("#review-inquiry button:nth-last-child(2)","moving the lamp"),
            ("#review-inquiry button:first-child","pencil"),
            ("#review-inquiry button:first-child","blocked light"),
            ("#review-inquiry button:nth-child(2)","switches sides")]:
            reach(selector)
            offset = len(announcements())
            key("Return")
            message = page.inner_text("#review-clue")
            assert phrase in message,message
            wait_for_speech(message,offset)
            print(message,flush=True)
            assert page.input_value("#review-writing")==draft
            if "counts as help" in message:
                assert page.evaluate("studioReview.snapshot()")==saved
            else:
                assert page.evaluate("studioReview.snapshot()")["records"][course]["gap"]==1
        for text,phrase in [("What about moonlight?","Bright moonlight"),("Maybe both","unmatched"),("I am unsure about this","incoming moonlight"),("No","orbit around Earth"),("Say it simply","Tomorrow night"),("More detail","orbit around Earth")]:
            tab("review-reply")
            sleep(1)
            subprocess.run(["xdotool","type","--delay","90",text],check=True)
            assert page.input_value("#review-reply")==text
            reach("#review-dialogue button[type=submit]")
            offset = len(announcements())
            key("Return")
            if phrase=="unmatched":
                assert page.locator("#review-reply:focus").count()
                assert page.input_value("#review-reply")==text
                note = page.inner_text("#review-reply-note")
                assert "match that reply" in note
                assert "I need a clue" in note
                # Orca reads both aria-describedby targets as one utterance.
                description = page.inner_text("#review-clue")+" "+note
                wait_for_speech(description,offset)
                print(description,flush=True)
                key("ctrl+a")
                key("BackSpace")
                continue
            message = page.inner_text("#review-clue")
            assert phrase in message,message
            wait_for_speech(message,offset)
            print(message,flush=True)
            assert not page.input_value("#review-reply")
            assert page.input_value("#review-writing")==draft
        reach("#review-inquiry button:last-child")
        key("Return")
        assert page.locator("#review-writing:focus").count() and page.input_value("#review-writing")==draft
        print("Returned to the original question.")
        browser.close()
        raise SystemExit(0)

    if os.environ.get("BIKE_GATE_ORCA") == "1":
        import json
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        course = next(c for c in json.loads(Path("courses/pathways.json").read_text()) if c["id"]=="us-ks3-computing")
        page.evaluate("c=>studioLibrary.openCourse(c,2)",course)
        page.focus("#course-discuss")
        key("Return")
        wait_for_speech(page.inner_text("#tutor-answer"))
        pick("Try a chart key")
        wait_for_speech(page.inner_text("#tutor-answer"))
        for attempt,fragment in [("3.5 blocks because I multiplied by two","multiplication would count"),
                                 ("Multiply","Try again."),("Divide","Try the length now"),
                                 ("14 blocks","multiplies"),("3.5 blocks","half of a block"),
                                 ("What about four bikes per block?","Will the bar get longer"),
                                 ("3 1/2 blocks","fits the first key"),("1 and 3 quarters","new key gives 1.75 blocks")]:
            start = len(announcements())
            ask(attempt)
            message = page.inner_text("#tutor-answer")
            assert fragment in message,message
            wait_for_speech(message,start)
            print("Chart",message,flush=True)
        pick("Back to my question")
        assert page.inner_text("#tutor-answer")==course["lessons"][2]["try"]
        browser.close()
        raise SystemExit(0)

    if os.environ.get("PRACTICAL_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        page.evaluate("studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id===\"england-ks4-science\"),1)")
        page.locator("#course-practical > summary").click()
        page.focus("#practical-measurements input[name=resolution]")
        start = len(announcements())
        key("Tab")
        wait_for_speech("Wrapped cup at the start",start)
        for name,value in [("resolution","0.5"),("wrappedStart0","18"),("wrappedEnd0","20"),
                           ("bareStart0","18"),("bareEnd0","24"),("wrappedStart1","19"),
                           ("wrappedEnd1","21.1"),("bareStart1","19.2"),("bareEnd1","24.2")]:
            page.fill("#practical-measurements input[name="+name+"]",value)
        page.locator("#practical-measurements button[type=reset]").focus()
        key("Shift+Tab")
        assert page.evaluate("document.activeElement.textContent")=="Compare readings"
        start = len(announcements())
        key("Return")
        result = page.inner_text("#practical-measurements [role=status]").splitlines()
        assert result and "Bare minus wrapped is 4 degrees" in " ".join(result)
        for _ in range(30):
            if any("The bare cup warmed more in both trials" in line for line in announcements()[start:]):
                break
            sleep(.25)
        else:
            raise AssertionError(announcements()[start:][-20:])
        print("Orca announced the wrapped cup field and the warming comparison.",flush=True)
        browser.close()
        raise SystemExit(0)

    if os.environ.get("FUNCTION_TABLE_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\x22#school-courses\x22]:not([data-stage])")
        page.select_option("#course-path","us")
        page.select_option("#course-stage",label="Grade 8")
        page.select_option("#course-subject","Mathematics")
        picker = page.locator("#course-picker")
        if picker.is_visible():
            picker.select_option("us-grade8-functions")
        assert picker.input_value() == "us-grade8-functions"
        lessons = page.evaluate("schoolLibrary.courses.find(c=>c.id===\x22us-grade8-functions\x22).lessons")
        for step,lesson in enumerate(lessons):
            page.locator("#course-steps button").nth(step).press("Enter")
            page.focus("#course-discuss")
            start = len(announcements())
            key("Return")
            wait_for_speech(page.inner_text("#tutor-answer"),start)
            method = lesson["coach"]["figureStep"]
            start = len(announcements())
            pick(method["label"])
            wait_for_speech(method["prompt"],start)
            start = len(announcements())
            key("t")
            figure = lesson["figure"]
            dimension = "table with {} rows {} columns".format(len(figure["rows"])+1,len(figure["columns"]))
            wait_for_speech(dimension,start)
            wait_for_speech(figure["columns"][0],start)
            for _ in range(5):
                key("Down")
            spoken = announcements()[start:]
            first, second = figure["columns"]
            expected = [dimension,first,"column header"]
            for row, value in figure["rows"]:
                expected.extend([str(row),f"{second} column header {value}"])
            for cue in expected:
                assert cue in spoken, (lesson["title"],cue,spoken)
                spoken = spoken[spoken.index(cue)+1:]
            print(lesson["title"],flush=True)
            print(" | ".join(expected),flush=True)
            if figure.get("plot"):
                panel = page.locator("#teacher-figure")
                panel.get_by_role("button",name="Plot the readings").focus()
                key("Return")
                for minute, gallons in figure["rows"]:
                    description = f"Read across to {minute} (Time in minutes), then up to {gallons} (Volume in gallons)."
                    trace = f"Trace ({minute}, {gallons}). {description}"
                    button = panel.get_by_role("button",name=trace,exact=True)
                    start = len(announcements())
                    key("Tab")
                    assert button.evaluate("element => document.activeElement === element")
                    wait_for_speech(trace,start)
                    key("Return")
                    assert button.get_attribute("aria-pressed") == "true"
                    assert panel.locator(".figure-reading").inner_text() == description
                    print(trace,flush=True)
                panel.get_by_role("button",name="Hide plotted readings").focus()
                key("Return")
            for option, response in [(method["alternative"],method["clue"]),(method["answer"],method["reason"])]:
                page.focus("#teacher-reply")
                start = len(announcements())
                pick(option)
                reply = page.inner_text("#tutor-answer")
                assert response in reply, reply
                wait_for_speech(reply,start)
                print(reply,flush=True)
            page.keyboard.press("Escape")
            page.wait_for_function("document.activeElement.id===\x22course-discuss\x22")
        browser.close()
        raise SystemExit(0)

    if os.environ.get("ENERGY_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        page.evaluate("studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id===\"england-ks4-science\"),0)")
        page.locator("#course-steps button").first.click()
        page.focus("#course-discuss")
        key("Return")
        wait_for_speech(page.inner_text("#tutor-answer"))
        for label in ["What if the heater runs for 8 minutes?", "960 watt hours", "16 watt hours"]:
            start = len(announcements())
            pick(label)
            wait_for_speech(page.inner_text("#tutor-answer"),start)
            print(page.inner_text("#tutor-answer"),flush=True)
        assert page.is_visible("#teacher-figure table")
        start = len(announcements())
        key("t")
        for _ in range(28):
            recent = announcements()[start:]
            if ("table with 4 rows 2 columns" in recent and "Time in minutes" in recent
                    and "column header" in recent):
                break
            sleep(.25)
        else:
            raise AssertionError(announcements()[start:][-20:])
        print("Orca announced the table dimensions and the Time in minutes column header.",flush=True)
        browser.close()
        raise SystemExit(0)

    if os.environ.get("SURVEY_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        page.select_option("#course-path","england")
        page.select_option("#course-stage",label="Key Stage 4")
        page.select_option("#course-subject","Mathematics")
        page.locator("#course-steps button").first.click()
        page.focus("#course-discuss")
        key("Return")
        wait_for_speech(page.inner_text("#tutor-answer"))
        for label in ["What if we ask 11 members?", "44%", "Check an AI claim",
                      "Not supported", "Use only the percentage among respondents",
                      "Check the count if every missing member disagrees", "Supported", "Back to my question"]:
            start = len(announcements())
            pick(label)
            line = page.inner_text("#tutor-answer")
            wait_for_speech(line,start)
            print(line,flush=True)
        assert "favourite sport" in line
        browser.close()
        raise SystemExit(0)

    if os.environ.get("VARIATION_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        page.select_option("#course-path","england")
        page.select_option("#course-stage",label="Key Stage 3")
        page.select_option("#course-subject","Mathematics")
        page.locator("#course-steps button").first.click()
        page.focus("#course-discuss")
        key("Return")
        wait_for_speech(page.inner_text("#tutor-answer"))
        for label in ["What if the route is 8 cm?", "5600 metres", "56 metres",
                      "What if the route is 9 cm?", "Back to my question"]:
            start = len(announcements())
            pick(label)
            line = page.inner_text("#tutor-answer")
            wait_for_speech(line,start)
            print(line,flush=True)
        assert "1 to 500" in line
        browser.close()
        raise SystemExit(0)

    if os.environ.get("BINARY_LAMPS_ORCA") == "1":
        page.context.set_offline(True)
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        page.select_option("#course-path","england")
        page.select_option("#course-stage",label="Key Stage 3")
        page.select_option("#course-subject","Computing")
        page.locator("#course-steps button").first.click()
        page.focus("#course-discuss")
        key("Return")
        wait_for_speech(page.inner_text("#tutor-answer"))
        pick("Try my own lights")
        wait_for_speech(page.inner_text("#tutor-answer"))
        reach("#binary-lab .lamps button")
        wait_for_speech("0, row A, lamp worth 8")
        start = len(announcements())
        key("space")
        wait_for_speech("1, row A, lamp worth 8",start)
        assert page.locator("#binary-lab .lamps button").first.evaluate("b=>b===document.activeElement")
        print("Toggle",announcements()[start:],flush=True)
        reach("#binary-lab > button")
        start = len(announcements())
        key("Return")
        question = page.inner_text("#tutor-answer")
        assert "Add 1101 and 1001" in question
        wait_for_speech(question,start)
        print("Sum",question,flush=True)
        ask("Will it overflow?")
        question = page.inner_text("#tutor-answer")
        assert "fifth lamp" in question
        wait_for_speech(question)
        print("Overflow",question,flush=True)
        pick("Yes")
        wait_for_speech(page.inner_text("#tutor-answer"))
        reach("#binary-lab > button")
        for weight in [1,2,4,8]:
            start = len(announcements())
            key("Return")
            line = page.inner_text("#binary-lab [role=status]")
            assert line.startswith("Column worth "+str(weight)+".")
            wait_for_speech(line,start)
            print("Trace",line,flush=True)
        assert "outside this display" in line
        browser.close()
        raise SystemExit(0)

    if computing_questions:
        import json
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        courses = json.loads(Path("courses/pathways.json").read_text())
        for region,index in [("england",0),("us",1)]:
            course = next(c for c in courses if c["id"]==region+"-ks3-computing")
            lesson = course["lessons"][index]
            inquiry = lesson["coach"]["concept"]["inquiry"]
            method = lesson["coach"]["method"]
            page.evaluate("([c,i])=>studioLibrary.openCourse(c,i)",[course,index])
            page.focus("#course-discuss")
            key("Return")
            wait_for_speech(lesson["try"])
            for label,part in [(inquiry["questions"][0],"first"),("Show me another way","again")]:
                start = len(announcements())
                pick(label)
                text = inquiry[part]+" "+method["prompt"]
                assert page.inner_text("#tutor-answer")==text
                wait_for_speech(text,start)
                assert page.evaluate("document.activeElement.id")=="teacher-reply"
                print(region,label,text,flush=True)
            pick("Back to the problem")
            assert page.inner_text("#tutor-answer")==lesson["try"]
            key("Escape")
        browser.close()
        raise SystemExit(0)

    if cart_runs or sound_path:
        page.click("#welcome-skip")
        page.click("a[href$=school-courses]:not([data-stage])")
        page.select_option("#course-path","england" if sound_path else "us")
        page.select_option("#course-stage",label="Year 4" if sound_path else "Grade 4")
        page.select_option("#course-subject","Science")
        page.focus("#course-discuss")
        key("Return")
        pick("Investigate together")
        pick("Test a prediction")
        pick("Try the model")
        assert page.locator("#teacher-science-lab summary:focus").count()
        reach("#teacher-science-lab label:nth-of-type(2) select")
        offset = len(announcements())
        key("End")
        status = page.locator("#teacher-science-observation")
        text = status.inner_text()
        expected = "The near and middle markers are back at their starts." if sound_path else "Fast on smooth, 10, 9, 11 inches."
        assert expected in text,text
        wait_for_speech(text,offset)
        print(text,flush=True)
        tab("check-lab-setup")
        offset = len(announcements())
        key("Return")
        guide = page.inner_text("#setup-guidance")
        expected = "Which marker is still near the source?" if sound_path else "shortest fast slide"
        assert expected in guide,guide
        wait_for_speech(guide,offset)
        print(guide,flush=True)
        browser.close()
        raise SystemExit(0)

    if computing_examples or science_examples or primary_examples or energy_examples or upper_physics_examples or choice_examples:
        page.click("#welcome-skip")
        if upper_physics_examples:
            examples = [
                ("england-ks4-circuits/0",0,"0.5 amperes","In a model pump circuit",
                 "9 amps","leaves out a component the same current passes through"),
                ("us-hs-momentum/0",0,"2 kilogram meters per second to the left","Two skaters have momenta",
                 "+13 kg m/s","counts both skaters as moving in the same direction")
            ]
        elif primary_examples:
            examples = [
                ("england-year4-sound/1",0,"The note from the music box","one clip is longer","Count all repeats in each clip as it is","A longer clip can capture extra repeats"),
                ("us-grade4-energy/1",1,"Does the target travel farther in the faster trial?","a tally of blocks","Does changing the release point make the car arrive sooner?","you would need a time measurement")
            ]
        elif energy_examples:
            examples = [
                ("england-ks4-science/2",0,"Seventy-five percent","warming tray","30 divided by 150","four fifths"),
                ("us-ks4-science/0",1,"The temperature gap narrows","touching samples",
                 "It falls by 10 degrees","second gap is 10 degrees")
            ]
        elif english_examples:
            examples = [
                ("england-ks3-english/0",0,"He may be trying to hide anxiety","holding the door",
                 "A suggestion that Mo hopes the visitor will stay","restless action"),
                ("us-ks3-english/1",1,"Wait times before and after at matching times of day","school pickup line",
                 "Record wait lengths only during the first week with the signs","Other changes could still have mattered"),
                ("england-ks4-english/0",0,"A suggestion of weariness","alarm squealed",
                 "The alarm sounds for fewer seconds","high, piercing sound"),
                ("us-ks4-english/0",1,"Most students at school want a musical","basketball",
                 "More spectators from the same game","Students who skip the game")
            ]
        elif first_maths_examples:
            examples = [
                ("england-year1-measure/2",0,"The bucket","the same spoon",
                 "The bowl taking seven holds more","one extra spoonful is extra capacity"),
                ("us-grade1-length/2",2,"Arrange the pieces with edges touching but not covering","Equal dominoes",
                 "The space measures another whole domino","full row also includes the gap")
            ]
        elif science_examples:
            examples = [
                ("england-ks2-science/2",0,"Swap to a bigger puppet halfway","ramp height","A different toy at each height","sticky wheels"),
                ("us-ks3-science/0",0,"Two meters","edge of a dune","Twenty-three meters","one number line")
            ]
        else:
            examples = [
                ("england-ks3-computing/0",0,"5","badge","Two points","middle lamps contribute"),
                ("us-ks3-computing/1",0,"3 openings","scanner reports","Six packages","Four labels remain"),
                ("england-ks2-computing/2",0,"The doors open at six","chess","Chess matches are on Tuesday","ask the chess club"),
                ("us-ks2-computing/2",0,"Wait for the reader to select Next","map","Close the map after 20 seconds","another to move on quickly")
            ]
        for course,variant,answer,idea,mistake,correction in examples:
            saved = dict(version=1,records={course:dict(gap=3,due=1,variant=variant)})
            page.evaluate("s=>studioReview.restore(s)",saved)
            page.locator("#review-list summary").focus()
            key("Return")
            tab("review-start")
            start = len(announcements())
            key("Return")
            wait_for_speech(page.inner_text("#review-prompt"),start)
            tab("review-first")
            if not choice_examples:
                key("space")
            pick(answer)
            if choice_examples:
                reasons = page.locator("#review-options button").all_text_contents()
                assert len(reasons)==3 and page.is_hidden("#review-explain")
            else:
                tab("review-writing")
                sleep(1)
                subprocess.run(["xdotool","type","--delay","100","My idea"],check=True)
            start = len(announcements())
            tab("review-example")
            wait_for_speech(page.inner_text("#review-example"),start)
            key("Return")
            example = page.inner_text("#review-clue")
            assert idea in example
            wait_for_speech(example,start)
            supported = page.evaluate("studioReview.snapshot()")
            assert supported["records"][course]["gap"]==1
            start = len(announcements())
            label = pick(mistake)
            wait_for_speech(label,start)
            message = page.inner_text("#review-clue")
            assert correction.lower() in message.lower() and "Now return" in message
            wait_for_speech(message,start)
            if choice_examples:
                assert page.locator("#review-options button").all_text_contents()==reasons
                offset = len(announcements())
                key("Tab")
                first_reason = page.locator("#review-options button").first
                assert first_reason.evaluate("button=>button===document.activeElement")
                wait_for_speech(first_reason.get_attribute("aria-label"),offset)
            else:
                offset = len(announcements())
                key("Tab")
                assert page.locator("#review-writing:focus").count() and page.input_value("#review-writing")=="My idea"
                if upper_physics_examples:
                    wait_for_speech(page.locator("label[for=review-writing]").inner_text(),offset)
            assert page.evaluate("studioReview.snapshot()")==supported
            print(course,message,flush=True)
        browser.close()
        raise SystemExit(0)

    if reflection:
        page.click("#welcome-skip")
        saved = dict(version=1,records={"england-ks1-mathematics/0":dict(gap=3,due=1)})
        page.evaluate("s=>studioReview.restore(s)",saved)
        page.locator("#review-list summary").focus()
        key("Return")
        tab("review-start")
        key("Return")
        wait_for_speech(page.inner_text("#review-prompt"))
        tab("review-first")
        key("space")
        pick("20p")
        tab("review-writing")
        sleep(1)
        draft = "I am looking for the amount I lack."
        subprocess.run(["xdotool","type","--delay","85",draft],check=True)
        assert page.input_value("#review-writing")==draft

        def hear_clue(selector,fragment):
            offset = len(announcements())
            reach(selector)
            if selector=="#review-reflect":
                wait_for_speech(page.inner_text(selector),offset)
            start = len(announcements())
            key("Return")
            page.locator("#review-clue:focus").wait_for(timeout=25000)
            message = page.inner_text("#review-clue")
            assert fragment in message,message
            wait_for_speech(message,start)
            print(message,flush=True)
            assert page.input_value("#review-writing")==draft
            assert page.evaluate("studioReview.snapshot()")==saved

        hear_clue("#review-explain button[type=submit]","check those words")
        if port:
            before = len(announcements())
            tab("review-suggest")
            wait_for_speech(page.inner_text("#review-local-note"),before)
            hear_clue("#review-suggest","Money still needed")
        assert page.inner_text("#review-reflect")==("Neither topic fits" if port else "Try another way")
        hear_clue("#review-reflect","first guess")
        assert page.inner_text("#review-reflect")=="Try with a partner"
        hear_clue("#review-reflect","helped them follow")
        key("Tab")
        assert page.locator("#review-writing:focus").count()
        start = len(announcements())
        tab("review-example")
        wait_for_speech(page.inner_text("#review-example"),start)
        key("Return")
        prompt = page.inner_text("#review-clue")
        assert "brings you to 7p" in prompt
        wait_for_speech(prompt,start)
        supported = page.evaluate("studioReview.snapshot()")
        assert supported["records"]["england-ks1-mathematics/0"]["gap"]==1
        start = len(announcements())
        pick("1p")
        message = page.inner_text("#review-clue")
        assert "take you to 6p" in message and "Now return" in message
        wait_for_speech(message,start)
        key("Tab")
        assert page.locator("#review-writing:focus").count() and page.input_value("#review-writing")==draft
        assert page.evaluate("studioReview.snapshot()")==supported
        print("Orca announced the different example and worked correction before returning to the draft.")
        browser.close()
        raise SystemExit(0)

    if evidence_reviews:
        import json
        page.click("#welcome-skip")
        courses = json.loads(Path("courses/pathways.json").read_text())
        total = 0
        def check_message(target,start,fragment):
            text = page.inner_text("#"+target)
            assert fragment in text and page.locator("#"+target+":focus").count(),(target,fragment,text)
            wait_for_speech(text,start)
            print(text,flush=True)
        def select(label):
            start = len(announcements())
            option = pick(label)
            wait_for_speech(option,start)
            print(option,flush=True)
            return start
        for course in courses:
            for index,lesson in enumerate(course["lessons"]):
                if not lesson.get("readingPassage"):
                    continue
                subject = course["id"]+"/"+str(index)+"/evidence"
                first = lesson["coach"]["reading"]["review"]
                for variant,card in enumerate([first,first["alternate"],first["extension"]]):
                    saved = dict(version=1,records={subject:dict(gap=3,due=1,variant=variant)})
                    page.evaluate("s=>studioReview.restore(s)",saved)
                    page.locator("#review-list summary").focus()
                    key("Return")
                    tab("review-start")
                    start = len(announcements())
                    key("Return")
                    check_message("review-prompt",start,card["prompt"])
                    if variant==0:
                        wrong = card["alternatives"][index%2]
                        start = select(wrong)
                        check_message("review-clue",start,card["choiceHints"][wrong])
                    start = select(card["answer"])
                    why = card["reasoning"]
                    check_message("review-step",start,why["prompt"])
                    if variant==1:
                        start = select(why["alternative"])
                        check_message("review-clue",start,why["probe"])
                    assert not page.inner_text("#review-feedback")
                    start = select(why["answer"])
                    check_message("review-feedback",start,card["explanation"])
                    record = page.evaluate("studioReview.snapshot()")["records"][subject]
                    assert record["gap"]==(7 if variant==2 else 1) and record.get("variant",0)==(variant+1)%3
                    tab("review-back")
                    wait_for_speech("Revisit this lesson",start)
                    total += 1
        assert total==18
        print("Orca announced 18 evidence reviews, including six quotation retries and six reasoning retries.")
        browser.close()
        raise SystemExit

    if delayed_quantities:
        import json
        page.click("#welcome-skip")
        courses = {c["id"]:c for c in json.loads(Path("courses/pathways.json").read_text())}
        for course, index in [("england-ks4-quadratics",2),("us-algebra1-growth",1)]:
            card = courses[course]["lessons"][index]["review"]["extension"]
            saved = dict(version=1,records={f"{course}/{index}":dict(gap=7,due=1,variant=2)})
            page.evaluate("s=>studioReview.restore(s)",saved)
            if not page.locator("#review-list").evaluate("el=>el.open"):
                page.locator("#review-list summary").focus()
                key("Return")
            tab("review-start")
            start = len(announcements())
            key("Return")
            wait_for_speech(card["prompt"],start)
            for choice, target in [
                (card["alternatives"][0],"#review-clue"),
                (card["answer"],"#review-step"),
                (card["reasoning"]["answer"],"#review-feedback"),
            ]:
                button = page.locator("#review-options button:enabled").get_by_text(choice,exact=True)
                position = button.get_attribute("data-number")
                start = len(announcements())
                reach(f"#review-options button[data-number=\"{position}\"]")
                label = button.get_attribute("aria-label")
                wait_for_speech(label,start)
                start = len(announcements())
                key("Return")
                wait_for_speech(page.inner_text(target),start)
                print(label,flush=True)
            assert "tomorrow" in page.inner_text("#review-feedback")
        print("Orca announced both delayed problems, their quantities, targeted clues and worked feedback.")
        browser.close()
        raise SystemExit

    if os.environ.get("PICTURE_REVIEW_ORCA") == "1":
        import json
        page.click("#welcome-skip")
        courses = json.loads(Path("courses/early-science.json").read_text())
        # The first orientation asks for the prediction first. The second
        # asks for its evidence first. Keep the key independent of the renderer.
        pairs = dict(stream=("Right","Down"),leaf=("Circle","Left"),sky=("Left","Tree"),
                     shade=("Circle","No corners"),roll=("Down","Right"),buzz=("Two hums","A gap"))
        def listen_now(text,offset):
            wait_for_speech(text,offset)
            print(text,flush=True)
        for course in courses:
            for i,lesson in enumerate(course["lessons"]):
                picture = lesson["picture"]
                scene = picture["scene"]
                variant = int(scene in ["sky","roll"])
                subject = "early/"+course["subject"]+"/"+str(i)
                saved = dict(version=1,records={subject:dict(gap=3,due=1,variant=variant)})
                page.evaluate("s=>studioReview.restore(s)",saved)
                page.locator("#review-list summary").focus()
                key("Return")
                tab("review-start")
                start = len(announcements())
                key("Return")
                for n,choice in enumerate(pairs[scene]):
                    prompt = picture["review"]["evidence"] if n!=variant else picture["ask"]
                    description = picture["second" if variant else "first"]
                    listen_now(description+" "+prompt,start)
                    if n==0:
                        other = next(t for t in page.locator("#review-options button").all_text_contents() if t!=choice)
                        start = len(announcements())
                        label = pick(other)
                        listen_now(label,start)
                        listen_now(page.inner_text("#review-clue"),start)
                    start = len(announcements())
                    label = pick(choice)
                    listen_now(label,start)
                result = page.inner_text("#review-feedback")
                assert picture["review"]["explain"] in result and "tomorrow" in result
                listen_now(result,start)
        print("Orca announced six picture reviews with their scene descriptions, choices, retries and explanations.")
        browser.close()
        raise SystemExit

    if os.environ.get("READING_ORCA") == "1":
        import json
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        courses = json.loads(Path("courses/pathways.json").read_text())
        for course in courses:
            if not course["lessons"][0].get("readingPassage"):
                continue
            page.select_option("#course-path",course["path"])
            page.select_option("#course-stage",label=course["year"])
            page.select_option("#course-subject","English")
            for i,lesson in enumerate(course["lessons"]):
                hunt = lesson["coach"]["reading"]["hunt"]
                page.locator("#course-steps button").nth(i).click()
                page.click("#course-discuss")
                start = len(announcements())
                tab("teacher-game")
                wait_for_speech("Find the evidence",start)
                def listen(expected,start):
                    message = page.inner_text("#tutor-answer")
                    assert expected in message, message
                    wait_for_speech(message,start)
                    print(message,flush=True)
                key("Return")
                listen(hunt["prompt"],start)
                for turn in [hunt,hunt["why"]]:
                    start = len(announcements())
                    pick(turn["alternative"])
                    wait_for_speech(turn["alternative"],start)
                    listen(turn["clue"],start)
                    start = len(announcements())
                    pick(turn["answer"])
                    wait_for_speech(turn["answer"],start)
                    listen(hunt["explain"] if turn is hunt["why"] else hunt["why"]["prompt"],start)
                key("Escape")
                assert page.evaluate("document.activeElement.id") == "course-discuss"
        print("Orca announced all six evidence activities, retries, reasons and explanations.")
        browser.close()
        raise SystemExit

    if os.environ.get("PICTURE_ORCA") == "1":
        import json
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        page.select_option("#course-stage","early")
        courses = json.loads(Path("courses/early-science.json").read_text())
        first = dict(stream=1,leaf=0,sky=1,shade=0,roll=0,buzz=1)
        def verify(phrase,start):
            wait_for_speech(phrase,start)
            print(phrase,flush=True)
            return announcements().index(phrase,start)+1
        for course in courses:
            page.select_option("#course-subject",course["subject"])
            for i,lesson in enumerate(course["lessons"]):
                picture = lesson["picture"]
                page.locator("#course-steps button").nth(i).click()
                page.focus("#picture-hear")
                sleep(.8)
                options = page.locator("#picture-options button")
                for turn,part in enumerate(["first","second"]):
                    start = len(announcements())
                    key("Return" if turn else "Tab")
                    assert page.evaluate("document.activeElement.id") == "picture-describe"
                    start = verify(picture["ask"]+" "+picture[part],start)
                    correct = first[picture["scene"]] ^ turn
                    if not correct:
                        key("Tab")
                    key("Tab")
                    start = verify(options.nth(1-correct).inner_text(),start)
                    key("Return")
                    start = verify(picture["hint"],start)
                    key("Tab" if correct else "shift+Tab")
                    start = verify(options.nth(correct).inner_text(),start)
                    key("Return")
                    start = verify(picture["explain"],start)
                    if not turn:
                        tab("picture-next")
                        verify("Next picture",start)
        print("Orca announced both starting scenes before choices, hints and explanations in all six activities.")
        browser.close()
        raise SystemExit

    if os.environ.get("SCIENCE_ORCA") == "1":
        page.click("#welcome-skip")
        page.click("a[href=\"#school-courses\"]:not([data-stage])")
        page.select_option("#course-path","england")
        page.select_option("#course-stage",label="Key Stage 3")
        page.select_option("#course-subject","Science")
        page.locator("#course-steps button").first.click()
        page.focus("#course-discuss")
        key("Return")
        def board(fragment):
            text = page.inner_text("#tutor-answer")
            assert fragment in text,text
            wait_for_speech(text)
            print(text)
        board("which month")
        pick("Investigate together")
        board("Moving a clock")
        pick("Test a prediction")
        board("Move sunrise")
        pick("Try the model")
        wait_for_speech("Move the ends of a day")
        key("Tab")
        assert page.locator("#teacher-science-lab select").first.evaluate("f=>f===document.activeElement")
        sleep(1.2)
        key("End")
        report = page.inner_text("#teacher-science-observation")
        assert "shorter" in report, report
        wait_for_speech(report)
        print(report)
        key("Tab")
        sleep(1.2)
        key("End")
        equal = page.inner_text("#teacher-science-observation")
        assert "equal" in equal, equal
        wait_for_speech(equal)
        print(equal)
        key("Tab")
        key("Tab")
        assert page.evaluate("document.activeElement.id") == "check-lab-setup"
        start = len(announcements())
        key("Return")
        note = page.inner_text("#setup-guidance")
        assert "widths" in note,note
        wait_for_speech(note,start)
        print(note)
        for step in range(14):
            key("shift+Tab")
            if page.evaluate("document.activeElement.innerText") == "An extra hour of daylight":
                break
        else:
            raise AssertionError("return from model")
        key("Return")
        board("Trace the morning")
        pick("The same daylight interval")
        board("both span eleven hours")
        pick("Teach it back")
        board("Cover the readings")
        pick("Test my reasoning")
        board("Try a different change")
        ask("It gains one hour because both times moved")
        board("Point to each sunrise mark")
        pick("Compare with the explanation")
        board("Seven to nineteen")
        pick("Teach it back")
        pick("See the explanation")
        pick("Back to the lesson question")
        key("Escape")
        sleep(1)
        assert page.evaluate("document.activeElement.id") == "course-discuss"
        browser.close()
        print("Orca read the prediction, both changes, retry, explanation and teach-back.")
        raise SystemExit(0)

    for control in ["welcome-skip","open-teacher-stage","teacher-game"]:
        tab(control)
        key("Return")
    question = page.inner_text("#tutor-answer")
    wait_for_speech(question)
    pick("Two")
    clue = page.inner_text("#tutor-answer")
    wait_for_speech(clue)
    assert "first pair" in clue
    tab("puzzle-why")
    key("Return")
    why = page.inner_text("#tutor-answer")
    wait_for_speech(why)
    assert "pause separates" in why
    tab("puzzle-why")
    key("Return")
    example = page.inner_text("#tutor-answer")
    wait_for_speech(example)
    assert "clap once" in example
    ask("9 x 4")
    reply = page.inner_text("#tutor-answer")
    wait_for_speech(reply)
    assert "36" in reply, reply
    sleep(1)
    key("Escape")
    assert page.is_hidden("#teacher-stage")
    assert page.evaluate("document.activeElement.id") == "open-teacher-stage"
    sleep(1)
    # Exercise a reviewed question via a synthetic local schedule.
    page.evaluate("""window.studioReview.restore({version:1,records:{"england-ks1-mathematics/0":{gap:3,due:1,variant:2}}})""")
    reach("#review-list summary")
    key("Return")
    tab("review-start")
    key("Return")
    prompt = page.inner_text("#review-prompt")
    wait_for_speech(prompt)
    assert "paintbrush" in prompt

    miss = pick("20p, 20p and 10p")
    hint = page.inner_text("#review-clue")
    wait_for_speech(hint)
    correct = pick("50p, 5p and 5p")
    reason = page.inner_text("#review-step")
    wait_for_speech(reason)
    method = pick("Fill the gap from 50p to 60p")
    feedback = page.inner_text("#review-feedback")
    wait_for_speech(feedback)
    assert "tomorrow" in feedback
    sleep(2)
    tab("review-back")
    key("Return")
    sleep(2)
    assert page.evaluate("document.activeElement.id") == "course-lesson-title"
    title = page.inner_text("#course-lesson-title")
    wait_for_speech(title)
    pick("20p and 10p")
    inline = page.inner_text("#coach-line")
    wait_for_speech(inline)
    pick("How big the coins look")
    retry = page.inner_text("#coach-line")
    wait_for_speech(retry)
    pick("Their values added together")
    worked = page.inner_text("#coach-line")
    wait_for_speech(worked)
    sleep(2)
    # Set up the course with Playwright, then operate the entire teacher
    # interaction with real keys on the isolated X display.
    page.select_option("#course-path","us")
    page.select_option("#course-stage",label="Grade 7")
    page.select_option("#course-subject","Computing")
    page.locator("#course-steps button").nth(1).click()
    page.focus("#course-claim")
    wait_for_speech("Check an AI claim")
    key("Return")

    def spoken_turn(fragment):
        sleep(.8)
        assert page.evaluate("document.activeElement.id") == "teacher-reply"
        text = page.inner_text("#tutor-answer")
        assert fragment in text, text
        wait_for_speech(text)
        return text

    claim = spoken_turn("same minute must be duplicates")
    evidence = "Check the event codes before dropping a row"
    pick(evidence)
    prediction = spoken_turn("delayed message")
    ask("two")
    probe = spoken_turn("Which detail links")
    wrong_reason = "The minute repeats"
    pick(wrong_reason)
    clue_again = spoken_turn("Compare the letters")
    pick(wrong_reason)
    smaller = spoken_turn("It logs R and S")
    assert "P occurs twice" not in smaller
    same_time = "Yes, the times match"
    pick(same_time)
    mini_hint = spoken_turn("A copy keeps its original code")
    pick(same_time)
    mini_rethink = spoken_turn("Pretend you press a copy button")
    ask("no")
    resumed = spoken_turn("R and S are different codes")
    assert "Which detail links" in resumed and "P occurs twice" not in resumed
    def repeat_turn(label, fragment):
        # A matching announcement from the first visit cannot prove a replay.
        start = len(announcements())
        pick(label)
        text = spoken_turn(fragment)
        wait_for_speech(text, start)
        assert "P occurs twice" not in text
        return text

    check_delay = repeat_turn(wrong_reason, "Which feature survives the delay?")
    compare = repeat_turn(wrong_reason, "Which one survives the test?")
    revisit = "Revisit the smaller example"
    repeated = repeat_turn(revisit, "It logs R and S")
    skip = "Return to my question"
    returned = repeat_turn(skip, "Which detail links")
    right_reason = "The event code repeats"
    pick(right_reason)
    solution = spoken_turn("P occurs twice")
    back = "Back to our discussion"
    pick(back)
    restored = spoken_turn("The log shows D")
    # Check unsolicited gesture chatter separately from a requested replay.
    tab("stage-replay")
    sleep(.8)
    automatic = announcements()
    gestures = re.compile(r"Maya (waves hello|waved hello|points to|invites you|nods in|listens while)")
    chatter = [line for line in automatic if gestures.match(line)]
    assert not chatter, chatter
    description = page.inner_text("#stage-description")
    assert gestures.match(description), description
    key("Return")
    wait_for_speech(description, len(automatic))
    assert page.inner_text("#stage-request") == description
    key("Escape")
    sleep(1)
    assert page.evaluate("document.activeElement.id") == "course-claim"
    browser.close()

output = announcements()
expected = ["Count with me",question,"Two",clue,"Why?",why,"Another example",example,
            "Ask Maya",reply,"Talk to Maya","Start review",prompt,miss,hint,correct,reason,
            method,feedback,"Revisit this lesson",title,"20p and 10p",inline,
            "How big the coins look",retry,"Their values added together",worked,
            "Check an AI claim",claim,evidence,prediction,"Ask Maya",probe,
            wrong_reason,clue_again,wrong_reason,smaller,same_time,mini_hint,same_time,mini_rethink,
            "Ask Maya",resumed,wrong_reason,check_delay,wrong_reason,compare,revisit,repeated,skip,returned,
            right_reason,solution,back,restored,"Replay gesture",description,"Check an AI claim"]
for message in expected:
    phrase = " ".join(message.split())
    assert phrase and phrase in output, ("Missing exact announcement",phrase,output[:8])
    output = output[output.index(phrase)+1:]
    print(phrase)
print("Orca announced all",len(expected),"checkpoints in order.")
PY
' 2>"$tmp/session.log"; then
  tail -20 "$tmp/session.log" >&2
  exit 1
fi
