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
