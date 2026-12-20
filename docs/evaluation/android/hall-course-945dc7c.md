# The community hall maths course on Android

This rehearsal covers classroom revision `945dc7cbd5b0de0995130edf830a45433ffe9386`. It includes the England Key Stage 3 community hall course and the fix for describing prices in pounds. The [browser speech rehearsal](../percentage-change-pilot.md#confirming-a-spoken-amount) checked draft confirmation with synthetic audio separately.

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `f36c307cc3ea2dce6b172b05afef8f33da24c8406deb2335c1224c84c06d37af` |
| Universal APK | `278e23854da7c8a627bb016d5d9caccf1226c5db9453fff78334c9745d549e19` |

Two clean source exports used separate Cargo targets on the same host. They produced identical unsigned files and each passed all 236 Node tests. All ten frozen files passed their checksums. Both ARM libraries have 16,384-byte ELF load alignment. The universal APK passed 16 KB ZIP alignment. Each ARM library contains 1,431 verified classroom paths. The package targets API 37 with rehearsal version code 1000000. Its compiled rules exclude all nine domains from cloud backup and device transfer.

## Offline classroom walkthrough

A disposable Android 16 emulator with WebView 133.0.6943.137 reported 16 KB pages. It used ARM64 translation with airplane mode on and Wi-Fi off. The four test-signed splits supplied the same ARM64 library, DEX and 31 sampled assets as the ordered bundle.

The walkthrough selected England, Key Stage 3, Mathematics, **Recover a community hall budget**, then **Work back through two budget changes**. The recorded lesson started and stopped an Android playback stream. In the teacher stage, typing “one hundred and twenty pounds” elicited the clue about the middle budget. “150 pounds” opened the reasoning choice. A wrong reason gave a clue, and the revision opened the explanation and a new maintenance-fund problem. Typing “180 pounds” elicited a targeted transfer clue. “120 pounds” followed by the combined-factor reason completed the new problem.

The first automation pass stopped after closing the teacher because it could not scroll far enough back to the notebook. A second pass saved the existing schedule, advanced the disposable emulator to the next day, and reopened the app. The scheduled lighting-fund review appeared. A wrong answer and reason prompted separate clues, and the worked solution appeared after both were revised. The emulator clock settings were restored. This segmented run exercised typed amounts, taps and stored review state.


## TalkBack

The emulator reopened the saved review with TalkBack active. Keyboard navigation reached **Review my learning** and **Start review**. The silent test voice recorded fixed identifiers for TalkBack’s requests for the review question, including its stated £108 amount. It recorded no learner speech. The fixture was removed and the previous screen-reader and clock settings were restored. Human listening and physical-device accessibility for this revision still need their own checks.

## Local backup

LocalTransport did not register during the first emulator boot. After a controlled restart, the transport rejected the classroom as ineligible for backup. A separate control app successfully backed up a synthetic marker and recovered it after the marker was changed. Only the control app appeared in the restore. The control and its temporary signature were removed and the original backup settings were restored. The installed split readback still matched after the retry. Cloud backup and transfer between physical devices require separate checks.

## Release checks

The frozen bundle and both browser downloads matched the intended classroom source. The inventory still has 4,071 unreviewed rows. Compared with the older reverse-price rehearsal, it adds 31 rows for the community hall course and its audio and changes three classroom source rows. All 221 dependency source texts match the older inventory. The captured public privacy notice differs from the bundled Android read-aloud disclosure. Production version selection, signing, Play testing and delivery, independent evaluation and rights and child privacy decisions remain open. No Play submission took place.
