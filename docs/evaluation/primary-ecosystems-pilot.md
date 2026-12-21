# Independent upper-primary ecosystems pilot

Use three fresh cards to check what a learner can explain before a lesson, on a new problem just after the lesson, and on a later visit. Keep this guide private from the learner and give them only their assigned prompt from the [learner cards](primary-ecosystems-learner-cards.md). Obtain the responsible adult’s permission and the learner’s agreement before starting. The learner can stop at any time.

## Assign a route and slot

| Curriculum | Open Science and select this course | Open this lesson | Observation route |
| --- | --- | --- | --- |
| England Year 4 | Follow feeding links in a woodland | Read a food arrow | `food-arrows` |
| England Year 4 | Follow feeding links in a woodland | Spot a predator that is also prey | `feeding-roles` |
| England Year 4 | Follow feeding links in a woodland | Check what changed in a habitat | `habitat-watches` |
| California Grade 5 | Follow matter through a garden | Where a plant gets its materials | `plant-materials` |
| California Grade 5 | Follow matter through a garden | Follow matter in food | `matter-paths` |
| California Grade 5 | Follow matter through a garden | Return materials to the environment | `returned-materials` |

Choose a route before any scored activity. Within each route, cycle through slots 1, 2 and 3 in assignment order. Use card order ABC for slot 1, BCA for slot 2, and CAB for slot 3. Keep the route and access arrangement consistent. Offer a spoken or drawn answer as well as writing. If an arrow is hard to draw or see, let the learner say where it starts and ends. Read a card aloud verbatim or transcribe their description when useful. Record only codes, scores and flags.

1. **Before.** Present the first card with the classroom closed. Ask the learner to show or explain their thinking. Score the first attempt before providing any content help.
2. **Immediate.** Open the assigned lesson from the extracted offline download. Let the learner choose a teacher and use narration, the model, the discussion and practice as needed. Observe whether the teacher prompts a check before giving a worked answer and whether its corrections are accurate. Close the classroom and present the second card without content help.
3. **Delayed.** Aim for seven days later. Present the third card before reopening the classroom or starting a review. Record actual elapsed days and any practice on the idea between visits. Offer to discuss the science after the last scored card.

During the lesson, flag `answer_exposed` when a teacher gives away the current task or practice answer before a clear attempt. An ordinary worked example on a different problem may be used during the lesson. Flag `false_correction` when the classroom marks a sound explanation wrong or endorses a misconception. If the learner saw a scored card or its solution before their first attempt, record the visit as `interrupted` and leave the scores blank. Keep previously offered accessible formats available, and mark `access_barrier` on the phase when an access problem prevented or hampered participation. If the learner stops partway, use `interrupted`. Use `skipped` when they decline a card and `missed` when a visit does not take place.

## Score the first attempt

Record `claim` and `reason` separately. Use `correct` for the required decision, model or plan, `incorrect` for a mistaken choice or missing required part, and `unclear` when you cannot tell what they intended. Use `justified` when they give the underlying reason specified below, `partial` for relevant reasoning that leaves a step unexplained, and `absent` when they give no relevant reasoning. Everyday words are fine when the meaning is clear. Code support as `independent` for the learner’s own reasoning, `prompted` if they needed a content clue before completing their attempt, and `worked` if they relied on a supplied step or solution. Reading the prompt aloud and recording an answer exactly as given are access supports.

| Route | A correct claim or model | What justifies it |
| --- | --- | --- |
| `food-arrows` | A thistle seed → goldfinch. B oak leaf → earthworm. C hazelnut → wood mouse. | The arrow goes from the food to the eater because the eater receives the food. Reversing the arrow to show the animal moving towards its food describes a different relationship. |
| `feeding-roles` | Yes. A beetle. B perch. C crab. | It catches and eats the first animal, then the third animal eats it. The role depends on the link. Naming only one role is partial reasoning. |
| `habitat-watches` | Fewer were seen on the second visit. Propose repeated, comparable watches without disturbing animals. A match conditions such as cloud cover. B match conditions such as wind. C match conditions such as temperature. | One pair of counts with different conditions cannot establish whether the habitat change caused the difference. Repeating watches of equal length in comparable conditions helps check whether the pattern persists. Match time and effort. Accept a suitable unchanged comparison site as part of the plan. |
| `plant-materials` | In all forms, add carbon dioxide going from air into the leaves, with light marked as energy. | Water and carbon dioxide supply material that can become part of the plant. Light supplies energy to make sugars. Accept “the carbon-containing gas the leaves take in” if the learner clearly means carbon dioxide. |
| `matter-paths` | In all forms, show a gas leaving the animal for the air and material in droppings going to the ground. | Carbon dioxide, water vapour or another correctly identified material in outward breath follows one route. Material in droppings follows another. Everyday descriptions of gas and solid waste are fine if they distinguish the paths and destinations. |
| `returned-materials` | In all forms, an arrow from soil water with dissolved minerals to the named plant’s roots. | Minerals travel with soil water into the plant through the roots. Breaking down the old plant material made some minerals available. The new plant does not take in whole scraps through its roots. |

## Use the frozen classroom

All phases refer to source `fc273e12794debe024dff1f7b6123b323e62bfb1`. Verify the archive before extracting it.

| Browser download | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `dd10f15e5e355587d326948eb705ccb6874ff3ff27b32d68ba3eaa9a76194294` |
| `Spoken-Classroom.zip` | `8f6df6f68d69940aab8381089abd8084ceb2abb19ee01a440c411685f7dfb634` |

Copy the [blank observation sheet](teacher-comparison-observations.csv) to a private folder. Keep one sheet per archive edition and record the archive digest alongside it. Use a random local code such as `T014` for each learner, and enter one row per phase. Keep names, contact details, transcripts, recordings, and raw work out of the sheet. In `days` use `0` for the first two phases and the actual number for a completed delayed visit. Leave days blank for any delayed visit that was not completed. Record `access_barrier` for each phase, `answer_exposed` and `false_correction` for the immediate phase, and `intervening_practice` for the delayed visit as `yes`, `no` or `unknown`. Use the full source hash in `build` and `offline_html` in `platform` for an extracted download.

```sh
python3 tools/summarize-teacher-comparison.py --protocol ecosystems /path/to/private-observations.csv
```

Compare independent correct and justified responses across all three phases, including the immediate-to-delayed pairs. Read form-level counts alongside access barriers, prompted or missed visits, and intervening practice. The parallel forms are designed to test the same idea using fresh situations. Their difficulty still needs independent checking. A small pilot can show where teaching, feedback or access needs improvement. Establishing a learning effect would require stronger evidence. Independent educator and family sessions are pending.

## Rehearsal

Both frozen browser editions passed the six lesson routes offline in Chromium at 320 CSS pixels, including keyboard interaction, teacher recordings and printable workbooks. The observation tool processed a synthetic assignment for each of the three rotations on every route. That run exercised 54 phase rows and six separate groups. The test suite also checks how missed visits, prompted attempts and access barriers appear in the counts.
