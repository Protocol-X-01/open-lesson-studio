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

The [independent maths evaluation pack](secondary-maths-pilot.md) provides 24 rotating cards, an observer key and a private summary for first attempts and delayed transfer. Educator and family sessions are pending.

## Asking about a table while working

The Grade 8 lessons now answer requests to read a data row or explain an input or output column. “How do I read row two?” in the sample tank lesson reads time 5 and volume 20 with their headings. A question about a row beyond the table gives the number of available data rows. The teacher can offer a different way to read the same pair, such as having the learner draw an arrow or say the pair aloud. Each teacher has a distinct prompt.

Before this change, three tested row and column questions had no written answer. With local Qwen2.5 1.5B available, the three questions and their three follow-ups now used the lesson tables. A separate story-title question still reached the local model and returned a generated title. [Local API transcript](function-table-dialogue.jsonl)

A learner can return to the original table exercise with the same choice order. The browser check asks for a table reading after an initial wrong choice, resumes the unfinished question, and confirms that a second wrong choice still opens the smaller practice example. It checks that the detour keeps review state and withholds the original method explanation. The written table readings are scoped to the original lesson. A new problem continues to use its own clue.

The packaged Spoken Classroom recognised two synthetic row questions directly. It transcribed the third prompt as “What does the volume call a measure?” and offered the corresponding column question as an edit. The board stayed unchanged until the learner confirmed the edited text and pressed Ask. Returning from all three replies restored the same table question and review schedule. [Packaged microphone transcripts](function-table-mic.jsonl)

Run `node tools/check-teaching-modes.mjs --algebra` with an installed local model, or `python3 tools/check-first-science-voice.py --algebra --table-reading --port PORT` against the local speech server. Both rebuilt offline ZIPs passed the browser checks, delayed review on simulated days 1, 4 and 11, and the narrow table accessibility scans. All 205 Node tests passed. The updated web assets were staged for Android. Live microphone use and this revision on an installed Android app remain unverified.

## Checking an equation step on a phone

On 20 December 2026, the classroom from `f8e326d` ran on a physical Android 15 phone in Chrome 159 through a USB-forwarded local server. The privacy policy opened before age selection, and tapping Listen started the bundled lesson recording. Chrome received touch events for the lesson controls and Android text input for the first answer. All three England Key Stage 3 lessons gave feedback on an incorrect and a corrected equation step. Returning restored the unfinished exercise without changing its review schedule. Each lesson also accepted an equivalent step on the fresh problem and returned to that same problem. In California Grade 8, the teacher read the requested table row with its heading, kept the table visible and returned to the original question. The page fit the phone viewport and the test page made no remote web requests.

The phone uses 4 KB memory pages. The [separate native smoke test](android/maths-f8e326d.md) verified installation, launch and the privacy disclosure. TalkBack, live speech recognition and listening quality still need testing. The earlier [16 KB Android rehearsal](android/maths-0bb44a5.md) records native evidence for `0bb44a5`.

The 206 Node tests passed for `f8e326d`. Both exact ZIPs passed the six regional keyboard journeys and the simulated day 1, 4 and 11 reviews. Their SHA-256 values are `38dd0a4a0aad1a78d32484b5d611c1a9c9076da7a32bd9489ab149a3e47b38bc` for the offline classroom and `9aee04d544cfe620abb7351935e4c323fc6a9dde26c04ad3058d675a7a4c5cc1` for the spoken classroom.

## Decimal steps and equivalent forms

The KS3 checker now accepts typed steps such as `0.5x = 2.5` and edited transcripts such as “point five x equals two point five”. It checks the step exactly, so `0.100000x = 0.500001` receives a correction. Changing `27` to `27.00` leaves the starting equation in place. Swapping the sides prompts the learner to choose a next step. Expanding a bracket still counts as a change in form. The feedback withholds the worked solution, and returning from it restores the same question and review state.

The 320-pixel offline browser check exercises decimal input and the spoken-text preview, including a decimal step on the unseen transfer problem. Preview leaves the decision open until Ask. This check uses supplied transcript text. Actual microphone recognition and a new native build remain unverified for the decimal change.

Both rebuilt downloads passed the six regional keyboard routes and all six delayed review routes on simulated days 1, 4 and 11. All 206 Node tests passed. The offline ZIP has SHA-256 `3061c044de00ffed4acdd89033bf008ced3082774b0a89e0e1d7b165a328172b` and the spoken ZIP has SHA-256 `5fdffc36d47b1bba2fd14bde4a68aafda12375248aff44ce0e01109ca5da2f3b`.

## Smaller examples after an algebra retry

After a recognised algebra mistake, **Show me another way** opens a smaller example about the operation that went wrong. “I’m still stuck”, “Why?” and a repeated mistake can open the same example. Learners can test an equation after changing one side, count both sets of loose counters in a bracket, or remove matching terms from the two sides. A smaller example leaves the original step and its solution for the learner. The teacher accepts a revised step from the example and **Back to my question** restores the original choices and review state.

Both exact downloads passed the six keyboard routes and delayed review on days 1, 4 and 11. The keyboard check used the follow-up button, supplied transcript preview, typed follow-up and repeated answer. The packaged tutor server returned 72 authored responses across the eight teachers without calling the model. All 207 Node tests passed. These checks did not use live microphone recognition or a new native Android build.

The offline ZIP SHA-256 is `0dcadc87803832aa749a2d6c713817cf5e731968e0bb8d05a2e1877d016ec534`. The spoken ZIP SHA-256 is `e663191c879e704b5f81e2dcc0c9d1b39de5c8c275fadc68838628cecbeebf7c`.

The [installed Android rehearsal](android/maths-94af78b.md#offline-16-kb-runtime) exercised the smaller example, decimal correction and return to the fresh problem on an offline 16 KB emulator. The same build passed the California table route with the TalkBack phrase fixture.

## Trace sensor readings on a coordinate plot

In California Grade 8, **Recover the start of a sensor log** and **Compare two sensors fairly** pair the original table with a coordinate plot. Learners can trace an observed reading, match it to the same table row, and ask which axis shows time, what each point represents, or whether the recorded points establish a steady rate between readings. The teacher keeps the current method question and its choices available. These two lessons give practice reading and comparing linear relationships for [California Grade 8 functions](https://www2.cde.ca.gov/cacs/math?c0=0%2C32%2C10).

Both exact downloads passed six keyboard journeys at 320 CSS pixels. The plot checks verified the selected coordinates, the visible table, the teacher reply, and return to the original challenge with the same choices and review state. The checked states had zero axe-core A or AA findings. Simulated delayed review passed on days 1, 4 and 11. A Chromium PDF from the offline download contained both plots, their labelled axes, and the matching tables. All 209 Node tests passed. Native Android and physical printing for these plots remain unverified.

In Chromium with Orca, the offline archive read both traced points with their units. The test allowed moving the reading cursor to the coordinate text when Orca did not announce it automatically. It also checked the original table rows, retry clue, and corrected explanation.

The offline ZIP SHA-256 is `622260d4dd4b0cdad4ab98fa5d1cc119d29b9854649c33a04edca4f45fc76873`. The spoken ZIP SHA-256 is `933a2678f540051d57f01a9ec10ad86e13509dd05fef056f1d4e9e190d317da7`.

### Hear the axes while choosing a reading

Each trace button now includes the horizontal and vertical readings with their units in its accessible name. A learner hears the values on focus, can press Enter to draw the guides, and can check which point is selected through the button's pressed state. The written coordinate instruction remains beside the plot. The selection leaves the teacher's question and review state in place.

In Linux Chromium with Orca, Tab announced each of the four trace buttons with both axis labels before Enter. Enter selected the point and showed the matching written instruction. Both exact downloads passed this offline test, including the table and teacher replies. Android TalkBack and other screen readers remain unverified for the new buttons.

Both rebuilt downloads passed six keyboard journeys at 320 CSS pixels, the scoped axe-core checks, and six simulated delayed-review journeys at days 1, 4 and 11. All 209 Node tests passed. The offline ZIP SHA-256 is `1c16f20f0a9bd40f93225fde2a0af24d41bd5c6c9c5d35824a0215236d83ef6c`. The spoken ZIP SHA-256 is `3cb5ba174f169304ae936d228c9469fd6251b30f4bff1425c278204f9b45d4bd`.

### Work from the start and compare changes

The California tank lessons now have offline replies for three ideas learners can ask about directly. The first recorded row may come after minute zero. A single volume divided by its timestamp can include water that was already in the tank. A fuller tank may have filled more slowly. After the first explanation, **Show me another way** or “I’m still stuck” uses a different set of readings, then returns the learner to their own question. The original method choices, selected trace point and review schedule are preserved. The fresh transfer question continues to use its own hints.

The tutor server from the spoken ZIP returned 96 written replies for the three questions and their follow-ups across the two lessons and all eight teachers. It sent zero upstream requests. This test checks the authored replies with synthetic questions. It does not measure natural speech, learner outcomes or Android behavior.

Both rebuilt downloads passed the six regional keyboard journeys at 320 CSS pixels, the scoped axe-core checks, and the delayed-review checks on simulated days 1, 4 and 11. The new journeys opened examples through typed follow-up and the button, then restored the method questions. All 209 Node tests passed. The offline ZIP SHA-256 is `d38322bfbebca5bbf970996b8107768ab4af418d36be05fd5e33cab444d91322`. The spoken ZIP SHA-256 is `88506a0dbb9904d10d6b750f3a5dedd0aa6f696462b9b52d3dfca9892d99acbc`.

### Test what the recorded interval supports

In `e753168`, both California tank lessons respond to questions about steady change between measurements. The first reply explains average change per minute and asks where to take another reading. The follow-up compares a pump that adds the same amount each minute with a pump that pauses and then fills faster. Both start and finish at the same readings. Learners can ask about the difference and return to their unfinished method. The independent pilot adds three forms where learners calculate a fresh average and propose a possible intermediate reading that would disprove a steady rate. [Maths pilot and observer key](secondary-maths-pilot.md)

Both exact downloads passed six regional keyboard journeys and simulated delayed review on days 1, 4 and 11. The separate interval rehearsal kept the selected point, method choices and review state. All 209 Node tests passed. This teaching change was exercised in Chromium. The earlier Android plot rehearsal still applies to its own revision.

The packaged tutor returned 128 written replies across both lessons, four question phrasings and all eight teachers. In two synthetic microphone journeys, local Whisper transcribed Robin’s and Maya’s test questions, and Kokoro played the counterexample after the learner explicitly confirmed and asked. The classroom did not request generated chat. Its model availability checks went to a local fixture. [Synthetic speech and tutor trace](sensor-interval-speech.jsonl)

| Download | SHA-256 |
| --- | --- |
| Offline classroom | `f29f9726fb6011c2b3f2b966abac7d2a561bd38a4edb1b73238c16914753e976` |
| Spoken classroom | `fcd13218094e786d1d5cb485586d770a541dea016ccc0894be00e3d27e6e5338` |

### Check a learner’s proposed readings

In `3bf75af`, the teacher checks the two readings offered for the two-pump example. A learner who gets the steady reading right but treats the paused pump as steady receives a hint about what happens while the pump is off. A successful comparison leads to a different log. The learner can supply any feasible middle reading that would rule out steady filling, and the feedback explains why an unchanged prediction or an impossible reading cannot do that.

The earlier `e753168` browser archive offered the example and produced no response specific to a proposed pair. Both new browser downloads passed six regional keyboard journeys and delayed review on simulated days 1, 4 and 11. On both sensor lessons the new browser check tries an incorrect pair, asks for a more specific hint, then revises it. It accepts a feasible different midpoint and returns to the same plotted point and method choices with the review state unchanged. All 209 Node tests passed. The independent cards remain pinned to their original evaluation build.

The packaged tutor returned 96 authored replies across both lessons and all eight teachers. In separate synthetic microphone journeys, Robin's voice read the hint for two equal readings and Maya's voice read the feedback for a valid counterexample after explicit transcript confirmation and Ask. Local Whisper transcribed both attempts. The two trials made no generated chat requests. The availability requests used a loopback fixture. The later `810474c` build passed both sensor journeys with typed input on an offline 16 KB Android emulator. Human learning outcomes remain unverified. [Synthetic speech trace](sensor-interval-practice-speech.jsonl) · [Android rehearsal](android/maths-810474c.md#california-sensor-logs)

| Download | SHA-256 |
| --- | --- |
| Offline classroom | `ee210afd21fffb3d140f8e37ef55e3e659a4fc2c6b25cf3845d9ffe9f1ab0eff` |
| Spoken classroom | `fa5e4b24e9ea15829cebc80eb68cff2798d5829aa3186140bb2c956b108fea19` |

### When the unknown cancels on both sides

In `6ecc968`, the England KS3 workshop lesson offers a pair of matching-length conditions. Removing equal numbers of strips can leave different fixed lengths, so no value works, or the same fixed length, so every value works. Learners can check their choice for each plan and get feedback about the first plan that needs another look. After they classify both plans, the teacher offers a fresh comparison with the answers reversed. All eight teachers have their own recorded question for the first comparison.

Both exact downloads passed six regional keyboard routes and simulated delayed review on days 1, 4 and 11. The new route checked recorded comparison playback, tried a mistaken single-solution classification, revised it, and returned to the same unfinished method and choice order. All 210 Node tests passed. The same cancellation route passed with typed input and two recorded teacher approaches on the `810474c` offline Android rehearsal. The independent maths pilot has three cancellation cards, with an initial, immediate and delayed assignment per learner. Educator and learner sessions remain pending. [Pilot protocol](secondary-maths-pilot.md) · [Android rehearsal](android/maths-810474c.md#england-workshop)

The packaged tutor returned 48 authored replies across all eight teachers. Two synthetic microphone journeys exercised a mistaken classification and a correct comparison in the fresh pair. The transcripts stayed editable until the learner confirmed them and pressed **Ask**. The selected teacher read the reply, and the learner could return to the method. No generated responses were requested. [Synthetic speech trace](cancellation-speech.jsonl)

| Download | SHA-256 |
| --- | --- |
| Offline classroom | `08a1fa1f34121ae8e9115f471cd29ae5b8ddfefed52543576793d81c45d83f74` |
| Spoken classroom | `8b2072270f93f7b68af6d2d1ac724e436327c138517355b1f67daa67e3dba05b` |

### Wait for a choice about each plan

A question such as “No solutions and every value works?” now keeps the two plans open. A learner can ask for a clue about the remaining fixed lengths, or state one choice for each plan to check it. The teacher understands the plan labels in either order, including “All for Plan B and none for Plan A”. Repeated or conflicting labels prompt the learner to identify both plans. The transcript preview flags tentative wording before **Ask**. The same choices and clues work on the fresh pair of equations.

Five of nine synthetic baseline probes opened worked explanations after tentative or conflicting wording. The baseline also rejected a correct answer given in reverse label order. On a separate loopback run with Qwen2.5 0.5B Instruct Q4_K_M, “What are the answers?” reached the model and it returned only “The answer is no values.” The updated downloads gave 112 matching written answers across eight teachers, seven prompts each, with and without that local model available. An unrelated creative request reached the model and it echoed the request. These observations describe the sampled prompts. [Qwen model file](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/blob/main/qwen2.5-0.5b-instruct-q4_k_m.gguf)

Both downloads passed the six regional keyboard journeys at 320 CSS pixels, including the two recorded approaches, the tentative transcript preview, the corrected label order and return to the original method and review state. Each download passed 126 delayed-review checks across the England and California algebra lessons. All 247 Node tests passed. This rehearsal used supplied transcript text and synthetic questions. Human listening, independent learner evaluation and native Android testing of this change remain pending.

| Download | SHA-256 |
| --- | --- |
| Offline classroom | `085f8e63899646ef25dc684af907566ddd5fada918de560450a13a174ef5a689` |
| Spoken classroom | `5a597f5ba3b496b43446314f31f6495af6c0507c4307efdda74a8e235300ad52` |
