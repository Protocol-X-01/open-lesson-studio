# California fraction number lines on Android

The private Android rehearsal pins classroom revision `30a11ce0b60eef5e4abfd8ac7a3ea9a23bfb7c49`, which includes **Mark a park trail**, three Grade 3 lessons that use a number line to teach equal parts, positions and equivalent fractions. [California lesson and browser evidence](../california-fraction-lines.md)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `5d4e1c25b9cc44223826bc02f314f0462f3219abc8acb8a92ba52a92dafa7819` |
| Universal APK | `b5008f776e7ac621c903daf539ecfdf9f5e76a217a8b2423069fe14b58121cfa` |

The ordered bundle declares 16 KB page alignment. The two ARM libraries passed 16 KB ELF alignment, and the unsigned APK passed the 16 KB ZIP alignment check. Each ABI contains 2,104 verified embedded paths. All 2,102 recordings match the spoken browser ZIP byte for byte, including the 27 fraction recordings. The compiled manifest disables backup and excludes nine domains from cloud backup and device transfer. Actual backup and restoration remain open.

The first installed rehearsal exposed low contrast on the teacher’s number line. It is fixed in the classroom source. The package hashes above identify the build that exposed it.

## Installed rehearsal

The ARM64 test split passed 16 KB ZIP alignment. On an offline API 36 emulator, installed split readback matched the bundle’s native library, DEX and asset payloads before and after the rehearsal. Android showed active playback for each of the three classroom recordings and stopped each one on request. The three traces reported the expected distances. Maya gave the halfway comparison. A separate pass reopened the classroom, requested the open hint and saved the selected lesson to the local notebook. The first automated pass ended during the second question. These observations cover the individual steps across two runs.

The silent TalkBack fixture did not observe the trace control during its cold keyboard traversal. Tracing from the selected lesson with TalkBack remains open.

## Physical-device checks

Open **School courses → US · California standards → Grade 3 → Mathematics → Mark a park trail**. Check the three activities in order. Each **Read activity aloud** control should play Maya’s American English recording and stop on request. In the three diagrams, tracing to A, T and Q should report one of four steps, four of six and four of eight respectively. In the last lesson, ask whether 3/6 and 4/8 are equal. The comparison should say that both land halfway along the same whole. When explicitly asked for a clue, Maya should ask how to mark both lines from zero using the same whole.

On a physical Android tablet and on iPhone and iPad Safari, repeat the checks with touch and the device screen reader. Verify that the control and new distance are announced, and that the keyboard leaves both the question and Ask control usable in both orientations. Check the two regional story voices alongside this lesson. The browser tests cover emulated layouts and play requests. Human listening and physical-device checks are still open.
