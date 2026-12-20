# Everyday physics in the virtual classroom

A repeat of the [unfinished maths sample](unfinished-maths.md) surfaced a misleading answer about a paper bag and a generic response to a request for a pinwheel clue. A wider baseline at `7ea0071` asked the local Qwen 2.5 1.5B model six everyday physics questions, with two phrasings per topic. The model attributed the bag’s support to a seam ridge or trapped air, contradicted itself about which tower would tip, and claimed a pinwheel cuts through the air to create wind. Two other explanations did not identify the governing mechanism. The separate observation request received a generic question after the model’s draft failed the hint format check. [Baseline replies](everyday-physics-before.jsonl)

| Topic | Explanation | Question to test the idea |
| --- | --- | --- |
| A folded paper bag | The unfolded bottom gives it a flat base supported by the table. | Can the bag stay upright if the downward line of its weight passes beyond the table edge? |
| The base of a tower | The wider base gives the downward line through the centre of mass more room before it crosses the support edge, when the towers are otherwise alike. | Which side needs a longer foot if the weight acts beyond the right edge? |
| A pinwheel in a breeze | The breeze pushes on the slanted blades. Part of the push acts sideways around the pin and turns it. | If a card keeps the wheel still, does the breeze still push the exposed blades? |

The first two explanations use static equilibrium. The third uses the turning effect of a force around a pivot. [OpenStax static equilibrium](https://openstax.org/books/university-physics-volume-1/pages/12-1-conditions-for-static-equilibrium), [OpenStax torque](https://openstax.org/books/university-physics-volume-1/pages/10-6-torque)

Each discussion offers a prediction, a comparison and a choice about how to test one variable. The learner can request a different coaching prompt from each of the eight teachers. A correct comparison opens a question about how to test the idea. The worked explanation stays behind the learner’s choice or an explicit request to see it. An observation request can start with a clue that leaves the mechanism open. These discussions leave the current review schedule unchanged.

With the same local model installed, the six opening questions, 18 follow-up turns and one starting clue received written replies. An unrelated request for fictional stamp club names still received generated prose. The sample checks routing and authored content for these questions. Free-form accuracy and learning outcomes need separate evidence. [Repeat replies](everyday-physics-after.jsonl)

All 196 Node tests passed. Offline Chromium at 320 pixels passed the keyboard journeys on the built page and both extracted downloads. With the optional local speech service, Chromium accepted the synthetic recording “Why does a pinwheel spin?”. Confirmation copied the transcript to the composition field and the board stayed unchanged until submission. The answer came from the written route with zero requests to the tutor API. Physical microphone input, assistive technology, Android on this revision and independent learner use remain unverified. [Speech check](everyday-physics-voice.jsonl)

To repeat the live sample, select an installed Ollama model and run `node tools/check-teaching-modes.mjs --everyday-physics --everyday-followups`. For the offline check, run `python3 tools/check-everyday-physics.py` with Playwright and Chromium installed. Pass `--page` to test an extracted archive.

The [next sample of independent questions](independent-questions.md) tested a wider range of prompts and added written discussions for shadows and floating ships.
