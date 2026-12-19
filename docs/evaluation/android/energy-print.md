# Android energy workbook and print export

## Baseline · 1126ab2

Two builds produced the same ordered unsigned bundle and unsigned universal
APK. The installed packages on a disposable Android 16 emulator matched
the bundle’s ARM64 library, DEX and untransformed assets. The emulator
reported 16,384-byte pages, airplane mode enabled and Wi-Fi disabled.
It used ARM64 translation on the x86_64 host.

In the England cooling activity, Android accepted two synthetic sets of
readings and showed the expected warming comparison. The first automation
attempt stopped before the thermometer field came into view. A recovery
attempt sent Back with no keyboard open and returned to the launcher.
The revised automation reached the input below its label and dismissed
the keyboard only when visible. This run completed the calculation and
opened Android’s Print Spooler.

The Print Spooler initially showed the six-page Letter workbook for
**Audit energy in a household**. Choosing **Save as PDF** produced a
two-page **What can you see?** worksheet. Text extraction from the saved
file confirmed the mismatch. That export is a failed test of the build.

## Corrected print lifecycle · 265d948

The Android bridge prepares the chosen print sheet when the learner
requests it. The corrected page keeps that content through repeated WebView
print events. It clears the prepared content after the native adapter
reports completion, or when the learner leaves the course or notebook.
Ordinary browser printing retains its browser event handlers.

The corrected build completed the same typed comparison offline on the
same disposable emulator. Print Spooler showed the six-page Letter
workbook. We switched to A5 to request another layout, then saved to
Downloads through Android's system picker. Text extraction from the
actual 11-page A5 PDF confirmed the energy workbook title, the warming
practical, blank cells for all three reading times and the feedback
section. The generic worksheet title and the synthetic inputs and
comparison result were absent.

| Saved PDF | SHA-256 |
| --- | --- |
| Baseline, generic worksheet | `ce7caca2fcac513890a4df37ff54072f17c487626e3590491ec1e7c32b2f7e9c` |
| Corrected, energy workbook | `91accaa8d5d0d17ce475467e22ad31ed0fead3345207b5c5f59627efc0cc185b` |

The [installed split report](energy-installed.json) binds the corrected
test to the ordered bundle. The browser regression exercises repeated
print events, concurrent print requests, job completion and a notebook
switch during an outstanding job. A separate keyboard check with Orca
read the temperature input label and the resulting warming comparison.
The 184 Node tests and both offline archive checks passed. The
disposable emulator was shut down and its temporary AVD deleted.

## Reproducibility and review

The fresh Git export produced its Gradle packages before the process
exited with status 143. Bundle ordering then ran on those packages.
The resulting AAB and unsigned APK were byte-identical to the reference
on this host. Both ARM targets passed the reference build's 16 KB alignment
and embedded content checks. All ten private rehearsal files verified
against the recorded hashes. [Comparison](energy-comparison.json) ·
[Package report](energy-packages.json) · [Checksums](energy-SHA256SUMS)

The [rights inventory](energy-summary.json) contains 3,029 items awaiting
review. Since `381f7fa`, the [delta](energy-delta.json) records six added
course entries, three changed courses and 221 identical dependency source
texts.

The Android test covers an emulated offline England lesson. A physical
Android print check, Android coverage for the matching California practical,
independent educator and family review, rights and child privacy review,
release signing and Google Play testing remain open. The account owner
reports that Google verified the account.

## Two regional investigations · 40c5b3a

The updated comparison was tested on a fresh 16 KB API 36 Pixel 6
emulator with ARM64 translation. Airplane mode was on and Wi-Fi was off.
Both ARM targets passed the local package checks. The first installed
split readback ran before the new package report was written and rejected
the old report. A repeat after the build finished [matched the four
installed splits to the new bundle](thermal-readings-installed.json).

- **California.** Entered an equal-mass trial, a repeat and a changed-ratio
  trial. Android showed the ideal third prediction of 18 °C. The system
  picker saved the seven-page Letter workbook **Test a temperature model**.
  It contained the correct practical and all three recording columns.
- **England.** Reset the disposable classroom and entered room temperature
  and both cups’ start and end readings for two trials. Android showed
  the expected slower-warming comparison. The system picker saved the
  six-page Letter workbook **Audit energy in a household** with the room
  temperature instruction and blank recording rows.

Text extraction verified headings, practical tables and the feedback
sections in both saved PDFs. The scratch inputs and computed feedback
were absent. California's longer row labels split mid-word on the
emulator, so `9bcfe83` widened the first column on small screens and
shortened two labels. The layout was checked in offline Chromium at 320
CSS pixels on the main page and both ZIPs. The Android run used the
preceding `40c5b3a` build.

| Workbook | Saved PDF SHA-256 |
| --- | --- |
| California, Letter | `1874606b985fd7c6caac02dc23a5ea2f78c6910301d53f3c70078bdba6630262` |
| England, Letter | `57ec13b5b9309d1f5656eaf7e4ed71a56306b125c2e1a81f3d8352522b2c4af8` |

The values were synthetic and only the disposable AVD was removed.
Physical Android, a fresh reproducibility check for the updated source,
independent family and educator evaluation, content rights, release
signing and Google Play testing remain open.
