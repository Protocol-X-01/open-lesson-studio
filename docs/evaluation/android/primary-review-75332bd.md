# Primary science review on Android

The private rehearsal for `75332bd` contains the two offline ZIPs,
the unsigned universal APK and the ordered unsigned Android App Bundle.
A fresh Git export produced the same APK and ordered bundle byte for byte
on the same host and toolchain. All ten rehearsal checksums passed.
[Package inspection](primary-review-packages.json) · [Rebuild comparison](primary-review-comparison.json) · [Rehearsal checksums](primary-review-SHA256SUMS)

The ordered bundle had four 16,384-byte ELF load alignments in each ARM
library. Both libraries held the same classroom HTML and 860 embedded
paths per architecture. The universal APK passed 16 KB ZIP alignment
checks. The manifest and compiled backup rules passed inspection.

A disposable Pixel 6 emulator ran Android 16 with 16,384-byte pages and
ARM64 translation on x86_64. Airplane mode was on and Wi-Fi was off.
An Android System UI warning appeared before installation. Choosing
**Wait** returned the launcher. Four splits signed with a temporary test
key passed signature and ZIP alignment checks. Reading them back matched
the ARM64 library, DEX and 31 untransformed assets to the ordered bundle.
Package manager reported one app-defined signature permission and no
backup or debug flag. [Installed split evidence](primary-review-installed.json)

## Delayed review on the device

The test opens a regional lesson through **School courses**, submits a
typed misconception and saves the resulting review plan. On simulated
day 1 it takes a worked example, chooses the incorrect example answer
and checks the response. The original typed reason remains editable.
The test then corrects the reason and checks the worked response and
next-day schedule.

Each later review starts after a cold app launch. The test checks the
replacement question, looks for the previous draft and example in the
visible review, then completes both choices independently. It checks a
three-day gap after day 2 and a seven-day gap after day 5. The original
device clock setting and elapsed time are restored when the test ends.

Both routes passed, including the worked example, draft restoration and
the later appointments. The England route went from comparing two
vibrating strips to checking a shorter string and distinguishing pitch
from loudness. The California route went from observing a struck ball
to designing a collision test and interpreting evidence of energy
transfer. The first England prompt describes a comparison but asks
which pitch will “change upward.” The later classroom replaces it with
a direct higher-note comparison. [Device results](primary-review-device.txt) · [Wording changes and browser checks](../primary-physical-predictions.md#wording-and-evidence-review)

Run `python3 tools/check-emulator.py --device SERIAL --review-cycle
--review-primary england` or use `us` for California. Use a fresh
classroom state for each run. These are synthetic answers and simulated
dates. The separate observer sheet describes how to collect independent
transfer and later-visit evidence with families. [Observer sheet](../primary-physical-observer.md)

## Rights and release gates

The rights inventory holds 3,042 unreviewed entries. Compared with
`75aaba6`, the hashes changed for six lessons, three classroom source
files and two files in the spoken download. All 221 dependency source
text hashes matched. [Inventory summary](primary-review-rights-summary.json) · [Inventory changes](primary-review-rights-delta.json)

Physical Android, TalkBack for these reviews, independent educator and
family evaluation, content rights and child privacy review, production
signing, version allocation and Google Play testing remain open. The
account owner reported developer verification complete.
