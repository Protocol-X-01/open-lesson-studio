# Fraction equivalence on Android

Classroom revision `bfbd5f2` was installed from test-signed ARM64 splits on an offline Android 16 Pixel 6 emulator with 16 KB pages, ARM translation and WebView 133. Installed readback matched the native library, DEX and checked assets before and after the exercise.

At the midpoint, the app accepted three sixths and four eighths. Reusing four eighths at three fourths produced a clue that the landing was before the reference mark. Six eighths prompted the learner to explain how the marks would line up with the labels covered. **Compare my explanation** opened the worked example after the attempt. Switching back to the midpoint retained both matches. The test continued from the same screen after the harness initially treated Android’s combined field value and label as a wrong entry.

Android’s **Save as PDF** produced an eight-page US Letter workbook. The fresh three-fourths problem and the reasoning question appeared in the working pages. The explanation and the six-eighths answer appeared in **Checks and feedback**. The saved PDF had SHA-256 `100d21a610cc9d70e1e249089c7a92bdd5bb2dda7fa1e16e12198dba4dac2465`.

TalkBack was bound to the disposable emulator with the silent test engine and issued no matching requests for the transfer control or reasoning prompt during the attempted traversal. The browser rehearsal captured the prompt with Orca. The Android TalkBack path and physical-device checks remain open. [Browser evaluation](../california-fraction-lines.md)

## Package checks

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `6fd53bf7cc4c307bce4e3953b8244cbbc2da05367f9deff0c3111439cea1da2d` |
| Universal APK | `469220576cb098d2d7431188506e05b80e6720ebcb500f32bd3d02062072bbd5` |

Two clean exports with separate Cargo targets on the same host produced identical package bytes. Gradle’s initial shared-cache attempt failed and was retried with a private cache. The package checks verified both ARM ELF libraries, universal APK and ARM64 split alignment, the staged classroom, and compiled exclusions for cloud backup and device transfer. Bundletool estimated 116,564,707 compressed download bytes for the tested ARM64 configuration. Both browser downloads matched all 2,102 staged recordings.

All ten frozen checksums passed. Release preflight matched both browser downloads and found 4,754 unreviewed rights entries. The 221 collected dependency source texts and all 2,102 audio tracks matched the previous Android inventory.

The public privacy page served a different revision from the candidate. Rights and child-privacy review, release signing, Play delivery and independent learning evaluation remain open. [Public privacy page](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
