# Android rehearsal for circuits and momentum

The unsigned packages embed the classroom from `1424bb7`, with SHA-256 `d140cac5693277d00212c728cea211dd4a419f4964c6b5b93204a75b9aed248c`. The classroom is identical to the one tested in the two browser downloads at `b4273ad`. [Browser lesson and delayed-review checks](../upper-secondary-physics.md) · [Package report](physics-1424bb7-packages.json)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `f1fe5a62462828910f7fd17e69b1be86ffb55288b40c46fb1547eaa7231c0ed8` |
| Universal APK | `d761a8dada4c24f38a19ad8c92ca9b7612f4f4ae4c25dea5a6fba77587b70bf9` |

The bundle requested 16 KB ZIP alignment, the APK passed 16 KB zipalign and all four LOAD segments in each ARM library used 16,384-byte alignment. Neither library placed writable bytes after its GNU_RELRO boundary in the same 16 KB page. The DEX matched across the raw bundle, ordered bundle and APK. Each architecture had 1,272 embedded paths. The package includes 30 dependency credit files. Both compiled manifests request that app data be excluded from cloud backup and device transfer. [Android page-size guidance](https://developer.android.com/guide/practices/page-sizes#test) · [ELF RELRO check](physics-1424bb7-relro.json)

The host used Rust 1.95.0, Node 24.22.2, npm 12.0.1, OpenJDK 21, Gradle 9.9.2, Android NDK 27.1.12297006 and Bundletool 1.18.3. Gradle compiled with Android SDK 37.0 and Build Tools 36.0.0. The verifier used Build Tools 37.0.0. The first packaging attempt did not recognize the manually unpacked SDK platform. Registering the official platform metadata under the SDK's actual `android-37.0` directory resolved that error. The SDK and build caches were isolated.

Two Git exports on the same host with fresh Rust target directories shared the SDK and dependency caches. They reproduced the ordered AAB and universal APK byte for byte. Both builds passed 213 Node tests and verified all 715 ordered bundle payloads. All nine entries in the private rehearsal checksum manifest matched. [Package comparison](physics-1424bb7-comparison.json)

The source AAB and universal APK both declare minimum API 24. Bundletool generated and signature-verified a base and a native split for synthetic API 24 ARM64 and ARMv7 devices. It also generated the API 36 ARM64 split set with a base tailored to API 32 and later, which is consistent with the package manager's readback on the two emulators. The API 24 checks exercised split selection and signature verification. Runtime behavior on API 24 still needs a device check. [Synthetic split selection](physics-1424bb7-platform-range.txt)

The disposable emulators used Android 16 API 36, 16 KB pages, WebView 133.0.6943.137 and ARM64 translation on x86_64. Both ran in airplane mode with Wi-Fi off. Device readback from four temporary-test-key splits matched the package's ARM64 library, DEX and 31 assets. Package Manager reported a signature-only dynamic receiver permission. [Installed split readback](physics-1424bb7-installed.json)

## Circuit and momentum lessons

England opened **Follow current through a junction** and California opened **Predict the speed after carts stick**. Each played and stopped its bundled lesson narration. The tutor withheld the worked method, gave a targeted clue, and returned to the original choice order after a typed response to a smaller example. Each route opened a fresh transfer problem and checked a fictional AI claim. The incorrect claim response received a clue before the learner could see the worked explanation.

The first attempts exposed a Unicode limitation in Android's shell text-injection utility when it tried to type a choice label with a curly apostrophe. The England walkthrough restarted and selected that label directly. California resumed at the claim on the same installation and used the visible buttons. The typed smaller-example answers remained part of both checks.

The California workbook saved through Android's **Save as PDF** on the 2,048 MB AVD configuration. The five-page Letter PDF put the synthetic note in the first lesson exactly once. England's blank export on the 4,096 MB AVD was also five Letter pages and omitted the note present in the app. Both kept their worked explanations in the answer section. Post-export readback matched the original installation on both emulators. The earlier seven-page California maths workbook's low-memory failure remains open. [Walkthroughs and PDF hashes](physics-1424bb7-workbooks.txt) · [Earlier maths workbook rehearsal](maths-81cb62d.md#native-workbook-exports)

## Keyboard and TalkBack

After a cold launch, the keyboard returned to England's saved **Predict current in one loop** lesson. TalkBack 16.0.0.738667889 requested the method question, the incorrect option, its retry clue, the corrected option and the worked reason. The silent test engine checked those speech requests in sequence. Audio quality and independent use with a screen reader remain unverified. [TalkBack trace](physics-1424bb7-talkback.txt)

## Release review

The inventory binds the exact browser archives, AAB and APK. Compared with `81cb62d`, it adds six lesson records, six recordings and one spoken-download source file. All 3,494 earlier rows and 221 native dependency source-text fingerprints matched. All 3,507 rights decisions are pending. [Rights summary](physics-1424bb7-rights-summary.json) · [Rights comparison](physics-1424bb7-rights-comparison.json)

The public privacy policy still returned the earlier digest recorded in the Play review. The current build's physical-device check, independent learner and educator evaluation, child privacy and rights reviews, release signing and Play testing remain open. [Privacy evidence](../../../store/play/privacy-evidence.md) · [Play Console guide](../../../store/play/console-guide.md)
