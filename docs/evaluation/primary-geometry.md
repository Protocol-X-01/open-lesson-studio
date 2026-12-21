# Primary geometry in England and California

**Design a puppet theatre** serves England Year 4. Pupils compare acute and obtuse openings with a right angle, sort quadrilaterals after rotation, and complete a grid reflection. The drawings and accompanying tables describe the direction, corners and positions learners need to reason about. [England Year 4 mathematics programme](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study#year-4-programme-of-study)

In **Build a mirror pattern**, learners place three reflected beads on a grid with either a vertical or a horizontal mirror. Each pattern keeps its own working during the session. Clues help learners revisit the row or column, the side of the mirror, the distance from it, and the bead on the fold. Learners can move around the grid with the arrow keys and place a bead with Enter or Space. The workbook includes both patterns, with exact positions and an explanation in the answer section.

**Plan a robot’s turns** serves California Grade 4. Learners use a full turn to measure equal sectors, select the zero-aligned scale on a protractor and find a missing adjacent angle. Its protractor has two scales and a left-pointing starting ray. Learners can use an estimate to decide which scale is plausible before reading it. [Degree measure](https://www2.cde.ca.gov/cacs/id/web/392) · [Protractor measurements](https://www2.cde.ca.gov/cacs/id/web/394) · [Adding angle measures](https://www2.cde.ca.gov/cacs/id/web/395)

In **Align a protractor**, learners position the center, tilt the tool, select a scale and enter a reading for two fresh openings. Labels describe the baseline and the tool position in words. When the tool is aligned, learners can read the ticks from either zero as text. The feedback addresses the first measurement issue it finds. After a correct reading, a short reason check asks why the same tick can show two different measures. Each angle keeps its own working during the session.

Each lesson includes a new problem, two misconception-specific retries and three delayed review variants. In one lesson per course, all eight teachers offer a different spoken way to test the learner’s idea. The six lesson recordings and 16 teacher replies use the course accent. The workbook puts new problems in the working pages and worked explanations in the answer section.

## Local checks

Run `python3 tools/check-primary-geometry.py --page PATH_TO_EXTRACTED_HTML` for the two regional routes in offline Chromium at 320 CSS pixels. It checks drawings and their accessible names, lesson recordings, retries, explicit feedback, all eight recorded replies per course, and the A4 and Letter workbooks. Run `python3 tools/check-science-review-cycle.py --primary-geometry --page PATH_TO_EXTRACTED_HTML` for the 18 delayed-review prompts and their reason checks at days 1, 4 and 11.

Both download editions passed the geometry route in four simulated iPhone and iPad profiles in Linux WebKit and an Android tablet Chromium profile. The touch test used the normal course selections, diagram, audio, targeted misconception feedback, the vertical mirror pattern and the first protractor measurement. At 320 CSS pixels the keyboard route checked both mirror orientations, each feedback branch, separate working for each pattern and the full grid width. It also checked the tilted second protractor setup, both reasoning choices and the draft after switching angles or visiting a different lesson. Run `python3 tools/check-mobile-media.py PATH_TO_EXTRACTED_HTML --primary-geometry`.

In both downloads Orca announced the descriptions of the rotated tiles and of the two-scale protractor after the harness focused each figure. After keyboard submission it announced the missing reflection clue in **Build a mirror pattern**, and the misplaced-center clue and successful 70-degree measurement in **Align a protractor**. Run `PRIMARY_GEOMETRY_ORCA=1 bash tools/check-orca.sh PATH_TO_EXTRACTED_HTML` in the isolated Chromium and Orca environment.

## Independent transfer tasks

Offer the learner one of the following tasks after the lesson, then another task of the same kind on a later day. Record the first choice, the explanation, and any clue given. Invite a drawing, spoken explanation or written reason. Separate an independent solution from one reached after a clue.

- **England.** Present a rectangle with unequal adjacent sides turned through a quarter turn, beside a square also turned through a quarter turn. Ask which shapes are rectangles and how the learner knows. On another sheet, draw a horizontal mirror line on squared paper with marks at different positions above it. Ask the learner to reflect them and check each with a fold.
- **California.** Ask the learner to draw a 118-degree opening with its starting ray pointing left. Then mark a 43-degree opening inside it beside the starting ray and ask for the remaining measure. Look for the protractor center on the vertex, zero on the starting ray, and a check that 43 plus 75 returns 118.

Physical protractor use, listening quality on devices, and independent educator and family evaluation remain open.
