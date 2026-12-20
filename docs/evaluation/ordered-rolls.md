# Counting ordered rolls

The baseline used classroom source `60a6a74` and Qwen 2.5 1.5B Q4_K_M, model digest `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`. Ollama 0.34.0 ran on the CPU in a private loopback session. The installed executable lacked its inference runner. An isolated copy of the official Linux distribution supplied it. Each generated answer was one unseeded sample. [Ollama Linux documentation](https://docs.ollama.com/linux)

| Synthetic question | Observed generated reply | Written path |
| --- | --- | --- |
| Are sums of 3 and 8 equally likely? | Suggested listing pairs but left the comparison unanswered. | Counts 2 of 36 for 3 and 5 of 36 for 8. |
| Why do 2 then 5 and 5 then 2 count separately? | Distinguished the order but also claimed the first roll affects the probabilities of the second roll. | Identifies the first and second positions and keeps both rolls independent. |
| What is the chance of a sum of 10? | Included (6, 6) and gave 4 out of 36. | Lists the three qualifying pairs and gives 3 out of 36. |
| What is the chance of a sum of at least 9? | Gave 15 out of 36. | Counts 10 out of 36. |
| Can I have a hint for a sum of 5? | Returned a general prompt about naming what is known. | Starts with a grid and a question about when its cells have equal chances. |
| What is the chance of a sum of 10 from two loaded dice? | Invented face weights of 0.1 on the first die and 0.15 on the second. | Asks for the individual face chances before calculating. |

The fair model applies to two explicitly independent fair rolls on faces 1 through 6. Loaded dice keep the same possible totals but require known face probabilities for a weighted comparison. The written path still recognises an impossible or certain total when that follows from the stated face range.

The offline teacher uses **Compare two spinner totals** to start fresh practice on fair spinners with four sectors. A follow-up uses two piles of three cards and asks the learner to compare sums and explain why the first pile matters. All eight teachers offer distinct prompts. Repeated mistakes in the follow-up keep a clue in view until the learner revises or asks to see the explanation.

The exact extracted downloads passed 16 teacher walkthroughs at 320 CSS pixels with text at 200%. Checks included a typed request for a hint, repeat errors, a new context, a reason check, a loaded-dice question and an unchanged optional review plan. The packaged spoken server returned written replies for all 11 target and held-out questions and used Qwen for two unrelated creative questions. The held-out set included equal totals, an upper bound, an impossible sum, a repeated pair and two loaded-dice questions.

All 232 Node tests passed. The evaluation covers these phrasings, assumptions and examples. The matching Android package passed the typed lesson, transfer and reasoning walkthrough on an offline 16 KB emulator. Natural speech, physical testing of this package, independent learner outcomes and other generated probability questions remain open. [Android rehearsal](android/ordered-rolls-f6d60f3.md)

| Browser archive | SHA-256 |
| --- | --- |
| Open-Lesson-Studio-offline.zip | `6b38d0974e26836e54ef9a95ccbaa0b67ff00e3264ece0a7b8e10b05e470daa4` |
| Spoken-Classroom.zip | `af401e92b4f1a8d107232e6e7c82082c75c920df74c4146e73787501025a335d` |
