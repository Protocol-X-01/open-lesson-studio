# Android rehearsal for the upper-secondary maths classroom

The `e376d0f` classroom includes the plot restoration, button contrast fix and checks that reject different compiled DEX in the Android bundle and APK. The same classroom SHA-256 `fb9c75d740d7cbc889cedc04fd1d1a40eed6c315cf55d5efad273841b8644552` was verified in both browser downloads and both packaged ARM libraries. [Browser download hashes](../browser-rights-e376d0f.json) · [Package report](upper-maths-e376d0f-packages.json)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `5ba1c27f60d3bd6c92fb4843da96aecdeb35fe6f3e1def4af03eefe54fa0ea14` |
| Universal APK | `37ae057e6acd6dd0002350631ddff49b8064c7a80df4c373487bf7599c828828` |

Both ARM libraries report 16,384-byte load alignment. The universal APK passed 16 KB zipalign and the AAB requests 16 KB alignment. The raw AAB, ordered AAB and APK have the same DEX digest. Each compiled manifest disables backup and excludes nine domains each for cloud backup and device transfer.

Four temporarily signed splits installed on an offline Android 16 emulator with 16,384-byte pages and translated ARM64. Readback matched the native library, DEX and 31 assets, including 30 credits files. The installed app had the signature-only dynamic receiver permission, with no Internet or microphone permission. The install used version code 1000000, minimum API 24 and target API 37. [Installed split readback](upper-maths-e376d0f-installed.json)

During California's first Algebra I lesson, the Android capture shows the dark label on idle **Trace (2, 100)** and the light label on selected **Trace (3, 125)**. The board retained the written axis and value description below the buttons. [Installed view](upper-maths-e376d0f-trace.png)

Both browser downloads also passed 24 checks of blank and personal workbook PDFs across A4, Letter and A5. Text and page breaks matched the earlier retained PDFs in all 12 corresponding layouts in each download. [Earlier native workbook exports](upper-maths-4704689-paper.md)

The California walkthrough typed a question about equal percentage growth, compared Maya's and Daniel's approaches, checked Android playback start and finish, and restored the original question, choice order and selected point. It revised an incorrect method and separately requested feedback for a new problem. England's corresponding restoration and the five coordinate labels with TalkBack are recorded at the preceding revision. [California device trace](upper-maths-e376d0f-california.txt) · [England and TalkBack rehearsal](upper-maths-2ee426b.md)

## Reproduction and release review

Separate source exports and Cargo targets produced identical ordered AAB and unsigned APK bytes on the same host. The second target started empty. Both builds passed 210 Node tests, the embedded-classroom check and the Android package checks. All ten frozen rehearsal checksums matched. [Byte comparison](upper-maths-e376d0f-comparison.json)

The private inventory has 3,494 pending rights decisions. Relative to the `4704689` rehearsal, two classroom source rows changed and all 1,264 recording fingerprints and 221 dependency texts matched. [Rights inventory summary](upper-maths-e376d0f-rights-summary.json) · [Inventory comparison](upper-maths-e376d0f-rights-comparison.json)

Physical-device testing of this build, independent educator and family evaluation, child privacy review, production signing and Google Play testing remain open.
