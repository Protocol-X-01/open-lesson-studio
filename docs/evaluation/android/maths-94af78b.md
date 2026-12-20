# Android rehearsal for the smaller algebra examples

Two clean Git exports of `94af78bd249ebbe6444a10a07b79f32e7684595b` built on the same host with Rust 1.95.0, JDK 21, Gradle 9.9.2, Android SDK 37.0, Build Tools 37.0.0 and NDK 27.1.12297006. The ordered unsigned AAB and universal APK matched byte for byte. Both exports passed all 207 Node tests. All ten files in the frozen rehearsal matched the retained checksums.

| Unsigned output | SHA-256 |
| --- | --- |
| Ordered AAB | `31ccf4ae85d21fe682277790fe1126a96973333aab838b573d44163e07d4fb18` |
| Universal APK | `67b7564356e512015c5edccefd56d0e314543521c53f50a60f6012c5ca2dd6ed` |

The browser ZIPs and both native architectures embed classroom SHA-256 `01b36d3cc8ee0e02936c3b3536670e270e8fc932ece3b708bec5d403df583c69`. Each native library contains 1,188 embedded paths, including all 1,186 lesson recordings. Both ARM libraries passed the 16 KB ELF LOAD alignment check. The ordered bundle requests `PAGE_ALIGNMENT_16K` and the APK passed `zipalign -c -P 16 4`. Packaged backup flags were disabled and the compiled rules contain nine exclusions each for cloud backup and device transfer. The only app permission is its signature-protected receiver permission.

## Offline 16 KB runtime

Four splits signed with a temporary key installed on a disposable Android 16 API 36 emulator with 16,384-byte memory pages, ARM64 translation and WebView 133.0.6943.137. Airplane mode was enabled and Wi-Fi was off. The installed ARM64 library, DEX and 31 assets matched the exact bundle. Android reported version code 1000000, target SDK 37 and the signature-protected permission. [Installed payload report](maths-94af78b-installed.json)

In **Keep the equation balanced**, the installed app played and stopped the bundled narration. After `4x = 27`, **Show me another way** opened the smaller comparison. It accepted `point five x equals two point five` as text input and returned to the unfinished method question. The mixed method revision requested a single choice. A definite revision then opened the explanation. In the transfer problem, **Why** after an incorrect step opened a smaller example. **Back to my question** restored the original transfer prompt, and the worked explanation appeared after selecting **Compare my working**. [Recorded test run](maths-94af78b-device.txt)

The voice check observed Android playback state with host audio muted. The decimal transcript was supplied using Android text input. Live microphone use, audible speech quality and the latest revision on physical hardware remain unverified.

## TalkBack on the California function table

With the Grade 8 lesson saved, TalkBack 16.0.0.738667889 and a temporary silent synthesis fixture opened the table question, requested its retry clue after the alternate choice and requested its corrected explanation. The first run stopped at the optional Accessibility Suite notification prompt. Declining it and cold-launching the classroom with TalkBack already active let the keyboard route complete. The fixture records recognised phrase identifiers requested for synthesis. Human listening and screen-reader use on physical hardware remain open. [TalkBack trace](maths-94af78b-talkback.txt)

## Backup and device transfer attempts

With a test notebook saved and the emulator offline, Android’s local backup transport reported **Backup is not allowed** for the classroom package. The overall command reported success, so the package-specific result is the evidence. The simulated device-to-device transport returned `-1000` at initialization and rejected the classroom package. That attempt did not verify an actual migration or restore. The original transport and disabled backup state were restored. [Android backup and transfer testing guide](https://developer.android.com/identity/data/testingbackup)

## Rights and distribution

The freshly generated inventory binds all 3,410 pending review entries to this exact Android and browser candidate. Relative to the `f8e326d` rehearsal, three classroom source records changed and all 221 collected dependency text digests matched. The rights checker still reports 3,410 unreviewed rows. [Inventory summary](maths-94af78b-rights-summary.json) · [Comparison](maths-94af78b-rights-delta.json)

The local unsigned rehearsal retains version code `1000000`. The release version code, signing, authorised privacy update and Play testing are pending.
