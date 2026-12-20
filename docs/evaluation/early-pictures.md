# Early science picture turns · 15 December 2026

Open [Point and play](../spoken-lessons.md#point-and-play) in either early science course. A grown-up can follow the child's gaze, point with them or do the tapping. The classroom responds only to button presses. The two scenes share a prompt and reverse the position of the matching choice. A learner could alternate sides, so a match alone gives no evidence of understanding.

| Activity | What changes | Question for a grown-up to explore afterwards |
| --- | --- | --- |
| Stream | Tray tilt and drop location | Where did any drops stay behind in our tray? |
| Leaf | Where the highlighted vein leads | Can you find a little branch on a real leaf? |
| Cloud | Order of two views | What did you notice outside, even if the sky was clear? |
| Shadow | Round or triangular card | Can we make the dark patch disappear? |
| Ramp | Lower end and resting place of the ball | What if we turn our ramp around? |
| Hum | A continuous line or a gap | Can we open our hands while humming and close them during the pause? |

## Local checks

- All 111 Node tests passed. The media inventory retained all previous entries and added 144 Kokoro recordings linked to the teacher, activity and line. The catalogue check verified 1,535 links.
- The [offline browser check](../../tools/check-early-pictures.py) passed on the built page and the HTML extracted from each verified archive. Both copies matched the built HTML byte for byte. The offline archive contained 844 files and the spoken classroom contained 889.
- Chromium at 320 × 640 with reduced motion and network disabled exercised 12 keyboard turns, a mismatch, a retry, explanation and scene change on each. Axe reported no violations in the picture section after hints or explanations under the selected WCAG A and AA tags.
- Each run decoded 144 distinct clips with signal present. For one activity per teacher, the check compared the actual audio passed for decoding with the embedded question, hint, explanation and next question. It exercised quiet play and switching lessons.

Run from the repository root with Python Playwright and Chromium installed. Supply a local copy of axe-core to include the accessibility scan.

```sh
node --test test.mjs ./*.test.mjs
node tools/media-index.mjs
python3 tools/spoken_package.py --both --check
python3 tools/check-early-pictures.py --page index.html --axe /path/to/axe.min.js
```

These are guided activities. They award no mastery, add no delayed review and leave the standards coverage totals unchanged. Listening quality, child comprehension, screen reader use and physical Android behaviour still need review. Older Android rehearsal evidence predates this change. Rights and child privacy reviews remain open.

## Hearing the starting evidence · 15 December 2026

The earlier keyboard and axe checks missed a problem on 9b395ed. In Chromium, Orca read the water question and the Left and Right buttons. The group description went unheard. The first reference to the slope came after a correct answer. Moving to the other picture repeated the question and skipped the new evidence.

**Describe the start** now comes before the choices. Its accessible description gives the starting positions, shape or pattern. The question labels the surrounding group. The next turn focuses the description control. The control can play a teacher recording on demand without enabling automatic feedback. After the ball or water moves, the drawing describes the result and the button can still replay the starting evidence.

### Reproduction and scope

- The built page and both verified archive pages shared SHA-256 `83e57d6749b5270a551637ab85132fc4519c2d0c9319811b7adead1be69d4f83`. The built page was 21,712,424 bytes. All 111 Node tests passed. The inventory added 96 clips and preserved the previous entries.
- The offline browser test above ran on all three copies with axe. Each run decoded 240 distinct picture clips, checked the twelve keyboard turns and compared playback bytes across eight teacher sequences. The sequence now includes both descriptions and replay after a hint and a completed turn.
- The [local transcription check](../../tools/check-picture-recordings.py) uses FFmpeg to decode mono 16 kHz PCM and faster-whisper-tiny on CPU. Direct file decoding failed on this machine because PyAV rejected a metadata argument. The check now supplies the decoded samples. It never gives the script to the recogniser.
- Of [96 recorded descriptions](scene-voices.jsonl), 84 matched after lowercasing and ignoring punctuation. Four water descriptions gave “tree” for “tray” (Maya in both scenes, Daniel and Alex in the first). Six joined “flat card” into one word. Two differed on plurals in the hum activity. The transcriptions preserved the direction and height words. Prioritise the four tray clips for independent listening. Transcription alone cannot distinguish unclear narration from recognition errors.

```sh
PICTURE_ORCA=1 PYTHON=/path/to/playwright/python bash tools/check-orca.sh /path/to/Open-Lesson-Studio.html
.lesson-speech/venv/bin/python tools/check-picture-recordings.py
```

The first combined run ended during the shadow lesson when the separate transcription job failed. The standalone run on the extracted offline page passed [78 ordered speech checks](early-orca.txt). Playwright selected each activity and focused Listen. Synthetic keys then moved through each question, both starting descriptions, mismatches, retries and explanations. The harness inspected Orca output in an isolated session with host audio disabled. This confirms the order of the logged announcements. Real listening, independent use and Android TalkBack still need evaluation.

### Android follow-up

The [TalkBack comparison](android/README.md#early-picture-descriptions--15-december-2026) supersedes the earlier group description and 78-check count. The question and starting evidence now form one accessible description. The updated Orca run required 66 ordered announcements across all twelve scenes. The separate Android test covered both turns of the water activity with synthetic key input and a silent test engine.

### Discussing the active scene

In offline Chromium, we opened each activity with the course discussion button and submitted one short question followed by “why?”. On e96b711 all six follow-ups repeated the grown-up instructions exactly. The [before and after text](picture-dialogue.json) includes the questions and responses. On the updated page all six gave a second explanation or comparison. These are fixed probes used during development. They test the authored teaching sequence and do not measure general model accuracy or learner understanding.

The picture activity and teacher now share the current drawing and attempt count until the lesson changes. The teacher can give a clue, offer a different comparison after two mismatches, discuss a common misconception or invite a real observation. A recognisable topic outside the picture can still use the general tutor. The options and teacher controls work without a model. Unrecognised free wording can still produce a generic response.

The built page and both extracted archives had SHA-256 `f32a510440c672ec029328797207060240cc2096af5642f8c0ad198f5681beee`. Both archives passed the earlier picture check and the [dialogue check](../../tools/check-picture-dialogue.py) at 320 × 640. Each run covered 96 teacher and scene combinations, including negation, preview without selection, a changed second clue, corrected choice, reopening the solved scene and an unchanged review schedule. A separate keyboard path returned focus to the picture button and a calculation reached the ordinary tutor. Axe scanned the stage on a water retry. All 111 Node tests passed.

Run the browser test with Playwright, Chromium and a local axe-core script. For the second command, start the local voice classroom on loopback and supply its port.

```sh
python3 tools/check-picture-dialogue.py --page index.html --axe /path/to/axe.min.js
python3 tools/check-picture-voice.py --port "$PORT"
```

The [synthetic microphone run](picture-voice.jsonl) used two phrases across the eight voices. All eight transcripts matched their intended request or choice. Editing and restoring the draft preserved the original picture. Add to reply only filled the field. Ask applied the action. No tutor model POST or review update occurred. These generated samples do not establish performance for children or real microphones. The previous TalkBack and Orca results predate the new teacher dialogue and both need repeating for this path.

### A choice with a reason · 15 December 2026

For each of the twelve scenes we gave the teacher the matching choice three times. The first reason described supporting evidence, the second contradicted the picture or the physical idea and the third was “I like it”. The [36 paired responses](picture-reason-comparison.json) show the baseline e451484 and the updated offline page. “Matched” means the activity marked the picture as solved.

| Observation | Before | After |
| --- | ---: | ---: |
| Scenes with distinct replies to all three reasons | 0/12 | 12/12 |
| Matching choice and supporting reason solved the picture | 0/12 | 12/12 |
| Contradiction solved the picture | 0/12 | 0/12 |
| Preference alone solved the picture | 0/12 | 0/12 |

The teacher acknowledges the observed feature, suggests checking a conflicting observation or asks for evidence. The learner can respond to the last prompt with a short reason. Only a choice index and whether a reason was requested are needed for that follow-up. Closing the discussion or changing pictures drops the pending choice. An already matched picture stays matched if a later reason needs correction. The teacher addresses the conflict without repeating the success message. A simple tap or choice remains available for children who cannot yet explain.

These are authored examples and deliberately limited English phrase patterns. The results measure response behaviour on development cases. They cannot establish general understanding, mastery or improvement in a child. Valid wording outside the patterns may need clarification. This activity does not award or schedule a review.

Both verified archives contained the same page as the build, SHA-256 `e5618087de04bb37cf0eb5829d7fa50f53f85ab2a3b1611eec4a5cd8a41a3fd9`. The [browser check](../../tools/check-picture-reasons.py) repeated the cases with all eight teachers per archive. It also exercised a wrong choice, negation, conflicting or uncertain answers, a revised reason, feedback after a match and closing or changing pictures. The existing picture, dialogue, playback and selected axe checks passed on both copies. All 112 Node tests passed.

The [synthetic microphone check](picture-reason-voice.jsonl) compared “I choose the right because it is lower” with “I choose the right because it is higher” on the first tray picture. Four local voices read each phrase. All eight matched after case and punctuation normalisation. Switching to Left retained the reason. Restore my draft recovered the transcript. Add to reply did not advance the activity. Only Ask applied the choice and reason. This does not test real children, classroom noise, Android speech or independent accessibility. The last Android package predates these changes.

```sh
python3 tools/check-picture-reasons.py --page index.html
python3 tools/check-picture-reasons.py --measure --page /path/to/older/index.html
python3 tools/check-picture-voice.py --port "$PORT" --reasons
```

## Optional delayed picture review

At 97c41f8 none of the 30 early lessons scheduled a later check. The [coverage map](../coverage.md) now distinguishes six picture activities, 102 lessons with written review and 666 lessons without either. The six use the existing drawings and two orientations. One rotation asks for a choice then evidence, another reverses the order using the other scene, and the third asks a contrasting question before evidence. The checks give practice with familiar pictures. Repetition or guessing can help, so these results cannot establish transfer or mastery.

The [offline browser test](../../tools/check-picture-review.py) exercised 90 routes per build on the local page and both extracted ZIPs. It tested both first choices correct, either step missed, both missed and leaving after a miss. Each miss resets the interval to one day and the card rotates only once. It checked the script passed to a simulated device voice, screen descriptions, and the [320 × 640 layout](early-picture-review.png). A separate sequence used a teacher clue, saved the plan, advanced the browser clock a day, reloaded, selected an answer by keyboard, changed notebooks, returned and removed the saved schedule. These checks used local test profiles.

The [microphone check](../../tools/check-picture-review-mic.py) used a synthetic Maya recording and the real local speech service. Initially “I choose the right” went unmatched. After the change it previewed Right on the tray question and remained unmatched on the Down or Up question. Negated and mixed drafts stayed unavailable for confirmation. Editing to Down and explicitly confirming the second choice advanced the interval. No physical microphone or child was involved. Picture playback still depends on local voice availability or help from a reader. Android, assistive technology and family evaluation remain open for this flow.

Run the offline test with Python Playwright and Chromium. Run the microphone test with `--port 4173` or the actual port of the local voice classroom. The existing written review, teacher scheduling and explanation checks also passed, along with 118 Node tests, the catalogue and media inventory.

### Keyboard access to the drawing during review

At 4c97ec6, starting the water review with Enter moved focus past the drawing. Orca spoke the tray question but omitted which end was lower. The classroom’s own read-aloud script already included this information. Adding an accessible label to the heading alone did not change the Orca output. Placing the description in the heading with a nonbreaking space between sentences resulted in one Orca request containing the scene and question. The read-aloud button and microphone preview use that same text once.

The [42 verified utterances](picture-review-orca.txt) came from Orca’s speech output log on an isolated Linux desktop with Chromium and keyboard input. The test used Maya and one rotation per lesson, including evidence first on the cloud and ball activities. Each activity checked both descriptions and questions, an incorrect option, the hint, the corrected choice, the second choice and the final explanation. The log records synthesis requests. The display had audio disabled. Actual sound, other screen readers, Android and physical learner testing remain open.

Run `PICTURE_REVIEW_ORCA=1 PYTHON="$(command -v python3)" bash tools/check-orca.sh` with the Playwright environment active. The keyboard journey and axe scan at 320 and 1280 pixels also passed for the tray question, retry, evidence and feedback. The 90 offline review paths passed for the built page and each extracted archive, including a check for exactly one scene description in each classroom read-aloud script. All 118 Node tests passed.

## Curriculum and recorded teacher voices · 20 December 2026

Opening early Physics through First sounds & flashcards cleared the California selection. The shared early Science and Physics picture activities now stay under the chosen curriculum. Switching between England and California within an open picture retains the current scene, feedback, selected teacher and unfinished question. The picture and teacher areas update their language tags, and the next recording follows the new curriculum.

The earlier 288 embedded early recordings retain their exact audio and have matching teacher voice tags. The classroom adds 288 offline recordings, 144 for each locale, to provide both accents for every teacher and spoken line. The browser check decodes all 480 picture dialogue clips and checks 16 teacher and locale playback sequences against the selected recording bytes. It also checks both accent versions of Robin’s full lesson narration. [Offline picture check](../../tools/check-early-pictures.py)

Voice metadata and browser playback checks still require human listening and physical Android verification for this revision. [Media review](../media.md#england-and-california-recordings)
