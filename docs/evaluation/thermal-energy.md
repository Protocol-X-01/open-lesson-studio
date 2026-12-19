# Regional secondary science · energy

The England route now has a Key Stage 4 household energy unit. Learners
compare readings using both power and time, decide which variables to
control in cooling trials, and trace useful and other energy transfers.
The coverage map links these activities to the physics energy section.
[England science programme of study](https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study)

The California high school route now has a unit on predicting and testing
temperature models. Learners compare equal and unequal masses of water,
then investigate energy that is missing from a model budget. The tasks
use written examples and simulated readings. [HS-PS3-4 thermal investigation](https://www2.cde.ca.gov/cacs/id/web/29156) · [HS-PS3-1 computational energy model](https://www2.cde.ca.gov/cacs/id/web/29153)

Each lesson has two misconception clues, a method check, a smaller
example, a fresh transfer discussion, a fictional AI claim to test and
three delayed-review questions with worked feedback. The course guide
includes the activities and the classroom offers six locally generated
recordings. The [coverage map](../coverage.md) identifies the practical
investigations, repeat data and computational implementation still needed.
The total of 78 mapped lessons represents selected objectives across the
two routes.

## Verification

- All 181 Node tests passed. These cover each new course’s distinct
  prompts, feedback, misconception handling and media identity.
- The review browser suite exercised 120 questions in each of three
  variants across seven outcomes. The separate teacher review suite
  covered 78 methods and 15 transfer paths plus timing, opt-out, save,
  isolation and erasure.
- The course browser check verifies playback starts, both retries,
  a held-back explanation, the fresh problem, discussion, claim revision,
  and the one-day supported interval across all eight teachers.
  Run `tools/check-energy-courses.py --page PATH` on a page with its
  archive assets beside it.

Practical measurements, human review of the narration, independent
educator and learner evaluation, and Android packaging for this revision
remain open.

Both extracted ZIPs passed all six narration starts and all 48 teacher and
lesson combinations at 320 CSS pixels with Chromium offline. The package
verifier checked 902 spoken and 856 offline entries. The catalogue verified
1,561 local links across 81 guide pages.

## Change one number and examine the model

Learners can vary running time, cooling time, useful light energy, the
cooler sample’s starting temperature, the number of cool portions or the
cup’s energy gain. Each request accepts whole values from 2 to 20. The
temperature experiment assumes identical liquid and a negligible container
effect. The cooling exercise uses stipulated rates over a short interval.
The on-screen and printed tables report calculated values for these models.

- The calculation regression checks cover all 114 settings, including
  equal masses, zero transfer out, and the distinction between watt-hours
  and kilowatt-hours and between Celsius and Fahrenheit.
- The course browser check exercised all 114 settings with one teacher
  and the six activities with all eight teachers. It checked that results
  stay hidden during predictions and retries, that tables have appropriate
  headings and data, that a changed example clears the previous table,
  and that returning to the original question preserves choices and
  leaves the review schedule unchanged. Both extracted ZIPs passed.
- Local speech recognition handled two generated questions about heating
  time and starting temperature. Learners can check the transcript and
  explicitly confirm and submit. The test verified that confirmation
  alone leaves the original method question in place.
- Orca announced the heater question, the clue and the worked correction.
  The first test expected the caption, but the table navigation command
  announced its dimensions and the first column header. The retest verified
  those announcements in an isolated desktop with audio output disabled.

These are model and interaction checks. Independent learner evaluation,
physical microphones and Android testing for this revision remain open.

## Practical activities and a later visit

**Compare two cups as they warm** asks learners to put like cups of cool
water in the same surroundings, change only the sleeve, record
temperatures and repeat with the positions swapped. **Test a prediction
about mixing water** asks learners to calculate a midpoint before mixing
equal masses, then vary the mass ratio. The classroom and printed
workbooks include the procedure, blank measurement tables and questions
about uncertainty. The model values are separate from measurements.

Both extracted ZIPs passed the keyboard and blank-table checks at 320
CSS pixels. A simulated offline voice received the instructions and
evidence questions. A4 and Letter PDF checks placed each investigation,
table and evidence questions together, followed by a separate answer
section in the workbook. The teaching and narration regressions passed
for all 48 teacher and lesson combinations in each ZIP. All 182 Node
tests passed.

The [adult reviewer sheet](energy-reviewer-sheet.md) and
[separate observer key](energy-observer-key.md) cover a starting question,
a new situation and a later visit. No participation, physical trials
or learning outcomes are recorded for this release.
The broader workbook suite checked 48 five-page outputs. Notebook privacy
checks also passed for print copy clearing, concurrent native preview
simulation, tab isolation, draft discard and erasure.

## Compare measured readings offline

The practicals now accept two sets of local readings. The cup comparison
reports the change from each cup’s own starting temperature and checks
whether the starts match within a thermometer step. It treats a gap within
two steps as potentially explainable by rounding across the four readings.
The mixing comparison uses the learner’s two masses and starting
temperatures to calculate the ideal reading. It compares the difference
with one thermometer step and asks the learner to investigate other
sources of uncertainty. The step is a rounding allowance. It does not
quantify total measurement uncertainty or prove that the model fits.

The calculator has no model or network dependency. Readings are scratch
values, separate from notebook notes and scheduled review. Changing a
reading clears stale feedback. Clearing the form or restoring a notebook
removes the entries. The worksheet keeps its result cells blank even in
a personal print copy. Learners can explicitly copy working into their notes.

A startup test initially exposed the science script loading after the
library. The science script now loads before the library. Both extracted
archives passed the practical browser test with arithmetic, validation,
clearing, notebook restore, read-aloud and print coverage. All 184 Node
tests passed. The readings used in verification were synthetic.

## Interpret unusual measurements

The England comparison now uses room temperature for each trial. The
previous calculator could endorse slower warming even when the cups
started warmer than the room. The revised feedback checks whether
both starts are far enough below room temperature, flags overshooting
the room and distinguishes a clear reversal between trials from a gap
small enough to arise from rounding. The practical’s print instructions
ask learners to record room temperature for each run.

The California comparison now flags mixtures outside the range of the
two starting readings by more than one thermometer step. It also flags
starts that are too close or entered in the opposite order. The learner
can enter a repeat with the original masses and then a third mix with a
changed ratio. This brings the calculator into line with the written
investigation and allows a learner to compare the repeat before judging
the new prediction. All three calculated predictions use actual masses.

The synthetic checks exercised both reported failures, one-step and
two-step rounding boundaries, a reversal between warming trials, and
the third mix when filled, empty or incomplete. All 184 Node tests
passed. Keyboard, simulated read-aloud, scratch clearing and blank
workbook checks passed for both practicals in the main classroom and
both offline ZIPs. These checks demonstrate the calculation and feedback
with synthetic inputs. Family and educator evaluation remain open.

The 48 regional teacher-and-lesson combinations and six narration starts
also passed in the main offline page. The [Android checks](android/energy-print.md#two-regional-investigations--40c5b3a)
record the revised calculations and saved PDFs for both routes. The
subsequent narrow-screen layout improvement was checked in Chromium.

## Worked examples during delayed review

All 18 review variants across the six lessons have a separate guided
example. England's examples ask learners to convert time before using
power, interpret and control cooling trials, and account for useful
and other transfers. California's examples use new temperature
readings, test what sensor agreement can show and reason about energy
changes inside or across a boundary. The [coverage map](../coverage.md)
counts 12 KS4 lessons with guided review examples, up from six. These
activities give practice with selected objectives linked in the map.

The example opens after the learner tries the main review question and
chooses to explain their reason. It uses its own choices and worked
explanation. Returning to the main question restores the learner's
unsaved wording. The example counts as help. The next visit uses a
different review question, with the review dates stored in the optional
notebook and the draft reason kept out of saved storage.

Run `tools/check-science-review-cycle.py --energy` to exercise all six
lessons on simulated days 1, 2 and 5. The separate
`tools/check-explain-first.py` checks the correct, incorrect, unsure,
reset and guided routes for every example, including the script sent
to a simulated device voice. Simulated dates measure the app's
schedule. Evaluation with learners over actual days is still open.

With the local voice and listening packs, three synthetic utterances
tested spoken choice previews for joules, Celsius and a signed energy
change. The first run matched Celsius and reported no clear match for
both energy quantities after transcribing “joules” as “jewels.” The
retest matched all three. “Jewels” can match only a displayed choice
using joules. The preview still requires the unit, number and direction
to match one choice. Explicit confirmation stayed
separate from preview, and the typed review draft survived the
exercise. Run `tools/check-science-review-mic.py --energy --port PORT
--report NEW_PATH` with the local speech server for this check.

`ENERGY_EXAMPLE_ORCA=1 bash tools/check-orca.sh` exercised one
example in each course on the main offline page. Orca announced the
question, choices, worked explanation and return prompt. Tab returned
to the learner's original draft. The isolated desktop captured speech
requests with audio disabled.
