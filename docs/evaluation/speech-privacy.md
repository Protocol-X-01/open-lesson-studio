# Spoken drafts and notebook changes

## Retrying a recording

On `c3d2211`, a learner could record a teacher question, choose **Try
again**, and then see the first transcript after the next attempt failed.
This happened both after a microphone permission denial and when the
local service returned no words. The transcript looked ready to use even
though the second attempt had produced nothing.

The visible draft now clears when the learner starts a retry. Cancelling
leaves any text already added to the lesson or teacher field available
to edit.

## Local checks

Run `python3 tools/check-speech-privacy.py`. The browser fixture uses a
simulated loopback origin and synthetic data. It holds responses past
the point a browser would normally abort the fetch, so it can check that
late completions stay out of the next lesson.

- A notebook switch while microphone permission is pending closes the
  dialog. If the stream arrives afterward, its tracks stop immediately.
- Forgetting the notebook from another tab aborts pending transcription.
  A late result cannot reopen the dialog or enter the next learner's
  text field. A new recording still works and requires confirmation.
- Discarding work aborts a pending read-aloud request. A delayed failure
  cannot activate the offline device voice afterward. An active device
  voice is also cancelled, and a delayed completion cannot read the next
  sentence from the former lesson.
- A separate loopback HTTP test disconnects during transcription,
  verifies cancellation of the speech worker and confirms that a new
  worker accepts the next request. The worker in that test uses synthetic
  responses.

Both offline archives passed the browser race checks. The notebook
privacy and back-forward navigation suites also passed. A run with the
real installed local recogniser and generated speech still required
**Add to reply** and **Ask** as separate steps. These checks cover the
tested browser and worker paths. Physical microphones, Android and
independent child privacy review remain open.

## Keep suggested edits matched to the current draft

When a learner changes a recognised question, a suggested correction now follows the current words. Editing “What does the volume call a measure?” into a different question hides the previous column suggestion. Restoring the original words brings the suggestion back. Applying it edits the draft, and **Restore my draft** undoes the edit. The teacher waits for **Add to reply** and then **Ask**. Returning from the answer keeps the original method choices and review schedule.

The stale suggestion was reproduced with the preceding spoken archive. In the rebuilt spoken archive, synthetic Kokoro speech through Chromium and the packaged local Whisper recogniser exercised the edit, undo, confirmation and Ask sequence. All three table questions reached the written teacher without model requests. Both rebuilt archives passed the simulated speech privacy race checks and six offline maths keyboard journeys. All 209 Node tests passed. This run used a synthetic microphone input and does not establish performance on children's speech or physical devices. [Edited transcript](spoken-draft-edit.jsonl)

The offline ZIP SHA-256 is `b8a6f78830f6832ee231a0d234fd53730f6e94b7e9cce57fd22a119ecd65079e`. The spoken ZIP SHA-256 is `a8795c1b5dac54b0e239d295a1e8fe7352bd0896d6a1eaa5cc5cdce461e1a0d9`.

## Local request boundaries and recorded playback

Tutoring, reading-discussion help, translation and service availability checks now explicitly require a direct response from the classroom server. They use the same browser redirect policy as the existing speech and review-topic requests. Browser checks verified those request settings as well as opt-in reading help, explicit context, cancellation and notebook changes. The exercises used synthetic questions and a loopback model fixture. [Optional local AI setup](../setup.md)

The spoken server now serves the packaged British-English guided clips and teacher comparison clips. An HTTP check compared all 1,364 recordings with the files in the extracted spoken download, including 72 British guided recordings and 376 comparison tracks. Chromium played a British guided recording and finished both teacher clips in one comparison per curriculum. That playback only requested assets from the local classroom. Both archive checks and all 218 Node tests passed. Human listening, physical microphones and Android testing of this revision remain open.
