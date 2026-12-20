# Android rehearsal for delayed upper-secondary maths

The private rehearsal uses source revision `827b2f2`. The classroom SHA-256 is `eca26f2fc1f4dde50c2a2d0cb12bf79b82cf225afe2ab9333b1eaea17d526d89` in both browser downloads and all packaged ARM libraries. [Browser download hashes](../browser-rights-41a3693.json) · [Package report](upper-maths-827b2f2-packages.json)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `15692bd161c1f077afbedef7d973cfe71414e1b77910498cac49fd6119941595` |
| Universal APK | `c38369418270886b4a8a2a1b8c287ce2a8d7660dcf6315986611fc0e22e55ab2` |

Two clean exports with separate initially empty Cargo targets reproduced both files byte for byte on one host. Both runs passed 213 Node tests, verified embedded assets and matched the DEX digest between the APK and bundle. The ordered bundle requests 16 KB alignment. Both ARM libraries have 16,384-byte load alignment and the APK passed 16 KB zipalign. Each compiled manifest disables backup and excludes nine cloud and nine device transfer domains. [Byte comparison](upper-maths-827b2f2-comparison.json) · [Android 16 KB test guidance](https://developer.android.com/guide/practices/page-sizes#test)

The builds used Rust 1.95.0, Node 24.22.2, npm 12.0.1, JDK 21.0.13.1, Gradle 9.9.2, NDK 27.1.12297006 and Build Tools 37.0.0. Bundletool 1.17.2 produced the temporary test splits. The Debian host used emulator 37.4.4 and the API 36 Google APIs x86_64 16 KB image, revision 7. Both Pixel 6 profiles returned `16384` from `getconf PAGE_SIZE` and used WebView 133.0.6943.137 with ARM64 translation. Airplane mode was enabled and Wi-Fi disabled throughout the classroom check.

All four installed temporary-key splits matched the ordered bundle's ARM64 library, DEX and 31 assets. The installed package had version code 1000000, minimum API 24 and target API 37. Its only requested permission was the signature-only receiver permission. [Installed split readback](upper-maths-827b2f2-installed.json)

## Offline classroom checks

England's quadratic-model lesson corrected the lower-bound calculation and returned to the same method question and choice order. After saving the review from the classroom, cold launches on simulated days 1 and 4 opened the original and alternate prompts. The day 11 clearance question responded to a wrong quantity with a targeted clue, preserved the written reason for revision and disclosed the worked calculation after correction. Saving the result scheduled one new variant for day 12. That variant opened after a cold start without the old draft. [England trace](upper-maths-827b2f2-england.txt)

California's Algebra I lesson corrected the number of elapsed weeks and restored the original method choices. After the original and alternate review prompts on days 1 and 4, the day 11 task asked for a prediction from subscriber counts at weeks 3 and 6. The app prompted the learner to compare ratios after the additive guess, preserved the draft about elapsed weeks and revealed the 60-subscriber forecast after correction. A cold start on day 12 opened the next variant without the previous draft. [California trace](upper-maths-827b2f2-california.txt)

The first England attempt stopped at a review notice below the viewport. The test now scrolls to the notice. A shell time limit later ended a continuous run after day 1 had saved. The clock was restored before starting day 4 from that saved notebook. The remaining checks ran as separate steps. Both emulators returned to the original date with automatic time enabled. Split readbacks matched their pretest reports.

Run the rehearsal on a clean, already launched installation for each route. Use `england` or `us` as the value of `route` and the serial of the disposable emulator as `serial`. Keep the same saved installation for all five steps. The command uses Android CLI 1.1.17205650 and restores the emulator clock after each completed step.

```sh
for part in coach day1 day4 day11 day12; do
  python3 tools/check-emulator.py --device "$serial" --review-cycle \
    --review-upper-maths "$route" --upper-review-part "$part" || break
done
```

## Release review

All ten checksums in the frozen private rehearsal passed. The unsigned comparison covers two source exports and separate Cargo targets on the same host and toolchain. Production signing and Google Play processing remain pending.

The inventory has 3,494 pending rights decisions. Compared with `e376d0f`, it has four changed classroom source rows, three changed course rows and two changed spoken download rows. All 1,264 recording fingerprints and 221 native dependency source texts match. [Inventory summary](upper-maths-827b2f2-rights-summary.json) · [Inventory comparison](upper-maths-827b2f2-rights-comparison.json)

Independent educator and family evaluation, child privacy review, TalkBack and physical-device checks of this revision, and Google Play testing remain open. The simulated dates exercise the review implementation. Learning outcomes require independent evaluation.
