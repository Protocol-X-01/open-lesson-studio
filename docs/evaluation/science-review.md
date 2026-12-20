# Science review · 15 December 2026

All 54 written science cards now have a separate offline question for each wrong choice. The 108 prompts cover 18 England cards, 18 US cards and 18 shared cards. Compared with b0eebe2, 17 question stems, 20 sets of alternatives, nine reasoning sections and five explanations changed. All answer and reasoning keys stayed the same.

When a learner changes both magnet orientation and cart spacing, Maya asks “If the motion changes, how will you know which change mattered?” The learner can reconsider the comparison before seeing the explanation. The response follows the chosen option. A choice alone cannot establish why a learner picked it.

## Can option length give the answer away?

The [baseline](science-cues-before.jsonl) and [repeat](science-cues-after.jsonl) count expected correct choices out of 54 when ranking by length, splitting ties evenly. Arrays run from shortest to longest.

| Guessing rule | Before | After | Random |
| --- | ---: | ---: | ---: |
| Longest answer by characters | 23.67 | 17.67 | 18 |
| Longest answer by words | 25.50 | 18.17 | 18 |
| Middle answer by characters | 17.17 | 20.67 | 18 |
| Longest reason by characters | 33.50 | 28.50 | 27 |
| Longest reason by words | 31.50 | 27.50 | 27 |

The middle-length cue grew stronger. Regional results vary and the same small set informed the edits. These measurements cannot establish learning or rule out other clues.

```sh
python3 tools/check-review-cues.py --subject Science --shared courses/stem.json courses/large-numbers.json
```

## Checks

All 120 Node tests passed. Chromium exercised seven outcomes per written card across 306 cards in the built classroom and each extracted archive, including simulated read-aloud checks. The separate explain-first check passed 2,142 paths on the built page. The tests simulate a due review without waiting days.

With a local speech server running, repeat the [playback check](../../tools/check-choice-hint-voice.py) using its port.

```sh
python3 tools/check-choice-hint-voice.py --port 4173
```

At 320 × 640 with reduced motion, Chromium completed local speech playback for the rabbit shadow and magnet cart retries. The requests contained the question, the selected hint and only the two remaining choices. This used button input. Microphone recognition, audibility, physical Android devices, independent teaching review and learner understanding remain unverified for these changes.

English and science now cover 126 of 306 written cards with choice-specific prompts. Mathematics and computing still have 180 cards with general hints. Picture checks are separate.

## Primary science investigations · 16 December 2026

[Six cases](primary-science-cases.json) exercise the existing [Year 3 and Grade 3 courses](../coverage.md). England uses separate beams, a point source with a parallel card and screen, and two ways of producing the same shadow height. California uses invented sled trials, freely rolling carts with fixed magnets, and a scoring rule for a model dock. These activities add practice within the existing map. The teacher checks a response to the stated task. Moving a control alone earns no credit and cannot establish understanding.

- All 133 Node tests passed. An opening prediction with a reason previously reached a general prompt in the shutter lesson. The teacher now asks for evidence. The [phrase checks](science-paraphrases.json) passed 66 authored cases across both stages, including 18 primary cases.
- Run `python tools/check-science-inquiry.py --primary --page index.html --axe PATH_TO_AXE_MIN_JS` with Playwright and Chromium. The page and each extracted offline edition passed at 320 pixels with networking disabled. Each run checked all 35 combinations, reset, keyboard interaction, a detour and return, retries and unchanged review state. All eight teachers gave distinct teach-back prompts on the final lesson. Automated axe scans found no violations in the selected states. The secondary suite also passed on the main page.
- With the local speech server running, `python tools/check-spoken-science.py --primary --port PORT` checked one [synthetic utterance and response](primary-science-speech.json). The draft waited for approval and a separate ask action. Maya read the question followed by both options in display order.

These checks leave child speech, independent learning outcomes, screen reader use on these activities, physical Android testing and Play testing open.

## Checking the experiment setup · 16 December 2026

Previously, a learner could set the wrong distance and receive the same teacher prompt as someone using the requested distance. **Check my setup** uses the current controls on all 12 primary and secondary prediction boards and their 12 evidence questions. The card comparison accepts two configurations, giving 25 target configurations in total. With multiple differences, the teacher picks the nearest target by number of differing controls, breaking ties in the written order. It points out one setting at a time. When the controls match, it offers an observation question. There is no inference that a previous measurement was taken.

The 30-hour globe and second camera questions ask learners to reason beyond the model. Their prompts distinguish the simulated day and photo interval from the imagined cases. Learners can use the built-in button or a small set of explicit English requests. This is authored guidance. There is no model call or new learner record for a setup check.

- Run `tools/check-science-inquiry.py` in both modes, with and without `--primary`. The checks exercise every authored target, change each control independently, request guidance by keyboard and text, and check that the prompt, option order and review snapshot are unchanged. Each stage also checks all eight teacher names on its final board. Run with `--page` for extracted editions and `--axe PATH_TO_AXE_MIN_JS` for automated accessibility checks.
- Run `SCIENCE_ORCA=1 bash tools/check-orca.sh` with Playwright in the selected Python environment. The initial focusable paragraph made Orca repeat the guidance. After grouping the text, the isolated Chromium session announced the daylight comparison once in the captured utterance and continued to the retry, explanation and teach-back.
- [Two synthetic speech runs](science-setup-speech.jsonl) use separate confirmed spoken misconceptions, followed by the setup button with automatic reading enabled. The test checks the exact text sent to Maya’s local voice. It does not measure pronunciation or recognition of a child asking for help.

All 133 Node tests passed. Both stages passed offline in the main page and in each extracted ZIP at 320 pixels. The main page also passed the selected axe checks. Physical Android, TalkBack and independent learner evaluation remain open.

## Explaining a choice · 16 December 2026

A learner can select the right option for the wrong reason. In the daylight follow-up, only sunset changes. “It gains one hour because both times moved” now prompts a check of the sunrise marks. The learner can inspect the model again, revise the choice or request the worked comparison. The two choices keep their positions. A learner who revises a previous belief gets a neutral comparison unless the new statement itself raises a recognised misconception.

The [60 authored cases](science-explanations.json) target known gaps in the offline investigation function. With the new fixtures and prompts in place, the [previous dialogue code](science-explanations-before.jsonl) returned no investigation reply for 48 explanations and challenged the discarded idea in 12 self-corrections. Other classroom features could still have responded. The [updated dialogue code](science-explanations-after.jsonl) matched the intended prompts for 12 revisions, 24 suspect claims and 24 comparisons. Reproduce with `node tools/score-science-explanations.mjs`. This is development coverage. The prompts and checks were written together. These results cannot establish accuracy on new language or learning gains.

- 136 Node tests passed, including rejection of unrelated examples, cross-lesson claims and questions in the evidence round. The previous 66 paraphrase cases still passed. The rules look for short English phrases and local negation. They may misread complex sentences, quotations or a change of mind expressed differently.
- Both stages passed offline keyboard checks on the main page and each extracted edition. The main page passed the selected axe scans, including the explanation prompt. The checks cover stable choice order, an unchanged review snapshot and deliberate access to the worked explanation.
- [Two synthetic voice runs](science-explanations-spoken.jsonl) used `tools/check-spoken-science.py --reason` with and without `--primary` and a local classroom port. The transcript required approval and a separate ask. Maya spoke the question and both options. Neither run posted to a language model. Child speech and physical Android remain untested in this change.
- The isolated Orca daylight run announced the follow-up, the question about the sunrise marks and the requested worked comparison. Reproduce with `SCIENCE_ORCA=1 bash tools/check-orca.sh`.

## Guided practice during delayed science review · 16 December 2026

All three written review variants in each of the 12 regional primary and secondary science lessons now offer an analogous problem. These 36 examples bring the [coverage map](../coverage.md) to 30 lessons with guided examples across subjects. The learner can revise the original draft after a correct answer, a wrong choice or a request for help. The teacher gives a worked comparison in each case. Opening a guided problem counts as support once. Correct practice cannot extend the review interval.

The validation checks for literal reuse of prompts, answer keys, both reason choices and worked explanations across all three variants. It caught a direction phrase repeated from a puppet question during development. This check does not establish conceptual independence. All 138 Node tests passed, including checks of answer length patterns and speech choices.

- `tools/check-explain-first.py` passed on the main classroom and both extracted editions. Each run checked 306 cards, 3,978 reasoning paths and 450 guided example paths. The 36 new examples account for 180 of the latter. The speech assertions in this suite inspect the script sent to a simulated device voice.
- `tools/check-science-review-cycle.py` used a synthetic opt-in notebook, a fixed London clock and page reloads on all three editions. After seeding 12 supported tasks on day zero, each first review used a guided example on day one. The next variant was due on day two. Independent answers then scheduled day five. Nothing was due on day four. The third variant on day five scheduled a seven-day gap. The draft marker stayed out of local storage and disabling review removed the saved schedule. No real learner took these tests.
- `tools/check-accessibility.py --axe PATH` passed the keyboard journeys at 320 and 1280 pixels with no axe violations in the scanned states. [Orca output](science-example-orca.txt) covers English ramp and Californian dune examples with a mistaken choice and a return to the draft. Run `SCIENCE_EXAMPLE_ORCA=1 bash tools/check-orca.sh` with Playwright in the chosen Python environment.
- The local recogniser produced digits for two spoken quantities. [Before the change](science-example-voice-before.jsonl) two of four previews matched. [After the change](science-example-voice-after.jsonl) all four synthetic drafts matched their intended options, including two deliberately wrong options. The user still confirms a choice. Reproduce with `tools/check-science-review-mic.py --port PORT --report NEW_FILE` against the local speech classroom. These samples do not measure child speech accuracy.

The Android rehearsal from b7a60b8 predates these examples and the speech adjustment. This evidence covers the browser editions. Independent review, physical devices and learning outcomes remain open.

## Discussing an unfamiliar explanation · 16 December 2026

The 36 science review questions across England and California now each have two authored discussion topics. The teacher can ask about a specific idea, follow it up and let the learner change direction. A guided retry keeps the topics attached to the question on screen even when the next review has already been scheduled.

We tested two paraphrases and one unrelated sentence per card. A and B identify the intended discussion topic. X means neither or unclear. The combined test tries the offline cues first and simulates choosing local help for every unresolved draft. The classroom requires an explicit click for that step.

| Run | Intended topic found offline | Additional matches by model | Missed or unclear | Unrelated sentences left alone |
| --- | ---: | ---: | ---: | ---: |
| [Initial cues](science-review-baseline.jsonl) | 0 | 18 | 54 | 36/36 |
| [Revised cues](science-review-after.jsonl) | 71 | 1 | 0 | 36/36 |
| [Fresh wording](science-review-fresh.jsonl) | 66 | 2 | 4 | 35/36 |

The [development set](science-review-topics.json) informed cue changes and repeats one penguin sentence as its control. We removed a broad “animal” cue after it matched that sentence. The [fresh set](science-review-fresh.json) has 36 different controls. The same author prepared both sets. These figures measure topic selection on scripted inputs. They cannot establish teaching quality or learning gains.

In the [browser run](science-review-browser.txt), Qwen suggested “The two shifts” for “Can a sundial work at night?” The suggestion showed only a label. Declining kept the text, feedback and schedule unchanged. The model also incorrectly connected an unrelated maths sentence to cube layers. Learners must select a topic before the teacher asks its question. The model has no grading role.

Run against local Ollama with qwen2.5:1.5b (digest 65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b). Model responses can vary. The baseline records the earlier vocabulary. These commands exercise the current cues.

```sh
export OLLAMA_MODEL=qwen2.5:1.5b
node tools/check-review-model.mjs --science --combined
node tools/check-review-model.mjs --science --combined --fresh
python3 tools/check-review-discussion.py --page index.html
# With the classroom server running on PORT
python3 tools/check-review-discussion.py --port "$PORT"
```

The keyboard test includes switching between water height and the land edge in California Grade 7. At 320 and 1280 pixels the draft and review date survived the switch. Axe reported no violations in scanned states. This new interaction still needs human screen reader and device testing.

On the generated classroom and both unpacked downloads, the browser completed 144 maths and science discussion paths per edition, including topic switches. The explanation checks exercised 3,978 paths across 306 cards and 450 examples per edition. All 12 regional science lessons followed the simulated day 1, 2 and 5 schedule in each edition. Both archive checks and all 139 Node tests passed.
