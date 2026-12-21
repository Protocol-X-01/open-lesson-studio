# Offline graph reviews on Android

Two clean exports of classroom revision `2901e0b715b6e5e0eb1e0e7cee44dbe6fd329cac` built on the same Linux host with separate Cargo targets. Each passed 249 Node tests. The ordered unsigned AAB and universal APK reproduced byte for byte. The private rehearsal passed all ten checksums, and its two browser ZIPs matched the previously tested downloads. [Browser and teaching evidence](../primary-data.md#rehearsal)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `5139fbc4fb43fa1ffaa195db23c276803d4787b63c9474139973760b2b9ef643` |
| Universal APK | `002be3837be99a3f5ca7a86f9b919a0369f701952b8dfae041248a64fb6902d7` |

The builds used Rust 1.95.0, JDK 21, Gradle 9.9.2, Android SDK 37.0, NDK 27.1.12297006, Build Tools 37.0.0 for verification and Bundletool 1.18.3. The universal APK and temporary ARM64 split passed 16 KB ZIP alignment, and both ARM libraries had 16 KB ELF load alignment. [Android 16 KB guidance](https://developer.android.com/guide/practices/page-sizes)

## Installed classroom

The disposable Pixel 6 emulator ran Android 16 with 16 KB pages, ARM64 translation and WebView 133.0.6943.137. It stayed in airplane mode with Wi-Fi off. Readback of the temporary-key splits matched the bundle’s native library, DEX and 31 assets before and after the exercises.

The England Year 4 review asked learners to identify an estimate between measured points. The California Grade 3 review asked how many pots three picture-graph marks represent when each mark stands for five. Each installed route saved the review after a targeted clue and reopened it on the next simulated day. Tentative drafts survived comparing reasons, and the choices stayed in the same order. The teacher asked a targeted question after the mistaken reason and displayed the explanation after correction. The second cold start opened a fresh problem with an empty reason field.

Both routes passed using the installed classroom’s WebView on the test device. The England route also passed using Android’s on-screen keyboard and touch coordinates. The California keyboard run reached the first review and showed the tentative draft. The keyboard capitalized “I” and interrupted the test’s exact-string comparison. A later attempt lost the discussion field during scrolling. The emulator clock and automatic time setting were restored.

With TalkBack active, the trace button received accessibility focus, and activating the 40-minute point updated the reading in Android’s accessibility tree. The silent speech fixture captured the button label with the axes and coordinates. It captured no separate status announcement from this package. Separate developer-tool experiments captured the status when it was sent after a brief delay to a live region outside the collapsed plot. Audible speech and traversal on a physical device remain open.

## Browser downloads on phone and tablet layouts

Both frozen ZIPs passed the flashcard, story playback, story continuation and primary graph touch checks in five simulated layouts. Linux WebKit covered iPhone 15 portrait and landscape, iPad Mini portrait and iPad Pro 11 landscape. Chromium covered an 800 × 1280 Android tablet. In the iPhone 15 portrait and Android tablet profiles, both ZIPs also played passages from all eight teachers with the curriculum’s British or American accent. [Early flashcards and stories](../early-card-voices.md)

## Release checks

The rehearsal and the current classroom source use the same privacy policy. The public privacy URL returned HTTP 200 with an older copy that omits the optional Android speech handoff. The Android rights worksheet has 4,905 pending rows. Independent educator and family evaluation, physical-device checks, child privacy and rights review, production signing and Play testing remain open. [Public privacy policy](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
