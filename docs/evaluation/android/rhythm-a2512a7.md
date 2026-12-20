# Private Android rehearsal for Robin’s rhythm and early voices

This rehearsal uses classroom revision `a2512a755ee34afc1da94fd6a0b626e655307afe`. Two fresh Git exports used the same host and toolchain with separate Cargo output directories. The reference reused build work from the handset rehearsal, and the second started with an empty output directory. Both passed 228 Node tests and produced identical ordered unsigned bundles and universal unsigned APKs. The comparison covers the ordered bundle. Both browser ZIPs were verified and included with the Android packages. All ten frozen checksums passed.

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered bundle | `c21d87082ca691359ca0afdb2b103c74b0c8b994b9b4a9f834bf835225b0459d` |
| Universal APK | `bf80b84815e78aceeba6c23349192935ee737b620e5f35db918a343fcc30b182` |

Both packages contain 1,382 exact classroom paths per ABI. All inspected ARM64 and ARMv7 ELF load segments align to 16,384 bytes. The bundle requests 16 KB alignment and the universal APK passes 16 KB zipalign. The compiled backup rules exclude nine domains each from cloud backup and device transfer.

## Offline Android 16 walkthrough

Four temporary-key splits installed on a disposable API 36 emulator with 16,384-byte pages, WebView 133.0.6943.137 and translated ARM64. Airplane mode was enabled and Wi-Fi was off. Before opening Robin’s puzzle the installed DEX, native library and untransformed assets matched the unsigned rehearsal bundle.

- Entering **Play rhythm** through Ask in the first round produced audio activity in Android and showed the completion message. The check verified the numbered taps and rests for both four-beat rounds and the six-beat challenge.
- In the six-beat drawing, playback started from beat one and restored the learner’s manual position at beat two when it finished. The check advanced the drawing manually through beat six and verified that playback had stopped.
- Android’s accessibility bridge returned an empty root shortly after launch. A subsequent snapshot succeeded and the walkthrough completed.
- With TalkBack enabled, the full six-beat group accepted accessibility focus. The silent synthesis fixture captured no matching utterance, so the focus result leaves spoken output unverified. The fixture and its settings were removed. The installed split report matched byte for byte before and after the tests.

The separate physical handset rehearsal confirms the six-beat pattern was heard on a 4 KB Android device. [Physical phone evidence](physical-rhythm-a2512a7.md)

## Release review

The private rights inventory now has 4,011 items pending review, including 288 additional early Science and Physics voice recordings. All 1,380 separately downloadable lesson recordings and 221 retained dependency source-text files matched the previous rehearsal. The candidate remains private. Independent family and educator evaluation, rights and child privacy review, production version allocation and signing, and Google Play testing remain open.
