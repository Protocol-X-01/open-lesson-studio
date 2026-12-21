# Check classroom activities with TalkBack

Use a fresh, disposable Pixel 6 emulator named **OLSPictures**, API 36 with 16 KB pages and the English Google APIs image. Keep airplane mode on, Wi-Fi off and all accounts and personal data off the device. Start with no enabled accessibility services or preferred speech engine. Use the [Android rehearsal instructions](../../docs/evaluation/android/README.md) to install the classroom splits. The commands below require Android SDK platform 36, build tools 37.0.0, JDK 21, zip, OpenSSL and Python 3.

The test APK is separate from the classroom and signed with a temporary key. Android marks it test-only. It requests no permissions. It returns silence for English synthesis requests and writes matching sentence identifiers to the emulator log. The phrase list comes from authored classroom activities. It never logs arbitrary utterances. Shared sentences can produce several identifiers. For example, the first sentence in both tray scenes is identical, so a single request matches both. The check requires the two distinct position sentences for the current scene and excludes the other scene's positions. No speech waveform or microphone input is analysed.

From the repository root, set SERIAL to the emulator serial and run the following commands.

```sh
bash tools/talkback-test/install.sh "$SERIAL"
bash tools/talkback-test/reader.sh "$SERIAL" start
```

Finish any first-run TalkBack screens on the emulator. Notifications are unnecessary. Use Tab and Enter to dismiss the permission prompt. Then stop the test reader while navigating to the lesson.

```sh
bash tools/talkback-test/reader.sh "$SERIAL" stop
```

1. In a fresh classroom, choose **Skip for now**, **First sounds & flashcards**, then **Science with water, leaves and clouds**.
2. Scroll to **Point and play** in **Follow a little stream**. Tap **Listen** and wait for the recording to finish. Keep the app in the foreground. Leave the picture unanswered.
3. Run `bash tools/talkback-test/reader.sh "$SERIAL" start`. Wait for TalkBack to start. Tab to **Play quietly** and press Enter. Check that focus returns to **Listen**.
4. Run `python3 tools/talkback-test/check-stream.py "$SERIAL"`. The check sends real Android key events and reads only the test engine's matching IDs. It requires fresh requests for the question and evidence on both turns before attempting a mismatch and correction.
5. Even if the check fails, remove the silent engine using `bash tools/talkback-test/reader.sh "$SERIAL" remove` and shut down the disposable emulator.

A match indicates text requested from the synthesis service. User listening, interruptions, pronunciation, swipe navigation, other WebView versions and physical devices need separate testing.

## Check the first-year measurement changes with TalkBack

Use a fresh disposable emulator named **OLSMeasure1FBF**, with the
`1fbf754` classroom and the same offline settings and test voice.
Leave TalkBack off while saving the selected lesson.

```sh
python3 tools/check-emulator.py --device "$SERIAL" --measurement-model england --stage-measurement-reader
adb -s "$SERIAL" shell am force-stop org.openlessonstudio.classroom
bash tools/talkback-test/reader.sh "$SERIAL" start
adb -s "$SERIAL" shell am start -W -n org.openlessonstudio.classroom/.MainActivity
python3 tools/talkback-test/check-stream.py "$SERIAL" --measurement-model england
```

Decline notifications if prompted. Use `us` to stage and test the
tile model after resetting only the classroom app on the disposable
device with TalkBack off. The check looks for the announced action
button and for both sentences describing the changed setup. Remove the
test voice when finished. Before shutdown, verify that
`enabled_accessibility_services` and `tts_default_synth` are unset.

## Check a teacher comparison with TalkBack

Use the disposable **OLSTeacherVoices** emulator with the classroom bundle installed, airplane mode on and Wi-Fi off. With TalkBack off, save the California tile lesson on a fresh test classroom and restart it with the silent test voice and TalkBack enabled.

```sh
python3 tools/check-emulator.py --device "$SERIAL" --measurement-model us --stage-measurement-reader
adb -s "$SERIAL" shell am force-stop org.openlessonstudio.classroom
bash tools/talkback-test/install.sh "$SERIAL"
bash tools/talkback-test/reader.sh "$SERIAL" start
adb -s "$SERIAL" shell am start -W -n org.openlessonstudio.classroom/.MainActivity
python3 tools/talkback-test/check-stream.py "$SERIAL" --teacher-comparison
bash tools/talkback-test/reader.sh "$SERIAL" remove
```

The check uses Tab and Enter to open the comparison, then verifies that TalkBack requests both named prompts and reads the original activity after return. It logs only fixed phrase identifiers.

## Check upper-secondary chemistry with TalkBack

Use an offline API 36 Pixel 6 emulator named **OLSChemistryReader** with 16 KB pages. Install the [chemistry rehearsal splits](../../docs/evaluation/android/chemistry-d47ecda.md) and then install the silent test voice. Both installation scripts support `BUILD_TOOLS_VERSION=36.0.0`.

With TalkBack off, stage the lesson and save the shared notebook. Cold-launch the classroom after the reader starts. Decline optional TalkBack notifications if prompted.

```sh
python3 tools/check-emulator.py --device "$SERIAL" --upper-chemistry england --stage-chemistry-reader
adb -s "$SERIAL" shell am force-stop org.openlessonstudio.classroom
bash tools/talkback-test/reader.sh "$SERIAL" start
adb -s "$SERIAL" shell am start -W -n org.openlessonstudio.classroom/.MainActivity
python3 tools/talkback-test/check-stream.py "$SERIAL" --chemistry-comparison england
```

The keyboard check verifies requests for the inquiry, both teachers’ named prompts, the original lesson question and both method choices. It explicitly chooses a method and checks for the explanation. Use `us` for California after stopping TalkBack and clearing the classroom’s synthetic data on this emulator. Remove the fixture with `bash tools/talkback-test/reader.sh "$SERIAL" remove`.

## Check the primary investigations with TalkBack

Use a fresh disposable Pixel 6 named **OLSPrimaryA11y**. Install the
[`fde28ad` rehearsal splits](../../docs/evaluation/android/investigations-fde28ad.md)
with the temporary test key, then install the silent test voice. Leave
TalkBack off while selecting and saving the course.

```sh
python3 tools/check-emulator.py --device "$SERIAL" --primary-investigation england --stage-investigation-reader
adb -s "$SERIAL" shell am force-stop org.openlessonstudio.classroom
bash tools/talkback-test/reader.sh "$SERIAL" start
adb -s "$SERIAL" shell am start -W -n org.openlessonstudio.classroom/.MainActivity
python3 tools/talkback-test/check-stream.py "$SERIAL" --primary-investigation england
```

If the Android Accessibility Suite requests notifications, decline and
reopen the classroom with TalkBack already active. The check uses Tab,
Enter, arrow keys and Shift+Tab. It opens the saved lesson, changes
the snapshot or run count, checks the setup and returns to the lesson
question. Avoid Android CLI layout inspection while TalkBack is active.

For California, stop the reader and clear **only the classroom app data
on this disposable emulator** before repeating with `us` in both
commands. The fixture checks the three numeric reading phrases without
retaining raw speech requests. Remove the fixture with
`bash tools/talkback-test/reader.sh "$SERIAL" remove` when finished.

## Check a primary reading with TalkBack

Use a separate empty Pixel 6 emulator named **OLSHunt** with the same offline settings and test-only voice. Install the test splits with `tools/install-emulator.sh`. Install and start the reader as above. Decline the optional notification request if it appears. Keep TalkBack running while opening the classroom. Enabling it mid-lesson after an Android CLI layout inspection did not reliably announce the buttons on the test image.

1. Start the classroom with TalkBack running. Use Tab and Enter to skip the welcome screen, open **School courses**, then choose **England → Year 2 → English** or **US · California → Grade 2 → English**. Choose the desired lesson.
2. Tab to **Talk to my teacher about this lesson**, press Enter and wait for the passage on the teacher board. Leave focus there. Run the command for the active lesson from the repository root. For example, the first England story uses `python3 tools/talkback-test/check-stream.py "$SERIAL" --reading england-0`.
3. Use Escape to return to the course and Shift+Tab to choose another lesson. The six selections in course order are `england-0`, `england-1`, `england-2`, `us-0`, `us-1`, and `us-2`.
4. Remove the test voice with `bash tools/talkback-test/reader.sh "$SERIAL" remove` and shut down the emulator even if a check fails.

The test reads only known phrase identifiers from the current engine process. It uses keyboard events to reach the activity, choose a distractor twice and then correct it for both the quotation and its meaning. It follows the announced choices because their order varies. An option must be a standalone utterance. The repeated chant requires the whole normalised passage in one request, since identical lines cannot establish their own positions. The speech requests show what TalkBack sent to the engine, which returns silence. They cannot establish that a listener heard a complete sentence.

## Check a sundial conversation during review

Use a new disposable Pixel 6 named **OLSHelp** with the same API 36, 16 KB page size, offline settings and temporary test splits. Install the silent test voice using the instructions above. Leave the reader off while Android CLI sets up the saved review.

1. Run `python3 tools/check-emulator.py --device "$SERIAL" --review-cycle --review-inquiry`. This uses synthetic data, advances the emulator clock, saves a Year 2 review and restores the original time on exit. Note the next review date in the output.
2. On this disposable device only, set the date back to the printed review date for the test. Keep it there until the conversation ends. Start TalkBack with `bash tools/talkback-test/reader.sh "$SERIAL" start`. Decline notifications if requested. Force-stop and reopen the classroom while TalkBack is running. Avoid layout inspection during screen reader testing.
3. Use Tab and Enter to open **Review my learning** and start the due badge problem. Select **Let me explain before I see the reasons** with Space. Choose **10p and 5p** in the displayed order. Type “Can a sundial work at night” into **My reason**, close the keyboard, select **Check my reason** and open **Explore “A sundial after dark”**. Leave focus on the introduction.
4. Run `python3 tools/talkback-test/check-stream.py "$SERIAL" --sundial`. Each Tab to the target must result in a matching control identifier and button role. Enter must produce the expected sentence identifiers in order. The check switches between versions, follows up about moonlight and requests choices. The test engine recognises only a fixed set of phrases. It does not assess unrelated speech or audio quality.
5. Tab to **Back to my reason** and press Enter. Check that focus and the original wording return. Remove the test engine with `bash tools/talkback-test/reader.sh "$SERIAL" remove`, restore the emulator clock and dispose of the test device.

See [the rehearsal notes](../../docs/evaluation/android/README.md#talkback-during-the-sundial-conversation) for the limitations of the recorded run.

## Check an explained volume choice with TalkBack

Use an isolated Pixel 6 emulator named **OLSExplain6** with the same image, offline settings and test-only voice described above. Install the classroom splits and close the classroom. Install the fixture, start the reader, decline the notification request if shown, and open the classroom with TalkBack running. Avoid Android CLI layout inspection during this check. When switching from the touch test, force-stop and reopen the classroom with TalkBack already on.

1. With Tab, Shift+Tab and Enter, skip the welcome prompt and open **School courses**. Choose **US · California standards → Grade 5 → Mathematics → Stack the layers**.
2. Activate **Talk to my teacher about this lesson** with Enter. Leave focus on the teacher board with the shipping box question visible. Keep the input empty.
3. Run `python3 tools/talkback-test/check-stream.py "$SERIAL" --volume`. The script navigates with Android keys, types a synthetic answer, asks why the answer needs revising, requests the method check and selects equal layers. It looks for requests to synthesise the two sentences of each clue, the method question and a sentence of its explanation. A matching ID is evidence of a request only. The test normalises punctuation and omits digits.
4. Remove the silent test engine with `bash tools/talkback-test/reader.sh "$SERIAL" remove` and shut down the disposable emulator even on failure.

## Check the California chart with TalkBack

Use a fresh Pixel 6 emulator named **OLSPanels80** on the offline 16 KB image above. Install the classroom splits with the temporary test key and install the silent test engine. Keep this test separate from the typed teacher panel run.

1. To stage the board without the reader, launch a fresh classroom and run `python3 tools/check-emulator.py --device "$SERIAL" --stage-chart`. This stops on the Grade 7 question. Start the reader as above. Dismiss any tutorial and decline optional notifications.
2. If Android layout inspection interferes with announcements, start the classroom with TalkBack already enabled. Use Tab and Enter to skip the welcome prompt and choose **School courses → US · California standards → Grade 7 → Computing → Publish the rack report**. Activate **Talk to my teacher about this lesson** and leave focus on the teacher board.
3. Run `python3 tools/talkback-test/check-stream.py "$SERIAL" --chart`. Each activation requires a button role and label identifier. The script chooses Yes, checks the grouping clue, revises to No and returns to Tuesday’s question. The test engine recognises fixed phrases and ignores digits. Listen separately with a real voice to assess numbers, pronunciation and pacing.
4. Run `bash tools/talkback-test/reader.sh "$SERIAL" remove` and close the disposable emulator even if a check fails.

## Discard confirmation

Use a fresh disposable Pixel 6 named **OLSDiscard5**, with the SDK, offline
settings and silent engine described above. Decline notifications. Launch
the empty classroom with TalkBack already running. Keep the layout inspector
closed. Use Tab and Enter to skip the welcome screen. Move to My notebook
& printing with Tab or Shift+Tab, expand it with Enter and Tab to New
notebook. Leave this shared notebook empty. Run the following command.

```sh
python3 tools/talkback-test/check-stream.py "$SERIAL" --discard
```

The check opens the confirmation, dismisses with Back, reopens it, finds OK
by its spoken label and button role, then checks for the welcome dialog.
This deliberately discards unsaved work on the disposable emulator.
Remove the test engine with `bash tools/talkback-test/reader.sh "$SERIAL" remove`.

### A guided maths step on Android

Use a fresh disposable Pixel 6 AVD named **OLSDiscard5**, the 16 KB API 36 Google APIs image, no accounts, airplane mode enabled and Wi-Fi off. Use a clean installation of the classroom. These tests create synthetic notebook data. Keep the desktop microphone service separate.

1. With TalkBack off, launch the app on its welcome screen. Run `python3 tools/check-emulator.py --device "$SERIAL" --review-cycle --review-work`. This saves a Year 2 coin activity, tests three subtotals, corrects the original calculation and checks that the next review asks about a badge. The script changes the emulator clock and restores it on exit. If interrupted, check the clock before proceeding.
2. Install the test engine as above. Finish any first-use prompts, decline notifications and leave TalkBack running. Set **only the disposable emulator** to the due date printed by the typed journey. Cold-start the classroom with TalkBack already on. Avoid the Android CLI layout inspector during this part. Open the due review, select **Let me explain before I see the reasons** and choose **10p and 5p**. Enter `35-20=25` and choose **Check my reason**. Leave focus on the hint about counting in steps of five.
3. Run `python3 tools/talkback-test/check-stream.py "$SERIAL" --working-step`. The keyboard check opens **Work through one step**, requires the intermediate question before any explanation, chooses **Show this step** and returns to **My reason**. Visually verify that the original equation remains. The recorder checks phrase IDs and cannot inspect the draft.
4. Even on failure, remove the test engine with `bash tools/talkback-test/reader.sh "$SERIAL" remove`, restore the clock and shut down the disposable emulator.

## Check the new English evidence discussions with TalkBack

Use the disposable **OLSPrimary018** emulator with the `0185320` rehearsal installed. Keep airplane mode on and Wi-Fi off. Use the commands below on an empty classroom and leave TalkBack off while saving the selected lesson.

```sh
python3 tools/check-emulator.py --device "$SERIAL" --evidence-teacher-comparison us --stage-evidence-reader
adb -s "$SERIAL" shell am force-stop org.openlessonstudio.classroom
bash tools/talkback-test/install.sh "$SERIAL"
bash tools/talkback-test/reader.sh "$SERIAL" start
adb -s "$SERIAL" shell am start -W -n org.openlessonstudio.classroom/.MainActivity
python3 tools/talkback-test/check-stream.py "$SERIAL" --evidence-comparison us
bash tools/talkback-test/reader.sh "$SERIAL" remove
```

Decline optional notifications if prompted and bring the classroom back into focus before running the check. To check the England repair café lesson, reset only the classroom on the disposable emulator and use `england` in both commands. The test records requests for fixed phrase identifiers from the comparison and the original exercise. It does not record audio or assess how clearly the sentences sound on a physical phone.

## Check the matter course with TalkBack

Use the disposable **OLSMatter3febbcf** emulator with the `3febbcf` rehearsal installed. With airplane mode on, Wi-Fi off and TalkBack off, start the classroom on its welcome screen.

```sh
python3 tools/check-emulator.py --device "$SERIAL" --matter-teacher-comparison us --stage-matter-reader
adb -s "$SERIAL" shell am force-stop org.openlessonstudio.classroom
bash tools/talkback-test/install.sh "$SERIAL"
bash tools/talkback-test/reader.sh "$SERIAL" start
adb -s "$SERIAL" shell am start -W -n org.openlessonstudio.classroom/.MainActivity
python3 tools/talkback-test/check-stream.py "$SERIAL" --matter-comparison us
bash tools/talkback-test/reader.sh "$SERIAL" remove
```

Decline the optional Android Accessibility Suite notifications if prompted, then return to the classroom. The keyboard journey opens the saved Grade 5 lesson, selects the inquiry about evaporated water, compares Maya's and Daniel's questions and returns to the original problem. The fixture matches only written phrase identifiers requested through the test synthesis service.

## Check the Grade 8 function table

Use a fresh offline Pixel 6 AVD named **OLSAlgebra0bb44a5**, with the `0bb44a5` rehearsal splits installed. Keep TalkBack off while saving the course. Decline Accessibility Suite notifications on this disposable device if prompted. That prompt can appear after the first Tab.

```sh
python3 tools/check-emulator.py --device "$SERIAL" --secondary-maths us --stage-maths-reader
adb -s "$SERIAL" shell am force-stop org.openlessonstudio.classroom
bash tools/talkback-test/install.sh "$SERIAL"
bash tools/talkback-test/reader.sh "$SERIAL" start
adb -s "$SERIAL" shell am start -W -n org.openlessonstudio.classroom/.MainActivity
python3 tools/talkback-test/check-stream.py "$SERIAL" --function-table
bash tools/talkback-test/reader.sh "$SERIAL" remove
```

The check follows announced button labels and requests the table question, the wrong-choice clue and the corrected explanation. The silent engine reports known phrase identifiers. Remove it even if a test fails. [Rehearsal notes](../../docs/evaluation/android/maths-0bb44a5.md#talkback)

## Check the Grade 8 sensor plot

Use a fresh offline Pixel 6 AVD named **OLSMathsNative**. Follow the sequence above with `--stage-sensor-reader` and `--sensor-plot`. The keyboard check opens **Compare two sensors fairly**, picks **Read the table**, opens the plot and focuses both trace buttons. The silent engine matches the two distinct coordinates with their axis names and units. Remove the fixture even if a test fails.

## Check the GCSE arch plot

Use a fresh offline Pixel 6 AVD named **OLSUpperMaths**. Stage the first arch lesson with `--secondary-maths england --upper-maths --stage-arch-reader`. Follow the same cold-launch sequence with `--arch-plot`. The keyboard check opens **Read the table**, opens the plot and verifies requests to pronounce the five coordinate pairs with their axis names and units. It activates the final trace and checks that the classroom still has focus.
