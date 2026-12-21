# Primary data and graphs

**England Year 4** reads, interprets and draws time graphs of temperatures. Learners locate readings by time, compare changes across intervals, and label estimates between measurements. The lesson includes the values in a table and keyboard controls that trace each reading on the graph. [Course guide](../subjects/mathematics.md#course-ks2-track-temperatures-at-a-weather-shelter) · [England Year 4 mathematics programme](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study#year-4-programme-of-study)

**California Grade 3** represents supply-swap data with a picture-graph key and draws scaled bars using a common zero and equal intervals. In the two-step comparison, learners combine two categories before finding how many more are in a third. The drawings can be made on paper, and the workbook provides a table for planning them. [Course guide](../subjects/mathematics.md#course-ks2-count-and-compare-a-school-supply-swap) · [California 3.MD.3](https://www2.cde.ca.gov/cacs/id/web/353)

Both courses provide three distinct scheduled review questions per lesson, with separate clues for the two incorrect choices. Each lesson has its own narration and eight authored teacher approaches in the selected curriculum’s accent.

## Course-wide observation cards

Use the [independent pilot](primary-data-pilot.md) to evaluate one lesson with three forms that keep the task structure consistent. These earlier cards cover the skills of the whole course.

Give the learner a single card before the course, a different card immediately afterwards and the remaining card about seven days later. Rotate the sequences A–B–C, B–C–A and C–A–B across learners. Use only the assigned curriculum. Give the learner squared paper, a pencil and a ruler, or let them describe the locations and lengths aloud. Use the same access arrangements each time. Keep the classroom closed during the card and set the observer key aside. Obtain the responsible adult’s permission and the learner’s agreement. The learner can stop at any time.

| Card | England Year 4 | California Grade 3 |
| --- | --- | --- |
| A | A hall is 8 degrees at minute 0, 11 at minute 10 and 17 at minute 20. Draw or describe the graph. Which ten-minute interval had the larger rise? What could you say about the temperature at minute 15? | A swap has 6 science books, 18 adventure books and 9 picture books. Use a key of three books per square and draw or describe the graph. How many more adventure books are there than science and picture books together? |
| B | A storage room is 7 degrees at minute 0, 13 at minute 10 and 15 at minute 20. Draw or describe the graph. Which ten-minute interval had the larger rise? What could you say about the temperature at minute 5? | A drive collects 24 coats, 8 scarves and 12 hats. Use a bar graph with a zero start and steps of four items. Draw or describe the graph. How many more coats are there than scarves and hats together? |
| C | An outdoor shelter is 9 degrees at minute 0, 10 at minute 10 and 15 at minute 20. Draw or describe the graph. Which ten-minute interval had the larger rise? What could you say about the temperature at minute 15? | A craft table has 25 pieces of card, 10 ribbons and 5 sheets of stickers. Use a key of five items per square and draw or describe the graph. How many more pieces of card are there than ribbons and sticker sheets together? |

### Observer key

- **England.** Check axes with consistent spacing and labelled units, correct recorded positions, and a comparison of both changes. A is the second interval, with rises of 3 and 6 degrees. B is the first, with rises of 6 and 2. C is the second, with rises of 1 and 5. A learner may estimate an intermediate temperature from a straight join, but should identify it as an estimate because no reading was taken then. Accept descriptions of an estimate without demanding an exact number.
- **California.** Check that the key applies to every mark and that categories are separate. A uses two, six and three symbols, with a difference of three books. B reaches 24, 8 and 12 from the same zero, with a difference of four items. C uses five, two and one symbols, with a difference of ten items. Ask for the two combined categories and the comparison operation. Accept either subtraction or counting up to find the gap.

Record the representation, comparison and explanation separately. Capture the first independent attempt before offering hints. Record any content support, answer exposure, mistaken correction, access barrier or practice between visits. Record the actual interval for the later visit and any missed visit. Use local session codes and keep names, raw work and recordings out of observation files. These are proposed cards. Their relative difficulty and learner outcomes still need independent checking.

## Rehearsal

Both downloads passed all six offline keyboard journeys in Chromium at 320 CSS pixels. The checks traced the England time graphs, verified the picture keys and bar scales in California, played all eight teacher approaches per lesson, and checked both workbook sections for separation of working pages and answers. Each download passed six delayed-review prompts on each of simulated days 1, 4 and 11. Orca announced both axis labels and values for the first traced temperature. Chromium exposed the California bar graph as a named table with a header and count for each category.

Both downloads also passed the six activities with simulated touch in Linux WebKit using iPhone 15 portrait and landscape, iPad Mini portrait and iPad Pro 11 landscape profiles, and in Chromium using an 800 × 1280 Android tablet profile. The checks traced a temperature reading, checked the scaled picture and bar graphs, and started Robin’s recorded follow-up before returning to the original question in each curriculum. Run `python3 tools/check-mobile-media.py PATH_TO_EXTRACTED_HTML --primary-data`. Physical Safari, VoiceOver and Android tablet checks remain open.

The packaged local speech system transcribed two synthetic microphone questions. Robin coached the estimate in England and Maya coached the picture-graph key in California. Both ran through transcript confirmation and a separate **Ask**, with no model request. All 54 new MP3s decoded as non-silent, and the 2,178 previously bundled MP3s matched byte for byte. All 249 Node tests passed. Physical listening and independent educator and learner sessions remain pending for these courses.

| Browser download | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `0298c996f914d6bce7aad802aa2b31395ffff1b0ca356318d2be14d65a8dfa99` |
| `Spoken-Classroom.zip` | `de43927fcec1e315ffa6a79e3ff315ad8acdd5e9367ace2a64b95f6d0c9289bb` |

## Announcing a traced reading

At `c9adf6c`, Orca said the coordinates and axis labels when the trace button received focus. Pressing Enter announced the pressed state and left the updated reading unannounced. At `c47dfcd`, the reading is a status update. In both rebuilt downloads, Orca announced the 20-minute, 15°C reading and the 40-minute, 20°C reading after Enter. The lesson graph and teacher board each kept focus on the selected trace button and exposed its pressed state.

At `681073b`, TalkBack requested the updated reading after announcing the button in the installed 16 KB Android classroom. Orca repeated both graph checks in each download. [Traced readings with TalkBack](android/graph-announcement-681073b.md)

The offline checks also passed the six keyboard lesson routes with all eight teacher approaches, both workbook sections, and the simulated Android tablet touch route. Both downloads reproduced byte for byte and retained all 2,232 recordings. All 249 Node tests passed. Run `TIME_GRAPH_ORCA=1 bash tools/check-orca.sh PATH_TO_EXTRACTED_HTML`. The [installed Android rehearsal](android/primary-data-c9adf6c.md) predates the status update. Android TalkBack and iOS VoiceOver still need device verification.

| Browser download at `c47dfcd` | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `6890f1bd824a41594242c6dab9989cdee3f8f4787e9a14aa61d90e140be48a21` |
| `Spoken-Classroom.zip` | `20a965d9d9b06e598b3222ed6fe6faf0bfe24bfd935d0690cac4382a23211677` |

## Written and spoken reasoning in delayed review

At `2901e0b`, all 18 review questions accept additional ways to explain an idea. In England’s time-graph reviews the follow-up distinguishes a recorded point from a value estimated between readings. In California’s reviews the questions check whether learners apply a key to every symbol, read a scale from zero, and combine the named categories before comparing. The follow-up asks the learner to check their method before showing a worked explanation.

The earlier build did not recognise any of 72 newly authored phrasings. The updated matcher recognised 36 sound reasons and 36 misconceptions. It left all 504 variations containing tentative, conflicting, negated or question-shaped wording ungraded. These are synthetic cases used to check specific authored responses.

Both downloaded classrooms exercised all 18 supported reviews with network access disabled. Tentative reasons kept the worked explanation hidden and left the review date as it was. Comparing reasons and returning to writing preserved the draft and the choice order. A recognised misconception brought the next variant forward to tomorrow. Correcting it kept that scheduling decision, and the reloaded review showed the fresh question with an empty draft. Run `python3 tools/check-science-review-cycle.py --primary-data --page PATH_TO_EXTRACTED_HTML`. The [current Android rehearsal](android/graph-reviews-2901e0b.md) records the installed test separately.

The packaged loopback classroom transcribed Robin’s synthetic British-English misconception about the joining line and Maya’s synthetic American-English explanation of the picture key. Confirming the transcript copied it into the reason field. The schedule changed only after **Check my reason**. Robin’s example prompted a check and set the next variant for tomorrow. Maya’s example advanced a seven-day interval to fourteen days. Only the local transcription endpoint received the recorded speech. Physical microphone use and independent learner results remain open.

All 249 Node tests passed. Both downloads reproduced byte for byte and retained all 2,232 recordings.

| Browser download at `2901e0b` | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `205669e6f82a8e5be527a553c59b5511c7c3b0a66384688fb65b997868bd44f1` |
| `Spoken-Classroom.zip` | `1e7430c8ab2a4086348b9b58a76014d1dc580a23777cdfe658026701913f6214` |
