# Independent upper-secondary computing evaluation

Use this pack to observe whether learners can explain a program’s behaviour and apply the idea in a different situation. The England routes cover logic, distinguishing tests and branch priority. The California routes cover iteration, procedures and input validation. Each learner does one route. Give the [learner cards](upper-secondary-computing-learner-cards.md) individually and keep the [observer key](upper-secondary-computing-observer-key.md) separate.

This pack is prepared for a private rehearsal. Obtain the project owner’s approval before inviting educators or families. In a session involving a child, obtain responsible-adult permission and the learner’s agreement before recording observations. Offer a pause or a way to stop throughout. No participants have been recruited.

## Select the build and one lesson

Use the offline HTML ZIP from classroom revision `a2512a755ee34afc1da94fd6a0b626e655307afe`, with SHA-256 `81aae6b83d2e402298dfaba614b9a769c4bf7a290e38dcc1ddd7c40533fd172e`. Extract the whole ZIP so narration is available. Use a fresh offline browser profile with a fictional notebook and review off. Keep the same platform, teacher and build for both visits. Record observations from later builds separately. [Verified rehearsal](android/rhythm-a2512a7.md)

In **School courses → England → Key Stage 4 → Computing**, open **Test a theatre cue simulator**. In **School courses → US · California → Grades 9–12 → Computing**, open **Build a library pickup planner**. Use Robin for the England teaching dialogue and Rafael for California. Offer the available narration.

| Route | Lesson | Classroom activity |
| --- | --- | --- |
| rule | Translate a cue into logic | **Test your lighting rule**. Predict one output, run the rule with the reversed pause term, then compare the two versions against all eight inputs. Use **Discuss this run with my teacher**. |
| fault | Find the test that catches a fault | **Run the cue tests**. Predict and compare the outputs for one case where the versions agree and one where they disagree. |
| priority | Repair a priority rule | **Repair the cue priority**. Predict the result with both flags on, then run the same input with each branch order. Check all four inputs after the change. |
| trace | Process every pickup slot | **Trace your pickup list** with 3, 0, 2. Predict and trace the first two slots. Use **Discuss this run with my teacher**, then compare with an empty list. |
| capacity | Reuse the capacity check | **Test the procedures separately and together**. Run the sum alone, use its returned value, and test the capacity procedure directly with a value one over the limit. |
| missing | Keep missing counts visible | **Test the pickup planner**. Leave one count blank, enter a known zero in a different slot, then fill the missing value and compare the feedback. |

Choose the route and assign the next slot before seeing the learner’s first answer. Use each slot once per route before repeating the order. If a learner interrupts or misses a visit, keep the card assignments.

| Slot | Before | Immediately after | Delayed |
| --- | --- | --- | --- |
| 1 | A | B | C |
| 2 | B | C | A |
| 3 | C | A | B |

## Run the two visits

1. **Before.** Show only the assigned card with the classroom closed. Let the learner speak, type, draw or write. Reading the card aloud, enlarging the text or writing down a dictated response without editing it counts as access support. Suggesting an input, rule or intermediate answer counts as concept help. Ask “How did you decide?” once if the learner gives a bare answer.
2. **Classroom.** Work through the selected lesson and method check, then open the activity in the table. Ask the learner to predict a result before they run the activity. Let them try inputs and ask for help in their own words. Record a worked lesson answer, false correction or access barrier when it occurs. For **rule** and **trace**, record any mismatch between what the learner ran and the inputs or result the teacher describes. Once the activity ends, close the classroom and set the previous card and working aside.
3. **Immediate.** Present the assigned fresh card with the classroom material closed. Score the first attempt before discussing the solution.
4. **Delayed.** Aim for seven days and record the actual whole days elapsed. Present the last card before reopening the classroom, earlier cards or notes. Record related practice since the first visit. After scoring, offer a return to the lesson and optional review.

## Score and store privately

Use the observer key to score the result and reasoning separately. Mark `claim=correct` when the requested results are correct, `incorrect` for a definite error or omitted part, and `unclear` when there is no interpretable answer. Mark `reason=justified` when the response explains how the rule or test produces those results, `partial` when it gives some relevant reasoning, and `absent` when it gives none. Credit an equivalent solution. Reserve the independent criterion for correct and justified first attempts without concept help.

Copy the [blank observations template](teacher-comparison-observations.csv) to a private folder. Use codes such as `T001`. Omit names, ages, contact details, raw responses, photos and recordings. For a software issue, write a fictional reproduction and keep it out of the observation CSV.

- Record one row for each of `before`, `immediate` and `delayed`. A complete card is `done`, with a result, reason and support score. Use `independent`, `prompted` or `worked` for support. `Worked` means a solution to that transfer card was given before the response. For `skipped`, `interrupted` or `missed`, leave those scores empty.
- Enter `offline_html` for the rehearsal platform and `touch`, `keyboard`, `screen_reader`, `mixed` or `other` for access. Use the full 40-character build revision. The build, route and assigned slot stay fixed. Use zero days for the first visit rows and the actual delay on a completed delayed row. Leave the delayed day field blank if the visit was missed.
- Use `yes`, `no` or `unknown` for `answer_exposed`, `false_correction` and `access_barrier` on the immediate row. `answer_exposed` refers to a worked answer in the classroom, even if the learner earned it. Use the same three choices for `intervening_practice` on the delayed row. Leave the flags blank in other phases.

Run `python3 tools/summarize-teacher-comparison.py --protocol computing /private/path/observations.csv`. The summary counts completed and missing visits, reports independent correct and justified attempts by card, and compares paired independent attempts. Read changes alongside the form, actual delay, lesson exposure and intervening practice. The cards have different contexts and difficulty may vary. Small samples or differences between visits do not establish a learning gain. Keep the files local and share aggregates only with the owner’s approval.

## Rehearsal

In Chromium with networking disabled and a 320 CSS pixel viewport, all six routes opened from the school selectors in each verified download. The keyboard walkthrough played the six recordings and ran the activity in each lesson. Robin’s cue discussion and Rafael’s pickup discussion used the selected run. The broader browser check repeated both discussions with each of the eight teachers. The walkthroughs preserved review state.

The card checks verified each branch, test case, total and capacity decision against the observer key. The summary tests used synthetic observations for all three rotations in every route. They checked that a correct result without justified reasoning stays out of the criterion, that a prompted result stays out of independent pairs, and that a missed visit stays visible in the counts. All 228 classroom tests and both archive inventories passed. The results cover materials and classroom operation. Independent learner outcomes and the equivalence of the rotated forms still need evidence.
