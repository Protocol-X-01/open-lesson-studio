# Android rehearsal for checking maths claims and printing workbooks

The private Android rehearsal uses revision `81cb62d`. Its embedded classroom SHA-256 is `2bb163fe7b516e78a0336eecaf6befd7b7b1198aa4d744e7331df9d9e01d8ee8`, shared by the offline and spoken browser downloads. [Browser download hashes](../browser-rights-4f06bf2.json) · [Package report](maths-81cb62d-packages.json)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `bdf9283dca47d90a31e6d08407224a4c4fb2813e6889423c598dff8852eb6296` |
| Universal APK | `085b6c293e81e2740d4f49e5e8d69cafe6e766ac5624cd19c5d3d5da21408542` |

The package verifier counted 1,266 embedded paths per ARM architecture and 30 credit files. The APK passed 16 KB zipalign, the bundle requested 16 KB alignment and both ARM ELF libraries used 16,384-byte load alignment. DEX matched across the raw bundle, ordered bundle and APK. Each compiled manifest disabled backup and excluded nine cloud-backup and nine device-transfer domains. [Android 16 KB guidance](https://developer.android.com/guide/practices/page-sizes#test)

The build environment used Rust 1.95.0, Node 24.22.2, npm 12.0.1, JDK 21.0.13.1, Gradle 9.9.2, NDK 27.1.12297006 and Android Build Tools 37.0.0 for package verification. Gradle used Build Tools 36.0.0 during compilation. The package uses rehearsal version code 1000000, minimum API 24 and target API 37.

Two separate Git exports on the same machine, each with a fresh project and Rust target directory, reproduced the ordered AAB and universal APK byte for byte. The builds shared SDK and dependency caches. Each passed all 213 classroom tests and verified the ordered bundle against 715 original payloads. All nine files listed in the private rehearsal checksum manifest matched. [Package comparison](maths-81cb62d-comparison.json)

Two disposable Pixel 6 emulators ran Android 16 API 36 with 16 KB pages, WebView 133.0.6943.137 and ARM64 translation on x86_64. Both used airplane mode with Wi-Fi off. Each installation's four temporary-key splits matched the ARM64 library, DEX and 31 assets from the ordered bundle before and after the walkthroughs. The only requested permission was the signature-only dynamic receiver permission. [Installed split readback](maths-81cb62d-installed.json)

## Maths predictions on Android

On England's clearance lesson the teacher started from the fictional claim about the crown. On California's Algebra I lesson it started from the claim about dividing a two-week growth factor. Both walkthroughs used two incorrect predictions, a smaller example, and a return to the original prediction choices in the same order. They then tried an incorrect evidence reply and corrected it. Each explanation appeared only after the applicable reasoning. California accepted the typed forms `510 signups` and `360 signups`. [Native prediction trace](maths-81cb62d-predictions.txt)

Run the same test on an already installed, fresh English classroom on a disposable Pixel 6 emulator. Use `england` or `us` for `region`. The test needs Android CLI 1.1.17205650 and a 1080 × 2400 device in airplane mode with Wi-Fi off.

```sh
python3 tools/check-emulator.py --device "$serial" --secondary-maths "$region" --upper-maths --maths-prediction
```

## Keyboard and TalkBack

After a cold launch in England, keyboard navigation opened the saved model-arch lesson and its plot. TalkBack 16.0.0.738667889 sent the question and all five coordinate labels to the silent test engine, with the axis names, units and exact values. The test captured speech requests. Human listening and an independent learner session remain pending. [TalkBack trace](maths-81cb62d-talkback.txt)

## Native workbook exports

Both regional workbooks were saved through Android's **Save as PDF** and checked as seven-page US Letter files. England's blank export omitted the synthetic working present in the lesson. California's personal export kept it once, in the correct lesson. The prediction and evidence prompts appeared in their lessons, with worked explanations in the separate answers section. [Workbook results and hashes](maths-81cb62d-workbooks.txt)

California's first two save attempts failed on the smaller emulator configuration. Android's low-memory killer reclaimed the WebView renderer during the second save, and the print service reported that the printing app had exited. After a cold reboot with the AVD memory setting raised from 2,048 to 4,096 MB, the same installed app saved a complete PDF. Printing on a lower-memory physical phone remains unverified.

## Release review

The exact distribution inventory contains 3,494 rows. Against `827b2f2` five changed, comprising two classroom sources, two course entries and one spoken download entry. All 221 native source-text fingerprints matched. All 3,494 rights decisions are pending. [Rights inventory](maths-81cb62d-rights-summary.json) · [Inventory comparison](maths-81cb62d-rights-comparison.json)

On 20 December the listed public privacy page returned the older digest recorded in the Play review. The current public privacy text, final store declarations, approved rights decisions, upload signing and version allocation, Play-delivered installation and independent educator and family evaluation remain release gates. Earlier physical phone checks are tied to their own builds. [Privacy evidence](../../../store/play/privacy-evidence.md) · [Play Console guide](../../../store/play/console-guide.md)
