# California matter workbook pagination on Android

The classroom at `4cab51b` gives each practical evidence question two ruled lines and keeps the question and lines together during pagination. Tighter practical heading spacing lets the California scale investigation fit on a single US Letter page. The [earlier 3bfae96 workbook](matter-sensors-3bfae96.md#matter-workbooks-saved-from-android) placed a lone bottom rule on page six.

Separate source exports with separate Cargo target directories produced byte-identical ordered unsigned AABs and universal APKs on the same host. Both builds passed all 209 Node tests and the package checks for both ARM ABIs, including 16 KB alignment. A shared-target attempt omitted Tauri's generated Kotlin activity in the second export. The successful rebuild used a fresh Cargo target. [Build comparison](workbooks-4cab51b-comparison.json)

| Unsigned output | SHA-256 |
| --- | --- |
| Ordered AAB | `44f038b7eb73fd8b3f9203e16c097bf22a38fa594006937e78cba1b895bacd38` |
| Universal APK | `29757e8ca396f5b146faf6c241517098b2593ab7b5981690f0a04ee10d9c1b66` |

Four temporary-key splits installed on a disposable Android 16 API 36 emulator. It reported 16,384-byte pages, ARM64 translation, and WebView 133.0.6943.137. Airplane mode was enabled and Wi-Fi was disabled. The installed ARM64 library, DEX and 31 assets matched the bundle. [Installed payload readback](workbooks-4cab51b-installed.json)

The first Print Spooler preview showed seven pages. That save created an empty file. Android logged that the print service tried to finish the job when the app process was frozen. Another press of **Print course workbook** in the same session did not reopen preview. On a cold restart, the same lesson and print route saved a valid seven-page Letter PDF through the system picker.

Page five of the saved PDF contains the scale investigation, its empty results table, both evidence questions and four writing lines. PDF text extraction found both practicals, feedback, text on all seven pages, and no synthetic working. The PDF SHA-256 is `e076e17a5bcda9a666c0f7d7d80fb58c472ff27a095e17f28ab3ec39d4b7c207`. This covers the pagination correction after a cold retry. Physical-device export remains open. [Later same-session recovery test](print-recovery-b3209f2.md)

The frozen rehearsal includes both exact browser ZIPs and both unsigned Android formats. All ten checksums matched. The private rights inventory has 3,426 pending rows. All 221 dependency source texts matched the previous rehearsal. [Package checks](workbooks-4cab51b-packages.json) · [Rights summary](workbooks-4cab51b-rights-summary.json) · [Rights comparison](workbooks-4cab51b-rights-delta.json)
