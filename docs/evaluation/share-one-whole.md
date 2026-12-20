# Share one whole

At dad64c7 the three shared KS2 fraction lessons had written tasks and worked answers. The updated lessons include a teacher method check, a fresh transfer question and three rotating delayed-review questions each. The existing `ks2/Mathematics` notebook key is preserved.

| Lesson | Reasoning to check | Later contexts |
| --- | --- | --- |
| Name equal parts | Distinguish the number of equal groups from their size | Cups in a tray, beads on a string, squares on a poster |
| Compare two shares | Convert to a common unit before subtracting | Two runners on the same route, matching trays, identical tanks |
| Scale a recipe | Repeat a measure of fixed size, then regroup into whole units | Sauce batches, paint trays, a jug with limited capacity |

## Verification

- 181 Node tests passed, including independent arithmetic checks on all 15 new answers.
- Offline Chromium passed 1,800 reasoning paths across 72 prompts and eight teachers, including supported and independent review intervals. Tests also checked 144 displayed choices and the spoken readings of 108 checkpoint review cards.
- The wider review suite exercised 114 scheduled questions in each of three variants across seven response paths. Synthetic schedules supplied repeatable dates.
- The catalogue verifies 1,549 local links. The coverage map lists 108 lessons with written review, six with picture review and 660 without scheduled review. These are shared activities and add no regional standards claims.

These checks cover application behaviour. Independent learner evaluation and physical-device testing for the new activities remain open.

Both archive inventories verified, and all 1,800 reasoning paths passed
on each extracted entry page. With a local speech server,
`tools/check-frame-mic.py --fractions --port PORT` exercised two synthetic
microphone inputs. The first run dropped “halves” from the correct reason,
so the teacher offered a comparison. The successful rerun restored that
word through an explicit draft edit. The misconception was recognised
directly. Correcting it kept the supported one-day review interval.

## Questions during a fractions lesson

Six synthetic questions and a follow-up for each ran through the tutor
endpoint at `3bd0cee` with local Qwen2.5 1.5B Q4_K_M, digest
`65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`.
The baseline includes a claim that two eighths cover half, a reversal of
the three-quarters and five-eighths comparison, confusion over the litre
threshold, and disclosure of the original scaling exercise’s solution.
[Baseline responses](fraction-inquiry-before.jsonl)

The revised classroom matches 18 question wordings and offers six paired
explanations with another example. The teacher keeps answer and reason
choices available if the learner asks during a checkpoint. These questions
do not create review records. When transfer is later completed with
this guidance, the review uses the supported interval. Printed guides
include the same examples. [Revised responses](fraction-inquiry-after.jsonl)

All 12 endpoint responses matched byte for byte with the model available
and disabled. Each response identified its source as the written lesson.
The model baseline used default sampling settings and synthetic input.
The revised prompts were informed by the baseline. Both extracted archives
passed 48 teacher and inquiry combinations at 320 CSS pixels. The check
covers typed questions, transcript preview routing, follow-up buttons,
retained choices and supported review scheduling. Microphone capture
and physical Android hardware were outside this particular test.

Run the measurement with `node tools/check-fraction-inquiry.mjs`. For a
historical revision, use `--baseline` to allow a model-sourced response.

## Speech confirmation and screen reader

Six synthetic recordings from local teacher voices passed through
Chromium's microphone capture and the local recogniser. The prompts
covered equal halves, what a quarter counts, denominator and piece size,
different wholes, repeating a measure and asking for a second example.
The opening activity now shows a matched question in the transcript
preview and offers its suggested question as an editable replacement.
The test restores the previous draft after selecting the suggestion.
The teacher takes action only after confirmation and Ask. During a
checkpoint, the available choices and review schedule remain the same.

The first run recorded the start of a second playback on two short
samples. The test now sets the capture window from each recording's
duration. A second run exposed a hidden preview for a correctly recognised
opening question. The classroom now shows recognised requests outside
the two-choice view. The final run passed all six prompts directly.

With `FRACTION_INQUIRY_ORCA=1 bash tools/check-orca.sh`, Orca announced
the starting question, both explanations and the return to the same
reasoning choices through keyboard navigation. The isolated desktop had
audio output disabled and the test compared speech log phrases. Both
offline ZIPs passed the 48 inquiry combinations again and all 181 Node
tests passed. Child speech, physical microphones and Android testing of
this revision remain open.
