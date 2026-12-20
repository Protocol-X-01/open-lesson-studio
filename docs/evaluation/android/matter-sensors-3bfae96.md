# Android rehearsal for the sensor plots and matter lessons

The restored Android toolchain built classroom revision `3bfae96b8747a27bb703eca0fc3caf6280d12c36`. The build used Rust 1.95.0, JDK 21, Gradle 9.9.2, Android platform 37.0, Build Tools 37.0.0 for package checks and NDK 27.1.12297006. The original Android SDK and dependency caches were inaccessible behind the `/mnt` mount. This run used an isolated SDK, Rust toolchain, Cargo cache and Gradle cache.

Two separate Git exports built with those same tools and caches. The ordered unsigned AABs matched byte for byte, as did the unsigned universal APKs. All 209 Node tests passed in each export and all ten frozen rehearsal checksums matched. [Build comparison](matter-sensors-3bfae96-comparison.json)

| Unsigned output | SHA-256 |
| --- | --- |
| Ordered AAB | `e7a04360cf31aa4c2af67b1a8566608ebef45382583138c2c9ac9cb609bf492f` |
| Universal APK | `d0c5c1e0d4fdd2a6582c9488ed774404ed1d3f2b872d38f04b1341adca155bee` |

The AAB requests `PAGE_ALIGNMENT_16K` and the unsigned APK passed `zipalign -c -P 16 4`. Each ARM library embeds 1,204 files, including all 1,202 lesson recordings and classroom HTML SHA-256 `662fcd60bd6a57b76dd9d5ca47074b328d502852477369ec9db2122d37206043`. All inspected ELF LOAD segments align to 16,384 bytes. Both formats package disabled backup flags and nine exclusions each for cloud backup and device transfer. [Package checks](matter-sensors-3bfae96-packages.json)

Four temporary-key splits installed in a disposable Android 16 API 36 emulator with 16,384-byte pages, ARM64 translation, and WebView 133.0.6943.137. Airplane mode was enabled and Wi-Fi disabled. The installed ARM64 library, DEX and 31 assets matched the bundle. [Installed payload readback](matter-sensors-3bfae96-installed.json)

## California Grade 8 sensor plots

The app traced `(5, 20)` in **Recover the start of a sensor log** and `(4, 16)` in **Compare two sensors fairly**. In each lesson, asking “Can I divide the volume by the time” produced the written guidance about elapsed time between readings. Returning to the original method restored the question and the selected point. The first attempt scrolled the wrong way before opening the second lesson. After adjusting the test and cold-launching the app, both plots passed in one run. [Native test trace](matter-sensors-3bfae96-device.txt)

In **Check each input in a trail log**, TalkBack requested the table question, retry clue and corrected explanation through the temporary silent speech fixture. The first run stopped at the optional Accessibility Suite notification prompt. After declining it and cold-launching the classroom, the keyboard route completed. This test covers the trail table. The plotted points were checked through Android controls above. [TalkBack phrase trace](matter-sensors-3bfae96-talkback.txt)

## Matter workbooks saved from Android

A second disposable Android 16 rehearsal installed four temporary-key splits produced from the frozen AAB above. The emulator reported 16,384-byte pages, ARM64 translation and WebView 133.0.6943.137. Airplane mode was enabled and Wi-Fi was off during the test. Installed payloads matched the same ARM64 library, DEX and 31 assets.

The system picker saved three PDFs. Each contained both of its regional practicals, their prompts and result tables with empty cells. The first job included the synthetic course note. The next job used the blank workbook action in the same classroom session, with that note still visible on screen. The saved workbook omitted the note. The California blank workbook also omitted the note entered in its own session.

| Saved PDF | Pages | SHA-256 |
| --- | --- | --- |
| England A5 with synthetic working | 13 | `eb2ab2017324a3d0ee2d58e75da9dfedb6ba0b56f8909705feb9976686291521` |
| England blank A4 | 7 | `2d6ff6bb7021db9b578dc10848a9c0c199e3701a577c5129cb26b647e9e21472` |
| California blank US Letter | 8 | `fde6746270e6d89e658b3e1606a36f195fb74c1d6f7dd75057205e7e4cf767ad` |

The California practical and its evidence questions fit on page five. Page six carries only the bottom rule from its writing area. This pagination defect adds an unnecessary sheet. The England A4 drying practical fits on one page. In A5 its preparation and evidence span two pages, with the results table and both questions on the second page. [Pagination correction and later Android export](workbooks-4cab51b.md)

Run `python3 tools/check-emulator.py --device emulator-5588 --matter-workbook england --workbook-with-answers` on a fresh classroom installed on the disposable 16 KB emulator. For the blank workbook, use **Print course workbook** in the same session with the synthetic working still present. On a fresh classroom, use `--matter-workbook us` for California. Choose **Save as PDF** in Android Print Spooler, save through the system picker, and pull the saved file from the emulator. Run `python3 tools/check-matter-workbook.py england /path/to/workbook.pdf --with-answers` on the England answers file. Omit `--with-answers` on both blank files and use `us` for California.

## Distribution review

The new private inventory binds all four downloads and contains 3,426 unreviewed entries. All 221 dependency source text digests match the previous inventory. The rights checker confirmed that the decisions remain pending. The local unsigned rehearsal retains version code `1000000`. Physical device testing of this build, the workbook pagination fix, restore and migration, final version code, release signing, and Play delivery remain open. [Inventory summary](matter-sensors-3bfae96-rights-summary.json) · [Inventory comparison](matter-sensors-3bfae96-rights-delta.json)
