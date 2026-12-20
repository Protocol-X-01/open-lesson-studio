# Independent review of teacher comparisons

This pack is ready for a private facilitator rehearsal. Use it with an independent educator or family only after the owner authorises the session and clears the build for that audience. No participants have been recruited. The reference classroom is `49ff628cc1ab8fec3d8cae260879974a690c8bcb`. Its offline ZIP SHA-256 is `dde9cda19560d88be1868aec79992fb7f44b2c103479c9aa1c978526265f8b32`. Extract the entire ZIP before opening `Open-Lesson-Studio.html`. [Package evidence](android/regional-49ff628.md)

The question for reviewers is whether the learner can use the idea in a different situation and still explain it later. Watch whether they recognise when the evidence supports a conclusion. This small pilot can reveal answer leakage, inaccurate feedback, confusing controls and promising teaching prompts. It cannot establish a learning effect. The comparison offers a second prompt and a second speaker, so it cannot isolate which difference mattered.

## Set up the visit

- Select one route for each learner. Use the [learner cards](teacher-comparison-learner-cards.md) and show only the assigned card at each visit. Keep this facilitator guide and its worked key out of view until the final card is finished.
- Use an empty local browser profile or a fresh test classroom. Keep the site offline for the main activities and leave the optional review plan off. Use paper, pointing, talk or typing as the learner prefers. Read the words exactly and provide access support without suggesting a reasoning step.
- Use a local code such as `T001` only to join the three observations. Record no names, ages, provided accommodations, contacts, profile identifiers, dates of birth, raw answers, images or audio. Keep completed rows outside the repository. Any separate software issue should use invented wording and an empty classroom for reproduction.
- Ask the learner whether they want to continue, including before the later visit. Treat a skipped task, interruption or missed visit as missing evidence. Keep the learner’s scores private. A brief adult rehearsal can check whether the cards and instructions are understandable before any learner visit.

| Route key | Where to go in **School courses** | Ask in the teacher view |
| --- | --- | --- |
| `cups` | England → Year 1 → Mathematics → Measure at the play café → **Stand the cups side by side** | Why must the cups start together? |
| `tiles` | US · California → Grade 1 → Mathematics → Build a trail for toy animals → **Measure a path in equal tiles** | What if the tiles overlap? |
| `editorial` | US · California → Grade 7 → English → Edit a student editorial → **Evaluate evidence** | Can I say the new crossing caused the shorter wait? |

Within each route assign the next available slot in order. Reuse the sequence after slot six. Assign before the first card and keep the allocation if someone stops. This rotation spreads the three card versions across visits and conditions. It does not establish that the cards have equal difficulty or that the groups are comparable.

Use the revised cards only with this pinned rehearsal. The earlier `c3ac225` rehearsal used different cards. Keep any records from it under their original build and protocol.

| Slot | Classroom activity | First card | New situation | Later situation |
| --- | --- | --- | --- | --- |
| 1 | `single` | A | B | C |
| 2 | `compare` | A | B | C |
| 3 | `single` | B | C | A |
| 4 | `compare` | B | C | A |
| 5 | `single` | C | A | B |
| 6 | `compare` | C | A | B |

## Run the visit

1. **Before.** Give the assigned first card before opening the lesson. Ask “How did you decide?” once if the learner only gives an answer. Give no feedback yet.
2. **Classroom.** Choose Maya as the active teacher. Open the assigned lesson, then **Talk to my teacher about this lesson** and **Check my method**. Leave that method question unfinished. Ask the route’s inquiry from the table. On `single`, choose **Show me another way** and explore Maya’s question. On `compare`, choose **Compare with Daniel** and explore both questions. In either activity the learner may choose **Hear this reply**, read, draw or use ordinary materials. Give each condition the same opportunity to work with its prompt or prompts, up to about five minutes. Ask “What would you try?” once and otherwise let the learner choose. Use **Back to my question** and check that the original method question is there. Keep the worked answer closed. If a learner asks for it, allow help and record what was seen.
3. **Immediate.** Close the classroom and give the assigned new-situation card without lesson notes. Score the card before giving any feedback. Ask the learner what helped and what they would change about the classroom. Record only whether they could name or show a useful step, any barriers that can be reproduced with fictional data and whether the teacher gave away a result or claimed a wrong reason was right.
4. **Delayed.** Aim for three to seven days and record the actual interval. Give the third card before reopening the lesson, any notes or the previous cards. Ask how they would check the result with another person. Record any remembered intervening practice as `yes`, `no` or `unknown`. Close with the worked key and let the learner revisit the lesson or show a different solution.

After the delayed card, an adult reviewer can try the same inquiry with their own natural voice in the separately installed local speech classroom. Observe what happens when the app mishears a word. Check whether the reviewer can hear or read the draft, change it, add it to the question field and decide when to submit. Note whether the exact command was heard, corrected or abandoned. If an approved local model is available, the reviewer can also ask it an unlisted follow-up, propose a competing explanation and ask what would distinguish the two. Compare the reply with a repeatable measurement or the written evidence in the lesson. Keep these checks separate from the card scores and retain no recording or transcript. Use invented wording to reproduce an incorrect explanation, an unexpected model reply or a control that could not be reached.

## Score the learner’s explanation

Score the claim and reasoning separately. A learner can show the method by moving objects, pointing to a sketch, speaking or writing.

| Card | Correct claim | Justified method |
| --- | --- | --- |
| `cups` A and B | The higher top does not settle which object is taller when the bases are at different levels. | Explain what the raised base changes. Put the objects on the same level or measure each from its own base using the same unit. Merely saying “move them” is partial. |
| `cups` C | The green sign is taller. | The bases are on the same level, so the higher top shows the taller sign. |
| `tiles` A and B | The count alone does not establish the length. | Explain the fault shown on the card. Overlap counts some distance twice and a gap leaves some distance unmeasured. Show how to lay equal pieces end to end and check both ends. |
| `tiles` C | The path is four cards long. | The four equal cards cover the path exactly once, from one end to the other, with no gaps or overlap. |
| `editorial` A and B | The wait or attendance changed. The observation alone cannot establish the proposed cause. | Name the second change in the card and propose a comparison that addresses it. For example, compare counter setups with similar numbers of classes or use the same announcements when comparing signs. |
| `editorial` C | The groups finished sooner with two taps in these trials. | Cite the repeated direction of the result. Name a relevant check before broadening the claim, such as testing different group sizes or fields with different water pressure. |

Accept another sound method. Record a wrong claim as `incorrect`, a claim that cannot be determined as `unclear`, and reasoning as `justified`, `partial` or `absent`. A neutral re-read, pointing support or the one “How did you decide?” question still counts as `independent`. Conceptual hints make an answer `prompted`. Seeing a solution beforehand makes it `worked`. Use the strongest help received. If the teacher disclosed a worked solution during the lesson, also record that as lesson exposure separately from assistance on a card.

## Record and interpret

Copy the [blank CSV](teacher-comparison-observations.csv) to a private folder. Enter one row for each assigned card, including explicit missing rows. Use the same classroom revision hash and platform on each row of the session. Platform means `offline_html`, `android` or `local_voice`. Access means `touch`, `keyboard`, `screen_reader`, `mixed` or `other`. Use `before`, `immediate` or `delayed` for the visit, `0` days for the first two visits, and the actual whole days for the delayed card when done. Status is `done`, `skipped`, `interrupted` or `missed`. Leave claim, reason and support blank when the task was missing. The three lesson flags apply only to the immediate row. Use `yes`, `no` or `unknown` for them and for intervening practice on the delayed row, and leave those fields blank on other rows. Use `unknown` when the observation was unavailable. The optional voice check uses a separate observation and does not change the card records.

Set `answer_exposed` when the learner sees a worked answer during the lesson. In a private issue note, distinguish an answer the learner asked to see from one that appeared early. Set `false_correction` when feedback rejects a sound explanation or accepts an incorrect one. Set `access_barrier` when the learner cannot complete part of the classroom activity with the controls and access options they use.

Run `python3 tools/summarize-teacher-comparison.py /private/path/observations.csv`. Report the number of assigned and completed tasks, independent justified answers, assisted answers and missing visits separately by route, condition and phase. The report gives the independently completed and justified counts for each form. Compare before and later answers within a learner only when both tasks were completed independently. Look at card versions, actual delays, lesson exposure and intervening practice within the delayed pairs alongside the counts. A row with no later visit is missing, even when the immediate task was successful. Do not report scores as learning gains or combine routes into one effect estimate.

## Rehearsal evidence

All six route and condition combinations opened through the classroom selectors in the extracted `49ff628` offline download at 320 CSS pixels. The single-teacher condition played Maya’s authored prompt, and the comparison played Maya’s and Daniel’s prompts in order. Each returned to the same unfinished method question and choice order. The review snapshot stayed unchanged, the worked answer stayed closed and the browser made no web requests.

Run `python3 tools/check-teacher-comparison-pilot.py /path/to/Open-Lesson-Studio.html` with Playwright and Chromium. Run `python3 tools/test-pilot-summary.py` to check the scoring reports with synthetic rows. The earlier `c3ac225` rehearsal covered the navigation and scoring with its original cards. No learner responses or participant outcomes were collected in either rehearsal.
