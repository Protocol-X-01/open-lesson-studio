# Traced readings with TalkBack

Classroom revision `681073bf1dda86c7f26b04fc9482d5c638a11cac` displays the selected graph reading immediately. A live region outside the plot announces the reading after the button feedback. The earlier installed build exposed the new reading in Android’s accessibility tree and supplied the complete button label. Its speech fixture missed the separate status message. [Earlier rehearsal](graph-reviews-2901e0b.md)

## Installed Android check

The test used temporary-key splits on a disposable Pixel 6 emulator running Android 16 with 16 KB pages, ARM64 translation and WebView 133.0.6943.137. Airplane mode was on and Wi-Fi was off. Readback of the installed native library, DEX and 31 assets matched the ordered bundle before and after testing. [Android page-size guidance](https://developer.android.com/guide/practices/page-sizes)

With TalkBack active, accessibility focus moved to **Trace (40, 20)** in the England Year 4 time graph. Activating the button changed the accessible reading to “Read across to 40 (Time (min)), then up to 20 (Temperature (°C)).” The silent speech fixture received that status after the separate button label. Audible output and physical traversal remain open.

The England Year 4 and California Grade 3 delayed review checks passed in the installed WebView. The teacher gave the targeted clue, preserved the tentative draft and choice order through comparison, and displayed the worked explanation after correction. Both cold restart paths opened a fresh question with an empty reason field.

At tablet-size viewports of 800 × 1180 CSS pixels in portrait and 1280 × 726 in landscape, the installed classroom played all three early decks and loaded Robin’s selected story passage in each accent. The harness observed Web Audio start, pause and resume for both regional recordings. These runs used resized emulator viewports.

## Browser downloads

Both downloads passed all five simulated offline phone and tablet profiles for early flashcards, story playback, story continuation and graph interaction. All eight teachers played the expected British and American recordings in iPhone 15 portrait and Android tablet profiles. All 2,232 MP3 members matched the prior download. Both downloads also passed the Orca keyboard announcement checks on the lesson and teacher graphs, and the Chromium checks for rapid selections and closing or leaving the plot. [Early flashcards and stories](../early-card-voices.md)

| Browser download | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `76d165adb98fdb50d99452d200b31c656464ca835f2c6dde000ee17d0732940b` |
| `Spoken-Classroom.zip` | `91b9c30d56b0c03ffca8bc5884deb55d2488775e007e29ff530571a0a2611a57` |

## Unsigned Android packages

Two clean Git exports with separate Cargo targets produced identical APK and ordered AAB bytes on the same Linux host. Both builds passed 249 Node tests. The reference build retried a Gradle plugin download after a transport failure. The resulting APK and the test-signed ARM64 split passed 16 KB ZIP alignment, and both packaged ARM libraries passed 16 KB ELF load alignment.

| Package | SHA-256 |
| --- | --- |
| Ordered AAB | `8f3a9d5526f6032bd0326cbaf884fad8bc12be602801df2b12526b11267175e9` |
| Universal APK | `0ee8ee28e9c789e27e0cb276d1cc4c84f89ae9c9bd34c82116d894c9d524eedb` |

All ten files in the frozen rehearsal passed their checksums, including both tested browser ZIPs. The Android rights worksheet still has 4,905 unreviewed entries. The public privacy page serves an older copy that omits the Android speech handoff. Physical Safari and VoiceOver, human listening, independent educator and family testing, rights and child privacy review, production signing and Play testing remain open. [Public privacy policy](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Privacy evidence](../../../store/play/privacy-evidence.md)
