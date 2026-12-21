# Teaching quality review · 15 December 2026

The [upper-primary ecosystems rehearsal](primary-ecosystems.md) covers England woodland feeding links and California garden matter. The [independent pilot](primary-ecosystems-pilot.md) uses three fresh cards for each of the six lessons before teaching, immediately after and on a later visit.

The [primary data rehearsal](primary-data.md) covers England Year 4 time graphs and California Grade 3 scaled picture and bar graphs. The [independent pilot](primary-data-pilot.md) separates representation, conclusion and reasoning with three fresh cards per lesson.

The [California fraction number-line rehearsal](california-fraction-lines.md) covers equal intervals, position and equivalence. Its [learner cards](california-fraction-lines-pilot.md) give fresh examples before, immediately after and on a later visit.

The England community-hall course has [independent learner cards and a separate observer protocol](percentage-change-pilot.md) for original values after cuts, rises and successive changes.

The GCSE quadratic graphs and California Algebra I growth courses have a separate browser, local speech and delayed-review rehearsal, with fresh cards for an independent educator and family pilot. [Upper-secondary maths rehearsal](upper-secondary-maths.md)

The circuits and momentum courses have [rotating learner cards and an observer protocol](upper-secondary-physics-pilot.md) for evaluating calculation, reasoning from evidence, uncertainty and experimental design.

The England theatre-cue and California pickup-planner courses have [rotating transfer cards and an observer key](upper-secondary-computing-pilot.md) for checking program reasoning before a lesson, immediately after it and on a later visit.

The England school-fair spinner and California chance experiment courses have [offline browser and written-teacher rehearsal evidence](regional-probability.md) covering both regional routes and the number-cube simulation.

The teacher-comparison pilot uses fresh heights, measurement and editing tasks to check when learners trust a conclusion and when they ask for more evidence. The facilitator can rehearse all three routes with either Maya’s prompt or the comparison with Daniel. [Teacher comparison protocol](teacher-comparison-pilot.md)

Each of eight maths courses contributed one task. Each teacher received a request for a hint followed by a known wrong choice with the previous exchange included. Only synthetic questions were used. This is one run with default sampling. Differences between teachers cannot be inferred because they received different tasks.

The [baseline](2026-12-15-before.jsonl) used source revision 813c560 and local Qwen2.5 1.5B Q4_K_M (Ollama digest 65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b). The [repeat](2026-12-15-after.jsonl) used the same prompts and the new lesson responses. The repeat is deterministic and requires no model.

| Skill | Baseline response to the wrong choice | Correction in the written lesson |
| --- | --- | --- |
| Change | Treated 25p as the price and returned 75p | Check whether price plus proposed change exceeds £1 |
| Height difference | Praised 22 while computing 6 | Distinguish combined height from gap |
| Elapsed time | Computed 65 and called 69 correct | Split the journey at the hour |
| Volume | Endorsed 12 times 4 equalling 16 | Count equal layers |
| Scale | Endorsed 1500 metres while calculating 15 metres | Check the units of the product |
| Unit rate | Correctly rejected 9 but revealed 36 | Compare a half-hour with a whole hour |
| Median | Chose 24 instead of 23 | Identify both middle positions |
| Linear models | Accepted 6 hours then derived 4.5 | Find the starting gap and closing rate |

Seven of eight baseline corrections were wrong or contradictory. The remaining one supplied the answer. One of eight baseline hints explicitly disclosed the final result (29 minutes). All eight repeat hints and eight repeat corrections gave a relevant step without the final answer. These counts describe the examples above. They do not measure learning, retention, teacher effectiveness or the reliability of generative replies.

Run `node tools/teaching-benchmark.mjs` from the project root to capture the current cases. The browser checks in `tools/check-pathways.py` cover both incorrect choices, successful correction, new practice, hidden solutions and retry reset in every pathway lesson. Use `node --test test.mjs profiles.test.mjs server.test.mjs` for the server and content checks.

### Keep the reasoning question open

The written tutor now keeps tentative method choices open across 168 original questions and 51 transfer checks. A typed or transcribed “I think …” or a choice framed as a question asks the learner to compare the options before choosing, without changing their review schedule. When a displayed option is worded as a question, “I choose” followed by the full option makes the decision explicit. The transfer route gives a clue tied to the current reasoning step, and **Compare my working** opens the worked example after the learner checks their method.

The `a3e0eb1` baseline disclosed a method explanation on 495 of 504 synthetic tentative prompts in original questions. It returned no written response on 251 of 306 sampled transfer follow-ups. The updated written tutor withheld the explanation on all 504 tentative prompts and returned authored feedback on all 306 transfer follow-ups. A loopback API check with an upstream model fixture configured also exercised original and transfer choices, including a tentative reply during the additional reasoning step, with zero model requests. These counts cover synthetic prompts and response handling.

Each extracted browser download passed 4,198 tentative prompts across 623 rounds and all eight teachers at 320 CSS pixels. The rehearsals preserved choice order and review dates during hesitation and accepted the subsequent deliberate choice. All 249 Node tests passed. Transcript tests used supplied text. Independent learner review and physical-device testing remain pending for this build.

| Browser download | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `5c7a0d7cf6380b115b3067250db302387154e22abb75af4b878d5ab4c35b3382` |
| `Spoken-Classroom.zip` | `34c6c76e74ecc1fcac75f4af4bde9d0fa884ced5b72f4d7c03216247a6cf0ba2` |

## Remaining risks

Written feedback recognises the selected lesson's task, short requests and exact choices with common English phrasing. Learners can still receive unreliable generated replies to unfamiliar wording, explanations, translations and unrelated questions. A question mark and a length limit cannot establish correctness. Test held-out paraphrases, incorrect reasoning with a correct result, alternative valid methods and follow-ups about new problems before widening use. Independent educators should review the content. Learners need delayed review and evaluation with appropriate consent before any claim of improved retention.

### Checking a generated reply

The classroom labels a generated reply on the board and in its read-aloud
script. **Check a claim in this reply** lets learners search written
lessons and explain what supports or challenges one statement. Search
results show up to three authored explanations with their course and
stage. Learners can keep more than one explanation open for comparison.
If no written match is available,
the learner can compare with another source or ask someone. The check
does not submit the claim or finding to the tutor, store it in a
notebook or grade it.

A loopback check with Qwen2.5 1.5B sent the same bicycle-tyre question
that had previously produced an unsupported claim about water and air
pressure. The repeat omitted that claim. The written search found no
close match and offered a prompt about what evidence was missing. That
workflow used one model request. A repeat of one question cannot
establish the model's accuracy.

Run `tools/check-ai-claim.py` for the browser regression check. It
scripts a local model reply, checks the provenance in the read-aloud
request, and verifies focus, written search, the learner's own
assessment, and clearing on a new reply or notebook change. It
distinguishes generated text from a calculation or fallback prompt.
The checks passed in the main classroom and both extracted offline
downloads using a simulated loopback model and speech response.
The [Android rehearsal](android/offline-replies-7711066.md) verifies the
offline teacher in the same source revision. The local-server workflow
requires a browser connected to that server.

### Comparing written sources inside a reply

On `ced39aa`, a search for `9 x 4` in the claim panel displayed a
computed result under “Related material.” The revised search uses the
authored lesson titles and teaching passages. The same query found no
written match. The regular classroom calculator is still available in
**Look in lessons** and in the teacher view.

On a fresh loopback run, Qwen2.5 1.5B gave a categorical answer about
whether a learner could count vibrations in a very long, loose
instrument string. Searching for “vibration pitch sound” found the
England Year 4 explanations on pitch, vibration and loudness. They
provided context about vibrating objects, with no evidence establishing
the answer for that particular string. The classroom made one tutor
request and the source search changed no notebook data.

The browser check compares built-in passages, toggles two at once with
the keyboard, verifies the course label, checks for a genuine no-match
case and verifies that old results clear when the search terms change.
It also checks that the model reply, focus and unsent teacher draft
survive the source comparison. With `--axe`, the check scans the open
panel against its WCAG A and AA rules. Human source interpretation and
learning outcomes remain untested.

## Classroom follow-up checks

Run `node --test test.mjs *.test.mjs` and `python3 tools/check-teachers.py` with Playwright and Chromium. The browser checks both rounds for all eight teachers, an offline calculation, a simulated day change and schedule erasure on shared storage. These are functional checks. Delayed review now alternates between two questions per exercise.

During a spoken reply check the local model incorrectly attributed yellow autumn colour to photosynthesis producing yellow pigment. The written explanation now covers common English queries about seasonal yellowing. See [Archetti and colleagues, Autumn colours](https://www.fs.usda.gov/nrs/pubs/jrnl/2009/nrs_2009_archetti_001.pdf). A separate volume hint was too general to guide a learner. The box lesson now recognises requests to measure volume and asks about layers. These are known cases, with no independent evaluation of broader accuracy.

## Checking reasoning · 15 December 2026

[Eight new probes before the change](reasoning-before.jsonl) ran on revision fa9405a with the same local Qwen model as above. The prompts include four sound methods and four answers with a flaw in the explanation. All eight numerical conclusions are correct. The server derives the school year from the course even though the request uses the Primary level field. The [repeat](reasoning-after.jsonl) uses written responses for these cases. After adding the method activity, [four of these responses changed](reasoning-method.jsonl). Reproduce the latest results with `node tools/reasoning-benchmark.mjs`. The same probes informed development, so this is a regression check.

| Probe | First model response | Initial written response |
| --- | --- | --- |
| Change | Praised a false addition | Flags unequal sides and asks for an inverse check |
| Heights | Invented new heights and gave the wrong gap | Distinguishes a combined length from a difference |
| Journey | Rejected a correct split at the hour | Asks the learner to reconstruct the arrival time |
| Volume | Supplied multiplication without identifying the false equality | Flags the false equality and checks units |
| Scale | Confirmed a valid conversion | Asks for the inverse conversion |
| Unit rate | Confirmed valid doubling | Confirms the equality and asks for a half-hour check |
| Median | Attributed a different method to the learner | Separates the mean from the middle positions |
| Rental plans | Correct crossing, incorrect claim about which rate grows faster | Compares costs beyond the crossing |

The classroom checks single integer equalities with one operation and two unsigned inputs of up to nine digits. A balanced arithmetic step does not establish correct units, a valid model or a sound explanation. Other English reasoning checks in these lessons give a task-specific way to test the claim. Some now open the method activity described below. They do not automatically assess the reasoning. Hints and new problems remain separate. For 15 new problems a short answer can match an authored form. Other forms get a clue and a worked comparison, without a negative grade. Later evaluation should use unseen prompts, varied dialects, alternative units, multi-step calculations and independent human review.

## Science investigations

[Two synthetic questions and the responses](science.json) capture a local Qwen2.5 1.5B run and a repeat served from the lesson. For each question use Primary and auto mode, with the indicated teacher and course. The England reply contradicted itself about cardboard transmitting light. The California reply recognised that a stationary boat could still experience a pull, then discussed lifting or floating. The original setup left the support unclear. We revised the lesson and recording to place the boat on cardboard with a magnet sliding underneath.

The model service went offline during the second probe. The first restart could list the model but could not launch the inference binary. The recorded California baseline came from a successful retry with the local runner available. A status response alone does not prove generation works.

Both repeat responses came from written explanations. They are also available offline. The six lessons have topic-specific explanations and a second demonstration when a learner includes the previous exchange. Run `node --test dialogue.test.mjs` for the topic examples and `python3 tools/check-pathways.py` for both offline science conversations, notebook restoration and all 42 lessons. These probes cover selected English phrasings. They give no accuracy estimate for other questions, recognition of spoken input, or educational outcomes.

## Delayed review · 15 December 2026

The first review used to reveal the correction after a single miss and repeat the same question every time. All 42 pathway lessons now alternate between two written checks, each with a clue and a worked explanation. A guided correction leaves the next visit due on the following calendar day. No score or transcript is needed.

Run these checks from the repository root with Node, Chromium and Python Playwright available.

```sh
node --test test.mjs ./*.test.mjs
python3 tools/check-reviews.py
python3 tools/check-teachers.py
python3 tools/spoken_package.py --both --check
```

- At 320 pixels wide, 84 questions each passed three simulated paths in Chromium. These covered a correct first answer, a revision after a clue and a second miss. Each path checked the explanation, focus, rotation and next interval. All 252 paths used synthetic records. The same tests passed against the extracted HTML from each download using the `--page` option.
- A separate keyboard and pointer run saved an England coin lesson, restored the notebook on simulated days 1, 4 and 5, checked both questions, switched notebooks and erased the schedule. Legacy records without a position start on the original question.
- The Node tests catch verbatim answer text in a clue. They cannot detect every indirect giveaway or prove the subject matter is accurate. The browser checks compare with the written keys and cannot independently validate them.
- The archive check compares the downloads against the built HTML, recordings and expected runtime files. Run the Node tests first to check HTML freshness.

The review pool repeats after two questions per lesson. An informed guess can still advance the interval. Independent review of the questions and observation of learners explaining unfamiliar examples remain necessary before drawing conclusions about retention.


## Answer and explanation together · 15 December 2026

[Before](method-before.jsonl) records eight synthetic automatic-mode conversations on 2c43717 with local Qwen2.5 1.5B. All eight numerical answers were correct. Four justifications were deliberately wrong. The model gave misleading feedback on all eight in this run.

| Lesson | Problem observed | Decision the teacher now asks about |
| --- | --- | --- |
| Change | Mixed in another purchase and proposed 45p | What must price and change total? |
| Plant heights | Praised combining lengths while showing subtraction | Which section represents the gap? |
| Train times | Claimed both times were on the hour | Where should counting split? |
| Volume | Endorsed adding height to area before multiplying | Which picture shows volume? |
| Scale | Used unequal sides for a square and proposed 18 square metres | Which dimensions change? |
| Tip | Changed the bill from $40 to $60 | How do the two percentage parts compare? |
| Median | Endorsed summing all times and dividing by four | Which ordered values count? |
| Rental rate | Lost the fixed fee when reconstructing bills | How can the shared fee be eliminated? |

[Repeat](method-after.jsonl) shows the same eight inputs intercepted by written lesson logic. The model weights did not change. The question leads to two selectable steps. Feedback covers that choice and does not grade the original free text. Both a correct and an incorrect justification can trigger the same question. These are development cases, not a blinded evaluation. Unrecognised phrasing, open questions and translation can still reach a fallible model.

With the classroom running on loopback port 4178, reproduce the prompts with `PORT=4178 node tools/method-benchmark.mjs`. Run `python3 tools/check-methods.py` with Playwright and Chromium for the offline paths. The run exercised all 42 activities, including a first miss, unrecognised input, a second miss, revision, original task and transfer. It also compared eight teachers on the same coin lesson. Distinct reflection prompts do not establish distinct learning effects.

With local speech installed, add `--speech-port 4178`. Chromium used synthetic audio from the local Daniel voice. The check verified the question and ordered options sent to speech synthesis, completed playback, transcription of “I choose the first one”, transcript review and the action taken after submission. No human microphone, accent or listening assessment was involved.

## Quantities and units · 15 December 2026

[Eight synthetic probes before the change](quantity-before.jsonl) used Qwen2.5 1.5B in the local classroom at 28f986f. [The repeat](quantity-after.jsonl) used the same questions, teacher and modes with exact calculation handling enabled. The repeat exercises software routing and arithmetic. It does not demonstrate improved model accuracy.

| Question | First response | Repeat |
| --- | --- | --- |
| Decimal subtraction | Correct result with a confusing statement about place values | 0.15 with an inverse check |
| Mixed operations | Correct | 17 with the two operations in order |
| Square metres to square centimetres | Stopped before the final calculation | 2500 cm² and why the scale applies twice |
| Feet to inches | Correct | 42 inches |
| Hours to minutes | Proposed the correct answer as a question | 105 minutes |
| Cubic metres to cubic centimetres | Rejected the claim but overstated the conversion factor by 1000 | Rejects the claim and asks the learner to check three dimensions |
| Percentage hint | Gave the equivalent fraction | Prompts the learner to construct a fraction |
| Length to area | Invented a square and gave 6.25 m² | Identifies incompatible dimensions and asks about the shape |

Run `PORT=4178 node tools/quantity-benchmark.mjs` with a local server. Run `node --test quantity.test.mjs server.test.mjs` to check operations, unsupported expressions, hint boundaries and that handled questions make no model requests. With Playwright and Chromium, `python3 tools/check-quantities.py --port 4178` checks the built file and connected classroom at 320 pixels. It exercises an incorrect unit, revision, a mathematically equivalent fraction, worked answers and closing the teacher view. Omit the port for file-only tests. Both extracted ZIPs passed this browser journey. A separate check started the extracted spoken server without a model and verified that adding one sixth and one third produced 0.5.

The parser accepts up to 240 characters, 40 arithmetic tokens and ten operations. Inputs are limited to twelve whole and nine fractional digits. Decimal arithmetic uses reduced integer ratios. Unit families include length, area, volume, capacity, mass and time. Unsupported queries can still reach lesson search or a local model. The probes were visible during development. Check fresh wording and human speech separately.

## Reasoning after a fresh numerical problem

The [45 paired responses](transfer.jsonl) compare the written dialogue engine at 2693346 and this revision. Both engines received the same lesson, its new problem as the previous reply, and an exact answer in check mode. For each of the 15 numerical tasks we used the first variant of two anticipated errors and one accepted answer. The previous engine gave the same clue for both errors on all 15 tasks. Each now receives a distinct prompt. All 15 accepted results previously led to the same general invitation to explain. Each now opens a related question about the method or a changed condition.

In the classroom, try California’s backpack discount. Enter $9, repeat $9, then enter $51. Compare the question about savings, the percentage clue and the choice about the portion still owed. Choose 15 percent, ask for a hint, then choose 85 percent and compare the worked calculation. On the England notebook question, compare the price with the change and check the two parts against the pound.

Run `node --test dialogue.test.mjs` and `python3 tools/check-methods.py --speech-port 4178` with the local speech classroom running. The offline test exercises the 15 follow-ups, repeated errors, uncertainty, a wrong method, a correction and return to the lesson. The loopback test uses a synthetic first-choice recording, checks the spoken option order and reuses its reviewed transcript for the notebook follow-up.

These cases were selected alongside the feedback. They test authored behaviour, not independent generalisation. A recognised choice is insufficient evidence of understanding. The remaining open-ended activities still rely on guided self-comparison. Independent educator review, natural speech and delayed learner performance remain open.

## Discussing two ideas across turns

The [27 synthetic conversations](discussion-cases.json) cover the remaining regional transfer tasks. The [paired responses](discussion.jsonl) use the same tasks and two learner turns with the written engine at 1ccf888 and this revision. The old engine repeated its first clue on all 27 second turns. The revised engine asked a different question in each of these cases. For example, after a pupil mentions packed lunches and then the register, the teacher now asks how absent pupils could participate.

The teacher matches whole words and phrases to two ideas per task. The previous teacher question identifies which idea to build on. This activity adds no stored learner text. Its questions invite a check, even when an answer includes contradictory information. For example, after “Both are north” and “They attract”, the teacher asks the learner to reconcile their prediction with the rule for matching poles. Unfamiliar wording may still receive the general clue. Keywords can also appear by coincidence or in a denial. No score or mastery decision is made from this matching.

- Run `node --test dialogue.test.mjs server.test.mjs` for both orders, combined answers, isolation from the first problem and all eight teachers on the story through the local API.
- Run `python3 tools/check-methods.py` in a Playwright environment with Chromium. It tests the file classroom at 320 pixels, including reversing each pair, returning to the task, keyboard focus, worked examples and closing the stage.
- Add `--speech-port 4178` for a running local speech classroom. Synthetic audio for “Maybe she wants privacy” passed through Chromium capture, local transcription, review, submission and teacher speech. The typed alternative “Or she could be packing up” then prompted a comparison. A first rehearsal accidentally reused an earlier audio file. The two samples now have distinct filenames and the rerun recognised both.
- The live loopback API returned the expected lesson prompts on all 27 pairs. Both extracted ZIPs completed the story discussion with Chromium offline. The discussion uses written prompts even with a model connected.

These checks measure routing on selected phrases. An independent review should include unexpected synonyms, off-topic replies, negation, natural speech and a delayed explanation in a new context. No child or family testing is reported here.

## Choosing a topic and explaining words

In a [ten-case local pilot](topic-pilot.json) we asked Qwen2.5 1.5B (same digest as the baseline above) to select A or B for an idea or X for neither. The first run provided the task and two keyword lists. It matched 5 of 10 intended labels. The second used short topic descriptions without the task and matched 8 of 10. Reversing the display order and mapping back to the original labels gave 9 of 10. We ignored a trailing full stop. The school survey prompt about food made at home switched categories. “I like chocolate” received a survey category in every run. These are exploratory examples on one machine, with one call per prompt per configuration. They do not support automatic classification.

The classroom instead lets a learner select **Choose my topic** during the 27 open discussions. A spoken or typed choice of first or second selects a question. Common denials skip phrase matching. Some phrasing will still need clarification. A choice is not scored and no pilot classifier runs in the app.

All 42 regional tasks now have authored word help. Try “What does change mean?” during the notebook problem, then submit 33p. The worked definition uses different quantities. On the sketchbook problem, ask for the meaning of inference between the two readings. The activity remembers the previous teacher prompt locally for that step, without saving the learner’s draft. The tests in dialogue.test.mjs and tools/check-methods.py exercise the vocabulary, choice order, discussion recovery and return to practice. Definition matching covers the listed terms in each activity, not arbitrary vocabulary.

On 15 December 2026, all 42 definitions matched the running local classroom API and the **Explain** buttons in each extracted ZIP at 320 pixels offline. A synthetic Daniel voice asked “What does change mean?” through the local microphone test. Chromium received the expected transcript, played the teacher definition to completion and opened the reasoning question after 33p. The Android discussion rehearsal predates word help. Natural speech, hardware and independent content review remain open.

## Hands-on computing · 15 December 2026

The [coverage map](../../SOURCES.md) records the suggested placements and gaps. All six activities use local examples, including fictional AI replies. After a correct choice, open “Try it in a new situation”.

- In England's search course, change which titles match, switch the ranking rule and revise a claim using the notice.
- In California's trail guide, count without sound, correct a basket choice without dragging and control the pace of a museum guide.

Run `python tools/check-computing.py` with Playwright and Chromium. The keyboard, reset, narrow layout and recording playback checks passed on the built page and both extracted archives. The built page also passed the activity checks with `--axe` pointing to axe.min.js. Machine transcription prompted a revision to the river titles so a spoken compound word would not obscure the search rule. Playback and transcription still need human listening review.

All 66 Node tests passed. The regional review checks covered 48 lessons, two versions and three response paths each. The served HTML and staged Android HTML matched the built page by SHA-256. The [Android rehearsal](android/README.md#offline-computing-activities) covered two of the six activities. Testing with real learners, educators and assistive device users remains open. These checks establish interface behaviour and do not measure learning.

## Challenging a correction · 15 December 2026

On 933eabe the classroom detected Qwen2.5 1.5B even when Ollama could not launch its inference runner. The first request failed with HTTP 502. After restoring the runner, the [two completed baseline exchanges](why-before.jsonl) both contained factual errors. For “Why doesn't that work?” with the previous exchange attached, the coin explanation valued two 5p pieces at 50p and the train explanation substituted unrelated times. The run was interrupted during the third request. These are failure examples, not an estimate of model accuracy. The connection label now describes model detection only.

Each of 48 regional lessons now has two additional authored explanations keyed to its two known wrong choices. A short challenge refers to the visible lesson clue without sending the previous learner message. A second request for help leads into the existing method question. Other questions, languages and lesson changes must not silently reuse the clue.

- Run `python3 tools/check-rethink.py --port 4178` against a running classroom. All [96 synthetic pairs](why-after.jsonl) matched their authored clues, including both baseline cases. The test rotates teachers by course pair. It does not compare teachers. These replies bypass model generation.
- Run `node --test dialogue.test.mjs` for phrasing variants, mismatched prompts and an exact answer string check. This check cannot detect indirect giveaways.
- Run `python3 tools/check-pathways.py` and `python3 tools/check-methods.py` for the classroom button, typed challenges and method transition. The optional speech run exercises a live correction by button before the synthetic voice tests.

Free-form objections outside these patterns still need review. Independent assessment of hint quality and learner understanding is outstanding. The latest Android package evidence predates this change.

## Spoken numbers in new problems · 15 December 2026

We sent 15 synthetic English answers through the local voice pack, rotating through the eight teacher voices. Each answer belongs to a different numerical transfer exercise. The classroom heard the same transcripts on both runs. The measured change is in how the teacher interprets them.

| Route to the method question | [Before](numbers-before.jsonl) | [After](numbers-after.jsonl) |
| --- | ---: | ---: |
| Direct match in the local tutor API | 8 | 11 |
| Ambiguous transcript requiring confirmation in the classroom | 0 | 4 |
| Generic clue despite the intended answer | 7 | 0 |

The three additional direct matches were “eight inches”, “six inches” and “six centimeters”. The four ambiguous transcripts contained “33 pens”, “five pins left”, “1940” and “9-12”. The API records these as unmatched. The classroom asks the learner before trying a different interpretation. The learner can also edit the text or supply a different answer. The same prompt appears for incorrect amounts. Accepting “67p” in the notebook exercise leads to a clue about the price.

- Run `python3 tools/check-spoken-numbers.py --port 4178` with the speech classroom and FFmpeg. The JSON lines report the direct match only. The baseline used a48beb8.
- Run `python3 tools/check-number-dialogue.py` with Playwright and Chromium. Replaying all 15 baseline transcripts offline reached the intended method questions, including four explicit confirmations. The same checks passed on each extracted download using `--page` with its HTML file.
- Run `python3 tools/check-methods.py --speech-port 4178` to include the synthetic microphone path, editable transcript and playback of the method question. A money recording from Maya produced “I got 33 pens.” The tester selected **Use 33p**.
- Run `node --test dialogue.test.mjs` for written variants, ambiguous numbers, wrong dimensions, negations and reasoning that needs separate review.

These examples were used to design the matching rules. The numbers above describe this sample only. Natural voices, background noise, varied dialects and accessibility with independent learners still need evaluation. A match does not demonstrate understanding. Audio playback completion is not a listening review. The Android app has no microphone permission and its packaged release rehearsal predates this change.

### Tentative results on a new problem

At `82af327`, “I think it is 33p” advanced the England money problem to its method question. The California ribbon problem also advanced on “I think it is 24 inches”. In both problems, asking whether a known wrong value was right triggered feedback for a submitted mistake.

The classroom keeps a recognised tentative result in the answer field, keeps the current question and choices in place, and leaves the optional review schedule alone. Learners can edit the draft, ask for a clue or submit a definite result. The written API responds to recognised proposals with a clue and an invitation to choose.

The check in `tools/check-number-dialogue.py` passed in both rebuilt offline downloads for all eight teachers in the two regional exercises. It checked the editable draft, focus, no network requests and the three-day review interval after a definite result and correct method. It also replayed the earlier 15 transcript cases. The loopback API returned 912 authored responses with the model disabled and the same number with a model endpoint configured. The test endpoint received zero requests. Both downloads reproduced byte for byte, and all 2,232 recordings in each matched the prior candidate. These checks use written or supplied transcript inputs. Natural speech and installed Android verification remain open for this change.

Orca 51.2 with Chromium 156 announced the England money guidance after focus returned to the existing draft. All 252 Node tests passed.

### Previewing a spoken proposal

The microphone preview now flags a tentative result before **Add to question**. The draft remains editable. Adding it copies the words to the answer field and **Ask** is still a separate action.

In Chromium, the packaged local speech server synthesised two inputs with Kokoro and transcribed them with Whisper Tiny. Robin’s England input returned “I think it is 33 pens.” Maya’s California input returned “I got 12 inches. Is that right?” The earlier `b6abbc2` archive showed neither preview. The updated archive showed both, allowed edits, and retained the question and review schedule through Add and Ask. A definite answer and correct method then earned the three-day review interval. The browser’s only POST requests went to local transcription. Repeat with `python3 tools/check-transfer-speech.py --port PORT`. This run used synthetic microphone audio. Physical listening and natural learner speech remain open.

The `010cdf3` browser inventory matches 4,624 entries from the earlier `a359717` rehearsal. Only `lesson-dialogue.js` and `tutor-client.js` changed. The private audio index links 3,527 audio entries to 964 written sources. All 4,626 browser rights decisions are still pending. [Exact download hashes and inventory comparison](browser-rights-010cdf3.json)

### Keeping guidance visible while editing

The Android rehearsal showed the on-screen keyboard covering tentative-answer guidance below **Ask**. Draft guidance now appears above the answer field and follows it into view when focus returns. The field keeps the learner’s answer and the guidance remains its accessible description. [Earlier Android rehearsal](android/transfer-drafts-010cdf3.md)

In Chromium, the two regional exercises were tested across six layouts with a 360 CSS pixel editing viewport. The earlier layout hid the guidance in eight of twelve runs. The updated layout kept the guidance and draft visible in all twelve, including at 200% text size. At 200% text size, Tab brought **Ask** into view. Linux WebKit passed the touch and draft checks in simulated iPhone 15, iPad Mini and landscape iPad Pro layouts. Orca read the guidance in both exercises. Physical-device keyboard and TalkBack checks are still open for this revision.

## Teacher conversations and optional review · 15 December 2026

On 5aa231a, a correct typed answer to the first England money question created no record with review enabled. The teacher now updates the same local plan as the lesson buttons. Recognised wrong answers and failed method choices shorten the gap to one day. A new numerical transfer result needs a matching method choice to start an independent three-day gap. Only delayed recall can extend an existing interval. A card already due stays due, with its current question variant.

In [a live classroom check](teacher-review.png) at 360 pixels, “fifteen pence” scheduled 18 December. Choosing “The price twice” moved the same lesson to 16 December and Maya asked the learner to reconsider. The reply came from the written lesson. An axe scan of the visible teacher stage found no violations in the tested WCAG A and AA rules.

- Run `python3 tools/check-teacher-review.py` on the built page or pass `--page` with an extracted classroom file. The test passed on both downloads. It checks 48 original lessons, 15 numerical transfers and 33 discussion routes. It includes a correct result with a wrong method, a transcript the teacher could not interpret and a missed question following a previous long interval.
- With the date fixed to 15 December, the browser saved a schedule while an ambiguous money transcript awaited confirmation. Switching notebooks cleared that prompt and the second learner had no schedule. The saved first notebook contained neither test utterance. After restoring the first notebook and advancing the clock one day, the expected question appeared. Turning off review removed the saved plan across reload.
- `node --test review.test.mjs` covers overdue, due today, due tomorrow and later cards. Both versions of all 48 delayed questions passed first-choice, revised and missed paths in `tools/check-reviews.py`.

These are simulated calendar and interaction checks. A notebook selector provides separation in the interface. Anyone with access to the same browser can open another notebook. The tests establish neither retention nor the best interval for any individual. Android was staged but the package evidence predates these changes.

The synthetic speech run of `tools/check-methods.py --speech-port 4178` was terminated after the vocabulary case. The final money case was rerun separately and passed. Confirming “33 pens” as 33p created no schedule by itself. Choosing the wrong check and then correcting it left a one-day interval.

## Reading a graph and a timetable

[Seven before and after exchanges and 16 synthetic voice pairs](figure-probes.json) cover two England lessons. On ed6c4c7 I posted each question separately to the loopback tutor with Anika, automatic teaching mode and no previous exchange. The level was Primary for the timetable and GCSE for the graph. The model was the same Qwen2.5 1.5B as in the baseline. The classroom showed the data, but the model received only a worked example and the task text.

- The model substituted 10:12 from the example, accepted a departure before the walk ended and invented a 45-minute trip. The revised responses separate platform arrival from train departure and calculate 19 minutes from the rows.
- It suggested two dots of different heights might represent equal distances, disputed a plotted observation and invented a maximum of 100 metres. The revised replies check the data and invite a comparison between runners. A claim about every runner now prompts a search for a counterexample.

All seven reruns used written responses. This measures the routing and teaching changes on known prompts. It does not show an improvement in the underlying model or establish how well learners understand the data. Open questions outside the rules still reach the model with the figure and prompt. An exploratory question about the second row drew a vague response even with the rows present. Explicit row questions now have a written route. Test fresh paraphrases and different data with independent reviewers.

We synthesised both short replies with each local teacher, converted them to mono 16 kHz PCM and submitted each recording to the local transcriber. Automatic language detection produced 15 usable readings out of 16. Robin’s “Four minutes” was misheard. Declaring English on authored English choice turns gave 16 usable readings, counting equivalent US spellings and digits. Free questions retain automatic detection. These are generated samples in quiet conditions. Speech from real learners and devices remains untested.

Run `node --test dialogue.test.mjs server.test.mjs` for observation checks and model context. Run `python3 tools/check-figures.py` on the built classroom or pass `--page` with either extracted download for narrow keyboard, correction and transfer checks. With the speech pack and local model running, `python3 tools/check-methods.py --speech-port 4178` includes synthetic Chromium microphone trials.

Both figure exercises passed the synthetic Chromium microphone run with Robin. Chromium sent the English language header, the transcript review showed “4 minutes.” and “4 kilometers.” respectively, and each approved answer led to the expected worked reasoning. Existing free dictation still heard “33 pens” for a money reply and required explicit correction. Both extracted ZIPs passed the offline figure and 48-lesson pathway checks.

## A correct number with a questionable explanation

In [15 paired trials](explained-results.jsonl), the earlier dialogue engine at 193dcc9 received the first accepted quantity followed by “because I added everything” in check mode with the transfer question as context. All 15 returned a generic clue. The new engine asks about the calculation first. For example, Maya asks whether to divide or multiply when finding how many layers fill a tank. After the learner selects division, she explains why and asks what happens to depth when the base area doubles.

These prompts test routing. A recognised quantity followed by a reason triggers a choice between two steps. Both sound and faulty prose can trigger the same question. The teacher checks the selected steps and can flag an explicit false integer equation. It cannot evaluate an arbitrary written proof. Guesses receive a clue. A bare accepted answer still goes directly to the existing follow-up.

- Run `node --test dialogue.test.mjs` for accepted quantities, wrong units, negatives, explicit arithmetic, guesses and hint requests.
- Run `python3 tools/check-teacher-review.py` on the built page or pass `--page` with an extracted classroom file. Both downloads passed first-attempt and revised paths across 15 numerical tasks at 320 px. With review enabled and an empty plan, the result and first step alone scheduled nothing. Two first-choice successes scheduled a different question in three days. Revising the calculation scheduled it for tomorrow. The simulation also checks notebook isolation and erasure.
- The new synthetic speech case in `tools/check-methods.py --speech-port 4178` ran separately in Chromium. Maya’s generated “I got six inches because I multiplied the numbers” survived transcription and manual confirmation in the simulated microphone flow. Selecting multiplication produced a clue. Changing to division led to the variation and its explanation. This run used the offline teaching rules inside the loopback classroom.

The [maths guide](../subjects/mathematics.md) includes both questions and concealed explanations for family discussion. Independent assessment of learning and real speech remains open.

## Evidence checks after an open discussion

On e90391f the 33 open practice tasks used subject terms to choose another question. A topic match gave no evidence that a learner could distinguish a plausible inference from an unsupported one. A separate **Check an AI claim** activity now gives each of these lessons a new scenario with two replies, a clue and a worked explanation. These are authored exercises. Neither the wording of a discussion nor a generated model judgment updates a review.

- In Chromium at 320 px, `tools/check-teacher-review.py` exercised all 33 claims from both extracted downloads. Opening a check and typing “I disagree” created no review entry. Choosing the supported reply in a fresh plan produced a three-day interval. Selecting the distractor on a seven-day plan brought review forward to tomorrow and kept the alternate question. Correction kept that earlier date. The discussion prompt returned after the exercise.
- `tools/check-methods.py` exercised the coin claim through each of the eight teachers, including a wrong choice, clue, correction, distinct reflection and Escape focus return. The loopback speech run read the claim and both replies in the displayed order. A replayed synthetic first-choice transcript selected the displayed first reply. This does not test natural speech.
- `tools/check-accessibility.py` included the claim and reply states in keyboard and axe checks at 320 and 1280 px. `tools/check-text-size.py` checked the claim, clue, explanation and return at 200% root font size. These automated checks do not establish usability with a screen reader.
- `python3 tools/check-workbooks.py` uses Playwright, Chromium and pdftotext. Use `--page` for an extracted download and `--output workbooks.zip` to save the clean PDFs to a new archive. Both downloads produced 16 A4 and 16 US Letter workbooks in a fresh offline profile. Each had five pages, with the tasks on pages two through four and solutions on page five. The survey workbook was also inspected for graph and table layout. Browser print settings, added notes and different fonts can alter pagination.

The cases were written with the implementation. Recognition of one reply is weak evidence. Independent reviewers still need to assess whether distractors are fair, whether learners can defend a different interpretation and whether they apply the idea later without choices.

## Notebook erasure and printed work · 15 December 2026

On 2893a64 a course note remained in the hidden print sheet after switching notebooks and forgetting its owner. A second tab still displayed the forgotten notebook’s current answer and retained the saved question and greeting. The saved storage entry itself had been removed.

Run `python3 tools/check-notebook-privacy.py` with Chromium, Playwright and pdftotext. For each extracted classroom pass `--page` with the HTML path. The test serves that file from memory at a simulated shared origin with networking disabled. It uses synthetic data in a fresh profile. The two download builds passed these checks.

- The standard PDF omitted the course note. A personal PDF contained the literal note and omitted the saved study question. A second standard PDF was clean. Switching notebooks cleared a print sheet even when the simulated host omitted the afterprint event.
- Four tabs shared the same browser storage. A save preserved another tab’s draft. Forgetting the named notebook then cleared its draft, pending teacher question, print content and nickname in those tabs. A different learner’s unsaved note and an unrelated storage item survived. Creating the same nickname opened a new notebook.
- `node --test profiles.test.mjs` checks that verifying a notebook identity does not bypass the conflict check for newer work. A missing record or different identity is distinguished from malformed or temporarily unreadable storage.

### Returning with Back · 16 December 2026

On `9dfb395`, a fifth tab left the classroom before the owner forgot a notebook. On Back, Chromium 156 restored synthetic text in the teacher question, study language, reflection and study question fields. The reflection even received text entered in a different field. The deleted storage entry was already gone.

Classroom controls now request `autocomplete="off"` so browser history does not independently replay a learner’s choices or drafts. Text fields also request that the browser disable spellchecking, as the review forms already did. These are browser preferences. A device keyboard or extension can have its own settings.

The extended notebook test passed on the built page and both extracted downloads. It checks all rendered fields, including hidden controls. After returning, it saves a fresh shared course note and inspects the saved copy for both the new note and any trace of the synthetic former learner. The test exercises a newly loaded document on Back. A suspended page restored from the back-forward cache has a separate reconciliation path.

### Suspended classrooms and reused nicknames · 16 December 2026

On `3473c81`, Chromium 156 restored a welcome screen with **Resume** still enabled after another tab deleted and recreated the selected nickname. The active lesson in a separate tab correctly discarded the previous learner’s drafts. The pending welcome choice, however, identified the notebook by its reusable name.

Both pickers now check the identity that was shown when the choice appeared. This uses the existing random notebook ID in memory. It adds no stored learner information. A changed selection clears on the welcome screen and the learner can choose again.

Run `python3 tools/check-notebook-history.py` with Playwright and Chromium. Pass `--page` for each extracted HTML file. Use this alongside `check-notebook-privacy.py` to cover both ways of returning with Back. Both tests passed on both extracted downloads. The history test enables the browser’s back-forward cache and requires actual persisted page restores. It fails if the browser reloads instead. The test uses synthetic learners and a shared, intercepted origin with networking disabled.

- An ordinary save in another tab preserved the pending selection, course working and teacher question.
- After deletion and nickname reuse, the active lesson cleared its drafts. The restored welcome screen required a fresh choice before opening the new learner’s work.
- A separate simulated timing check changed the record identity without a storage event. Both pickers rejected the stale choice. The classroom preserved the unsaved shared draft until the learner deliberately switched.

This tests application behaviour in Chromium. It does not demonstrate secure deletion from disk, backups, PDF files or printer queues. Browser profiles, origins and downloaded files can have separate storage. Anyone sharing a profile can open its notebooks. Background tabs may process changes later. Independent child privacy review and checks on installed Android builds remain open.

[Spoken drafts and notebook changes](speech-privacy.md) records the recording retry fix and the cancellation checks from microphone permission through local transcription and playback.

## When a learner explains a puzzle answer

On 84bf38e, none of 16 synthetic incorrect explanations kept the original puzzle visible offline. Some responses were loosely related and others changed subject completely. “Two because I only counted the first pair” brought up observational equivalence. In a single loopback trial with Qwen2.5 1.5B the same attempt received praise and an explanation about leaves. See the [recorded replies](puzzle-dialogue.json). The first 16 are offline, followed by one connected baseline and all 16 connected retests. The test script contains the input text for each teacher and round.

Each activity now has a short, authored reasoning check for each of its two rounds. The teacher asks about a specific step, gives a clue after a mistake and returns to the original problem after the learner corrects the step. In [Alex’s classroom](alex-puzzle.png) the prompt above the rule is the problem to return to. The question below it is the one to answer now. After a correct choice, **Test my idea** presents a different case. For example, Alex changes the lengths of the two strips. A correct choice does not establish that the accompanying explanation was valid.

- All 16 connected retests retained the prompt and offered the expected intermediate choice. No puzzle answer was sent to the model. The same script checks that leaving the activity restores the regular tutor endpoint. The intervention changes routing and teaching, not the model weights.
- The test also checks retry order, a repeated error, the return from a check, “Why?”, the next round, and each teacher’s new prediction and worked explanation. It checks one ambiguous explanation containing a correct answer without accepting it as correct. Run it again with both downloaded HTML files via `--page`.
- The separate speech test synthesised “I choose the first one” using Daniel’s local voice. Chromium played it through a simulated microphone after Maya read the question and both choices. The test checked English transcription, explicit approval, the selected branch and zero tutor requests. This is one recording and one observed ordering. It cannot establish recognition accuracy for children or natural speech.

```sh
python3 tools/check-puzzle-dialogue.py
python3 tools/check-puzzle-dialogue.py --port 4179
python3 tools/check-puzzle-dialogue.py --port 4179 --speech
python3 tools/check-puzzle-dialogue.py --port 4179 --spoken-reasons
```

The connected runs require a running loopback classroom with a chat model and, for the last two commands, both local speech services. Use `--baseline` with the older classroom for the original probes. The retained-prompt measure tests continuity, not understanding. In an active puzzle, unmatched words prompt a step check. Use **Ask another question** for a new topic. The checks draw on the active problem and choice history. They cannot interpret arbitrary explanations. Independent educator assessment and family trials remain open. The later [Android rehearsal](android/README.md) covered Maya’s puzzle.

### Responding to reasons in the two puzzles

On f25fda9 each of the 16 incorrect explanations received the standard step check. The revised classroom also offers a short experiment or comparison when the reason contains a familiar cue. See the [paired replies](puzzle-reasons.json). In Chromium the 16 authored examples triggered their matching prompts offline and with the local model available. All 16 same-claim controls with an unrelated reason avoided the targeted prompt. Changing the reason during a retry with “since” also worked in all 16 cases. The tests check that the original question appears once, retry instructions remain intact and no model request is made. Previously a second free response could lose part of the instruction and repeat part of the original question.

Both extracted downloads produced identical replies to the built page and loopback server. The keyboard journeys passed at 320 and 1280 pixels with no axe violations in the scanned states. The spoken run played each teacher’s synthetic voice through Chromium’s simulated microphone for the first puzzle, then submitted the reviewed transcript without corrections. All eight reached the same response as typing. “Two” became “too” and “wall” became “wool”. Both reasons survived. Run speech probes sequentially because the local engine accepts one request at a time.

These checks exercise hand-written English patterns. The examples guided development. Passing them does not measure general understanding, interpretation of negation or improvement in a learner’s reasoning. The teacher makes no judgement about an open explanation. The learner still has to choose a step and return to the problem.

## Hands-on drawings · 15 December 2026

At 4730a71 Maya and Robin could play a rhythm and show the pattern in words. Learners were asked to model fractions and routes for themselves. The classroom now offers an optional drawing for each puzzle. The drawing shows what the learner did and asks a question about that state. It does not select an answer, record a score or schedule a review.

- [Alex’s strips](fraction-strips.png) show one half and two quarters of equal wholes. The test adds the widths of the actual shaded rectangles. They measured 132 and 132 drawing units in both equal-length activities. The new case gives learners eight and twelve same-size squares. Shading half of each produced widths of 88 and 132.
- The first manual check of [Daniel’s return route](return-route.png) found that **Walk back** left the pointer at the bench. The test now checks that one step reaches the tree, that adding a pond changes the first stop, and that the longer walk takes two steps to reach the pond.
- A spoken “Walk back” generated with Maya’s local voice went through Chromium’s simulated microphone and the English transcriber. Approving the transcript put it in the editor. Pressing **Ask** moved the marker. The speech requests for the updated route used Daniel’s voice and included his new question. This tests one synthetic utterance and the reading pipeline. Natural speech, listener comprehension and different accents need separate evaluation.
- The regular checks also exposed a regression in the puzzle conversation. Asking “3.5 feet in inches” during Maya’s second puzzle triggered a tally prompt. The active puzzle now lets complete calculations through the classroom calculator’s parser. The same input returned 42 inches and the factor 12. An explanation with an embedded number still goes to the reasoning check.

Each extracted ZIP passed all 24 combinations of eight teachers with two rounds and one prediction, including the observation text and changes to the drawing. The checks cover retry, hints, reset, keyboard focus, 200% root text at a 320 px viewport, notebook switching and closing the teacher view. They also reject unexpected POST requests. The keyboard and axe journey included the open tap drawing at 320 and 1280 px. A real screen reader user has yet to evaluate these controls.

Run `python3 tools/check-puzzle-board.py --page path/to/classroom.html` against an extracted page. For the synthetic microphone and local speech checks, use `python3 tools/check-puzzle-board.py --port 4179` with the speech classroom running on that loopback port. The results cover classroom behaviour. They do not establish learning gains.

## Secondary English · 15 December 2026

Six synthetic questions in automatic mode used the local tutor with Elena and the GCSE level for both regions. The [initial Qwen2.5 1.5B responses](sec-before.jsonl) include two material errors. The clock reply invented a problem with the brother’s timekeeping. The attendance reply contradicted its own calculation. An increase from 60 to 120 is both a doubling and a 100% increase. The counts alone cannot establish what caused it.

The [same six requests after routing changes](sec-after.jsonl) all returned written lesson prompts. Each offers a second clue and a method check. This tests coverage of known questions, not an improvement to the model. Matching uses phrases within the current lesson and may miss paraphrases or misread intent. Other model replies still need checking.

Run `node --test dialogue.test.mjs` for the saved prompts and context boundaries. Run `python3 tools/check-pathways.py --page index.html` with Playwright and Chromium for six alternate phrasings, follow-up buttons and recording starts. Playback checks cannot assess pronunciation or teaching effectiveness. Independent review of the original passages, feedback and transfer tasks remains open.

## Replies to the reading prompts · 15 December 2026

At 5c13395 the offline dialogue function returned no response for 10 of 12 short synthetic answers with the preceding prompt supplied. The other two triggered a general clue. The [local server baseline](reading-before.jsonl) used Elena, GCSE and Qwen2.5 1.5B in automatic mode. It explicitly endorsed three independent riders even though the reports traced back to one interview. The [replay](reading-after.jsonl) records the same requests, each with the preceding exchange. All 12 now use written responses. The six misconceptions invite another attempt. The six observations lead into a choice about method. These examples informed implementation and do not measure generalisation.

In Chromium, run `python3 tools/check-pathways.py --reading-port 4179` with the local tutor running on that port. The test opens each lesson, requests a different clue, makes a mistake, revises it and checks for two method choices. Only the opening questions should reach the tutor endpoint. Recognition uses the current board prompt. It does not require a saved conversation. Unmatched questions can still reach the local model.

Run `python3 tools/check-spoken-reading.py --port 4179` with the local voice pack for [synthetic speech results](reading-voice.jsonl). The test synthesises learner phrases with eight voices, transcribes them and submits the text with the matching prompt. On the first run 11 of 12 produced the intended response. Robin’s “The dog” became “The Doggy”. After accepting this synonym, all 12 transcripts triggered the intended branch, including the same transcription difference. The test bypasses microphone capture and cannot establish natural speech accuracy or learner understanding.

## Checking the reason during delayed review · 15 December 2026

At de94b8e the first correct selection called the scheduler immediately. A learner could move from three days to seven by choosing 11 minutes on a median question, even if they were using an extreme value to decide how many middle entries to use. The new [reasoning step](review-reasoning.png) asks why. A mistaken reason leads to [worked feedback and a shorter interval](review-retry.png). A correct answer alone leaves an unassisted review due. An initial miss already schedules tomorrow and rotates the question once. Subsequent help cannot promote the interval or rotate the card a second time. The schedule stores no explanation or choice text.

- Run `python3 tools/check-reviews.py --page PATH` on either extracted HTML file. Each of 108 cards was tested with six paths covering two independent correct choices, a wrong reason, uncertainty, a guided correction, a guided correction followed by a wrong reason, and two missed answers. That gives 648 simulated paths per download. The test also checks the text passed to a simulated device voice, interrupted reviews, rotation and overflow at 320 CSS pixels.
- Run `python3 tools/check-teachers.py` on the built classroom to check keyboard choices, calendar changes, saving, notebook switching and removal. The initial interruption test read the hidden panel before the browser dispatched the details toggle. It now waits for the card to clear.
- Run `python3 tools/check-review-voice.py --port 4179` with a local speech server on that port. The median card played the question, reasoning prompt and three choices in display order, then scheduled the missed reason for tomorrow.

Choosing a reason provides a limited check. A learner could guess twice. These cases exercise the software and do not measure lasting understanding. The earlier afc6216 Android rehearsal predates these questions.

## Spoken review choices · 15 December 2026

At 8c0e956 the learner could listen to the review but the microphone could not select an answer. The voice classroom now numbers the choices on screen and in speech. The [confirmation dialog](recall-choice.png) pairs an editable transcript with the proposed choice. Saying “option two” identifies the second position. Bare numbers are treated as potential answer text. A disabled choice cannot be submitted again. Confirmation activates the same button as a manual selection. The teacher can read the matched answer back before submission.

With a local voice pack running, repeat these checks one at a time.

```sh
python3 tools/check-review-mic.py --port 4179
python3 tools/check-review-voice.py --port 4179
```

Chromium received a synthetic recording generated with Daniel’s voice through its test microphone. The local recogniser returned “I choose Option 2.” for the median exercise. The test compares the preview and replay request with the current shuffled button. Cancellation and editing left the schedule unchanged. Confirming the correct number moved to the reasoning step. Confirming the mistaken reason scheduled tomorrow. The additional disabled choice, failed retake and review reset checks simulate transcription responses. They test draft handling separately from recognition. No natural speech, physical microphone or learner evaluation was involved.

The standalone files and Android app keep manual choices. They do not require a speech service. The earlier Android package has no numbered review interface. See [the voice guide](../spoken-lessons.md#speak-back-to-a-teacher) for setup.

## Single-digit speech in counting puzzles · 15 December 2026

A short spoken count can sound like another word. With the f86b064 English transcription settings, “five” sometimes became “bye”. The optional digit setting gives the recogniser a general number cue and limits decoding to 16 new tokens. It never receives the correct answer or choices. It accepts only a complete digit or its English name after ordinary terminal punctuation. Learners can correct the transcript before submitting. A failed recognition opens the text field for manual entry. The digit setting is unavailable for open questions and off by default in counting puzzles.

The audio came from Jakobovski and contributors’ [Free Spoken Digit Dataset](https://github.com/Jakobovski/free-spoken-digit-dataset/tree/26eb9aaf76e81b692f806f9140c2d2777410d7a1), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The local tests resampled the public clips and added silence. Neither recordings nor derived audio are included in this repository or the classroom. No family or classroom recordings were collected.

### Method

Use the speech pack’s Python environment for the first four checks. The last command uses Playwright, Chromium, FFmpeg and a running local voice classroom. Keep the dataset checkout separate from the app.

```sh
git clone https://github.com/Jakobovski/free-spoken-digit-dataset.git /tmp/ols-fsdd
git -C /tmp/ols-fsdd checkout --detach 26eb9aaf76e81b692f806f9140c2d2777410d7a1
.lesson-speech/venv/bin/python tools/test-digit-speech.py
.lesson-speech/venv/bin/python tools/check-count-controls.py
.lesson-speech/venv/bin/python tools/check-human-counts.py /tmp/ols-fsdd --development
.lesson-speech/venv/bin/python tools/check-human-counts.py /tmp/ols-fsdd
python3 tools/check-count-mic.py /tmp/ols-fsdd --port 4179
```

- Development used recording 5 of every digit from each of six speakers. The original settings matched 35 of 60. Listing the ten digits as a cue produced repeated strings and only 25 matches. A short single-digit cue gave 41. The selected prompt asking for a number gave 45.
- The [comparison](public-digit-check.json) uses the dataset’s test indices 0–4. The same six speakers appear in development and test. A match requires one correct numeral or number word. “No digit” includes unrecognised speech, unrelated text and multiword guesses. The count subset includes digits 2–6 because they occur as choices in Maya’s and Robin’s puzzles. Direct tests used linear interpolation from 8 to 16 kHz with half a second of silence on each side.
- Negative controls included silence, three tones, four seeded noise samples and eight synthetic phrases. The digit setting returned no digit on all 16. These controls cannot rule out false matches in other speech.

| Final paired run | Exact | Wrong digit | No digit | Exact on 2–6 |
|---|---:|---:|---:|---:|
| Ordinary English | 168/300 | 0 | 132 | 65/150 |
| Optional digit mode | 235/300 | 2 | 63 | 109/150 |

An earlier separate run gave 164 ordinary matches and 235 in digit mode. The final paired run alternates modes per clip and preserves leading punctuation so that “.5” cannot become five. The reason for the ordinary score variation is unresolved. Digit mode ranged from 22 to 46 exact matches per speaker out of 50. Two incorrect digits survived filtering. Learners must review and submit their own answer before Maya or Robin reacts.

Chromium played development recordings of two and four from all six speakers through a simulated microphone in Maya’s puzzle. Eight of twelve matched. The other four produced no digit and the test completed each turn by typing in the same dialogue. This small check covers review, correction and the teacher’s response. It cannot establish performance with physical microphones, children, unseen speakers or spontaneous classroom conversation.

## Read-aloud voice selection · 15 December 2026

On 0f1614a, a simulated failure for every utterance of Maya’s counting puzzle showed that Chromium received three utterances with an unspecified voice. The classroom reported “Finished reading.” even though each call failed. This exposed a route to the platform default. We did not observe any external transmission.

The revised classroom checks for a browser-reported local English voice before each passage. With an unavailable loopback voice pack it can switch before the first passage. A busy server, playback already in progress and microphone draft replay do not trigger that switch. The flashcard voice check also requires an explicit boolean true. Only the flashcard script hash changed in the media inventory.

Run the following with Chromium and Python Playwright. The port refers to a running local classroom. Omit it for file-only checks. The optional native run speaks the prompt aloud and requires an installed English voice.

```sh
python3 tools/check-device-voice.py --port 4179
python3 tools/check-device-voice.py --native
python3 tools/check-review-voice.py --port 4179
```

- Simulated remote, missing-locality and non-English voices received no text. Delayed voice discovery, cancellation, disappearance between passages, playback error, order and close passed. Simulated 429 and 503 responses took separate paths. A synthetic microphone draft stayed out of device speech when server replay failed.
- In offline Chromium using a dedicated Speech Dispatcher socket with eSpeak NG, the native run selected en-GB for Maya’s question and both numbered choices. Dispatcher logged audio samples and three completed ALSA playbacks to a null device. This checks synthesis and order. It does not assess sound quality or pronunciation.
- The local classroom separately played the median review question, reasoning prompt and three choices through the real local speech server. A wrong reason scheduled the next review for tomorrow.
- The browser relies on voice metadata. The checks cannot establish how other browsers, operating systems or third-party voice providers handle text. The Android rehearsal at f96f2aa predates this change.

Both rebuilt archives passed the voice selection checks, 648 simulated review paths each, 16 teacher puzzle exchanges each, four mobile viewport sizes, keyboard journeys and axe scans of those states. All 80 Node tests passed.

## Checking the first reason · 15 December 2026

At 52cb232 a first correct choice could start a three-day interval even if the learner had guessed. The initial course and teacher questions now ask for a method before showing the full explanation. The [pear example](first-method.png) follows “15p” in Year 2. This changes the first practice interaction. The delayed review still has its own questions and reasoning checks.

| Offline Chromium probe across England and California | 52cb232 | Revised classroom |
| --- | ---: | ---: |
| Lessons scheduling after just the correct course choice | 54/54 | 0/54 |
| Lessons scheduling after just the correct typed answer | 54/54 | 0/54 |
| First wrong choice followed by “I disagree” missed the second clue | 54/54 | 0/54 |

Run `python3 tools/check-first-reasons.py --measure --page PATH` against either build to measure those outcomes with an empty opted-in schedule. Omit `--measure` for assertions and the additional method and keyboard tests on the updated build. In all 54 lessons the independent pair started a three-day interval. Choosing a wrong method on the course page and then correcting it kept the interval at one day. After a correct teacher explanation, “Are you sure?” opened the self-check. Another challenge reopened the method. The previous-message checkbox was off.

A challenge during a method check requests a clue and keeps the order of the choices. It does not itself record a mistake. A later correct choice after that clue counts as supported. `tools/check-teacher-review.py` covers the plan, a next-day question, notebook isolation and erasure. The tests use synthetic choices and cannot tell whether a learner guessed twice. No schedule stores a transcript or a reason.

With the local voice classroom running, `python3 tools/check-first-voice.py --port 4179` used two synthetic Daniel recordings in Chromium after a typed answer of “fifteen pence”. In the [recorded runs](first-voice.jsonl), “I disagree” elicited a clue without recording an outcome. “I choose the first one” chose the wrong method in that ordering. In each case a corrected choice led to tomorrow’s review. Each exchange made one tutor request for the opening answer. The follow-up used the visible lesson locally. This exercises authored questions and speech recognition, not model reasoning or natural child speech.

The 108 paired retry and “why” probes passed on the loopback server. An older browser test read the board before the scrolling microtask completed. It now waits for that update before measuring the same visibility limits. The method checks passed across 54 lessons and eight teacher reflections. Enlarged-text checks include the new course choice, correction and explanation at 200% on three viewport sizes. The Android package tested at f96f2aa predates this work.

Both extracted downloads passed the first-reason probes, schedule tests, all 54 pathway lessons, six computing activities, keyboard and axe checks and 648 delayed review simulations each. The Node suite passed 81 tests.

## 15 December 2026 · Third delayed review

At `4b178d3`, the third scheduled check repeated the first prompt in 54 of 54 regional lessons. With the three-question cycle, it repeats in 0 of 54. The fourth visit deliberately returns to the first question. This measures prompt reuse. We have no evidence yet that learners retain more or can explain the method without choices.

Each new problem has a clue, a worked explanation and a separate question about the reasoning. For example, two room pricing rules agree at one hour. The follow-up asks why a one-hour booking is a poor test, and the worked example compares the two-hour prices. These questions revisit existing skills and add no standards coverage.

Run `node --test test.mjs *.test.mjs` for the rotation, distinct prompt and save checks. Old notebooks with the second question pending still open on that question. The new position field stores only the next question number. Older builds cannot read that position and may restart the cycle. In Chromium, `python3 tools/check-teachers.py` saves and reloads a notebook through four simulated dates, including a correction followed by a new problem the next day. The checks passed along with notebook isolation and erasure.

Both extracted archives passed 972 delayed checks each with `tools/check-reviews.py --page <extracted-html>` (54 lessons × three questions × six response paths). The spoken archive run was interrupted after computing. The remaining accessibility and review checks passed separately on the same extracted page after a byte comparison with the built page. Read-aloud assertions inspect the text sent to speech. The 82 Node tests passed. These checks do not cover physical devices, natural speech or independent educator assessment.

## 15 December 2026 · Changing a puzzle answer

The same seven browser probes ran on both puzzles with each of eight teachers. The [baseline](revisions-before.jsonl) used the HTML at 14d02b5. The [updated results](revisions-after.jsonl) used the extracted offline classroom. Each row covers one teacher and one round. Counts below are successful rounds.

| Learner action | Before | After |
| --- | ---: | ---: |
| Revise a wrong answer with “Wait, I meant…” | 0/16 | 16/16 |
| Ask “Can I try again?” during a reasoning check | 0/16 | 16/16 |
| Correct a choice during that check | 0/16 | 16/16 |
| Request a clue without completing the puzzle | 15/16 | 16/16 |
| Reject an answer without earning credit | 16/16 | 16/16 |
| Name both choices without earning credit | 16/16 | 16/16 |
| Offer a longer reason and receive a check instead of a grade | 16/16 | 16/16 |

Elena previously accepted “Clue” as “It is a clue”. The help request now takes priority. Explicit revisions require a whole matching choice or its position. Asking to start again returns to the question without storing the conversation.

Run `python3 tools/check-puzzle-dialogue.py --revisions --page <html>` with Chromium and Playwright. Add `--baseline` for the previous HTML. For local speech, run `python3 tools/check-puzzle-dialogue.py --revisions --spoken-reasons --port 4179` with the voice classroom listening on that port.

In [eight synthetic microphone trials](revisions-voice.jsonl), seven transcripts matched the intended words ignoring case and end punctuation. Elena’s “a pea” was misheard. The test deliberately used the known intended choice to repair the draft before submitting. It also selected and undid a replacement in every round, checked that the teacher’s reply had not changed and verified that the draft and replacement buttons cleared on close. Only pressing Ask completed the puzzle. No puzzle reply required a model call. These are authored interactions and synthetic voices. Real recognition accuracy, ease of repair and learning remain unmeasured.

Both extracted archives matched the built HTML byte for byte. Each passed the 16 revision rounds, existing puzzle explanations, four mobile viewport sizes and keyboard and axe checks in the scanned states. The Node suite passed 82 tests. Local voice playback also passed the spoken puzzle choice and scheduled median review checks. The Android evidence for 8c8f1d0 predates these changes.

## 15 December 2026 · Explaining a clue

After a hint, a learner asked “Why?” and then “Can you explain that another way?” in 40 situations. Each teacher had two original puzzles, two reasoning checks and one prediction. The [previous HTML at a6eed5c](puzzle-why-before.jsonl) sometimes switched to a different question. The [new classroom](puzzle-why-after.jsonl) keeps the same task. [Rafael’s example](puzzle-why-example.png) uses letters blurring at a distance to help a learner think about a fine vein on a leaf.

| Observed behaviour | Before | After |
| --- | ---: | ---: |
| Kept the original problem and choice order after “Why?” | 24/40 | 40/40 |
| Offered a different follow-up while retaining the choices | 0/40 | 40/40 |
| Gave a generic instruction to choose during either turn | 40/40 | 0/40 |

Run `python3 tools/check-puzzle-why.py --page <html>` with Playwright and Chromium. Add `--baseline` for the old HTML. Round indices 0 and 1 identify the original puzzles, step indicates their reasoning check and 2 identifies the prediction. The new checks compare the typed and button responses, verify the final question, and flag a literal option inside the added text. The same 40 transcripts came from both extracted archives. The keyboard drawing checks in `tools/check-puzzle-board.py` preserved the drawing and choice order through both explanations in 24 activities.

With the voice classroom running, `python3 tools/check-puzzle-why.py --port 4179` captured [one synthetic follow-up](puzzle-why-voice.json) through Chromium. After an incorrect choice and the Why button, local recognition transcribed the request for another example. Maya read the example, question and two choices in order. The teacher used authored explanations without sending the puzzle to a chat model. These checks establish continuity in the tested interactions. They cannot detect every indirect answer cue, establish natural speech accuracy or show whether a learner understood the explanation. The Android rehearsal at 8c8f1d0 predates this change.

## Secondary computing and spoken binary answers · 15 December 2026

At `2004cb3`, the regional computing courses stopped at Year 4 and Grade 4. The [coverage map](../coverage.md) now includes six further lessons, taking the regional catalogue from 18 courses and 54 lessons to 20 courses and 60 lessons. Grade 7 is a suggested entry point within California’s grades 6–8 band. Each new lesson has two misconception prompts, a discussion, a claim to challenge, a worked transfer task and three delayed problems that ask for both a choice and a reason.

* In the [museum experiment](ks3-display.png), predict each carry before stepping through 1110 + 0011. Compare the five-bit result with the four visible lights. The keyboard test also tries all 16 patterns in the lamp activity.
* In the [bike counter experiment](ks3-chart.png), compare the same counts under two scales. Separate activities change the observation window and group a synthetic log by minute or event code. No real journeys were collected.

The first synthetic recording of “zero, one, zero, zero” produced a hyphenated transcript that did not match an option. The parser now accepts single bits separated by hyphens in fixed-width answers. With the local voice server running, `tools/check-binary-voice.py --port PORT` passed with “0-1-0-0.”, rejected the edit “100” and waited for confirmation before asking about the carry. `tools/check-review-voice.py --port PORT` checked the text sent to the local synthesiser and waited for playback to finish. The original read-aloud assertion expected the displayed digits verbatim. It now checks the spoken sequence separately from the displayed text.

Local transcription of the six recordings flagged “a lit lamp” as “a little amp”. That explanation was rewritten and recorded again. The repeat recovered the revised sentence. One title, “Count a busy bike rack”, still transcribed as “Account a busy bike rack”. A human listening review and testing with natural learner speech remain open. These results measure software behaviour. Independent educators and families have yet to evaluate comprehension, transfer and retention. The previous Android rehearsal predates these additions.

All 83 Node tests passed. Extracted copies passed the first-answer, teacher review, pathway, keyboard and automated accessibility checks before the hyphen fix. After that fix, both rebuilt ZIPs passed the package check, all 12 computing activities at 320 CSS pixels with axe, the hyphenated teacher answer and 1,080 review paths each (60 lessons × 3 variants × 6 outcomes). The review matrix uses synthetic schedules and intercepts the device voice script. These checks cannot establish screen reader usability or real-world retention.

## Teacher follow-ups after a claim · 15 December 2026

At `97fe459`, each teacher finished all six secondary computing claim checks with the same general question for that teacher. For example, Maya always asked what would go wrong with the other approach. The classroom offered no choices for testing that prediction.

Each of these six lessons now offers a new situation after a learner resolves the fictional claim. The teachers share the evidence and answer key for each task. Each offers a different way into it. A learner can choose, type, ask for a clue, see an explanation, retry or return to the original discussion. The prediction does not reschedule the claim.

Run `python3 tools/check-computing-teachers.py --page PATH` in a Playwright environment. The offline Chromium run exercised 48 teacher and lesson combinations. Each covered an initial misconception, a second clue, reasoning, an incorrect claim response, revision and the extra prediction. Both retry and explanation paths preserved the review record. The four-light case rejected a lone 1 and accepted “zero zero zero one”. These checks use scripted text and button input. They establish neither voice recognition nor understanding by learners.

## Short predictions and explanations · 15 December 2026

A bare “two” in a counting task could select the second button regardless of its label. The baseline from `214ddc5` used `tools/check-prediction-reasons.py --measure` against six lessons in both option orders. Each trial opened a fresh claim and tested four scripted inputs separately. A match means the old teacher displayed the worked reason or the new teacher opened the evidence check. It does not imply that the learner’s reason was sound.

| Behaviour | Before | After |
| --- | --- | --- |
| Recognised the intended short result | 4/12 | 12/12 |
| Recognised the intended result before an explanation | 0/12 | 12/12 |
| Gave the expected clue for a wrong result | 3/12 | 12/12 |
| Asked for clarification on ambiguous wording | 12/12 | 12/12 |
| Sent a correct result to a wrong-answer clue or accepted a wrong or ambiguous result | 3 | 0 |

The examples were selected during development. Some baseline matches depended on chance button placement. The new check requires explicit position words for positional selection during a prediction. It accepts a limited set of whole answers and checks the result separately from a reason introduced by “because” or “since”. A familiar topic can prompt a counterexample. The teacher asks a further evidence question and withholds the worked explanation until the learner selects a reason, requests help or makes repeated unsuccessful attempts. Neither prediction step changes the saved review schedule. The earlier Android evidence for `561b6ea` predates this change.

Run `tools/check-prediction-reasons.py --page PATH` against an extracted classroom and `tools/check-computing-teachers.py --page PATH` to repeat both orders and all eight teacher journeys. With a local voice classroom, `tools/check-prediction-voice.py --port PORT` used a synthetic microphone. The local recogniser recovered “two crossings because the code P is repeated.” The editable draft waited for submission. An incorrect reason elicited a clue, and revising it displayed the worked explanation. The only POST went to the local transcription endpoint. This test did not sample natural learner speech or use model grading.

The [adult review sheet](computing-pilot.md) offers separate transfer tasks for a later human review. No participant results are claimed. See the [Play checklist](../../store/play/console-guide.md) for the updated account status, which supersedes earlier verification reminders.

## Reasons in a learner’s own words · 15 December 2026

The six secondary computing prediction tasks previously required the displayed reason or its position. On source f0db091, a correct paraphrase failed to reach the explanation in 12 of 12 trials. The associated mistaken paraphrase also failed to trigger its specific clue in all 12. Each trial pairs one lesson with one of the two choice orders. These are six distinct examples per category, repeated with the order reversed.

The new offline matcher checks whole statements against 68 correct and 49 mistaken phrasings in the course data. It tolerates selected contractions, number words and introductions. A match to both sides is unresolved. An unfamiliar explanation prompts a lesson-specific question. The class does not infer understanding from a keyword or change the review schedule on this optional step.

Run `tools/check-prediction-reasons.py --page PATH` with the extracted HTML. In the updated classroom 12/12 correct paraphrases reached the explanation and 12/12 mistaken ones got the first clue. All 36 negated or mixed trials stayed on clarification. These development examples informed the phrase list. They measure routing and give no estimate of how often learners will be understood.

Run `tools/check-prediction-voice.py --port PORT` on a local speech server, then repeat with `--reason` and `--edit`. Chromium used synthetic microphone input. “Both have the same letter” worked directly. The short phrase “The code P is repeated” became “The Cold P is repeated” and failed to reach the solution. The edit run explicitly corrected the draft before confirmation. The longer prediction containing “the code P” transcribed correctly. In each successful run the board waited for submission and the browser posted only to local transcription. No human voices were evaluated.

Both extracted downloads passed the prediction checks, all 48 teacher routes in `tools/check-computing-teachers.py` and the scanned keyboard and axe states at 320 and 1280 CSS pixels. All 85 Node tests passed. The Android and screen reader captures for 9ce1260 predate this wording change.

## Checking two possible readings of a short reply · 15 December 2026

In **Repair a double scan**, a spoken reason of up to 12 seconds gets a second local transcription with the fixed prompt “Computing. A classroom discussion about a bicycle counter.” The recogniser sees neither the learner’s previous words nor the expected answer. The original draft remains selected. A different reading is offered as an edit. The learner can undo it, type, record again or use a displayed choice before confirming. Adding to the reply does not submit it.

The second pass runs only at the evidence question, with English speech enabled. The worker rejects alternatives that change the sequence of single letters, digits, number words zero through nine or selected negatives. This cannot detect every change of meaning or fix a mistaken first reading. There is no second pass for digit mode, open questions, other lessons or longer recordings. The two passes share one recording and one local request.

We compared ten phrases across eight synthetic voices, including negative statements, a different letter and “The cold weather is here.” The comparison ignores case and trailing punctuation. A more specific prompt naming time and event code offered eight alternatives, including five alongside correct drafts. One changed “letter Q” to “latter queue”. We rejected that prompt. A browser recording also produced two inaccurate readings with the simpler prompt before the single-letter filter was added.

Run `.lesson-speech/venv/bin/python tools/check-scan-speech.py` with the installed local models and FFmpeg. The [synthetic results](scan-speech.json) cover a fixed set of development examples. Different microphone encoding or timing can change a result. The fake microphone check uses `tools/check-prediction-voice.py --port PORT --compare` to require the intended wording in at least one reading. It exercises keyboard replacement, undo, draft review and explicit submission. No child speech, physical microphone or comprehension was tested.

Replaying the same 80 recordings through the final worker gave 76 matching first drafts. One additional phrase matched the alternative. Three versions of “The times match” still differed, twice as “The Times Matchy” and once with an extra apostrophe. All 16 negated phrases matched the first draft. The extracted spoken download, using the installed local models, passed the comparison, the unedited “Both have the same letter” reason and the longer spoken prediction. Earlier microphone runs sometimes got the correct first reading with no alternative, so the check now exercises undo on a displayed choice in that case. The final comparison run exercised the actual alternative. The 85 Node tests and six speech mode unit checks passed.

### Computing follow-ups after two misses · 15 December 2026

In the classroom at 6d09d2e, choosing the weaker option twice automatically displayed the full worked explanation. [Before and after counts](computing-practice.json) cover six computing lessons across England and California, eight teachers, prediction and evidence stages, and both orders of the options. All 192 scripted routes reproduced this behaviour.

The updated teacher offers a related question with different quantities or a simpler situation. A second mistake on the smaller question offers a different way to investigate. Learners can request its explanation, return directly or answer and resume the earlier question. The earlier options retain their order. A request for the original evidence explanation now includes the reasoning behind the prediction.

- Offline Chromium at 360 pixels wide passed 192 routes with no automatic display of the original worked explanation on the second miss. All 192 returned to the original task and accepted a revision without changing the existing review record. Both extracted ZIP classrooms gave identical results.
- At 320 pixels wide, the last selected teacher also passed 12 keyboard returns from unfinished examples on the main page. The test fills the answer, activates Ask, then uses Tab and Enter to return. It checks focus, order and the absence of the smaller example's worked explanation.
- Run `python3 tools/check-computing-practice.py` with Playwright and Chromium. Use `--page` for extracted HTML. For the baseline, save `git show 6d09d2e:index.html` to a local HTML file and pass that path with `--page` and `--measure`. The measurement mode skips the keyboard checks.
- These are scripted dialogue checks. The leak count measures exact inclusion of the worked text. It cannot assess subtler clues or whether a learner understood the idea. Other lesson stages may still give a worked retry. Human evaluation, microphone input and Android runs of this change remain open. The bcfbdc1 Android rehearsal predates these new lessons and downloads.

### Repeated method mistakes across 60 regional lessons · 15 December 2026

The [method practice comparison](method-practice.json) extends the computing check above. At bb022a0 the second incorrect choice automatically showed the complete authored reason in all 394 scripted attempts. These include both orders of the first two choices for each of 60 method checks, 60 reasoning checks after a correct original answer, 45 fictional claims, 15 new-problem methods, 15 calculation checks and two figure questions.

Each lesson now has a related example. The original method, calculation, variation and claim stages within a lesson share that example. Figures and computing predictions have their own examples. The learner can try a smaller problem, ask for its explanation, leave it unfinished or work back to the earlier question. Further mistakes on the smaller problem bring a second approach. These examples are support and should not be counted as fresh evidence of independent understanding.

All 394 attempts reached the smaller problem and returned to the earlier step without automatically displaying its full reason. The main classroom and HTML extracted from both ZIPs gave identical counts at 320 pixels in offline Chromium. The check also covers focus, negated answers, first and second clues, explicit requests for an explanation, choice order and unchanged review state during the detour. Where completion schedules a review, the test expects a one-day interval after help. The separate 192 computing routes and 12 keyboard returns passed again.

To reproduce, run `python3 tools/check-method-practice.py` with Playwright and Chromium. Use `--page` with either extracted classroom. For the baseline, export `git show bb022a0:index.html` to a local HTML file and add `--measure --page` followed by its path. The baseline returns column counts completion through the new detour only.

The test detects the literal worked reason. An example or a clue can still strongly suggest the target answer. These checks use scripted choices and text, with the default teacher in the 394-route check. They do not measure learning, recognition of live speech, behaviour in the Android app or the quality of generated dialogue. The earlier Android rehearsal and item-level rights review predate these changes.

### Speech in smaller examples · 15 December 2026

The [synthetic transcript set](practice-speech.jsonl) covers both labels for all 68 smaller examples. Kokoro spoke each displayed label once, rotating among eight teacher voices, and the local English faster-whisper worker transcribed it. This direct test passes the raw label to the synthesiser. Classroom code separately adds position words and spells out binary patterns. Two controlled browser runs checked that distinction with a synthetic microphone.

| Matching the same transcripts | Intended option | Unmatched | Opposite option |
| --- | ---: | ---: | ---: |
| 61bc8a0 | 95 | 41 | 0 |
| Updated wording and matcher | 112 | 24 | 0 |

The change covers numeric wording, abbreviated units, quotation marks, two-digit patterns and lamp names. Recognition itself has not been retrained. These data were used to refine the matcher. They are a regression check rather than an independent estimate of accuracy. Examples still requiring correction include “Snow” for “No” and “3 hours called” for “Three owls called”. The tests contain synthetic labels only. No learner recordings are included.

- Offline Chromium replayed each stored draft through the teacher’s preview with both option orders. The main classroom and each extracted ZIP returned the counts above for each order. Preview left the prompt, options and review schedule unchanged. Live recording requires the local voice service.
- On loopback with a synthetic Chromium microphone, the two-lamp exercise sent “one zero” and “zero one” in display order for playback. A draft of “10.” previewed the 10 option. Editing, replacing, undoing, and adding the reply left the problem in place. Pressing Ask returned to the original method question. The separate review test used a synthetic four-bit recording and edited drafts for a three-bit extension. Both required explicit confirmation and a reasoning step.
- The 394 method routes, 192 computing routes and review checks passed again. No physical microphone, learner, screen reader or Android acceptance was measured in this run.

Run the following from the project root. The first command uses the installed speech environment and ffmpeg. Keep fresh results separate from the stored comparison.

```sh
.lesson-speech/venv/bin/python tools/check-practice-speech.py > "$NEW_TRANSCRIPTS"
node tools/score-practice-speech.mjs "$NEW_TRANSCRIPTS"
git show 61bc8a0:lesson-dialogue.js > "$SCRATCH/before.cjs"
git show 61bc8a0:courses/pathways.json > "$SCRATCH/before.json"
node tools/score-practice-speech.mjs docs/evaluation/practice-speech.jsonl "$SCRATCH/before.cjs" "$SCRATCH/before.json"
node tools/score-practice-speech.mjs docs/evaluation/practice-speech.jsonl
python3 tools/check-practice-previews.py
```

The preview test also accepts `--page` with an extracted classroom. With the local speech classroom running on port 4197, run `python3 tools/check-practice-mic.py --port 4197` and `python3 tools/check-binary-voice.py --port 4197` in the Playwright environment.

### When a smaller example is solved but the original mistake persists · 15 December 2026

The [offline Chromium comparison](solved-examples.json) starts with two wrong choices, a smaller example and a correct response to that example. It then repeats the original mistake twice. Counts include both choice orders. The 192 computing runs also vary all eight teachers.

| Guided routes | Runs | Forced repeat on a0dd5ba | Forced repeat after change | New question on first retry |
| --- | ---: | ---: | ---: | ---: |
| Method, original result, diagram, reasoning, transfer and AI claim | 394 | 394 | 0 | 394 |
| Computing prediction and supporting evidence | 192 | 192 | 0 | 192 |

Each of the 149 distinct decisions has a written question that tests the mistaken idea. For instance, accepting a headline as proof of independent reporting prompts the learner to count the interviews behind two editors’ headlines. After another miss the teacher suggests a way to compare the choices. The learner can revisit the example by button or text. The solved flag lasts for the current decision only. Skipping the example leaves the usual support available. The two answer choices keep their positions throughout.

The tests check for the written follow-up, unchanged answer order, absence of the worked reason before correction, optional return and unchanged review state during the extra attempts. The Node checks also reject a follow-up containing the full answer label. These checks cannot rule out subtler clues that make an answer too obvious. The examples and timing still need educator and family evaluation. No learner outcomes were measured.

Run these commands from the repository root with Playwright and Chromium. Use a new temporary directory for the earlier classroom.

```sh
scratch=$(mktemp -d)
git show a0dd5ba:index.html > "$scratch/before.html"
unzip -p examples/Open-Lesson-Studio-offline.zip Open-Lesson-Studio.html > "$scratch/offline.html"
unzip -p examples/Spoken-Classroom.zip index.html > "$scratch/spoken.html"
for test in tools/check-method-practice.py tools/check-computing-practice.py; do
  python3 "$test" --measure --page "$scratch/before.html"
  for page in index.html "$scratch/offline.html" "$scratch/spoken.html"; do
    python3 "$test" --page "$page"
  done
done
python3 tools/check-teacher-review.py
python3 tools/check-practice-viewport.py
python3 tools/check-practice-previews.py
```

All three current HTML files matched byte for byte. Stored synthetic speech previews still matched 112 of 136 labels in each order, leaving 24 unmatched. This replay covers the answer choices. Live speech, the new follow-ups on Android and screen-reader delivery need separate checks. The previous Android package and lesson review hashes predate the new wording.

### Secondary science · 15 December 2026

The [coverage map](../coverage.md) adds three lessons each for England KS3 and California Grade 7. California’s standard covers Grades 6–8. Grade 7 is the suggested entry point. These are partial investigations with fictional data. [Sources and gaps](../../SOURCES.md#curriculum-pathways) include the daylight calculation and limits of each investigation.

| Experiment | Observable check in offline Chromium |
| --- | --- |
| Move the ends of a day | Earlier sunrise lengthens the interval. Moving both ends equally restores its original length. |
| Change the tilt | At 50 degrees north, ideal December daylight is about 7.9 hours. Removing the tilt gives 12.0 hours. |
| Compare two observatories | Opposite 50-degree sites exchange 7.9 and 16.1 hours at the solstices. Equatorial sites give 12.0 hours. |
| Compare the survey markers | A raised water line can mimic a change in the channel. Only the erosion case moves the surveyed edge. |
| Recover a missing frame | Additional observations narrow the event window from six hours to four and then one. Duration remains unknown. |
| Reveal the missing surveys | Both histories reach eight meters in four years. Intermediate positions expose two retreats in B. |

Run `python3 tools/check-secondary-science.py` with Chromium and Playwright. Repeat with `--page` pointing at the HTML in each fully extracted archive, keeping the recording directories alongside it. All six activities passed on the main page and both downloads at 320 × 640. Checks include keyboard selection, text observations, delayed-review state, hidden worked explanations, reset, retry, recording start and no network requests. The first visual inspection showed clipped select text. Shorter option names and wider panels were checked again at the same width.

The [machine transcripts](secondary-science-transcripts.jsonl) were produced from the six MP3s by local faster-whisper after mono 16 kHz conversion. The questions and numeric details survived transcription. Human pronunciation review is outstanding. For the separate [answer samples](practice-speech.jsonl), 11 of the 12 added synthetic labels matched. “North pole” came back as “NOSPOL” and remained unmatched. Across all 148 labels, 123 matched and 25 remained unmatched with no opposite selection. Eight synthetic voices cannot establish how recognition works for children.

The expanded catalogue passed 93 Node tests, the 66-lesson retry check, 430 guided method routes and all three review variants for 66 lessons in six response conditions. These are software observations. The lessons still require independent science and family evaluation. Earlier Android and rights-review inventories predate these additions.

### A teacher at the science board · 15 December 2026

On revision e99cfe2, the [six pairs](science-cases.json) produced [twelve local model replies](science-model.jsonl) through the tutor server. These are synthetic questions. The local Ollama model was qwen2.5:1.5b, digest 65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b, with cloud access disabled. The logs include incorrect statements and are excluded from lesson materials.

| Observation | Intervention |
| --- | --- |
| Changing the clocks supposedly created more sunlight. The follow-up repeated it. | Move both endpoints on a strip representing one day. Compare elapsed hours. |
| The model endorsed distance as the cause of summer. | Compare daylight at opposite latitudes on the same date. Change the season and compare again. |
| A follow-up attributed a three-day landslide conclusion to the learner. | Recover two frames and distinguish a time limit from a measured duration. |
| A separate [twilight probe](science-twilight-model.jsonl) mixed up sunset and illumination. | Explain scattering above the horizon and use a high cloud as a second example. |

The twilight pair came from an intermediate run that included an extra clock prompt in the model context. That additional prompt was removed. Run `SCIENCE_EXTRA=1 node tools/secondary-science-benchmark.mjs` with the local server configuration described above. The [final fourteen replies](science-guided.jsonl) all came from authored lesson content. These are regression cases used during development. They provide no estimate of model accuracy on unseen questions. Other wording can miss a cue or trigger an unrelated explanation. Generated responses still need checking.

Run `python3 tools/check-science-inquiry.py` with Chromium and Playwright on the main page and with `--page` on each extracted download. All three passed at 320 × 640 offline. The checks cover six predictions, a first misconception with settings retained, a correction or second miss, keyboard access, speech choice previews, review state and cleanup. Each of eight teachers led the delta teach-back with a distinct prompt. Free explanations remain ungraded. No microphone or human learner participated in this check. The course recording and experiment checks also passed on all three pages. The Node suite passed 95 tests.

### Testing an explanation · 15 December 2026

We paired [six predictions with mistaken reasoning](science-reasoning.json) with six observations. The observations are illustrative and deliberately short. On 883d261, calling the written reply function in automatic mode without saved dialogue found no written match for nine of the twelve. Three returned the opening question. In the classroom, investigations do not send a previous transcript by default.

Run `SCIENCE_REASONING=1 node tools/secondary-science-benchmark.mjs` to send just the six mistaken predictions to the local tutor server, each with no previous turn. The [baseline](science-reasons-before.jsonl) includes two lesson replies and four Qwen 2.5 1.5B generations. The generated December explanation reversed the hemispheres. The creek reply endorsed a conclusion the water line alone cannot support. The [replay](science-reasons-after.jsonl) gave six authored counterexamples with new questions. The teacher can recognise a complete prediction followed by “because” without prior history. Shorter explanations need the current board. Topic phrases select a comparison, never a grade. Unknown wording can still miss, and an ambiguous phrase can elicit a comparison the learner did not need.

The six comparisons change one aspect of the original investigation or focus on a new measurement. Asking about a thirty-hour turn and a closer pair of photographs uses imagined examples beyond the model controls. Each has two choices, a clue after an initial miss and a worked explanation. These activities leave the independent review schedule untouched.

All 96 Node tests passed. The offline browser test exercised twelve free explanations, retries, unchanged review state and all eight teacher routes on the main page and both extracted downloads. The main page also passed the selected axe checks in the six additional reasoning states. The earlier Android rehearsal and its review inventory predate these changes. No learning outcome, independent assessment or model improvement is inferred.

Run `python3 tools/check-spoken-science.py --port 4173` with the local speech server on that port. The [synthetic conversation](science-spoken-reason.json) used Daniel’s recorded test input through Chromium’s simulated microphone. The local recogniser captured the intended words. Approval filled the draft, and a separate submission triggered Maya’s counterexample. Playback finished after the question and both options in Maya’s voice. The browser observed only speech POSTs and the review snapshot stayed unchanged. This single example cannot establish recognition quality for children or real microphones.

### Leaving and resuming a science experiment · 15 December 2026

The [48 synthetic statements](science-paraphrases.json) test the decision to offer a counterexample, offer a neutral comparison or leave the question alone. We added six corrections to the original 42 statements before changing the matcher. The [baseline](science-paraphrases-before.jsonl) used af20b3c. The [replay](science-paraphrases-after.jsonl) uses separate, non-overlapping topic and claim phrases. Run `node tools/score-science-paraphrases.mjs`. These are development examples. Some unfamiliar expressions, indirect questions and negations outside the six-word window can still be misread.

| Expected action | Before | Replay |
| --- | ---: | ---: |
| Counterexample for a misconception | 2/12 | 12/12 |
| Neutral comparison for an observation or correction | 12/18 | 18/18 |
| Leave an unrelated remark alone | 7/18 | 18/18 |

The last row measures the prediction handler alone. The broader lesson guide or model can still give a poor reply. The classroom keeps the authored experiment turn, example settings and order of choices in memory during a side question. The return point contains no transcript and clears on exit. The existing checkbox controls whether the previous exchange accompanies a follow-up request. Automatic English questions that appear unrelated can go to the local model with the subject “Independent question” and no exercise. This heuristic can miss a connection or retain a lesson when a word overlaps.

The [loopback transcripts](science-detours.jsonl) show the progression with qwen2.5:1.5b. They include incorrect material. In the first thunder run the model added an unsolicited, incorrect response to a daylight question. In the second it stayed on thunder but described energy expanding. One violin reply called nylon a metal. A new independent question can still trigger an unreliable answer. The final browser test uses an original rhyme request to check that the model path works and a cancelled rainbow question to check restoration. These are interaction tests, without a claim about the quality of the rhyme or unseen answers.

#### Does asking for brevity solve the problem?

Four independent questions used the same local model, teacher Maya and Key Stage 3. The [original instruction](science-independent-before.jsonl) produced 127, 48, 96 and 192 words. The [shorter instruction](science-independent-after.jsonl) produced 54, 62, 19 and 51. In the second run the violin explanation still confused pressing with exciting the string, the puddle explanation assumed freezing and the magnet explanation was misleading about electrons. The refraction reply named the bending of light without explaining the speed change. None finished with the requested observation question. This was one unseeded generation per condition, so the difference cannot be attributed solely to the instruction.

The four [current answers](science-independent-guided.jsonl) are written material with follow-up choices. `node tools/check-independent-questions.mjs` replays them through the actual server and reports the source. These questions are now regression tests and cannot serve as an independent model benchmark. Generated replies outside the covered topics remain a release risk. None of these results establish learning gains.

Run `python3 tools/check-science-detour.py --port 4173` with a local model active. The test checks requests, a reply, cancellation, focus, settings, choice order and unchanged review state. Run `python3 tools/check-science-inquiry.py` offline for the seven written topics. The Android rehearsal at 01413a4 predates both this work and af20b3c.

### Study search and answer keys · 15 December 2026

In Chromium at 320 × 640, `python3 tools/check-study-sources.py --baseline` used the actual search form on 5bd9382. For every course activity, it submitted the full question, “Why?” and “Tell me more”. The [recorded counts](study-sources.json) cover 768 distinct prompts. The old search indexed the answer guide, and the follow-up rendered the selected lesson’s complete check.

| Measurement | 5bd9382 | Revised |
| --- | ---: | ---: |
| Correct course and lesson selected | 764 | 768 |
| Initial response included its complete answer key | 0 | 0 |
| “Why?” included its complete answer key | 764 | 0 |
| Second follow-up included its complete answer key | 764 | 0 |
| Any complete course key appeared anywhere in the sequence | 766 | 0 |

The revised search indexes the teaching passage and activity. An exact activity takes precedence over keyword ranking and the calculator. Course results name the source and expose two steps of help. The 66 regional activities use their authored hints and method prompts. At that point 702 used general prompts selected by the task wording. The large-number changes below reduce this to 675. Help carries through to the current guided exercise and opening a clue does not itself schedule a review.

Run `python3 tools/check-study-sources.py` on the main page and with `--page` on both extracted downloads. Each run also opens all 768 source links and checks two teacher handoffs per activity. It checks a keyboard route, a science follow-up, an unmatched query and a notebook reset. The server test runs all 1,536 requests against a monitored test model endpoint. The endpoint received no requests. With local Qwen 2.5 1.5B available, `python3 tools/check-study-handoff.py --port 4173` rechecks the four previously mismatched activities and observes zero browser POSTs.

The measurements detect complete answer strings. They cannot exclude shorter giveaways or indirect clues. Seven regional passages contain the answer label as part of the material being analysed. For example, a daylight comparison names both months. A human still needs to assess whether each clue helps without doing too much of the work. Paraphrase retrieval, independent learning and the current Android package are outside this test.

### Large-number teaching and spoken choices · 15 December 2026

At 2e8416e none of the 27 large-number activities had a lesson-specific pair of clues or interactive practice in the teacher dialogue. Each now has a method question and a second application. A first mistake elicits a targeted question. A second reveals the reasoning for that small step. The learner must still make a choice to continue. These two-option exercises are unscored and repeat the same items when reopened. The optional delayed questions added below use separate examples. They provide no independent evidence of mastery or delayed retention.

The naming exercise previously printed “undecillion” in its question. The revised question gives the prefix and asks for a prediction. Other corrections include distinguishing copies from titles, keeping the divisor in brackets for unit conversions and using the unrounded doubling factor to find exactly 16,384 drives. Compare the [authored activities](../../courses/large-numbers.json) with their [recording inventory](media-index.json).

Run from the repository root with Chromium and Python Playwright installed.

- Run `python3 tools/check-large-number-practice.py` and repeat with `--page` pointing at each extracted classroom. The test rotates eight teachers across nine courses at 320 × 640. Each lesson gets both a first-attempt path and a retry path, with ambiguous replies, two mistakes, correction, a second application, optional worked answer, review snapshot comparison and reset. Correctness is checked against the lesson data. Independent review of the maths and teaching quality is still needed.
- Run the same script with `--port` pointing to the local speech classroom for a synthetic Chromium microphone. A single-word “First” trial produced “Verst.” and required correction. The longer “I choose the first one” was transcribed correctly in a separate run. The test checks that a negated draft has no choice, then restores the transcript and verifies that adding it leaves the exercise unchanged until explicit submission. This is one synthetic utterance, with no child or physical microphone evaluation.
- Run `python3 tools/check-media.py` for the 27 visible transcripts and playback starts. The 18 tracks above KS2 were rendered locally from new scripts. Playback checks and file hashes do not establish pronunciation, voice identity or rights clearance.

Both final ZIPs passed the new 27-lesson test and 15 older transcript replays each. An intermediate spoken archive built before the longer phrase was supported failed that phrase test. Both rebuilt pages matched the final index byte for byte. All 27 MP3s decoded fully with FFmpeg and started playback in Chromium. The main page matched 768 of 768 exact activities with no full answer keys across the two follow-ups. All 100 Node tests passed.

### Delayed review for large numbers · 15 December 2026

At 1c635a2 the 27 large-number lessons offered immediate feedback only. Each now has three separate delayed problems, each with two distractors, a first-miss clue, a reasoning check and a worked explanation. This brings the catalogue to 279 review questions for 93 lessons. The remaining 675 course activities lack a delayed review set. The three questions rotate and eventually repeat.

With review enabled, a first independent method and application schedule a new skill in three days. A miss schedules tomorrow. Help by itself schedules nothing. Help followed by a successful pair also schedules tomorrow. A saved review contains the existing lesson key, interval, date and optional variant. No attempt history was added. The schedule now serves the oldest due question first. Using distinct overdue dates exposed that the previous implementation returned catalogue order after reload.

Checks in Chromium on the local page and both extracted ZIPs used synthetic schedules. Run these scripts with Python Playwright, optionally passing `--page` and the extracted HTML path.

- `tools/check-large-number-recall.py` passed 216 paths (27 lessons × 8 conditions). The visible notebook test carried a clue from search to the teacher, saved, switched notebooks and reloaded. It advanced a controlled clock to days 1, 4 and 5. An incorrect reason on day 4 shortened the interval. The third review returned to the original lesson and opt-out removed the saved plan.
- `tools/check-reviews.py` passed all 279 cards across six response paths each, 1,674 cases per page. It inspects the script passed to a simulated device voice. This covers opening, feedback and reasoning text. It also checks that reasoning is withheld until the learner chooses an answer.
- `tools/check-teacher-review.py` passed the regional scheduling and notebook regression checks on both archives. The Node suite passed 101 tests, including oldest-due ordering after restoration.

The controlled clock checks scheduling behaviour only. No learner retention, independent content review or physical-device pronunciation was measured. Each answer is checked against the authored data. Two prompts contain the answer label among the givens (5 trillion shared among 1,000 regions, and comparing TB with TiB). None of the 81 hints contains its complete answer label as a standalone phrase. This string check cannot rule out indirect clues.

With the local speech classroom running, `python3 tools/check-review-voice.py --port PORT` completed playback for the median, binary and standard form examples in Chromium. Requests to the local synthesiser distinguished “ten to the power minus 4” from “ten to the power 4”. The test verifies the script and playback completion, without judging the audio by ear.

### Tentative replies in England and California lessons · 16 December 2026

On `bf4ae62`, the regional method picker removed the question mark before it checked an answer. “First?” could therefore act like a tap on the first answer. A separate issue affected “I am not sure”. This requested a clue and immediately brought a review forward in 233 rounds.

Run `python3 tools/check-method-questions.py --measure --page PATH` with the earlier HTML and again with the current HTML. The offline Chromium test alternates option order between rounds, rotates the eight teachers and enables an empty review plan for each case. It exercises 257 prompts in 72 lessons, including the original problem, method, diagram, transfer, calculation, fictional claim, prediction, evidence and reading routes where present. Six probes per round cover “first?”, “second?”, two tentative phrases and both choices paired with uncertain reasons. A seventh probe asks for a clue.

| Observation | Earlier build | Current build |
| --- | ---: | ---: |
| Drafts mapped to an answer out of 1,542 | 538 | 0 |
| Submissions that changed the review plan out of 1,542 | 377 | 0 |
| Submissions that changed the displayed choices out of 1,542 | 269 | 0 |
| Clue requests that changed the plan immediately out of 257 | 233 | 0 |

The counts overlap. Without `--measure`, the test verifies that each tentative reply keeps the same task and choice order, a definite choice still works and all 257 requests produce the authored clue. For original answers, transfer checks and claims it checks a one-day interval after a correct answer with help. The club survey offers two questions as choices. An isolated question stays open and “I choose” followed by the question selects it.

The classroom and both extracted downloads passed these checks. Both downloads also passed the 466 smaller-example paths in `tools/check-method-practice.py`, including a tentative reply during the example. Earlier tests assumed 430 paths and omitted the passage when checking a return to a reading activity. The updated `tools/check-methods.py` passed 72 conversations and eight teacher reflections. The automated browser checks for delayed review, prediction reasons, reading discussions and the 1,380 checkpoint paths passed on the built page. All 145 Node tests passed.

With `--speech-port PORT` and a local speech classroom, synthetic audio produced “Maybe the first one” in England and “I am guessing because I lost track” in California. Each draft required confirmation and submission. Neither changed choice order or review state. A separate replay of the reading transcripts still left “A DOSKEY.” and “Here, the sea below.” unmatched. This tests recognised phrases and UI behaviour, not vocal tone, a child’s speech or learning outcomes. The Android rehearsal from `322bee4` predates this change.

### Uncertainty without a question mark · 16 December 2026

In **Check my method**, a learner can now say “Maybe the first one” or give a possible answer with “because I’m guessing”. The teacher keeps both choices available and offers help. “I’m stuck” asks for a clue directly. Asking for help uses the exercise’s two authored prompts before offering the working. After an incorrect answer or reason, the next clue skips the prompt just shown.

Run `python3 tools/check-number-reasoning.py --measure-uncertainty --page PATH` on the classroom from `80e1ec2` and on this build. The test rotates eight teachers across 60 method and transfer questions. It uses five tentative phrases and three help sequences per question. Counts overlap.

| Observation | Before | After |
| --- | ---: | ---: |
| Tentative replies previewed as a choice out of 300 | 120 | 0 |
| Tentative replies that created a review record out of 300 | 60 | 0 |
| Tentative replies offered a clue beside the choices out of 300 | 0 | 300 |
| Help sequences showing the worked answer by the second request out of 180 | 60 | 0 |

With no measurement flag, the test passed 1,380 paths each on the built page and both extracted downloads. The 480 added paths cover these utterances, order of choices, explicit requests for working, correction and review intervals. A completed transfer after a clue returned in one simulated day. An independent transfer after a tentative reply without taking a clue received three days. Scheduling remains opt-in. `tools/check-number-words.py` now completes the required reason in the three water activities too. It passed on all three pages with 120 displayed choices and 90 review cards. All 145 Node tests passed.

Run `python3 tools/check-large-number-practice.py --port PORT --uncertain maybe` on a loopback speech classroom. Repeat with `unsure` and `guess`. Chromium transcribed “Maybe the first one”, “I am not sure because I lost count” and “10 because I am guessing” from synthetic audio. Each preview stayed ungraded through separate confirmation and submission, followed by two keyboard clues and a final selection. The existing scale, tens and water speech paths also passed. These checks cover specific English phrases in transcript text. They do not measure tone, spontaneous child speech, general language understanding or retention. The Android rehearsal from `322bee4` predates these changes.

### Asking about a possible answer · 16 December 2026

On `32c4bc5`, adding a question mark to a choice or explanation could still submit it as a claim. The teacher removed punctuation before interpreting the words. The existing test also stopped at the first science lesson requiring an explanation. It now handles the optional and compulsory routes separately.

To reproduce, save that revision’s `index.html` and pass its path to `python3 tools/check-number-reasoning.py --measure-questions --page PATH`. Repeat on the current page. The test rotates the eight teachers across 27 large-number activities and three primary science activities. Each activity has one method question and one transfer question. Six probes per question cover both answer choices, a correct answer with each of two explanations and each explanation alone during comparison. Every probe ends in a question mark.

| Observed behaviour in 360 probes | Before | After |
| --- | ---: | ---: |
| Preview selected an answer or reason | 360 | 0 |
| Teacher immediately showed the worked explanation | 174 | 0 |
| Review record created | 267 | 0 |

These counts overlap. A review record can mean an earlier retry or a longer interval. The test enables reviews and starts each path without a record. It checks exact authored wording, not whether a learner understood the explanation.

The original 900 paths in `tools/check-number-reasoning.py` included the six probes and nine affirmative, misconception, help and correction routes per question. Both extracted downloads and the built page passed all 900 paths each in offline Chromium at 320 × 640. After each question probe the test checks choice order and submits a definite claim to verify that the exercise can still be completed. A request such as “hint?” still requests help. The question check relies on punctuation and does not detect an uncertain tone of voice.

The loopback microphone tests in `tools/check-large-number-practice.py` passed with `--reason scale`, `--reason tens` and `--reason water`. For each synthetic recording the test added a question mark to the editable transcript, checked the question preview and restored the original transcript before confirmation. The recogniser returned “10 tends” for “ten tens”. The teacher offered a comparison and accepted the edited explanation. This tests draft handling, not reliable recognition of child speech or automatic punctuation. The Android rehearsal at `322bee4` predates this change.

### Explaining a large-number choice · 15 December 2026

At e2cc644, all 54 large-number practice questions returned “Choose first or second” when the correct answer was followed by “because” and the existing worked explanation. To reproduce, extract that commit’s index.html and run `python3 tools/check-number-reasoning.py --baseline --page PATH`. On the revised page all 54 reached the explanation. This measures recognition of known wording only.

A learner can select **Let me explain** or submit an answer and a reason together using “because” or “since”. Each step has a short explanation, a paraphrase, a misconception and a follow-up question. The teacher compares the complete wording after normalising a limited set of numbers and operations. A recognised mistaken reason leads to another question and, with review enabled, a supported attempt. Unrecognised wording leads to a comparison of reasons. Simply opening that comparison leaves the schedule alone. It does not evaluate arbitrary arguments. The ordinary two-choice route is still available.

- `python3 tools/check-number-reasoning.py --page PATH` passed 486 cases on each extracted ZIP in offline Chromium at 320 × 640. The nine paths per question cover the original explanation, the two additional phrasings, unfamiliar and negated reasons, a misconception, a wrong result paired with a valid idea, the optional button and requesting help. Tests also check the preview, choice order, schedule and clearing on close. Most examples come from the lesson data, so these counts cannot establish generalisation to new learner language.
- Run `python3 tools/check-large-number-practice.py --port PORT --reason scale` and repeat with `--reason tens` sequentially against the voice classroom. Concurrent synthetic speech requests hit the local service limit. The scale explanation was transcribed and recognised directly. The second recording yielded “10 tends” for “ten tens”. The teacher asked for clarification. A typed correction reached the explanation. Both tests use an artificial Chromium microphone, a separate confirmation and submit action, and a keyboard check of the alternative reasons. No child or physical microphone was tested.
- The 103 Node tests include operation, unit, sign and negation distinctions and a check that the 54 misconceptions remain separate from the accepted explanations.

### Spoken number choices · 15 December 2026

Run `python3 tools/check-number-words.py` with Chromium and Playwright. Repeat with `--page` for each extracted classroom. For the baseline, export `git show a9dfd18:index.html` into an HTML file and run with `--baseline --page` pointing at it.

- The first 47 alternative transcript cases missed 41 choices at a9dfd18. Adding a transcription seen in the microphone test (“81,000 and 2”) brought the baseline to 42 misses across 48 cases. The updated page and both extracted downloads missed zero. Counts include repeated choices in different lessons. These are authored examples, not an estimate of recognition accuracy.
- Across 54 questions the test captured the text sent to a simulated offline device voice for 108 choices and matched each reading back to its label. It checked negations, extra words, ambiguous digits, signs, units, decimal prompts and unchanged review state during preview. This does not test pronunciation. The 486 reasoning paths in `tools/check-number-reasoning.py` also passed.
- With the local speech classroom running, run `python3 tools/check-large-number-practice.py --port PORT --reading group`, then repeat with `thousands` and `decimal`. Chromium received synthetic Daniel recordings through a simulated microphone. Local transcription produced “0-0-5”, “81,000 and 2.” and “6.2”. The first required explicit correction to 005. Undo restored the original draft. The other two matched directly. All three required confirmation and a separate submission. No physical microphone, child speech, or Android build of this revision was tested.

### Number review speech and place value · 15 December 2026

With the loopback classroom running, use `python3 tools/check-number-review-voice.py --port PORT`. For comparison add `--baseline PATH` pointing to the HTML exported from `git show 5356c65:index.html`. The synthetic microphone uses Daniel's voice, local recognition and Chromium. The original page matched “600.” but missed the transcripts for the negative exponent and megabytes. It also accepted edited “30 Mb” and “30 mB” for megabytes.

| Synthetic transcript | Intended choice | Before | Updated |
| --- | --- | --- | --- |
| 600. | 600 | Matched | Matched |
| 8.3 times 10 to the power minus 4. | 8.3 × 10^-4 | Unmatched | Matched |
| 30 megabytes. | 30 MB | Unmatched | Matched |

The test also checks 22 edited draft cases across these questions, including distractors and invalid units. A confirmed correct answer opens the reasoning question without extending the interval. The separate `tools/check-review-mic.py` test covers option positions, cancellation, ambiguous edits, reasoning, scheduling and notebook reset. These tests use synthetic audio and synthetic due dates. They cannot establish human recognition rates or long-term learning.

Run `python3 tools/check-number-words.py` on the built page or use `--page` with either extracted download. In addition to the immediate exercises, this checks 81 review cards in Chromium with the device voice replaced by a text collector. It checks all 486 option readings across the answer and reasoning stages, including “I’m not sure”. It verifies that playback leaves scheduling unchanged and both correct choices advance a three-day interval to seven days. Two review cards and one immediate transfer task use place-value clues and digit-by-digit choices to avoid repeating the requested number as a spoken answer. The Node tests also check signs, case-sensitive units, American and British wording and distinct representations of equal values.

### Second attempts on number review reasoning · 15 December 2026

At 1021a11, a wrong reason immediately showed the correct reason and explanation. Each of the 81 number cards now has a separate follow-up. For example, after a learner predicts 600 but selects only tens for the carry from 599, the teacher asks what happens when the new ten joins the nine already there. The learner can revise, repeat or request an explanation. The number cards use the first mistake to schedule the next variant for tomorrow, even when the learner leaves during the follow-up. A second attempt cannot rotate the schedule again. The 198 regional review cards retain their existing direct reasoning feedback.

- Run `python3 tools/check-reviews.py` with Chromium and Playwright. Repeat with `--page` and each extracted classroom. The six paths through 93 lessons and three variants give 1,674 paths per run. The number cases cover independent success, an incorrect reason followed by revision, asking for an explanation, correcting an initial choice, a repeated reasoning error after guidance and two incorrect initial choices. Checks include focus, narration input, narrow layout, stable option order and schedule rotation. The earlier speech check expected literal numerals. It now compares playback with the accessible labels, with independent reading and matching checks in `tools/check-number-words.py` and `dialogue.test.mjs`.
- Run `python3 tools/check-large-number-recall.py` for 216 initial scheduling paths and a simulated notebook calendar. The second review checks the one-day interval before and after a correction.
- Run `python3 tools/check-number-review-voice.py --port PORT` against the local voice classroom. The 600 case uses a synthetic microphone for the initial choice, a keyboard mistake, then an edited transcript and explicit confirmation to revise the reason. This does not measure unaided recognition of the reason, human learning or long-term retention.

### Regional review follow-ups · 15 December 2026

This supersedes the direct feedback described above for England and California. All 198 regional cards now ask a follow-up on the first mistaken reason. The existing 81 large-number cards use the same behaviour. The teacher keeps the options in place, offers the worked explanation on request and records support only once. For example, on the England median question the learner can replace 31 with 19 and try pairing the extremes. On the California bus question the learner considers what an unusual school event might do to a single observation.

The build checks for missing probes, repeated prompts and literal disclosure of either reason or the full explanation. The Node suite checks uniqueness across all 279 follow-ups. These checks cannot judge whether a hint gives too much away indirectly. Independent teaching review remains open.

- Both ZIP files passed `python3 tools/spoken_package.py --both --check`. Run `python3 tools/check-reviews.py --page PATH` on the extracted HTML from each. Each passed seven paths across all 279 cards (1,953 per archive), including asking for help after an incorrect reason. Closing during a retry clears the clue and choices. Restoring the synthetic notebook keeps the single one-day schedule change.
- `python3 tools/check-accessibility.py --axe PATH` exercised keyboard focus on the median follow-up at 320 and 1,280 pixels. No axe violations were reported in the scanned states. This is automated coverage. Screen reader and human accessibility testing of this change remain open.
- `python3 tools/check-review-mic.py --port PORT` used local recognition and a synthetic Chromium microphone. After a wrong reason, the microphone dialog included the new question. An edited and explicitly confirmed option corrected the reason without another schedule change. The test also checked cancellation and notebook reset.
- `python3 tools/check-review-voice.py --port PORT` completed local playback. The request sequence included the median follow-up before the same three choices, leading zeros for binary labels and separate scripts for positive and negative powers. This checks the text sent for synthesis and playback completion only.

### Explaining before seeing reasons · 15 December 2026

At 2f66b03 the review moved straight from a correct answer to the list of possible reasons. The optional explanation step now keeps that list out of the page and narration until the learner requests it or submits a recognised misconception. The offline matcher compares whole statements. Each of the 279 questions recognises the two authored reasons. The first card of each of 93 lessons has one more wording for each side, giving 744 statements. This limited coverage cannot establish understanding of arbitrary language. Unknown replies remain editable and ungraded.

- The Node suite checks all 744 statements plus uncertainty, mixed claims and negations. Both downloads passed the package comparison. Run `python3 tools/check-explain-first.py --page PATH` against each extracted HTML file. Each passed 1,953 paths in offline Chromium at 320 pixels. These cover a sound explanation, a misconception, comparison after an unknown reply, rephrasing, requesting choices, resetting a draft and supported practice. The test also saves an open draft, checks only the schedule is present in the review record and switches to a new notebook. The text collector checks that the device voice receives no hidden reasons or draft.
- Run `python3 tools/check-explain-first-mic.py --port PORT` in the voice classroom. A synthetic Daniel recording yielded “The minutes stay the same.” Adding the transcript left the review unchanged. A separate submission advanced the interval from three to seven days. A notebook reset closed the microphone dialog. Only local transcription received a POST. This single synthetic example does not test child speech or other accents.
- The keyboard journey in `tools/check-accessibility.py` includes composing a reason, getting clarification, opening choices and requesting help. At 320 and 1,280 pixels, automated axe scans reported no violations in the scanned states. Manual assistive technology testing remains open.

### Answering the science teacher’s own questions · 15 December 2026

The [twelve synthetic cases](science-turns.json) pair a written topic and follow-up with a mistaken prediction and correction. At c399662 the teacher asked for a prediction, but a short reply could fall through to the model. The [baseline model output](science-turns-before.jsonl) contains factual errors. For example, it endorsed a lower pitch when shortening a vibrating string, required boiling for a towel to dry, described leakage through a glass and reversed the effect of humidity on cooling to saturation.

The loopback server used Maya, Key Stage 3, Independent question, and the immediately preceding written question and answer. Local Ollama ran qwen2.5:1.5b with cloud access disabled, digest `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`. This is one sampled run. Generated text can vary. To reproduce the earlier route, use the case file and `tools/check-science-turns.mjs` with the earlier server and classroom modules.

All twelve [current first replies](science-turns-after.jsonl) come from the written science guide. Running `node tools/check-science-turns.mjs` with that local model configured and without a configured model produced identical outputs. An initial misconception gets a question, followed by a worked explanation on correction, a repeated miss or an explicit request. The matcher uses the current written turn, without saving these predictions or changing review intervals. The Node tests check explanation content, replies outside context, mixed statements and negations. These examples are regression cases. They cannot measure general model accuracy, arbitrary paraphrase coverage or learning.

- Run `python3 tools/check-science-turns.py --page PATH` on either extracted classroom. It exercises the Study Questions route and all eight teacher selections at 320 pixels with network access disabled. These selections share the same science material.
- Run `python3 tools/check-science-inquiry.py --axe PATH` for the six experiment boards, including a mistaken violin prediction, a correction and restoration of the experiment settings and option order.
- Run `python3 tools/check-spoken-prediction.py --port PORT` against the local voice classroom. A synthetic microphone returned “It gets lower.” The confirmation dialog included the teacher’s question. Adding the transcript left the question open until submission. A typed correction reached the pitch explanation. Only the speech transcription received a POST. Real learner speech remains untested here.

### Testing the reason behind a prediction · 15 December 2026

Each [synthetic claim](science-claims.json) pairs a plausible prediction with an unsound reason, in [prediction case order](science-turns.json). At 15bfe90, all twelve reached the local model. The [baseline replies](science-claims-before.jsonl) contain factual errors and should not be used as lesson material. For example, Qwen endorsed the claim that opposite poles repel, and incorrectly said that moving a finger towards the bridge increases the vibrating length and lowers the pitch. The sample used the same local qwen2.5:1.5b setup as the preceding prediction test, with the immediate teacher exchange supplied as context.

The [new written replies](science-claims-after.jsonl) ask for a separate observation without grading the learner’s original explanation. Each comparison can also be reached through **Test my idea**. Complete choice matching is limited to the active comparison. A first mistake brings up a clue. Revising, repeating a miss or requesting the explanation supplies the working. These tests establish behaviour on authored cases. They cannot establish general model accuracy, coverage of arbitrary language, or improved understanding.

- Run `node tools/check-science-turns.mjs --claims`. Replaying with the local model configured produced identical first replies to the run without a configured model. For the earlier route, use this script and case data with the server and teaching code from 15bfe90.
- Run `python3 tools/check-science-turns.py --page PATH` for each extracted classroom. The test checks both entry points, eight teacher selections, unchanged review records, option positions, ambiguity, hints, corrections and the explicit explanation. The teachers share this written content.
- `python3 tools/check-spoken-prediction.py --port PORT --claim` used a synthetic recording of “It gets higher because the string gets longer.” The draft required confirmation and submission. A keyboard error and typed correction reached the worked comparison without a tutor POST. The microphone test did not involve a human speaker.
- `python3 tools/check-science-inquiry.py --axe PATH` checks the violin comparison within a paused science experiment, including the original experiment’s settings, result and option order on return.

### Another way in a teacher conversation

The twelve comparisons still share questions, choices and worked explanations. Each now has eight additional written prompts, one per teacher. Maya asks for a prediction, Daniel asks for a sequence, Anika tests a rule, Robin breaks the task into beats, Samira imagines a demonstration, Rafael isolates a detail, Alex suggests a sketch and Elena examines wording. Study Questions retains the shared clues. The extra prompt counts as help. After it, either choice opens the worked explanation and only the matching choice receives a correct response.

On 15 December 2026, the Node suite passed 109 tests including distinct prompts for each comparison, ambiguous replies, both choices and ended turns. The offline browser test above ran from both verified archives at 320 × 640. It exercised all 96 combinations in each, alternating the button and typed request, checking the current teacher, choice order, focus, correction, review state and absence of HTTP requests. The synthetic claim test used the keyboard to request Maya’s alternate prompt after the shared clue. It did not test recognition of the spoken words “Another way”.

These checks exercise interaction and routing. Educators and families still need to assess whether the prompts make the evidence clearer, whether hints give too much away and whether learners can apply the reasoning independently.

### Asking for help without revealing the answer

Previously, “I’m not sure” and “I don’t know” opened the same solution as **Show me why**. In each of the twelve written science predictions, uncertainty now leads to the first clue. Repeated uncertainty then opens a two-choice comparison. Within that comparison the teacher can offer a shared clue and then a teacher-specific prompt. Study Questions has the shared clue only. An explicit request can still open the explanation immediately. The rule covers short, complete requests during an active prediction. It does not infer uncertainty from arbitrary free speech.

The 109 Node tests passed. Both verified downloads passed the expanded offline Chromium checks in `tools/check-science-turns.py` for Study Questions and all eight teachers. The six investigation boards passed the keyboard and axe check, including returning to the original experiment after a violin comparison. Both runs of `tools/check-spoken-prediction.py` (with and without `--claim`) exercised keyboard replacement and restoration before the learner had picked a position.

To reproduce the [synthetic voice checks](science-coaching-speech.jsonl), start the local voice classroom with its speech packs installed. Run these commands with Chromium, Playwright and ffmpeg available, replacing PORT with the local server port.

```sh
python3 tools/check-spoken-coaching.py --port PORT
python3 tools/check-spoken-coaching.py --port PORT --unsure
```

Each run synthesises the phrase with the eight Kokoro teacher voices in turn, using the same teacher for the violin comparison. Chromium routes each temporary recording through its microphone input to the local Whisper recogniser. The test replaces the transcript with an explanation request and an incorrect choice, restores it, then checks that adding the draft leaves the board untouched until Ask. It verifies the resulting prompt, option order, unchanged review snapshot and a single browser POST to transcription. A manual correction is counted as a recognition miss even if the recovery succeeds.

On 15 December 2026 all 16 synthetic transcripts matched the input exactly and all 16 confirmed requests reached the intended prompt. This extends the earlier keyboard-only check of **Another way**. Two short English phrases on one comparison cannot establish performance for children, different accents, background noise, physical microphones or open questions.

### Prediction openings and selectable clues · 15 December 2026

The [opening and first clue at e6ee262](science-openings-before.jsonl) had no selectable retry answers in any of the twelve cases. The violin prompt gave the direction of the pitch change, the light prompt requested a slant explicitly and the metals prompt supplied a counterexample before asking the learner to judge the rule. The leaf drawing asked the learner to repeat a named colour. The [revised openings and clues](science-openings-after.jsonl) change eleven openings and ten hints. The original thunder prompt still asks the learner to apply the idea to a drummer. The new leaf task asks which of two pigments remains visible as one breaks down. The initial attempt stays open. The first clue now offers two choices in all twelve cases. These are supported attempts and never count as independent assessment.

The Node suite passed 110 tests. It checks both choices by text and position against independently specified answer positions, rejects ambiguous positions, checks selected giveaway phrases and keeps partial replies such as “the string gets shorter” and “condensation” from receiving credit. Those phrase checks address known examples. They cannot establish that every learner will find the task appropriately challenging. The [mistaken predictions](science-retry-choices.jsonl) and [qualified claims](science-retry-claims.jsonl) returned identical written replies with and without local qwen2.5:1.5b configured. These are routing checks and do not measure generative model accuracy. Reproduce the three new records in order with these commands.

```sh
node tools/check-science-turns.mjs --openings
node tools/check-science-turns.mjs
node tools/check-science-turns.mjs --claims
```

Both verified ZIP pages passed the 320 × 640 offline browser test through Study Questions and all eight teacher selections. The six investigation boards passed keyboard and axe checks. With a local voice server, `python3 tools/check-spoken-prediction.py --port PORT --retry` recognised a synthetic “I choose the second one.” The preview identified the higher pitch, allowed replacement and restoration, and waited for submission. Only the transcription request was posted by the browser. This is a single synthetic position test. The [Android rehearsal](android/README.md) predates the revised prompts and choices.

### Reasoning after a comparison

At 7efcf93 each of [twelve scripted replies](science-evidence-reasons.json) selected the right observation and supplied a flawed reason. All twelve [earlier replies](science-evidence-before.jsonl) repeated the comparison unchanged. All twelve [revised replies](science-evidence-after.jsonl) ask a narrower question, such as which measurement matters or how to time just one part of a journey. Run `node tools/check-science-turns.mjs --reasons` to replay those inputs. The output matched with and without local qwen2.5:1.5b configured. All replies used the written guide.

Reasoning checks can start from the comparison, its retry or a teacher-specific clue. The classroom recognises an exact choice or its position followed by a causal phrase, a standalone “Because …”, or an explicit **Check my reasoning** request. It does not decide whether the original prose is true. A missed follow-up gives a clue, then a correction, a second miss or **Show me why** opens a worked answer. These assisted comparisons do not change the review schedule. The new checks are shared across teachers.

- 111 Node tests passed. The reasoning cases check answer positions against expected content, both outcomes, uncertainty, compound replies, unrelated questions and stale positions. Testing caught an “as” within a photo choice being mistaken for the start of the reason.
- `tools/check-science-turns.py` exercised 12 comparisons in Study Questions and each of the eight teacher selections on each verified archive at 320 × 640. It checked the prompt, incorrect selection, retry order, correction, explicit explanation, overflow and unchanged review snapshot. The keyboard and axe investigation test checked the violin prompt, retry and solution before returning to the paused experiment.
- `python3 tools/check-spoken-prediction.py --port PORT --reason` used a synthetic violin explanation. The draft preview offered a reasoning check. Replacement, restoration and explicit submission preceded a keyboard mistake and correction. The only browser POST went to transcription.

Recognition by a child, transfer to new tasks, general dialogue accuracy, physical devices and Android coverage of this change remain unverified.

### Shared primary science · Follow water as it changes

At 8f883e6 all three water lessons had a worked answer and no teacher checkpoint or scheduled review. [The water course](../subjects/science.md#course-ks2) now has three method questions, three transfer questions and nine delayed reviews. Each method and transfer requires a reason, either as part of a recognised response or as a separate selection. The [coverage table](../coverage.md#practice-and-review-by-stage) counts 96 of 768 course lessons with transfer and review. This shared course has no regional standards claim. The existing identifier ks2/Science and the original lesson recordings were retained.

Local verification on 15 December 2026 used the following checks.

- The Node suite passed 111 tests, including media identity, prompt uniqueness, delayed question rotation and accepted and rejected reason wording. The generated catalogue verified 1,535 local links. The shared checkpoint questions and explanations also appear in the static subject guides.
- Both verified ZIP pages matched index.html. Running `python3 tools/check-water-practice.py --page PATH` on both at 320 × 640 exercised the library picker, a synthetic older notebook, saved steps and notes, review disabled, independent completion, incorrect reasoning and incorrect answers. A bare correct selection did not earn the three-day interval. Independent completion earned three days and supported corrections retained one day.
- `python3 tools/check-reviews.py` now discovers reviews in every course file. The local page and the offline ZIP page each passed seven outcomes on three variants for 96 lessons. The separate `python3 tools/check-explain-first.py` ran 2,016 typed paths on 288 cards and checked notebook isolation. These tests simulate due dates and local narration.
- `python3 tools/check-large-number-practice.py --port PORT --reason water` recognised a synthetic “Solid because the cube kept its shape.” through the local voice classroom. An ambiguous edit did not select an answer. Restoration, explicit confirmation and submission, a keyboard misconception and supported correction passed.

The checks demonstrate software behaviour. Real speech, scientific and educational review, learning after an actual delay and Android verification of this addition are open. The earlier Android rights inventory predates these three changed lessons.

The [English review audit](english-review.md) measures length-based guessing across 72 cards and checks the two separate hints on each.

The [science review audit](science-review.md) covers 54 cards, residual guessing cues and two local speech retries.

The [computing review audit](computing-review.md) covers 45 cards and two local playback checks.

The [mathematics review audit](maths-review.md) covers 135 cards and completes choice-specific hints for all 306 written reviews.

## Revising a private explanation · 15 December 2026

In 91dbb8f a recognised misconception in a written review cleared the learner’s draft and immediately displayed both reasons. Now the teacher asks the card’s follow-up question and keeps the draft editable. The learner can revise before seeing the choices, request the same clue without submitting, or choose to compare. Unfamiliar phrasing alone leaves the schedule unchanged. Asking for a clue or submitting a recognised misconception schedules the next variant for tomorrow. Additional attempts on that card do not rotate it again.

- The [offline test](../../tools/check-explain-first.py) passed 12 paths on each of 306 cards in the built classroom and each extracted ZIP. The 3,672 paths per page include a typed correction, a repeated mistake, support after an earlier choice error, switching away and requesting a clue after an unfamiliar statement. Saving before and after requesting help excluded the draft from local storage. Simulated device speech checked the script for the follow-up against the visible prompt, reasoning question and clue.
- The [teacher test](../../tools/check-teachers.py) checked the selected teacher’s name on both the prompt and the worked response after revising the clock explanation with all eight teachers. The content question is shared. The keyboard journey passed at 320 and 1280 pixels, including returning to the draft by Tab. Axe reported no violations in those scanned states.
- The [voice test](../../tools/check-explain-first-mic.py) passed against the local server. A typed claim that the hour stayed the same drew a question about the long hand. A synthetic microphone recording of “The minutes stay the same” replaced the claim only after explicit confirmation. Submission remained separate. Two browser POSTs went to local transcription across the independent and guided cases. The first earned seven days from a three-day interval. The guided case retained one day.
- Both download verifications and 122 Node tests passed. This offline matcher recognises selected complete statements. It cannot assess arbitrary explanations. The Android rehearsal at 461d632 predates this behaviour. Real learner speech, screen reader use and learning outcomes remain unverified here.

## Primary maths explanations in everyday language

Added 72 complete statements to the 36 written reviews on coins, time, measurement and volume in England and California. Each has one new way of expressing the reasoning and one way of expressing the misconception that prompts a follow-up. The matcher now expands selected contractions while keeping the negative. Maths reviews also use the classroom’s arithmetic wording rules, with a separate check for questions before normalisation. They distinguish “4 × 7 = 28” from “4 + 7 = 28”. The latter triggers a question about adding versus grouping. An unfamiliar equation such as “4 × 7 = 27” remains ungraded.

The [synthetic checks](../../tools/check-primary-reasons.mjs) intentionally exercise the new wording, operations, number names and units. These cases were written during development. They cannot estimate how often a child’s spontaneous response will be understood.

| Response type | Cases | Expected response at 5f85628 | Expected response after edits |
| --- | ---: | ---: | ---: |
| Sound explanation recognised | 20 | 0 | 20 |
| Misconception recognised | 20 | 0 | 20 |
| Unfamiliar, altered or uncertain statement left ungraded | 120 | 120 | 120 |

Run the same checker against a separate baseline directory and the current tree.

```sh
baseline=$(mktemp -d)
git archive 5f85628 review.js lesson-dialogue.js courses/pathways.json | tar -x -C "$baseline"
node tools/check-primary-reasons.mjs "$baseline"
node tools/check-primary-reasons.mjs
```

A remaining gap in the clock example is “the little numbers after the dots are still eight”. The matcher left this ungraded, as it did a question and a contradictory explanation. A learner can ask for a clue or compare the reasons.

In the [local voice check](../../tools/check-explain-first-mic.py), the synthetic transcript “The minutes do not change” worked both independently and as a confirmed replacement for “The hour does not change”. The supported revision retained a one-day interval. This tests synthetic speech on a local server. It does not establish recognition of children’s speech or varied accents.

All 123 Node tests passed, including checks across 902 authored statements. Both ZIPs passed package verification. Offline Chromium passed 3,672 explanation paths on the built page and each extracted copy, using the last authored alternative wording where available. All eight teacher identities passed the separate clock correction. The private Android build from 461d632 predates these changes.

The [primary maths discussion checks](review-discussion/README.md) cover offline follow-ups, optional local topic selection and remaining errors.

## Wrong answers with explanations · 16 December 2026

At 44a0ae9 the offline dialogue engine gave the specific retry clue for 0 of 144 authored wrong choices and 0 of 66 wrong quantity forms on new problems when each was placed in “I got … because I counted twice.” The same check now matches 144/144 and 66/66. The forms include aliases across 15 new problems. The [regression test](../../dialogue.test.mjs) checks these cases and the “since” form. The synthetic reason tests routing. It can be implausible for a reading question and provides no evidence of understanding.

A whole choice before “because” or “since” selects a clue about that result. The teacher does not grade the explanation. Explicit arithmetic errors in supported decimal contexts take priority. Recognised guesses and revision phrases skip this new matching step. Other ways of changing one's mind may still be missed. Nine clues now describe features of the problem without assuming what calculation the learner performed.

With Chromium offline at 320 pixels, [teacher review](../../tools/check-teacher-review.py) passed on the built page and on each extracted ZIP. For 72 lessons the first wrong choice with a reason led to its specific clue, then a second clue on challenge. Correcting the result and method kept the next review at one day. The 15 numerical variations also retained supported timing. The test uses a simulated date and disposable profiles.

For [the speech run](explained-choice.jsonl), start the local speech classroom and run `python3 tools/check-explained-choice.py --port 4239` with the actual server port and a working Playwright installation. The eight synthetic voices each spoke “Twelve cubic inches because I counted the cubes.” in Grade 5, Stack the layers. All eight transcripts preserved the quantity and unit, and all eight reached the layer clue after explicit confirmation and a second clue on a typed challenge. Five preserved the complete wording after number normalisation. Three rendered “counted” as “counter”. The test confirmed those drafts unchanged to measure routing. Keep transcript review and editing available. No child speech, physical microphone or classroom outcome was tested.

These results cover page SHA-256 `a50e54588f6e9281cd8655c236997a412acbde4da2d82ec370b2ecdbc4add5c6`. The earlier c5c1ced Android rehearsal and rights inventory predate these changes.

## Challenging a clue on a new problem · 16 December 2026

At a433f07 all 90 challenges returned the general hint for the problem. The [dialogue tests](../../dialogue.test.mjs) use “Why?”, “Can you explain it another way?” and “I still don’t understand.” after each of 30 specific replies in 15 numerical problems. Each now has a second authored explanation. Repeating the same wrong choice also elicits that explanation. A further repeat offers the general strategy. Switching to the other mistake selects its own clue. A matching correction opens the reasoning question.

With Qwen2.5 1.5B configured locally, [the API run](transfer-clues.jsonl) returned 90 lesson replies for each of eight teachers. The 720 checks exercise the same 90 prompts with eight teacher names. The content comes from the lesson. One separate question about a common starting point reached the model. To repeat, start local Ollama with the model installed and run `OLLAMA_MODEL=qwen2.5:1.5b node tools/check-transfer-clues.mjs`. Model manifest SHA-256 was `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`. The first launch passed the model listing check but failed at inference because Ollama could not locate llama-server. Starting Ollama from the local directory containing the runner resolved that problem. Model listing alone is insufficient evidence of a working tutor.

### Comparing heights

In the [earlier synthetic exchange](towers-before.jsonl), the model suggested stacking two towers and removing one to compare their heights. That procedure cannot establish which tower was taller. The classroom now answers supported height comparisons using a common base level, explains why a total is ambiguous and asks what happens when a book raises one tower. A second task puts the tops level and the bases at different heights. Each teacher has a distinct way to prompt a test. Other open questions can still receive inaccurate model replies.

On page SHA-256 `0f2dda761f75f51942e9d0bb6aa1ae6af30dbf3e9cb96ed8fd288020bfade0a8`, [keyboard checks](../../tools/check-tower-dialogue.py) passed in Chromium at 320 pixels offline on both extracted ZIPs. [Review checks](../../tools/check-teacher-review.py) exercised a button challenge, a changed mistake, a typed challenge and a correction in all 15 numerical variations on both downloads. The simulated review date and rotation held through the extra clues. All 149 Node tests passed. These checks do not measure learner understanding. Speech recognition, screen readers and native Android packages need fresh testing for these changes.

### Moving the book and checking speech · 16 December 2026

Ask “How can I tell which tower is taller?” and choose “What if one stands on a book?” Try “It looks taller.” The teacher asks about the blocks and offers [a movable book](tower-book.png). Removing the book leaves two towers of four blocks. In the next task the tops line up with the book in place. The learner predicts which tower is taller on its own. The three-block and four-block comparison is available after the explanation.

The [first speech check](tower-loop.jsonl) used the local synthetic voices, mono 16 kHz WAV files and the local transcription endpoint. Two of 16 transcripts changed “No” to “Know” or “Now”. Both are treated as ambiguous. Neither selects a choice. The teacher asks whether the tower itself grew. The [browser run](tower-mic.jsonl) used eight different phrases across eight synthetic voices, one per teacher. All eight matched after case and punctuation normalisation. “It looks taller” remained an observation without a yes or no selection. The [microphone check](../../tools/check-spoken-towers.py) edits and restores prediction drafts, checks that adding text leaves the board and review state unchanged, then submits explicitly. It uses Chromium’s file microphone and a local speech server. These results cannot estimate recognition accuracy for children.

The first draft described level tops when the red tower was raised. The [offline browser test](../../tools/check-tower-dialogue.py) now compares the measured screen positions with the status text. Both extracted archives passed at 320 pixels, including repeated moves, preserved keyboard focus, unchanged review records and removal of the comparison on exit. With `TOWER_ORCA=1 bash tools/check-orca.sh`, [Orca requested the four expected descriptions](tower-orca.txt) after keyboard moves in the built page. The harness uses a silent virtual display session. Audible delivery and Android TalkBack still need testing.

Page SHA-256 `e67e23cee2741d8db6d0eeaf22d9066031ae4d667fcb6cc8b04ce0584cf8df45` passed 150 Node tests. The previous Android rehearsal predates these changes.

## Year 3 fractions and Grade 3 area

The [paired maths courses](year3-maths.md) record the scope of the six lessons, offline teacher dialogue, fresh problems and simulated delayed review.

## Check a claim in upper primary English

England Year 6 checks a repair café announcement against records and evaluates who appears in a tally. California Grade 4 compares firsthand and secondhand accounts of a mural unveiling. Both courses have written and spoken coaching, new transfer passages and three rotating review scenarios per lesson. [Evaluation and transcripts](primary-evidence.md)

## Year 5 separation and Grade 5 conservation of matter

The [primary science evaluation](primary-matter.md) records the England and California courses, the practicals, teacher dialogue and delayed review.

The [independent materials science evaluation pack](primary-matter-pilot.md) provides rotated cards and an observer key for eight routes, including what residue comparisons and scale readings can support.

## Secondary algebra in England and California

The [secondary maths evaluation](secondary-algebra.md) follows England’s equation solving and California’s function tables through written inquiries, fresh problems and delayed review. The [independent evaluation pack](secondary-maths-pilot.md) adds rotated transfer cards and a separate observer key.

## Association and cause

The [association and cause evaluation](association-and-cause.md) records an offline data discussion with a fresh rainfall question, eight teaching approaches and a replay against a real local model.
