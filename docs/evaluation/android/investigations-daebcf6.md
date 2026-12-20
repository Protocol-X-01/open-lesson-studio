# Android rehearsal for the physics investigation self-checks

Both clean Git exports of `daebcf6` produced byte-identical unsigned packages on the same host. They shared the Android SDK and downloaded dependencies. Each build passed 213 Node tests and the ordered bundle's 715 payload checks. The embedded classroom SHA-256 is `8f39a78c94dae1589825f383b9a9a0711276362a134c7116b4d9565238490ae7`, matching both offline browser downloads. [Build comparison](investigations-daebcf6-comparison.json) · [Package report](investigations-daebcf6-packages.json)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `2a76f0db7e3f9b6cc631433c573c225310cab2d8327ce70a643391b93d98604b` |
| Universal APK | `62d9600724b191e4f71102cadf111e6d726b937b6719869980154f514caf5323` |

The ordered bundle requests 16 KB ZIP alignment, the APK passed the 16 KB ZIP alignment check, and all four LOAD segments in each ARM library have 16 KB alignment. Both ABIs contain 1,288 verified classroom paths. Compiled rules exclude nine data domains from cloud backup and nine from device transfer. The installed emulator reported only its signature-protected receiver permission. Four temporarily signed splits matched the bundle's ARM64 library, DEX and 31 untransformed assets, including 30 dependency credit files. [Installed split readback](investigations-daebcf6-installed.json)

The first build stopped after an Android library requested SDK Platform 36. Installing that platform alongside 37.0 allowed Gradle to configure both the library and the app. The build used Rust 1.95.0, Node 24.22.2, OpenJDK 21, Gradle 9.9.2, Android NDK 27.1.12297006 and Bundletool 1.18.3. A private checksum manifest verified ten files.

## Native walkthroughs

On the Android 16 emulator with 16 KB pages and WebView 133.0.6943.137, both regional lessons opened and closed their worked comparisons on request. Airplane mode was on and Wi-Fi was off. The first California run lost the emulator connection after lesson selection. A cold restart and reset of the disposable app's synthetic data allowed the complete repeat.

The Android print picker saved six-page Letter PDFs for the England blank workbook and the California personal workbook. Both kept the worked investigation in the answer section. The England export excluded the synthetic note. The California export included it exactly once, in the first lesson's working space. Installed code, assets and package-manager readback matched before and after both prints.

| PDF | SHA-256 |
| --- | --- |
| England blank | `6c04da1f3cb9e2ffaa9f6bfc954f50337d26d9ad2094994c9c32dff483b65fcc` |
| California personal | `7e411c8267d2dea669cc5c23dd9fb060da113dd824f5d325b85886b1f8528627` |

Use `tools/check-emulator.py --upper-physical england --physics-investigation --physics-workbook` with the isolated emulator's device flag. Use `us` and add `--workbook-with-answers` for California. Verify the saved PDFs with `tools/check-workbooks.py --pdf` and the matching course ID.

On the physical Android 15 ARM64 phone with 4 KB pages, the temporarily signed universal APK opened the welcome policy before age selection. Its installed digest matched the signed test file. England's circuit lesson displayed the prediction and its uncertainty after opening **Check your investigation**, and hid the worked text when the disclosure closed. The temporary app was removed afterwards and Package Manager confirmed its absence. The phone check covered the visible lesson and policy and did not exercise the system print or voice services.

## Release evidence

The frozen inventory accounts for 3,523 pending rights decisions. Relative to `1424bb7`, 3,499 rows matched, eight changed and 16 were added. All 221 native dependency source-text fingerprints matched. [Rights summary](investigations-daebcf6-rights-summary.json) · [Rights comparison](investigations-daebcf6-rights-delta.json)

These are private rehearsal packages with a development version code and temporary test signatures on devices. The final signed build, Play delivery, human listening and accessibility evaluation, independent learner sessions, child privacy review and recorded rights decisions remain open. [Privacy evidence](../../../store/play/privacy-evidence.md) · [Play checklist](../../../store/play/console-guide.md)
