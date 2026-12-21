# Primary data and graphs on Android

Two clean Git exports of classroom revision `c9adf6cdd701d2ece1fda486508e72e07c9a2c95` built on the same Linux host with separate Cargo targets. Both unsigned packages reproduced byte for byte. Each export passed 249 Node tests. The private rehearsal passed all ten file checksums, and the two browser ZIPs matched the versions exercised in the primary data rehearsal. [Browser and teaching evidence](../primary-data.md#rehearsal)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `6429e0dccdb27a953a09257fa9290cd6d07e458e02cd844d41164cb4eb95be4e` |
| Universal APK | `e9bca158c9c0ad0c18cabd0ae12bfe888a1525f05ea27dec9a7931efbb1261c7` |

The builds used Rust 1.95.0, JDK 21.0.13.1, Gradle 9.9.2, SDK 37.0, NDK 27.1.12297006, Build Tools 37.0.0 for package verification and Bundletool 1.18.3. The universal APK and the temporary ARM64 split passed 16 KB ZIP alignment. Both ARM libraries passed 16 KB ELF load alignment and each contained 2,234 verified classroom paths. The compiled backup rules disable app backup and exclude nine cloud backup domains and nine device transfer domains. [Android 16 KB guidance](https://developer.android.com/guide/practices/page-sizes)

## Installed offline classroom

The disposable Pixel 6 emulator ran Android 16 with 16 KB pages, ARM64 translation and WebView 133.0.6943.137. Airplane mode was on and Wi-Fi was off. Four splits used a temporary test key. Readback of the installed native library, DEX and 31 assets matched the ordered bundle before and after the graph exercises. The package had version code 1000000, minimum API 32 and target API 37. Its sole requested permission was its signature-protected receiver permission.

- **England Year 4.** In *Mark the reading you did not take*, tracing the point at 20 minutes displayed the observed 15°C reading and both axis labels. A tentative answer kept the explanation closed. Robin prompted the learner to distinguish a recorded point from an estimate, delivered the recorded follow-up and returned to the original question. The captured audio matched the British-English recording with a correlation of 1.000 across three windows.
- **California Grade 3.** In *Compare one bar with two groups together*, the chart exposed its four-books-per-step scale and all three categories. A tentative answer kept the explanation closed. Robin prompted the learner to identify the two categories to combine, delivered the recorded follow-up and returned to the original question. The captured audio matched the American-English recording with a correlation of 0.988 across three windows.

The first build pointed to an SDK without the pinned NDK. The recovered build used NDK 27.1.12297006 and Android platform 37.0. The first England UI route scrolled away from the curriculum selector. The successful route opened it from the library shortcut.

The Android layout exposed the traced reading and both axis labels in text. The TalkBack rehearsal recorded button-role requests and did not capture the expected trace phrase after dismissing the notification prompt. TalkBack traversal and audible announcements for the graph remain unverified.

## Release checks

The rights worksheet has 4,905 pending entries. It adds 61 entries and changes five relative to the previous Android worksheet. All 221 dependency source texts matched. The public privacy URL returned HTTP 200 and served a copy that still omits the handoff to Android’s speech service. Independent educator and family evaluation, physical-device and listening checks, child privacy and rights review, production signing and Play testing remain open. [Public privacy policy](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
