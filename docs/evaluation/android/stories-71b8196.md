# English story recordings on Android

This private rehearsal uses classroom revision `71b81964a8d9150a4901d37e3fbc5939929e6121`, which adds regional narration for the six English titles in **Stories & reading**. The [browser checks](../early-card-voices.md) also cover the revised English flashcards.

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `cd2bf526e7ab4e92e1c00c6682ae763412b71a9efa9074ad29a1808dbb80c0fa` |
| Universal APK | `b9f6d11517d643afcf3eb0ce2205c07c0d4ea5646a48b7473ec94ea5e4df073e` |

Two clean checkouts on the same host used separate Cargo targets and produced identical bytes for both packages. Each passed 241 source tests. The initial build could not initialize the configuration-cache keystore through a shared Gradle cache. The successful builds used a private Gradle cache with the existing dependency cache copied into it.

The package checks verified 2,077 embedded paths for each ARM ABI, including the classroom and all 2,075 separate recordings. Both ARM libraries passed 16 KB ELF alignment. The universal APK and the installed ARM64 split passed 16 KB ZIP alignment. The compiled rules have backup disabled and exclude nine domains from both cloud backup and device transfer.

For the supported API range, Bundletool estimated a compressed download of 115,601,766 to 115,815,440 bytes across the ARM variants. Google Play calculates its own estimate from the submitted bundle. [App size guidance](https://support.google.com/googleplay/android-developer/answer/9859372?hl=en-CA)

## Installed playback

The Android 16 emulator ran with 16 KB pages, ARM64 translation, WebView 133.0.6943.137, airplane mode and Wi-Fi disabled. The initial emulator startup kept its ADB transport offline. A fresh start with diagnostic output booted successfully. The emulator’s 44.1 kHz stereo output captured a calibration tone before the classroom test. Temporary-key splits matched the bundle’s ARM64 library, DEX, and 31 sampled assets at installation.

With Robin selected, the England curriculum played the title, all four paragraphs and final question of *A Pocket for a Pea* in order. Each sampled section was compared with its 16 teacher and accent variants. The intended British recording ranked first in every section, with normalized signal correlation from 0.885 to 1.000.

Switching to California played Robin’s American title and first paragraph, with correlations of 0.669 and 0.984 in the first capture. The test harness reached the Stop button after playback had already ended. The replay tapped the same control while the stream was active and verified it stopped. In **Learn together**, the second reading turn matched the expected American paragraph at 0.989. Playback ended, and later paragraphs and the final question were absent from the capture. The installed split readback still matched after playback.

Android’s accessibility tree exposed **Read this part aloud** as a focusable toggle button. The TalkBack fixture did not capture an announcement from that control. Screen-reader behavior, physical hardware and human listening remain open.

## Release checks

All ten frozen checksums matched, including both browser downloads. The private inventory has 4,724 pending rights decisions. It adds the 544 story recordings and identifies 182 replaced English flashcard clips. The 221 collected dependency source texts match the previous rehearsal. The public privacy URL returned HTTP 200 and still served the copy from before the Android speech-service handoff. Rights and child privacy review, independent educator and learner evaluation, production signing, and Play testing remain open. [Public privacy page](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
