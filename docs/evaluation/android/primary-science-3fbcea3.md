# Primary science on Android

The rehearsal pins classroom revision `3fbcea3`. It includes England Year 2 habitats, California Grade 2 seedling investigations, the completed-card scheduling fix and the course question read-aloud and feedback focus changes. [Browser rehearsal and evaluation cards](../primary-life-science-pilot.md)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `c9c53f8e4947c96761d5a9d1452e2d8821531a5685420d6e1a1d285d8cfc4f46` |
| Universal APK | `da35ed175ca6a0d8f736e68fb3c20e5ee9895e67fc7bf8d3247e05851f4e5d41` |

Two clean exports used separate Cargo targets on the same host. The ordered unsigned AAB and universal APK matched byte for byte. All ten frozen files passed their checksums. The ARM64 and ARMv7 libraries had 16 KB ELF load alignment, with 1,453 verified classroom paths per library. The universal APK and installed ARM64 split passed 16 KB ZIP alignment. The compiled manifest excludes all nine domains from cloud backup and device transfer.

## Offline lesson and review walkthrough

A disposable Android 16 emulator used 16 KB pages, WebView 133.0.6943.137 and ARM64 translation. Airplane mode was on and Wi-Fi was off. The four test-signed splits supplied the same ARM64 library, DEX and 31 sampled assets as the ordered bundle.

The first lesson of each course started and stopped an Android audio stream for its bundled narration. After a wrong choice, focus moved to the clue. **Read this step aloud** sent the original question followed by the clue to an installed offline test voice. It then sent the method question after the learner corrected their answer. The voice reported those requests in British English for England and American English for California and emitted silence. The lessons also passed the typed wrong and revised transfer answers and the worked comparison.

The synthetic notebook reopened after a cold app launch with both day-one reviews due. The learner’s scripted choices and reasons produced each worked explanation and a three-day interval. The first harness mistakenly treated the future-date status as the review button. The retry verified that only the date text remained. On day four, foregrounding the same classroom process with its prior feedback still open offered a fresh review question. The emulator clock and automatic time setting were restored.

## TalkBack

After a cold app launch, keyboard navigation reached **Review my learning** and **Start review** with TalkBack enabled. The silent test voice recorded TalkBack’s request for the due England question about the green plant, the dried flower and the metal toy. TalkBack picked the emulator’s English voice. The manual course playback test used the specific regional voices described above. The fixture reported fixed phrase identifiers and emitted silence, so this establishes the announcement request. Phonetic quality, human listening and physical-device accessibility still need their own checks.

The temporary voice fixture was removed, the emulator settings were restored, and the installed split readback still matched.

## Release checks

The browser downloads and reviewed source paths match the intended classroom. The inventory has 4,100 unreviewed rows, including six new lesson rows, 22 recordings and the new course source in the spoken download. All 221 dependency source texts matched the earlier rehearsal. A fresh unauthenticated request returned HTTP 200 for the public privacy page. Its bytes still differ from the policy bundled with the candidate, which discloses the Android speech-service handoff. Independent learner evaluation, rights and child privacy decisions, production signing, and Play testing and delivery remain open. [Public privacy page](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
