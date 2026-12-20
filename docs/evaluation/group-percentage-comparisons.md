# Comparing percentages from different group totals

In a synthetic local-model replay at `d917dee`, Qwen 2.5 1.5B calculated 4 out of 5 as 80% and 12 out of 20 as 60%, then called 60% the higher percentage. A previous reply to the same prompt chose the correct group. The written guide now uses each group’s own total and answers the original question with Group A.

The calculation compares exact fractions before formatting either percentage. It distinguishes equal rates with different counts, orders nearly equal fractions without rounding them into a tie, and asks the learner to check a zero or impossible group total. The guidance applies to explicit correct-answer counts for two named groups.

The teacher offers a new comparison with a table showing 6 correct out of 8 and 8 correct out of 16. The learner chooses a group or a tie, then explains which counts belong in each fraction. Wrong choices get a clue, and tentative choices such as “First?” preserve the active question. The worked explanation follows the reason check.

Offline Chromium at 320 CSS pixels and 200 percent text ran all eight teachers in each extracted download. Each route verified the original rates, table headers, a wrong and tentative choice, feedback before the worked explanation, an equal-rate question and unchanged review state.

The extracted spoken server used the written route for the original case, an equal rate, a near tie and a zero total. It returned guidance without a winner or percentages in hint and check modes. A creative control reached local Qwen 2.5 1.5B with cloud access disabled. All 231 Node tests, both archive inventories, the media check and the catalogue check passed.

| Browser archive | SHA-256 |
| --- | --- |
| Open-Lesson-Studio-offline.zip | `626545131d5d75ce3ec9f7558df2183cee49837ac3bee4d582868afd44bbb135` |
| Spoken-Classroom.zip | `f0f853e523026673a87ac4d520e2622b9edad80aeaabf53f079893e62762fc65` |

## Combining groups with different totals

The overall percentage uses all the correct answers over all the answers. For 8 out of 10 and 18 out of 30, this is 26 out of 40, or 65%. If only two different percentages are known, the teacher asks for the group sizes. When the sizes and rates are stated, it recovers the correct counts first. A fractional correct-answer count is a cue to ask for the original tally because the stated rate may have been rounded.

In one replay of the preceding `945dc7c` spoken download, local Qwen 2.5 1.5B computed the raw-count example correctly. It supplied 80% for a case missing group sizes and 35% for the equivalent case with rates of 80% and 60% and group sizes of 10 and 30. The rebuilt download used the written route for these cases and six additional checks. Hints and check prompts asked about the counts and totals without giving the result. A separate creative prompt still reached the local model.

From the worked explanation, **Try a new combined rate** opens a fresh table. Averaging the group percentages and using only the bigger group each elicit a different clue. The reason check comes before the explanation. Both extracted downloads passed this exchange with all eight teachers at 320 CSS pixels and 200% text, including tentative and revised answers and unchanged review schedules. All 239 Node tests passed. The replay used synthetic typed inputs. Human learning outcomes, new speech input and native Android for this addition still need their own checks.

### Choice accessibility and physical Android browser check

At `3f300a1`, the question field names all three positions in the rate practice and returns to two positions for the reason check. All three rates are available to the speech controls. Linux Orca announced both field labels, the clue for the third answer, the reasoning question and correction, the worked explanation and the request for missing totals. Chromium exposed the table caption, column headers, row headers and values in its accessibility tree. The Orca evidence records speech requests with host audio isolated.

The [keyboard regression](../../tools/check-accessibility.py) passed at 320 and 1280 CSS pixels. It checks the field’s accessible name, all three speech-control options, the table row header, and the two-choice transition. All eight offline teacher journeys also passed in each exact archive.

Both downloads passed Robin’s route on a physical Android 15 handset with 4 KB pages, Chrome 159, a 406 CSS-pixel viewport and 200% text. The temporary USB loopback tab checked the table, three speech-control choices, typed revisions, the worked 32 out of 40 calculation, a request for missing group sizes and unchanged review state. The tab blocked external requests. Native Android, TalkBack, microphone recognition and audible voice playback still need checks for this revision.

| Browser archive at `3f300a1` | SHA-256 |
| --- | --- |
| Open-Lesson-Studio-offline.zip | `02e1d9d008394d914fbfc96b19949673ab27790d453cf63248aa1da022f93948` |
| Spoken-Classroom.zip | `16c62c7a807fd40e4c999d6af040841bc02fd533296665a3f2b1830b57f13e8c` |

### Spoken positions and editable replies

At `5ee31fd`, Read aloud gives each option its own position. The three rates are read as “First. 80%”, “Second. 70%”, and “Third. 90%”. The microphone dialog opens as **Speak a reply** at this point and puts the transcript in the editable question field. A browser rehearsal supplied a synthetic “Third” transcript and checked that both recording and **Add to reply** preserved the exercise. **Ask** then elicited the clue about using only one group. The [voice regression](../../tools/check-device-voice.py) checks the requested utterances and confirmation flow. It uses a controlled transcript and device voice stub.
