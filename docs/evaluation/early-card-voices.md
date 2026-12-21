# Early flashcard voices on phone and tablet layouts

The English word button now uses Maya’s recorded voice across **Baby with a grown-up**, **Toddler** and **Early reader**. England uses her British profile and California uses her American profile. All 91 distinct English words and phrases were regenerated in each accent. The other six recorded language groups retain their audio bytes. Early phonics still reads the example word, and the sound-pattern button still plays its separate pattern.

The 182 replacements all decoded to non-silent audio and their hashes differ from the former eSpeak recordings. The mobile check covers iPhone 15 portrait and landscape, iPad Mini portrait and iPad Pro 11 landscape in WebKit, plus an 800 × 1280 Android tablet viewport in Chromium. Each checks both accents and the opening word of all three decks, then starts and stops the sound pattern.

## Stories & reading

The six English titles have 544 recordings across 34 reading sections, eight teachers and two accents. Each sequence includes the title, the story or poem, and the closing question. **Learn together** plays the visible reading turn. Switching the teacher, curriculum accent or reading edition stops the current playback. Other editions remain available in writing.

For independent listening, choose **Start listening at** and select **Beginning** or a part of the story. Starting at a part plays that passage, the rest of the story and the closing question. Changing the selection stops current playback. The selection stays with that book during the session and resets when the classroom reloads or switches notebooks.

**Pause reading** holds the current passage and retains its highlight. **Resume reading** continues from that point while the same classroom session stays open. The pause position is kept in memory during playback. Changing the teacher, book, accent or passage, closing the shelf, or leaving the classroom ends the playback session.

**Continue from part …** starts an interrupted English passage again, using the teacher and accent selected when the listener continues. The place belongs to the book in the current tab. It clears after the closing question, on reload or on a notebook switch.

With the pinned speech pack, FFmpeg and Node.js installed, run `python3 tools/record-regional-voices.py NEW_STAGING_DIRECTORY --stories` to reproduce the recordings for review. The media index binds each track to its source passage and records the expected teacher, locale and audio fingerprint.

Run `python3 tools/check-mobile-media.py PATH_TO_EXTRACTED_HTML --stories` with Playwright WebKit and Chromium. The test opens both curricula, plays each part of Robin’s *A Pocket for a Pea*, checks the active passage highlight, and starts from a selected passage. It pauses, resumes within that passage, and changes the starting passage while paused to check that playback ends. It also verifies that a later **Learn together** turn plays only that part. The iPhone 15 portrait and Android tablet profiles check passage playback using all eight teachers in both accents. The same tests can use a loopback spoken classroom URL. The offline run blocks network access.

Run `STORY_ORCA=1 bash tools/check-orca.sh PATH_TO_EXTRACTED_HTML` with isolated Chromium and Orca to check that the start selector and reading button are announced. The check uses the keyboard to start the chosen passage, reach **Pause reading**, and pause and resume with spoken status updates.

Run `python3 tools/check-mobile-media.py PATH_TO_EXTRACTED_HTML --story-continue` to check a stopped story. The check starts Robin in England, interrupts the second part, returns from a different book and continues with Maya in California. It checks keyboard focus when starting playback, the separate **Start listening at** selection, the last track, and the cleared place after completion and after reload.

Both browser downloads from `c9adf6c` repeated the three early deck playback checks and story continuation without network access. Each passed the four iPhone and iPad profiles in Linux WebKit and the Android tablet profile in Chromium. The [primary data rehearsal](primary-data.md#rehearsal) records the exact download hashes.

The frozen `2901e0b` downloads repeated the early deck, story and continuation checks in the same five profiles while offline. Both downloads played the expected British and American recordings for all eight story teachers in the iPhone 15 portrait and Android tablet profiles. The other three profiles exercised Robin’s full story. [Package and device evidence](android/graph-reviews-2901e0b.md)

Both `681073b` downloads passed the same checks. The installed Android classroom also played all three early decks and started, paused and resumed the selected regional story passage at portrait and landscape tablet viewports. [Installed Android playback evidence](android/graph-announcement-681073b.md)

Both `efac976` downloads passed the five simulated layouts for the early decks, story pause and resume, and continuation after interruption. The iPhone 15 portrait and Android tablet profiles played the correct recordings for all eight story teachers in both accents. All 2,232 MP3 files matched the previous rehearsal. [Exact download evidence](android/point-announcement-efac976.md#browser-downloads)

For `69cb77f`, both browser downloads contain identical classroom HTML and all 544 expected story MP3s. The extracted offline classroom and the local classroom server passed the early-deck and story checks in four Linux WebKit phone and tablet profiles and the Chromium Android tablet profile. The iPhone 15 portrait and Android tablet profiles played the expected recordings for all eight story teachers in both accents. The offline run blocked HTTP requests. Chromium also passed the story continuation check after a teacher and curriculum switch.

These browser tests exercise touch, layout and playback. Physical-device checks and a human pronunciation review are still open. [Playwright’s WebKit testing scope](https://playwright.dev/docs/browsers#webkit)
