# Robin’s numbered rhythm with TalkBack

The Android build from the clean `c0fedfdfedb8d4eb0a36f70e3df440fcf271ede7` export exposed the complete numbered sequence in both four-beat rounds and the six-beat extension. The six-beat accessible name said “Beats in order. Beat 1, tap. Beat 2, rest. Beat 3, tap. Beat 4, rest. Beat 5, rest. Beat 6, tap.” The shorter rounds each showed their own pattern. [Earlier Android playback and drawing checks](computing-67374ab.md#offline-emulator)

On the offline API 36, 16 KB emulator, TalkBack 16.0.0.738667889 was enabled before a cold classroom launch. A temporary test instrument moved accessibility focus to the six-beat pattern while preserving active accessibility services. TalkBack requested the complete sequence in one synthesis request. The silent test engine recorded seven fixed identifiers for the full sequence and its six labelled beats. Touch and keyboard navigation to the group and audible pronunciation still need separate checks. The test engine and probe were removed and the emulator was shut down.

This was one clean build of the label change. Both ARM libraries passed 16 KB alignment, the APK passed ZIP alignment and the compiled backup exclusions passed. The packaged HTML matched both current browser archives. The four installed splits matched the bundle before and after the test. All 218 Node checks passed. Two transient TLS failures during dependency download cleared on retry. [Package checks](rhythm-c0fedfd-packages.json) · [Installed split checks](rhythm-c0fedfd-installed.json)

| Unsigned artifact | SHA-256 |
| --- | --- |
| Ordered Android App Bundle | `32c92e498e6f3a1b0e3b815305561e5211e4643b65b638369ddf4ba417045b7a` |
| Universal APK | `5fe190746cd1f5aa20b4ed308124dd1e6fe41d805f409acc4fd727b41861d03b` |

Physical-device listening, human accessibility and learner evaluation, rights decisions, child privacy review, a final version code, production signing and Google Play testing remain separate release gates. [Earlier reproducible package and rights review](computing-67374ab.md#rights-and-release-review)
