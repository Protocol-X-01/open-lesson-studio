# Primary ecosystems, story continuation and backup on Android

Two clean exports of classroom revision `fc273e12794debe024dff1f7b6123b323e62bfb1` built on the same Linux host with separate Cargo targets. Both ordered unsigned AABs and both unsigned universal APKs matched byte for byte. The two rebuilt browser downloads matched the copies already tested for this classroom, and all ten checksums in the frozen rehearsal passed.

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `a03dc014099388f9ba7b0461c24d115361e54fd839c1978b54c5d3ee03f669c7` |
| Universal APK | `dfb5948da59f36213cc425cc775f5a6248a8e64cadc4cc675d10fa1189d3dade` |

Both native libraries passed the 16 KiB ELF load-alignment check. The universal APK and a temporary ARM64 split passed the 16 KB APK ZIP alignment check. The package report verified 2,180 embedded paths per ABI, including the classroom and its recordings. The compiled backup rules explicitly disable app backup and exclude nine domains for cloud backup and nine for device transfer. Each clean build passed all 246 source tests. The package and rights tooling passed 25 further tests. [Android 16 KB test guidance](https://developer.android.com/guide/practices/page-sizes)

## Installed classroom

The offline Pixel 6 emulator used Android 16, ARM64 translation, 16 KB pages and WebView 133.0.6943.137. Its base, language, density and ARM64 splits used a temporary test key. Installed readback matched the bundle’s native library, DEX and 31 assets before and after the exercises. The package had version code 1000000.

- **Stories & reading.** With Robin selected, the test started Part 4 of *A Pocket for a Pea*, stopped it, moved the manual start selector to **Beginning**, then used **Continue from part 4**. The England capture matched the British passage and closing question at correlations of 0.966 and 0.980. The first California capture matched the American passage at 0.993 and ended before the closing question could be verified. A replay after the builds finished matched the American passage and closing question at 0.968 and 0.999. The exact offline browser download also passed the keyboard and Orca check for the last passage, pause, resume and continuation after stopping. [Browser story checks](../early-card-voices.md)
- **England Year 4.** In *Check what changed in a habitat*, a tentative answer asked for a choice before marking. Robin then prompted the learner to distinguish the count from what might explain it, read the recorded follow-up and returned to the original question. The emulator audio matched Robin’s recording at 0.991.
- **California Grade 5.** In *Return materials to the environment*, a tentative answer likewise left the choice open. A question about disappearing leaf matter opened the written modelling discussion. Robin read the recorded follow-up and returned to the original question. The emulator audio matched the corresponding recording at 0.997. [Ecosystems teaching evaluation](../primary-ecosystems.md)
- **TalkBack.** After a cold app launch, keyboard navigation opened the saved Year 4 sound investigation, selected the listening-end snapshot, checked the setup and returned to the original prompt. The silent speech fixture recorded the observation, setup question and original prompt requested by TalkBack.

## Local backup and reinstall

The test saved a fictional learner notebook and confirmed it was present after a process restart. With Android’s local test transport selected on this offline emulator, Backup Manager reported **Backup is not allowed** for the classroom package. After uninstalling and reinstalling the same test splits, the app offered only the shared notebook. The test restored the original transport and disabled Backup Manager again. This covers refusal through the local test transport and the fresh install state. Cloud backup and device-to-device behaviour on physical devices remain open. [Android backup and restore test guidance](https://developer.android.com/identity/data/testingbackup)

## Release checks

The first emulator launch stopped while the startup script was checking SDK readiness. The next launch reported that the private SDK lacked the platform tools path. After that path was added, the disposable emulator booted and passed the device checks. The TalkBack setup was retried after explicitly choosing the sound course under Year 4 science, which now offers two courses.

The Android rights worksheet contains 4,844 unreviewed entries. Compared with `d8385a8`, 61 rows were added and 12 changed. All 221 dependency source texts matched. The public privacy URL returned HTTP 200 and still served an earlier copy without the candidate’s explanation of the handoff to Android’s speech service. Independent educator and learner evaluation, physical-device checks, privacy review, rights decisions, production signing and Play testing remain open. [Public privacy page](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
