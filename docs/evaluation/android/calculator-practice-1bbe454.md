# Tentative calculator replies on Android

Classroom revision `1bbe454f8fe5ea6f6fb24f94c648c0bd51af2f5c` keeps a tentative result editable and gives a clue in the status associated with the result field. The active calculation and its controls stay in place. [Browser and speech rehearsal](../teaching-modes.md#tentative-replies-in-calculator-practice)

## Earlier installed build

On `efac976`, the classroom accepted a correct value phrased as a question and immediately showed the worked area conversion. Its installed splits matched the earlier retained bundle used for the comparison.

## Emulator setup

The test used an offline, disposable Android 16 emulator with 16 KB pages, ARM64 translation and WebView 133.0.6943.137. The Play upload key was outside the rehearsal. The app used temporary test signatures for installation. [Android page-size guidance](https://developer.android.com/guide/practices/page-sizes)

The revised classroom kept four tentative area replies editable, checked a wrong area, and accepted the explicit corrected value in square centimetres. A tentative equivalent fraction stayed open until the learner submitted the value explicitly. The review schedule stayed unchanged. Installed split readback matched the ordered bundle before and after the tests, including the ARM64 library, DEX and 31 assets.

TalkBack activated **Ask Maya** and requested the clue once after the button label. The draft and focus stayed in the result field. The separate England GCSE graph check also requested the fresh question once after **Try a different row**. A silent fixture captured these speech requests. Human listening, physical Android and iOS accessibility checks remain open.

## Disposable signing rehearsal

A local test key signed a copy of the ordered bundle. The upload verifier matched all 715 payloads and the test certificate. JDK signature verification and Bundletool validation passed. Bundletool still reported `PAGE_ALIGNMENT_16K`. The test key and signed copy were removed after verification.

## Reproducible unsigned packages

Two clean exports with separate Cargo targets reproduced both packages byte for byte on one Linux host. Each build passed 250 Node tests. Both packaged ARM libraries passed 16 KB ELF alignment checks. The universal APK and the installed ARM64 test split passed 16 KB ZIP alignment.

| Package | SHA-256 |
| --- | --- |
| Ordered AAB | `c3777018faa33339966d75ca8ee620bf08954d669fef63e6ba75cdbe51aab499` |
| Universal APK | `7dd40aaab321c68a189e5f2f228697307932753006d491de8996be7ea546f39b` |

All ten retained checksums passed. Both browser ZIPs match the independently checked calculator downloads. The exact Android rights inventory has 4,905 unreviewed rows. Compared with the previous candidate, three classroom source entries and one spoken-download entry changed. All 221 collected dependency source texts match. The public privacy URL still serves older wording without the device speech-service handoff. Rights and child privacy review, independent educator and family evaluation, production signing and Play testing remain open. [Public privacy policy](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Play release checklist](../../../store/play/console-guide.md)
