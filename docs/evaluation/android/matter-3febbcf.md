# Materials and everyday investigations on Android

The private rehearsal uses classroom revision `3febbcf`. It includes the England Year 5 separation course, the California Grade 5 conservation-of-matter course and the offline discussions about melting ice and echoes. [Primary science evaluation](../primary-matter.md) · [Ice and echo evaluation](../ice-and-echoes.md)

## Package and installation

The ordered unsigned bundle requests 16 KB ZIP alignment. The ARM64 and ARMv7 libraries both use 16,384-byte ELF LOAD alignment, and the universal APK passed the 16 KB ZIP alignment check. Both libraries embed the exact classroom page for this revision and all 1,132 recordings. The bundle requests no internet or microphone access. The compiled rules exclude nine storage domains each from cloud backup and device transfer. That check covers the declarations. Physical backup and restore remain untested. [Package report](matter-3febbcf-packages.json) · [Android page-size verification](https://developer.android.com/guide/practices/page-sizes)

Four temporary-key splits installed on the Android 16 Google APIs 16 KB Pixel 6 emulator with Wi-Fi off and airplane mode on. The x86-64 system image used ARM64 translation and WebView 133.0.6943.137. The ARM64 library, DEX and checked assets read back from the device matched the bundle. [Installed payload report](matter-3febbcf-installed.json)

## Course journeys

The England **Choose a sieve or a filter** and California **Trace what left the scale** lessons each opened through the normal course selectors. Each practical exposed its blank results table. Both lesson recordings played and stopped, and the comparison reported Maya then Daniel. Returning to the unfinished method stopped replay. After a new problem, the teacher responded to a typed detail with an authored question and showed the worked explanation only when requested. The playback check reads Android player state and visible status. Human listening remains unverified. [Device trace](matter-3febbcf-device.txt)

The standalone ice and echo investigations showed a unit clue for the bare numbers and accepted the complete typed phrases “Twelve minutes” and “Eight meters.” Each then opened a question about how to test the idea. The Android app used its written tutor for these paths. [Device trace](matter-3febbcf-device.txt)

To repeat on the disposable Pixel 6 emulator, use `tools/install-emulator.sh` for test-signed splits and `tools/check-installed-splits.py` for identity. Run `python3 tools/check-emulator.py --device SERIAL --matter-teacher-comparison england`, then reset only the classroom on the disposable emulator and repeat with `us`. Use `--everyday-comparisons` on a fresh classroom for the independent investigations.

## TalkBack

On a cold launch of the saved California lesson, TalkBack requested the inquiry response, Maya's and Daniel's two named prompts in order, and the original exercise after returning. The first attempt stopped when the classroom lost Android window focus. The retry began with the classroom in the foreground and passed. The silent test engine recorded fixed phrase identifiers and was removed after the check. Audible delivery remains unverified. [TalkBack procedure](../../../tools/talkback-test/README.md#check-the-matter-course-with-talkback) · [TalkBack trace](matter-3febbcf-talkback.txt)

## Local notebook

The installed app recovered a saved synthetic course note from a named notebook on cold start. The discard confirmation preserved the draft on **Cancel** and restored the saved note on **OK**. The notebook stayed absent on two cold starts after interrupting deletion. A new notebook with the same nickname started with an empty course note. [Device trace](matter-3febbcf-device.txt)

## Reproducible rehearsal

The ordered unsigned AAB and the universal unsigned APK matched byte for byte after a fresh Git export of `3febbcf` using the same host and toolchain. The fresh export passed all 200 Node tests and verified both offline browser downloads. All ten frozen files passed the checksum verification. The private package is at `/mnt/protocol-data/OLS-rehearsal-3febbcf`. [Binary comparison](matter-3febbcf-comparison.json) · [Checksums](matter-3febbcf-SHA256SUMS)

## Release status

The private rights inventory contains 3,347 unreviewed entries. Compared with `0185320`, it adds six course entries and 54 recordings and identifies changed hashes for three classroom source files and two spoken-download files. All 221 retained dependency source texts matched by hash. The inventory is bound to both Android binaries and both offline browser downloads. [Rights summary](matter-3febbcf-rights-summary.json) · [Inventory comparison](matter-3febbcf-rights-delta.json)

The bundle retains version code 1000000 for local rehearsal. Final Play version allocation, production signing, Play-delivered checks, rights and privacy decisions, and independent evaluation with educators and families remain open. The account owner reports that developer verification is complete. [Play checklist](../../../store/play/console-guide.md)
