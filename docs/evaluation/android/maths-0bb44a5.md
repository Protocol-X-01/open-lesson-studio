# Secondary maths on Android

The private rehearsal at `/mnt/protocol-data/OLS-rehearsal-0bb44a5` contains the unsigned Android App Bundle and universal APK from classroom revision `0bb44a5`, alongside both offline browser ZIPs. The two Android files matched byte for byte after rebuilding a clean Git export on the same host with the same toolchain. Both builds passed 204 Node tests. [Binary comparison](maths-0bb44a5-comparison.json) · [Rehearsal checksums](maths-0bb44a5-SHA256SUMS)

Both ARM libraries use 16,384-byte ELF LOAD alignment and embed the exact classroom page and all 1,186 recordings. The ordered bundle requests 16 KB ZIP alignment, and the universal APK passed the ZIP alignment check. The compiled rules exclude nine storage domains each from cloud backup and device transfer. The only requested permission is the app's signature-protected receiver permission. [Package report](maths-0bb44a5-packages.json)

Four temporarily signed splits installed on a disposable Android 16 Google APIs Pixel 6 emulator with 16 KB pages, airplane mode on and Wi-Fi off. The x86-64 emulator used ARM64 translation and WebView 133.0.6943.137. The installed ARM64 library, DEX and 31 packaged assets matched the unsigned bundle on readback. [Installed payload report](maths-0bb44a5-installed.json)

## Offline maths walkthroughs

The England **Keep the equation balanced** and California **Check each input in a trail log** lessons opened through the regional course selectors. Each played and stopped its embedded narration. On the California board, the table caption, distance heading and both trail codes were present in the Android accessibility layout. Selecting the conflicting-distance interpretation opened a clue, and revising it showed the explanation. Both courses accepted a definite typed revision, kept the board open for a mixed reply and withheld the worked answer to the fresh problem until requested. The audio check observes player state. Typing was injected through the Android input command. [Selected device trace](maths-0bb44a5-device.txt)

From a fresh installation on the disposable offline emulator, run `python3 tools/check-emulator.py --device SERIAL --secondary-maths england`. Reset only the classroom on this disposable emulator before repeating with `us`.

## TalkBack

TalkBack 16.0.0.738667889 requested the Grade 8 table question, the retry clue and the corrected explanation in order on a cold start with the saved lesson. The first two runs lost the foreground to Android Accessibility Suite's notification prompt. After declining notifications on the disposable device, the keyboard route passed. The check uses a temporary silent engine to record known phrase identifiers. It does not measure audible delivery, table-cell traversal, live microphone input or performance on physical devices. [TalkBack trace](maths-0bb44a5-talkback.txt) · [Repeat the test](../../../tools/talkback-test/README.md#check-the-grade-8-function-table)

## Private rights inventory

The inventory at `/mnt/protocol-data/OLS-review-0bb44a5` binds 3,408 unreviewed entries to the four frozen downloads. Compared with `3febbcf`, it adds six lesson entries and 54 recordings and identifies the changed classroom and spoken-download inputs. The 221 retained dependency source texts matched by hash. The compiled dependency set was checked against the locked Cargo graph for both ARM targets. [Inventory summary](maths-0bb44a5-rights-summary.json) · [Inventory comparison](maths-0bb44a5-rights-delta.json)

## Remaining release work

The version code remains 1000000 for this local rehearsal. Production signing, Play-delivered testing, physical-device testing, an actual backup and restore, independent educator and family evaluation, and final content-rights and privacy decisions remain open.
