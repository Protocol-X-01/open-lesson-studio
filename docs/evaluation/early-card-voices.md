# Early flashcard voices on phone and tablet layouts

The English word button now uses Maya’s recorded voice across **Baby with a grown-up**, **Toddler** and **Early reader**. England uses her British profile and California uses her American profile. All 91 distinct English words and phrases were regenerated in each accent. The other six recorded language groups retain their audio bytes. Early phonics still reads the example word, and the sound-pattern button still plays its separate pattern.

The 182 replacements all decoded to non-silent audio and their hashes differ from the former eSpeak recordings. The mobile check covers iPhone 15 portrait and landscape, iPad Mini portrait and iPad Pro 11 landscape in WebKit, plus an 800 × 1280 Android tablet viewport in Chromium. Each checks both accents and the opening word of all three decks, then starts and stops the sound pattern.

## Stories & reading

The six English titles have 544 recordings across 34 reading sections, eight teachers and two accents. Each sequence includes the title, the story or poem, and the closing question. **Learn together** plays the visible reading turn. Switching the teacher, curriculum accent or reading edition stops the current playback. Other editions remain available in writing.

With the pinned speech pack, FFmpeg and Node.js installed, run `python3 tools/record-regional-voices.py NEW_STAGING_DIRECTORY --stories` to reproduce the recordings for review. The media index binds each track to its source passage and records the expected teacher, locale and audio fingerprint.

Run `python3 tools/check-mobile-media.py PATH_TO_EXTRACTED_HTML --stories` with Playwright WebKit and Chromium. The test opens both curricula, plays each part of Robin’s *A Pocket for a Pea*, checks the active passage highlight, stops and restarts, and verifies that a later **Learn together** turn plays only that part. The same tests can use a loopback spoken classroom URL. The offline run blocks network access.

These browser tests exercise touch, layout and playback. Physical-device checks and a human pronunciation review are still open. [Playwright’s WebKit testing scope](https://playwright.dev/docs/browsers#webkit)
