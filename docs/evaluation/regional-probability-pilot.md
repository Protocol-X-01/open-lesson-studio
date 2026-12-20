# Independent probability evaluation

Use this two-visit pack to observe whether learners can apply probability reasoning to fresh situations. England activities use equal sectors, overlapping sets and repeated trials. California activities use observed tallies, ordered outcomes and simulations. Each learner takes one route. Give one [learner card](regional-probability-learner-cards.md) at a time and retain the [observer key](regional-probability-observer-key.md).

This is a private evaluation pack. Ask an educator who did not author the lessons to review the cards and scoring key before a session. Obtain the project owner’s approval before any invitations. For a child, obtain responsible-adult permission and the learner’s agreement before recording observations. Let the learner pause or stop. No one has been recruited for this pack.

## Use the pinned classroom

Use the offline HTML ZIP for classroom revision `09739194075006072bbac14953dba68e67058684`. The SHA-256 is `c75788eb097b6542942d6280ac4f89653799f3e37b0fad0ec5950e808b654c81`. Extract all files to keep narration available. Use a fresh offline browser profile with review off for the assessment. Keep the build, platform and selected teacher constant across both visits. Offer the recorded lesson reading. Use Robin for England and Rafael for California so the chosen teacher stays consistent within each route. [Verified Android and browser rehearsal](android/probability-0973919.md)

In **School courses → England → Key Stage 3 → Mathematics**, open **Test a school-fair spinner**. In **School courses → US · California → Grade 7 → Mathematics**, open **Model a chance experiment**.

| Route | Lesson | Classroom activity |
| --- | --- | --- |
| `sectors` | Count sectors, not colours | Count eligible sectors, then explain why each label need not have the same chance. Try the separate sun-or-cloud problem with the teacher. |
| `overlap` | Count an overlap once | Draw overlapping groups and show what one pupil with both choices contributes. Compare the union with the full register. |
| `batches` | Judge a spinner from repeated trials | Pool the two spinner batches, discuss what changes with different batch sizes, and use the coin transfer to distinguish variation from evidence of bias. |
| `tally` | Build a model from cup drops | Use the recorded data to estimate a rate. Predict a new count and explain why a batch could differ. |
| `ordered` | List ordered spinner outcomes | Use a grid or list of pairs, then change the number of outcomes on one spinner. Identify which favourable pairs are still present. |
| `simulation` | Simulate a high total | Predict the number of successes for 60 trials before running the simulation. Compare the observed fraction with the model. In transfer, explain why drawing a total uniformly changes the model. |

Assign the next rotation slot within the chosen route before seeing the learner’s first response. Cycle through all three slots before repeating. Preserve the assigned forms if a visit is missed or stopped.

| Slot | Before | Immediate | Delayed |
| --- | --- | --- | --- |
| 1 | A | B | C |
| 2 | B | C | A |
| 3 | C | A | B |

## Run the visits

1. **Before.** Present the assigned card with the classroom closed. The learner can speak, write, type or draw. Reading the prompt verbatim, enlarging the text or transcribing a dictated answer without editing it counts as access support. Giving a process, an intermediate result or a key term that points to the answer counts as concept help. If the learner gives a bare answer, ask “How did you decide?” once. Score the first attempt and set the card aside without explaining its answer yet.
2. **Classroom.** Use the chosen lesson, method check and activity. Let the learner ask the teacher in their own words. Observe what happens if the teacher opens a method check for a partly right answer. Track an incorrect correction, access barrier or exposure to a worked classroom solution. Keep the testing cards away from the classroom.
3. **Immediate.** Close the classroom and put earlier working aside. Give the assigned fresh card. Score the first attempt before discussing its solution.
4. **Delayed.** Aim for seven days and record the actual whole days elapsed. Give the last card before reopening any notes, previous cards or classroom feedback. Ask afterwards whether they practised similar problems since the first visit. Once scored, offer a return to the lesson and optional review.

## Score and summarise privately

Copy the [blank observation template](teacher-comparison-observations.csv) to a private folder. Use a local code such as `T001`. Keep names, ages, contacts, raw responses and recordings out of the file. If a classroom issue needs a record, write a separate fictional reproduction. Remove observation rows if the learner withdraws permission to retain them.

- Record one row for each of `before`, `immediate` and `delayed`. Use `done` for a completed attempt and `skipped`, `interrupted` or `missed` otherwise. Leave scores blank for an incomplete attempt.
- For a completed card, record `claim` as `correct`, `incorrect` or `unclear`. Record `reason` as `justified`, `partial` or `absent`. Use the key for equivalent methods. For simulation, the result includes an expected count and the possibility of variation. A valid trial design and an explanation based on possible pairs are part of the justification.
- Use `independent` for a response without concept help, `prompted` for a response with concept help, or `worked` when the card’s solution was given first. The independent criterion requires a correct result and justified reason. A right number with faulty reasoning does not meet it.
- Use the full classroom revision, assigned route and slot, and platform `offline_html`. Record access as `touch`, `keyboard`, `screen_reader`, `mixed` or `other`. Use zero days on the first visit. Leave days blank if a delayed attempt is incomplete.
- Use `yes`, `no` or `unknown` for the immediate-row fields `answer_exposed`, `false_correction` and `access_barrier`. Use the same values for `intervening_practice` on the delayed row. Leave those flags blank in other phases.

Run `python3 tools/summarize-teacher-comparison.py --protocol probability /private/path/observations.csv`. The output keeps missing visits visible, reports results by form, and compares independent paired attempts. Read it alongside the delay, access method, classroom events and any intervening practice. The three cards differ in context and may differ in difficulty. This protocol can reveal patterns for further review. Evidence of a learning gain would require an appropriate comparison and independent evaluation.

## Material rehearsal

All six lesson routes opened from the pinned offline ZIP in Chromium at 320 CSS pixels with text at 200%. The checks selected Robin and Rafael, requested the recorded lesson, tested keyboard access to the method steps and replayed the California simulation with controlled draws. The card check matched all 18 entries to the observer key. The summariser handled all three rotations for each route with 54 synthetic observation rows, including a correct result with partial reasoning, a prompted answer and a missed visit. Independent review of the cards and observations from learners are still pending.
