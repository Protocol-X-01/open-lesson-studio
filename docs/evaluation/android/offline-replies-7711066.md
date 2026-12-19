# Offline teacher replies on Android

The unsigned rehearsal embeds classroom revision `7711066`, which
adds an optional claim check to generated replies in the local-server
classroom. The Android app uses the bundled offline teacher and has
neither internet nor microphone permission. [Local-server claim check](../README.md#checking-a-generated-reply)

The ordered AAB requests 16 KB alignment. The ARM64 and ARMv7
libraries both have 16,384-byte ELF load alignment and contain the
expected classroom HTML and 860 bundled paths each. The universal APK
passed the 16 KB ZIP alignment check. The rehearsal keeps version code
1000000. [Package inspection](offline-replies-packages.json)

Four splits signed with a temporary test key passed signature and
alignment checks and installed on an Android 16 Pixel 6 emulator with
16 KB pages, airplane mode enabled and Wi-Fi disabled. The installed
ARM64 library, DEX and 31 untransformed assets matched the ordered
bundle. The emulator uses ARM64 translation and WebView 133.0.6943.137.
[Installed split inspection](offline-replies-installed.json)

From a fresh classroom, `tools/check-emulator.py --device SERIAL
--offline-reply-sources` opens the teacher and types two questions.
The teacher returned 42 inches for 3.5 feet under **Calculation**. For
the bicycle-tyre question it reported no written match under **Offline
guide**. Neither reply showed a local-model indicator, reconnection
control or generated-reply claim check. The first test compared the
source label case-sensitively. Android's accessibility layout exposed
the uppercased label shown on screen. The revised assertion compares
the text without depending on case.

Both primary investigations passed on these splits. England Year 4
compared the listening end in air and empty space and revised an
explanation about how sound travels. California Grade 4 compared
three cart runs and corrected an explanation that attributed the
change solely to speed. The first California run ended when the
emulator and test process stopped. The full California route passed
after restarting the same disposable emulator and clearing the test
app's data. Both routes returned to the original lesson question.
[Device trace](offline-replies-device.txt)

## Build repeatability

A fresh Git export reproduced the ordered unsigned AAB and universal
unsigned APK byte for byte using the same host, toolchain and dependency
caches. The export checked both browser archives, and all 186 Node tests
passed in both builds. The wrapper found a Node compile cache when
removing the scratch directory after assembly. The cache was removed
separately and all ten private rehearsal checksums verified.
[Comparison](offline-replies-comparison.json) · [Checksums](offline-replies-SHA256SUMS)

## Release gates

The private inventory contains 3,042 unreviewed entries. Since
`fde28ad`, four classroom source entries changed. No course, recording
or collected dependency source text changed.
[Rights inventory](offline-replies-rights-summary.json) · [Inventory changes](offline-replies-rights-delta.json)

TalkBack evidence for the two investigations remains tied to the
[previous rehearsal](investigations-fde28ad.md#talkback-on-the-installed-rehearsal).
Physical Android devices, natural learner speech, independent educator
and family review, rights and child privacy review, a release version
code, signing and Play testing remain open. The account owner reported
developer verification complete. The rehearsal stays private.
