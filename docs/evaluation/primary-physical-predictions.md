# Predict and explain in primary science

Each England Year 4 sound and California Grade 4 energy lesson now
includes a separate prediction with two possible explanations. In the
teacher view, choose **New problem**, then **Test a prediction**. The
prediction is also offered after the fictional AI claim check.

A correct prediction opens an evidence question. For example, after a
ball strikes a paper cup, the cup's movement can be evidence even when
the collision was quiet. The teacher asks a counterquestion if a learner
says “yes” because there was no sound. Two prediction misses open a
smaller worked example. After trying it, the learner returns to the
original problem and chooses a reason. The teacher preserves the original
choice order. These practice predictions leave the review schedule alone.

## Evidence

- The preceding classroom had no prediction control on the six new
  problems. The baseline probe recorded 48 unavailable scripted attempts
  across both choice orders.
- Each browser run exercised 48 attempts over six lessons and both
  choice orders. Short answers and answers with a reason opened the
  evidence check. The teacher distinguished incorrect choices from
  uncertain or mixed explanations. Twelve scripted double misses each
  reached a smaller example, then returned to the original question
  before accepting a reason. The review schedule held its prior state.
- All eight teachers supplied their own prompts across the six lessons.
  The same checks ran in the main classroom and in both extracted offline
  downloads at 320 CSS pixels. The secondary computing prediction suite
  passed with its existing lesson content.
- Chromium looped the synthetic “Yes, because there was no sound.”
  through local speech recognition without an edit. Clicking **Add to
  reply** left the teacher's question in place. Choosing **Ask** opened
  the evidence question with a counterquestion about a silent video.
  The teacher gave a clue after a mistaken reason and displayed the worked
  explanation after the corrected observation. The only POST during
  the recorded lesson turn was to local transcription.

Run `tools/check-prediction-reasons.py --primary` and
`tools/check-prediction-voice.py --primary --port PORT` with the local speech
service for the microphone test. The tests used synthetic replies. Real
learner reasoning, physical microphones and Android acceptance for this
change remain open.

On Linux, the Orca run announced the England pitch and California
collision predictions, both evidence questions, the clue after a wrong
reason and the final explanations. The keyboard run checked that Escape
returned to the lesson's teacher button. Speech output was captured in
isolated logs with audio disabled. Run
`PRIMARY_SCIENCE_ORCA=1 bash tools/check-orca.sh`.

## Delayed review

All six lessons now have a separate worked example for each of their
three scheduled questions. In a review, select **Let me explain before
I see the reasons**, then **Try a different example** if you need help.
The teacher shows the worked explanation after you answer or choose
**I’m not sure**, then returns you to the original question and your
draft. The notebook saves the review date and rotation when you save
progress. The draft stays in the open review.

The offline Chromium cycle starts from a supported practice result
and opens the six due reviews with the keyboard. With example help on
day 1, the reviews return on day 2 with different questions. Independent
answers on day 2 schedule the third questions for day 5. Nothing is
due on day 4. Independent answers on day 5 schedule a seven-day gap.
The test reloads between dates, checks that saved progress excludes the
typed draft and checks that turning off the review plan removes its records.

Run `tools/check-science-review-cycle.py --primary-physical` for the
date cycle. Run `tools/check-explain-first.py` to check example choices,
focus, narration text, draft restoration and single scheduling across
the 162 examples in the library. Both checks passed in the main classroom
and in both extracted offline downloads. They used simulated dates and
scripted responses. Learning gains still need independent evaluation.

### Wording and evidence review

The [Android rehearsal](android/primary-review-75332bd.md) surfaced a
pitch question that asked about a change even though the setup compared
two sources. The revised review contrasts a music-box tooth that repeats
small movements quickly with a string that repeats wider movements
slowly. If the learner needs help, a separate example asks how to compare
two recordings of unequal duration. That example explains how to use the
same observation time for each source.

Six review questions across four lessons were edited. The sound questions
now distinguish the effect of touching a ringing gong from holding it
still, and explain how sound travels across a gap without air flowing
across the room. The California tasks ask what matching clay and a
measured arrival speed can establish. In the cart collision review, the
learner distinguishes a question a ruler can answer from questions that
need sound or time measurements.

Run `PRIMARY_EXAMPLE_ORCA=1 bash tools/check-orca.sh` for the two revised
guided examples. The test uses the keyboard to open the reviews, waits
for Orca to announce the example and worked response after a synthetic
mistake, and checks that focus returns to the original writing field
with the draft intact. This passed in the main classroom and in both
extracted downloads. Orca speech was captured as text with audio disabled.

An offline Chromium check saved the England pitch review using the
older classroom, replaced the file at the same address and reopened it
the next day. The original date and rotation survived and the due
review opened with the new question. The revised wording has browser
and download evidence. The Android rehearsal tested the preceding
classroom.
