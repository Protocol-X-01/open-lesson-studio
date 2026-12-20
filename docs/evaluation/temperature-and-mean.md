# Follow-up on model errors in heat and averages

Four unfamiliar synthetic questions exposed errors in the local Qwen 2.5 1.5B Q4_K_M classroom at `bd85517`. These four now have written or exact-calculation routes in the browser and local server. The opening replies lead into a smaller test or a calculation the learner can check. The full test included fourteen prompts and used one unseeded pass before and one after, with Ollama 0.34.0 on loopback and cloud access disabled. [Ollama release](https://github.com/ollama/ollama/releases/tag/v0.34.0)

| Learner question | Observed model reply | Written or exact reply |
| --- | --- | --- |
| How many minutes longer will the ice last inside a dry towel? | Suggested about thirty extra minutes without a measurement. | Time both matching cubes and compare when the last solid ice disappears. The difference depends on the wrap and conditions. |
| Can ice and water coexist at 0 °C, and must added energy warm the mixture straight away? | Said further heating would immediately warm the mixture and proposed a comparison using purported 100-degree ice. | In a slowly warmed, stirred sample of pure ice and water at ordinary air pressure, the amount of ice can change while the thermometer stays near the melting point. |
| Why does a spoon feel colder than wood when their starting temperatures match? | Attributed the feeling to moving air molecules and the position of the thermometer. | The explanation distinguishes the starting reading from the faster transfer of energy away from skin touching metal. |
| Is the mean of 3, 7 and 8 equal to 9? | Said 9 was correct, then reported 8 divided by 3. | The exact arithmetic rejects 9 and asks the learner to add the values and count them. It leaves the result for the learner to work out. |

The two new thermal discussions include a prediction, a clue after an incorrect choice, a different prompt for each teacher and a new evidence question. Mean checks cover short lists of signed decimals. When a learner supplies a proposed value, the classroom checks the value against the list and offers a method prompt. [Phase changes](https://openstax.org/books/physics/pages/11-3-phase-change-and-latent-heat) · [Thermal conduction](https://openstax.org/books/college-physics/pages/14-5-conduction)

In both fully extracted browser downloads, Chromium verified all four openings and both new thermal practice paths with the network off. The wrong choice received a clue before the corrected choice opened the worked explanation. The review snapshot stayed unchanged. All 216 Node tests and the exact archive checks passed. Android evidence remains tied to the earlier classroom revision. [Android rehearsal](android/regional-49ff628.md)

The archived browser inventory kept 3,413 entries byte-identical and recorded two updated classroom source entries, `quantity.js` and `science.js`. The comparison records no rights decisions. [Browser inventory delta](browser-rights-e6911cc.json)

Four additional phrasings reached the authored or arithmetic routes through the server in the extracted spoken download. The negative-mean example initially reached the model, which added the signed values incorrectly. The parser now recognises an explicit question about whether a proposed mean equals a given value, and the revised check passed.

## Follow-up on two underdetermined predictions

The same real model run gave an unsupported prediction for a cooler cup of water placed under a fan, and it guessed a definite shadow outcome without knowing which direction things moved. Both cases now have scoped written investigations. The evaporation activity distinguishes the effect of water temperature from the effect of airflow and asks for a fair comparison. The shadow activity asks for the final positions and gives the learner a different screen position to reason about. [USGS evaporation measurement](https://www.usgs.gov/publications/instructions-measuring-rate-evaporation-water-surfaces) · [Smithsonian light and shadow activity](https://hte.si.edu/Activities/HTE_ActivityGuide.pdf#page=15)

Chromium opened both investigations in each extracted download with the network off. The new transfer questions gave a clue after an incorrect choice and a worked explanation after the corrected choice. The review snapshot stayed unchanged. In the extracted spoken download, two further phrasings returned written replies in answer and hint modes with zero model requests. All 218 Node tests passed. This verifies the written routes for tested phrasing. General model accuracy and independent learner outcomes remain unmeasured.
