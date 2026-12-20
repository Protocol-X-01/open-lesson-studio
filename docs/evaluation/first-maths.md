# First-year measurement in England and California

England’s **Measure at the play café** asks learners to compare heights from a shared level, use a balance to compare weight, and record capacity with equal scoopfuls. California’s **Build a trail for toy animals** asks learners to order three lengths, carry a length on a marked strip and measure a path with equal pieces placed end to end. The practical activity in each course has a blank table for the learner’s own record. These courses sample parts of the respective programmes. [England Year 1 measurement](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study#year-1-programme-of-study) · [California 1.MD.1](https://www2.cde.ca.gov/cacs/id/web/296) · [California 1.MD.2](https://www2.cde.ca.gov/cacs/id/web/297) · [Coverage map](../coverage.md)

Six original lessons include recorded introductions by the existing Anika and Maya voices. Each lesson has two distinct misconception responses, a check of the method, a fresh problem, and three rotating review questions with worked examples. The teacher can guide questions about the lesson with authored responses offline. On the local speech server, a learner can confirm a spoken draft before submitting it.

## Verification

- Chromium offline opened both courses through the curriculum, year and subject selectors in each extracted download. It started all six recordings and inspected both blank practical tables at 320 pixels.
- The [saved review cycle](../../tools/check-science-review-cycle.py) with `--first-maths` exercised all six lessons in both archives. It checked a written reason or a choice after a worked example on simulated day 1, new questions on days 2 and 5 and no review due on day 4.
- The [review browser checks](../../tools/check-explain-first.py) passed 5,148 written reasoning paths, 1,260 written example paths and 504 choice-based example paths across the library. The [teacher browser check](../../tools/check-teacher-review.py) covered 96 regional method routes and 15 checks of transfer answers.
- [Orca](../../tools/check-orca.sh) with `FIRST_MATHS_EXAMPLE_ORCA=1` announced a worked example, the response to the chosen misconception and the first restored reason for each course.
- The [keyboard and axe checks](../../tools/check-accessibility.py) passed at 320 and 1280 pixels, including opening the Year 1 maths table and moving on to Year 1 science through the subject selector.
- In the [synthetic microphone check](../../tools/check-first-science-voice.py), the recognizer first heard “jug” as “jag.” Adding “Can a short cup hold more?” as authored question wording gave a transcript that matched on repeat. Both that prompt and “Why not leave a little gap?” passed preview, explicit submission, authored response, follow-up and return to the open method question. The synthetic test made no model requests.

The recordings, input and dates in these software checks are synthetic. Natural speech, a native Android run of these six lessons, and independent educator and family evaluation remain open.

## Move the cups and tiles

Two lessons now have a diagram learners can change before answering. In **Stand the cups side by side**, moving cup A off a book changes which rim reaches higher. In **Measure a path in equal tiles**, closing the gap leaves a small length uncovered at the far end. The cup heights, tile sizes and total path length stay fixed. The teacher’s question remains available throughout, and changing the diagram leaves the review schedule alone.

Each setup has a visible description and a separate bundled recording under **Hear the setup**. Anika describes the cups and Maya describes the tiles. [The browser check](../../tools/check-measurement-model.py) compares the geometry, plays both recordings in each diagram and verifies that changing state or moving to another lesson stops playback. The diagrams reset on return.

Both extracted downloads passed the browser check at 320 pixels. Scoped axe scans passed for both states at 320 and 1280 pixels. The [Orca check](../../tools/check-orca.sh) with `MEASUREMENT_MODEL_ORCA=1` announced the changed setup in both lessons after keyboard activation. The local server returned all four MP3s. See the installed Android and package checks for the 874-track classroom. [Android rehearsal](android/measurement-1fbf754.md)

Learners can also ask about the setup in their own words. For example, the teacher can discuss whether a folded paper strip still carries the same length, then offer a related example and return to the original question. [Local model and offline comparison](teaching-modes.md)

## Independent transfer tasks

| Setting | Fresh task | What to listen or look for |
| --- | --- | --- |
| England | Two containers look like different heights. Ask a learner to show how to find which holds more with small cups. Later offer a different pair and leave water in one container before starting. | The learner chooses one scoop size and starts both containers empty. They explain what a partial scoop or water already in the container does to the count. |
| California | Two straight edges are across the room from each other. Ask a learner to compare them without moving either object. On another day offer a strip that has been folded between its marks. | The learner keeps a fixed length, lines up an endpoint and notices that the folded strip must be straightened before comparison. |

Let the learner explain through action, pointing, talk or writing. Record whether they reach the method independently, use a prompt, or still need a worked example.
