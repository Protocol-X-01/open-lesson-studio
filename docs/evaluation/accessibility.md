# Classroom access checks · 15 December 2026

The checks used Chromium 156.0.8078.129 on Linux, Playwright 1.66.0, Orca 51.2 and AT-SPI 2.62.2. The keyboard and screen reader exercises use a fresh profile with synthetic input. They require no saved notebook or model.

## Keyboard and automated checks

From the repository root, use a Python environment with Playwright and a Chromium executable on the path. The optional axe-core scan uses a local copy of the test library. It is absent from the classroom itself.

```sh
python3 tools/check-accessibility.py
npm install --prefix .git/qa/a11y --ignore-scripts --no-audit --no-fund axe-core@4.14.1
python3 tools/check-accessibility.py --axe .git/qa/a11y/node_modules/axe-core/axe.min.js
```

At 320 and 1280 CSS pixels, the keyboard test opens the classroom, tries an incorrect answer, types a calculation, returns to the teacher control, opens and dismisses the chooser, chooses a Year 2 lesson, checks a false equation, returns to the lesson, marks it complete and enables review. A separate simulated pending request checks that Stop is reachable and the question remains editable. The same keyboard checks passed using the extracted HTML from each archive via `--page`. The stage greeting initially failed the visible label check. It now uses the visible button text as its accessible name. Selecting a lesson moves focus to its heading. Escape closes the teacher view from a response. Text inputs, selectors and pending requests retain their own controls.

The axe-core run used the WCAG 2.0, 2.1 and 2.2 A and AA tags. No violations were reported in the welcome, lesson, teacher, puzzle, chooser, pathway, completed lesson and review states at either width. The checks do not establish conformance. Offscreen content, reading order and the usability of explanations still need human review.

## Screen reader

Run `bash tools/check-orca.sh` from the repository with Python and Playwright on the path, or set `PYTHON` to the interpreter path. This Linux check requires Xvfb, xauth, xfwm4, xdotool, dbus-run-session, AT-SPI, Orca and Chromium. It creates a private display, bus and home directory and checks the text Orca sends to speech output. The script removes the temporary logs. Audio playback quality is outside the scope of this check.

The initial run repeated the beginning of Maya’s question. Giving focus to a focusable reply group with the answer as its content removed the repetition. The test checks the question, the choice “Two”, the clue about the first pair, “Ask Maya”, the calculation and inverse, and the return to “Talk to Maya”. Orca can append “clickable” to a focusable reply. The test tolerates that suffix while comparing the whole spoken string.

The [Android rehearsal](android/README.md) exposed a second issue. Naming that group from the board heading hid the actual reply in the Android accessibility tree. Leaving the group unnamed exposed the full text and preserved the Orca result.

### Curriculum language

In the `49ff628` offline archive, Orca requested the first England circuit heading and the California thermal science heading. Chromium exposed `en-GB` and `en-US` respectively as AT-SPI text attributes. The browser checks also exercised language changes in guided work, teacher discussion, flashcards and all 174 review questions across three variants and seven response paths. Switching curricula preserved a selected Spanish card language. The Orca check captured speech requests with audio disabled. Physical Android speech and accent quality remain open for this revision.

### Follow-up questions and delayed review

At `30f3d9e`, Orca repeated the entire delayed clue and method prompt within their respective utterances. It also restarted the worked explanation after reading it through. The [selected speech output](orca-review.json) shows those three earlier utterances and 27 checkpoints from each updated archive. The feedback now receives focus as an unnamed group with the message as its content. The answer group still uses the question as its label, so tabbing into that group can repeat the question for context.

Run `bash tools/check-orca.sh /absolute/path/to/extracted.html` separately for each archive. The test now reads multiline utterances through the end of the speech text, including apostrophes, and normalises whitespace. It compares whole messages in order. It does not require silence between checkpoints. The earlier log parser dropped continuation lines in the new puzzle replies.

The two extracts passed. After Maya’s first clue the keyboard sequence asks why, requests another example, types a calculation and closes the teacher view. The test then supplies a synthetic due record for the third Year 2 coin review. It answers incorrectly, revises, selects a reason and uses Revisit this lesson. Orca announces the lesson heading. The learner then picks the right coin pair, tries an incorrect reason and corrects it. The test checks the explanation against the page and checks the order of the selected announcements. It does not measure pronunciation, listening time or comprehension.

Further checks should include a human screen reader user navigating the course library, longer replies and feedback with speech enabled, braille output, Android TalkBack on a physical device, high contrast, browser zoom and other browser and screen reader combinations.

## Board visibility after text entry

In the Android discussion rehearsal at bcb23ea the reply was readable but its speaker label could sit above the viewport. The screenshots were taken after scrolling. The 320 × 720 Chromium test in tools/check-methods.py reproduced a board top of approximately −48 CSS pixels with the input scrolled to the top. The updated client brings the board into view, starting at its heading when the board is taller than the visible viewport. All 27 discussion tasks passed the browser check alongside the 320 and 1280 keyboard journeys. The Android package report and screenshots predate the scroll change. Repeat with the Android keyboard and enlarged text on hardware.

## Enlarged classroom text

At a 320 CSS pixel viewport the earlier word-help board shrank to a 38 pixel column when the root font doubled. Its surrounding page widened to 525 pixels. The teacher now moves above the board in narrow columns. The reply gets 211 pixels in the same test. The header, teaching controls and teacher chooser wrap within the available width. The root font follows the browser default.

Run `python3 tools/check-text-size.py` with the same Chromium and Playwright setup. Use `--page` with an extracted classroom HTML file to check a ZIP. The test sets the root font to 16, 24 and 32 pixels at 320 × 740, 412 × 840 and 640 × 360. It checks the welcome dialog and teacher names, word help in the change problem, a return to 33p, and keyboard focus on leaving the stage. All nine combinations passed on the built page and both extracted classrooms. At double size all three classroom copies also passed checks for the method buttons and definitions in all 42 regional lessons at all three widths. For the 15 numerical tasks the script submits the expected answer, selects the wrong method and then corrects it. The check flags hidden overflow in both directions on the reply and choices. Replies now use the main page scroll so the final sentence does not require a second scroll inside the board.

This simulates a change in CSS text size. Actual operating system font scaling, browser zoom, screen reader navigation and text spacing can behave differently. The tests do not assess legibility for individual readers.

## Reading revision

Both extracted downloads from afc6216 passed the keyboard journey and the selected axe checks at widths of 320 and 1280 CSS pixels. In the California Grades 9–10 course the test opened the third lesson by keyboard, asked about independent reports, proposed three riders, revised to one student, selected the weaker method and corrected it. The reply regained visible focus after each answer and Escape returned focus to the course discussion button. No violations were reported in the scanned states. These checks do not test screen reader announcements.

Both downloads also passed `tools/check-notebook-privacy.py` in Chromium, including concurrent tabs, deletion, nickname reuse and checks for notes left in subsequent blank PDFs. The Android interruption and print callbacks in that script are simulations.

## Guided practice with Orca · 3b0e3ed

The [50 ordered checkpoints](orca-practice.json) cover the classroom and both downloaded HTML files extracted from the archives. They include Maya’s puzzle, a delayed coin review, the classroom explanation and the California bike counter. The listed utterances are the strings matched against Orca’s speech output log. Shuffled coin options are recorded per run. The log comparison checks ordered inclusion, so other speech may occur between these checkpoints.

The first run advanced past the opening puzzle without capturing its full question. The test now waits for the expected announcement before moving focus. It still fails if the text is missing or out of order. On all three subsequent runs, selecting the minute twice led to a smaller crossing problem. Orca reported the question, the two distinct clues, the return after typing “no”, and the original explanation after the corrected selection. Escape returned focus to the claim button. Automatic gesture chatter was absent and replay announced the requested gesture.

Run `PYTHON=/path/to/playwright/python bash tools/check-orca.sh /path/to/classroom.html` on Linux with Chromium, Orca, Xvfb, D-Bus, xfwm4 and xdotool. The script creates an isolated home and display. It uses actual keyboard events within the journey and sets up the course and review data programmatically. Host audio is disabled. The test checks intended speech, not pronunciation, comprehension, braille or Android TalkBack.

### Keeping practice answers in reach on phones · 15 December 2026

The [Android rehearsal](android/README.md) showed a partially visible Ask button after the second clue in California’s double-scan lesson. In offline Chromium with scroll anchoring disabled at 411 × 840 CSS pixels, the button ended at y=935. After adjusting the scroll position it ended at y=832. Across the 60 pathway method questions, all 60 second clues had room for the board through the Ask button. The whole region was visible in 27 cases on 030797a and 60 after the change. The updated page and HTML extracted from each downloadable archive passed.

Run `python3 tools/check-practice-viewport.py` with Playwright and Chromium. Use `--page PATH` for extracted HTML or `--measure` to report geometry on an older build. The double-scan journey also covers 393 × 780, 360 × 740, 320 × 640, 320 × 480 and 320 × 640 at 200% root text size. Where the content exceeds the screen, the board starts near the top and the learner can scroll. Focusing the field and reducing the viewport to 360 pixels high kept the field and Ask visible in all six cases. Tab and Enter submitted “no” and returned focus to the original evidence question.

The height change simulates space taken by a keyboard. The [Android follow-up](android/README.md#android-keyboard-and-talkback--58344ff) covers Gboard and TalkBack on an emulator. Physical phone testing remains open.

### Speaking and revisiting a solved example · 15 December 2026

In the England binary lesson and the California scanner discussion, a learner may want to go back without guessing an answer. The local reader now announces the available navigation request after the two choices. The microphone review distinguishes a request from an answer and offers the visible navigation control as a draft correction. Editing, restoring and adding the draft leave the question and schedule untouched. Ask sends the reply.

The [58 ordered Orca checkpoints and synthetic microphone logs](orca-requests.json) include the new question about the delayed scanner message, Maya’s comparison, an optional revisit and a return before choosing the repeated code. The keyboard check waits for each repeated question to appear again in the speech log. Run the Orca command above on the built page. The speech log records intended output with host sound disabled.

For the local microphone check, start the speech classroom on loopback and pass its port to the following commands. The first run feeds Chromium a generated binary answer. The second feeds it “Revisit the smaller example” both before the request is available and after solving the example and making two more mistakes. Only the latter preview offered the request. With the recognised wording restored, Add to reply kept the board unchanged. Ask reopened the example.

```sh
python3 tools/check-practice-mic.py --port "$PORT"
python3 tools/check-practice-mic.py --port "$PORT" --request
.lesson-speech/venv/bin/python tools/check-practice-speech.py --requests
python3 tools/check-practice-previews.py
```

The [40 generated transcripts](practice-requests.jsonl) cover four requests and a negation spoken by each of eight Kokoro voices and transcribed by local faster-whisper. In each choice order, all 32 positive drafts mapped to the intended action in the applicable state across 68 examples. All eight “Do not revisit” drafts remained unmatched. These are 40 synthetic samples replayed across contexts. The separate 136 answer drafts still had 112 intended matches and 24 unmatched. Replay passed on the built HTML and on the byte-identical pages extracted from both archives. Use `--page` on the preview check to select an extracted page.

No learner microphone, child speech, device loudspeaker, native Android screen reader or independent accessibility assessment was involved in these checks. The earlier TalkBack timing issues remain open.

## Secondary science board · 01413a4

Run `SCIENCE_ORCA=1 bash tools/check-orca.sh` with the Playwright Python interpreter in `PYTHON`. Pass an extracted classroom page as the first argument to test a download. Playwright opens the course, then synthetic keyboard input operates the teacher, changes both times, revises a prediction, opens the teach-back and returns focus to the lesson button on Escape.

The main page and both extracted downloads produced the same [verified text](science-orca.txt). Orca logged a ten-hour interval when sunrise alone moved later and an eleven-hour interval after sunset moved too. The first attempt had no speech events before the test advanced. Another attempt reached the selector before focus mode had settled and left its value unchanged. The harness now allows more startup time and pauses after entering each selector. These are screen reader log checks with audio output isolated. They do not establish human listening quality or Android TalkBack performance.

`python3 tools/check-science-inquiry.py --axe /path/to/axe.min.js` also checked the six prediction boards and their six open models in offline Chromium at 320 × 640 on the main page. No violations were reported for the selected WCAG 2.0, 2.1 and 2.2 A and AA tags.

## Discard unsaved work · 16 December 2026

In My notebook & printing, **Discard unsaved work** asks for confirmation
and reopens the latest saved place in this tab. To start fresh in the shared
notebook, choose **Clear saved place** first, then **Discard unsaved work**.
Other tabs can still display work. Close them before handing over the device.
Anyone using the same browser profile can reopen saved notebooks.

The offline Chromium checks use synthetic learners and a simulated shared
origin. Run `tools/check-notebook-privacy.py --page PATH` and
`tools/check-notebook-history.py --page PATH` on each extracted classroom page.
The named notebook check cancels once, then confirms and checks the saved
record byte for byte, the restored answer and the cleared print sheet.
The shared check returns through browser history, clears the saved copy,
opts into review, asks for a teacher clue and drafts a question. After discard,
the answer, reply, draft and review opt-in must be empty or off. A separate
learner's unsaved answer must survive. These checks cover browser state only.
Physical Android, screen reader use of the confirmation and existing print
jobs require separate checks.

Both scripts passed on both extracted pages. The package checks verified
895 files in Spoken Classroom and 850 in Open Lesson Studio offline.
All 170 Node tests passed.

### Confirmation with Orca and a delayed teacher reply · 5a63532

Both extracted pages passed the native Chromium confirmation check. Run
`DISCARD_ORCA=1 bash tools/check-orca.sh PATH` with the Python dependencies
installed. The isolated desktop uses keyboard Find to reach Discard unsaved
work. Orca requested the full consequence and the OK button, returned to
Discard unsaved work after Escape, repeated the warning when reopened and
requested the welcome dialog after Enter. An initial exploratory run reached
the temporary profile's keyring prompt. The test uses Chromium's basic
password store inside a new temporary profile with no credentials.

Both pages also passed the delayed-response check in
`tools/check-notebook-privacy.py`. A simulated local tutor holds a decoded
response across discard. The old request's abort signal fires. While a
second learner question is pending, resolving the old response leaves the
new request active. Only the new response appears. This checks the browser
callback and visible state. It does not demonstrate cancellation of inference
inside a model process or deletion of external logs.

## Hearing two possible transcripts · 16 December 2026

On `8988b5c` the first transcript for the synthetic “Ten pennies” reply was “10 Panels”. Orca reported two possibilities but focus landed on **Hear my answer** and Tab moved directly to **Add to my reply**, past the alternative. The maths microphone also gave the instructions for science questions.

When two readings are available, the classroom now focuses their comparison before the draft and confirmation controls. A separate **Hear both wordings** button plays the original readings in order when the local voice is available. Editing the draft does not change which readings are compared. The maths prompt asks for a number with an optional unit.

Run `STEP_CORRECTION_ORCA=1 CORRECTION_PORT=PORT bash tools/check-orca.sh index.html` with a running local speech server and PYTHON pointing to the Playwright interpreter. The isolated Orca and Chromium test used synthetic Daniel audio and verified the following.

- Orca announced “First wording. 10 Panels. Second wording. Ten pennies.” Tab reached the comparison playback button. Two speech requests contained those readings in order. Playback completed without changing the draft.
- The screen reader announced “Ten pennies.” after replacement, “10 Panels” after undo and “Ten pennies.” after reselecting. No action filled the reply until the learner confirmed. Confirmation cleared the comparison, replacement controls and draft, leaving the original calculation untouched.
- The separate submit action led to feedback about exchanging pennies for a ten. The supported review schedule stayed unchanged.

The [worked review browser check](../../tools/check-worked-review.py) with `--port PORT --listening-only` simulated a missing playback pack via the speech status endpoint. Recognition still used the installed local model. At 320 CSS pixels, both the penny and cube recordings offered editable alternatives. Tab moved from the comparison into the draft and then to the replacement with no hidden playback stop. The [computing check](../../tools/check-prediction-voice.py) with `--compare` also passed for the two readings of “The code P is repeated.”

This checks keyboard focus, Orca output logs and browser playback with synthetic input on Linux. It cannot establish human listening comprehension, TalkBack behaviour or the accuracy of children's speech recognition.

## Grade 8 function tables · 16 December 2026

The [secondary maths check](secondary-algebra.md#screen-reader-and-narrow-layout) covers reading inputs, outputs and units in three California Grade 8 tables, then correcting a method choice with Orca. It also documents the narrow-layout scan of both offline packages.

## Guided feedback in the primary science courses

In the earlier classroom, a wrong choice moved focus straight to another button. Orca announced that button and missed the clue. Focus now moves to the feedback after a wrong choice, a hint request, or **Why doesn’t that work?**. Tab reaches the remaining choices. **Read this step aloud** reads the original question, any clue, and the available choices. During the reason check it reads the current prompt and choices, then reads the final feedback after the learner answers.

In an isolated offline Chromium session, Orca logged the first misconception clue, the reason check and its correction, the new problem, the teacher’s targeted clue, and the review explanation in both primary science courses. The keyboard route returned from the teacher to the transfer button and advanced from a completed review to the alternate question on the next due day in the same tab. The test captured requested speech with host sound isolated.

The [keyboard regression](../../tools/check-accessibility.py) checked visible feedback focus at widths of 320 and 1280 CSS pixels. The [device voice regression](../../tools/check-device-voice.py) checked the read-aloud text and locale, including hints, wrong choices, and method feedback. Both exact [browser downloads](primary-life-science-pilot.md#accessibility-update) passed the offline curriculum and voice regressions. Human listening and Android TalkBack checks remain open for this revision.
