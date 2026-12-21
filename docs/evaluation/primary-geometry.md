# Primary geometry in England and California

**Design a puppet theatre** serves England Year 4. Pupils compare acute and obtuse openings with a right angle, sort quadrilaterals after rotation, and complete a grid reflection. The drawings and accompanying tables describe the direction, corners and positions learners need to reason about. [England Year 4 mathematics programme](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study#year-4-programme-of-study)

In **Build a mirror pattern**, learners place three reflected beads on a grid with either a vertical or a horizontal mirror. Each pattern keeps its own working during the session. Clues help learners revisit the row or column, the side of the mirror, the distance from it, and the bead on the fold. Learners can move around the grid with the arrow keys and place a bead with Enter or Space. The workbook includes both patterns, with exact positions and an explanation in the answer section.

**Plan a robot’s turns** serves California Grade 4. Learners use a full turn to measure equal sectors, select the zero-aligned scale on a protractor and find a missing adjacent angle. Its protractor has two scales and a left-pointing starting ray. Learners can use an estimate to decide which scale is plausible before reading it. [Degree measure](https://www2.cde.ca.gov/cacs/id/web/392) · [Protractor measurements](https://www2.cde.ca.gov/cacs/id/web/394) · [Adding angle measures](https://www2.cde.ca.gov/cacs/id/web/395)

In **Align a protractor**, learners position the center, tilt the tool, select a scale and enter a reading for two fresh openings. Labels describe the baseline and the tool position in words. When the tool is aligned, learners can read the ticks from either zero as text. The feedback addresses the first measurement issue it finds. After a correct reading, a short reason check asks why the same tick can show two different measures. Each angle keeps its own working during the session.

Each lesson includes a new problem, two misconception-specific retries and three delayed review variants. In one lesson per course, all eight teachers offer a different spoken way to test the learner’s idea. The six lesson recordings and 16 teacher replies use the course accent. The workbook puts new problems in the working pages and worked explanations in the answer section.

## Teacher questions and follow-up practice

Each lesson recognises a common question in several wordings. The teacher can guide learners to compare hinge directions, check corners after rotation, follow a point on a fold, count gaps between dial marks, find the starting zero, or separate a known angle from the whole. An undecided choice brings a clue and an invitation to make a choice. Checking a submitted choice still leads to the method question.

All six inquiries offer **Try it with numbers** after the discussion prompts. The England exercises compare extending a hinge with actually turning it, count the right angles in a rotated square and a slanted parallelogram, and place points both away from and on a mirror line. The California exercises count equal turns on a dial, read the same protractor tick from opposite starting rays, and find one part of a larger angle.

The baseline on `cfb1066` had three inquiry practice steps across two lessons. Asking for the answer in any of those three returned a clue to the original lesson task. The current version has eleven steps across all six lessons. When a learner requests the answer, the teacher gives a clue specific to the exercise still on the board. Questions such as “What about 68?” and alternatives such as “68 or 112” invite the learner to choose one value. A committed wrong value receives a targeted check when the error matches a known misconception. A correct value opens the worked comparison. A value accompanied by a reason invites the learner to check the value separately and compare their method with the worked explanation. The learner can return to the original question without changing the scheduled review.

Nine synthetic questions were tested through the previous and updated tutor with and without a model. The previous offline tutor could answer one of the nine and confirmed a tentative guess. With Qwen 2.5 1.5B, one run treated arm length as a cause of angle size, incorrectly restricted rectangles to squares, read the protractor from 60 to 120, and advised adding a known part to the total. It also disclosed the target for two requests. The updated tutor returned a written lesson reply for all nine, with identical answers whether the same local model was available or absent. This is a regression sample for these lesson routes. Independent learner performance and open-ended model accuracy remain separate evaluation work.

The eleven new and retained practice steps were also checked through the classroom API for each of the eight teachers. Each step received a request for the answer, a tentative value, a known incorrect value and a committed correct value. All 352 comparisons returned the expected written lesson response when run against both configurations, with Qwen 2.5 1.5B enabled and with the model disabled. A separate local inference request confirmed the model was generating. The lesson checks measure selection and sequencing of authored feedback. They provide no estimate of open-ended accuracy or learner retention.

## Local checks

Run `python3 tools/check-primary-geometry.py --page PATH_TO_EXTRACTED_HTML` for the two regional routes in offline Chromium at 320 CSS pixels. It checks drawings and their accessible names, lesson recordings, tentative choices, questions in new wording, new numerical practice, transfer retries, all eight recorded replies per course, and the A4 and Letter workbooks. Run `python3 tools/check-science-review-cycle.py --primary-geometry --page PATH_TO_EXTRACTED_HTML` for the 18 delayed-review prompts and their reason checks at days 1, 4 and 11.

### Revising a delayed reason

On the `d8385a8` classroom, none of 72 new complete phrasings in a synthetic geometry set triggered the intended feedback. The updated review recognises all 72, split equally between sound explanations and common misconceptions across the 18 cards. For example, a learner who says a shorter pointer makes a smaller angle is asked to draw the same directions using longer lines. An unfamiliar, mixed or tentative reason can still be compared and revised without changing the review date.

After **Show the reasons**, **Back to my written reason** restores the learner’s draft. Reopening the reasons keeps their original order. An incorrect reason that receives a clue leaves the next review due tomorrow, including after a successful revision. The geometry browser check covers scheduled and unscheduled days, all 18 supported corrections and the comparison return. The test inputs were written for this change. They measure the classroom’s handling of these examples.

The local speech rehearsal used synthetic recordings of Robin in British English and Maya in American English. The British transcript rendered “pointer” as “point till”. The American transcript preserved the supplied sentence. In both cases, editing and confirmation moved the text into the draft. A separate **Check my reason** action was needed before the classroom gave feedback or changed the schedule.

Both download editions passed the geometry route in four simulated iPhone and iPad profiles in Linux WebKit and an Android tablet Chromium profile. The touch test used the normal course selections, diagram, audio, targeted misconception feedback, the vertical mirror pattern and the first protractor measurement. At 320 CSS pixels the keyboard route checked both mirror orientations, each feedback branch, separate working for each pattern and the full grid width. It also checked the tilted second protractor setup, both reasoning choices and the draft after switching angles or visiting a different lesson. Run `python3 tools/check-mobile-media.py PATH_TO_EXTRACTED_HTML --primary-geometry`.

In both downloads Orca announced the descriptions of the rotated tiles and of the two-scale protractor after the harness focused each figure. After keyboard submission it announced the missing reflection clue, the teacher’s reply about a point on the fold, and the feedback from the protractor exercise. Run `PRIMARY_GEOMETRY_ORCA=1 bash tools/check-orca.sh PATH_TO_EXTRACTED_HTML` in the isolated Chromium and Orca environment.

## Independent transfer tasks

The [primary geometry pilot](primary-geometry-pilot.md) provides printable baseline, immediate and delayed cards for all six lessons, with a separate [observer key](primary-geometry-observer-key.md).

Offer the learner one of the following tasks after the lesson, then another task of the same kind on a later day. Record the first choice, the explanation, and any clue given. Invite a drawing, spoken explanation or written reason. Separate an independent solution from one reached after a clue.

- **England.** Present a rectangle with unequal adjacent sides turned through a quarter turn, beside a square also turned through a quarter turn. Ask which shapes are rectangles and how the learner knows. On another sheet, draw a horizontal mirror line on squared paper with marks at different positions above it. Ask the learner to reflect them and check each with a fold.
- **California.** Ask the learner to draw a 118-degree opening with its starting ray pointing left. Then mark a 43-degree opening inside it beside the starting ray and ask for the remaining measure. Look for the protractor center on the vertex, zero on the starting ray, and a check that 43 plus 75 returns 118.

Physical protractor use, listening quality on devices, and independent educator and family evaluation remain open.
