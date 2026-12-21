# Independent primary geometry pilot

Use one lesson and three unseen cards to check what the learner can explain before teaching, on a new problem immediately after the lesson, and about seven days later. Use the [observer key](primary-geometry-observer-key.md) and keep it out of the learner’s view. Secure the responsible adult’s permission and the learner’s agreement before recording observations. The learner can stop at any time.

## Choose a route

| Course | Classroom path | Route in the observation sheet | Cards A, B, C |
| --- | --- | --- | --- |
| England Year 4 | Maths → Design a puppet theatre → Compare the puppet hinges | `hinges` | England pages 1–3 |
| England Year 4 | Maths → Design a puppet theatre → Sort the stage tiles | `tiles` | England pages 4–6 |
| England Year 4 | Maths → Design a puppet theatre → Mirror a costume pattern, including Build a mirror pattern | `reflection` | England pages 7–9 |
| California Grade 4 | Mathematics → Plan a robot’s turns → Measure a turn in degrees | `sectors` | California pages 1–3 |
| California Grade 4 | Mathematics → Plan a robot’s turns → Read the correct protractor scale, including Align a protractor | `protractor` | California pages 4–6 |
| California Grade 4 | Mathematics → Plan a robot’s turns → Find the missing part of a turn | `adjacent` | California pages 7–9 |

Use a fresh slot within each route for each assignment, cycling through slots 1, 2 and 3 with card order ABC, BCA and CAB respectively. Each learner sees one card per visit. Print at actual size in the regional paper format (A4 for England and Letter for California). Set out a semicircular protractor for the California measurement route and check that the learner can see or feel the start and measure rays. Refer to the key for accessible materials. The adult may read the prompt aloud or transcribe the learner’s explanation verbatim during the session, then record only its score. Use the same access arrangement at each visit where possible.

Generate the two regional packs with ReportLab installed and a new output directory.

```sh
python3 tools/make-geometry-pilot-cards.py /path/to/new-card-directory
```

## Run the three checks

1. **Before.** Present the assigned card before opening the classroom. Ask for a choice, measure or drawing and how the learner checked it. Capture the first answer and explanation before any help.
2. **Immediate.** Open the assigned lesson from the extracted offline archive. Let the learner choose a teacher and use the diagram, worked example, available audio and lesson activity as needed. If they ask the teacher to check an uncertain answer, observe whether it leaves the decision with the learner and prompts reasoning. Close the classroom and present the assigned new card under the same conditions as the baseline.
3. **Delayed.** Aim for seven days after the lesson. Before reopening the classroom or doing any review, present the third card. Record actual elapsed days and whether the learner practised the same skill between visits. If the visit does not happen, record it as missed.

Use open invitations to explain or show working. If an adult or the teacher supplies a mathematical clue, capture the independent attempt first and flag support using the key. Record any answer exposure, incorrect correction, or barrier to accessing the task. When the learner asks for help or wants to stop, respect that choice and record what happened. After the final card, offer to discuss the reasoning and the classroom experience. Keep any adult-only test of optional model or voice interaction out of the transfer scores.

## Record and review

Use classroom source revision `abfc0f90eaf79975ba26334da3c6d0ba17862509` for this rehearsal. Verify the archive you extract against its SHA-256 digest.

| Archive | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `a51456b6e3e4bf1830d77b47710478ea60a0b42a25bcc2639d07a77cf982931a` |
| `Spoken-Classroom.zip` | `2fcee014aa8f04fb730c2405466b9b990367ac71e14abe78a15b921951425394` |

Copy the [observation sheet](teacher-comparison-observations.csv) to a private folder. Use a random session code and one row per phase. Enter only codes, scores and flags. Keep names, contact information, recordings, transcripts and learner work out of the file. Keep the raw sheet private.

```sh
python3 tools/summarize-teacher-comparison.py --protocol geometry /path/to/private-observations.csv
```

Read counts of independent claims with justified reasoning alongside prompted work, practice between visits and missed visits. Treat difficult forms and access barriers as reasons to examine the task. This small pilot can surface teaching and access issues. It cannot establish lesson effectiveness. Independent participation and physical device playback remain pending.
