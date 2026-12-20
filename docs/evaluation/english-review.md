# English review questions · 15 December 2026

The 72 delayed English questions cover 24 lessons in England and California. At 93a4abd a first mistake on a card always produced the same hint. Each incorrect option now has a question about that specific choice. In the museum summary, omitting the art display prompts a question about where visitors can show work. Omitting the loan of materials prompts a question about bringing a sketchbook. Each question leaves the remaining choices in their original spoken positions. A correction still schedules a check tomorrow.

The revision changed 92 incorrect answer options across 53 cards and 12 incorrect reasons. The original questions and correct answers stayed the same. All 144 new hints are distinct. The content checks reject a missing hint, a missing question mark or a verbatim answer in a hint. A hint can still give too much away by implication. Quotations in a reading passage are sometimes deliberately among the answer options.

## Guessing by length

For each question, sort options by length and always choose a fixed rank. If two options tie at the chosen rank, count half a point when one of them is correct. The table shows expected correct responses across 72 cards. Each first question offers three choices and each reasoning question offers two substantive choices. The separate request for an explanation is excluded. Random choice would average 24 and 36 respectively.

| Rule | First answer before | First answer after | Reason before | Reason after |
| --- | ---: | ---: | ---: | ---: |
| Fewest characters | 9 | 23 | 26 | 36.5 |
| Middle character count | 18.5 | 23 | — | — |
| Most characters | 44.5 | 26 | 46 | 35.5 |
| Fewest words | 13 | 25.17 | 27.5 | 37.5 |
| Middle word count | 15.5 | 23.67 | — | — |
| Most words | 43.5 | 23.17 | 44.5 | 34.5 |

The [baseline](english-cues-before.jsonl) and [repeat](english-cues-after.jsonl) split the results by region. Each array runs from shortest to longest. Run [check-review-cues.py](../../tools/check-review-cues.py) on the checkout or pass an earlier pathways file with `--pathways`. The edits used these same questions. The counts describe surface cues in this set and cannot establish how learners choose, whether other shortcuts work, or whether the revisions improve learning.

## Classroom checks

[The offline browser test](../../tools/check-reviews.py) uses synthetic due dates. Across 306 written cards it selects each incorrect answer first on separate paths, checks the hint and the text passed to speech synthesis, and verifies the disabled choice and remaining order. The classroom page and both extracted ZIP files passed. The typed explanation test also passed on the classroom page. The speech script checks use a simulated device voice. Actual audio quality, assistive technology on these revised options and independent educator evaluation remain open.

## Worked examples for secondary English · 16 December 2026

Three review rotations in each of six lessons now include a different worked example. England’s Key Stage 4 set practises changes in word choice, structural patterns and contrasting accounts. California’s Grades 9–10 set practises survey coverage, competing explanations and tracing evidence to independent observations. The teacher responds to a correct choice, a misconception or a request to work it out. The learner then returns to the original reasons in the same order or to their written draft.

[The classroom browser check](../../tools/check-explain-first.py) ran 1,080 written example paths and 432 choice-based example paths across 216 cards. It checked returning to the original task, keeping drafts out of saved data and leaving the next review date in place if help had already been counted. [The saved review cycle](../../tools/check-science-review-cycle.py) exercised six English lessons in each extracted archive with `--secondary-english`. It saved after a worked example on synthetic day 1, completed fresh questions on days 2 and 5 and checked that no review was due on day 4.

[The desktop Orca check](../../tools/check-orca.sh) with `ENGLISH_EXAMPLE_ORCA=1` selected an incorrect example response in each course. Orca announced the question, the response with its explanation, and the original first reason after focus returned. This used synthetic keyboard input in Chromium. The general keyboard and scoped axe checks also passed at 320 and 1280 pixels.

For educator review, ask a learner to explain what transfers from the alarm example to a new verb in a fresh passage, or how they would reach people missed by a survey held at one event. Ask how they came to that answer and repeat with another short example after a delay. Independent educator and family evaluation remains open.

The Android rehearsal tracks installed splits, offline review dates and the reproducible unsigned build for this revision. [Android rehearsal](android/secondary-english-357ea48.md)

## Worked examples for England Key Stage 3 and California Grade 7

England’s drama lessons revisit what a gesture suggests, how a pause changes a line, and how a repeated stage image links scenes. California’s editorial lessons revisit the difference between a proposal and its evidence, what makes a comparison fair, and whether a revision addresses an objection. Each of the six lessons has a fresh worked example for each of its three review rotations.

The offline browser check now covers 1,170 written example paths and 468 choice-based example paths across 234 cards. Both extracted downloads passed the saved review cycle for all 12 secondary English lessons. On simulated days 1, 2 and 5 the checks verified the one-, three- and seven-day intervals, with no review due on day 4. Orca announced the drama and editorial example prompts, responses and first restored reasons in synthetic keyboard runs. The prior Android rehearsal covers the Key Stage 4 and Grades 9–10 revision.

For an independent check, give the learner a fresh task before opening the review. Ask what they would try and why. After the worked review, give them a second task and use its prompt again with new details on a later day. Give the learner time to explain aloud, use a partner, or write or point to the relevant evidence.

| Course | First task | Later task | What to listen for |
| --- | --- | --- | --- |
| England drama | Play “I’m glad you came” first while pulling up a chair, then while turning away. Ask how the same words could sound different. | Play “Go on, tell us” first while making space in a circle, then while looking at the exit. Ask which detail changed the impression. | The learner points to a visible action and explains how it can affect interpretation. Several readings are possible if the learner can connect each one to what the audience sees or hears. |
| California editorial | An article says the cafeteria is usually loud, based on readings taken during one pep rally. Ask what else the editor would want to measure. | An article says the art room is usually crowded based on a count during an open house. Ask what records would make that claim stronger. | The learner asks for repeated observations on ordinary days and names what to record. An explanation of why the special event might differ shows more than identifying the event alone. |

Record whether the learner explained independently, explained after a prompt, or needed another worked example. These tasks are prepared for educator and family evaluation.
