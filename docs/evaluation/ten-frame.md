# Make ten and use it · 16 December 2026

At 29d899a the three shared KS1 lessons had written tasks and worked answers. None had interactive counters, a method check, a fresh transfer question or scheduled review. The original notebook key remains `ks1/Mathematics`. Each frame starts afresh when the lesson opens. Moving counters and checking the frame leave the review schedule alone.

The teacher asks for a method and a reason, then changes the problem. For example, a learner who counts the spaces on the first rail needs to think about which birds are still waiting. The review set uses nine further situations. The catalogue now lists 105 lessons with written review and six with picture review. 663 still lack scheduled review. Regional alignments remain at 72.

## Local checks

- `node --test` passed 175 tests including independent arithmetic checks for the six teacher prompts and nine review problems.
- `tools/check-number-reasoning.py` passed 1,518 scripted paths over 66 prompts distributed across eight teachers. `tools/check-number-words.py` checked 132 choices and 99 review cards. These use scripted text and simulated speech.
- `tools/check-reviews.py` exercised 111 scheduled questions across three variants and seven response paths using synthetic schedules.
- `python3 tools/spoken_package.py --both --check` verified 895 spoken and 850 offline archive entries. `tools/check-ten-frame.py --page PATH` passed on the generated page and both extracted HTML files in offline Chromium at 320 CSS pixels. It checks keyboard actions, count limits, reset, hidden answers, simulated device speech and unchanged scheduling.
- `FRAME_ORCA=1 bash tools/check-orca.sh` used isolated Chromium and Orca. Direct scripted focus initially left the browse cursor elsewhere. Selecting the second lesson and tabbing from its heading produced seven matching speech log entries for adding four counters, undoing one, resetting and checking. Audio was disabled.

No learner outcomes were measured. The next evaluation should check whether children can explain the split away from the frame and solve a later question independently. Physical speech and Android checks for this revision remain open. The Android rehearsal at 6c0c09b predates these changes.

## Follow-up questions and answer order · 16 December 2026

Compared the HTML at 9f86412 with the revised classroom using
`tools/check-frame-dialogue.py` and the same authored cases. Use
`--baseline --page PATH` for the old page. Each of six prompts was tried
with an answer plus a reason and with the reason submitted separately.

| Offline Chromium observation | 9f86412 | Revised |
| --- | ---: | ---: |
| Accepted additional valid reasons | 0/48 | 48/48 |
| Responded to additional misconceptions with the intended probe | 0/24 | 24/24 |
| Responded to a question with the intended clue | 0/38 | 38/38 |
| Gave the next scaffold | 0/38 | 38/38 |
| Disclosed the worked answer on those follow-ups | 38/38 | 0/38 |
| Correct answer first under two controlled random draws per prompt | 12/12 | 6/12 |

The baseline used “Why?” for every follow-up. The revised test additionally
uses the suggested question and second prompt buttons on 12 paths. Both
extracted archives passed. These are exact, authored phrases with number
and equation normalisation. Novel wording may still prompt a comparison.
The figures measure responses to these scripts, not understanding by a child.

The wider number check ran 1,650 paths distributed across eight teachers,
including “Why?” followed by an explicit “Show the working” at both the
answer and reasoning stages on all 66 prompts. Order stays stable on retries.
The 176 Node tests include an arithmetic and answer-cue check on the authored
dialogue. Both ZIP inventories were reverified.

With a local speech server, `tools/check-frame-mic.py --port PORT` ran
two synthetic Chromium microphone trials. Daniel’s question was transcribed
as “Why not 6?” and Robin’s reason as “4 because 6 plus 4 is 10.”
Neither the draft nor accepting its words submitted the response. Ask produced
the intended clue or worked feedback. This exercised local synthesis and
recognition with generated audio. Child speech, ambient noise, hardware
microphones and physical Android devices remain untested for these changes.

## Checking a learner’s own calculation · 16 December 2026

The six live questions and nine delayed questions now have explicit groups
of counters. For example, four empty spaces and six eggs fill ten places.
The checker can link `10 = 4 + 6` and `10 − 6 = 4` to that problem.
`2 + 2 = 4` balances but leaves the connection unexplained. `4 + 6 = 11`
calls for checking the two sides. A learner who offers an equation first
still chooses an answer before moving on.

`tools/check-counting-equations.py` runs in offline Chromium at 320 CSS pixels.
Use `--baseline --page PATH` with the HTML from 4cb72d1 for comparison.
Each live problem runs with the reason alongside the answer and separately.
Each review runs with “Let me explain” enabled. This gives 21 paths per case.

| Observation | 4cb72d1 | Revised classroom |
| --- | ---: | ---: |
| Reversed equality accepted with a matching answer | 0/21 | 21/21 |
| Unequal sides received an arithmetic clue | 0/21 | 21/21 |
| True but unrelated equation received a prompt to connect the groups | 0/21 | 21/21 |
| Premature worked confirmations across incorrect, unrelated, tentative and question cases | 0/84 | 0/84 |

All 42 revisions retained a one-day interval. All six calculation-first trials
waited for the learner’s choice. Both extracted browser archives passed the
same checks. The wider run passed 177 Node tests, 1,650 teacher paths and
the three variants of 111 written reviews. Schedules were simulated.

The parser handles one whole-number equality with values up to twenty.
The three total-finding review cards also accept splitting one original
addend into two positive parts. Other true methods may need an explanation
in words. Equality alone cannot establish that a learner understands why
a method works. No learner outcome has been measured.

The local speech check used four synthetic Chromium microphone inputs.
Maya’s “10 equals 4 plus 6” and Anika’s “4 plus 6 equals 11” both received
a neutral preview before confirmation and Ask. The first test run assumed
a schedule existed with review off and failed when it found none. The
revised test checks the default off state, enables review only for Anika’s
trial, then checks that correcting the slip keeps the one-day interval.
All four trials passed. No physical microphone or child speech was used.
