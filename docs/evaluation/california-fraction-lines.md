# California Grade 3 fraction number lines

**Mark a park trail** adds three related lessons. Learners partition the interval from zero to one, locate a fraction by counting equal steps from zero, and check whether two fraction names land at the same point. The coverage map records the remaining independent drawing and explanation work. [California Grade 3 coverage](../coverage.md#us--california--mathematics--mark-a-park-trail)

The number line shows equally spaced ticks and offers keyboard-operable **Trace to** buttons. The table underneath records the same ticks with row headers. The teacher can show the same line and ask a learner to justify a method before explaining the answer. Common errors lead to a clue and a second approach. All eight teachers have recorded comparison prompts. Maya narrates the three lessons in American English.

The two browser ZIPs passed a Chromium check at 320 CSS pixels with networking disabled. In both ZIPs, the check measured equal tick spacing, verified the table and touch-target heights, operated the trace controls with Enter, played the three lesson recordings, and used the regular classroom controls to ask a question, request another approach, and give a reason. With review enabled, the completed reasoning scheduled only the lesson being practiced. All 27 recordings decoded to non-silent audio and matched the course media index.

In both ZIPs, the automated review check saved a fixture notebook and reloaded the classroom on several simulated local dates. The three lessons each offered a fresh question on days 1, 4 and 11, withheld review on day 3, and moved to a 14-day interval after the third reasoned response. The fixture seeded practice history to exercise scheduling, persistence and review feedback. Independent learner outcomes and physical-device behavior on this revision remain open. [Learner cards and observer key](california-fraction-lines-pilot.md)

## Screen reader and reflow checks

Orca 51.2 with Chromium 156 requested speech for all three trace buttons and their updated distances after Enter. In the same classroom visit it requested the comparison for 3/6 and 4/8, then the open-ended hint after a second question. Both downloads passed offline. The browser also exposed the number-line table and marker cells. Run `FRACTION_LINES_ORCA=1 bash tools/check-orca.sh PATH_TO_EXTRACTED_HTML` with the screen reader test dependencies. This test uses a private display and checks Orca’s speech requests with audio muted. [Screen reader test dependencies](accessibility.md#screen-reader)

In both downloads from classroom revision `be4963e`, the labelled ticks fit without overlapping at 320 CSS pixels and at 200% CSS zoom in a 640-pixel viewport. An axe-core 4.14.1 scan of the three diagrams and the teacher’s hint found zero violations in the applicable WCAG 2.x A and AA rules it ran in those states. TalkBack, VoiceOver and physical touch behavior for this lesson sequence still need device checks.

Both extracted downloads passed touch tracing, all three recordings and the teacher’s hint in Linux WebKit with iPhone 15 portrait and landscape, iPad Mini portrait and iPad Pro 11 landscape profiles, and in Chromium with an 800 × 1280 Android tablet viewport. Run `python3 tools/check-mobile-media.py PATH_TO_EXTRACTED_HTML --fraction-lines` with Playwright WebKit and Chromium. These are browser tests with simulated touch and layout. Safari on physical iPhones and iPads still needs testing.

The Android rehearsal exposed a dark number line on the teacher’s green board. The browser regression test reproduced contrast as low as 1.38:1 after tracing a marker. The board now uses its light foreground for the line and labels, with thicker ticks and underlined labels for traced steps. The measured minimum on the board is 8.45:1. [Android rehearsal](android/fraction-lines-30a11ce.md)

## Local tutor replay

Sixteen synthetic questions were replayed through the spoken classroom API using local Qwen 2.5 1.5B Q4_K_M. The `ac56370` run returned three generic fallback hints and five generic self-check prompts in place of direct fraction comparisons. On a question about halves of 8-inch and 12-inch strips, the model gave the correct measurements and then incorrectly said one strip was half the length of the other. [Ollama runtime](https://github.com/ollama/ollama/releases/tag/v0.34.0) · [llama.cpp CPU runner](https://github.com/ggml-org/llama.cpp/releases/tag/b13304)

After the changes, 14 fraction questions in the original set used written coaching and the two creative questions still reached the model. A further six questions introduced after implementation tested spoken-style fraction names, a common partition, halves of odd measured lengths, an explicit request to withhold the answer, and an unrelated use of the word “line.” The five fraction questions used written coaching and the unrelated question reached the model.

The written checks compare supported Grade 3 fractions on the same whole, give a separate explanation for measured halves of two strips, and leave requested hints open for the learner to complete. Both extracted ZIPs also passed the offline comparison and hint check with the existing review schedule preserved. This replay measures the behavior of the sampled routes. Educator and learner evaluation remains open.
