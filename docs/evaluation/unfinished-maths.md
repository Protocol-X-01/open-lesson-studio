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

## Keeping worked material out of generated clues

Recognised clue requests such as “Give me a hint: what is 12 + 3?” now reach the written calculator in hint mode. A similarly framed question about a pinwheel gets an authored observation prompt. For requests that still reach the optional model, the tutor sends the learner’s current question and, when appropriate, the course and lesson titles. Earlier replies, lesson teaching text, practice prompts and figures stay out of the generated-clue payload. Authored follow-ups can still use their local lesson context.

The response check accepts one guiding question and replaces explicit proposed answers such as “Could x = 5 be the answer?” with a written study prompt. Tests cover answer wording, equations and a valid observation question. The check catches these tested forms. A language model can still imply an answer in other ways.

In a small before-and-after sample using local Qwen2.5 0.5B, both calculation clues and the pinwheel clue moved from the model route to written replies. The open-ended story title still reached the model. The request about an unmatched equation step fell back to a written study prompt in both runs. These were synthetic questions, and the generated replies vary between runs. [Local model sample](hint-handoff-qwen-0.5b.jsonl)

All 209 Node tests passed. Both rebuilt ZIPs passed the six offline regional keyboard routes. The calculation browser check passed in the extracted offline ZIP and on the extracted Spoken Classroom server connected to the test model. It checked that the framed addition clue leaves the total open. These browser runs did not exercise microphone recognition or a new Android build.

The pinwheel clue and paper-bag explanation were followed up in [the everyday physics evaluation](everyday-physics.md).
