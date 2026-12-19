# Talking through unfamiliar maths explanations · 16 December 2026

At 041541b, “The little numbers after the dots are still eight” received only a request to rephrase. Now the clock teacher asks what the digits after the dots tell you. A short “minutes” reply prompts a comparison between the two displays. The learner can change the topic, keep editing or compare the worked reasons. The first two prompts are different. After both questions, another mention invites the learner to practise on a different example.

The 12 primary maths lessons in the England and California paths each have two discussion topics shared by their three review variants. Each topic has two questions. A word or phrase can select a question but cannot confirm a claim, mark an error or change a date. The existing whole-statement check still decides whether an explanation matches. The separate **Ask for a clue** action still records support.

## Local model checks

If the offline matcher cannot pick one topic, the learner can choose either topic directly. On the loopback server an available model provides a separate opt-in suggestion for drafts up to 360 characters. The browser sends the lesson identifier and current draft only after the learner selects that action. The server compares two fixed topic descriptions with the draft in both orders. It returns a topic identifier only on agreement. The app displays authored questions and never grades from the model result.

The [synthetic cases](../../../tools/check-review-model.mjs) ran against local Qwen2.5 1.5B Q4_K_M (digest 65ec06548149) with cloud access disabled in Ollama. Each row covers 24 topic examples and 12 unrelated statements. A and B refer to the order of topics in the course file. X means no suggestion. For the combined checks the script uses the offline cue first, then always requests a model suggestion for unresolved inputs. In the classroom that second step is optional.

| Run | Intended topic | Other topic | Declined relevant | Suggested on unrelated |
| --- | ---: | ---: | ---: | ---: |
| [Model development](review-topics.jsonl) | 9 | 0 | 15 | 0 |
| [Model on second set](review-topics-fresh.jsonl) | 8 | 2 | 14 | 0 |
| [Offline then model on second set after edits](review-topics-combined.jsonl) | 22 | 0 | 2 | 0 |
| [Combined on third set before narrowing cues](review-topics-transfer-before.jsonl) | 19 | 0 | 5 | 3 |
| [Combined on third set after narrowing cues](review-topics-transfer.jsonl) | 19 | 0 | 5 | 1 |

The second set exposed a mix-up between combining prices and checking a budget, and another between counting backwards and crossing the hour. The edited offline cues handled 21 examples and the model added one. On the third set, “change my shoes” suggested money and “across the river” suggested time. Narrowing those cues removed both errors, but also lost a valid match for “fit seven across”. The final run matched 18 relevant examples offline and one through the model. “I made my bed” still produced an unrelated question about a layer of cubes through the model. A learner can select a different topic. The sets informed the edits. These measurements do not establish general accuracy or learning.

With the local model configured, repeat the current runs from the repository root.

```sh
node tools/check-review-model.mjs
node tools/check-review-model.mjs --fresh
node tools/check-review-model.mjs --fresh --combined
node tools/check-review-model.mjs --transfer --combined
```

## Earlier classroom checks

The [browser check](../../../tools/check-review-discussion.py) covers 36 cards in both topic directions. Each path checks two consecutive turns, a manual switch, no premature credit, draft retention and completion after a recognised statement. Pass `--page PATH` for an extracted HTML page or `--port PORT` for the separately started voice classroom. The server from the extracted spoken ZIP returned the coin question after explicit consent. Held responses tested interruption by stopping, editing, switching notebooks, showing the reasons or selecting a topic. None replaced the new state.

The keyboard journeys at 320 and 1280 pixels included switching between the two clock topics. Axe found no violations in the states scanned. Real speech, screen reader experience, physical devices and independent review remain unverified for these turns. The Android rehearsal at 461d632 predates this work.

All 125 Node tests passed. Both archives passed the package checks. The built page and each extracted copy passed 72 discussion paths, 3,672 explanation paths and the seven ordinary review outcomes across 306 written cards.

## Learner choice and reflection · 16 December 2026

After bf0ecff, the learner sees a proposed topic and chooses either topic or **Neither topic fits** before a model suggestion can lead to a question. Across written reviews, each of the eight teachers offers a different way to rethink an unrecognised explanation and an optional **Try with a partner** prompt. The learner can work alone throughout. These prompts leave the draft and review date intact and award no credit.

In the loopback browser check, Qwen suggested **Money still needed** for “I am looking for the amount I lack.” The coin question appeared after selection. For “I made my bed” the model still suggested **A single layer**. Declining it led to Maya’s reflection prompt. Playback completed for both individual and partner prompts without reading the draft or rejected topic. Stopping, editing, switching notebooks, comparing reasons, reflecting and choosing manually prevented delayed suggestions from taking over. This change gives learners control over model errors. Model accuracy remains an open issue.

All 125 Node tests and both archive checks passed. The built page and each extracted archive passed 3,978 explanation paths across 306 cards, seven ordinary outcomes per card and 72 two-turn topic paths. The teacher check exercised all 16 reflection prompts. Keyboard checks included both reflection steps at 320 and 1280 pixels. Axe found no violations in the states scanned.

The Android rehearsal at 461d632 predates these changes. Real learner speech, screen reader use, physical Android behaviour and independent educational outcomes remain unverified for this interaction.

## Screen reader check · 16 December 2026

On classroom b9d6bc1, Orca 51.2 and Chromium 156.0.8078.129 ran under Xvfb with a temporary profile. The [keyboard test](../../../tools/check-orca.sh) sets up one synthetic due review, places focus on the review list and uses keyboard input from there. It checks the screen reader’s recorded speech output before moving on.

For Maya’s England KS1 money question, the test chose 20p and typed “I am looking for the amount I lack.” On loopback, Orca announced the notice about sending a draft to this computer before the test requested a suggestion from Qwen2.5 1.5B. Orca announced the proposed topic **Money still needed**, **Neither topic fits**, the individual question, **Try with a partner** and the partner question. One overlapping test session lost its reader at startup. Running separately passed. The harness now detects an early reader exit during startup.

Both extracted downloads matched the built HTML byte for byte. With the browser offline, Orca announced **Try another way**, the individual prompt, **Try with a partner** and the partner prompt in each. In all three paths, Tab returned to the reason field after the partner question. The draft and schedule stayed unchanged. This covers one teacher and one review with synthetic input. Audible output, learner experience, Android TalkBack and other screen readers remain untested for these turns.

To repeat, activate a Python environment with Playwright and run each session separately. The second command needs the classroom server and the tested model on loopback. Set PORT to the classroom port. Another model may decline or suggest a different topic.

```sh
REFLECTION_ORCA=1 PYTHON="$(command -v python3)" bash tools/check-orca.sh /path/to/extracted/classroom.html
REFLECTION_ORCA=1 REFLECTION_PORT="${PORT:?Set the classroom port}" PYTHON="$(command -v python3)" bash tools/check-orca.sh
```

## Practising before revising · 16 December 2026

At c0d011b the third selection returned to the first question. At 73e9f06 each of the 12 primary maths lessons offered one guided example shared across its three cards. England covers coins, change, budgets, clock reading, elapsed time and connections. California covers choosing a tool, measurement units, differences in length, rows, layers and joined solids. Starting an example records support once and sets a one-day interval. The teacher responds to the chosen answer or a request for help, works the example and returns to the private draft with the original reasoning prompt. The practice example can recur and provides no independent evidence of mastery.

- All 125 Node tests and both package checks passed. On the built page and each extracted download, Chromium passed 180 example paths across 36 cards, 3,978 existing explanation paths, 72 three-turn topic paths and seven ordinary outcomes per written card. The five example paths cover a correct choice, a misconception, asking for help, resetting the notebook and using an example after a guided correction. Scripted speech checks isolated the example from the original question and draft.
- In the [microphone test](../../../tools/check-review-mic.py), a synthetic recording went through local transcription. The test checked the matched option, edited the transcript, previewed uncertainty and explicitly confirmed the incorrect concert time. The response explained why the minute hand would move and restored the draft. In the loopback discussion run with Qwen2.5 1.5B, a deliberately held topic response could not overwrite a new example.
- At 320 and 1280 pixels keyboard navigation reached the stack example, explanation and draft. Axe reported no violations in the scanned states. REFLECTION_ORCA=1 on the built page checked the spoken button label, the coin example, correction and keyboard return to the draft.
- The Android rehearsal at 402b772 predates these examples. Physical hardware, real learner speech, independent teaching review and learning effects remain unverified.

## Matching examples to each problem · 16 December 2026

At 73e9f06 a learner finding a start time worked through an elapsed-time example. A learner finding water depth practised counting cubes in a stack. Those are related skills but the operations differ. Each of the 36 review cards now selects its own example. This replaces the shared example described above.

| Lesson | First example | Second example | Third example |
| --- | --- | --- | --- |
| Coin twins | Complete a total | Find a pair of coins | Check a purse |
| Change from a pound | Find change | Recover the price | Correct a shortfall |
| Can we afford it? | Find money left | Find money needed | Replace an item |
| Choose a tool | Span a ribbon | Find a board that fits | Select the shortest suitable tape |
| Same path, different numbers | Convert yards to feet | Convert feet to yards | Count foot tiles |
| Compare two shoots | Find growth | Recover the longer length | Compare after equal growth |
| Read the board | Convert to 12-hour time | Convert an afternoon time | Convert just after midnight |
| Cross the hour | Find elapsed time | Count back to the start | Cross midnight |
| Make a connection | Allow walking time | Meet a deadline | Include a delay |
| Count one layer | Find the row count | Find the row size | Remove a row and one cube |
| Stack the layers | Find volume | Find layer count | Find water depth |
| Join two cartons | Combine volumes | Find a missing part | Join matching faces |

The [build check](../../../library-data.mjs) rejects repeated example prompts within a lesson and complete review answers, prompts, reasons or worked explanations appearing as whole token sequences in its examples. This caught incidental matches such as “4 rows” in another question. Changing those quantities avoids priming a later answer. The check cannot detect equivalent paraphrases or prove that feedback is pedagogically appropriate.

The [regression tests](../../../review.test.mjs) check 36 distinct prompts, expected results and deliberately invalid examples. All 127 Node tests and both package checks passed. Each of the built page and two extracted archives passed 180 guided paths, 3,978 explanation paths, 72 three-turn discussions and the ordinary review suite. The keyboard check exercised the three stack problems at 320 and 1280 pixels. Axe found no violations in the states scanned.

The loopback microphone test used a synthetic “I choose option two” recording with local transcription for each clock variant. It checked the active practice prompt, edited the transcript to select a specific distractor, confirmed the choice and verified feedback, draft restoration and schedule stability. This does not measure recognition of spoken clock times. Independent learners, educator review, screen readers on the new variants and the updated Android package still need testing.

## Saying the time in a review · 16 December 2026

The previous concert test said “I choose option two”. At cc96fa4, the classroom missed most complete spoken times because compact transcripts such as “1637” did not match the displayed “16:37”. The updated preview accepts full spoken forms and compact clock readings in England KS2 maths reviews and their guided examples. The learner still needs to confirm the highlighted option. When the choices use am or pm, missing that part leaves the choice open. The classroom never infers the intended answer from which one is correct.

[Microphone check](../../../tools/check-clock-mic.py) results count the intended option before editing, including when the speaker chose a distractor. The final column counts incomplete times left unselected.

| Synthetic recording set | Complete choices previewed as intended | Incomplete times left open |
| --- | ---: | ---: |
| [Daniel at cc96fa4](clock-before.jsonl) | 1/8 | 2/2 |
| [Daniel after first edit](clock-after.jsonl) | 7/8 | 2/2 |
| [Maya on new times](clock-fresh.jsonl) | 5/7 | 1/1 |
| [Maya after second edit](clock-tuned.jsonl) | 7/7 | 1/1 |
| [Daniel after second edit](clock-final.jsonl) | 7/8 | 2/2 |
| [Anika on additional times after both edits](clock-transfer.jsonl) | 4/4 | 1/1 |

Daniel and Maya informed the edits. Maya’s “949” and “9 O 8 A. M.” now preview the displayed 09:49 and 9:08 am. Daniel’s “9 OAPM” still needs an edit because the transcript lost the eight. No incorrect preview occurred in these runs. The three final sets include 18 intended previews out of 19 complete answers and four abstentions on four incomplete answers. The third set alone was held back from both edits.

Reproduce on the voice server with local synthesis and transcription available, Playwright, Chromium and ffmpeg. Set PORT to the loopback classroom port. The script generates temporary recordings and feeds them to Chromium’s simulated microphone. The JSON lines record the raw preview before the script exercises negative and mixed replies, edits, confirmation or cancellation. For a baseline with an older classroom use the current script with `--measure-only`. The historical intermediate runs are recorded above.

```sh
python3 tools/check-clock-mic.py --port "$PORT"
python3 tools/check-clock-mic.py --port "$PORT" --fresh
python3 tools/check-clock-mic.py --port "$PORT" --transfer
```

All 129 Node tests passed, including matching the 45 displayed time and duration options across the three lessons. Both archives verified. The built classroom and each extracted copy passed 3,978 explanation paths, 180 example paths, 72 discussions and the ordinary review checks offline. Those offline checks did not run speech recognition. Synthetic speech cannot establish how well the classroom understands children, accents or background noise. Physical devices and independent evaluation remain open.

## Spoken measurements and correcting a choice · 16 December 2026

At a6dd651 the classroom matched a literal “54 cubic inches” transcript, but “A four foot tape” failed to select “4-foot tape”. California primary reviews now match number words, tool descriptions and the displayed units. A wrong unit that belongs to a displayed distractor can still be chosen. A bare quantity or incompatible unit cannot silently become a volume. All review choice dialogues now offer the enabled choices in their original order as reversible transcript edits. Confirming is separate. Written reason drafts keep their own controls.

The [measurement check](../../../tools/check-measurement-mic.py) uses the [same microphone procedure](../../../tools/review_choice_mic.py) as the clock check. The counts below use the transcript before any edits. A target is the intended option even if it is a distractor.

| Synthetic recording set | Intended previews | Missing or incompatible units left open | Wrong previews |
| --- | ---: | ---: | ---: |
| [Daniel before edits](measure-before.jsonl) | 6/8 | 2/2 | 0 |
| [Daniel after edits](measure-after.jsonl) | 7/8 | 2/2 | 0 |
| [Anika on additional measurements](measure-fresh.jsonl) | 5/7 | 1/1 | 0 |

The recogniser produced “For Rose”, “The 6 tiles, eh?” and “38 Cubs of”. All three needed correction. The test selected each replacement by keyboard, checked the preview and unchanged schedule, restored the original draft and explicitly confirmed the intended choice or cancelled. A separate [clock run](measure-clock.jsonl) used the same correction controls. The [picture check](../../../tools/check-picture-review-mic.py) corrected both turns and the interval advanced once. The [interruption check](../../../tools/check-review-mic.py) verified unavailable options, a failed retake, detached buttons and a notebook reset.

Run with the local voice server and the dependencies above. Use the current test with `--measure-only` for a pre-change server.

```sh
python3 tools/check-measurement-mic.py --port "$PORT"
python3 tools/check-measurement-mic.py --port "$PORT" --fresh
python3 tools/check-clock-mic.py --port "$PORT" --transfer
python3 tools/check-picture-review-mic.py --port "$PORT"
python3 tools/check-review-mic.py --port "$PORT"
```

All 130 Node tests passed, including text matching for 90 displayed California choices. The suite caught a difference between “two hundred forty” and “two hundred and forty”, both now accepted. The built page and both verified offline archives passed 3,978 explanation paths, 180 example paths, 72 discussions and the ordinary review checks. Local speech checks used synthetic audio on loopback. Real learner speech, screen reader use of the new correction controls and the updated Android build remain unverified.

## Screen reader correction and undo · 16 December 2026

At b46e358 Orca announced “54 square inches” on the button but only the option number in the draft after selecting it. Describing the draft with the live preview sometimes produced the previous “No clear match” message. Deferring focus by two animation frames still reproduced the error. The classroom now focuses the preview itself after a spoken review choice, replacement or undo. Tab leads to the draft. A free-form spoken reason keeps its own editing flow.

Three [consecutive runs](correction-orca.txt) against the extracted Spoken Classroom used the existing local speech models, synthetic “Fifty-four inches” audio, Chromium, Orca and keyboard input on a virtual display. Each run checked for the complete current announcement and rejected contradictory previews. The first recording had no matching option. Selecting square inches, restoring the transcript and choosing cubic inches left the schedule unchanged. Only explicit confirmation opened the reasoning step. Closing the dialogue cleared the draft and replacement controls.

To repeat, start the voice classroom on loopback with local speech configured. Set PORT to its port and use a Python environment with Playwright. The [Orca test](../../../tools/check-orca.sh) uses ffmpeg and the Linux virtual display setup from the other reader checks.

```sh
CORRECTION_ORCA=1 CORRECTION_PORT="${PORT:?Set the classroom port}" PYTHON="$(command -v python3)" bash tools/check-orca.sh
```

Both archives verified and their HTML matched the built classroom. All 130 Node tests, the microphone review checks and the five additional clock cases passed. This checks Orca speech output logs. Listening with actual learners, other screen readers and Android TalkBack remain open.

## New questions during review · 16 December 2026

The [earlier browser run](../science-review-browser.txt) linked a sundial question to two clock shifts and “I made my bed” to cube layers. These were two different failures.

- In the [new browser run](sundial-browser.txt), the sundial question opened an optional, authored investigation. It sent no draft to the classifier. This bypasses the earlier model error. The model itself can still make that mistake. Other questions marked with a question mark or starting with common question words also bypass automatic topic selection. The learner can still choose a topic where available. The heuristic may miss unpunctuated questions or suppress a useful suggestion for a statement.
- A trial with another unrelated example in the model prompt still misclassified the bed sentence. We discarded that change. Describing the base and height explicitly in terms of cubes led local Qwen 2.5 1.5B to abstain. On the [transfer replay](cube-transfer.jsonl) 19/24 intended topics matched and all 12 unrelated sentences were declined, compared with 11/12 before. The [other replay](cube-fresh.jsonl) held at 22/24 and 12/12. These are reused fixtures for the cue and model functions. They bypass the browser question handling. Run `node tools/check-review-model.mjs --combined` with `--transfer` or `--fresh`.

The offline investigation asks for a prediction before showing choices. It distinguishes moving a light source from measuring time and tests whether the same clock reading can go with different shadow marks. Both paths have a second problem, a reasoning check and eight teacher-specific hints. Declining leaves the schedule unchanged. Opening an explanation counts as support once, even when a learner returns to it. Edits and notebook changes dismiss the investigation.

### Checks

- `tools/check-review-discussion.py --page PATH` exercised all eight science conversations, both sundial branches and 144 maths and science topic paths in the generated classroom and both unpacked downloads. The two archives passed verification. Each edition passed 3,978 explanation paths across 306 cards and 450 examples. All 140 Node tests passed.
- `tools/check-accessibility.py --axe PATH` passed keyboard checks at 320 and 1280 pixels. Axe reported no violations in scanned states. [Orca output](sundial-orca.txt) covers the support notice, explanation, prediction, hint and correction in Chromium. Run `SUNDIAL_ORCA=1 bash tools/check-orca.sh` with the Playwright Python environment.
- [Synthetic microphone results](sundial-mic.txt) cover Daniel, Maya and Robin in Chromium. Two transcripts worked directly. Daniel's sample was heard as “Sunday or”. An automated edit before confirmation demonstrated the manual recovery path. Repeat with `tools/check-explain-first-mic.py --port PORT --sundial --voice NAME` against the local speech server. Only the transcription request left the browser during each exercise.

No children or independent educators participated. These observations establish neither comprehension nor microphone accuracy with real learners. Physical Android and TalkBack testing remain open.

## Asking follow-up questions during review · 16 December 2026

In the [5db1b53 browser check](reply-before.txt) a learner opened the sundial investigation during a clock review. Typing “What about moonlight?” in the only text box closed the investigation. Submitting returned a hint about the long hand. The only speech control targeted the clock reasoning.

There are now separate controls for the review reason and the investigation. A learner can start with **Ask a science question** without replacing a partial explanation. The first explanation requires an explicit choice. Further exchanges stay within the same supported review. Leaving the investigation discards the science reply and restores the reason. A complete question can change the subject. Short follow-ups use the current teacher message. Unrecognised wording stays editable. These conversations use the eight authored offline science topics. They cannot answer arbitrary questions.

### Evidence

- The generated classroom and both unpacked downloads passed `tools/check-review-discussion.py --page PATH`. We followed the moonlight question through a mistaken prediction, a correction and a change to lamp shadows. “East?”, “East or West” and “not east” remained ungraded. Selecting each teacher mid-investigation produced eight distinct hints for the same problem. All three editions also passed 144 discussion paths and `tools/check-explain-first.py` with 3,978 paths across 306 cards and 450 examples each. Both ZIP checks and 140 Node tests passed.
- The keyboard journey covered a recognised question and recovery from unfamiliar wording at widths of 320 and 1280 pixels. Axe reported no violations in the states scanned. [Orca output](reply-orca.txt) includes the spoken question, hint and correction about moonlight. Use `SUNDIAL_ORCA=1 bash tools/check-orca.sh` with Playwright installed.
- [Local speech](reply-mic.txt) used synthetic audio through Chromium’s test microphone. Run `python3 tools/check-inquiry-mic.py --port PORT --voice Maya --playback` on the local speech classroom. Repeat with Daniel and Robin without the playback flag. The same phrase was repeated to exercise adding, replacing and resetting at confirmation. Each voice produced a usable transcript for this one phrase. The transcript only entered the conversation after confirmation and a separate submission. Playback requests contained the teacher message and follow-up buttons. Neither private draft appeared in them.
- The [loopback browser run](reply-browser.txt) tested real local Qwen topic suggestions separately from the offline science replies. Holding a subsequent suggestion request and releasing a simulated answer after switching to science left the new reply and the original draft intact.
- The [Android rehearsal](../android/README.md#sundial-and-review-discussions--64ebfd1--16-december-2026) predates the separate conversation field. This evidence covers browser behaviour. Real learner speech, human accessibility checks, independent teaching review and Android acceptance of this change remain open.

## Scale drawings and rates · 16 December 2026

Six existing lessons now offer a separate worked example and two discussion topics on each of their 18 review cards. England’s KS3 questions cover length, choosing a scale and area. California’s Grade 7 questions cover fractional rates, proportional relationships and percentage changes. This takes guided examples from 30 to 36 of the 102 lessons with written reviews. The [coverage map](../../coverage.md) still lists 72 regional mappings.

### What the teacher understood

On the [authored phrases](scale-rate-phrases.json), offline cues selected the intended topic for 30 of 36 paraphrases. Local Qwen2.5 1.5B selected four more and abstained on two, about the start of a race and leaving a tip. The combined route abstained on all 18 unrelated controls. The learner chooses the topic. A suggestion gives no credit. See [per-case results](scale-rate-focus.jsonl). Run `OLLAMA_MODEL=qwen2.5:1.5b node tools/check-review-model.mjs --scale-rate --combined` with local Ollama. The model digest was `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`.

Chromium’s test microphone used six synthetic Maya utterances. [Before](scale-rate-mic-before.jsonl), three British measurements had no preview when the recogniser used American spelling. [After](scale-rate-mic-after.jsonl), all six choices previewed as spoken, including two deliberate distractors. Each required confirmation. Run `python3 tools/check-scale-rate-mic.py --port PORT` on the speech classroom. The test also checks replacement, transcript recovery and rejection of negated or ambiguous choices.

### Local checks

- 142 Node tests passed. The keyboard journey at 320 and 1280 pixels covered both courses. Axe found no violations in the scanned states.
- The generated page and both freshly unpacked ZIPs each passed 180 discussion topics, 3,978 review paths across 306 cards and 540 worked-example paths. Run `tools/check-review-discussion.py`, `tools/check-explain-first.py` and `tools/check-science-review-cycle.py --scale-rate` with `--page PATH`. All six lessons scheduled intervals of one, three and seven days on simulated days 1, 2 and 5.
- The phrases and answers were authored together. These checks measure routing and scheduling. Real learner speech, retention, independent educator and family evaluation, assistive technology and Android acceptance of this revision remain open. The earlier [Android rehearsal](../android/README.md) predates this change. [Google Play](../../../store/play/console-guide.md) account verification is owner-confirmed. App testing and production access remain unconfirmed.

## Asking for simpler words · 16 December 2026

On 006482e, sending “I don’t understand” through the offline science guide immediately after each of eight opening explanations produced zero matches. The updated guide recognises the request on all eight. The teacher offers **Say it simply** after an explanation and **More detail** to return to it. All eight teachers share these authored explanations. Personalised coaching remains available during evidence questions.

- The new test in `review.test.mjs` checks 53 distinct pairs of explanations. These cover eight introductions, three short follow-ups and three stages for each of 14 investigations. The test checks a return to the exact full text, access to the same next questions and refusal to treat a position such as “first” as a fresh answer. It caught a missing link from the simpler sundial text to the lamp question. All 42 prediction, evidence and reasoning prompts gave a hint for “Say it simply” and kept the solution separate. The full Node suite passed 143 tests.
- The generated classroom and both unpacked ZIPs passed `tools/check-science-turns.py` and `tools/check-review-discussion.py` with `--page PATH`. The first exercises 12 investigations in the study guide and each teacher view. The second follows the simpler sundial explanation into moonlight, an incorrect prediction, a correction, a simpler explanation of the Moon’s movement and a switch to torchlight. The original draft and supported review date survived.
- The keyboard journey switched to simpler words, restored the full explanation, switched again and asked about moonlight at 320 and 1280 pixels. Axe found no violations in the scanned states. Human assistive technology checks remain open.
- Run `python3 tools/check-inquiry-mic.py --port PORT --simple --playback` in the local voice classroom. [Chromium test microphone output](simple-mic.txt) records three repeats of one synthetic Maya phrase. The check covers playback of the opening explanation and buttons, exclusion of unsent drafts, explicit confirmation, replacement, separate submission and reset. No transcript edit was needed.

This is a bounded offline vocabulary. It does not measure comprehension, open-ended speech accuracy or the suitability of the wording for a particular reading age. Independent learner and educator review, physical microphone tests and Android acceptance remain open.

## Asking for help and recovering an unclear reply · 16 December 2026

The [seven authored help requests](help-requests.jsonl) produced no recognised action on f4e77f5 in either of two contexts. Each row records Maya’s request classification first after the sundial introduction and then during the moonlight prediction. All seven now trigger a simpler version of the introduction and a clue during the prediction. These are fixed offline rules. The same examples informed their design.

- In `review.test.mjs`, each phrase produced the simpler text for all 53 full explanations and the same hint as “Say it simply” at 42 active prompts. The negative controls include “I am not sure, maybe east” and “Can you help me with gravity?”. The 143 Node tests passed.
- The generated classroom and both unpacked archives passed `tools/check-science-turns.py` and `tools/check-review-discussion.py` with `--page PATH`. A first run showed that an ambiguous answer could look like a request to repeat the choices. The corrected review tells the learner when it cannot match a reply, keeps the words editable and offers both choices in order. A repeated hint gets its own message. Neither case changes the saved review interval.
- [Orca announcements](help-orca.txt) came from the unpacked offline classroom in Chromium with networking disabled. Run `SUNDIAL_ORCA=1 bash tools/check-orca.sh PATH` with Playwright installed. Orca announced the question and recovery note together, so the check compares that entire utterance. The keyboard journey included “Maybe both”, editing it to “I am unsure about this”, a clue, correction, both explanation versions and returning to the original draft. Separate keyboard checks passed at widths of 320 and 1280 pixels. Axe reported no violations in the scanned states.
- [Voice check](help-mic.txt) used `python3 tools/check-inquiry-mic.py --port PORT --help-me --playback`. The local voice service received the teacher text, recovery guidance and buttons for playback. The two private drafts stayed out of those requests. The synthetic Maya sample was repeated to test confirmation, replacement, submission and reset.

These tests exercise recognition and navigation. Independent screen reader users, children speaking into physical microphones and TalkBack on the current Android build remain untested.

## Sampling, medians and linear models · 16 December 2026

The six existing England KS4 and California high school maths lessons gained 18 separate worked examples, 36 discussion topics with follow-up questions and 24 additional ways to express a sound or mistaken reason. All 24 regional maths lessons now offer separate practice across three review versions. This brings the [guided total](../../coverage.md) to 42 of the 102 lessons with written reviews. The regional mapping count remains 72. Drawing and evaluating an actual sample, comparing two distributions, fitting a trend line, exponential models, nonlinear rates and general elimination still need further work.

### Topic selection

Each set contains 36 paraphrases and 18 unrelated controls. These are authored regression cases used during tuning. The challenge set was written after the first expansion exposed how readily a keyword can suggest the wrong topic. Its initial run used those expanded rules. None of the sets is an independent estimate of classroom performance.

| Set | Intended topic before | Intended topic after | Unrelated comments receiving a suggestion before → after |
| --- | ---: | ---: | ---: |
| [Initial](survey-phrases.json) | [5](survey-before.jsonl) | [36](survey-after.jsonl) | 0 → 0 |
| [Second](survey-fresh.json) | [17](survey-fresh-before.jsonl) | [36](survey-fresh-after.jsonl) | 4 → 0 |
| [Incidental words](survey-challenge.json) | [19](survey-challenge-before.jsonl) | [35](survey-challenge-after.jsonl) | 9 → 2 |

In the last run, offline cues selected 106 of 108 intended topics and declined all controls. The optional model added one intended suggestion, declined “Try a whole afternoon or a weekend” and suggested topics for “It was a positive experience” and “We had a tie in chess”. The learner can decline either suggestion. No test sentence earned credit or triggered a misconception grade. The model saw only the current sentence and the two topic descriptions, tested separately for all 36 secondary maths cards.

Run `OLLAMA_MODEL=qwen2.5:1.5b node tools/check-review-model.mjs --survey --combined` on loopback, then repeat with `--fresh` or `--challenge`. The local digest was `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`. This test invokes the optional suggestion route on every offline miss. In the classroom the learner chooses whether to request it.

### Spoken and offline practice

The [first synthetic Maya run](survey-mic-before.jsonl) previewed five choices. The recogniser wrote “15.5 centimeters.” for the displayed “15.5 cm”. The [repeat](survey-mic-after.jsonl) matched all six, including the negative rate and a deliberate wrong choice of four visits. The microphone check uses `python3 tools/check-survey-mic.py --port PORT` and verifies confirmation, correction and draft recovery. Speech matching requires the sign for signed quantities and the time unit for hourly charges.

The generated page and both unpacked ZIPs each passed 216 discussion topics, 3,978 paths across 306 cards and 630 practice paths. With `tools/check-science-review-cycle.py --survey` all six lessons scheduled one, three and seven days on simulated days 1, 2 and 5. Date recovery passed on all three editions. The keyboard journey covered a median and a negative rate at 320 and 1280 pixels. Axe found no violations in the scanned states. The 144 Node tests include independent calculations for the numerical examples and checks for incidental wording. These results do not establish retention, real speech performance or teaching quality with learners. The [Android rehearsal](../android/README.md) predates these lessons’ new practice and the clock recovery fix.
