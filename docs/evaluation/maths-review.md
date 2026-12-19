# Mathematics review · 15 December 2026

All 135 written maths cards have two distinct offline questions for retries. There are 36 cards for England, 36 for the US and 63 shared cards. All 270 questions are distinct and both answer keys on each card match 9ed54ff. The library now requires choice-specific questions for every written review. Across English, science, computing and maths that covers 306 cards and 612 wrong choices. Early picture activities are separate.

For a ferry crossing from 10:54 to 11:32, choosing 22 minutes prompts “Can you subtract the minute readings alone when the ferry crosses into the next hour?” Choosing 78 minutes prompts “How many minutes are there in a clock hour when you cross the hour mark?” The learner gets a second attempt before the worked explanation. The choice suggests something to check, without establishing what the learner was thinking.

Other changes specify the short scale in a trillion comparison and clarify that timetable questions refer to the available departures or arrivals. A worked example explains why adding a twelfth item creates twelve positions in each ordering of eleven.

## Guessing by length

Repeat in the [baseline](maths-cues-before.jsonl) checkout at 9ed54ff and compare with the [edited cards](maths-cues-after.jsonl).

```sh
python3 tools/check-review-cues.py --subject Mathematics --shared courses/large-numbers.json
```

The arrays rank labels from shortest to longest and divide ties evenly. The table shows expected correct choices out of 135 for each rule.

| Rule | Before | After | Chance |
| --- | ---: | ---: | ---: |
| Longest reason by characters | 76.5 | 67 | 67.5 |
| Longest reason by words | 75.5 | 66.5 | 67.5 |
| Longest answer by words | 47.83 | 45.17 | 45 |
| Middle answer by characters | 52.67 | 54.17 | 45 |

The middle-length cue grew stronger. On the US cards the longest reason by characters still scores 22.5 out of 36 against 18 by chance. Numeric magnitude and digit count are related, so changing numbers solely for length could weaken a question. This check uses the same cards as the edits. Independent review and evidence of learning after a real delay remain open.

## Verification

- All 122 Node tests passed. Both archives passed packaging checks. Chromium ran seven outcomes per written card in the built page and each extracted archive, including a retry for each wrong option. The separate explain-first check passed 2,142 paths on the built page.
- All eight offline teacher activities passed both rounds. Simulated delayed review, notebook isolation and erasure passed. Keyboard journeys passed at 320 and 1280 pixels. Axe found no violations in the scanned states. These checks do not establish screen reader usability.
- Local speech playback completed in Chromium for the England ferry and US volume retries. The requests contained the prompt, selected clue and only the remaining choices. Repeat with the speech server running via `python3 tools/check-choice-hint-voice.py --subject mathematics --port 4173`. This used button input and did not test microphone recognition or audibility.
- The Android retry assertion now expects the new coin question. This run covered the browser only. No Android device was connected during the check.

## Worked explanations in delayed review · 16 December 2026

On `0a9c205` the original whole-statement matcher recognised none of these 12 valid checks for the corresponding questions. The [new tests](../../review.test.mjs) cover 24 authored equations across those 12 cards, including alternative methods, reordered operands, spoken number words, missing and repeated terms, incorrect units, denials and mixed claims.

| Course | Independent checks missed in the baseline |
| --- | --- |
| England KS1 money | 10+10+5+20=45, 35−20=15, 60−50=10, 62p+38p=100p, 54+46=100, 73+17=90, 32+49=81, 78−75=3 |
| California elementary volume | 7×4=28, 12×6=72, 5×4×3=60, 36+9=45 |

The teacher checks an equation only after the learner chooses the correct answer and opts to explain first. Adding the dimensions can produce a true statement such as 7+4=11 while failing to count a rectangular array. That attempt prompts a drawing of two rows. A multiplication slip with the correct dimensions prompts a different check using two pairs of rows. Questions about why two volumes can be added still require reasoning about overlap.

- All 173 Node tests passed. Run `python3 tools/check-worked-review.py --page PATH` in the Playwright environment. Both extracted downloads passed 24 independent calculations, including a preceding ungraded question for each, and 12 supported revisions. The synthetic schedules advanced from three days to seven on independent success. Two arithmetic slips followed by a correction kept the same next-day record.
- With `--port PORT` the local speech service transcribed Daniel as “62-pence plus 38-pence is one pound.” The first attempt failed on hyphenated pence. After the fix that transcript and Maya’s “7 times 4 equals 28 cubes.” passed unchanged. Each needed confirmation and a separate check. These were synthetic microphone inputs.
- Run `WORKED_REVIEW_ORCA=1 bash tools/check-orca.sh index.html` with PYTHON pointing to the Playwright interpreter. Orca announced the full retry and final feedback for 62+38=90 revised to 62+38=100 and 7+4=11 revised to 7×4=28. The test used an isolated display, automated field entry and keyboard navigation. It checked speech output logs. Independent learner evaluations and an updated Android build remain open.

## Working through an intermediate step · 16 December 2026

On `b3efd2b` the tray retry asked about two rows of seven, but the only place to respond checked a complete explanation for four rows. The learner can now choose **Work through one step** after receiving support. Each of the 12 worked reviews has a separate question. A low or high number gets a directional hint. A question or unfamiliar unit stays ungraded. A successful reply or **Show this step** explains that part and connects it back to the original calculation. For the tray, fourteen cubes fill two rows. The learner still has to use a second pair of rows to check the whole tray.

The [Chromium check](../../tools/check-worked-review.py) passed on both extracted downloads. It exercised cancellation, showing a step, uncertain replies, low and high attempts, a correct reply and a return to the unchanged draft for all 12 cards. No intermediate answer finished a review or changed the supported schedule. The 24 independent calculations still passed. All 174 Node tests passed. The shared dialogue controls also passed the [offline discussion check](../../tools/check-review-discussion.py), including 216 topic sequences and teacher switches in science.

The isolated Orca check above now exercises the England postcard and California tray dialogues. The reader announced each intermediate question, low reply feedback, explanation and final revision. The check used automated input and inspected speech logs.

The loopback microphone check with `--port PORT` distinguished unedited and recovered replies. Both original full equations worked unedited. Of six synthetic intermediate replies, three worked unedited (“I counted fourteen”, “Ten”, “Fourteen”). Three needed correction. Daniel’s “Ten pennies” became “10 Panels”, Maya’s “Fourteen cubes” became “14 Cubs.” and Daniel’s “I got ten” became “I got him.” Each unrecognised reply stayed available for editing after explicit confirmation and submission. Correcting it by keyboard worked without overwriting the original equation or changing the schedule. No substitution rules were added for misheard words. The prompt now suggests trying the number alone. This small synthetic sample cannot establish reliability for children or different microphones.

## Optional second transcript for a short count · 16 December 2026

On `88fde77`, three of six synthetic step replies required typing. The local speech worker now tries general counting vocabulary for a short English maths step when the first transcript contains a count and a possible misheard unit. It receives a mode label and the recording. The question, expected number, expected unit and draft stay out of the request. Only matching counts with a possible new unit can produce a suggestion. The first draft remains editable. Neither choosing a suggestion nor restoring the draft sends an answer.

| Synthetic utterance | First transcript | Optional reading | Outcome after confirmation |
| --- | --- | --- | --- |
| Ten pennies | 10 Panels | Ten pennies | Step accepted |
| Fourteen cubes | 14 Cubs | 14 cubes | Step accepted |
| Nine pennies | 9 Panels | Nine pennies | Too low |
| Thirteen cubes | 13 Cubs | 13 cubes | Too low |
| Ten panels | 10 Panels | None | Ungraded |
| Fourteen cubs | 14 Cubs | None | Ungraded |

The six original step recordings still produced three usable first transcripts. Two more were usable by explicitly choosing the alternate wording, bringing keyboard correction down to one of six. “I got ten” still transcribed as “I got him”. Saying “Ten” alone worked in this sample. Both full equations still worked without editing. A pair of matching numbers can still be misheard. These synthetic controls cannot predict accuracy for children, accents, microphones or rooms.

Run `python3 tools/check-worked-review.py --page PATH --port PORT` with Chromium and the local speech pack. The check selects, undoes and reselects each suggestion, checks that the reply and schedule stay untouched until confirmation, and distinguishes an unrecognised draft from a low count. Run `python3 tools/test-digit-speech.py` in the speech environment for isolation, changed quantities and rejected phrases.

The 12 microphone cases passed from an extracted Spoken Classroom ZIP with its packaged server and worker pointed at the existing local Python environment and models. This did not exercise first installation. Both ZIPs passed manifest checks and the offline Chromium review suite. All 174 Node tests and eight speech worker tests passed.
