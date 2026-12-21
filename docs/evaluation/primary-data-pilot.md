# Independent primary data pilot

Use one lesson and three fresh cards to check what a learner can represent, conclude and explain before the lesson, just after it and about seven days later. Get the responsible adult’s permission and the learner’s agreement before starting. The learner can skip a card or stop. Keep this guide and its scoring key with the observer. Give the learner only the [assigned card](primary-data-learner-cards.md).

## Choose a lesson and card order

| Curriculum | Course under Mathematics | Lesson | Observation route | Learner card heading |
| --- | --- | --- | --- | --- |
| England Year 4 | Track temperatures at a weather shelter | Read the shelter time graph | `read-time` | Read a time graph |
| England Year 4 | Track temperatures at a weather shelter | Compare changes between readings | `compare-changes` | Compare changes |
| England Year 4 | Track temperatures at a weather shelter | Mark the reading you did not take | `estimate-reading` | Estimate a reading |
| California Grade 3 | Count and compare a school supply swap | Use the key in a picture graph | `picture-key` | Use a picture key |
| California Grade 3 | Count and compare a school supply swap | Choose a scale for a bar graph | `bar-scale` | Read a bar scale |
| California Grade 3 | Count and compare a school supply swap | Compare one bar with two groups together | `combine-categories` | Combine categories |

Assign the route before seeing a score. Within that route, cycle through slots 1, 2 and 3 in assignment order. Use card order ABC for slot 1, BCA for slot 2, and CAB for slot 3. Give one card at each visit. Offer squared paper, a pencil and a ruler, or let the learner describe the graph aloud. For a description, ask the learner to specify the axes or category labels and where they would put each mark. You can read the prompt verbatim and transcribe exactly what they say. Offer the same access supports at each visit where possible.

1. **Before.** With the classroom closed, give the first card and ask the learner to show or explain their thinking. Capture the first complete attempt before giving any mathematical help.
2. **Immediate.** Open the assigned lesson from the extracted archive. Let the learner choose a teacher and use the available tables, diagrams, narration and discussion. If the learner asks for a clue or gives a tentative answer, watch whether the teacher keeps the answer open and helps them check a specific idea. Close the classroom before giving the second card.
3. **Delayed.** Aim for seven days after the lesson. Present the third card before opening the classroom or revisiting the skill that day. Record the elapsed days and any earlier practice. Offer to discuss their reasoning after the last scored card.

Flag `answer_exposed` if classroom feedback during the lesson supplies the current task’s answer before the learner makes a clear attempt. A worked example on another task can be part of the lesson. Flag `false_correction` if the teacher marks sound reasoning wrong or endorses a misconception. An invitation to rephrase is different from marking a response wrong. If the learner saw a scored card’s solution before attempting it, mark the card `interrupted` and leave the scores blank. Use `access_barrier` for a barrier on any of the three cards, `skipped` if the learner declines a card, and `missed` if a visit does not happen.

## Observer key

Use the same scoring rules for a drawn graph and an equivalent verbal description. Score the three dimensions independently.

- `representation` is `correct` when labels, scale or key, and the marks needed for the task are all correct. Use `partial` when the main structure is usable and a label or mark is missing, `incorrect` when the scale, key or plotting is wrong, and `unclear` when you cannot tell what the learner meant.
- `claim` is `correct` for the relevant value, choice or estimate stated below, `incorrect` for a mistaken conclusion, and `unclear` when there is no clear conclusion.
- `reason` is `justified` when the learner explains the relationship that supports the claim, `partial` for relevant work with a missing link, and `absent` when there is no relevant explanation. Accept everyday words and equivalent methods.
- Use `independent` for work completed without mathematical help, `prompted` if the recorded attempt needed a content clue, and `worked` if the learner used a supplied step or solution. Reading aloud, providing an accessible format and transcribing verbatim are access supports.

| Route | Representation | Claim for cards A, B and C | What justifies the claim |
| --- | --- | --- | --- |
| `read-time` | Label time in minutes on the horizontal axis and temperature in degrees Celsius on the vertical axis. Use consistent scales and plot all four readings. | A 14°C at minute 10. B 13°C at minute 5. C 12°C at minute 10. | Locate the time first. Move to its dot and use the temperature axis to read its value. |
| `compare-changes` | Plot the three observations at 0, 10 and 20 minutes using consistent, labelled scales. | A first interval, with rises of 5°C and 2°C. B second interval, with rises of 2°C and 5°C. C first interval, with rises of 4°C and 3°C. | Find each rise from its own start and end. Compare the two rises. Accept counting up along the vertical scale. |
| `estimate-reading` | Plot and join the three measured dots. Locate the middle time named on the card and keep any marked value distinct from the measured dots. | In all three forms, a value read off the join at the requested time is an estimate. If a number is offered, the straight joins suggest A about 14°C, B about 12°C and C about 13°C. | The thermometer was not read at the requested time. An actual measurement at that time, in a repeat under comparable conditions if necessary, would check the estimate. The explanation can be justified without a numerical estimate. |
| `picture-key` | Keep three separate, labelled rows and use the key on every square. In the order the cards introduce the categories, A has 5, 2 and 3 squares. B and C each have 2, 5 and 3 squares. | A 9 joke books. B 12 yellow counters. C 15 bean seeds. | There are three squares in the target row. Each square represents the count in the key. Accept multiplying or repeated addition. |
| `bar-scale` | Label the categories and use a common zero with equal intervals of A 2, B 3 or C 4. In the order shown, A ends at 6, 10 and 4, B at 9, 6 and 15, and C at 8, 20 and 12. | A 6 crayons. B 9 sparrows. C 12 bottles. | Each of the three steps adds the same amount. Read the endpoint using the numbered scale. |
| `combine-categories` | Use labelled bars on a common scale from zero. A 20, 4 and 12 with steps of 4. B 27, 6 and 15 with steps of 3. C 18, 4 and 8 with steps of 2. | A 4 more. B 6 more. C 6 more. | Add the two named categories to obtain A 16, B 21 or C 12. Compare that total with the separate category by subtraction or by counting up from the combined count. |

## Pin the classroom and record observations

Use source `2901e0b715b6e5e0eb1e0e7cee44dbe6fd329cac`. Verify one archive before extracting it and keep the edition and digest alongside each observation sheet. Open the extracted HTML offline for this pilot. Optional speech or model checks can be run separately from the scored cards.

| Browser download | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `205669e6f82a8e5be527a553c59b5511c7c3b0a66384688fb65b997868bd44f1` |
| `Spoken-Classroom.zip` | `1e7430c8ab2a4086348b9b58a76014d1dc580a23777cdfe658026701913f6214` |

Copy the [blank observation sheet](primary-data-observations.csv) to a private folder. Use a random session code such as `T014` and one row per phase, including missed visits. Store only codes, scores and flags. Keep names, contact details, raw work, audio and transcripts out of the sheet. Use the full revision hash in `build`, `offline_html` in `platform` and `0` days for the first two phases. Enter actual elapsed days only for a completed delayed card. Leave the score fields blank for any incomplete card. Use `yes`, `no` or `unknown` for access barriers in every phase, answer exposure and false correction in the immediate phase, and intervening practice in the delayed phase. Leave each flag blank outside its named phase.

```sh
python3 tools/summarize-teacher-comparison.py --protocol primary-data /path/to/private-observations.csv
```

Read the representation, claim and reason counts alongside the complete independent attempts, which meet all three criteria without mathematical help. Compare before-to-immediate, before-to-delayed and immediate-to-delayed pairs by route. Check card-level counts, missed visits, access barriers, answer exposure and intervening practice before interpreting changes. The forms have comparable task structures and still need independent difficulty review. This small pilot can identify teaching and access problems. Independent participation and evidence of a learning effect are pending.

The packet was rehearsed with 54 synthetic phase rows covering all six routes and all three card orders. The summary kept a partly correct graph separate from a correct conclusion, excluded prompted and missed visits from independent pairs, and reported how representation changed in the completed pairs.
