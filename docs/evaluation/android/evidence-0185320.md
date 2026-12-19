# Upper primary English on Android

The local rehearsal uses classroom revision `0185320`. It includes the England Year 6 repair café course, the California Grade 4 mural course and the independent physics discussions added since the previous Android rehearsal. The browser and optional speech service have their own evidence. [English coursework evaluation](../primary-evidence.md) · [Independent questions and spoken follow-ups](../independent-questions.md)

## Package and installation

The ordered unsigned bundle requests 16 KB ZIP alignment. Both ARM libraries have 16,384-byte ELF LOAD alignment and contain the verified classroom HTML, manifest and 1,078 recordings. The universal APK passed the 16 KB zipalign check. The build has version code 1000000 and no internet or microphone permission. Its compiled Android rules exclude nine domains each from cloud backup and device transfer. These checks establish the packaged declarations. Hardware backup and restore remain untested. [Package report](evidence-0185320-packages.json)

All four temporary-key splits passed signature and alignment checks and installed on a Pixel 6 emulator with 16,384-byte pages, Android 16 and WebView 133.0.6943.137. The installed ARM64 library, DEX and 31 checked assets matched the bundle. This emulator runs ARM64 code through translation on an x86-64 system image. [Installed payload report](evidence-0185320-installed.json)

## Device results

In England’s **Separate the count from the judgement**, the virtual teacher responded to the question about a numeric claim. In California’s **Find the writer’s vantage point**, it responded to the question about quoting a witness. Both course narrations played and could be stopped. The comparison showed Maya and Daniel, then reported Maya before Daniel during playback. Replay stopped when returning to the original method question. Each new transfer passage stayed open for an attempt and the teacher responded with an authored question after the learner gave a detail.

The first California comparison finished audio playback but the layout poll missed the opening speaker status. The repeat sampled status before polling the Android audio service and captured both speakers in order. This verifies player state and visible board behaviour on the emulator. Human listening and physical Android remain unverified. [Device trace](evidence-0185320-device.txt)

## Clean export

The ordered unsigned AAB and universal unsigned APK matched byte for byte in a fresh Git export of `0185320` on the same host with the same SDK, toolchain and dependency caches. Both builds passed 198 Node tests. The fresh export verified both offline browser downloads. [Binary comparison](evidence-0185320-comparison.json) · [Rehearsal checksums](evidence-0185320-SHA256SUMS)

## Repeat the device procedure

Use a fresh disposable **OLSPrimary018** Pixel 6 emulator with the Android 16 Google APIs 16 KB image. Enable airplane mode and turn off Wi-Fi. Install the splits from the ordered unsigned bundle with `tools/install-emulator.sh` and confirm their identity with `tools/check-installed-splits.py`. The installer uses a temporary test key.

Run `python3 tools/check-emulator.py --device SERIAL --evidence-teacher-comparison england`. Reset only the classroom app on the disposable emulator and repeat with `us`. The test finds the course through the regular selectors, starts and stops a lesson recording, asks the virtual teacher a question and opens a two-teacher comparison. It also checks the return to the unfinished method and the transfer task. [Android 16 KB verification guidance](https://developer.android.com/guide/practices/page-sizes)

The [TalkBack procedure](../../../tools/talkback-test/README.md#check-the-new-english-evidence-discussions-with-talkback) restored the saved California lesson on a cold launch. After declining Android Accessibility Suite’s optional notification prompt, Tab and Enter reached the inquiry and the comparison. TalkBack requested the named Maya and Daniel prompts in order and the full original exercise after returning. The silent fixture logs only fixed phrase identifiers, so this demonstrates requests to the synthesis service. The test engine and accessibility settings were removed afterward. [TalkBack trace](evidence-0185320-talkback.txt)

## Rights and release status

The private inventory is bound by hash to both Android packages and both browser downloads. It lists 3,287 items for review. Compared with `c3ac225`, it adds 12 lesson entries and 108 recordings and identifies changes to three classroom source files and four spoken-download files. All 221 retained dependency source texts matched by hash. The inventory lists the current review workload. Rights clearances remain open. [Inventory summary](evidence-0185320-rights-summary.json) · [Comparison](evidence-0185320-rights-delta.json)

The rehearsal stayed local and used temporary emulator keys. Physical-device checks, independent educator and family evaluation, privacy review, production signing and Play testing remain open. Developer verification is complete according to the account owner. See the [Play checklist](../../../store/play/console-guide.md) for the remaining checks.
