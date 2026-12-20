# First-year science on Android

The private Android rehearsal uses classroom revision `7fa6b07`.
England Year 1 includes plant parts, flower identification and tree
observations. California Grade 1 includes designs inspired by a
turtle shell, a duck's foot and plant roots.
[Lesson scope and browser evidence](../first-science.md)

The ordered unsigned bundle requests 16 KB alignment. Its ARM64 and
ARMv7 libraries each contain 866 classroom paths, including the
classroom HTML and 864 lesson recordings. The ELF load segments
are aligned at 16,384 bytes and the unsigned universal APK passed
the 16 KB ZIP alignment check. The test version code is 1000000.
The bundle requests neither internet access nor microphone permission.
[Package inspection](first-science-packages.json)

Four splits signed with a temporary test key passed signature and
alignment checks. They installed on an Android 16 Pixel 6 emulator
with 16,384-byte pages, airplane mode on and Wi-Fi off. The emulator
used ARM64 translation and WebView 133.0.6943.137. The installed
ARM64 library, DEX and 31 untransformed assets matched the ordered
bundle. [Installed split inspection](first-science-installed.json)

## England Year 1

The test opened **Watch leaves across the year** through the Android
selectors and started and stopped its bundled recording. After an
incorrect typed choice, the teacher gave a clue and showed a review
due the next day. Asking why produced another clue. The test then
revised the answer, chose to observe the same tree on both visits and
opened a fresh problem without its answer showing. The system print
preview opened for the workbook.

## California Grade 1

The first California launch reported an unknown launch state and the
classroom process was absent when the test checked it. The test stopped
before entering Grade 1. The reason for that exit is unverified. On
the restart, the emulator displayed a System UI unresponsive prompt
over the classroom welcome screen. Selecting **Wait** returned focus
to the app and the route continued.

The test opened **Make a paddle like a duck’s foot**, started and stopped
the recording, submitted a wrong choice about feather colour and received
two clues. Correcting the answer and choosing the narrow-versus-broad
blade comparison opened the worked response. **New problem** asked the
learner to design and compare two paddles, with its worked response held
back. The app showed a next-day review date. The native workbook preview
opened and was dismissed. [Device trace](first-science-device.txt)

Use `tools/check-emulator.py --device SERIAL --first-science england`
or `us` on a fresh disposable classroom. The procedure checks the
scheduled date and launches the workbook preview. The native test did
not save a PDF or advance the Android clock. Chromium covers the saved
review rotation and empty worksheet cells.

## Fresh build

A fresh Git export using the same host, toolchain and dependency caches
reproduced the ordered unsigned AAB and universal unsigned APK byte for
byte. Both builds passed 186 Node tests, the export verified both
download archives and all ten rehearsal checksums passed.
[Comparison](first-science-comparison.json) · [Checksums](first-science-SHA256SUMS)

## Release gates

The inventory for this build contains 3,055 unreviewed entries. Since
`7711066`, six course entries and six lesson recordings were added,
six existing course entries changed and one spoken download file was
added. All 221 collected dependency source texts matched.
[Rights inventory](first-science-rights-summary.json) · [Inventory changes](first-science-rights-delta.json)

The browser and Android checks use synthetic responses. Physical
devices, natural speech, independent educator and family evaluation,
content rights and child privacy review, release signing, version
allocation and Play testing remain open. The account owner reports
verification complete. The rehearsal remains private.
