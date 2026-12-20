# Robin’s rhythm on a physical Android phone

This check uses classroom revision `a2512a755ee34afc1da94fd6a0b626e655307afe` on a physical ARM64 Android 15 handset with 4,096-byte pages, Chrome 159.0.8154.109 and Android WebView 159.0.8154.107.

## Phone browser

The HTML extracted from the offline ZIP matched the committed classroom by SHA-256. The phone loaded it over a USB loopback connection. The test browser tab blocked requests to other hosts. Robin accepted “Play rhythm” through Ask in both four-beat rounds and the six-beat challenge. The highlighted steps included each rest, while Web Audio scheduled taps only on beats 1, 3 and 4, then 1 and 4, then 1, 3 and 6. In every round the learner’s manually chosen beat and Robin’s question survived playback.

The same phone decoded Robin’s early Physics narration with the California and England curricula selected. Both audio streams matched the exact recording bytes for the chosen accent, and the lesson reported the corresponding language tag. These checks establish playback and selection on a handset. They do not establish how either accent sounds to a listener.

## Separate Android test app

The installed test APK uses `org.openlessonstudio.classroom.rehearsal` and the label **Open Lesson Studio Test**. A private source export changed the package ID and label while preserving the exact classroom. The local debug key signed the ARM64 APK, and the readback from the handset matched the signed file. The original installed classroom APK retained its original hash. The test APK contained all 1,382 expected embedded paths, passed 16 KB ZIP alignment and the ARM64 ELF alignment check, and requested neither internet access nor microphone permission. Its compiled backup rules exclude all nine domains from cloud backup and device transfer.

The signed test APK SHA-256 is `9aa0012e768a9b425108c2a336dbf7342d03696a71a1465bd77c43a863f33def`. This handset run uses 4 KB memory pages. An actual run on a 16 KB device, TalkBack listening, human review of the spoken accents, and production delivery require their own checks.

The handset displayed all six numbered labels in Robin’s challenge. Starting playback from **Trace the beat with Robin** registered an active stream for the test app in Android’s audio service. The stream finished, the drawing displayed its completion message, and the manually selected beat two was restored. The initial automated taps lost their place. The completed route used coordinates checked against the visible app. Android’s UI dump located the beat group but did not expose its name on this WebView. That observation leaves TalkBack speech unverified.

The phone owner replayed the challenge in the installed test app and confirmed hearing taps on beats 1, 3 and 6, with beats 2, 4 and 5 silent. The test app remains installed for further checks.
