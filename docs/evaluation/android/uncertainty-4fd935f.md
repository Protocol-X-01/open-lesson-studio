# Android rehearsal for the physics uncertainty calculations

Two clean exports of `4fd935f3969fb0457b026d48a961a02b179b617c` produced byte-identical ordered unsigned AABs and universal unsigned APKs. The builds shared the host, Android SDK and downloaded dependencies. Both passed 214 Node tests and verified 715 bundle payloads. Both browser archives and the embedded classroom in each ARM library match HTML SHA-256 `4543953adb94bfcb93205bde90b5597595a861f172ddfdd3f61611c44dc14084`. The private rehearsal checksum manifest verified ten files. [Build comparison](uncertainty-4fd935f-comparison.json) · [Package checks](uncertainty-4fd935f-packages.json)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `db26b05659bb6033084ad600cea822b70fdff4189d1d67de540276f5c0f9f912` |
| Universal APK | `2d2f1ec0ea85106ec94501d4a928b1a18684bc7b6169c801cddaefcbd92eb1c8` |

The AAB requests 16 KB ZIP alignment, and the APK passed the 16 KB ZIP check. The four load segments of each ARM64 and ARMv7 library are aligned to 16 KB. Both libraries contain 1,288 checked classroom payloads. The compiled backup rules exclude nine domains from cloud backup and nine from device transfer.

## Offline emulator

The Android 16 emulator ran with 16 KB pages, ARM64 translation and WebView 133.0.6943.137. Airplane mode was on and Wi-Fi was off before installing the four temporary-test-key splits. The installed ARM64 library, DEX and 31 untransformed assets, including 30 credit files, matched the bundle before and after both lesson walkthroughs. Package Manager reported only the signature-protected receiver permission. The initial emulator boot showed a System UI timeout. Choosing **Wait** restored the home screen before the classroom installation. [Installed split readback](uncertainty-4fd935f-installed.json)

In England’s **Test a circuit model** and California’s **Explain a cart collision**, the final lesson led from **Check my method** to **Try it with numbers**. On both calculations, the tester entered malformed numbers or units and checked that the same question stayed open with the relevant correction prompt. A typed correction revealed the worked calculation. **Back to my question** returned to the original method choices in their original order. These were typed entries, and the [browser speech rehearsal](../upper-secondary-physics.md#correcting-a-spoken-number) separately covers the editable microphone draft.

On a cold start with TalkBack 16.0.0.738667889, the same build returned to the saved first circuit lesson. Keyboard navigation requested the method question, an incorrect option, the retry clue, the corrected option and the worked reason. The silent test engine verified those requests. The test engine and its preferences were removed afterwards.

## Physical Android

The Android 15 ARM64 phone used 4 KB pages. The first installation was canceled on the phone. A later authorized attempt installed a test-signed copy of the universal APK, and its installed hash matched. The welcome privacy policy opened before age selection, and Android reported active playback for the bundled circuit lesson. During the read-aloud investigation, **Open the voice classroom** navigated to `http://127.0.0.1:4173/` and Android displayed `ERR_CLEARTEXT_NOT_PERMITTED`. The physical exercise stopped at that page. The owner reported audio trouble during testing. Playback state verifies that the recording started at the system level. It leaves audibility and dynamic reply speech on this build unresolved. The temporary copy was removed and confirmed absent.

## Release gates

The private inventory has 3,523 pending rights rows. Compared with `daebcf6`, 3,516 rows and all 221 native dependency source texts matched. Seven rows changed. The development version code is 1000000. Independent learner evaluation, human listening, actual device backup and restore, child privacy review, rights review, a final upload version and signing, and Play testing remain open. [Rights summary](uncertainty-4fd935f-rights-summary.json) · [Rights comparison](uncertainty-4fd935f-rights-delta.json) · [Play checklist](../../../store/play/console-guide.md)
