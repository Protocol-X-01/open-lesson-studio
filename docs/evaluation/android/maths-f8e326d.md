# Android classroom rehearsal for the algebra update

The unsigned bundle and universal APK embed classroom revision `f8e326d3e7175a9c4e80f01622a9f66856d06a74` and all 1,186 lesson recordings. Both ARM libraries have 16,384-byte ELF LOAD alignment. The ordered bundle requests 16 KB ZIP alignment and the universal APK passed `zipalign -c -P 16 4`. Both packages passed the compiled backup checks, with backup disabled and nine exclusions each for cloud backup and device transfer. The app requests a signature-protected receiver permission. It requests neither Internet nor microphone access.

Two clean Git exports built on the same host produced byte-identical ordered bundles and universal APKs. Both used Rust 1.95.0, JDK 21, NDK 27.1.12297006, SDK 37.0, Build Tools 37.0.0 and Gradle 9.9.2. Each export passed 206 Node tests. The private rehearsal contains the two unsigned packages, both exact browser downloads, notices and evidence. All ten file checksums verified.

| Unsigned output | SHA-256 |
| --- | --- |
| Ordered AAB | `500cd421019169ee2d805f564cccd317edf73994d75b132108566c19fb82ef2b` |
| Universal APK | `13eb8a3fd411057b7ec42f7bca38fb375f70fabb4651ad2fcc844eb24be66779` |

## Physical Android smoke test

The universal APK was signed with a temporary local key. All 708 pre-signing ZIP entries kept their SHA-256 values. The app was absent on the phone before the test. After installation, the APK read back from the phone matched the signed APK's SHA-256 `85a5c8029675aac288997d751d971a0d75e66e653fff02af873b6652606537b7`.

On Android 15 with WebView 159.0.8154.107, the installed classroom cold-launched and opened the privacy policy before age selection. Maya’s virtual classroom opened and Android's audio service reported that the bundled greeting had started. The automated stop check did not confirm the stream had stopped, and the focused window changed during the later challenge check. The test installation was removed and its absence verified.

The phone has 4 KB pages. This run established install, launch, privacy and greeting playback start on physical ARM64. The [Chrome phone test](../secondary-algebra.md#checking-an-equation-step-on-a-phone) covers the new equation steps and table dialogue. The [16 KB emulator test](maths-0bb44a5.md) covers an earlier native revision.

## Rights and release checks

The rights inventory binds 3,410 unreviewed entries and 221 retained dependency texts to the four frozen downloads. The decisions checker verified the inventory against its separately retained summary and reported 3,410 pending entries. [Rights inventory summary](maths-f8e326d-rights-summary.json)

The local build retains version code `1000000`. Allocate the release version code from Play Console and repeat the package checks against the resulting signed AAB. The current revision still needs 16 KB runtime and TalkBack checks, an actual backup and restore check, independent learning evidence, and the final rights and privacy decisions. Production signing and Play testing are pending.
