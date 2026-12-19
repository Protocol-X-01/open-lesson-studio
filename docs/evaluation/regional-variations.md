# Changing a quantity with the teacher · 16 December 2026

The England KS3 map and California Grade 7 fundraiser already had fixed
method and transfer questions at 59cbcf4. The offline responder did not
offer these six experiments or the new lesson-specific explanations for
the 24 questions in this check. That comparison measured the presence of
these particular responses, not the quality of every earlier reply.

| Lesson | Learner changes | Held constant |
| --- | --- | --- |
| Choose a scale | Map distance in centimetres | 1 to 700 |
| Work backwards | Wall length in metres | 1 to 500 |
| Compare areas | Yard width on paper | 3 cm length, 2 metres per centimetre |
| Find a unit rate | Programs folded | 20 minutes, steady pace |
| Test a donation rule | Starting donation | Four laps at $3 per lap |
| Estimate a tip | Tip rate | $200 meal |

Open a teacher from the lesson and choose the suggested question. Predict,
ask for a clue or request the working. Try “What about six?” while the
experiment is open. The teacher accepts whole numbers from 2 through 20
and also zero for the starting donation. Ask why the sponsor’s payment
changes differently when the starting donation is zero. Back to my question
returns to the interrupted task. These examples count as help. They cannot
earn independent review credit or extend the standards mapping.

## Evidence

- `node --test` passed 179 tests. The new checks cover 24 inquiry phrasings
  and expected outcomes for all 115 values. The catalogue check verified
  1,548 local links in 81 pages.
- `tools/check-regional-variations.py` passed on both extracted ZIP pages in
  offline Chromium at 320 CSS pixels. It exercised 48 teacher and lesson
  combinations, a mistaken prediction and correction, a different example,
  return to the same method choices, and an unchanged review schedule.
  One teacher also exercised all 115 values. The package verifier checked
  895 spoken and 850 offline entries.
- `tools/check-teacher-review.py` passed 72 method and 15 transfer paths
  plus opt-out, delayed review and erasure checks. The existing computing
  teacher check passed across eight teachers.
- `VARIATION_ORCA=1 bash tools/check-orca.sh` logged the route question,
  unit clue, correction, changed distance and original question through
  keyboard activation in an isolated desktop. Audio was disabled.
- `tools/check-regional-variation-mic.py --port PORT` used six synthetic
  Chromium microphone inputs and local speech models. Five matched directly.
  Rafael’s input was transcribed as “One of the tip is 18%.” The original
  run failed on that question. The new edit button offered the intended
  question without acting on it. Edit, undo, edit again, confirm and Ask
  passed. The direct recognition count remains five of six. The speech
  run preceded the final wording edits to two written analogies.

These are bounded, authored interactions. Other phrasings may need editing.
No child speech, learner outcomes, physical Android interaction or
independent educator review were measured here.

## England KS4 survey and California high school rental · 16 December 2026

At 54ab25f these six lessons already had fixed reasoning and claim tasks.
The offline browser did not match the 24 new inquiry phrasings to the new
explanations or offer these six quantity changes. The existing alignment
and gap statements still apply, including the KS3 recap of central tendency.

| England sports club | California bike rental |
| --- | --- |
| Change the number surveyed and distinguish unanimous responses from a confirmed majority. | Change the unlock fee and distinguish one charge from recurring charges. |
| Change the final observation, sort the list and reconsider the effect of an extreme value. | Change the cost increase across two hours and use the resulting rate to predict another bill. |
| Change a score and distinguish an observed rise from a causal claim. | Change ride length, check both totals at the tie and compare how quickly they grow. |

After a prediction the learner can test a fictional AI statement, choose
an evidence check and keep or change the first judgement. An unsuitable
check gets a clue before a retry. Explicit worked help remains available.
The experiment offers no independent review credit. Claims and choices
are authored locally. The paired written activities are in the maths guide.

- 180 Node tests passed, including independent checks on the 12 activities
  across 229 permitted values, of which 114 belong to these six lessons.
- Both ZIP inventories verified. On each extracted HTML page, 96 combinations
  of eight teachers and 12 lessons passed at 320 CSS pixels offline. The six
  new lessons exercised both claim directions with each teacher, including a
  tentative answer, a mistaken evidence check, a retry, a second judgement,
  a follow-up and return to the original choices. One teacher exercised all
  229 quantities. No practice path changed the synthetic review schedule.
- The teacher review suite passed 72 method and 15 transfer paths, including
  opt-out, timing, save, isolation and erasure checks.
- With the local speech server, `tools/check-regional-variation-mic.py --upper`
  initially matched five of six synthetic questions. The recogniser rendered
  “ride for five hours” as “ride the five hours”. Both now describe the same
  duration, with the draft preserved until confirmation and Ask. All six
  reached their intended prompts on rerun. Verdict dictation was not tested.
- The first Orca run used the full-library stage label on the England route.
  After correcting the selector, `SURVEY_ORCA=1 bash tools/check-orca.sh`
  logged the pool survey, correction of an evidence choice, second judgement,
  feedback and return via keyboard in an isolated session with audio disabled.

The examples test a restricted set of phrasings. These checks do not measure
learners’ ability to evaluate independent sources or their retention, and
they do not cover physical microphones, Android or classroom evaluation.

## Explaining an evidence check in your own words

In the six survey and rental claim exercises, learners can type or dictate an
explanation after giving their first judgement. A recognised reason takes
them to the second judgement. A recognised misconception prompts a clue.
An unfamiliar reason invites the learner to try a shorter explanation or
select a check. The matcher recognises two authored wordings per exercise
and one common misconception. It checks the complete explanation.

- Both offline archives passed the 96 teacher and lesson combinations at
  320 CSS pixels. The claim paths exercised recognised reasons, negated and
  mixed reasons, questions, retry clues and the second judgement. The review
  schedule stayed the same. All 180 Node tests passed.
- The local speech test used generated audio for median and rental-rate
  explanations. The first median trial exposed a comma inserted by the
  recogniser. The revised matcher accepts a comma before a conjunction in
  these phrases. Both microphone trials passed with their transcripts
  visible and editable, and the exercise changed only after Ask.
- Spontaneous learner language, physical microphones and Android remain
  outside this evaluation.
