# Regional voices on the current Android classroom

Two fresh Git exports of `49ff628cc1ab8fec3d8cae260879974a690c8bcb` produced identical unsigned Android packages on the same host. Both ran all 214 Node tests. Both verified 16 KB load alignment for ARM64 and ARMv7, APK ZIP alignment, matching DEX, the compiled backup exclusions and 1,360 embedded classroom paths per ABI. The packaged HTML matches both browser downloads. All ten files in the private rehearsal passed their retained checksums. [Byte comparison](regional-49ff628-comparison.json) · [Package report](regional-49ff628-packages.json)

The builds used Rust 1.95.0, Java 21, Gradle 9.9.2, Android NDK 27.1.12297006, build tools 37.0.0 and bundletool 1.17.2. They used separate Cargo target directories and the same Cargo cache path.

| Unsigned artifact | SHA-256 |
| --- | --- |
| Ordered Android App Bundle | `de2023105b1853fd4cd078ecb800858cdcf7a2207d625b521ec51f0145652ace` |
| Universal APK | `9a535e85e891f2c7cc57881bf2e8c9fc87273d7ac494092a5519de40abdd9e79` |

## Offline Android rehearsal

The disposable emulator ran Android 16 API 36 with ARM64 translation, 16,384-byte pages and WebView 133.0.6943.137. Airplane mode was on and Wi-Fi was off. Four splits signed with a temporary test key matched the ordered bundle’s ARM64 library, DEX and 31 assets before and after the exercise. [Installed split verification](regional-49ff628-installed.json)

A lesson in each curriculum started its bundled narration and stopped it on request. The Android playback service reported an active stream before stopping. During teacher discussion, a silent test engine offered local British and American voices alongside network-only and unavailable voices. The engine received the British voice name for England and the American voice name for California. It recorded only those voice identifiers. After the test the emulator’s original speech setting was restored, the fixture was uninstalled, and the emulator was stopped.

With California selected and Robin as teacher, both puzzle rounds opened the six-beat extension. The emulator check pressed the replay control and advanced the drawing through all six beats. The displayed pattern and the final drawing showed taps on beats one, three and six. The browser regression separately verified oscillator timing and silent rests. [Regional browser accessibility evidence](../accessibility.md#curriculum-language)

## Release gates

The private inventory contains 3,694 pending rights decisions. Relative to `99d7c7a`, 171 items were added, 302 changed and 3,221 matched. All 221 native dependency source texts matched. The rehearsal uses development version code 1000000. Physical-device listening, native TalkBack for this revision, actual backup and restore, independent learner evaluation, child privacy review, rights decisions, a final upload version, production signing and Google Play testing remain open. [Rights summary](regional-49ff628-rights-summary.json) · [Rights comparison](regional-49ff628-rights-delta.json)
