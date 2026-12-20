# Recorded science coaching on Android

This private rehearsal pins classroom revision `c117224`, which adds 80 teacher recordings for **Another way** across five primary science conversations. The earlier [browser rehearsal](../primary-science-questions.md#recorded-teacher-approaches) exercised all 80 recordings in both offline downloads.

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `90324775f0afb42dc590833ad149fd24ef08c21e00e0c4ceaeeae80a39457516` |
| Universal APK | `8d66170f0d63c9ccf9e7b3a5772d4af5cbb97b3d9d7201a4966530c026e6cd49` |

Two clean exports on the same host used separate Cargo targets. Each passed all 240 tests and produced identical bytes for the ordered AAB and universal APK. All ten frozen checksums matched. Both ARM libraries passed 16 KB ELF alignment and contained 1,533 verified paths each. The universal APK and installed ARM64 split passed 16 KB ZIP alignment. The compiled backup rules exclude nine domains from both cloud backup and device transfer.

## Installed playback

The Android 16 emulator ran with 16 KB pages, ARM64 translation, WebView 133.0.6943.137, airplane mode and Wi-Fi off. Four temporary-key splits supplied the bundle’s ARM64 library, DEX and 31 sampled assets. The readback matched before and after the playback checks.

The first emulator start failed to initialise its PulseAudio driver. The restarted emulator wrote its audio output to a private 44.1 kHz stereo PCM file. A test app played a calibration tone before installing the classroom, which confirmed the capture path. Only the disposable emulator supplied audio.

With Maya selected, the England run captured the **Another way** reply through **Read replies aloud**. The initial California capture yielded less than a second of PCM. Replaying the visible **Hear this reply** control captured the American version from the same lesson view.

| Curriculum | Closest recording | Correlation | Next closest |
| --- | --- | ---: | ---: |
| England | Maya, British English | 0.968 | 0.094 |
| California | Maya, American English | 0.936 | 0.093 |

The comparison checked each capture against all 16 bundled seedling approaches. All four sampled reference windows aligned for each match. The calibration tone failed the recording comparison. The offline speech fixture received the unrecorded seedling hint in the region’s own accent and received no request for the recorded method. The two answer choices and both follow-up controls were focusable in each region’s Android layout. The temporary speech fixture was removed after the readback.

## Release checks

The two browser downloads still match local `main`. The rights inventory contains 4,180 pending decisions, including 80 new recordings. All 221 dependency source texts match the previous rehearsal. The public privacy page still serves the earlier text. The new package includes the notice about handing requested read-aloud text to Android’s installed offline speech service. Physical-device playback, human listening, independent educator and learner evaluation, rights and child privacy review, production signing and Play testing remain open. [Public privacy page](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
