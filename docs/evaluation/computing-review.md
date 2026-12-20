# Computing review · 15 December 2026

Each wrong choice now has its own offline question on 18 England, 18 US and nine shared data-size reviews. The 90 prompts are distinct. The keyed answers and keyed reasons match 9799881. A search task now gives its matching rule even when the previous lesson is absent. A storage question specifies that the archive can be split across drives.

In the keyboard activity, choosing a pinch gesture prompts “Can you make that gesture with both hands on the keys?” Choosing a mouse drag instead prompts “Which key would move the pointer in the action you picked?” The prompt follows the selected action. It cannot diagnose a learner from one click.

## Guessing by length

Compare the [baseline](computing-cues-before.jsonl) with the [repeat](computing-cues-after.jsonl). Entries run from shortest to longest, with ties split evenly. Numbers are expected correct responses, never learner scores.

| Rule across 45 cards | Before | After | Chance |
| --- | ---: | ---: | ---: |
| Longest answer by word count | 23.50 | 15.17 | 15 |
| Longest answer by character count | 20.33 | 13.83 | 15 |
| Middle answer by character count | 14.83 | 16.83 | 15 |
| Longest reason by word count | 24.50 | 24.00 | 22.5 |
| Longest reason by character count | 24.50 | 24.50 | 22.5 |

On the 18 US cards the longest answer by word count fell from 12.67 to 5.50. Some cues remain, including the stronger middle-length result and 11.5 of 18 England reasons for longest by characters. This is a small set used during editing. It cannot establish independent comprehension or retention.

## Reproduce

Run the first command in each checkout. Run the second with the local speech server listening on the specified port.

```sh
python3 tools/check-review-cues.py --subject Computing --shared courses/large-numbers.json
python3 tools/check-choice-hint-voice.py --subject computing --port 4173
```

All 121 Node tests passed. Chromium exercised seven paths per card on 306 written reviews on the built page and both extracted downloads with simulated read-aloud checks. A separate local speech run completed playback for two retries at 320 × 640 with reduced motion. Maya read the play-count and keyboard questions, the selected hint and the two remaining choices. This used button input. Microphone recognition, listening quality, physical devices and independent educational review remain open.

There are now 171 written cards with choice-specific prompts. The remaining 135 mathematics cards still use general hints.

## Guided primary computing examples · 16 December 2026

At 3d08d24 the six regional primary computing lessons had 18 scheduled questions but no separate examples for learners writing a reason. Each question now has one different situation, two possible answers, a response to each choice, a worked explanation and a prompt to revisit the original problem. Asking for an example records support and schedules a return the next day. It does not award independent credit.

| Course | Three practice situations |
| --- | --- |
| England Year 4 · A better search | Word order in titles, narrowing a ticket search, excluding unwanted results |
| Who comes first? | Reversing a count order, checking a popular claim, comparing dates with likes |
| Check the AI bulletin | Registration versus match day, an invented meeting place, swapped event times |
| California Grade 4 · The silent trail | Retaining a turn and landmark, testing a symbol without sound, distinguishing two actions |
| A moving target | Activating a hint, identifying keyboard focus, choosing and checking a shelf |
| Test the guide together | Different reading speeds, retesting confusing labels, testing a route drawing and step recordings |

The first draft often made the longer choice correct. In the final examples the correct label is longer in 3 of 9 English and 4 of 9 Californian examples, shorter in 4 of 9 in each, and tied in the rest. A second check caught an instruction repeated verbatim as the correct caption. The source now uses different words. These checks cannot detect all shortcuts.

- The [coverage map](../coverage.md) counts 18 lessons with three guided examples among 102 with written reviews. These examples expand practice within the existing standards mapping.
- All 131 Node tests passed. On the built classroom and each extracted download, offline Chromium passed 270 guided paths, including 90 new paths across 18 computing questions, 3,978 explanation paths, 72 maths topic discussions and seven ordinary outcomes per written card. Both packages verified.
- The [first speech run](computing-review-before.jsonl) missed a timer choice because the transcript used digits. Both forms now work. All four [repeated synthetic recordings](computing-review.jsonl) previewed the intended choice, including two distractors. Reproduce with `python3 tools/check-computing-review-mic.py --port "$PORT"` on the local voice server.
- Keyboard checks at 320 and 1280 pixels covered the garden and route examples. Axe found no violations in the scanned states. Run `COMPUTING_EXAMPLE_ORCA=1 PYTHON="$(command -v python3)" bash tools/check-orca.sh` with Playwright and the existing Orca setup. The screen reader log included the chess and map prompts, the chosen distractors and the worked corrections. Tab returned to the unchanged private draft.

The Android rehearsal predates this change. Real partner testing, educator review, child speech, learning outcomes and physical device accessibility remain open.

## Secondary computing practice · 16 December 2026

England KS3 learners distinguish lamp count from binary place value, fit codes to a fixed width and check addition with a limited display. California Grade 7 learners set observation boundaries, distinguish repeated scans from distinct packages and interpret changing chart keys. Each of the six lessons has a separate worked example for each of its three review questions. A mistaken choice gets a specific correction before the learner returns to their own explanation.

The [coverage map](../coverage.md) now records guided examples for 48 of 102 lessons with written review, up from 42. This adds practice within existing standards. It adds no new scheduled reviews or standards.

- Two synthetic attempts at “six” returned unrelated text. Digit mode then returned empty drafts for both. Neither result selected an answer. Asking for points or packages made the intended meaning audible. All [six final synthetic samples](secondary-computing-mic.jsonl) matched their intended previews, including the wrong package count. Only the single-digit pair used opt-in digit mode. Both binary codes retained leading zeros. Removing those zeros manually prevented confirmation.
- Run `python3 tools/check-computing-review-mic.py --secondary --port "$PORT"` with the local speech server. The test also checks explicit confirmation, manual corrections, unchanged scheduling and draft recovery. Synthetic recordings cannot establish recognition accuracy for children.
- The Orca command above now checks the [badge and scanner corrections](secondary-computing-orca.txt) with keyboard navigation and verifies that focus returns to the preserved draft.
- Offline Chromium passed 720 guided paths and 3,978 explanation paths on each of the built classroom and the two extracted downloads. Run `python3 tools/check-explain-first.py --page PATH` with the relevant HTML file.
- All 151 Node tests passed, including separate calculations for binary codes, time windows, repeated events and chart scales. Both downloads passed package verification. The classroom SHA-256 was `3505f9306022e978c6eb11dbfd24d95cfed67bd07ceb2dd38af8ba7893bf20bc`.

Physical Android checks on this revision, independent teaching review and evidence of learning remain open.

## Questions during a lesson · 16 December 2026

The previous classroom at `fa2285b` returned no written response to the first question below in each lesson. This was a direct check of the offline dialogue function in automatic mode. A local model could have responded separately.

| Lesson | Learner question | Second explanation |
| --- | --- | --- |
| Read a light panel | Why do the lamps have different values? | Move a single light and compare the scores. |
| Build a ticket code | Why do we need zeros? | Compare skipped places with numbered seats and distinguish leading zeros. |
| Carry to the next light | Why do we carry in binary? | Trade two counters for a packet and check for double counting. |
| Count a busy bike rack | Why can’t I count parked bikes? | Compare two snapshots of an empty rack with what a watcher could have seen. |
| Repair a double scan | Why not delete both copies? | Compare receipts with purchases. |
| Publish the rack report | Why does the scale matter? | Compare rows of boxes with different contents. |

A recognised question leads to a short explanation and a decision about the method. Try **Show me another way** or ask “What do you mean?” after the first explanation. During a retry, asking a question leaves the current choices in order and preserves the previous miss. Explanations are shared across the teachers. Each teacher uses their selected voice. These are authored English turns with limited phrase matching. The activity does not assess the learner’s free-form understanding.

### Repeat the checks

- `node --test test.mjs ./*.test.mjs` passed 153 tests. The HTTP test sent 30 full questions and 30 contextual follow-ups with zero requests to the instrumented model server. Negative cases cover cross-lesson follow-ups, extra clauses, and unsupported languages.
- `python3 tools/check-computing-teachers.py --page PATH` passed all 48 combinations of teacher and lesson on the built page and independently in each extracted archive. Both packages verified. The browser checked question previews, button and typed follow-ups, choice order, review snapshots and a second miss leading to smaller practice. A stale expectation for “Maybe both answers” now checks uncertainty separately from an unrelated response. `python3 tools/check-computing-practice.py` exercised 192 rounds on the main page. All returned from smaller practice without revealing the checked solution on the second miss.
- `COMPUTING_INQUIRY_ORCA=1 PYTHON="$(command -v python3)" bash tools/check-orca.sh` ran with offline Chromium, keyboard input and Orca in a virtual display. The [announcement checks](computing-inquiry-orca.txt) covered the light panel and double scan, including focus on the teacher reply and return to the original problem.
- The built page SHA-256 was `778e9f4324b33729113df7bd1760b176dd63a00a88f2c5a09478469363a0d367`.
- Run `python3 tools/check-computing-inquiry-mic.py --port "$PORT"` against a local voice classroom. The [first pass](computing-inquiry-before.jsonl) required one edit because the recogniser returned “Why do we carry in binaries?” That exact question now maps to the same teaching turn. The [second pass](computing-inquiry-final.jsonl) used six opening questions and two follow-ups. All eight synthetic recordings reached the intended explanation without editing. The transcript still requires confirmation and submission. The test checked the explanation in the speech request, teacher selection and a successful audio response. It did not measure intelligibility or natural child speech.

These checks reuse authored prompts. They cannot establish transfer, retention or suitability for learners. Independent family and educator review and physical Android testing of this version remain open.

## Learner-chosen binary experiments · 16 December 2026

At `bd689c5`, six new questions went to the local Qwen2.5 1.5B model. Each [recorded answer](binary-panel-before.jsonl) contained at least one error or contradiction. These examples were selected to probe particular mistakes. They cannot estimate general model accuracy. The model digest was `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`.

| Question in the England KS3 course | Problem in the recording | Check by hand |
| --- | --- | --- |
| Change 0101 to 1101 | Counted all four columns as lit | 8 + 4 + 1 = 13 |
| Change 1000 to 0111 | Said both were eight | 4 + 2 + 1 = 7 |
| Compare 0011 with 11 in binary | Denied equality, then gave both the value three | Left padding does not change an unsigned value |
| Is 0110 bigger than 1000? | Right conclusion, invented a different bit pattern during conversion | Six is less than eight |
| Add 1111 and 0001 | Reported 00001 | The carry travels through all four columns. The sum is 10000 and only 0000 fits in the low four positions |
| Add 0100 and 0010 | Invented a carry and changed the second operand | No shared lit column. The sum is 0110 |

Run `node tools/check-binary-model.mjs PORT --baseline` against the earlier server, or omit the flag on the updated one. The [updated responses](binary-panel-after.jsonl) include an initial prediction question, a mistaken reply and a revision for each case. The same model was configured and detected. The first run recorded six model chat calls. The updated run recorded zero. Every updated response came from the lesson. This change does not correct the underlying model, and unfamiliar wording can still reach it.

The first attempt to run the baseline found the model files but could not start the inference runner. The server incorrectly described this as a timeout. The recorded baseline used a functioning local runner. The server now distinguishes a failed reply from a timed-out request without returning private error details.

### Try the board

In **Program a museum display**, open any of the three lessons with a virtual teacher. Choose **Try my own lights**, or ask a question like “What if I change 1000 to 0111?” Switch lamps in either row. **Add the rows** asks about carrying. **Compare the rows** asks about magnitude. A first miss earns a clue. A revision or second miss reveals the calculation. The board treats these as supported, unscored experiments. Use **Back to my question** to resume the interrupted method check.

- The input supports two unsigned four-bit codes, or two to four digits per code with the explicit ending “in binary”. The display pads shorter codes on the left. It does not simulate signed arithmetic.
- All 156 Node tests passed. The exhaustive check covers 256 pairs under five question forms, including first-miss withholding, revisions, and the low four bits of overflow results. A separate test checks the malformed speech transcript and rejects shortening a code to fit.
- Built classroom SHA-256 `99e3f325c0b590bd473ce1a40f4c8d0c798c656c0be6414b5f9c5c9f2c8ab8b0`.
- `python3 tools/check-binary-panel.py --page PATH --axe PATH_TO_AXE` passed in offline Chromium at widths of 320 and 1280 pixels in all three lessons, on the page and in both verified, extracted downloads. Tab and button focus, position order, return after a mistake, interrupted smaller practice, the review snapshot and closing the board were checked. The initial accessibility scan found missing visible digits in accessible names. The corrected scans reported no violations for the selected WCAG rules on the teacher stage.
- `BINARY_LAMPS_ORCA=1 PYTHON="$(command -v python3)" bash tools/check-orca.sh` checked one switch and a change to addition. Orca initially missed the addition prompt when focus went straight to the new mode button. [The repeat](binary-panel-orca.txt) detected the pressed lamp and the new question after the focus change.
- Run `python3 tools/check-computing-inquiry-mic.py --lamps --port PORT` against the local voice classroom. In [two synthetic runs](binary-panel-voice.jsonl) the first three recordings needed one edit and the repeat needed two. In both runs the second recording acquired a fifth digit. The preview requested a correction and the test edited the draft. All six submitted questions resulted in a successful audio response with each pattern sent to the selected voice digit by digit. In the last recording the recogniser produced “But if I add 1, 1, 1, 1, and 0, 0, 0, 1.” The final parser accepts that construction. The captured text was replayed in Node and the packaged browsers after the change. There is no new microphone accuracy claim.

Real learner speech, comprehension, review by educators and families, other assistive technology and Android on this revision remain unverified.

## California Grade 7 · bike counter experiments · 16 December 2026

In **Audit a bike counter**, learners can change the observation window, resend a message, check a count and draw a chart from the distinct events. The original messages stay visible when the teacher identifies copies. If a gate reuses codes, the teacher explains that the log alone cannot establish the true count. A chart can use partial blocks. For example, seven bikes take three and a half blocks at two per block, or one and three quarters at four per block.

### What prompted the change

On `219c08c` the local Qwen2.5 1.5B model answered six questions. [Five answers had errors or unsupported assumptions](bike-gate-before.jsonl). The simultaneous arrival question was handled correctly under the stated window assumption. This is a small targeted sample. The earlier lesson did not supply a specific end time in the opening problem, so the response should have established a counting rule before deciding whether an arrival at 8:20 counts.

| Question | Earlier problem | What the board now checks |
| --- | --- | --- |
| Exactly 8:20 | Treated both sides of the boundary alike | Explicit start and excluded end, initially 8:10 to just before 8:20 |
| Simultaneous arrivals | Correctly distinguished two arrivals | Keeping only the first crossing each minute loses evidence |
| P, P, Q, P, R, Q | Counted all six messages | Three crossings under the unique code rule |
| Two crossings share a code | Assumed the second was a retry | The evidence is insufficient without an independent check |
| Seven bikes, two per block | Multiplied to get fourteen | Group, account for a partial block and multiply back to check |
| Double the key | Invented and changed the underlying counts | Hold a labeled sample fixed and compare the two bar lengths |

Run `node tools/check-binary-model.mjs PORT --gate` against the local classroom with the same Qwen digest as the binary experiment. Add `--baseline` to capture responses on the earlier build. In the [updated run](bike-gate-after.jsonl) each question prompted a prediction, a mistaken reply received a clue, and a revision revealed an explanation. The configured model received zero chat calls for those 18 requests. The classroom uses written explanations and calculations for these English question forms. Other phrasing can still reach a model.

### Evidence and limits

- The board accepts arrivals in the 8 a.m. hour, up to 12 single-letter messages, totals from 0 to 24 bikes and keys of 1, 2 or 4 bikes per block. The experiments count as help. They award no independent review credit. The visible board can carry a total, window or code list into a follow-up. Closing the classroom clears the board.
- All 159 Node tests passed. Checks include boundary minutes for each valid start and end, 729 six-message logs over three codes, 225 combinations of total and chart keys, misconception feedback and ambiguous answers.
- The [two synthetic speech runs](bike-gate-voice.jsonl) used `python3 tools/check-computing-inquiry-mic.py --gate --port PORT`. Four first-pass transcripts required edits. The first rendered eight twenty as 820. Three short recordings contained a repeated phrase when the test let the microphone run for 7.5 seconds. The arrival question now accepts 820 and shows the interpreted time for confirmation. Short test recordings stopped at 4.1 seconds in the repeat. All six repeat transcripts reached the intended teaching turn without edits. Repeated or conflicting counts are still rejected. The test checked the selected voice and successful audio responses, without judging intelligibility.
- `BIKE_GATE_ORCA=1 PYTHON="$(command -v python3)" bash tools/check-orca.sh` used keyboard input on the chart. [Orca announced the multiplication clue and revised explanation](bike-gate-orca.txt).
- Classroom SHA-256 `70bff774b7c173d067cfdd065322dea911f1164af519d528f3232c977627ecfb`. The browser checks use `tools/check-bike-gate.py`, `tools/check-binary-panel.py` and `tools/check-computing-teachers.py` with `--page PATH`. The first two also accept `--axe PATH_TO_AXE`.
- Both offline downloads verified. All three browser checks passed on the main page and in each extracted download. The activity checks covered 320 and 1280 pixels with the selected axe rules. The teacher check covered the three California gate activities with all eight teachers, alongside the three England lessons.

Natural speech, real learner transfer, independent family and educator evaluation and physical Android acceptance remain open.

## Fraction answers and a second change of scale · 16 December 2026

At 5af705b the offline chart checker recognised “3.5 blocks” but returned no prediction for “3½ blocks”, “3 1/2 blocks” or “7/2 blocks”. After solving the seven-bike chart, the written reply function also returned no lesson response to “What about four bikes per block?” when given the last worked exchange. The browser already retained the sample on the board.

The [dialogue tests](../../dialogue.test.mjs) cover fraction notation, rejection of ambiguous answers and 450 combinations of count, original key, current key and outcome. Only a complete regenerated chart explanation can supply a solved example for a new experiment. The [local HTTP test](../../server.test.mjs) carries seven bikes through two changes of scale. Repeating the first length prompts a check of the key before the corrected length appears. All seven replies came from the lesson with zero model calls.

All 162 Node tests passed. Both rebuilt ZIPs passed byte checks and contained page SHA-256 `0ee2ee3b0455b0997a5d383a277cc17773b1b3807ba934837f75922d6a400c8c`. With the project QA Python environment, [keyboard and axe checks](../../tools/check-bike-gate.py) passed offline in Chromium at 320 and 1280 pixels on each extracted page. [All eight teachers](../../tools/check-computing-teachers.py) handled the old length and correction at 360 pixels. These scripted checks do not measure learning. Speech and Android evidence for 80ef094 predates the new dialogue. The private rehearsal and review inventory still describe that earlier build.

## Hearing a change of chart key · 16 December 2026

Seven bikes need 3.5 blocks when each block represents two bikes. Now make each block represent four bikes. A learner who repeats 3.5 hears a prompt to reconsider the scale. The corrected length is 1.75 blocks. On the bike chart, the teacher now sends “one point seven five blocks” to the voice while keeping the decimal on the board. A learner can also replay a draft like “7/2 blocks” as “seven over two blocks” without changing the written fraction.

In a preliminary loop through Daniel’s local voice and the local recogniser, raw “1.75 blocks” came back as “175 blocks” and “1 3/4 blocks” as “1, 3, slash 4 blocks.” That test combines synthesis and recognition, so it cannot attribute an error to one component. The replay now spells out complete chart quantities. The parser accepts “1 and 3 quarters” and leaves “one in three quarters” for clarification.

The [baseline at d61402f](chart-speech-before.jsonl) matched five of eight synthetic utterances in the preview before editing. To repeat the [microphone check](../../tools/check-computing-inquiry-mic.py), run the local voice classroom and use `python tools/check-computing-inquiry-mic.py --port "$PORT" --chart` in a Playwright environment with Chromium and ffmpeg. The script feeds a synthetic recording to Chromium for each teacher. It edits and replays a separate draft, checks that nothing has been submitted, restores or corrects the response, confirms it and presses Ask. It checks the selected teacher’s reply and that the practice leaves review progress unchanged.

The [repeat](chart-speech-after.jsonl) matched seven of eight initial drafts before editing. “One in three quarters of a block” needed correction. The field `draft` is a separate synthetic replay sample. The field `replayHeard` records what local transcription returned from its generated audio. Neither the eight voices nor the repeated phrases represent a sample of learners. [Orca](chart-speech-orca.txt) requested all five announcements during the offline keyboard sequence. These speech runs used page SHA-256 `c03cadc3ca8aaac0f0436270d01887e205b0d16851f5958d9bd1c73ceacdcb88`.

Two of the eight replay transcripts initially fell outside the parser. The final change recognises “7 over 2 blocks” and “one-half of a block”. All eight saved replay transcripts now give the intended quantity in a regression test, with no automatic submission. The microphone and Orca runs above preceded that parser change.

Both rebuilt archives contained page SHA-256 `8847317541506d2b567d1391864e4fdeb6075bfa15ee47172f850646ce19dc97`. All 164 Node tests passed. On both extracted pages the keyboard and axe checks passed at 320 and 1280 pixels. A browser speech stub recorded the words for both lengths. This verifies the text supplied to a device voice. Physical Android speech, real learner recordings and human listening remain untested on this revision.

## Checking an explained bar length · 16 December 2026

At `0e78a16`, after “How many blocks for seven bikes at two bikes per block?”, the written teacher returned “What makes bar lengths comparable?” for all four responses below.

| Learner reply | New follow-up |
| --- | --- |
| 3.5 blocks because I multiplied by two | Consider what multiplication counts, then choose the operation for finding the length. |
| 14 blocks because I multiplied by two | The same method check, without revealing the length. |
| 3.5 blocks because I divided by two | Choose the operation that recovers the bike count from the bar. |
| 3.5 blocks because I guessed | Test the proposed length by thinking about groups. |

A named scale that conflicts with the current key prompts a check of the key. An unfamiliar explanation after a recognised quantity opens a general grouping question. The teacher does not judge arbitrary prose. The learner gets another attempt after choosing the wrong operation. Correcting the method or asking for more support leads back to the chart. The numerical prediction is checked separately. The activity is guided practice and does not count as independent review.

The [dialogue tests](../../dialogue.test.mjs) include all 225 combinations of bike count and initial and final keys. A [local HTTP exchange](../../server.test.mjs) checked the multiplication error, retry, correction and revised fraction without a model call. All 167 Node tests passed. The [teacher checks](../../tools/check-computing-teachers.py) exercised both directions with all eight teachers and compared review state before and after practice. Both extracted downloads passed those checks and the keyboard and axe checks at 320 and 1280 pixels. Classroom SHA-256 was `78be1102b26a3f1b4381bf0deca599ed3e29ca4e441bc0c3d15f3f4a04e39b23`.

Both [synthetic recordings](chart-method-mic.jsonl) preserved the relevant operation without a transcript edit. The [microphone test](../../tools/check-computing-inquiry-mic.py) with `--chart-method` required confirmation, checked the spoken follow-up request and audio response, then used a keyboard to choose the operation and submit the number. Real learners may phrase their reasoning differently. This is a scripted behaviour check. It cannot establish learning gains or accuracy with children's voices.

The [Orca trace](chart-method-orca.txt) contains all eight expected announcements, from the initial method question through the changed key. Run `BIKE_GATE_ORCA=1 bash tools/check-orca.sh` with the project QA Python environment active. The isolated virtual display uses a silent audio target. This checks the reader’s speech requests, without assessing pronunciation.

## Delayed transfer to a partial bar · 16 December 2026

At `bd5165d` all three delayed chart questions used whole symbols. The first two still ask for a count and a common key. The third now asks the learner to redraw a library chart with a new key. Five blocks of three books give fifteen books. With four books per block, the new length is three and three quarters. All options have a fractional part. A separate reason checks how to get the book count back. Restating the given key is insufficient. A guided ticket example uses a different total and a different remainder. This extends the [California scaled-bar lesson](../coverage.md#us--california--computing--audit-a-bike-counter) within its existing scope. Comparing representations for different audiences remains a gap.

Across 45 computing reviews, selecting by [answer word count](fraction-review-cues.jsonl) now scores 15 expected correct for each of shortest, middle and longest, with ties split evenly. The [prior measurement](computing-cues-after.jsonl) was 14.67, 15.17 and 15.17. Longest reason by characters rose from 24.5 to 25.5 against 22.5 by chance. The new card itself has the longest correct answer by characters. These are editing diagnostics on known items. They cannot demonstrate that a learner understood the scale.

The [first speech check](fraction-review-before.jsonl) heard “one has” for “one half” and offered no match. The guided example now names the star in both options. To repeat, run `python tools/check-computing-review-mic.py --port "$PORT" --fractions` in the QA environment with a running local voice classroom. Each preview can be edited before confirmation. The script exercises incorrect choices as well as the correct one and checks that editing leaves the schedule intact.

All [five final synthetic previews](fraction-review-after.jsonl) matched their intended choices, including both distractors and both star choices. A longer draft explanation failed the browser assertion for one feedback passage. Instrumenting the browser voice showed two passages of 398 and 52 characters with no missing words. The shorter explanation gave a single 358-character feedback passage on the independent route.

Both rebuilt downloads contained page SHA-256 `4586bc56379c170447c7a85e0d2302e0a3db8f2e74a22ca36097ff91a7c18e5f`. All 168 Node tests passed. On each extracted archive [the full review check](../../tools/check-reviews.py) exercised 108 schedules, three variants and seven outcomes in offline Chromium. [The calendar check](../../tools/check-science-review-cycle.py) with `--computing` reloaded a synthetic notebook on simulated days 1, 2, 4 and 5. All six computing lessons rotated after support and independent work, had no early review on day 4, then scheduled a seven-day gap after the final independent answers. Disabling review removed the stored schedules. No real retention, physical device audio or independent educator assessment was measured.

## When does a carry leave the display? · 16 December 2026

On `0cceeca`, the [six synthetic follow-ups](lamp-follow-before.jsonl) reached Qwen 2.5 1.5B on the local server. The model said that 0011 plus 0001 overflows and that 1111 plus 0001 needs no fifth lamp. It also substituted different rows when asked to add the pair just compared. Those answers are incorrect. The first sum is four, which fits. The second is sixteen, which requires a fifth unsigned bit.

| [Carry inside the display](lamp-inside.png) | [Carry outside the display](lamp-outside.png) |
| --- | --- |
| 0011 + 0001 gives 0100. The carry stops in the fours column. | 1111 + 0001 gives 10000. Four lamps show 0000 and a carry leaves the eights column. |

Run `node tools/check-binary-followup.mjs PORT` against the local classroom with the model available. On the earlier classroom use `--baseline`. Both runs used Ollama model digest `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`. In the [repeat](lamp-follow-after.jsonl) the lesson handled all six requests, an incorrect prediction and a correction for each. This tests the classroom’s handling of specific follow-ups. The model remains fallible on other questions.

The browser uses the current pair. The server accepts only a complete matching board response from the preceding exchange. After a worked result another yes or no cannot grade that solved pair. “What if I add 1001 instead?” keeps row A and replaces row B. The prompt and speech preview show both operands. Saying which row to change removes the ambiguity. Explicit short operands still need “in binary”.

The [arithmetic tests](../../dialogue.test.mjs) checked all 256 ordered four-bit pairs. In 81 there was no carry, in 55 the carry stayed on the board, and in 120 it left the eights column. Both offline downloads passed the [keyboard and axe tests](../../tools/check-binary-panel.py) at 320 and 1280 pixels and the [eight-teacher checks](../../tools/check-computing-teachers.py). All 170 Node tests passed. Classroom SHA-256 was `cb9510ebba2b04219f0fadb8c5e60b25fcbb7733ce294991c62c4d87992908b7`.

In the [synthetic microphone test](lamp-follow-mic.jsonl), two of three transcripts matched directly. “Will it overflow?” was heard as “We’ll eat over slow.” The test selected a replacement, restored the draft, then selected and confirmed the intended question. The board stayed unchanged until Ask. Run `python tools/check-computing-inquiry-mic.py --port PORT --lamp-followup` with the local voice classroom. This is a recovery check using generated audio. Real learner speech, comprehension and physical Android behaviour remain unverified.

[Orca](lamp-follow-orca.txt) requested speech for the changed switch, both questions and each column including the outgoing carry. Run `BINARY_LAMPS_ORCA=1 bash tools/check-orca.sh` in the QA environment. The isolated display captures speech requests with audio disabled.

## Explaining the library chart in numbers · 16 December 2026

On `33b0efa`, the delayed California library chart review accepted “Multiply by four”. All four worked drafts below went to the same unknown wording prompt. The [equation tests](../../review.test.mjs) and [offline browser check](../../tools/check-chart-inverse.py) now distinguish them.

| Draft after selecting the correct bar | Teacher response |
| --- | --- |
| 3.75 × 4 = 15 | Accept the independent check |
| Three and three quarters times four is fifteen books | Accept the independent check |
| 3¾ × 4 = 14 | Ask the learner to combine whole and partial blocks |
| 3.75 × 3 = 15 | Ask which key belongs to the redrawn bar |

The check reads a complete multiplication statement in either factor order. It requires the selected length, the new scale and the correct total. Unrelated calculations, questions and mixed claims remain ungraded. A key or arithmetic hint schedules review tomorrow even after successful revision. An unexpected unit prompts a check of the last word and preserves the draft and schedule.

Run `python3 tools/check-chart-inverse.py --page PATH` with Playwright and Chromium. Add `--port PORT` for the local speech server. Synthetic Maya audio produced “3 and 3 quarters times 4 is 15 bucks.” The learner had to confirm the transcript and request checking. The unit prompt then allowed keyboard correction to “books”. A second recording without the unit produced “3 and 3 quarters times 4 is 15.” and passed without editing. This measures two synthetic recordings on one setup. Child speech and learning outcomes remain untested.
