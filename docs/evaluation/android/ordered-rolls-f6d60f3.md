# Ordered rolls on Android

This rehearsal covers classroom revision `f6d60f31eef73182d6aba374979a71a215f2d1f4`. Both clean source exports used separate Cargo targets and the same Java, Android and dependency caches on one host. Both unsigned packages matched byte for byte. All 232 classroom tests passed in each export, and the frozen rehearsal passed all ten file checksums. The reference build initially attempted to download Build Tools 36. The repeat used the same installed SDK as the recovered reference build.

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `0b5e2747614f5e8308469052f5e277114d0c20e8239cd3596c322d24d7968058` |
| Universal APK | `a2f394c1dd3ef8056bb8c31caf96b834f803ffd0c72b30b89a977f69c4b4acb4` |

Both ARM libraries have 16,384-byte ELF load alignment. The unsigned APK and the locally signed ARM64 split passed 16 KB ZIP alignment checks. The bundle contains 1,404 verified classroom paths in each ABI. Its compiled rules exclude nine domains each from cloud backup and device transfer. Actual backup and restore still require a separate check. [Android page-size validation](https://developer.android.com/guide/practices/page-sizes)

## Offline lesson walkthrough

A disposable Android 16 emulator reported 16 KB pages and WebView 133.0.6943.137. It used ARM64 translation with airplane mode enabled and Wi-Fi off. Four locally signed splits installed. Their ARM64 library, DEX and 31 package assets matched the reference bundle before and after the lesson.

1. Maya offered a grid hint before revealing the chance of rolling a total of 10. On request, she counted 3 of 36 equally likely pairs.
2. In the spinner exercise, an incorrect response prompted a clue about finishing a total with the second spinner. The test repeated that response before opening the transfer activity. The next activity used independently drawn cards. An incorrect choice opened a smaller list-making step. Revising the choice explained why 4 is more likely than 2.
3. An incorrect reason opened a question about what the first pile supplied. Revising it returned the explanation about the two positions. A fresh question about loaded number cubes opened the written explanation of unequal pair probabilities.

The first emulator pass stopped when the layout tool shortened long input text. A second run used shorter questions and checked the input before submission. A subsequent TalkBack probe found the spinner prompt in the accessibility tree. Its silent speech fixture captured no matching requests for the prompt or choices. The fixture was removed and the emulator was shut down.

## Release scope

The rights audit verified the four frozen downloads and the inventory with 4,040 entries pending review. Compared with the preceding rehearsal, one software entry changed and 4,039 entries matched. All 221 dependency source texts matched.

The physical handset still has the preceding test build. Listening, physical TalkBack, independent family and educator evaluation, content rights, child privacy, production signing and Google Play testing remain open.
