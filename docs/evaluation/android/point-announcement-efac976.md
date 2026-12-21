# Fresh graph practice with TalkBack

Classroom revision `efac9769f4597135eafdb59f7643dfd9bb09843f` announces the new question after **Try a different row** on Android. The question appears immediately. When automatic teacher read-aloud is off, the app sends a separate, delayed accessibility update in the curriculum’s language. Closing the classroom, replacing the reply, or starting audio clears the pending update.

## Before the fix

In the [earlier Android candidate](point-practice-5e23c6b.md), TalkBack read the fresh-row control and Android exposed the visible question. The speech fixture only received the question when the learner used **Hear this reply**. Adding an accessible name to the existing reply group in a temporary DOM experiment left the Android result unchanged. Desktop Orca read the question once with the original group and missed it in that experiment. A separate delayed status reached the Android speech fixture after the button announcement. These changes were injected into the earlier installed app to compare accessibility behavior.

## Installed Android check

The candidate ran offline on a disposable Android 16 emulator with 16 KB pages, ARM64 translation and WebView 133.0.6943.137. Before and after testing, the installed temporary-key splits matched the ordered bundle’s ARM64 library, DEX and 31 asset files. [Android page-size guidance](https://developer.android.com/guide/practices/page-sizes)

With TalkBack enabled in the England GCSE arch lesson, the test moved accessibility focus to **Try a different row** and activated it. Android exposed the fresh graph question, and the silent speech fixture captured one new question request after the button label. This checks the request to the Android speech service. Human listening and physical-device traversal remain open.

Both regional graph journeys passed in the installed WebView. A tentative answer and a question about the vertical axis kept the practice open. Starting a fresh row and going back preserved the original choice order, selected trace and review schedule. The first setup attempt stopped at the welcome dialog. The rerun waited for the dialog and confirmed it was closed before continuing.

## Browser downloads

The two offline ZIPs reproduced byte for byte. Both passed the six upper-secondary keyboard journeys through the two curricula. A simulated Android bridge also exercised the status in each curriculum’s language. Browser tests confirmed that closing the classroom, starting audio or switching on automatic reply audio suppressed the extra announcement.

Chromium with Orca read the new question once in each download. In both ZIPs, the iPhone 15 portrait and Android tablet profiles played the expected story recording for all eight teachers in both accents. iPhone 15 landscape, iPad Mini portrait and iPad Pro 11 landscape exercised Robin’s story, including pause and resume. All five profiles played the three early flashcard decks and checked continuation after an interrupted story. All 2,232 MP3 files matched the previous rehearsal. These runs use Linux WebKit and Chromium. Physical Safari, VoiceOver and human listening remain open. [Earlier flashcard and story work](../early-card-voices.md)

| Browser download | SHA-256 |
| --- | --- |
| `Open-Lesson-Studio-offline.zip` | `6b8f8cf42e0e1facd4f63016b97469200fbc90cefb15abc668441f9566860f24` |
| `Spoken-Classroom.zip` | `d60073360dbff024a41631cc84e7647ce23991ab105b6eff67bee4d25b93a0d5` |

## Unsigned Android packages

Two clean Git exports with separate Cargo targets produced identical APK and ordered AAB bytes on the same Linux host. Each build passed 250 Node tests. The universal APK and temporary ARM64 split passed 16 KB ZIP alignment. The ARM64 and ARMv7 native libraries passed ELF load alignment checks.

| Package | SHA-256 |
| --- | --- |
| Ordered AAB | `c168064c7a69471eafa6bcd9d0b9fe3adc114fae84dab5799040e76b316f7e47` |
| Universal APK | `8095cfc13a9230fba37e3b551aa1bc2cfa4b0035277647a413436ed35a585ca9` |

All ten checksums in the retained rehearsal passed. Both checked browser ZIPs match the files in that rehearsal. The release check found 4,905 pending rights decisions. The public privacy page still serves older wording without the speech-service handoff. Independent educator and family evaluation, child privacy review, production signing and Play testing remain open. [Public privacy policy](https://protocol-x-01.github.io/open-lesson-studio/privacy.html) · [Play release checklist](../../../store/play/console-guide.md)
