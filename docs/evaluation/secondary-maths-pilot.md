# Independent evaluation of the secondary maths courses

Use this pack to examine how a learner explains an equation step or reads a function in a fresh situation. The lesson and each card use different examples. The three forms rotate across visits because difficulty may differ. A small observational pilot can show where a learner got stuck or what they could explain. It cannot establish that the classroom caused a change.

This pack is ready for a private adult rehearsal. Before inviting an educator or family, obtain the project owner's approval for the audience and build. The responsible adult and learner need to agree to take part. Let the learner skip, pause or stop and offer the same classroom access afterwards. No participants have been recruited.

## Choose a build and route

The browser reference is **Open-Lesson-Studio-offline.zip** from revision **6ecc968**, SHA-256 `08a1fa1f34121ae8e9115f471cd29ae5b8ddfefed52543576793d81c45d83f74`. Extract the whole ZIP to hear the bundled recordings. Use a fresh browser profile or disposable classroom and keep the recorded build and platform fixed across visits. Run the classroom offline. Keep scheduled review off until the delayed card is scored. The [3bfae96 Android plot rehearsal](android/matter-sensors-3bfae96.md) covers an earlier classroom revision. The current pilot was rehearsed in Chromium.

Choose one route before seeing any answers. Assign the next slot within that route and restart at slot 1 after slot 3. Keep the assigned slot if the learner misses a visit. Show only the [learner card](secondary-maths-learner-cards.md) for that phase. Keep the [observer key](secondary-maths-observer-key.md) and other cards separate. Read tables in row order or offer an accessible copy if needed. Give the same values and headings without pointing out the useful operation. On the interval route, the table supplies the two recorded coordinates. Give the times and totals in the same order if reading aloud. The score measures what the learner can infer from those readings.

| Slot | Before | Immediate transfer | Delayed transfer |
| --- | --- | --- | --- |
| 1 | A | B | C |
| 2 | B | C | A |
| 3 | C | A | B |

In **School courses**, choose **England · National Curriculum → Key Stage 3 → Mathematics → Balance the theatre workshop** or **US · California standards → Grade 8 → Mathematics → Read the park and aquarium logs**.

| Route | Lesson | Ask the teacher |
| --- | --- | --- |
| balance | Keep the equation balanced | Why do I have to subtract from both sides? |
| brackets | Expand a whole bracket | Why does the number outside brackets multiply both terms? |
| equate | Find an unknown on both sides | Why subtract the same x term from both sides? |
| cancel | Find an unknown on both sides | What if the x terms cancel on both sides? |
| mapping | Check each input in a trail log | Can two inputs share an output in a function? |
| initial | Recover the start of a sensor log | Is the first reading always the initial value? |
| rate | Compare two sensors fairly | Does a higher first reading mean a faster rate? |
| interval | Compare two sensors fairly | Does the plot prove a constant rate? |

## Run the two visits

1. **Before.** Show the first card with the classroom closed. Ask “How did you decide?” once if needed. Score the first claim and explanation before giving feedback. Let the learner answer by speech, writing, pointing or drawing.
2. **Classroom.** Open the assigned lesson with Maya, offer narration if useful and select **Talk to my teacher about this lesson** and **Check my method**. On the interval route, choose **Read the table**, open **Plot the readings**, and let the learner trace a point or use the matching table row. Ask the route question, choose **Show me another way**, and use **Back to my question** to return to the problem. Let the learner try it. Offer about five minutes, with more or less time if needed. Record if a hint gives away an answer or if a worked answer appears, even if it was requested. A learner who asks to see the working can do so. Keep the in-app **New problem** until after the immediate card.
3. **Immediate.** Close the classroom and show the new card without previous notes or examples. Score before feedback. If the learner wants to explain what helped, ask what they used to decide which equation step or table value mattered. Afterwards they may use the in-app new problem or any other resources. Record remembered intervening practice at the later visit.
4. **Delayed.** Aim for day 7 and record the actual interval in whole calendar days. Show the last card before opening any classroom review, notes or earlier cards. Score the first explanation. Afterwards offer to revisit the lesson, compare methods or try scheduled review if the learner wishes.

## Record privately

Copy the existing [blank CSV](teacher-comparison-observations.csv) into a private folder. Assign session codes such as `T001` with no name or contact lookup. Include one row per assigned phase, including missing ones, for each session. Keep names, ages, contacts, raw answers, notebook contents, recordings and identifying screenshots out of the file. Use invented examples if you need to report a problem. Keep rows local. If the owner authorises sharing results, share aggregate counts and leave out groups small enough to identify an individual.

- Record the exact source revision, route, slot, phase, card and platform. Use `offline_html`, `android` or `local_voice` for platform and `touch`, `keyboard`, `screen_reader`, `mixed` or `other` for access. Set days to zero on the first visit. Enter the actual positive whole days for a completed delayed visit and leave days blank on a missing delayed row.
- Use `done`, `skipped`, `interrupted` or `missed` for status. Score completed cards only. Choose `correct`, `incorrect` or `unclear` for the claim, and `justified`, `partial` or `absent` for the reason. Neutral access support counts as `independent`. Use `prompted` if the facilitator gives concept help and `worked` if the learner sees the current card's answer first. A worked **lesson** answer goes in the observation flag and does not automatically disqualify a later independent card.
- On the immediate row alone, use `yes`, `no` or `unknown` for `answer_exposed`, `false_correction` and `access_barrier`. On the delayed row alone, do the same for `intervening_practice`. Leave flags blank on other phases. Use `unknown` where a phase or issue could not be observed.

Run `python3 tools/summarize-teacher-comparison.py --protocol maths /private/path/observations.csv`. The summary groups by exact build, route and platform. It separates missing and assisted work, reports paired results when both cards were completed independently, and shows the actual interval, lesson answer exposure and intervening practice. Read the card counts beside the transitions. An apparent gain can reflect differences between cards, repeated practice, or selection of learners who returned.

## Adult review after the cards

Ask an educator who knows the relevant curriculum to check the [lesson coverage and gaps](secondary-algebra.md), the answer key and whether forms place similar demands on learners. Ask the adult to test a misconception the lesson should recognise and offer a different sound explanation. In the equation route, try an equality-preserving step other than the one offered. In the function route, try an explanation with the right grouping or units and try changing an initial choice. In the interval route, compare two plausible histories that fit the same readings. Check whether the teacher explains what a new observation could disprove. Record if the teacher advances too early, corrects a sound response or gives an answer before a learner tries.

An adult can separately try the optional local speech classroom with natural speech after the score is recorded. Test an edited transcript and make sure pressing Ask is a separate step. Where a generated model reply is used, review its accuracy separately. No educator or family results are available yet.

## Local rehearsal

Chromium at 320 CSS pixels completed all eight routes in the hash-pinned offline ZIP. The checker verified 24 learner card identifiers, the observer key and the planned inquiries. Each route played its bundled narration, reached a different explanation or prompt, and returned to the original method with review disabled. The interval route kept the selected point in the plot while Maya compared two histories with matching endpoints. The cancellation route returned from Maya’s comparison of fixed lengths to the original equation method. The page made no web requests. The observation tests exercised every maths slot and phase with 72 synthetic rows, and separately checked assisted and missed responses.

Run `python3 tools/check-matter-pilot.py --protocol maths --archive /path/to/Open-Lesson-Studio-offline.zip` with Python, Playwright and Chromium. Run `python3 tools/test-pilot-summary.py` to check the observation summary. The rehearsal used synthetic records only.
