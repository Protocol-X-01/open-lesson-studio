# Android rehearsal for Robin’s rhythm and the graph lesson

Source revision `2d198893d389b019b58a50f3a10c032d30397bf6`. Two clean Git exports with separate Cargo output directories on the same host produced identical ordered unsigned bundles and universal APKs. Both builds passed 227 Node tests, 16 KB alignment on ARM64 and ARMv7, 1,382 embedded classroom payloads per ABI, and the compiled backup rule checks. The two offline downloads matched their inventories, and all ten files in the private rehearsal matched their frozen checksums. [Android page-size verification](https://developer.android.com/guide/practices/page-sizes)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered bundle | `ba7ba194446d6c6a53c461b5f6f28e5d0a866aca59a1142679151e81fc86bc86` |
| Universal APK | `4cd40e5934b7c8001cb8708e6c7cd56e0f7acf72cb84ea58bcd160c347f692a9` |

The disposable API 36 emulator used 16,384-byte pages, WebView 133.0.6943.137 and ARM64 translation. Airplane mode was on and Wi-Fi was off during the classroom and backup exercises. Four temporary-key splits matched the bundle before and after testing, including the translated ARM64 library, DEX and packaged assets.

- **Trace the Beat.** Robin showed all numbered taps and rests across both rounds and the extension. Playback from inside the drawing started and stopped in Android’s audio service. The drawing returned to beat two and could be traced manually through beat six.
- **Read the graph.** Maya opened the association question offline. The table exposed sample day labels and values in Android’s accessibility tree. Both wrong choices received clues. The worked explanation distinguished the change within the warm days from the pattern across all four days.
- **TalkBack.** The optional notification prompt obscured the classroom during the first two attempts. After declining it, a disposable accessibility probe focused the full six-beat group with TalkBack enabled. The silent engine recorded no matching synthesis request on this run. The earlier complete synthesis request is pinned to a different revision. [Earlier rhythm accessibility check](rhythm-c0fedfd.md)
- **Local backup and restore.** Android’s offline LocalTransport rejected classroom backup. An initial control package was also ineligible. A separately launched, backup-enabled fixture then backed up a synthetic marker while the classroom was rejected in the same run. The restore request named both packages. Android restored only the fixture and the marker returned to its backed-up value. The compiled app declares nine exclusions each for cloud backup and device transfer. Hardware backup, cloud restore and device-to-device transfer still require separate tests.

The fresh inventory contains 3,723 unreviewed rights rows. All 1,380 lesson recordings and 221 retained dependency source-text files matched the prior rehearsal. The emulator and test fixtures were removed. Physical Android listening, independent learner and educator review, distribution rights, production signing and Play testing remain open.
