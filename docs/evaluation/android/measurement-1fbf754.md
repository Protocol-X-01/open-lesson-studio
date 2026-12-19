# First-year measurement on Android

This private rehearsal uses classroom revision `1fbf754`. It includes
the first-year mathematics additions and the four narrated measurement
setups. The bundle also contains the Key Stage 3 and Grade 7 English
examples added since the previous rehearsal. The device journeys here
cover first-year mathematics. [Lessons and desktop verification](../first-maths.md)

The ordered unsigned AAB requests 16 KB alignment. Its ARM64 and ARMv7
libraries each contain 876 verified classroom paths, including the
exact classroom HTML, the recording manifest and 874 recordings. The
ELF and universal APK alignment checks passed. The bundle requests
neither internet nor microphone permission. The rehearsal version code
is 1000000. [Package inspection](measurement-packages.json)

Four splits signed with a temporary test key passed signature and
alignment checks. They installed on a disposable Pixel 6 emulator
running Android 16 with 16,384-byte pages, ARM64 translation and
WebView 133.0.6943.137. Airplane mode was on and Wi-Fi was off.
The installed library, DEX and 31 assets matched the ordered bundle.
[Installed split inspection](measurement-installed.json)

In England’s **Stand the cups side by side**, both setup observations
matched the lesson. Android’s audio service reported an active player
for each recording. Moving the cup stopped the first clip, and the
listening toggle stopped the second. Both stopped before their normal
end. The teacher gave two different clues after an incorrect answer.
The revised answer and method opened the plant-height transfer
problem with its worked response still closed.

In California’s **Measure a path in equal tiles**, the narration
started in both states and stopped early when the model changed or
the learner activated **Stop listening**. The teacher responded to
counting the gap as a tile with two different clues, accepted the
revised choice and method, then opened a new tile task.

The first California check could not distinguish stopping playback
from natural completion. A restart was interrupted by an Android
System UI unresponsive dialog over the welcome screen. The final
check used fresh accessibility bounds after playback started and
observed both clips stop early. The voice test does not establish
audible quality or overall startup reliability.
[Device trace](measurement-device.txt)

Run `python3 tools/check-emulator.py --device SERIAL --measurement-model england`
or use `us` on a separately reset classroom. The test requires a
disposable Pixel 6 emulator with airplane mode on and Wi-Fi off.

## TalkBack

TalkBack 16.0.0.738667889 announced the action button in each lesson.
After keyboard activation, it sent both sentences describing the
changed setup to a silent test engine. The England recording met the
measurement assertions before the script continued into an unrelated
stream test. The script now exits after the measurement check, and
the California run completed using that correction. The engine
recorded fixed phrase IDs and did not assess audible speech or touch
gestures. It was removed before emulator shutdown.
[TalkBack trace](measurement-talkback.txt) · [Repeat procedure](../../../tools/talkback-test/README.md#check-the-first-year-measurement-changes-with-talkback)

## Fresh build and rights review

A fresh Git export using the same host, toolchain and dependency caches
reproduced the ordered unsigned AAB and unsigned universal APK byte for
byte. Both builds passed 186 Node tests. The export verified both
downloads, and all ten rehearsal checksums passed.
[Binary comparison](measurement-comparison.json) · [Checksums](measurement-SHA256SUMS)

The private review inventory contains 3,071 unreviewed entries. Since
`357ea48`, it adds six lessons and ten recordings, including four
setup descriptions. It changes six course entries, four classroom
sources and four spoken-download files. The 221 dependency source texts
matched by hash. [Inventory summary](measurement-rights-summary.json) · [Inventory comparison](measurement-rights-delta.json)

The tests use synthetic inputs on an emulator. Physical Android,
natural speech, independent educator and family evaluation, content
rights, child privacy review, production signing and Google Play
testing remain open. The account owner reports verification complete.
