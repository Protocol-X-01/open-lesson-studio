# Primary science on Android

The reference build used `75aaba6` and passed the Android package
checks for both ARM targets. Each library contained 860 expected
embedded paths, including the classroom HTML and all 858 lesson
recordings. The installed ARM64 library, DEX and untransformed assets
matched the ordered bundle. The temporary test key signed four splits.
[Package report](primary75-packages.json) · [Installed splits](primary75-installed.json)

A disposable Pixel 6 emulator ran Android 16 with 16,384-byte pages.
It used ARM64 translation on the x86_64 host. Airplane mode was on
and Wi-Fi off. An Android System UI warning interrupted the first
launch. Selecting Wait returned the classroom to the foreground.
This interruption limits the stability evidence.

## England Year 4

The test opened **Change the pitch** through the native curriculum
selectors and started and stopped the bundled recording. A synthetic
wrong answer about the longer overhang got a clue. The teacher showed
a review due the next day once review was explicitly enabled. Asking
why produced a second clue, and the correct choice led to a method
question. Selecting the vibration-rate comparison opened the worked
response. **New problem** then asked about a guitar string without
displaying its worked answer.

The system picker saved the six-page Letter workbook **Test the sounds
you hear**. Text extraction from the saved PDF confirmed the ruler
practical, blank records, questions and separate feedback. The teacher
conversation and review notice were absent. The PDF hash is
`24e233442f960f19e0b8b520fc4e247919c72fc90a3855a9d8422335b8f4dc72`.

## California Grade 4

The next run reopened a fresh classroom on the same disposable install.
**Ask a question about a collision** played the bundled recording. A
synthetic answer about the resting marble's shape got a clue, and the
teacher showed a next-day review date. Asking why led to a second clue.
The corrected answer led to the question about varying arrival speed,
followed by a fresh cart problem with its answer held back.

The system picker saved the six-page Letter workbook **Follow energy
through a toy lab**. The saved file contained the cart practical, its
blank record and the separate feedback section. The conversation and
review date were absent. The PDF hash is
`3faeb3ccff8807110845a474a0aa32ce8c79b902ed6062de2ab82ee9c475b678`.

Run `python3 tools/check-emulator.py --device SERIAL --primary-science england`
or use `us` on a fresh classroom. The test checks the scheduled date.
Actual next-day review and retention were outside these Android runs.
The emulator was shut down and only its disposable AVD was deleted.

## Rebuild and review

The independent Git export verified both offline ZIPs. The build process
exited with status 143 while working on the second ARM target. Its next
preflight caught a zero-byte compressed asset. Cleaning the application
package's ARMv7 release cache inside the export let the build resume
with the prior ARM64 output and dependencies. Its ordered unsigned AAB
and unsigned universal APK matched the reference byte for byte on this
host. All ten checksums verified after assembly. The scratch export
was then removed. [Comparison](primary75-comparison.json) ·
[Private rehearsal hashes](primary75-SHA256SUMS)

The inventory holds 3,042 entries awaiting review. It includes six new
course lessons and six new recordings since `265d948`. The 221 dependency
source text hashes match the earlier inventory. [Inventory summary](primary75-summary.json) ·
[Changes](primary75-delta.json)

Physical Android, Android TalkBack for these lessons, family and
educator evaluation, rights and privacy review, release signing and
Play testing remain open. The account owner reports verification
complete. The rehearsal stayed private.
