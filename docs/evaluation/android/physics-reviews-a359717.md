# Guided physics reviews and story playback

This rehearsal tracks classroom revision `a3597172efe46b6bc89627123d7af6865eb4826d`. England’s circuits and California’s momentum courses each contain nine examples for delayed review. Opening an example leaves the original reason available and schedules a fresh review for the next day. [Lesson and browser review evidence](../upper-secondary-physics.md#guided-examples-during-delayed-review)

## Phone playback

The pinned classroom opened in Chrome 159 on an Android 15 handset over a USB connection to a local classroom server. The page used a 406 CSS pixel viewport and reported five touch points. In both curriculum settings, simulated touch started the expected baby, toddler and early-reader card recordings. It also started Robin’s reading of *A Pocket for a Pea*, paused and resumed it, and stopped playback. The listener confirmed that Robin sounded clear when playing the California story on the phone. The other listening results cover the software playback path.

## Earlier Android baseline

The installed `1bbe454` split set matched its frozen bundle. On the offline 16 KB emulator it reopened the saved circuits review the next day. After the learner selected an answer and entered a reason, the review had no separate example control. [Earlier Android rehearsal](calculator-practice-1bbe454.md)

## Installed delayed reviews

The candidate ran on an offline Android 16 Pixel 6 emulator with 16 KB pages, ARM64 translation and WebView 133.0.6943.137. The installed ARM64 library, DEX and 31 assets matched the ordered bundle before and after both routes. In both England and California, the installed classroom reopened a saved science review on day 1. Choosing the mistaken answer in the smaller example produced a targeted worked explanation. The original written reason returned, and correcting it kept the review scheduled for tomorrow. Days 2 and 5 reopened two different questions after a process restart. The first attempt to run the England test missed the close control while scrolling. The successful run used the existing Escape shortcut before saving the notebook.

Run `python3 tools/check-emulator.py --device "$SERIAL" --review-cycle --review-physics england` on a fresh, offline test install. Use `us` for California after resetting the classroom data on that disposable emulator.

The Android accessibility tree exposed the guided example button with its “review again tomorrow” label and retained the written reason. The TalkBack run was interrupted by the system’s notification prompt. After declining it, keyboard and accessibility-action retries did not capture the expected spoken question and clue. TalkBack announcement verification remains open for this feature.

## Reproducible unsigned packages

Two clean source exports with separate Cargo targets produced matching ordered bundles and universal APKs on the same host. Both runs passed 251 Node tests. Both ARM libraries and the universal APK passed 16 KB alignment checks. The compiled manifest and backup rules contain nine exclusions each for cloud backup and device transfer. Both frozen browser downloads match the independently checked downloads from the same source revision.

| Package | SHA-256 |
| --- | --- |
| Ordered AAB | `a64ab0f2a63a657fa5e4eb96b3bb0a6997b51dc5edc4af6a6d881bc0570550a1` |
| Universal APK | `91885e781383b62d8519ce66fa6b63445f7fbdba6ab44c45a5575c316e2c26da` |

The first packaging attempt used a Gradle cache link from the host and failed to open its configuration-cache keystore. Both completed builds used an isolated Gradle cache. The Android preflight decoded the cached classroom assets, then a Node process stalled during exit. The verified preflight was recorded separately before packaging resumed. The updated preflight exited normally after reporting the cache check.

A disposable test certificate signed a copy of the ordered bundle. Bundletool and the JDK signature verifier accepted the copy, and the upload comparison matched all 715 payloads against the ordered bundle. The copy kept `PAGE_ALIGNMENT_16K`. The test key and signed copy were removed.

The release evidence tool matched both archived browser downloads to the intended source. The inventory still has 4,905 unreviewed entries. Compared with the earlier candidate, four classroom sources, eight lesson entries and two spoken-download entries changed. All 221 dependency source texts matched. The public privacy page returned the older copy and still lacks the classroom’s explanation of the Android device speech service. [Public privacy page](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Android privacy evidence](../../../store/play/privacy-evidence.md)
