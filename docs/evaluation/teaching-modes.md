# Lesson follow-ups and independent practice

The sample used eight synthetic follow-ups, one under each virtual teacher’s name. Seven were tied to first-year measurement and one to Grade 7 editorial evidence. Each teacher also received the same independent length hint request and the same request for a new problem. Qwen 2.5 1.5B ran locally in Ollama with cloud access disabled, model digest `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`.

In the baseline, seven lesson questions fell through to generated prose. One earlier response asked the learner to show a partner their method without addressing the gap between the tiles. A generated tile reply introduced a fifth tile. The crossing reply pulled in unrelated details from the selected editorial about shaded seats. One open-ended challenge volunteered its scaling solution after asking two practice questions. [Baseline transcripts](teaching-modes-baseline.jsonl)

| Sample | Lesson follow-ups | Independent length hints | Independent length challenges |
| --- | --- | --- | --- |
| `35b261c` | 1 written, 7 generated | 3 generated, 5 study prompts | 8 generated |
| Written follow-ups and challenge check | 8 written | 2 generated, 6 study prompts | 1 generated, 7 study prompts |
| Written length practice | 8 written | 8 written | 8 written |

Questions in the current lesson can use different wording and still reach a nearby worked inquiry. The matcher requires all cue groups for one topic and preserves the teacher’s response to the original activity or a submitted choice. It asks the learner to observe or test an idea. “Why?” can lead to a different example and the learner can return to their original method choices. The authored independent length route supports hints about equal units and offers a second unsolved practice task when the learner chooses to include their last exchange.

For other generated challenges, the server expects one short question at the end. It replaces overly long, truncated, multiple-question or explicitly answer-labelled replies with a study prompt. This is a format check. A single question can still contain a factual error or an unsolvable scenario. A paper-airplane practice request outside the written topic still reached the model in the final run. [Intermediate transcripts](teaching-modes-guard.jsonl) · [Final transcripts](teaching-modes-final.jsonl)

The table counts reply sources in a small unseeded sample. The written responses are shared across teacher personas, and the result does not measure general model accuracy or learning. The [offline browser check](../../tools/check-measurement-inquiries.py) uses separate phrasings and exercises the classroom and both extracted archives. It checks the follow-up, restores the original choices and verifies that discussion leaves the notebook schedule alone.

All 189 Node tests passed. Repeating the existing [synthetic microphone check](../../tools/check-first-science-voice.py) for both first-year maths courses preserved preview, explicit submission, the lesson follow-up and the return to the unfinished method question.

To repeat the API sample, set `OLLAMA_MODEL` to an installed local model and run `node tools/check-teaching-modes.mjs --general-control`.

## Eight approaches to the same question

**Show me another way** now selects an authored follow-up for the active teacher across 12 inquiries in seven lessons. The opening answer and eventual recap stay shared. For the question about overlapping tiles, Maya asks what will happen to the far end, Anika asks learners to compare the same tiles in two arrangements, and Alex asks them to shade the part that would be counted twice. Learners can return to the original question and answer choices after trying an approach.

The local Qwen sample asked all eight teachers the same unfamiliar question about overlapping tiles, then asked for another way. Each teacher returned a different written follow-up. A separate general question still reached the model. [Recorded API replies](teacher-approaches-live.jsonl)

Run `node tools/check-teaching-modes.mjs --teacher-approaches --general-control` with the same local model setup. [The offline browser check](../../tools/check-measurement-inquiries.py) also exercises all 96 teacher and inquiry combinations. It alternates a typed follow-up with the on-screen button and checks that learners return to the original choices with the review schedule intact.

All 191 Node tests passed, and both extracted downloads passed the browser check. Orca announced Alex’s sketch prompt and Anika’s comparison prompt and the original method question after return. The synthetic microphone test confirmed a spoken question for Anika and Maya, followed by each teacher’s authored approach.

These checks establish that each authored prompt reaches the learner in the tested scenarios. Independent evaluation is still needed to find which approaches children understand and use.

## Compare approaches in the same discussion

Each of the 12 inquiries can display the current teacher’s question beside a colleague’s question. **Compare with** names the next teacher and cycles through all seven colleagues. The learner can type the same command or use the button, then return to the explanation, keep asking about the idea, or go straight back to the original exercise. The active teacher, unfinished draft, and review schedule stay in place when using the buttons.

The source classroom and both extracted archives each passed the offline browser check across 672 comparisons. It alternates typed commands and button clicks, checks both attributed questions, and verifies that the original method choices and review schedule survive. A separate narrow-screen check uses keyboard focus and Enter with an unfinished draft. Orca announced both teachers’ prompts and the original exercise on return. All 191 Node tests passed.

Two tests used synthetic audio through the local microphone pipeline. The recogniser heard “Compare with Daniel” and the learner could review and send it. It misheard Maya’s name, so the test chose **Compare with Maya** from the offered replacements, reviewed the corrected draft, then sent it. Both tests kept the current explanation in place until submission. Speech recognition quality for children’s voices remains untested.

## Hear both teachers offline

The 12 inquiries now include 96 short recordings, one per teacher and inquiry. Each teacher introduces themselves and asks their own question. A single follow-up plays the active teacher’s recording. In a comparison the two recordings play in order and the board marks the line being read. Leaving the discussion stops playback.

A local transcription sample of all eight recordings for the cups-and-book inquiry recovered the sense of the eight questions. It confused a few names and words, including “Robin” and “Put”. This is a spot check. Independent listening for pronunciation, clarity and suitability for young learners remains open. The media inventory ties each packaged recording to its teacher, authored script and file digest.

FFmpeg decoded all 96 MP3s. The source page and both extracted ZIPs matched the two recording paths for all 672 comparisons. In each copy, Chromium played Alex and then Maya to completion, stopped playback on return to the exercise, and honoured **Read replies aloud**. A loopback test also played both voices through Web Audio using only the packaged files. The recordings add about 2.8 MB to each archive.

The [16 KB Android rehearsal](android/teacher-voices-c3ac225.md) later verified playback, cancellation and return to the method question in the two first-year maths courses. The [independent review pack](teacher-comparison-pilot.md) is prepared for a facilitator to test whether those prompts help with a new problem and a later problem. No participants have been contacted.

## When the local AI is busy or interrupted

In the earlier classroom, submitting a follow-up replaced the previous reply with a waiting message. An HTTP 429 response put the teacher panel into offline guidance. At `4f06bf2`, the board stays available during the wait. A busy response, a model error or **Stop** leaves the earlier reply and the current question in place. If the model is unavailable, **Reconnect local AI** checks availability. The learner chooses whether to press **Ask** again and whether to include the earlier exchange.

If a learner changes an experiment setting while waiting, **Return to my experiment** uses the latest settings and restores the former choice order. Leaving the classroom or switching notebooks cancels the request. A late response from that request cannot appear in the next lesson. [Recovery and privacy checks](tutor-recovery-4f06bf2.txt)

Orca initially moved back to the question field without announcing the busy message. Associating the message with that field made Orca read it when focus returned in each download.

Both exact browser downloads passed synthetic busy, failed, stopped and reconnect cases. The checks also covered keyboard use at 320 and 1280 CSS pixels, scoped axe scans, the generated-claim workflow and notebook isolation. On the spoken download, local Qwen 2.5 1.5B, with cloud access disabled, handled a typed detour from the science experiment. The test stopped a second question and resumed the experiment. A separate synthetic microphone trial went through local Whisper Tiny, editable confirmation and a separate **Ask** before the model received the one selected exchange. This evidence measures request handling and classroom recovery. Independent learners, the current native build and the accuracy of other generated replies still need separate evaluation. [Exact browser downloads](browser-rights-4f06bf2.json)

## When a generated reply reaches its output limit

At `dc3bc5a`, a controlled local endpoint returned “Your reasoning is correct because” and reported that it had reached its output limit. A selected lesson’s generated explanation and an independent reasoning check both showed that unfinished feedback. A matched written lesson check still used the authored follow-up.

At `19276ee`, the API returns an edit-and-retry prompt for an unfinished explanation or reasoning check. The earlier teacher reply, question, one-turn context choice and live experiment stay available. The learner chooses which part to ask about and presses **Ask** again. Completed replies and the authored paths still appeared in the controlled replay. Hint and new-problem modes kept their existing study prompts.

All 250 Node tests passed. Both exact browser downloads passed keyboard recovery. Orca read the output-limit message when focus returned to the retained question. An end-to-end check used the extracted spoken classroom and its local API, with a controlled upstream response. It recovered from the limit and handled a revised question after the learner opted out of sharing the prior exchange. These tests measure recovery from a known response condition. The Android rehearsal remains pinned to the earlier classroom. [Recovery check](../../tools/check-tutor-recovery.py) · [Android rehearsal](android/point-announcement-efac976.md)

| Browser download | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `5ef52226056be1d18fecf6776d7a98a51179c1e89124c1d6343a58c9899cac39` |
| `Spoken-Classroom.zip` | `d10a4d3e37194b181318f6a024a05ba3eefe5aec8ebd8a9c58129cb0e6871102` |

## Tentative replies in calculator practice

At `5de9233`, a question such as “22500 cm²?” or a tentative result such as “I think it is 22500 cm²” immediately revealed the worked area conversion. The exact check likewise accepted tentative forms of equivalent fractions and negative numbers.

At `1bbe454`, questions and unresolved choices keep the current problem, clue controls and editable result. A clue beside the result says what to check before making a choice. “Why?” offers a clue and **Show the working** opens the explanation. A definite answer in the requested unit or an equivalent fraction still gets checked. Using the clue leaves the saved review schedule unchanged.

All 250 Node tests passed. The two browser downloads reproduced byte for byte, kept all 2,232 MP3 recordings and passed keyboard recovery. Orca read the clue when focus returned to the result. In a loopback test of the exact spoken ZIP, a controlled transcription stayed editable and needed **Add to reply** and a separate **Ask**. The tentative reply kept the exercise open. A revised, explicit result opened the worked explanation. These checks cover the packaged interaction and a controlled transcript. Physical speech and learning outcomes remain open. [Keyboard check](../../tools/check-quantities.py)

| Browser download | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `afdf44dbd6b8327f107339ac4e7dfc4fbbb4211ae200430079e2db807ecb2436` |
| `Spoken-Classroom.zip` | `78f62831c08f2bc3508484369e88c182a4b6fa075b03d3415f0ab023efba65b0` |
