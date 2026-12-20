# Reverse prices on Android

This rehearsal covers classroom revision `475fe7dd4cdc92f0d4f8e471a92a4a1677279a49`, including the reverse-price exercises and the punctuation and currency words observed in [confirmed speech transcripts](../reverse-percentages-speech.md).

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `38883e7846577d38967713fae38d99811bed0c2401205f226cdbe21d0502a9d6` |
| Universal APK | `0dbf05ca0eb5bc9e33da43e926fe32f0e3bd8092848c6382f3f7873f1941a92b` |

Two clean source exports with separate Cargo targets reproduced both unsigned files byte for byte on one host. Each export passed all 234 classroom tests.

The build targets API 37 and uses rehearsal version code 1000000. Both ARM libraries have 16,384-byte ELF load alignment. The universal APK and the locally signed ARM64 split passed 16 KB ZIP alignment checks. Each ARM library contains 1,404 verified classroom paths. The compiled rules exclude all nine domains from cloud backup and device transfer.

## Android 16 emulator

The disposable emulator reported 16 KB pages and WebView 133.0.6943.137. It used ARM64 translation with airplane mode enabled and Wi-Fi off. The installed ARM64 library, DEX and 31 sampled assets matched the bundle before and after the lesson and backup checks. The welcome screen opened the bundled privacy notice. The classroom gave a clue for the British question without revealing £105, then worked through that result, the $80 increase example and the $150 example with two successive cuts. All inputs were typed.

Android’s offline LocalTransport rejected the classroom as ineligible for backup. A separate control app backed up its synthetic marker. After the marker was changed, the restore selected only the control app and restored the original marker. The control was removed and the previous backup settings were restored. Cloud backup and transfer between real devices require their own checks.

The TalkBack check remains incomplete. The first attempt stopped before installation because the package filter also matched a system overlay. After correcting the filter and reopening the worked answer, the test instrumentation crashed and recorded no matching speech requests. A subsequent cold launch did not reach the teacher control in the automated walkthrough. The disposable fixture was removed and the emulator was shut down.

## Physical phone browser

Both downloads ran in Chrome 159.0.8154.109 on an ARM64 Android 15 phone with 4 KB pages and a 406 CSS-pixel viewport. Each archive matched the committed bytes. Its classroom was served to Chrome through USB loopback. The owned test tab blocked external HTTP requests.

Robin gave a hint without revealing the price in three typed examples. The worked explanations recovered £105 from a 20% cut, $80 from a 25% increase and $150 from successive 10% and 20% cuts. The review snapshot stayed unchanged. The browser-wide debugging connection timed out. A new tab with its own debugging connection passed both downloads. The test used that tab only, with no handset app install or update. It measured written replies and left audio and microphone behaviour untested on the handset. A separate calculator check found a remaining phrasing gap. The shortened wording “reduced by 10%, then by 20% on the new price” did not match the calculator. The walkthrough repeated “reduced” for the second change. The [later browser and server fix](../reverse-percentages.md#shortened-wording-and-the-review-card) covers the shortened wording. The native rehearsal on this page predates that fix.

## Release checks

All ten frozen files passed their SHA-256 checks. The Android rehearsal and both browser downloads match the intended classroom source. The rights inventory still has 4,040 unreviewed entries. Compared with `f6d60f3`, the calculator source, one lesson and one spoken-download entry changed. The other 4,037 entries and all 221 dependency source texts match the previous inventory.

The captured public privacy page still differs from the bundled notice. It lacks the wording describing Android’s installed read-aloud service. The [Play release checklist](../../../store/play/console-guide.md) tracks this comparison together with final versioning, signing and testing. Production signing, Play delivery, physical native testing for this revision, independent educator and family evaluation, and child privacy and rights decisions remain open.
