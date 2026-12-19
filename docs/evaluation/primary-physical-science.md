# Primary physical science

**Test the sounds you hear** is an England Year 4 course. Learners trace a
vibration from a ruler through the air, investigate pitch with two ruler
overhangs and plan a loudness comparison with a fixed listening position.
**Follow energy through a toy lab** is a California Grade 4 course. Learners
compare two speeds of one cart, make a prediction about what happens in a
collision and look for evidence of energy transfer across a gap using a
solar-powered toy. [Lesson standards and coverage gaps](../coverage.md)

Each of the six lessons has two misconception paths, a method check, a
smaller example, a new problem with worked feedback, a fictional AI claim to
test and three delayed-review questions. The ruler and cart investigations
have blank records and prompts for explaining disagreements. Their written
examples can be completed without equipment. The new courses bring the
total to 84 mapped regional lessons across both pathways.

## Local verification

- Offline Chromium at 320 CSS pixels verified both courses through the
  normal curriculum selectors. It opened the practicals by keyboard and
  checked the blank on-screen and workbook records.
- Six recordings started in the offline classroom. All eight teachers
  handled the six lessons through retries, method checks, a new problem,
  discussion and revision of an AI claim. These were 48 scripted routes
  per page.
- The delayed-review browser suite exercised 126 review routes per
  rotation across seven outcomes on the main page and each extracted
  download. The teacher review check covered 84 methods and 15
  structured transfers. The typed-reasoning fixture initially expected
  repeated arithmetic errors to close the draft. This failed on the
  preceding build too. The fixture now checks that the draft and working
  step stay available during correction and that a retry does not advance
  review a second time. It passed 4,680 paths and 720 example checks.
- The media index binds the six locally generated recordings to their
  scripts. [Local machine transcription](primary-physical-narration.jsonl) checked
  the question endings and both ruler lengths. The first pitch transcript
  ran together “low a note” as “lower note”. A shorter sentence and fresh
  recording came back as “whether a note sounds high or low”. Human
  listening, physical investigations,
  Android acceptance and independent educator and learner review remain
  open.

The [participant questions](primary-physical-reviewer.md) and [observer key](primary-physical-observer.md)
cover a starting explanation, a fresh problem and a later visit. The key
separates what the learner explains from help they receive. The plan has
yet to be used with families or educators.

On Linux, Orca announced both practical tables as three rows by three
columns and read each teacher's full first misconception clue. Escape
returned focus to the lesson's teacher button. The test positioned focus
on the practical heading before using Orca's table navigation, then typed
synthetic answers with the keyboard. It used isolated speech logs with
audio output disabled. Run `PRIMARY_SCIENCE_ORCA=1 bash tools/check-orca.sh`.

## Tracing a sound path

In England Year 4, **Find what is vibrating** now offers **Investigate
together** and a keyboard-operated **Trace the sound path** model.
Learners compare air, connected wood and empty space at four snapshots.
The source tap and path length stay the same. In the air and wood
snapshots, a disturbance reaches the far marker while the near marker
returns to its start. Empty space has no material to carry the
disturbance. The snapshots do not measure speed or loudness. This
practises the [Year 4 sound objective](https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study#sound)
of tracing vibration through a material to a listener.

The teacher asks where the near marker is once the far marker moves.
After a misconception, the teacher asks the learner to follow that
marker before showing the worked explanation. A second question asks
what can travel through an empty gap with the same source. The optional
cup-phone worksheet leaves the observation cells blank and asks learners
to consider air around the cups as another path. Testing the cup-phone
setup and comparing real connecting materials remain open.

Run `tools/check-sound-path.py` to check all twelve snapshots, keyboard
navigation, the blank A4 and Letter records and the misconception and
revision routes with all eight teachers. These checks passed in the
main classroom and in both offline downloads. The model left the review
schedule unchanged. In the main classroom,
`SOUND_PATH_ORCA=1 bash tools/check-orca.sh` checked that Orca announced
the final air snapshot and Maya's setup question. The test captured the
speech output as text with audio disabled.

On loopback, Chromium sent two synthetic microphone clips through local
transcription. Both drafts matched the intended replies and needed no
edits. Review and **Add to reply** left the teacher's turn unchanged.
Only **Ask** sent the misconception and then the correction. Anika read
both authored replies through the local speech service. These checks
used synthetic speech and did not test a physical microphone or natural
learner speech.

## Repeating the cart investigation

In California Grade 4, open **Compare two runs of the same cart** and
choose **Investigate together** in the teacher view. **Compare repeated
cart runs** is also available from the course page after the learner
answers the question and its method check.

The offline model shows invented distances for one cart and one target
block. Learners can show three runs for each of the slow, medium and fast
arrivals and compare them on a smooth or rough surface. On smooth, the
slow slides are 4, 6 and 5 inches and the fast slides are 10, 9 and 11
inches. Comparing the longest slow slide with the shortest fast slide
uses the variation in the runs. The teacher then asks what can be
inferred when the surface under the block switches after the slow runs.
The resulting distances alone cannot isolate the effect of speed.

The [California standard](https://www2.cde.ca.gov/cacs/id/web/29030)
calls for evidence linking speed and energy qualitatively. The activity
uses the block's slide as an observable effect. The optional **Record
three cart arrivals** practical and workbook leave all nine observation
cells blank so learners can collect their own data. A classroom test
with real toys still needs to verify the physical setup.

Run `tools/check-cart-runs.py` against the classroom or either extracted
archive. The check uses keyboard controls, verifies the live-region
text for the three surface setups, inspects the blank A4 and
Letter workbooks, and submits synthetic misconceptions and revisions
with all eight teachers. The experiment leaves the review schedule
unchanged. It checks authored behavior and does not measure learning.

`CART_RUNS_ORCA=1 bash tools/check-orca.sh` checked the main classroom
with Orca. It announced all nine smooth-surface readings after the
keyboard selection, then read Maya's prompt to compare the shortest
fast slide with the longest slow slide. The test captured the speech
text with audio output disabled.

With Qwen2.5 1.5B running on loopback, seven scripted investigation
turns used the authored lesson and an independent tire question reached
the model. Its answer made an unsupported connection between water on
the tire and loss of air pressure. This was a routing check. The
open-ended model still needs teaching-quality evaluation.

The [Android rehearsal](android/primary-science-75aaba6.md) covers a
lesson in each route, including a scheduled review date and saved
workbooks from the system picker.

[Open questions and follow-ups](primary-science-inquiries.md) records the
local model comparison, the added written explanations and the spoken
confirmation checks.

[Predict and explain](primary-physical-predictions.md) records the
prediction, evidence and smaller-example paths across the six lessons.
