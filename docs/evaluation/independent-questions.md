# Fresh questions and one-turn follow-ups

The [probability rehearsal](chance-and-changed-outcomes.md) covers the difference between a future streak, the next independent toss and a draw after an item is removed.

The [group-percentage rehearsal](group-percentage-comparisons.md) follows up on that run’s inconsistent percentage comparison with exact offline feedback and practice using different denominators.

Ten synthetic questions outside the previous physics sample covered shadows, boats, area, melting, poetry, figurative language, interpreting data and incomplete references. Qwen 2.5 1.5B ran locally in Ollama with cloud access disabled. The baseline at `099655a` shortened the shadow when the torch moved closer, repeated the premise that all metal sinks, and inferred a cause for an unspecified object stopping. One request for a tiny poem returned a long, repeating draft that ended mid-line. [Baseline](independent-questions-before.jsonl)

A trial changed the independent-question instructions to emphasise checking the premise, asking for missing information and answering the specific kind of request. The model still gave wrong shadow and area explanations, asserted that big ships sink, and substituted several guesses for a clarifying question about motion. The trial prompt was removed. Each phase is one unseeded pass through the sample, so the transcripts do not establish an overall accuracy rate or a reliable improvement from changes to wording. [Trial prompt replies](independent-questions-candidate.jsonl)

Two written discussions now cover changing shadow size and why a metal ship can float. In the shadow investigation, the learner keeps the toy and screen still while moving the light, then considers how a different screen distance changes the result. In the flotation investigation, the learner compares shapes made with equal pieces of foil and works out how a hollow hull can push aside enough water to support its weight. Both use the existing prediction, evidence and reasoning flow with a different coaching prompt from each of the eight teachers. [Questacon’s light demonstration](https://www.questacon.edu.au/whats-on/events/science-time-light-1) · [OpenStax on buoyancy](https://openstax.org/books/university-physics-volume-1/pages/14-4-archimedes-principle-and-buoyancy)

In the repeat, both new topics received written explanations and the other eight still reached the model. The area reply substituted width alone for length alone, the unexplained change in motion became a guess about a rubber band, and the mirror reply confused reflection of light with loudness. The graph reply correctly declined to infer causation from association. Independent generated answers that stop at the model’s output limit now show a study prompt offering a smaller question. A controlled server test verifies that the partial text stays off the board. [Repeat replies](independent-questions-after.jsonl) · [NIST on correlation](https://www.nist.gov/glossary-term/21291)

After a generated reply, **Reply with this exchange** selects the existing one-turn context checkbox and focuses the question field. It leaves any draft in place. Sending is separate, the next answer clears the checkbox, and closing the classroom clears the exchange. The feature leaves learner review unchanged.

With the real loopback model, Chromium passed both the keyboard and synthetic microphone follow-ups at 320 pixels. The speech service transcribed “My toy car stopped when it reached the rug.” The board stayed on the first reply through recording and confirmation. Explicit submission sent only that reply and its question along with the new question. A fresh classroom visit sent no context. Physical microphone and Android checks on this revision remain open.

All 198 Node tests passed. The five offline investigation paths passed at 320 pixels on the built page and both extracted archives. To repeat the model sample, select an installed Ollama model and run `node tools/check-teaching-modes.mjs --independent-questions`. With Chromium and Playwright, run `python3 tools/check-independent-dialogue.py --port 4173` against a running local classroom. Use `--spoken` to exercise the synthetic microphone input through the optional local speech service.

The [next clarification sample](clarifying-questions.md) followed up on references without context and on the rectangle comparison.

The [melting and echoes evaluation](ice-and-echoes.md) followed up on the reflection error and measured comparisons.

The [figurative reading evaluation](figurative-reading.md) followed up on the unsupported interpretation of the story line.

The [heat and averages follow-up](temperature-and-mean.md) replaced invented melting times, misleading explanations of temperature and a false mean check in a fresh local model sample.

## Fair comparisons, interval speeds and percentage change

A new 16-turn synthetic sample ran against the `e609715` classroom and a candidate with three new written routes. Qwen 2.5 1.5B Q4_K_M ran locally in Ollama 0.34.0 with cloud access disabled. The installed executable listed the model but could not start inference. An isolated llama.cpp b13304 CPU runner restored it in a temporary directory. Both samples used the same model digest and the same prompts. The generated turns were unseeded. [Ollama 0.34.0 release](https://github.com/ollama/ollama/releases/tag/v0.34.0) · [llama.cpp b13304 release](https://github.com/ggml-org/llama.cpp/releases/tag/b13304)

| Probe | Baseline observation | Verified written route |
| --- | --- | --- |
| Ball weight and bounce height | The reply accepted weight as a plausible cause before the comparison could isolate it. The follow-up confused one-ball and two-ball comparisons. | Keep the ball and release height fixed to compare surfaces. Use another pair of drops and distinguish a result for one ball from a claim about every ball. |
| Equal interval speeds | The reply called the motion steady. On follow-up it allowed a stop but suggested checking only the same overall duration. | Compare interval averages, consider a trip with a pause and use a halfway timing in a fresh toy-car problem. |
| Percentage change | The check calculated that 10% of 50 is 5, then called the increase from 50 to 60 a 10% increase. The hint asked about the already known final count. | Check the claim against the original count. Give a clue without revealing 20% in hint or check mode. Provide the worked calculation when asked to explain. |

The final extracted spoken server passed the six affected turns with the real model configured. They returned written lesson or calculation replies. Four new probes used different objects, timing, or counts and reached the same routes. In both final extracted downloads, Chromium at 320 CSS pixels verified keyboard navigation, typed follow-ups, wrong-to-correct transfer, reasoning and unchanged review state. All 221 Node tests, both archives and all 1,380 recorded lesson tracks passed.

The other turns remain model-dependent. This sample still found unsupported claims about mixing water and graph scales. In the repeat the model invented a school enrolment and reported ten respondents as the whole class. The weighted-mean and rectangle checks also illustrate why generated reasoning needs separate review. The rehearsal covers selected typed turns and synthetic scenarios. Spoken use, physical Android and learning outcomes require separate validation.

| Download from this rehearsal | SHA-256 |
| --- | --- |
| Open-Lesson-Studio-offline.zip | `d0a4bef32d94fee53edef26a014152b8f44caf75e329997c4447d2c2c6379654` |
| Spoken-Classroom.zip | `4f5e44671d3f0e70cf8d0eb82c2d5d443abaa3c06012a5b5454e1686cdf6d4bc` |

## Reporting what a school poll measured

The earlier local-model replay invented a school enrolment, then rewrote eight out of ten respondents as 80 percent of the class. A written reading activity now keeps the numerator, denominator and group together. Each teacher asks a different question about whose answers were collected or whose views might be missing. The learner can ask for a newsletter sentence, then try a new poll and choose a stronger way to sample the school. Each incorrect choice receives a clue before the worked explanation.

The extracted spoken server used the written route for the original example and a different poll expressed with number words, under all eight teachers. A model endpoint configured to fail recorded zero requests from these turns. In both extracted archives, offline Chromium verified keyboard navigation, both retries, the original count in the report, an unchanged review schedule and no reuse of that count in a fresh classroom. All 223 Node tests and both archive inventories passed. This rehearsal used typed input and synthetic prompts.

| Download from this rehearsal | SHA-256 |
| --- | --- |
| Open-Lesson-Studio-offline.zip | `26ae520f83b5bf3f900137165fb9345a2bbc01cf40e43b1c2b81a15b87946b44` |
| Spoken-Classroom.zip | `2a27a6c8d2593f098141b089a3508cad2c144fd5d14661759ea4579304ea1afb` |

## Compare heights, percentages and counts

The earlier model replay treated equal bar heights as equal counts, then described bars of equal height on a percentage axis as showing different percentages. The written activity asks what the vertical axis measures and what 100 percent represents. Learners first compare 40 percent of ten people with 40 percent of forty. They then switch to a chart that counts people and test whether six from each of two differently sized groups gives equal counts.

All eight teachers offered distinct prompts. Both extracted downloads passed keyboard navigation, wrong-choice clues, worked transfer and unchanged review state at 320 CSS pixels. The charts expose their labels and values as a table with row and column headers. AT-SPI exposed both tables and Orca requested the units and values together, including “Percent who joined column header 40%” and “Number who joined column header 6”. The isolated rehearsal moved focus to the table before using keyboard navigation.

The extracted spoken server passed two initial phrasings, the follow-up about the denominator and both exercise stages under every teacher without reaching its configured model endpoint. All 224 Node tests, both archives and 1,380 recorded tracks passed. This rehearsal covers browser interaction, screen-reader speech requests and typed authored replies. Physical Android, natural speech recognition and learner outcomes remain open.

| Download from this rehearsal | SHA-256 |
| --- | --- |
| Open-Lesson-Studio-offline.zip | `1720a3c85040a5dec0109604abc86a2d0320bc59ef818f32f8931b270057826e` |
| Spoken-Classroom.zip | `8ad11909d37a4353051c54d537ebcd8ca77bcb121ad3043311671a411aee15c6` |

## Use a water measurement to test a prediction

In the model replay, the tutor treated 22 °C as the mean of 10 °C and 30 °C. Another run gave a misleading explanation about temperature differences and energy transfer. For two equal masses of liquid water under the ideal model, the midpoint is 20 °C. The measured 22 °C is two degrees higher. The written reply distinguishes that gap from evidence about what caused it. The simpler explanation keeps the stated temperatures and the gap.

The learner plans a comparable repeat, then tests a different prediction using 100 grams at 14 °C and 300 grams at 22 °C. Each teacher supplies a different way to reason about the weighted mean. Repeating a wrong answer keeps the active clue and choices available. After a correct prediction the learner sees the working and checks which further observations could help distinguish a cause.

Both extracted downloads passed keyboard checks for all eight teachers, including simpler wording, spoken-choice draft matching with synthetic text, repeated wrong answers, worked transfer and unchanged review state. The extracted server checked the original and a fresh decimal example under every teacher. It handled the authored turns and hint requests without contacting its configured model endpoint. The 225 Node tests include a regression check for the California course’s own temperature hint. Both archive inventories and the media inventory passed.

| Download from this rehearsal | SHA-256 |
| --- | --- |
| Open-Lesson-Studio-offline.zip | `c7f77bc32eeab570de8ecc8357ec95fde8908b56de7fe9efd046bccf04f2c5f7` |
| Spoken-Classroom.zip | `6a28a5374d9cef5c81d6078fb225aadc1884329c8eb7f9b7f7afabb40cbab28a` |
