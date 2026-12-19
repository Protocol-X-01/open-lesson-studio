# Secondary English delayed review on Android

The Android rehearsal uses classroom revision `357ea48`. The installed
classroom includes the worked examples for England Key Stage 4 and
California Grades 9–10. [Lesson scope and browser results](../english-review.md)

The ordered unsigned AAB requests 16 KB alignment. Both the ARM64 and
ARMv7 libraries contain 866 classroom paths, including the exact
`357ea48` classroom HTML and 864 lesson recordings. The ELF load segments
and the unsigned universal APK passed their 16 KB alignment checks.
The rehearsal uses version code 1000000. [Package inspection](secondary-english-packages.json)

Four splits passed signature and alignment checks with a temporary test
key, then installed on an Android 16 Pixel 6 emulator. It reported
16,384-byte pages and WebView 133.0.6943.137 and used ARM64 translation.
The installed ARM64 library, DEX and 31 assets matched the ordered
bundle. Airplane mode was on and Wi-Fi was off.
[Installed split inspection](secondary-english-installed.json)

The native review route starts in a newly reset classroom on a
disposable emulator. It opts into review, selects the regional lesson,
submits a misconception and saves the resulting review date. It
advances the clock and launches a fresh app process for each follow-up.

In England’s **An impatient harbour**, the review asks what “sighed”
adds to a sentence. The test used **Try a different example** with
the on-screen reasons visible, chose the wrong explanation for a
change of verb, and read Maya’s explanation about pitch and duration.
It returned to the original reasons and completed the review. Fresh
questions about “coaxed” and the contrast between “crept” and “marched”
appeared on simulated days 2 and 5. The dates moved by one, three and
seven days after the corresponding reviews.

In California’s **Who answered the poll?**, the test wrote a draft
reason about the bike-rack survey, then took a worked example about a
robotics club survey. After Maya explained whom the survey reached,
the original draft returned intact. The test replaced the draft with
a supported explanation and saved the next-day review. On day 2 the
question asked which claim about an online survey of drama fans
needed a different sample. On day 5 it asked which headline was
supported by a poll that drew 80 replies from 500 families. This
route also verified the one-, three- and seven-day intervals.
[Device trace](secondary-english-device.txt)

Run `python3 tools/check-emulator.py --device SERIAL --review-cycle --review-english england`
or use `us` on a separately reset classroom. The script restores the
emulator clock when it exits.

## Fresh build and review inventory

A fresh Git export with the same host, toolchain and dependency caches
reproduced the ordered unsigned bundle and unsigned universal APK byte
for byte. Both builds passed 186 Node tests. The fresh export also
verified both browser downloads and all ten rehearsal checksums passed.
[Binary comparison](secondary-english-comparison.json) · [Checksums](secondary-english-SHA256SUMS)

The private rights inventory has 3,055 unreviewed entries. Compared
with `7fa6b07`, six lesson entries, two classroom sources and one
spoken download entry changed. All 221 collected dependency texts
matched by hash.
[Inventory summary](secondary-english-rights-summary.json) · [Inventory comparison](secondary-english-rights-delta.json)

The device evidence covers a disposable emulator and synthetic
responses. Physical Android, natural speech, independent educator and
family evaluation, child privacy and rights review, production signing,
version allocation and Play testing remain open. The account owner
reports verification complete. The rehearsal remains private.
