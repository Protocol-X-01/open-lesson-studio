# Independent evaluation of circuits and momentum

Use this pack to observe whether learners can calculate, check a prediction against evidence, reason about uncertainty and propose a better test. The activity uses different numbers from the classroom. Every card includes one reading consistent with the model at the stated precision and one outside that range. Rotate the forms because the size of the discrepancies, the arithmetic and learners' prior experience can still affect difficulty. Small changes in scores can reflect form differences, additional practice or who returns for the later visit.

The protocol is ready for a private adult rehearsal. Obtain the project owner's approval before inviting educators or families. For sessions with children, get the responsible adult's permission and the learner's agreement before recording observations. Learners may pause, skip or stop and can use the classroom afterwards. No participants have been recruited and no participant results are available.

## Fix the build and route

Use the offline HTML download from revision `49ff628cc1ab8fec3d8cae260879974a690c8bcb`. Its ZIP SHA-256 is `dde9cda19560d88be1868aec79992fb7f44b2c103479c9aa1c978526265f8b32`. Extract all files for the narration. England’s recording is narrated by Anika and California’s by Daniel. Keep Maya selected for the discussion. Work in a fresh offline browser profile and keep the build and platform fixed throughout each session. Keep observations from earlier revisions under their original build. The `1424bb7` pilot only offered the method and vocabulary activity. [Verified browser package hashes](browser-rights-49ff628.json) · [Earlier pilot build](android/physics-1424bb7-rights-summary.json)

| Route | School courses | Open this lesson | Investigation question |
| --- | --- | --- | --- |
| circuits | England · Key Stage 4 · Science · Test a circuit model | Use readings to question a fixed-resistance model | Why repeat the readings with a reference resistor? |
| momentum | US · California · High school · Science · Explain a cart collision | Decide whether the track affects the result | Why repeat the collision with the track brake off? |

Choose the route and assign the next slot before seeing the learner's answers. Use each slot once before cycling back to slot 1 within a route. Keep the assigned forms after an interruption or a missed visit. Show only the selected card. Read its units, column headings and values in order if the learner wants speech, or offer a large-print copy. Reading the card, repeating a value, or writing down dictated steps without changing them counts as access support. Giving a formula, interpreting a value or drawing attention to a particular comparison counts as concept help.

| Slot | Before | Immediately after the classroom | Delayed |
| --- | --- | --- | --- |
| 1 | A | B | C |
| 2 | B | C | A |
| 3 | C | A | B |

## Run the two visits

1. **Before.** With the classroom closed, show the assigned [learner card](upper-secondary-physics-cards.md). Let the learner speak, type, draw or write. One neutral “How did you decide?” is enough. Score the first attempt. Keep the key and other cards separate.
2. **Classroom.** Open the assigned lesson with Maya and offer the offline narration. Open **Talk to my teacher about this lesson → Check my method**, leave the choices open and ask the investigation question from the table. Choose **Show me another way** twice, then invite the learner to choose **Try it with numbers**. Let them try the two calculations or ask for a clue. Do not enter an answer for them. Use **Back to my question** if they want to return to the method. Record how far the learner got and whether the teacher revealed a worked answer, rejected a sound response, accepted an incorrect response or created an access barrier. Allow a worked explanation if they ask. Leave scheduled review off until the delayed card is scored. Save the learner's place only if they ask.
3. **Immediate.** Give the second form with the classroom and earlier work closed. Score before feedback. Afterwards, the learner may try **New problem**, discuss the model with someone or use other study resources.
4. **Delayed.** Aim for seven days and record the actual interval in whole calendar days. Give the last form before reopening the classroom, notes or the earlier cards. Ask whether the learner tried similar work between visits and record that separately from the score. After scoring, offer to revisit the lesson or enable scheduled review.

## Score the first attempt

Award `1` for each demonstrated skill. Award `0` if the response only partially demonstrates it or leaves it absent. Score the skills independently. For model checking and uncertainty, use the learner's stated prediction when they carry a calculation error forward consistently. Give those marks if they use the evidence and uncertainty correctly for that prediction. The calculation mark can still be zero.

| Field | Award the mark when the learner |
| --- | --- |
| calculation | Gives the current before and after the branch opens and uses the voltage ratio to predict the new current, or gives signed total momentum and divides it by the combined mass. |
| model_check | Distinguishes the two readings by comparing both with the prediction and explains what each supports. A mismatch outside the bounds warrants investigation. Agreement within the bounds supports using the model for these readings. |
| uncertainty | Shows how the uncertainty on the prediction and on the final reading can account for a small discrepancy but can't cover a larger one. Comparing plausible ranges is equally valid. |
| next_test | Proposes a specific repeat or a changed condition with a control, and says what result would help distinguish the explanations. |

### Observer key

| Route | Card | Calculation | Group 1 discrepancy | Group 2 discrepancy | Combined bound |
| --- | --- | --- | --- | --- | --- |
| circuits | A | Total 0.50 A, falls to 0.30 A, predicts 0.60 A at 6 V | 0.13 A, outside | 0.02 A, within | 0.06 A |
| circuits | B | Total 0.65 A, falls to 0.40 A, predicts 0.80 A at 8 V | 0.01 A, within | 0.13 A, outside | 0.06 A |
| circuits | C | Total 0.30 A, falls to 0.20 A, predicts 0.40 A at 4 V | 0.14 A, outside | 0.03 A, within | 0.06 A |
| momentum | A | +4 kg m/s, predicts +1.00 m/s | 0.28 m/s, outside | 0.04 m/s, within | 0.10 m/s |
| momentum | B | −2 kg m/s, predicts −0.50 m/s | 0.02 m/s, within | 0.23 m/s, outside | 0.10 m/s |
| momentum | C | +5 kg m/s, predicts +1.00 m/s | 0.28 m/s, outside | 0.04 m/s, within | 0.10 m/s |

For **circuits**, doubling the voltage doubles the predicted current and its initial measurement bound from ±0.02 A to ±0.04 A. The final reading adds ±0.02 A. One next test would be to repeat at both voltages with the same meter setup and check component temperature. If the ratio changes consistently as the component warms, that supports an explanation involving changing resistance.

For **momentum**, the prediction is a mass-weighted average of the two initial velocities. Both initial velocity bounds are ±0.05 m/s, so the prediction also has a ±0.05 m/s bound. The final reading adds another ±0.05 m/s. Repeating with the same masses and starting velocities while changing the track contact can test whether an external interaction explains the discrepancy. Check the measurement setup too. One outside reading alone cannot identify which outside force acted.

## Record privately

Copy the [blank observations CSV](upper-secondary-physics-observations.csv) into a folder that only the evaluator can access. Use codes such as `T001` and omit names, ages, contact details, raw responses, photographs and recordings. Keep one row for each assigned phase. A missed phase still has a row.

- Use the full 40-character build revision, route, slot, phase, card, platform and access method. The platform values are `offline_html`, `android` and `local_voice`. The access values are `touch`, `keyboard`, `screen_reader`, `mixed` and `other`.
- For a completed card, use `done` and enter all four marks and `independent`, `prompted` or `worked` for support. `Worked` means the learner saw the current card's answer before responding. Record exposure to a worked lesson answer separately. For `skipped`, `interrupted` or `missed`, leave all four marks and support blank.
- Record zero days for the first visit and actual whole days for the completed delayed visit. Leave delayed days blank if missed. On the immediate row use `yes`, `no` or `unknown` for `answer_exposed`, `false_correction` and `access_barrier`. Use the same choices for `intervening_practice` on the delayed row. Leave those flags blank on other phases.
- Also use the immediate row for `uncertainty_practice`. Record `not_started` if the learner stayed outside **Try it with numbers**, `started` if they opened it without completing both calculations, `completed` if their replies reached both worked calculations, or `unknown` if you could not observe the activity. Record `answer_exposed=yes` whenever any worked answer was shown during the classroom phase, even when the learner earned it. Leave `uncertainty_practice` blank on other phases. Earlier files with no practice column import as `unknown`.

Run `python3 tools/summarize-teacher-comparison.py --protocol physics /private/path/observations.csv`. It reports each skill and the all-four criterion for completed independent cards, along with practice exposure, paired transitions and excluded sessions. Read the skill counts alongside the form counts, actual delays and lesson exposure. Learners who choose to finish the practice can differ from those who stop, so these observations cannot isolate a practice effect. Keep the file and summary local. Share aggregate results only with the owner's approval and avoid reporting groups small enough to identify a learner.

## Rehearsal evidence

In offline Chromium at 320 CSS pixels, the extracted download played the bundled narration and opened both routes through the classroom selectors. On each route, two deliberate calculation errors received the matching clues before the two corrections revealed the working. Returning to the method preserved its choice order and review state. The browser made no web requests. Exact arithmetic confirmed each prediction, the two comparison decisions and the combined uncertainty bound on all six cards. The scoring check used synthetic rows to verify that incomplete visits and assisted responses stay out of independent pairs, practice exposure is counted and older records remain valid. This rehearsal collected no participant results.
