# Story pause and geometry follow-up on Android

Two clean exports of classroom revision `d8385a820e0433ca00354a43c84ad4fd95bd7c83` built on the same host with separate Cargo targets. The ordered unsigned bundle and universal unsigned APK reproduced byte for byte. Both browser ZIPs matched the verified classroom downloads. All ten frozen-file checks passed.

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `3322f3dcb2d3edabe277620f672a9862f138fcc60afb21e23546edcc1cc0afe7` |
| Universal APK | `02ec059dc1ccc501860308fad0126d8ee69e17086dcee2815e72aecebd906c27` |

Both ARM libraries had 16 KiB ELF load alignment. The universal APK and the temporary ARM64 split passed the 16 KB ZIP alignment check. The package checks matched the staged classroom, credits and recording assets and verified explicit backup exclusions for nine domains in each of the compiled cloud backup and device-transfer rules.

## Installed offline classroom

The disposable Pixel 6 emulator used Android 16, ARM64 translation, 16 KB pages and WebView 133.0.6943.137. Airplane mode was on and Wi-Fi was off. The four installed splits used a temporary test key. Installed readback matched the bundle’s native library, DEX and 31 assets before and after the exercises. Version code was 1000000.

- **Stories & reading.** The installed classroom selected Robin and Part 4 of *A Pocket for a Pea*. Successful pause checks in both curricula showed the paused status, emitted no measurable signal during the tested 1.1-second pause windows, and reached the finished status after resuming. The captured passage and closing question ranked first against all 16 teacher and accent variants for each section. Correlations were 0.942 and 0.984 for England, and 0.975 and 0.979 for California. Earlier tracks did not meet the match criteria. The first British-English capture was too short for the fingerprint check. One pause attempt missed the control after an extra layout read. Another timed out, then the next snapshot showed the paused status. The results cover successful paths within separate runs.
- **England Year 4.** The puppet hinges follow-up gave a clue about the original directions when asked for the answer. It held the worked explanation for a tentative guess, identified the error in doubling the opening because of length, then explained why the 35-degree opening stayed the same after submission.
- **California Grade 4.** The protractor follow-up asked the learner to trace the starting zero, held the explanation for a tentative guess, and rejected the reading from the opposite scale. It gave the worked explanation for 68 degrees after a committed response.

These are functional checks on an emulator. Physical-device playback, human pronunciation review, TalkBack traversal of these exercises and actual cloud backup or device transfer remain open. [Browser reading checks](../early-card-voices.md) · [Geometry evaluation](../primary-geometry.md)

## Release checks

The frozen rights inventory has 4,783 unreviewed rows. All 221 dependency source texts matched the prior Android inventory. Thirteen browser rows changed, including six geometry lesson records. The recording fingerprints matched. The public privacy URL returned HTTP 200 and served the earlier wording without the Android speech-service handoff in the candidate. Independent educator and family evaluation, content rights and child-privacy review, production signing, and Play testing and submission remain open. [Public privacy page](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
