# Offline teacher comparisons on Android

This private rehearsal uses classroom revision `c3ac225`. The app bundles 96 authored prompts for eight teacher voices across 12 inquiries. The comparisons share the same offline recordings as the two browser downloads. [Classroom and browser checks](../teaching-modes.md#hear-both-teachers-offline)

## Package and installation

The unsigned AAB requests 16 KB alignment. The ARM64 and ARMv7 libraries in the AAB and universal APK each contained 972 verified classroom paths, including the exact HTML, the recording manifest and 970 recordings. The ELF and APK alignment checks passed. The rehearsal version code is 1000000. The package requests no microphone or internet permission. [Package report](teacher-voices-packages.json)

Four splits signed with a temporary emulator key passed signature verification and installed on a disposable Pixel 6 running Android 16 and WebView 133.0.6943.137. The installed ARM64 library, DEX and 31 assets matched the ordered AAB. The emulator has 16,384-byte pages and runs ARM64 through translation. [Installed split report](teacher-voices-installed.json)

## Device procedure

Install the bundle’s splits on a fresh, disposable Pixel 6 emulator with 16 KB pages, airplane mode on and Wi-Fi off. From the installed app, use the regular course selectors, open the first-year maths lesson and start a method question. Type a question about the cup setup or the overlapping tiles. Choose **Compare with Daniel** and **Hear this reply**. Check that Maya and Daniel appear in order as their recordings play. Start again and choose **Back to my question** while the audio is playing. Check that playback stops and the original method question returns.

Run `python3 tools/check-emulator.py --device SERIAL --teacher-comparison us` for the California route or use `england` on a separately reset test classroom. The runner checks text through Android’s accessibility layout and audio state through the Android audio service.

In California’s **Measure a path in equal tiles**, typing the overlapping-tiles question opened the authored discussion. The board showed both prompts with Maya still leading the classroom. The Android audio service reported active playback and the board named Maya, then Daniel. Both recordings finished in 16.38 seconds. Restarting playback and choosing **Back to my question** stopped the player before the pair could finish and restored the original method question.

England’s **Stand the cups side by side** used the same sequence with the question about the cups’ height. The recordings finished in 16.48 seconds. Returning to the method during replay also stopped playback early and restored the question. These emulator checks establish playback order, player state and navigation. They do not assess sound quality on a physical phone or comprehension. [Device trace](teacher-voices-device.txt)

## TalkBack

TalkBack 16.0.0.738667889 announced **Compare with Daniel** as a button in the California tile lesson. After keyboard activation, it requested both named teacher prompts in order. It then announced **Back to my question** and requested all three sentences of the original problem after activation. A silent test engine recorded only fixed phrase identifiers. This checks the keyboard and screen-reader path on the emulator. The test engine and accessibility settings were removed before shutdown. [TalkBack trace](teacher-voices-talkback.txt) · [Repeat procedure](../../../tools/talkback-test/README.md#check-a-teacher-comparison-with-talkback)

## Clean export and rights inventory

The ordered unsigned AAB and universal unsigned APK were byte-identical in a fresh Git export built on the same host with the same toolchain and dependency caches. Both builds passed 191 Node tests. Both browser ZIPs were verified in the export and all ten assembled file checksums passed. [Binary comparison](teacher-voices-comparison.json) · [Rehearsal checksums](teacher-voices-SHA256SUMS)

The private inventory identifies 3,167 items for rights review. Compared with the `1fbf754` rehearsal, it adds 96 recordings and reflects changes to seven lessons and four classroom source files. The 221 dependency source texts matched by hash. The inventory records no rights clearances. [Rights summary](teacher-voices-rights-summary.json) · [Inventory comparison](teacher-voices-rights-delta.json)

Physical Android hardware, independent educator and family evaluation, content rights, privacy review, production signing and Google Play testing remain open. The account owner reports verification is complete. The rehearsal stayed local.
