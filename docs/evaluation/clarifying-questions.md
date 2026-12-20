# Ask for the missing detail

An independent question can refer to an unnamed object, action, comparison or earlier explanation. When the whole English question fits one of those patterns and the learner has supplied no prior exchange, the classroom asks a specific question before sending any text to a model. The local API applies the same check. Questions tied to a selected lesson and explicitly included exchanges can still use their context. Full questions about a named situation continue through the usual written or generated routes.

**Edit my question** brings the original wording back into the focused field, with any draft already there left in place. **Reply with this exchange** explicitly marks the clarification and the question for the next submission. Learners can use either option with the keyboard. When speech is available, they can review the transcript before submitting. The clarification leaves the review schedule alone.

## What changed in the live sample

At `c6dccdd`, Qwen 2.5 1.5B supplied guesses for all five underspecified questions in this sample. It proposed a force for an unidentified object, introduced wires and batteries without a described device, and invented preferences for a question with no named choices. The local model also gave incorrect answers to two questions about whether the longer rectangle always has the greater area. [Baseline replies](clarifying-questions-before.jsonl)

In the repeat, all five underspecified questions received written clarifications. Both area questions reached a written investigation. Learners compare a long narrow room with a shorter wider room, then predict what changes when the two widths match. They apply the method to a gallery and a workshop and choose a comparison that varies one dimension. Each teacher offers their own way to approach the test. A learner can request the starting clue before seeing the explanation.

A complete question about two hats, a rephrased question naming a toy car and rug, and a short question with an expressly supplied earlier exchange still reached the model. Some generated explanations still need factual review. These ten questions check the route and the specific authored replies. Overall accuracy and learning outcomes remain unmeasured. [Repeat replies](clarifying-questions-after.jsonl)

## Verification

All 199 Node tests passed. Chromium at 320 pixels exercised the six written investigations and keyboard editing of a clarification on the built page and in both extracted archives. With a real local model available, both keyboard and synthetic microphone follow-ups kept the clarification local and sent only the explicitly included exchange after submission. Closing the classroom cleared that context. Orca announced the clarification and its edit action, and Enter restored the focused field. Android asset staging passed with 1,078 recordings. Installed Android and physical microphone checks on this revision remain open. [Orca check](clarifying-questions-orca.txt)

Repeat the API sample with `node tools/check-teaching-modes.mjs --clarifying-questions` and a configured local Ollama model. Run `python3 tools/check-everyday-physics.py` for the offline classroom or pass `--page` for an extracted archive. Run `python3 tools/check-independent-dialogue.py --port 4173` and add `--spoken` to test the optional speech service.
