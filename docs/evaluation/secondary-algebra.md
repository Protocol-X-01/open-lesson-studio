# Secondary equations and functions

- [England Key Stage 3 · Balance the theatre workshop](../subjects/mathematics.md#course-ks3-balance-the-theatre-workshop) models equality with matching inventories and lengths. Learners preserve both sides, expand a whole bracket or divide first, and remove a whole variable term when the unknown appears on both sides. They check solutions against the original expressions. Negative or fractional coefficients, and equations with no solution or many solutions, need further coverage. [Department for Education mathematics programme](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study#key-stage-3)
- [California Grade 8 · Read the park and aquarium logs](../subjects/mathematics.md#course-ks3-read-the-park-and-aquarium-logs) distinguishes conflicting outputs from repeated ones, works back to an initial value from readings that begin after time zero, and compares a table with an algebraic rule. Learners explain which unit measures a rate. The accessible tables have column and row headers. Work with graphs, decreasing and nonlinear functions, and noisy or fractional readings remains. [California 8.F.1](https://www2.cde.ca.gov/cacs/id/web/526) · [8.F.4](https://www2.cde.ca.gov/cacs/id/web/529) · [8.F.2](https://www2.cde.ca.gov/cacs/id/web/527)

Each lesson has a new problem, worked comparison, three delayed questions and recorded prompts from all eight teachers. The classroom also keeps the whole answer choice when a learner gives a reason after wording such as “divide the right by four.” Choosing an option opens a method check before the worked explanation.

With local Qwen2.5 1.5B available, six questions phrased differently from the written prompts opened the corresponding inquiry. The next request in each case received the selected teacher’s coaching. An unrelated request for a fictional title received a generated answer. [API transcript](secondary-algebra-live.jsonl)

Repeat the live check with `node tools/check-teaching-modes.mjs --algebra` and an installed local model. Run `python3 tools/check-primary-evidence.py --algebra` for the keyboard journey and `python3 tools/check-science-review-cycle.py --algebra` for delayed review. Both accept `--page` for an extracted archive. With a local speech server running, use `python3 tools/check-first-science-voice.py --algebra --port 4173` for the synthetic microphone check.

All 204 Node tests passed. Both offline ZIPs passed six keyboard journeys and delayed review on simulated days 1, 4 and 11. The spoken ZIP passed [two recorded-input Chromium checks](secondary-algebra-mic.jsonl) covering an equation and a function. Android web assets were staged. A new Android install and live microphone use still need verification.

## Screen reader and narrow layout

Orca 51.2 with Chromium 156 on an isolated Linux desktop read all three California Grade 8 tables offline. In each table it announced the dimensions, the input header and both row values in order, pairing each output with its column heading and unit. For example, reading down the sample tank table announced “2”, “Volume in gallons column header 11”, “5” and “Volume in gallons column header 20”. The wrong choice gave a clue, then the revised choice gave the method explanation. The teacher view returned focus to the lesson's discussion control. [Selected Orca output](secondary-algebra-orca.txt)

At 320 CSS pixels, axe-core 4.14.1 reported zero A or AA violations in the three table prompts and their retry states in each extracted ZIP. The check also exercised the keyboard journey and confirmed that the two column headers and each row header are exposed. These checks cover Linux Chromium and Orca. Independent learner use and TalkBack on the new maths courses remain unverified.

Run `FUNCTION_TABLE_ORCA=1 bash tools/check-orca.sh PATH` with the [screen reader test dependencies](accessibility.md#screen-reader). For the automated scan, add `--axe PATH_TO_AXE_MIN_JS` to `tools/check-primary-evidence.py --algebra --page PATH`. Both checks ran against the classroom HTML from each ZIP with networking disabled. The Orca run used a private Speech Dispatcher instance with local audio discarded.

## Changing a method choice

A learner can name an earlier choice and then give the step they would use now. For example, “I first thought change only the side with x, but now I choose change both sides by the same amount” opens the explanation about preserving equality. A reply that still offers both choices gets a request to state one step. A question, tentative suggestion or negation also leaves the method open. The teacher keeps the order of the choices and the review schedule while the learner decides.

Previously the full revision drew a generic clarification. The six lesson checks now exercise both a conflicting and a definite revision in each offline ZIP. They also preview multiple versions before submission and distinguish a clear choice from an exploratory question. Two synthetic microphone inputs in the packaged Spoken Classroom went through local transcription, draft confirmation and a separate Ask action. Confirming the transcript left the board and review schedule unchanged. The method feedback appeared after Ask, with no request to the tutor model. [Packaged speech transcripts](secondary-algebra-revisions.jsonl)

Run `python3 tools/check-first-science-voice.py --algebra --revision --port PORT` against the local speech server to repeat the two microphone inputs. Natural speech, TalkBack and physical devices still need testing for this interaction.

After rebuilding, both ZIPs passed delayed review on simulated days 1, 4 and 11. The broader browser checks counted 2,532 tentative questions across 422 rounds with zero selections or schedule changes. Across 580 repeated-mistake trials, the smaller examples returned to the original task without revealing its answer. All 204 Node tests passed.

The [Android rehearsal](android/maths-0bb44a5.md) records the same classroom revision in 16 KB Android packages and the first equation and function lessons on an offline emulator.

The [independent maths evaluation pack](secondary-maths-pilot.md) provides 18 rotating cards, an observer key and a private summary for first attempts and delayed transfer. Educator and family sessions are pending.

## Asking about a table while working

The Grade 8 lessons now answer requests to read a data row or explain an input or output column. “How do I read row two?” in the sample tank lesson reads time 5 and volume 20 with their headings. A question about a row beyond the table gives the number of available data rows. The teacher can offer a different way to read the same pair, such as having the learner draw an arrow or say the pair aloud. Each teacher has a distinct prompt.

Before this change, three tested row and column questions had no written answer. With local Qwen2.5 1.5B available, the three questions and their three follow-ups now used the lesson tables. A separate story-title question still reached the local model and returned a generated title. [Local API transcript](function-table-dialogue.jsonl)

A learner can return to the original table exercise with the same choice order. The browser check asks for a table reading after an initial wrong choice, resumes the unfinished question, and confirms that a second wrong choice still opens the smaller practice example. It checks that the detour keeps review state and withholds the original method explanation. The written table readings are scoped to the original lesson. A new problem continues to use its own clue.

The packaged Spoken Classroom recognised two synthetic row questions directly. It transcribed the third prompt as “What does the volume call a measure?” and offered the corresponding column question as an edit. The board stayed unchanged until the learner confirmed the edited text and pressed Ask. Returning from all three replies restored the same table question and review schedule. [Packaged microphone transcripts](function-table-mic.jsonl)

Run `node tools/check-teaching-modes.mjs --algebra` with an installed local model, or `python3 tools/check-first-science-voice.py --algebra --table-reading --port PORT` against the local speech server. Both rebuilt offline ZIPs passed the browser checks, delayed review on simulated days 1, 4 and 11, and the narrow table accessibility scans. All 205 Node tests passed. The updated web assets were staged for Android. Live microphone use and this revision on an installed Android app remain unverified.
