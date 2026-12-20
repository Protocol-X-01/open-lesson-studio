# First primary science in England and California

**England Year 1 · Be a plant detective** asks learners to trace a
flowering plant from below the soil to its leaves and flowers, compare
the visible details of two named plant cards, and use dated records
of an English oak and a holly. The tree record can use observations
from a path or window or the two classroom descriptions. It covers
selected objectives within the Year 1 programme.
[England science programme of study](https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study#year-1-programme-of-study)

**California Grade 1 · Borrow a design from nature** asks learners
to use the structure of a turtle shell, a webbed foot and spreading
roots as ideas for a parcel cover, a paddle and a steadier sign. The
tray activity asks the learner to predict, make a matched comparison
and record where the floating paper moves. The activity samples the
structure and function work in the Grade 1 standard.
[California 1-LS1-1](https://www2.cde.ca.gov/cacs/id/web/28979)

Each lesson has a recorded introduction, two different misconception
paths, a method check, a fresh question, an authored open-ended
follow-up and three review questions with separate worked examples.
Each route also has a practical worksheet with blank recording cells.
The [coverage map](../coverage.md) records the limits of the lessons.
Pupils still need to identify a wider range of plants, collect real
observations across seasons and revise physical prototypes after testing.

## Verification

- `tools/check-energy-courses.py --first-science` verified the Year 1
  and Grade 1 selectors, the preserved Year 2 and Grade 2 selector
  values, both blank worksheets, six recording starts and 48
  teacher-and-lesson combinations in each of the three classroom editions.
- `tools/check-science-review-cycle.py --first-science` verified all
  six lessons on simulated days 1, 2 and 5 across the main page and
  both extracted ZIPs. The review test covered opt-in, keeping a draft
  while trying help, saving and recovering the schedule, and erasure.
- A local transcription pass recovered the central details and opening
  questions from all six recordings. It sometimes chose a homophone
  such as “route” for “root”. Human listening and pronunciation review
  remain open.
- `tools/check-first-science-voice.py --port PORT` used two synthetic
  recordings with the local listening pack. In the flower lesson,
  “What if both flowers are yellow?” led to a prompt about shape.
  In the sign lesson, the recogniser transcribed “How could roots help
  a sign?” as “How could Root help us sign?” The initial run missed
  that wording. The lesson now recognises the exact transcript within
  the sign activity. Both retests required transcript approval and a
  separate submission. Both gave the written follow-up and restored
  the original choices without contacting a language model or changing
  the review schedule.
- `FIRST_SCIENCE_ORCA=1 bash tools/check-orca.sh` verified the offline
  classroom with Orca in an isolated desktop. It announced the
  recording button and the practical table in both routes. The
  tree worksheet had two observation rows and the paddle worksheet
  had four trial rows. Before the learner returned to the problem,
  Orca announced both clues for a wrong answer and the method prompt.
  Closing the teacher returned keyboard focus to its opener.
- The keyboard and axe regression ran at 320 and 1280 CSS pixels in
  the main page and both downloads. The Year 1 and Year 2 selectors
  both worked and axe reported no violations in the scanned states.

The scenarios and questions are original. No observations from a
real tree or physical prototype, independent teaching review, or
learning outcomes are recorded. The [Android rehearsal](android/first-science-7fa6b07.md)
covers one installed lesson per course on a 16 KB emulator.

## Family and educator review tasks

Read the prompts aloud when helpful. A learner can speak, draw or point.
Try the first question before opening the classroom, then offer its
lesson and practical. Use the new situation without revealing the
worked feedback first. On a separate visit, record how much time
passed and ask the later question before opening the app.

| | England · Year 1 | California · Grade 1 |
| --- | --- | --- |
| Before the lesson | Two plant drawings both show yellow. What else could you draw so a friend can tell which plant you saw? | A paper ticket keeps getting bent in a small model cart. Draw or describe one shape that could help protect it. How would you test it? |
| A new situation | Two shrubs are green in June. You have a January record for only one. What would you need to find out whether both shrubs keep green leaves through winter? | A model sign stays up with long feet and falls with short ones. A friend pushed the second sign harder. What should you do before saying the feet made the difference? |
| A later visit | One sketch shows a plant from the flower to the soil line. Can you label its roots with confidence? What view would help? | A doll’s paper tray slides over a desk edge when it gets bumped. Draw a change to help keep it in place. Name the feature from nature that suggested the change and say what you would look for in a test. |

For England, record whether the learner names an additional feature,
asks for a dated view of the same shrub or recognises that the roots
are out of view. For California, record whether the learner connects
a shape with its job, controls the push and names an observable
effect. Record which prompts, clues or adult support the learner used.
Use a fictional notebook name and share a summary without personal
identifiers, recordings or saved work.
