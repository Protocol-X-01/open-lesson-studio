# Primary reading checks · 15 December 2026

Open School courses → English in [the offline classroom](../../index.html). England Year 2 follows Kit’s lantern through a parade. California Grade 2 uses instructions and notices from a rolling library. The [coverage map](../coverage.md) links the six lessons to individual expectations and describes what remains to teach.

In each lesson, open the teacher, ask for a clue and return from the new problem. The teacher now keeps the reading passage alongside the question and the first clue. Previously the dialog obscured the passage. The original reset assertion expected only the question. It now checks the exact passage and question for these readings and retains the previous expectation elsewhere.

## Local evidence

- All 112 Node tests passed. The catalogue checked 1,547 links. The media inventory checked 846 lesson recordings.
- Both extracted archives contained the same HTML as the local build. Chromium started all six new recordings from each extraction. All 72 regional lessons passed the retry, correction, reset and width checks in each archive.
- The first-reason check found zero early reveals in the 72 tested course and teacher routes. All 306 scheduled cards passed 2,142 review paths, including the 18 new readings. Teacher review checked timing after corrections, opt-out, delayed questions and erasure.
- Keyboard and phone viewport checks passed. Short screens and enlarged text can require scrolling to the reply field.

## Repeat locally

Use Chromium and Python with Playwright installed. Run from the repository root after building.

```sh
node --test test.mjs ./*.test.mjs
node tools/build-catalog.mjs --check
node tools/media-index.mjs
python3 tools/spoken_package.py --both --check
for check in first-reasons explain-first teacher-review practice-previews practice-viewport; do
  python3 "tools/check-$check.py" || exit 1
done
out=$(mktemp -d)
for package in Open-Lesson-Studio-offline Spoken-Classroom; do
  unzip -q "examples/$package.zip" -d "$out/$package" || exit 1
  page=$(find "$out/$package" -name '*.html' -print -quit)
  cmp index.html "$page" && python3 tools/check-pathways.py --page "$page" || exit 1
done
```

Playback start does not establish pronunciation quality. These browser checks do not measure comprehension, speech recognition or Android accessibility. Ask an educator to review the distractors and invite families to try a fresh passage after a delay once evaluation is authorised. Record whether learners can point to supporting words and explain a different example independently.

## Read together · 15 December 2026

At df89978 the offline lesson dialogue returned no specific response for any of the 12 opening questions in [the reading cases](primary-dialogue.json). Each row gives two ways to open a conversation, a misconception and an observation. These are authored examples. They measure behaviour on known phrases and do not estimate performance on unseen speech.

The updated classroom supports both questions and a **Read together** button for each passage. Chromium checked 18 paths from the opening through a different explanation, a misconception, a revised observation and two reasoning choices. An unknown offline utterance can return to the current clue without counting as an answer. The six browser checks for this use invented syllables. With Qwen 2.5 1.5B available through local Ollama, only the 12 primary and six secondary opening questions reached the tutor endpoint. The follow-ups used the active prompt in the browser. Run `python3 tools/check-pathways.py --reading-port 4179` with the model-enabled classroom listening on that port. The HTTP check requires an available model. Without one, requests stay in the browser and the endpoint count assertion fails.

Two additional questions reached the local model directly before the evidence checks were added.

| Lesson and question | Problem observed | Current response |
| --- | --- | --- |
| The last lantern · Does the story say that the boy fixed the boat in the end? | The model first said the text did not say, then guessed that a torn paper boat was only paper and the boy probably did not fix it. | The story stops at the offer. Invite the reader to invent a clearly labelled ending. |
| A note for new readers · What if I want to keep my book for a whole month? | The model promised a month after a single stamp. | The offer covers one extra week. Ask the helper about further renewals. |

Replaying both through the local tutor returned authored lesson replies. Each has a second explanation. These rules cover selected word combinations. Other phrasings may still reach the model and need independent checking. A new instruction asks the model to identify missing passage evidence. Its impact on unseen questions remains unmeasured.

### Synthetic speech

Generate fresh transcripts with `.lesson-speech/venv/bin/python tools/check-practice-speech.py --primary-reading`. The [24 recorded transcripts](primary-speech.jsonl) use eight synthetic voices and local speech recognition. The dialogue test replays the recognised text. Initially the recogniser wrote “break” for “brake” in a question about recess. Both spellings now lead to the same comparison in that lesson. **22 of 24** reached the intended response. “The Ribbon Torre” and “Disboats come back.” remained unmatched. No sample was counted as evidence for the opposite reply. This measures scripted audio and dialogue routing only. It does not exercise a physical microphone or establish how well children are understood.

The updated Node suite passed 115 tests. The earlier 112 count above describes the initial reading build.

## Find the evidence · 15 December 2026

The [Android rehearsal](android/README.md#read-together-on-android--15-december-2026) showed a counting shortcut during reading. The browser classroom and both rebuilt ZIPs now offer an activity for the current lesson. The general teacher stage retains each teacher’s personal puzzle. The Android rehearsal at d359a47 predates these changes.

In six primary passages the learner selects one of two real quotations and then chooses what it establishes. Each teacher introduces a different way to approach the search. Hints and retries keep the answers in place. A second request for help changes the clue. The teacher gives the explanation on request or after both steps. These side questions do not schedule review. The reading gesture now refers to the words on the board. A mistaken observation gets the retry gesture.

### Local checks

- Offline Chromium at 320 pixels exercised all eight teachers across six passages, including both decisions, negations, two levels of help, replay, the worked explanation, return from a new passage and an unchanged review schedule. The other 66 regional lesson shortcuts opened their new problem or investigation. The same checks passed after extracting each ZIP.
- Orca on Linux with Chromium and keyboard input announced the [questions, corrections and explanations](reading-orca.txt) for all six readings with Maya. The script waits for each announcement before advancing. The separate keyboard test passed at 320 and 1280 pixels. The local axe scan found no violations in the tested states. Two earlier tests were updated to visit the optional explanation checkbox and select Mathematics explicitly after visiting English.
- The [first synthetic set](reading-hunts.jsonl) matched 24 of 24 spoken choices in browser preview after revising short phrases and handling punctuation and two word breaks. The [same phrases with different voices](reading-rotation.jsonl) matched 22 of 24. “A DOSKEY.” and “Here, the sea below.” remained unmatched. Neither set selected an opposite answer. These are transcript replays with eight synthetic voices. Physical microphones, children’s speech and Android TalkBack need separate checks.
- All 115 Node tests passed. These checks establish software behaviour only. Independent comprehension and retention have not been measured.

Use a Python environment with Playwright and Chromium for the browser tests. The Orca check uses an isolated X display and D-Bus session. Set PYTHON to the absolute path of the Playwright interpreter. The last two commands require the local speech models and print fresh synthetic transcripts.

```sh
python3 tools/check-reading-hunts.py
python3 tools/check-accessibility.py --axe /path/to/axe.min.js
READING_ORCA=1 PYTHON="$(command -v python3)" bash tools/check-orca.sh
.lesson-speech/venv/bin/python tools/check-practice-speech.py --reading-hunts
.lesson-speech/venv/bin/python tools/check-practice-speech.py --reading-rotation
```

### Asking about a choice before committing

At d6e66da the offline browser check failed at Maya’s first quotation. “What about ‘At dusk’?” (tested with double quotation marks) produced no request in the reply preview. The classroom now recognises questions such as “What about the first one?” and “Could it be along the seafront?” while Find the evidence is on screen. The teacher asks whether two parades could follow the same route at different times. The learner can reconsider either choice without submitting it. Immediately after a rejected answer, “Why?” or “Why not?” explores that choice. “Explain the evidence” still opens the full explanation.

Each of the 12 decisions has two authored prompts. The [offline Chromium check](../../tools/check-reading-hunts.py) exercised both prompts with each teacher (192 question previews per build), including stable choice positions, no early worked explanation, no assumed rejection after a discussion, and unchanged review records. It passed on index.html and both extracted ZIPs. All 116 Node tests and the catalogue check passed.

The preview checks use text. They do not measure how well a microphone recognises new questions. Two earlier rotated transcripts still fail to match safely. The [Android reading runs](android/README.md#talkback-reading-evidence) cover the earlier activity at 744884b. Discussion prompts still need Android, listening and independent classroom checks.

### Short questions through the local microphone flow

At 5e512ad the [baseline](reading-mic-before.jsonl) recognised three of eight questions as requests for discussion. “What about the seafront?” was transcribed as “What about the sea front?” and did not match “along the seafront”. The [repeat run](reading-mic-after.jsonl) recognised eight of eight with identical transcripts. The five improvements came from interpreting short references to the current choices. This is a regression set used to develop the change. It cannot establish general speech accuracy.

The [microphone test](../../tools/check-reading-mic.py) feeds each of eight synthetic teacher voices into Chromium’s simulated microphone at 320 pixels, one question per teacher. Six questions cover the six passages. Two follow a rejected reason. The local speech pack transcribes each recording. The repeat run also checked both question correction buttons, restoring the original transcript, moving it into the question field and pressing Ask separately. Each teacher then gave the expected prompt with the same two choices and no worked explanation.

To repeat with the local voice pack installed, run `node serve.mjs` and then `python3 tools/check-reading-mic.py --port 4173` with Playwright, Chromium and FFmpeg available. Use the port printed by the server. The test uses temporary synthetic recordings. It does not exercise a physical microphone, children's voices or Android.

The offline checks also covered all 50 short references with all eight teachers. A short reference alone, a negated reference and a question naming both choices did not select an answer or request discussion in these cases. The checks passed on the built page and both unpacked downloads. The two unmatched rotated answer transcripts remain unmatched. All 116 Node tests and 1,547 catalogue link checks passed.

### Giving the quotation and the reason together

At e733e51, “At dusk because every beach is dark all day” triggered a generic choice clarification. The teacher now acknowledges the quotation and challenges the claim about beaches. A further “Why?” gives a clue before the worked explanation. An unfamiliar reason leads to a request to say it another way. The teacher checks a whole reason against phrases written for that question. This cannot judge arbitrary explanations.

In five readings, a matching quotation and supporting explanation can complete both steps together. In the final California reading, explaining why Friday is a day to visit still leaves a question about the length of “another week”. Each phrase has its own set of reasons. The activity does not change review records.

The offline [browser check](../../tools/check-reading-hunts.py) ran all eight teachers across six readings in the built page and both extracted downloads. Cases included a plausible reason attached to the wrong words, a conflicting reason, a negated reason, revision, an ambiguous choice and a supported explanation. All 116 Node tests and the catalogue link checks passed. The two previously unmatched rotated transcripts remain unresolved.

The [two simulated microphone cases](reading-reason-mic.jsonl) covered Daniel accepting the room tag explanation and Maya questioning the duration claim about Friday. Both runs checked changing the selected quote while retaining the reason, undo, confirmation and the subsequent teacher response. Repeat with the local voice server and `python3 tools/check-reading-mic.py --port 4173 --reasons`. The tests use synthetic speech and do not demonstrate physical microphone accuracy, Android behaviour or learning outcomes.

### Optional local questions for unfamiliar reasons

In Find the evidence, give a reason in the second step that the lesson cannot match. With a configured model, **Ask local AI about my reason** sends the current activity identifier and up to 360 characters of that reason to the local server. No model request for the reason runs before this choice. The same option appears for an unfamiliar explanation after a recognised quotation, except where the next question switches to a different phrase. The learner can always continue with the two choices or a written clue.

The model suggests which of two topics to explore. The server reverses the topics and checks agreement before returning a topic. An uncertain first response skips the second request. Only the classroom's own questions appear. The suggestion cannot select an answer, mark work or schedule review. A model could still suggest an irrelevant question. When uncertain, unavailable or cancelled, the teacher offers a written clue.

#### Local evaluation on 15 December 2026

The model was Qwen2.5 1.5B in Ollama with cloud access disabled, digest `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`. In the records A and B identify the two discussion topics in course order. X means neither topic was selected.

- The [first classifier](reading-focus-first.jsonl) matched 10/18 expected labels with a single pass over answer text. Five unrelated sentences were assigned a topic. Authored topic descriptions, examples and order checks brought the [development set](reading-focus-final.jsonl) to 18/18.
- The [fresh set](reading-focus-fresh.jsonl) matched 13/18. Seven of twelve relevant explanations received the intended question. The other five and all six unrelated responses received a clue. In particular the model missed both explanations about the cart. These are synthetic examples written during development, without independent evaluation.
- [Chromium with a real model](../../tools/check-reading-focus.py) passed on the working server and the extracted Spoken Classroom server. The script checked opt-in, submitted fields, both prompts and an unrelated response with Maya. It then simulated a service error and delayed response to test cancellation. The original choices stayed available and review data was unchanged.
- All 118 Node tests passed. The catalogue and both archives verified. The offline checks still passed for all eight teachers and six readings on the built page and both extracted downloads. The two previously reported rotated transcripts were still unmatched.

With local Ollama running and `OLLAMA_MODEL` set, run `node tools/check-reading-model.mjs` and repeat with `--fresh`. Each command prints expected and observed labels for comparison. Start `node serve.mjs` with the same configuration and run `python3 tools/check-reading-focus.py --port 4173` using the actual server port. Physical speech, Android and learning outcomes were outside these checks.

### Trying the same skill in a different passage

At 41ce1fe the button after a successful evidence search opened the lesson’s broader exercise. For instance, the task after identifying the time clue at dusk asked about the order of events. **Try the same skill** now offers a second passage first. The fox at dawn turns the fading light question around. The California garden walk asks for duration after a library notice asked for a day. **Try a new passage** still opens the broader exercise. The [coverage map](../coverage.md) lists the new questions separately.

The teacher tracks support for finding words and explaining them separately during the pair of activities. A hint, correction or discussion on a step leads to a strategy for that step in the new passage. Reading the worked explanation before attempting either step gives support on both. Without these events the next passage opens without a strategy. The two choices remain available in every route. The result describes support shown, without inferring mastery. Leaving clears the immediate guidance. The original check left delayed review unchanged. The separate scheduling described below supersedes that behaviour. There is one additional passage per lesson, so revisits can repeat material. The optional local model topic picker stays on the first passage because its topics belong to that text.

The [offline check](../../tools/check-reading-hunts.py) exercised 192 routes per build across eight teachers, six passage pairs and four support histories. It also checked 48 combined quotations and reasons, answer order after retries, alternate clues and an unchanged review schedule. The page and both unpacked ZIPs passed. All 118 Node tests passed and the catalogue verified 1,547 links.

During the first simulated microphone run “30 minutes” failed to match “thirty minutes”. The classroom now accepts that exact duration. In the [final run](reading-follow-up-mic.jsonl) Maya’s duration matched directly. Daniel’s “At dawn” came through as “Adorn” and was left unmatched. The test explicitly selected “At dawn”, kept the rest of the spoken reason, and confirmed the edited draft before submission. Both reached the intended explanation. Repeat using `python3 tools/check-reading-mic.py --port 4173 --follow-up` with the voice server running. These two synthetic cases do not measure recognition in children or on physical devices. The two earlier rotated voice mismatches also remain unresolved.

## Hearing the options before correcting a draft

The two misses in the [voice rotation](reading-rotation.jsonl) remain unmatched. With classroom speech enabled, each reading choice has its own playback button. The teacher reads exactly the words on that button’s neighbouring choice. Both choices have the same controls, in board order. Listening leaves the draft and the teacher’s question alone.

In the [Chromium run](reading-corrections.jsonl), synthetic microphone input produced “And dusky.” and “Here the sea below.” Both remained unselected. The test then put each earlier missed transcript into the editor, played both options with the selected local voice, interrupted a replay, edited the choice by keyboard, restored the original and confirmed the edit again. Only after **Add to reply** and **Ask** did Robin ask for evidence of darkness and Maya give a clue about making a beat.

Repeat with the local voice server running using `python3 tools/check-reading-mic.py --port 4173 --corrections`. This tests recovery at a 320 CSS pixel viewport. It does not measure recognition improvement, how intelligible the voices are to children, or physical device accessibility.

## Asking about a quotation and a reason together

At `0774b04` the offline test stopped on “Is it At dusk because it gets dark at dusk?” The preview had no discussion request. The learner got the general invitation to ask for a clue. Correcting a misheard quotation could also replace the whole question with a definite choice.

The teacher now asks the learner to imagine the drawing at dawn. A conflicting reason can lead to a different prompt. For instance, Maya asks whether pointing at Friday on a calendar tells you how long you can keep a book. Both options stay in place. The discussion counts as help with choosing evidence. A learner can still answer independently on the next step. Recognition uses the passage’s two choices and authored reasons. An unfamiliar reason can prompt discussion of the quotation without any evaluation of the reason.

Run `python3 tools/check-reading-hunts.py --page path/to/extracted.html` against each download. Across eight teachers and twelve passages, each run tested 384 supported questions and 192 negated or ambiguous questions. The latter prompted clarification. The checks also compared a subsequent definite answer with and without discussion, and checked that discussion alone left the review schedule unchanged.

With the voice classroom running, use `python3 tools/check-reading-mic.py --port 4173 --discussion`. In the [synthetic run](reading-discussion.jsonl) only one of two questions went directly to the intended discussion preview. Robin heard “a dusk”. Both transcripts stayed ungraded. The check replaced the quotation, restored the actual transcript and confirmed the edited question before submission. A separate editor case checked a question mark immediately before “Because”. No physical microphone or learner was involved.

## Delayed checks for finding evidence

At `7d9b677`, finishing both passages scheduled no review. The broader lesson review can test a different skill. For example, the goose story asks about sequence, whereas the first lantern search asks about light. The six evidence activities now have [separate rotations](../coverage.md) of three new passages each. Each question asks for exact words, then a reason. Each distractor has its own clue. A mistaken reason prompts a further question before the explanation.

Only completing the second passage with review enabled creates or shortens an entry. The first interval is one day after support on that passage or three days independently. A strategy shown because of earlier help counts as support. A worked retry remains supported. Repeating the activity cannot postpone a due review. The existing notebook stores the lesson key with an evidence suffix, date, interval and rotation. No recording, draft or teacher name is needed.

- [Reading activity check](../../tools/check-reading-hunts.py) tested eight teachers across both paths. It checked the timing after independent answers, hints, corrections, worked examples and discussions.
- [Notebook check](../../tools/check-evidence-review.py) used a fixed clock and an offline 320 pixel Chromium window. It checked opt-out, two separate entries for one lesson, switching notebooks with a draft open, explicit saving, reloads, visits on days 1, 4 and 11, and erasure. Both checks passed on each extracted archive using `--page` with its HTML file.
- [Review checks](../../tools/check-reviews.py) exercised seven outcomes on each of 324 written questions in the built classroom, including the 18 added here. Device voice text used a test double. The Node checks cover 1,022 reason wordings, including the displayed choices, across all subjects.

This tests routing and timing with scripted responses. It cannot show whether learners retain a skill. Three texts per activity can repeat. Physical devices, independent accessibility testing and educator and family evaluation of these questions remain open.

## Distinguishing spoken questions from choices during delayed review

In the [baseline at 1232710](evidence-mic-before.jsonl), the local recogniser returned “At First Light” for “At first light?” The preview presented this as a choice. Even editing a question mark back in left confirmation enabled. The plan stayed untouched because submission still required confirmation.

In the [retest](evidence-mic-after.jsonl) both questions stayed unselected. Daniel’s “I choose the first one” previewed the first visible choice. The options shuffle, so positions differ between runs. The preview identifies the option without assessing it. Each evidence review also lets the learner hear the available options separately, edit the draft by choosing one and undo that edit. Only confirmation sends the choice. The “I’m not sure” explanation request still works at the reason step. This rule applies to spoken choices, leaving free explanation drafts editable.

- With the local speech server running, use `python3 tools/check-evidence-mic.py --port 4173`. Chromium used synthetic teacher voices as microphone input. The check also exercised playback, editing, restoring and confirming on a 320 pixel viewport. In the logs, `heard` and `preview` describe the recogniser output. The `enabled` map is a separate set of draft edits.
- Run `python3 tools/check-review-questions.py --page path/to/extracted.html` for each download. This calls the draft input listener directly while recording is unavailable. Across 324 written cards and both stages per card it left 9,948 ambiguous or uncommitted inputs unselected and previewed 2,058 explicit selections. Six displayed options are questions in their own right. Saying “I choose” before the exact question distinguishes those from a learner asking it.
- Only the 18 evidence cards require explicit choice wording for bare statements and positions. Other reviews can still interpret a statement as a choice if the recogniser loses the question mark. All require confirmation. These tests cannot establish how children phrase questions or how well a physical microphone captures them.

## Guessing from the size and position of a quotation

The [baseline at ade3749](evidence-cues-before.jsonl) and [revised passages at c5c1ced](evidence-cues-after.jsonl) use the 18 additional evidence questions, separate from the 72 broader English review questions. The test ranks choices by character or word count, sharing points equally across ties. It also measures the order in which the three quoted phrases appear in the passage, regardless of how their buttons are shuffled.

| Fixed rule across 18 passages | Before | After |
| --- | ---: | ---: |
| Pick the quotation appearing second in the passage | 11 | 6 |
| Pick the quotation with most characters | 10 | 5 |
| Pick the quotation with the middle character count | 6 | 8 |
| Pick the reason with most characters | 13 | 9 |
| Pick the reason with most words | 11.5 | 9 |

In each region three correct quotations occur first, three second and three last. For example, the sock story now starts with the pair and gives a location afterwards. The fact that Mo put on one sock still does not tell you how many she found. The answer key stayed the same in every passage. A residual cue remains for quotations with the middle character count. The check covers these fixed rules only. A learner might combine cues or recognise a familiar sentence on a later rotation.

Run `python3 tools/check-review-cues.py --evidence` or supply an earlier `courses/pathways.json` with `--pathways`. The regression in `review.test.mjs` requires equal counts for the three passage positions and flags any fixed length rank above five points in either nine-card region. These are editorial checks. They do not measure learner performance.

## Screen reader checks on the revised passages

With Chromium offline on Linux, Orca announced all 18 evidence review prompts in each extracted download. The [offline classroom trace](evidence-orca-Open-Lesson-Studio.txt) and [spoken classroom trace](evidence-orca-index.txt) record the selected option labels, six incorrect quotations and their clues, six mistaken reasons and their follow-up questions, and six first-attempt completions. Each run checked the explanations, focus, next interval, rotation and announcement of the return control. The harness supplied the due dates, focused the review summary and then sent keyboard events. It waited for Orca’s speech output at each checkpoint. It did not test navigation to the summary from the top of the page.

With the local speech server, a separate [correction trace](evidence-orca-mic.txt) starts with a synthetic “At first light?” transcribed without punctuation. Orca announced the unmatched preview. The test played two different choices and verified each playback request against the displayed label. It selected the first, restored the draft, selected the second and confirmed by keyboard. The schedule stayed unchanged while the learner was still choosing. The reason prompt received focus. The trace includes test milestones and matched preview text, not a complete transcript of the screen reader.

To repeat, set `PYTHON` to a Python interpreter with Playwright and run these one at a time in a Linux environment with Chromium, Orca, Xvfb, D-Bus, xfwm4 and xdotool. Set `PORT` to the local speech server port for the last run.

```sh
EVIDENCE_REVIEW_ORCA=1 bash tools/check-orca.sh /path/to/Open-Lesson-Studio.html
EVIDENCE_REVIEW_ORCA=1 bash tools/check-orca.sh /path/to/index.html
EVIDENCE_CORRECTION_ORCA=1 CORRECTION_PORT="$PORT" bash tools/check-orca.sh
```

An initial simultaneous run hit Orca’s single-reader check. Early runs also encountered a changed test script and a mismatch between an intermediate archive and the revised source. The completed tests used sequential runs and verified both extracted HTML files byte for byte against the final classroom. These are software speech-output checks with audio output isolated. They do not establish intelligibility, assistive technology usability with learners, TalkBack behaviour or physical microphone accuracy.
