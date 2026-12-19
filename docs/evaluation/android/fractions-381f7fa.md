# Android fractions rehearsal · 16 December 2026

The reference build used source revision `381f7fa`. It ran 181 Node tests
and packaged the classroom and 846 recordings. The package check inspected
the raw bundle, ordered bundle and universal APK. It found the expected
classroom HTML hash and 848 embedded paths in each ARM library and verified
16 KB alignment. [Package report](fractions-packages.json)

A fresh Pixel 6 emulator ran API 36 with 16,384-byte pages. It used ARM64
translation on the x86_64 host. Airplane mode was enabled and Wi-Fi was off.
The temporary test key signed four splits. The installed executable and
untransformed assets matched the ordered bundle. [Installed split report](fractions-installed.json)

The initial run timed out at the welcome screen while Android displayed
a System UI “not responding” dialog. After selecting Wait, the classroom
returned to the foreground and the same app install passed the full
`tools/check-emulator.py --device SERIAL --fractions` journey. The teacher
asked what the two in one half counts after the learner typed a correct
number with a mistaken reason. The worked answer stayed hidden. After
the correction, the learner solved a new quarter-of-a-tray problem and
explained how the spaces were grouped before opening the original worked
answer.

The assembly fixture accidentally read the live build directory because
the function’s default output path had already been bound before the test
patched the repository root. The fixture now passes its temporary output
path explicitly. All four assembly tests, nine bundle tests, eight rights
inventory tests and the synthetic upload signature checks passed.

Real learner use, physical Android devices, final signing and Google Play
testing remain open. The System UI interruption limits the emulator
stability evidence.

## Reproducibility and rights review

A fresh Git export of `381f7fa` verified the browser archives and built
both ARM targets with the same local SDK and dependency caches. Its
ordered unsigned AAB and unsigned universal APK were byte-identical to
the reference. All ten files in the private rehearsal verified against
their SHA-256 sums. [Comparison](fractions-comparison.json) ·
[Checksums](fractions-SHA256SUMS)

The matching rights inventory contains 3,016 items awaiting review.
Compared with `6c0c09b`, 18 courses and seven classroom source entries
changed. The dependency fingerprints match the previous inventory.
[Inventory summary](fractions-summary.json) · [Delta](fractions-delta.json)
