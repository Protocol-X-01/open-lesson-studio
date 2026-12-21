# Tentative transfer answers on Android

The `010cdf382ee6efd7fe771c5e8bee60de03630a17` classroom ran in the installed app on an offline API 36 Pixel 6 emulator with 16 KB pages, ARM64 translation and WebView 133.0.6943.137. The package manager reported version code 1000000 and the app's signature-protected receiver permission. The installed ARM64 library, DEX and 31 assets matched the bundle before and after both lesson checks.

## Installed classroom

In England's **Change from a pound**, the app kept “I think it is 33p” and “I got 67p is that right” in the answer field. In California's **Same path, different numbers**, it kept “I think it is 24 inches” and “I got 12 inches is that right”. Both exercises retained the fresh problem and displayed tentative-answer guidance. A definite result and the matching method then planned a review.

The England control ran on the earlier `a359717` package and reached the same new problem. After the tentative result, the earlier package did not display the guidance. The first emulator startup produced a System UI timeout. Choosing **Wait** cleared it. The first candidate test also found that restoring focus reopened Android's keyboard and covered the message below the Ask button. The typed check closes the keyboard before inspecting the guidance.

Run `python3 tools/check-emulator.py --device "$SERIAL" --transfer-drafts england` on a fresh, offline test install. Use `us` on the same disposable emulator after resetting its synthetic classroom data. The packaged browser microphone workflow used Kokoro and Whisper Tiny in a separate test. [Spoken draft preview](../README.md#previewing-a-spoken-proposal)

The TalkBack attempt encountered the notification activity and an Android automation registration error. A separate keyboard retry with TalkBack bound returned to the editable draft and showed its guidance after dismissing the keyboard. The silent test voice logged no matching speech request. TalkBack announcement and physical-device verification remain open.

## Reproducible unsigned packages

Separate source exports and Cargo targets reproduced both packages byte for byte on the same host. Each export passed all 252 Node tests. Both ARM ELF libraries and the APK passed 16 KB alignment checks. The packaged backup configuration excludes nine domains each for cloud backup and device transfer. All ten rehearsal checksums passed. Both browser downloads were rebuilt from the same source revision.

| Package | SHA-256 |
| --- | --- |
| Ordered AAB | `1dffa06de7c523399a5dfea9d5046fbebe68d1e215513f27c7b73a47a8c7eb33` |
| Universal APK | `a19e8e4a8e7c4adfb93793a176dcf28535362ad9f75f3103d2a09269b0941ccf` |

The first assembly failed when Gradle could not download AndroidX Core Runtime 2.1.0 over TLS. The successful retry used a checksum-verified copy of the same dependency from the existing local cache. The second export used the same toolchain and cache.

A disposable certificate signed a copy of the ordered bundle. The JDK and bundletool accepted it, the comparison matched all 715 payloads, and the signed copy retained `PAGE_ALIGNMENT_16K`. The temporary key and signed copy were removed.

The browser ZIPs matched the intended classroom in the Play evidence check. The Android inventory has 4,905 pending rights decisions, two changed classroom source rows, and all 221 dependency source texts match the earlier rehearsal. The public privacy page returned HTTP 200 and still omits the Android device speech-service wording in this candidate. Production signing, Play testing, rights and child privacy review, and independent educator and family evaluation remain open. [Public privacy page](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Android privacy evidence](../../../store/play/privacy-evidence.md)
