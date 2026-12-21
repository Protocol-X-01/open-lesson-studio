# Media and distribution review · 16 December 2026

The [software licence](../LICENSE), [scope notice](../NOTICE) and [media credits](../MEDIA-NOTICES.txt) appear in the offline classroom footer and both ZIPs. Only the original software is covered by the licence terms in LICENSE. Free access to learning materials does not establish permission to redistribute them.

## Browser rights review for the primary data courses

The private browser worksheet for `2901e0b715b6e5e0eb1e0e7cee44dbe6fd329cac` binds both downloads used by the primary data pilot. Compared with the `fc273e1` browser worksheet, 4,560 entries matched, five changed and 61 were added. The additions cover six lessons, 54 recordings and the new course file in the Spoken Classroom ZIP. All 4,626 entries await decisions. The browser worksheet covers its two ZIPs. The native package has its own inventory. [Exact archive hashes](evaluation/primary-data.md#written-and-spoken-reasoning-in-delayed-review) · [Native rehearsal](evaluation/android/primary-data-c9adf6c.md)

The audio index connects 3,527 audio entries with 964 written sources. It retains 702 older entries with no explicit locale in the inventory. The 54 graph recordings have named teachers and regional voice profiles. The private listening page lets a reviewer check the wording and sound together. The Kokoro model card identifies its weights as Apache-2.0 and lists training-data credits. Review the applicable voice terms, lesson contributor permissions and attribution before recording a distribution decision. [Pinned Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M/blob/f3ff3571791e39611d31c381e3a41a3af07b4987/README.md) · [ONNX voice pack release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)

All 54 graph recordings reproduced byte for byte from the pinned voice inputs and clean source at `2901e0b`. This covers six lesson narrations and eight teacher responses per lesson, with 27 clips in each accent. Every rendered hash matched the classroom source, the two pilot downloads and the offline listening pack. Chromium started Robin’s graph follow-up in both accents with network access disabled. This playback check records software behaviour. Human pronunciation and permissions decisions remain open. [Teaching and playback evaluation](evaluation/primary-data.md)

## Provenance for the ecosystem recordings and Android dependencies

For the frozen `fc273e1` candidate, all 54 new ecosystem MP3s reproduced byte for byte from a clean source export using the pinned voice pack. The two browser downloads contain those same bytes. The private provenance packet ties each clip to its render script, teacher profile, locale, speech rate, model file hashes, tool versions and lesson and recording rows in both rights inventories. The upstream model card identifies its weights as Apache-2.0 and lists training-data credits. The packet retains that statement, the separate ONNX release references and the runtime licence for reviewer use. Permission to redistribute the classroom recordings, applicable attribution and the human listening checks remain open. [Pinned model card](https://huggingface.co/hexgrad/Kokoro-82M/blob/f3ff3571791e39611d31c381e3a41a3af07b4987/README.md) · [ONNX voice pack release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)

The Android dependency packet covers `alloc-stdlib`, `ndk`, `ndk-context`, `ndk-sys` and `selectors`. It checks each cached crate archive against the frozen inventory, then uses the archive’s declared source revision to retrieve upstream licence files or the matching source header. The saved upstream licence files had no byte-identical entry among the 35 packaged texts in this candidate. Reviewers have the pinned source and terms to assess what accompanying notices and source material the distribution needs. Their decisions remain open. [Pinned alloc-stdlib terms](https://github.com/dropbox/rust-alloc-no-stdlib/blob/0a81fd6928ea3b33c8cd484aa4575d50ffb98012/LICENSE) · [Pinned NDK terms](https://github.com/rust-mobile/ndk/blob/49bbbba16c58ff63cb8a0ad0eca5a9fb7ecaec25/LICENSE-APACHE) · [Pinned ndk-context terms](https://github.com/rust-mobile/ndk/blob/10f2ba388fca20f7349996ebae26ccda7a6fda5c/LICENSE-APACHE) · [Selectors source header](https://github.com/servo/stylo/blob/34d25f741765a0bdb894f8271852e633299352d8/selectors/lib.rs) · [MPL 2.0](https://www.mozilla.org/en-US/MPL/2.0/)

### Prepare a private listening packet

Run from the source revision matching the two downloads in `examples/`. Without a filter, the tool includes all downloadable lesson recordings. Use `--inline` for embedded teacher audio and flashcards or repeat `--course` to select just the courses being reviewed. For the ecosystem recordings, run:

```sh
node tools/prepare-listening-review.mjs "$NEW_PRIVATE_LISTENING_FOLDER" \
  --course england-year4-woodland-links --course us-grade5-ecosystem-matter
```

Open `review.html` with its audio folder beside it. The included CSV captures listening observations and the summary records the source revision and exact download hashes. The ecosystem provenance packet also has the exact render wording, including punctuation used for synthesis.

## England and California recordings

The media inventory records the speaker and accent for regional lesson audio. Each regional subject has a named narrator. Teacher comparisons retain the individual speakers and follow the course accent. The offline greeting and English flashcard recordings have both accent options. With the pinned local speech pack, `python tools/record-regional-voices.py STAGING_DIRECTORY` recreates the regional additions in a separate directory for review. Listen to the intended teacher, accent and lesson vocabulary before approving those recordings.

The offline Chromium check decoded and matched all 304 embedded teacher clips and 703 flashcard clips. The updated downloads carry 1,358 separate lesson tracks. The rollout replaced 277 recordings and added 72 British-English guided recordings, eight alternate greetings and 91 American-English card words. Browser checks exercised both curriculum choices, the same selected teacher, guided playback and the device-voice accent filter. Human listening and physical Android playback of these variants remain open.

The browser rights comparison binds both `49ff628` downloads to the earlier `99d7c7a` inventory. It identifies 171 added items and 302 changed items for review. The added items are the 72 guided recordings, eight greetings and 91 card words. The changed items include 277 lesson recordings. [Browser review comparison](evaluation/browser-rights-49ff628.json)

### Prepare a private listening packet

Run the following from the source checkout for the downloads being reviewed. Choose a new private directory outside the repository.

```sh
node tools/prepare-listening-review.mjs "$NEW_PRIVATE_DIRECTORY"
```

Open `review.html` to play recordings while reading the current lesson wording. The page runs offline and groups England, California or US-English guided recordings, and the full-library courses. The listening worksheet identifies the course key and lesson, expected teacher and accent, audio fingerprint and source fingerprint. Record listener, date and observations in its blank columns. Treat an unspecified accent as an evidence gap. For older recordings, current lesson wording provides the comparison passage. The historical rendering script may have differed.

The lesson packet for `b29d8df` contains all 1,380 downloadable tracks, including 702 without an explicit locale in the media inventory. Every packet MP3 matched both classroom downloads byte for byte. Chromium played one verified example per group offline and opened the course groups by keyboard. The worksheet records listening observations separately from the permissions and attribution decisions in the rights inventory.

Add `--missing-locale` to review only downloadable recordings with a blank locale. You can also pass `--course COURSE_ID` to narrow that review to a course. For the `69cb77f` downloads, all 702 tracks with a blank locale are shared-library lesson narrations. Every MP3 matches both downloads, and every current narration field matches its earliest checked snapshot. The matching audio and written fields were present in `f2ff002` for 351 tracks, `c9abcf3` for 324 and `1c635a2` for 27. The worksheet leaves the inventory locale blank. The file comparison establishes audio and written source identity. Render inputs, pronunciation and redistribution rights require their own evidence.

The archived `1c635a2` renderer reproduced all 27 large-number recordings byte for byte using Maya's `af_heart` voice at `en-US`, speech rate 0.94, the pinned Kokoro model files and FFmpeg 9.0.2. The 675 other recordings still need historical render evidence or replacement. Listening review and distribution decisions remain open for all 702.

For a companion packet covering the embedded classroom audio, use a second private directory.

```sh
node tools/prepare-listening-review.mjs "$NEW_INLINE_DIRECTORY" --inline
python3 tools/check-inline-recordings.py --page "$EXTRACTED_CLASSROOM_HTML" --packet "$NEW_INLINE_DIRECTORY"
```

The inline packet for `ea68c31` contains 16 regional greeting recordings, 288 early science and physics clips, and 703 flashcard recordings across eight language settings. The 288 early clips have teacher labels and lesson scripts but no explicit accent in the media inventory. Flashcard language labels come from the named word packs. Chromium decoded all 1,007 recordings from each extracted download and matched every file against the inline packet. Keyboard playback checks sampled a greeting, a picture description and a Hindi flashcard. Accent, pronunciation and distribution decisions require review.

The 20 December classroom labels the original early recordings with their established voice profiles and adds 288 opposite-accent recordings. The current inline inventory contains 592 teacher clips and 703 flashcard clips. To regenerate just the new early variants with the pinned speech pack, run `python3 tools/record-regional-voices.py "$NEW_PRIVATE_DIRECTORY" --early-alternates`. [Early picture verification](evaluation/early-pictures.md#curriculum-and-recorded-teacher-voices--20-december-2026)

The `1424bb7` private rehearsal binds the circuits and momentum APK, AAB and both browser downloads to one inventory. All 3,507 rows await decisions, including the 13 additions for this classroom. All 221 previously collected native dependency source texts matched. [Native rehearsal and rights inventory](evaluation/android/physics-1424bb7.md#release-review)

The browser downloads at `b4273ad` add six circuit and momentum lessons, six recorded narrations and one source file in the spoken ZIP. The other 3,215 browser rights rows match the privately frozen `81cb62d` rehearsal, including all 1,264 earlier tracks. Keep the new written material and recordings in review with the associated voice pack evidence. [Exact browser comparison](evaluation/browser-rights-b4273ad.json) · [Science rehearsal](evaluation/upper-secondary-physics.md)

## Delayed upper-secondary maths rehearsal

The privately frozen `827b2f2` candidate includes both browser downloads and the unsigned APK and AAB. It has 3,494 open rights decisions. All earlier recording fingerprints and collected native dependency source texts match the `e376d0f` candidate. The comparison identifies changes in classroom source, course records and the spoken archive for review. [Candidate and rights inventory](evaluation/android/upper-maths-827b2f2.md#release-review)

## Browser downloads with upper-secondary maths

The `4704689` browser downloads add six lesson records, six narrations and 48 teacher comparison recordings. The comparison with the frozen `810474c` inventory finds 3,153 matches, including every earlier recording, and two changed rows for the tutoring script and ZIP pathway source. Review the new and changed material before distribution. [Exact browser comparison](evaluation/browser-rights-upper-secondary-maths.json) · [Maths rehearsal](evaluation/upper-secondary-maths.md)

## Browser downloads with England equation comparisons

The `6ecc968` classroom has eight new Kokoro comparison recordings for the England workshop lesson. Against the frozen `b3209f2` rehearsal, 3,144 browser review rows match, three changed and eight were added. The changed rows cover the teaching script, the relevant lesson record and the spoken ZIP's pathway source. All 1,202 earlier lesson recordings match. The comparison binds the exact ZIPs checked on `e11114e`. Review the eight recordings with their source prompts before distribution. [Exact browser comparison](evaluation/browser-rights-e11114e.json)

## Browser downloads with sensor interval practice

The two `3bf75af` ZIPs have one changed row, `lesson-dialogue.js`, against the frozen `b3209f2` rehearsal. The other 3,146 rows match, including all 1,202 bundled recordings. Review that teaching source against the scope notice before distributing. [Exact browser comparison](evaluation/browser-rights-3bf75af.json)

## Browser downloads with sensor interval coaching

The classroom at `e753168` changed one of the 3,147 browser review rows against the frozen `b3209f2` rehearsal. The changed row is `lesson-dialogue.js`. All 1,202 lesson recordings match the earlier download. The report binds the two ZIPs checked on `ad27316`. Rights decisions remain pending. [Exact browser comparison](evaluation/browser-rights-ad27316.json)

## Browser workbooks with ruled evidence questions · 20 December 2026

The browser ZIPs at `4cab51b` have 3,147 review rows. Compared with the frozen `3bfae96` rehearsal, 3,144 rows match, including all 1,202 lesson recordings. The three changed rows are `library.js`, `styles.css` and `worksheet.js`. The comparison records file identity for review. Rights decisions remain pending. [Exact browser comparison](evaluation/browser-rights-4cab51b.json)

## Browser downloads with the primary matter recordings · 20 December 2026

The browser ZIPs at `d1c8297` have 3,147 rights review rows. Against the frozen `94af78b` rehearsal, 3,118 matched by source, label and digest, 13 changed, and 16 were added. All 1,186 earlier recordings match. The additions are the eight teacher questions in each of the two primary matter evidence discussions. The changed rows cover six classroom source files, four lesson records in the maths and matter courses, and three files in the spoken ZIP. [Exact browser comparison](evaluation/browser-rights-d1c8297.json)

Review the new generated voice clips with their written questions and media provenance before distribution. The 3,410 rows in the frozen Android rights inventory still await decisions. Bind a new Android inventory to the next actual Android build. [Frozen review summary](evaluation/android/maths-94af78b-rights-summary.json)

## Browser downloads with the California sensor plots · 20 December 2026

Both tracked browser ZIPs at `5e37a53` match the rebuilt classroom and the expected member inventories. Compared with the frozen `94af78b` Android and browser rehearsal, 3,121 of 3,131 browser rights rows matched by source, label and digest. This includes all 1,186 lesson recordings. The ten changed rows cover five classroom files, two California Grade 8 lesson records and three files in the spoken ZIP. No rows were added or removed. [Browser comparison report](evaluation/browser-rights-5e37a53.json)

Review the sensor figures and teacher text in the two lesson records, the classroom and worksheet changes, and the spoken ZIP's complete pathway file, schema and server. The frozen rehearsal still has 3,410 unreviewed rows. The browser report records digest comparisons and leaves the native dependency, launcher and store rows to the Android review for its own revision. [Frozen review summary](evaluation/android/maths-94af78b-rights-summary.json)

## Browser downloads after the algebra updates · 20 December 2026

The browser downloads at `ec6b531` were checked against the rebuilt classroom, the tracked ZIPs and the retained `f8e326d` inventory. Of 3,131 browser review rows, 3,128 matched by source, label and digest, including all 1,186 lesson recordings. The three changed rows cover `algebra.js`, `lesson-dialogue.js` and `tutor-client.js`. Review the decimal handling, retry examples and teacher prompts in those files against the scope notice. The embedded page includes both software and written teaching examples. [Browser comparison report](evaluation/browser-rights-ec6b531.json)

The old inventory still has 3,410 unreviewed rows. The browser comparison leaves all review decisions open and excludes the native dependency, launcher and store rows. Use the new Android build and its own inventory for Android distribution. Review the exact browser downloads before approving them for distribution.

From a clean checkout of the browser revision, run the comparison with the private `f8e326d` review and rehearsal directories and the separately retained summary.

```sh
python3 tools/compare-browser-rights.py "$BASELINE_REVIEW" \
  docs/evaluation/android/maths-f8e326d-rights-summary.json "$BASELINE_REHEARSAL"
```

## Browser downloads after the reply recovery update · 21 December 2026

Use `--current-downloads` to verify the exact retained ZIPs against the clean source checkout and include their hashes in the comparison.

```sh
python3 tools/compare-browser-rights.py "$BASELINE_REVIEW" \
  "$BASELINE_SUMMARY" "$BASELINE_REHEARSAL" --current-downloads "$BROWSER_DOWNLOADS"
```

At `e655d81`, both retained downloads matched the committed classroom. Compared with the browser items from the `efac976` rehearsal, 4,624 rows matched by locator, label and digest. The two changed rows cover `tutor-client.js` in the classroom and `serve.mjs` in the spoken ZIP. All 4,626 browser rights decisions remain open. The private review packet links 3,527 recordings to 964 written sources. [Exact browser comparison](evaluation/browser-rights-e655d81.json)

## Inventory and evidence

| Material | Evidence available | Outstanding review |
| --- | --- | --- |
| Lessons, exercises, worksheets, book selections and translations | Source files in courses, curriculum and books.json, plus the subject guides | Record authors, sources, edition, translation permissions and any required attribution by item. Check contributor grants and territorial restrictions. |
| Teacher characters, portraits, stage, cards and icons | [Inventory](evaluation/media-index.json) hashes the portrait sheet, stage and card code and main PNG icon | Collect source artwork, creator records, licence or generation terms, and review branding and all derived store and launcher images. |
| Eight greetings, 48 early lesson clips, 144 picture dialogue clips and 96 scene descriptions | [Voice mapping](../assets/voices/README.md), teacher-introductions.json and tools/generate-teacher-voices.py | Confirm voice pack origin and terms covering the intended use of outputs and characters. |
| 1186 lesson tracks | 822 course lessons, 72 guided units, four measurement setup descriptions and 288 attributed comparison prompts. The comparison prompts use all eight Kokoro voices. The 120 regional lesson narrations use Anika for England and Maya for California. All 27 large-number scripts use Maya. See tools/record-pathways.py. | The other 747 labels reflect repository history (f2ff002, c9abcf3, 4d54d93). Historical render inputs and individual speaker matches remain unverified. Listen against each script and retain review records. |
| 703 flashcard clips | The 182 British and American English clips use Maya’s Kokoro profiles. The other 521 clips use eSpeak. The inventory hashes the encoded word map by language. | Confirm output rights, pronunciation with fluent reviewers and the exact voice data versions. |
| Optional speech and chat engines | tools/speech_models.py records speech artefacts. Neither classroom ZIP includes model weights. | Check each selected model, voice data and runtime separately. Record the installed version and any required notices. |
| Native packages | Cargo.lock and Android build files identify dependencies | Reconcile the actual shipped Rust, Android and other third-party components with their required notices before signing. |

Review the [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M), [ONNX model and voice release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) and [optional transcription model](https://huggingface.co/Systran/faster-whisper-tiny) separately. These references do not establish clearance for the combined app. Keep private evidence outside public builds. For each item retain its digest, contributor, source, terms at acquisition, permitted uses, attribution, reviewer and decision date. Resolve missing permissions or replace the material before distribution.

## Checking a revision

1. Run `node tools/media-index.mjs`. The classroom build runs the same check. It compares recording keys, file hashes, manifest filenames and sizes, positive declared durations and selected teaching fields. It does not measure duration, recognise voices or catch an error already present at the baseline.
2. Review the changed lesson and transcript together. Render either new thermal-energy course with `.lesson-speech/venv/bin/python tools/record-pathways.py --energy COURSE_ID`. Render all large-number lessons with `.lesson-speech/venv/bin/python tools/record-pathways.py --large-numbers` after local voice setup. Add course IDs after the flag to select individual large-number courses. Pass a regional course ID without the flag to render just that regional course. Listen through the result and check the question leaves the learner room to reason.
   To render only a measurement setup description, use `.lesson-speech/venv/bin/python tools/record-pathways.py --measurement-only --primary-foundations COURSE_ID`.
   To render comparison prompts, use `.lesson-speech/venv/bin/python tools/record-pathways.py --approaches-only --primary-foundations` for first-year maths and `.lesson-speech/venv/bin/python tools/record-pathways.py --approaches-only us-ks3-english` for the Grade 7 editorial lesson.
   To render the primary science “Another way” replies, run `.lesson-speech/venv/bin/python tools/record-regional-voices.py STAGING_DIRECTORY --science-approaches`. Review the staged MP3s and merge their manifest entries into `assets/lesson-voices/manifest.json`.
   To regenerate the English flashcard voices, run `.lesson-speech/venv/bin/python tools/generate-card-audio.py en en-US`. This leaves the other recorded languages intact.
3. After reviewing intentional changes, run `node tools/media-index.mjs --write`, inspect the inventory diff and run `node build.mjs`. Run `python3 tools/check-media.py` with Playwright and Chromium, then rebuild and check both archives with tools/spoken_package.py. Never refresh the inventory automatically in a build.

## First audit

Three recordings still used the former KS1 course ID. A separate million-dot lesson still played an outdated bathtub estimate. All nine KS2 large-number recordings were regenerated from explicit spoken scripts. Local machine transcription recovered the dot-grid question and the million-to-trillion task, with some wording and number formatting discrepancies elsewhere. Human listening remains open.

Offline Chromium at 320 pixels restored a synthetic older notebook, matched nine displayed transcripts to their scripts, requested the expected MP3s and entered playback. Keyboard access exposed the full credits and licence without horizontal overflow. This checks the playback route and text. It does not measure comprehension or audible quality.

## Android component and content review for 0ea048f

The [component inventory](evaluation/android/scan-components.json) and [review totals](evaluation/android/scan-review-summary.json) refer to the ordered unsigned AAB in the [rehearsal comparison](evaluation/android/scan-comparison.json). The store images are the later captures in e796858. No item has been cleared by this inventory.

| Input | What was matched | Review still needed |
| --- | --- | --- |
| Android libraries | The bundle’s own dependency report lists 80 Maven records. All 68 records carrying binary digests matched an AAR or JAR in the local cache. The other 12 have no binary digest. | Review direct, transitive and embedded code. The report does not say which classes survived shrinking. Metadata records are listed separately. |
| Maven declarations | 79 direct POM declarations and one parent declaration for listenablefuture 1.0. The cache contains the referenced guava-parent 26.0-android POM. | Confirm the declarations and examine nested components. A POM is distinct from the binary matched by hash. |
| Candidate licence and notice files | 23 binary inputs had matching filenames. Five matching paths were present directly in the AAB. | Four Jackson 2.15.3 inputs contain META-INF/NOTICE files whose hashes were absent from those five paths. Check jackson-annotations, jackson-core, jackson-databind and jackson-datatype-json-org first. Check transformed, merged and embedded credits separately. |
| Rust | The native files matched the local release outputs byte for byte. The locked normal target graph excluding procedural macros matched the crate names and versions in the compiled library dependency files. 171 crates on ARM64 and 170 on ARMv7, with cpufeatures unique to ARM64. All crate archives matched the lockfile checksums. | Inspect the actual source and linked components. Optimisation can remove code. The graph excludes build tools, the Rust standard library and platform libraries. Source changes after unpacking are not ruled out. |
| Rust text gaps | 166 of 171 crate archives contained a file matching the text search. | Inspect alloc-stdlib, ndk, ndk-context, ndk-sys and selectors for source headers and upstream records. Also review multi-licence declarations, nested code and the Tauri Android project built from the Rust source tree. |

### Prepare a private review folder

Use the original build workspace, matching Cargo outputs, Gradle and Cargo caches, Python 3.11 or later with protobuf, protoc with its standard headers, Node and stable Rust. Set GRADLE_USER_HOME and CARGO_HOME to the caches used for the build if they differ from the defaults. If the build used an alternate Cargo output directory, set CARGO_TARGET_DIR to the same absolute path. The inventory needs both native libraries and the compiled dependency files in that directory. Keep those files until the inventory finishes. Use the complete frozen rehearsal folder and a Git checkout containing the source revision recorded in REHEARSAL.txt. Run from the project root.

```sh
(cd "$REHEARSAL" && sha256sum --check SHA256SUMS)
python3 tools/test-rights-review.py
python3 tools/prepare-rights-review.py "$REHEARSAL/classroom-unsigned.aab" "$NEW_PRIVATE_FOLDER"
```

Keep the folder outside Git. The command refuses an existing destination. It reads packages.json beside the bundle, compares the classroom and native hashes, and rebuilds the page in memory to check the current teaching sources. For just the component report, run `python3 tools/android-inventory.py "$REHEARSAL/classroom-unsigned.aab"`.

1. Open review.csv as UTF-8. Start with a single group. Use the source locator and digest to identify the item. Lesson hashes use sorted compact JSON including the course context. Reading hashes cover individual editions. Flashcard audio hashes cover decoded clips. The teacher column records the inventory label, which still needs listening review.
2. Find a component in components.json. Each value under texts is the filename of an unmodified source file in source-texts. The pom_sha256 fields point to the local POM copies. Identical content shares one file. Read these as text. The collection uses filename patterns, so look for additional credits and terms in source headers and adjacent projects.
3. Record the origin, evidence, permitted uses, attribution, reviewer and date privately. Keep any missing or uncertain evidence open. Review changed items again. Do not publish the review folder, contributor records or unreviewed text collection.

### Check recorded rights decisions

Once reviewers have recorded their decisions, run the local check against the separate summary retained when the inventory was prepared and the exact rehearsal folder.

```sh
python3 tools/check-rights-decisions.py "$PRIVATE_REVIEW" "$RETAINED_SUMMARY" "$REHEARSAL"
```

Use `Unreviewed`, `In review`, `Blocked` or `Approved` in the status column. Record creator, origin, terms and evidence, allowed uses, attribution, reviewer and an ISO calendar date for an approved entry. Document any inapplicable item in those fields so the reviewer’s decision can be interpreted. The check streams and verifies all four downloads, compares the immutable review evidence with the retained summary, and counts decisions by group. Exit 1 means rows remain open or incomplete. Exit 2 means the identity, files or worksheet format could not be verified. Exit 0 means every inventory row has a complete recorded approval. The checker does not interpret terms, establish copyright ownership or approve distribution.

The 2,673 rows cover selected teaching content, media, visual assets and native dependencies. Generated worksheets, contributor history, optional speech and chat installations, third-party model terms and independent educational review require separate work. The inventory does not modify the packaged notices.

### Review the browser downloads

From a clean checkout of the browser candidate, use a private folder containing the exact two browser ZIPs. Keep a separate copy of the generated summary before editing the worksheet. The summary binds the source revision, the built classroom and both ZIPs to the worksheet’s immutable columns.

```sh
python3 tools/prepare-rights-review.py --browser "$BROWSER_DOWNLOADS" "$PRIVATE_BROWSER_REVIEW"
cp "$PRIVATE_BROWSER_REVIEW/summary.json" "$RETAINED_BROWSER_SUMMARY"
python3 tools/check-rights-decisions.py --browser "$PRIVATE_BROWSER_REVIEW" \
  "$RETAINED_BROWSER_SUMMARY" "$BROWSER_DOWNLOADS"
python3 tools/prepare-audio-rights-links.py --browser "$PRIVATE_BROWSER_REVIEW" \
  "$RETAINED_BROWSER_SUMMARY" "$BROWSER_DOWNLOADS" "$NEW_PRIVATE_AUDIO_PACKET"
```

The browser check reports recorded decisions for those two ZIPs. The Android rehearsal has its own worksheet and requires the two native packages as well. The browser audio lookup lists the related current writing and keeps the original reviewer fields private.

### Connect recordings to written rights entries

Generate a private lookup using the frozen inventory, the separately retained summary and the four frozen files. The repository must contain the recorded source revision. The tool exports that revision, so local changes to lesson text do not affect these links.

```sh
python3 tools/prepare-audio-rights-links.py "$PRIVATE_REVIEW" "$RETAINED_SUMMARY" \
  "$REHEARSAL" "$NEW_PRIVATE_AUDIO_PACKET"
```

- **audio-to-source.csv** gives each recording’s inventory key and digest alongside the related lesson, English reading edition, introduction or classroom source. It also carries the teacher, locale and written-script fingerprint where available. Use the [listening packet](#prepare-a-private-listening-packet) to hear clips alongside the wording.
- **source-to-audio.csv** lists how many recordings use each written entry. Use it to check which recordings a change in a lesson, story or flashcard source may affect.
- **shared-audio.csv** identifies identical recording bytes with multiple inventory entries. Read shared evidence together and record each decision against its own use in the original worksheet.

The frozen `59d75f2` rehearsal links 3,419 audio entries to 952 written entries. Of the audio entries, 702 have no locale in the inventory. One audio digest has two uses. The current browser tutor revision `4943f16` changed six geometry lesson records linked to 22 unchanged recordings. These are relationships between items and files. The review still needs evidence about authorship, original rendering inputs, permitted uses and attribution.

### Prepare the dependency evidence for review

Use the same private inventory, retained summary and frozen rehearsal to prepare a companion packet. The command checks all four downloads and verifies the indexed notice bytes directly in the AAB.

```sh
python3 tools/prepare-component-evidence.py "$PRIVATE_REVIEW" "$RETAINED_SUMMARY" \
  "$REHEARSAL" "$NEW_PRIVATE_PACKET"
```

- Open `components.csv` to find the Maven coordinate or Rust crate version, declared terms, source archive digest, applicable Rust targets and any direct or parent POM. The last column identifies where collected evidence needs further review.
- Open `component-texts.csv` for a particular reference. A named match requires the same archive name, entry path and bytes under the AAB’s credits folder. Matches elsewhere show identical bytes only. An absent match means the text did not appear byte for byte in the indexed bundle notices. A merged notice or a component outside the filename scan may need separate inspection.
- Use `text-index.csv` to find shared evidence. The digest names one verified file in `source-texts/`. Read shared text once, then check the component-specific origin, terms and attribution when recording each decision.

Keep the packet private. Record permissions and decisions in the original worksheet. The packet includes the inventory fingerprint and pending-row count for the frozen rehearsal and omits reviewer fields.

## Android credits follow-up · bcfbdc1

The 0ea048f findings above describe the old rehearsal. Gradle's default Java resource exclusions included both shared META-INF paths. A trial merge still left the four Jackson notices out of the APK. The new Gradle task reads each resolved external AAR or JAR before packaging. It copies matching entries unchanged into separate `assets/credits/<archive>/<original path>` folders. This retains the association between each library and its text even where two libraries have identical notices.

The [package check](../tools/check-android.py) uses the Android section of the [earlier input inventory](evaluation/android/scan-components.json) as its baseline. It compares the bundle dependency report digest and checks the entire credits folder against the 30 source paths and hashes from 23 archives. A dependency change requires a fresh inventory and manual inspection before updating the baseline. For new nested JAR findings, extend the collector and check the packaged paths before accepting the change. Keep the historical rehearsal evidence separate.

- The raw AAB, ordered AAB and universal APK each passed all 30 file checks. The old ordered AAB and APK failed the new check. Both new packages added 30 entries. Comparing decompressed contents, the AAB also changed base/assets.pb and all previously present APK files were unchanged.
- Repeating the component scan gave identical Android and Rust inputs. The new AAB contains the five earlier text paths and 30 new paths, including the four Jackson notices and their respective licence files.
- Run `python3 tools/check-crate-headers.py` with the locked Cargo cache to reproduce the [source locations and revision metadata](evaluation/android/crate-headers.json). All 15 scanned selectors files have MPL 2.0 headers. The other 39 scanned files across alloc-stdlib, ndk, ndk-context and ndk-sys had no matching header markers. The scan covers rs, c, h, cpp, sh and py files. It records repository and revision fields from the archives without contacting upstream.
- The packaged assets are available for inspection inside the archives. An accessible in-app credits view, review of upstream texts at those revisions, applicable source availability, contributor evidence and distribution approval remain open. The Android collector does not package Rust licence files.

### Recheck the upstream files

The five locked archives point to four upstream commits. The scan matched all 54 selected source files byte for byte against those commits. It found three distinct root texts across the first three revisions. These are candidates for review, with hashes recorded under `upstream.root_texts`.

| Source revision | Identical selected files | Root files |
| --- | ---: | --- |
| [alloc-stdlib](https://github.com/dropbox/rust-alloc-no-stdlib/tree/0a81fd6928ea3b33c8cd484aa4575d50ffb98012) | 7 | LICENSE |
| [ndk and ndk-sys](https://github.com/rust-mobile/ndk/tree/49bbbba16c58ff63cb8a0ad0eca5a9fb7ecaec25) | 31 | LICENSE-APACHE and LICENSE-MIT |
| [ndk-context](https://github.com/rust-windowing/android-ndk-rs/tree/10f2ba388fca20f7349996ebae26ccda7a6fda5c) | 1 | Same two hashes as ndk |
| [selectors](https://github.com/servo/stylo/tree/34d25f741765a0bdb894f8271852e633299352d8/selectors) | 15 | No matching root file. The sibling servo_arc crate declares different terms. |

For each reviewed source revision, use a local bare repository named by the full commit hash under one private folder. Fetch the specified commit from its linked public repository with `git fetch --no-tags --depth=1` in that bare repository. The comparison itself works offline.

```sh
python3 tools/check-crate-headers.py --repositories "$BARE_REPOS" --evidence "$NEW_PRIVATE_TEXTS" > "$NEW_REPORT"
cmp "$NEW_REPORT" docs/evaluation/android/crate-headers.json
```

An empty changed or missing list refers only to the selected file extensions. The scan does not establish authorship, review all generated or vendored code, or decide which terms apply.

The [package checks](evaluation/android/credits-packages.json), [independent directory comparison](evaluation/android/credits-comparison.json) and [checksums](evaluation/android/credits-SHA256SUMS) refer to the unsigned bcfbdc1 rehearsal. A fresh Git export on the same machine reproduced the ordered AAB and universal APK byte for byte. All ten checksums passed. The new private review CSV matched the previous 2,673 unreviewed rows exactly. No review decisions were inferred or changed. This run did not repeat emulator or device testing.

### Review changes between rehearsals

Run `python3 tools/compare-rights-review.py "$EARLIER_REVIEW" "$NEW_REVIEW"` against two private folders. It compares the first four inventory columns, keyed by group and source locator, and verifies the hashes of the collected source texts. Its output contains aggregate counts and build hashes. It ignores reviewer fields, makes no edits and does not carry approvals forward. Moving an item to a new locator counts as removal and addition. Check the actual source whenever rows have been reordered.

For new inventories, keep a separate trusted copy of the generated summary. Use it to catch an accidental edit to a protected column, replacement of the component list or removal of a checksum from the working folder. The check allows sorting rows and editing the eight review fields. It covers the first four columns, component metadata, classroom HTML digest and collected text hashes. A checksum cannot authenticate a reviewer or grant rights.

```sh
python3 tools/compare-rights-review.py "$EARLIER_REVIEW" "$NEW_REVIEW" --expected-summary "$SAVED_SUMMARY"
```

Without a separately retained summary, the comparison checks the inventory against its own summary. Older folders report a null inventory digest. Their original row counts and collected text hashes remain checkable. The [b7a60b8 summary](evaluation/android/explanations-review-summary.json) is the first with the digest. Its [comparison against 402b772](evaluation/android/explanations-delta.json) flags 30 course entries and seven classroom sources. All 2,971 entries remain unreviewed.

The [3b0e3ed comparison](evaluation/android/practice-delta.json) against bcfbdc1 found changed hashes for exactly the 60 lessons in courses/pathways.json. Their titles were unchanged. The other 2,613 entries and all 221 collected text hashes matched. The [new inventory](evaluation/android/practice-review-summary.json) starts with all items unreviewed. The comparison does not detect changes outside the selected fields or authenticate a hand-edited spreadsheet.

The [01413a4 inventory](evaluation/android/science-review-summary.json) contains 2,685 unreviewed items. The [comparison with 3b0e3ed](evaluation/android/science-delta.json) identifies six new science lessons and six new recordings. A field comparison of the 60 changed pathway lessons found 149 additions under `countercheck`. The 221 stored dependency source texts have the same hashes. No decisions were copied between inventories. Teacher scripts in the interface, including the eight teach-back prompts, also need review beyond this item count.

The [f327646 inventory](evaluation/android/numbers-review-summary.json) and [comparison with 01413a4](evaluation/android/numbers-delta.json) cover 2,685 entries. The 33 changed lesson records comprise all 27 activities in large-numbers.json and six in pathways.json. All 18 changed tracks belong to the large-number courses above KS2. The 221 collected source texts matched. Every entry in the new private inventory starts as unreviewed. An unchanged digest carries no rights decision.

### Teaching text in the classroom

The [59ff2b0 review summary](evaluation/android/coaching-review-summary.json) includes 25 source files from the page builder and eight introductions from `teacher-introductions.json`. These 33 extra review rows expand the earlier inventory. They do not indicate newly acquired rights. Each introduction is hashed separately. A source row covers the whole file, including any prompts, drawings, worked examples or explanations in it. For example, review all twelve comparisons and all eight teachers’ prompts in `science.js` before clearing that row. Record any mixed or uncertain provenance in the review notes and keep the row open until all parts are accounted for. The [change report](evaluation/android/coaching-delta.json) also identifies 93 changed course rows since f327646. No previous decisions were copied.

### Download review · 16 December 2026

The [four package digests](evaluation/android/download-summary.json) identify the unsigned Android bundle, APK and both classroom ZIPs from c5c1ced. Preparation checks both Android file hashes and their embedded page records against packages.json. It compares both ZIPs with Git at the recorded revision and checks each member against the local classroom, runtime and recordings. It also compares the loose notices with the copies inside both downloads. Keep the resulting summary separately for later comparisons. These checks rely on the local build evidence and Git history.

The [comparison with the earlier worksheet for the same build](evaluation/android/download-delta.json) retains 2,971 matching entries and 221 matching source texts. The 45 new rows cover three shared notices and 42 files in the spoken ZIP. Review the server, speech tools, setup instructions and both generated launchers. For JSON files check the complete document, including metadata outside individual lessons and editions. Existing classroom source and recording rows already cover identical files in the ZIPs. All 3,016 rows start unreviewed. Optional model downloads and separately installed dependencies still need their own evidence.
