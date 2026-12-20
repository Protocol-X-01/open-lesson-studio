# Android read-aloud and spoken classroom guidance

On the previous Android build, the extra read-aloud notice linked to a loopback address that requires a separate computer setup. Following it on the phone opened a WebView error and replaced the classroom. The bundled circuit recording still entered active playback according to Android’s audio service. [Earlier phone rehearsal](uncertainty-4fd935f.md#physical-android)

In `99d7c7ab176b9dd2b8402bbbd00b0100c45fdba0`, the app reads unrecorded text through an installed offline English Android voice. The Android bridge accepts requests from the packaged classroom’s main frame, selects an English voice that Android reports as installed and offline, and stops speech when the activity leaves the foreground. If no voice is installed, the app explains what to do in Android settings. Bundled lesson recordings still use their own playback. Browser visitors see a link to the computer setup guide. Microphone replies use the separate spoken classroom on a computer.

Chromium checked bundled playback, recording errors, the setup link, and the Android bridge’s start, stop and unavailable responses with a simulated transport. It also checked that a response for an earlier request did not interrupt the current one. The actual Android 16 emulator with 16 KB pages and Wi-Fi off opened **Stories & reading** and started an installed offline English voice. **Stop reading** returned control to the classroom. All 214 Node tests and the checks on both browser archives passed. [Browser regression procedure](../../../tools/check-speech-surfaces.py)

| Verified package | SHA-256 |
| --- | --- |
| Ordered unsigned AAB | `cb46d772247e1723953b99538e0bd9cce78177b62b689c2798037176347cbaed` |
| Universal unsigned APK | `6beabb6d0d850291680318668b987476a947854c7978737c0ce6e1aca499caa3` |

The emulator’s installed ARM64 library, DEX and 31 assets matched the inspected AAB. Both native packages contain the same classroom HTML as the browser downloads. The new APK passed the 16 KB ZIP and both ARM ELF alignment checks. The stock Android voice entered playback offline. Audible quality was outside the emulator check.

The physical Android 15 phone installed the updated test-signed APK. Its installed digest matched the local signed test file and the classroom launched. It was left installed for the owner’s audio test. A repeat clean build for this revision, human listening, a signed release and Google Play delivery remain open.
