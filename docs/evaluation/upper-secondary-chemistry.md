# Conservation of mass pilot

Use this sheet after learners have tried the regional chemistry sequence. Ask each learner to explain their answer before opening the worked checks. Present the probes privately and record any assistance separately from independent work. Use the later probe on another day, without showing the answer key to the learner beforehand.

## England · Key Stage 4

- **New setting.** A simulated solid gains 2.2 g solely by taking up material from an enclosed volume of air. A learner predicts that the solid and all the original air together gain 2.2 g. Draw the two boundaries and evaluate the prediction.
- **Later probe.** A closed-system model reports 41.5 ± 0.2 g before and 41.1 ± 0.2 g afterwards. Can the true masses be equal under these bounds? What would you check if the two allowed intervals were separated?
- **Worked checks.** The solid gains 2.2 g and the air loses 2.2 g. The combined change is zero. The ranges in the second probe are 41.3–41.7 g and 40.9–41.3 g. Both allow exactly 41.3 g. Separate ranges warrant checking the balance and whether all matter stayed inside the measured boundary.

[GCSE combined science subject content](https://www.gov.uk/government/publications/gcse-combined-science)

## California · Grades 9–12

- **New setting.** A paper model uses N₂ + 3 H₂ → 2 NH₃. Show the nitrogen and hydrogen tallies. With exactly enough hydrogen, how much ammonia can 0.5 mole of N₂ produce if NH₃ has a molar mass of 17 g/mol? Show how the answer relates to the atoms on both sides.
- **Later probe.** A different closed paper model starts with 28 g of nitrogen and 10 g of hydrogen. It consumes all the nitrogen and 6 g of hydrogen to form ammonia. A learner assigns all 38 g to ammonia. Evaluate that claim and account for the whole 38 g.
- **Worked checks.** Both sides have two nitrogen atoms and six hydrogen atoms per equation as written. The one-to-two ratio converts 0.5 mole of N₂ to 1 mole of NH₃, which has a mass of 17 g. In the second probe, 28 + 6 = 34 g of ammonia and 10 − 6 = 4 g of hydrogen remains. These add to 38 g.
- **Known amount.** A sample already contains 1.5 moles of sodium chloride, with a model molar mass of 58.5 g/mol. Find its mass and show which units cancel. On another day, use a sample that already contains 0.60 mole of sulfur dioxide, with a molar mass of 64 g/mol. A student divides 64 by 0.60. Explain how the size and units of that result help you spot the error.
- **Known-amount checks.** The samples have masses of 87.75 g and 38.4 g. For sulfur dioxide, 0.60 mole has less mass than one mole. Multiplying by grams per mole cancels moles. Dividing grams per mole by moles leaves grams per mole squared.

[California HS-PS1-7](https://www2.cde.ca.gov/cacs/id/web/29145)

## Record for a pilot

For each probe, distinguish the first answer, the first reason, changes after the learner checks their reasoning, and any prompt or tool used. Ask whether the text or narration made formulas, bounds and units easy to follow. Use anonymous records with an agreed retention period. Invite an educator to check whether the work shows understanding of the standard and a family to check whether they can follow the activity independently. These probes are authored for future evaluation. Participant outcomes are pending.

The [two-visit pilot](upper-secondary-chemistry-pilot.md) separates learner cards from the observer key and rotates three forms in each region.

## Offline rehearsal

Each downloadable edition passed 48 teacher-and-lesson journeys at 320 CSS pixels in Chromium, covering six lessons with all eight teachers. The browser played all six bundled lesson recordings. The tutor checks exercised wrong answers, follow-up clues, response previews, reasoning and opening the worked solution. With the notebook enabled, a separate test advanced the saved review schedule on simulated days 1, 4 and 11. These runs used automated input and file-based playback. The later checks below cover synthetic microphone use and the installed Android classroom.

## Teacher questions and local model comparison

At the earlier chemistry revision, six sample questions about lesson concepts had no written inquiry response. The six lessons now accept questions about oxygen uptake, escaped gas, measurement overlap, atom tallies, surplus reactants and mole ratios. Each teacher offers a different question. Learners can compare two ways to think about the topic, try a smaller calculation, and return to their original method. Both browser downloads passed all 48 teacher-and-lesson journeys with the starting choices, unfinished writing and saved review unchanged during the detour. Two teacher comparisons played in order in each edition.

On the spoken download, the local recogniser transcribed both synthetic questions, one in Robin’s British voice and one in Maya’s American voice. Editing the transcript and using it left the response unsubmitted until Ask. The only browser POST for each conversation was to loopback transcription. A separate API comparison gave identical written responses with Qwen 2.5 1.5B available and unavailable over 96 pairs of initial and follow-up questions. A creative prompt confirmed that the local model could generate a response.

In the initial model run, a question about a sealed box incorrectly elicited the claim that an apparent drop in the balance reading proved matter was lost. The current classroom gives a written response about repeated readings, a reference measurement, the system boundary and uncertainty. The corrected response matched with the model enabled or disabled. These are synthetic tests for this sample. Physical-device review and independent learner and educator evaluation are pending.

[Local inference runtime identity](https://github.com/ggml-org/llama.cpp/attestations/81337316)

The installed Android rehearsal covered typed questions, two recorded teachers, a tentative answer, correction and advancing to a review for each curriculum. [Exact Android rehearsal](android/chemistry-d47ecda.md)

## Phone and tablet browser rehearsal

The two browser ZIPs from `d47ecda` played Maya’s and Daniel’s recordings in order for the England escaped-gas lesson and California moles-to-grams lesson. Touch tests ran in Linux WebKit with iPhone 15 portrait and landscape, iPad Mini portrait and iPad Pro 11 landscape profiles, and in Chromium with an Android tablet profile. With a short viewport, the teacher left a tentative numerical reply editable. Returning to the lesson restored the original method choices in the same order, with the learner’s unfinished working and seeded review date preserved. The local archives made zero HTTP requests. Repeat with `python tools/check-mobile-media.py --chemistry PATH_TO_EXTRACTED_HTML`.

In the `d47ecda` rehearsal, “Why use the balanced equation before working out the grams?” opened the recorded comparison. “How do I convert product moles to grams?” fell back to the method-choice prompt.

The staged project site also exercised Save offline classroom on the two portrait WebKit profiles and the Chromium Android tablet profile. After removing Daniel’s escaped-gas recording from the browser cache, Repair offline copy fetched the file list and that recording alone. With the origin disconnected, both teachers played to completion and the cache served verified byte ranges for both recordings. The existing story and flashcard checks ran alongside this check, and saving, repairing and removing the offline copy preserved the notebook. Repeat with `bash tools/stage-pages.sh NEW_SITE_DIR` and `python tools/check-web-offline.py NEW_SITE_DIR`.

Physical iPhone and iPad Safari, Home Screen relaunch, VoiceOver, on-screen keyboard behavior and audible pronunciation remain to be checked.

## Converting an already known amount

The California lesson now gives separate guidance for using a balanced equation to find moles of product and for converting a known amount of product to grams. The second route starts with what grams per mole tells you about one mole. All eight teachers offer recorded ways to reason about that conversion. The first sample is smaller than one mole and the second is larger. Feedback addresses relabeling the given number, using the mass of one mole and dividing. Each worked calculation follows a definite answer, and the learner can return to the original problem with the same method choices, working and review schedule.

The two rebuilt browser downloads passed 56 offline chemistry journeys each across all eight teachers and played six lesson recordings and three teacher comparisons. The local speech pack transcribed the new question in a synthetic American English sample. Editing or confirming the transcript left the original method open until Ask. A repeat comparison matched 112 initial and follow-up replies with and without local Qwen 2.5 1.5B. The creative control exercised model generation. These tests used simulated input and no participant data.

The `5e5e56c` downloads rebuilt byte for byte. Both passed the phone and tablet browser profiles above and the existing delayed-review sequence on simulated days 1, 4 and 11. The staged offline site repeated the save, repair, playback and notebook checks. The browser rights worksheet records 4,695 open decisions and links the eight new clips to the California lesson. Physical-device and participant evidence still applies only to the revisions on which it was collected.
