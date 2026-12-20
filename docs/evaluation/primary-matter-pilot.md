# Independent evaluation of the materials science courses

This pack is for a private adult rehearsal. Before running a family or educator session, confirm the owner has approved the audience and exact build, and that the adult responsible for the learner and the learner agree to take part. Stop or skip whenever the learner asks. No participants have been recruited. The study asks whether a learner can explain the science in a new situation and again several days later. It also looks for inaccurate feedback, answer leakage and access barriers. This is a small observational pilot. The forms vary in difficulty and the sequence cannot establish a learning effect.

## Choose a reference build

Use a fresh browser profile or a disposable classroom. For the browser pilot use the **Open-Lesson-Studio-offline.zip** from revision **3bfae96**. Its SHA-256 is `207d80bcb4ca39ce136f44dcfbc489a4c968aea1725467880e3683bf19ac3395`. The private [Android rehearsal of 3bfae96](android/matter-sensors-3bfae96.md) records the offline emulator checks for this revision. Record the actual build and platform for each session and keep them fixed across visits. Run classroom work offline and leave scheduled review off until the last independent card is scored.

## Assign a skill and rotate the cards

Choose one skill from the learner’s curriculum. Choose the route before seeing a response. Within each route, assign the next slot in order and restart at slot 1 after slot 3. Keep the slot if a learner stops or misses a visit. Give just the assigned [learner card](primary-matter-learner-cards.md) at each phase. Keep the [observer key](primary-matter-observer-key.md) and other cards away from the learner until the last assigned task. A family member can copy the single card onto paper or show it on a separate screen.

| Slot | Before | Immediate transfer | Delayed transfer |
| --- | --- | --- | --- |
| 1 | A | B | C |
| 2 | B | C | A |
| 3 | C | A | B |

Open **School courses** and select **England · National Curriculum**, **Year 5**, **Science**, or **US · California standards**, **Grade 5**, **Science**.

| Route | Lesson | Ask the teacher |
| --- | --- | --- |
| barriers | Choose a sieve or a filter | Why does fine sand pass through my sieve? |
| solution | Recover a dissolved solid | Does salt disappear when it dissolves? |
| residue | Recover a dissolved solid | What if both dishes leave marks? |
| sequence | Plan a separation in steps | Can I evaporate the water before filtering the grit? |
| mixing | Weigh a mixture before and after stirring | Does the sugar weigh less after dissolving? |
| resolution | Weigh a mixture before and after stirring | Does the same reading mean the wrapper weighs nothing? |
| freezing | Compare readings as water freezes | Does taking up more space make the ice weigh more? |
| boundary | Trace what left the scale | Where did the missing water go when the dish dried? |

## Run the two visits

1. **Before.** Present the first card with the classroom closed. Ask “How did you decide?” once if only a choice is given. Record the claim and reasoning before any correction. A learner can choose speech, writing, pointing or a drawing.
2. **Classroom.** Try the assigned lesson with Maya as the active teacher. Open **Talk to my teacher about this lesson** and **Check my method**, then ask the inquiry listed above. Choose **Show me another way**, let the learner explore the prompt, and return via **Back to my question**. Offer about five minutes for the same written route, with narration or access support as needed. A learner may ask for a worked answer. Record whether one appeared and whether the learner requested it. Hold off on the optional practical until the immediate card is scored.
3. **Immediate.** Close the classroom. Show the new card without notes or earlier examples. Ask “How did you decide?” once if needed. Score it before feedback. Ask the learner to show what helped or what got in the way. Log only the approved observation fields below. Learners can continue with the optional practical afterward. Record later practice if the family remembers it.
4. **Delayed.** Aim for day 7 and write down the actual interval in whole calendar days. Show the last card before opening the classroom, notes, previous cards or any due review. Record the first explanation and any remembered intervening practice. After scoring, offer to compare their explanation with the key, revisit the lesson, or try a notebook with scheduled review. Keep any notebook demonstration separate from the score.

## Record privately

Copy the existing [blank observation CSV](teacher-comparison-observations.csv) into a private folder outside the repository. Use a session code such as `T001` without a name or contact lookup. Include one row per assigned phase, including missing ones, for each session. Retain only the fields in the template. Use invented examples for issue reports. Leave names, ages, contacts, raw answers, notebook contents, voice or video and identifying screenshots out of the observation file. Keep the raw rows local. If the owner authorises sharing findings, use aggregate counts and avoid combinations that could identify a learner.

- Use the source revision, route code, slot, phase, card letter and platform. Platform is `offline_html`, `android` or `local_voice`. Use `touch`, `keyboard`, `screen_reader`, `mixed` or `other` for access. Use `0` days for the first two phases and the actual positive whole days for a completed delayed card. Leave days blank on a missing delayed row.
- Use `done`, `skipped`, `interrupted` or `missed` for status. Score only a completed card. Record the claim as `correct`, `incorrect` or `unclear` and the reason as `justified`, `partial` or `absent`. Neutral repetition, accessibility support and “How did you decide?” count as `independent`. Record concept help as `prompted` and seeing the current answer before responding as `worked`.
- Record `answer_exposed`, `false_correction` and `access_barrier` on the immediate row only. Tell the facilitator if an answer appeared before the learner tried, or if a sound reason was rejected. If they are documenting a classroom issue separately, use fictional content. Mark `intervening_practice` on the delayed row alone. Use `yes`, `no` or `unknown` for these four fields. Leave flags blank on the other phases.

Summarise locally with `python3 tools/summarize-teacher-comparison.py --protocol matter /private/path/observations.csv`. Groups are split by exact recorded build, route and platform. The report counts assigned, completed, missing and assisted work, plus comparisons within each learner for independently completed cards. Review the version counts, delay, intervening practice and answer exposure alongside the transitions. Share no scores with the learner’s peers. This protocol produces descriptive observations. The comparisons do not estimate a gain caused by the classroom.

## Educator check after the independent cards

Ask an educator to review all six lessons across the eight routes against their [lesson standards and coverage gaps](../coverage.md). In the curriculum they know, ask them to challenge one plausible misconception per lesson, name another sound explanation and see how the written guide handles it. Check whether the smallest hint gives away the choice, whether partial evidence receives a question and whether a worked explanation matches the task. Have the adult compare the two drying dishes and the before and after scale readings in the optional practicals. Ask them to explain what each comparison supports, what the markings or display leave uncertain, and how to repeat the observation fairly. A family adult may try the same inquiry by natural speech in the optional local speech classroom after the card work. Check whether a misheard question can be corrected and whether the adult explicitly submits the final text. Keep the voice and optional generated reply review separate from the learner scores and reproduce an issue with invented wording. Independent review and learner outcomes remain pending.

## Local rehearsal

The hash-pinned offline archive passed all eight keyboard routes in Chromium at 320 pixels. Each route started the lesson recording, asked the planned inquiry, received Maya’s follow-up and returned to the unfinished method with review off. The browser made no web requests. The rehearsal checked the 24 card headings and their corresponding observer key. The observation tests exercised 72 synthetic rows across the eight routes, including three rotations per route. Additional fixtures checked missing and assisted responses, intervening practice, invalid data and compatibility with the original teacher-comparison report.

Repeat with `python3 tools/check-matter-pilot.py --archive /path/to/Open-Lesson-Studio-offline.zip` using Playwright and Chromium, and `python3 tools/test-pilot-summary.py`. The pilot has no participant data.
