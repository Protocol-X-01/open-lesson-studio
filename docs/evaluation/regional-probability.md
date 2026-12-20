# Regional probability rehearsal · 20 December 2026

England’s **Test a school-fair spinner** covers equal sectors and complements, the union of overlapping sets, and how to pool and interpret repeated spinner trials. These lessons map to selected Key Stage 3 probability objectives. [England mathematics programme of study](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study)

California’s **Model a chance experiment** uses a cup-drop tally to estimate unequal probabilities, a grid to enumerate ordered spinner outcomes, and draws from two simulated fair number cubes to compare observed results with a model. The mapping covers selected Grade 7 statistics and probability standards. [7.SP.7.b](https://www2.cde.ca.gov/cacs/id/web/509), [7.SP.8.b](https://www2.cde.ca.gov/cacs/id/web/511), [7.SP.8.c](https://www2.cde.ca.gov/cacs/id/web/512)

Every lesson has a separate transfer task, a worked explanation, three variants for delayed review, and a fictional AI claim the learner can investigate. The [coverage map](../coverage.md) records the evidence to look for and further practical work for each lesson.

## Observed checks

| Surface | Evidence |
| --- | --- |
| Both extracted offline downloads | All six lesson routes passed at a 320 CSS-pixel viewport with text at 200%. Keyboard checks covered navigation, request to play the recorded lesson, misconception feedback, and opening method practice before transfer. |
| California simulator in both downloads | Controlled rolls gave one success in the first trial and ten in the next 60. The panel showed 11 of 61 pooled, displayed the exact model probability of 1/6, reset the experiment, and left learner working and review data intact. |
| Spoken Classroom server | Each of the eight teachers received an inquiry and a follow-up on every new lesson. All 96 requests used authored replies and made zero model requests in the test. |
| Delayed review | Each archive passed the existing matrix of 186 review sets, three variants and seven outcomes, plus checks for interrupted work and read-aloud requests with simulated device speech. |
| Bundled audio | Six lesson recordings and 16 teacher-approach recordings decoded successfully. The existing 1,380 media-index records matched the previous revision. |

The simulation test used controlled random inputs to check counting and state. The [Android rehearsal](android/probability-0973919.md) includes the physical handset checks. Human listening for these recordings and independent educator and learner evaluation remain open for this revision.

The [private probability evaluation](regional-probability-pilot.md) includes rotating baseline, immediate and delayed transfer cards and a separate scoring key.

## Transfer feedback rehearsal

A correct probability can come from a faulty explanation. In each new lesson, a result with a reason now opens an authored method question before an additional application. Two common wrong results lead to distinct clues and second explanations. A guess can still get a clue. Learners can choose the fictional AI claim separately, and can open the full working when they want it.

Before those paths were authored, examples such as counting the spinner labels to reach the right fraction, or averaging batches of different sizes, received the generic transfer hint. The same categories of attempt now prompt a decision about the relevant method. A separate browser reproduction showed that an available AI claim could take over a calculation round. The studio now opens that exercise on request and keeps its own choices during retries.

The packaged spoken server passed 240 scripted turns across the six lessons and eight teachers, covering a result with a flawed reason, a wrong result, a second clue, a revision and a guess. The requests used written feedback and made zero calls to the configured model endpoint. Each extracted download passed the teacher-review checks for 132 lessons with method exercises and 27 with transfer feedback. That included claim retries, support-dependent review timing, and learner notebook isolation. All six probability lessons passed keyboard checks at 320 CSS pixels with text at 200% in each archive. The spoken archive also passed 12 separate prediction and evidence rounds.

## Desktop screen reader

Orca 51.2 with Chromium 156 announced the transfer question, both method choices, the clue after a wrong choice and the revised explanation in the England spinner and California number-cube lessons. Tab and Enter used the choices in their presented order, which held across the retry. Escape returned focus to **Work through this with my teacher** in each lesson. Both extracted downloads passed.

The California simulator announced a 60-trial batch, the running total and the model chance while focus remained on the run button. The test supplied controlled draws to verify the count. Reset also announced its status and kept focus on the reset button. For a repeat, run `PROBABILITY_ORCA=1 bash tools/check-orca.sh /path/to/extracted.html` with the [screen reader test dependencies](accessibility.md#screen-reader). The test captured Orca’s speech requests on an isolated Linux desktop with audio output disabled. TalkBack and human listening are separate checks.
