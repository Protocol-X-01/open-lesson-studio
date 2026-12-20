# Robin’s Trace the Beat · 20 December 2026

In the earlier offline classroom, entering “Play rhythm” in Robin’s question box opened an unrelated coaching prompt. Playback started through the button, but finishing returned the drawing to the manual step without a completion message.

Robin now responds to “Play the rhythm” and “Stop rhythm” through Ask. The button and dialogue use the same playback controls. During audio playback, the current beat follows the audio clock, including silent beats. The drawing explains the two ways to trace a pattern and reports when playback finishes or is stopped. The learner’s manual position remains available for continued tracing.

The [Chromium check](../../tools/check-puzzle-board.py) uses a 320-pixel viewport with the network disabled. It checks the tap schedule for both four-beat rounds and the six-beat challenge, verifies that the drawing highlights every beat of the challenge, and checks stop, replay, manual trace, slow audio start and visual fallback. It also verifies that the dialogue commands keep the current question and choices. The test observes scheduled audio and drawing changes. Audible output on a physical Android phone remains to be checked.
