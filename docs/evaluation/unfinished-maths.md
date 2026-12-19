# Starting clues for unfinished maths exercises

Six synthetic learners asked for a starting clue while working on England’s Year 3 fractions exercises or California’s Grade 3 area exercises. They used the normal classroom pace and asked in their own words. In one local Qwen 2.5 1.5B run at `29d6357`, all six replies were generated. Three disclosed the result. The ribbon reply told the learner which ribbon piece was longer, the tenths reply gave the final fraction, and the worktop reply supplied the full area calculation. [Baseline replies](unfinished-maths-before.jsonl)

The six exercises now have two written clues each. A question must ask for help and match the activity’s cues, or be a short request such as “How do I start this problem?”. The first clue gives the learner something to draw, mark or count. **Show me another way** offers a second clue. **Back to my question** restores the same unfinished question and choices. The clues leave the review schedule alone. An active transfer problem keeps its own clue.

| Exercise | First move |
| --- | --- |
| Compare one piece | Draw matching whole ribbons before marking the cuts |
| Share a collection | Make a space for each equal group, then share buttons |
| Keep the tenths the same size | Mark the original and new shading differently on one strip |
| Cover a panel with unit squares | Draw each row and check the fit |
| Tile the room in rows | Sketch the rug and use a side to plan the rows |
| Split an L-shaped floor | Mark the boundary between the two rectangles |

In the repeat run, all six first requests and all six follow-ups returned the authored clues. None disclosed the result. An unrelated pinwheel question still reached the model, which produced a reply that failed the clue format check. The classroom displayed a general reflection prompt. A separate free-form question about a paper bag returned generated prose that incorrectly described an arch as the bag’s support. Free-form accuracy remains open. The result applies to these six exercises and this small synthetic run. [Repeat replies](unfinished-maths-after.jsonl)

For an unmatched clue request in these six courses, the local model receives the learner’s question without the selected exercise or teaching example. The generated clue must be a short guiding question and cannot explicitly label a result. Those checks do not verify the meaning of the question. A clue that names no result can still be leading or inaccurate.

Offline Chromium restored the original method question and choices after both clues for each of the six exercises. Both extracted archives passed the same journey. The library-wide check also verified 1,008 teacher comparisons. All 194 Node tests passed. No learner participated in these checks.

To repeat the model sample, select an installed local Ollama model and run `node tools/check-teaching-modes.mjs --unfinished-maths --follow-hints`. The browser check is `python3 tools/check-measurement-inquiries.py`.

The pinwheel clue and paper-bag explanation were followed up in [the everyday physics evaluation](everyday-physics.md).
