# Google Play release checklist

## Account and production access · 20 December 2026

| Milestone | Evidence |
| --- | --- |
| Developer account verification | The account owner reported verification on 15 December 2026 and confirmed on 20 December that the developer account was available. |
| App testing | The browser session checked on 20 December opened developer signup and a two-step verification prompt. Check the app dashboard under the existing verified developer account for account type, testing track and continuous opt-in progress. [Play Console](https://play.google.com/console/) |
| Production access | No approval or submission recorded here. Local emulator installs do not establish Play testing progress. |

For personal accounts created after 13 November 2023, open the app dashboard and check production access. Google requires at least **12 testers** continuously opted into a closed test for the preceding **14 days** when you apply. Internal testing is useful for smoke tests and does not count towards this requirement. Invite extra participants to allow for dropouts. Check the Console counter before applying. Access requires review. See [Google’s testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).

## Verify the candidate before inviting testers

- Confirm the application ID is `org.openlessonstudio.classroom`. Check the highest version code already uploaded. Choose a higher unused code for an update. Keep the upload keystore, passwords and signing properties outside Git. Confirm the certificate against the Console.
- Google lists API 36 as the current minimum target for new and updated phone apps. The `945dc7c` rehearsal targeted API 37. Its bundle passed both ARM ELF checks and its test splits installed on an offline Android 16 emulator with 16 KB pages. [Android target API requirement](https://developer.android.com/google/play/requirements/target-sdk) · [Community hall course on Android](../../docs/evaluation/android/hall-course-945dc7c.md)
- The archived 1.0.0 bundle (1000000) requests 16 KB ZIP alignment but the ARM64 library has 4 KB ELF LOAD alignment. The [local unsigned rebuild of 0bb44a5](../../docs/evaluation/android/maths-0bb44a5.md) passed alignment checks and ran offline on a 16 KB emulator. It retains the old version code. Check the **final** signed AAB with `jarsigner -verify`, `bundletool validate` and `bundletool dump config`. Require PAGE_ALIGNMENT_16K and inspect every arm64-v8a .so with `readelf -lW` for LOAD alignments of at least 0x4000. Exercise a Play-delivered build on a [16 KB device or emulator](https://developer.android.com/guide/practices/page-sizes).
- Stage the current classroom before building. Check bundled voices in airplane mode. Verify download size per device in App Bundle Explorer. Check Android backup and restore behaviour for saved notebooks.
- The unsigned rehearsal of `d47ecda` passed the 16 KB package checks and tested both regional chemistry lessons on an offline emulator with temporary test signatures. The rehearsal uses version code 1000000. The earlier `f8e326d` rehearsal launched on a physical phone with 4 KB pages. [Current rehearsal](../../docs/evaluation/android/chemistry-d47ecda.md) · [Earlier phone rehearsal](../../docs/evaluation/android/maths-f8e326d.md)
- Review [listing.md](listing.md), artwork, screenshots and the [privacy evidence](privacy-evidence.md) against this exact build. Confirm the developer contact. Complete the audience, Families, content rating, ads and Data safety forms from observed behaviour, including external links, device voices, permissions and third-party components. Do not assume automatic eligibility or a particular age rating.

## Check the release evidence against the intended source

Save a fresh successful response from the privacy URL. The command compares those bytes with the rehearsal and intended source policies. It also checks both frozen browser downloads against the intended committed source, reports changes to reviewed build and listing inputs, and runs the rights audit against its separately retained summary.

```sh
curl --fail --silent --show-error --max-time 30 \
  https://protocol-x-01.github.io/open-lesson-studio/privacy.html \
  --output "$PUBLIC_POLICY_COPY"
python3 tools/check-play-evidence.py "$REHEARSAL" "$RIGHTS_INVENTORY" \
  "$RETAINED_RIGHTS_SUMMARY" "$PUBLIC_POLICY_COPY"
```

The intended revision defaults to local `HEAD`. Use `--revision` for a specific committed release. Exit status 1 reports a mismatch or pending rights decisions. Status 0 covers these local comparisons. The Play account, testing track, final signed bundle and Console declarations need their own evidence.

## Compare a signed bundle with its reviewed build

For a future authorised release, first reproduce the unsigned build with the final version code. Keep its bundle digest in the review record. Obtain the expected **upload** certificate SHA-256 separately from the Console. The Play app signing certificate can differ. Use a local JDK 21 with the signed file, the corresponding unsigned file and the two independently recorded values.

```sh
java tools/CheckUpload.java "$UNSIGNED_AAB" "$SIGNED_AAB" "$REVIEWED_SHA256" "$UPLOAD_CERT_SHA256"
jarsigner -verify "$SIGNED_AAB"
python3 tools/check-android.py --bundletool "$BUNDLETOOL_JAR" \
  --abi arm64-v8a --abi armeabi-v7a "$SIGNED_AAB"
```

Stop on any failure. The first command reads every payload through the JDK signature verifier, checks the certificate fingerprint and validity dates, and compares the payload names and hashes. It permits JAR signature metadata to be added. It expects the classroom’s ordered layout without explicit directory entries. Investigate a packaging difference before proceeding. Keep the signed hash with the release record. The remaining commands verify the archive and inspect the packaged Android configuration. These checks cannot establish ownership of an upload key, production access or Play delivery. None of them needs the private key.

Run `python3 tools/test-upload.py` to exercise this comparison with a disposable key and synthetic files. Check the store draft with `node --test store-listing.test.mjs` and review the screenshots on the final version.

## Closed test plan

The [adult computing review sheet](../../docs/evaluation/computing-pilot.md) includes a first task, a new example, a later visit and a separate observer key. Keep testing feedback separate from any participation records in Play Console.

The [energy reviewer sheet](../../docs/evaluation/energy-reviewer-sheet.md)
and [separate observer key](../../docs/evaluation/energy-observer-key.md)
cover before, new and delayed tasks for the England and California
science units. The practical can use cool water or a paper model.

The [materials science pilot](../../docs/evaluation/primary-matter-pilot.md) separates independent transfer and delayed explanation from the classroom and Play checks.

Recruit adult family members and educators who can test on their own devices. Provide the opt-in link and a private feedback channel. Use fictional notebook names. Do not request children's names, voice samples, notebook exports or screenshots containing personal details.

| When | What to try | What to record |
| --- | --- | --- |
| Day 1 | Opt in, install via Play, start offline and hear a lesson | App version, Android version, layout or audio failures |
| Days 2–6 | Switch levels, try a wrong answer, use feedback, search for another subject | Whether the feedback helps the learner revise their answer |
| Days 7–10 | Open a translated story, enlarge text, use TalkBack, save two notebooks and restart | Missing labels, clipping or progress crossing notebooks |
| Days 11–14 | Update through Play, retest fixes, clear a notebook and relaunch offline | Regressions, unresolved issues and impact |

For each report keep steps, expected and observed results, fix version and retest outcome. Summarise actual participation, feedback, changes and release readiness in the production application. Keep testers opted in through the application.

## Media permissions

Resolve and record the outstanding media and dependency checks for the exact bundle and store materials before distribution. Run the rights decision check with the private review folder, separately retained summary and four frozen downloads. [Media and dependency checks](../../docs/media.md)

The `945dc7c` rehearsal binds both browser downloads and the reproducible unsigned Android build to the community hall classroom. Its 20 December audit reported 4,071 entries awaiting decisions. The public privacy response captured that day differs from the bundled notice on Android read-aloud. Refresh the inventory and the public privacy comparison for the final distribution before signing the upload. [Android rehearsal](../../docs/evaluation/android/hall-course-945dc7c.md)
