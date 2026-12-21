# Readable fraction markers on the Android teacher board

Classroom revision `54660b1` gives the teacher board’s number line its light foreground. The stroke, tick labels and pressed trace remain visible against the green board. The browser regression measured a minimum contrast of 8.45:1 after tracing Q at a 320 CSS-pixel viewport. Both offline downloads passed the same check. [Browser evaluation](../california-fraction-lines.md) · [Earlier native rehearsal](fraction-lines-30a11ce.md)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `822ff30e50df2b3186e6f5441871948efc8e72447f6a67c71f8ea0573e51df60` |
| Universal APK | `3882556e04af9a0f4010527e9dbc5fa40a1169909a236b2e2f1204754c32d1b2` |

Two exports on the same host, with separate Cargo targets and a shared dependency cache, produced identical bytes for both unsigned packages. The build recovered from one incomplete asset cache file left by an interrupted run. This is same-host reproducibility.

The Android package check verified both ARM libraries at 16 KB ELF alignment and the universal APK at 16 KB ZIP alignment. The 16 KB ARM64 split was installed with the temporary rehearsal key on an offline Android 16 emulator. Installed split readback matched the bundle’s native library, DEX and assets. Bundletool estimated 116,561,213 compressed download bytes for this ARM64 device configuration. Version code 1000000 is a rehearsal value.

On the installed build, Maya gave the written halfway comparison. Tapping **Trace to Q** on her board highlighted the first four equal steps, left the endpoints and labels legible, and displayed the updated distance. This checks the corrected board in the Android WebView. The silent TalkBack fixture did not capture the Q announcement. Physical touch and speech on Android tablets, VoiceOver on iPhone and iPad, and independent educator and family evaluation remain open.

## Release checks

All ten frozen checksums passed. Both browser ZIPs match the downloads tested with the corrected number line. The private inventory contains 4,754 pending rights decisions. Compared with the story rehearsal, all 221 collected dependency source texts match, along with the 2,075 earlier recordings. The new inventory adds three lessons and 27 recordings.

The public privacy page returned HTTP 200 and served an earlier policy without the Android speech-service wording. Child privacy and rights review, production signing and Play delivery tests remain open. [Public privacy page](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
