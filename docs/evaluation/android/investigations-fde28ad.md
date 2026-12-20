# Primary investigations on Android

This rehearsal uses revision `fde28ad`. It includes England Year 4
**Trace the sound path** and California Grade 4 **Compare repeated cart
runs**, both playable without a network connection or a model.
[Classroom evidence](../primary-physical-science.md)

The test uses an Android 16 Pixel 6 emulator with 16,384-byte pages,
WebView 133.0.6943.137 and ARM64 translation on an x86_64 host. Airplane
mode was on and Wi-Fi was off. Android System UI displayed an
unresponsive prompt before the app was installed. Choosing Wait
returned the launcher. This setup limits what the run establishes about
startup stability.

The bundle contains both ARM64 and ARMv7 libraries with 16,384-byte ELF
load alignment. Each has 860 embedded paths and the classroom HTML
from the specified revision. The unsigned universal APK passed the
local ZIP alignment check. The bundle's backup settings passed
inspection. Four emulator splits signed with a temporary key passed
signature and alignment checks. Reading back the installed ARM64
library, DEX and 31 untransformed assets matched the ordered bundle.
[Package inspection](investigations-packages.json) · [Installed splits](investigations-installed.json)

A fresh Git export reproduced the unsigned APK and ordered AAB
byte for byte on the same host and toolchain. All ten rehearsal
checksums passed. The rehearsal retains version code 1000000.
[Comparison](investigations-comparison.json) · [Checksums](investigations-SHA256SUMS)

For either course, start a clean app state on the disposable emulator
and run `python3 tools/check-emulator.py --device SERIAL
--primary-investigation england` or use `us` for California. This check
uses typed synthetic responses.

The England run changed the snapshot to the listening end and confirmed
that the near and middle markers returned to their starting positions.
The teacher asked the learner to trace the near marker after an incorrect
answer. After a revision, the test switched to empty space, read the
new observation and corrected a claim that sound would still reach the
listener. The app returned to the original ruler question.

The California run started after the disposable app data was cleared.
It showed all three fast-run distances on the smooth surface. The
teacher prompted a shortest-to-longest comparison after a typed
misconception. Switching surfaces changed the fast-run readings.
The teacher asked which conditions had changed and explained why
the distances alone could not isolate the effect of speed. The app
returned to the original cart question. Both runs finished offline.
[Device results](investigations-device.txt)

## Notebook regression checks

The main classroom and both extracted ZIPs passed the isolated Chromium
notebook checks. These covered stale selections across tabs, cancellation,
erasure, reuse of a nickname, suspended-page restoration and discarding
a pending teacher reply. Print isolation checks covered blank and
personal copies and simulated callbacks from the Android print bridge.
These checks used synthetic schoolwork. The print callback tests ran in
Chromium.

## TalkBack on the installed rehearsal

The same ordered bundle was installed on a separate 16 KB Android 16
emulator. Installed split readback again matched the report. TalkBack
16.0.0.738667889 ran offline before the classroom opened. The optional
notification request was declined.

In England Year 4, keyboard navigation reached the sound model and
selected **At the listening end**. TalkBack requested the observations
that the far marker moved and that the near and middle markers were back
at their starting positions. **Check my setup** prompted a comparison.
Shift+Tab reached **Back to the lesson question** and pressing Enter
requested the original ruler prompt. Forward Tab after the setup prompt
continued to later controls, so the test returned by the reverse route.

In California Grade 4, selecting **All three runs** requested each
smooth-surface reading group in order. The speech requests preserved the
slow readings of 4, 6 and 5 inches, medium readings of 8, 6 and 7 inches,
and fast readings of 10, 9 and 11 inches. TalkBack then requested the
setup comparison and the original cart question after the learner
returned by keyboard. [TalkBack evidence](investigations-talkback.txt)

The [test procedure](../../../tools/talkback-test/README.md#check-the-primary-investigations-with-talkback)
uses a silent test voice that logs only fixed phrase identifiers. It
tests the requests sent to the speech engine. Audible playback and
touch gestures need separate checks.

## Rights and release gates

The private inventory has 3,042 unreviewed entries. Four lesson
entries, two classroom source entries and two files in the spoken
download changed since the `75332bd` rehearsal. All 221 collected
dependency source text hashes matched. [Inventory summary](investigations-rights-summary.json) · [Inventory changes](investigations-rights-delta.json)

Physical Android, natural learner speech, independent educator and
family evaluation, rights and privacy
review, production signing, version allocation and Play testing remain
open. The account owner reported developer verification complete.
