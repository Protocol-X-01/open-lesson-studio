# Figurative language in the independent tutor

A real local Qwen 2.5 1.5B baseline interpreted “the room swallowed the sound” as very loud and suggested the sound reached outside the room. It inferred that a teacher had lost control from “the classroom was a zoo”. The prompts gave neither the surrounding passage nor those details. For an unfamiliar image about evening it offered a plausible single reading without asking what supports it. [Baseline replies](figurative-reading-before.jsonl)

The written guide now helps learners start with both known expressions. A learner can ask any of the eight virtual teachers for a different prompt, request one interpretation, or practise on a fresh two-sentence passage. The practice holds back the worked reading until requested. An incorrect choice returns a clue, a supported choice invites a quotation, and a matching quotation prompts further discussion. The original example about the sound points to disappearing or becoming hard to hear as one possible reading and leaves the cause and mood open. An unfamiliar phrase explicitly described as figurative receives a method for checking nearby words. The guide leaves the review schedule unchanged.

With the same local model available, eleven turns used the written guide. The unrelated creative-writing request still reached the model. This comparison covers two authored examples and one unfamiliar phrase. Broader interpretation accuracy and independent learning outcomes remain unverified. [Repeat replies](figurative-reading-after.jsonl)

All 203 Node tests passed. Both extracted archives passed the independent keyboard journey at 320 pixels, including an incorrect choice, revision, an evidence quotation and an explicitly requested worked reading. Android staging included 1,132 existing recordings. This revision still needs an installed device check.

In the extracted Spoken Classroom archive, Chromium captured “The children all talked at once” through a synthetic microphone. Confirmation copied the transcript without changing the board. Pressing Ask selected the reading and Maya read the next question. The check made zero tutor model requests. Physical microphone and learner use remain unverified. [Speech result](figurative-reading-mic.jsonl)

Repeat the API sample with `node tools/check-teaching-modes.mjs --figurative-reading --follow-tests` and an installed local Ollama model. Run `python3 tools/check-reading-guide.py` with Chromium and Playwright for the offline route, adding `--page` for an extracted archive or `--port` for a local speech server.
