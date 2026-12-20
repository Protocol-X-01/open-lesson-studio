# Retry an interrupted Android workbook preview

In the `4cab51b` rehearsal, Android saved an empty PDF and the classroom could not reopen the preview until a cold restart. The `b3209f2` classroom retires its print adapter if the classroom returns to the foreground and regains window focus before the adapter reports completion. It clears the prepared print sheet and leaves the original lesson and note in place. Only an explicit print action opens another preview. A retired adapter cancels late layout and write requests, which prevents it from reading a workbook prepared for a subsequent job. Regular preview relayout continues to use the active sheet until completion or return. [Earlier rehearsal](workbooks-4cab51b.md) · [Android adapter callbacks](https://developer.android.com/reference/android/print/PrintDocumentAdapter) · [Android activity focus](https://developer.android.com/reference/android/app/Activity#onWindowFocusChanged(boolean))

## Controlled interruption on Android 16

The rehearsal used a disposable API 36 emulator with 16,384-byte pages, ARM64 translation, airplane mode and Wi-Fi off. The candidate ordered AAB SHA-256 was `05287c43894351039bc7681081b2990b4a93e49df7d35956f3fb32c009016bcc`. The four temporary-key splits matched the bundle's installed ARM64 library, DEX and 31 assets. [Installed payload readback](print-recovery-b3209f2-installed.json)

On the frozen `4cab51b` baseline, the test entered synthetic working in California Grade 5 and opened **Print with my answers**. Stopping only Android Print Spooler returned focus to the classroom. The note and classroom process survived, but tapping **Print course workbook** did not open a new preview.

The same interruption on `b3209f2` displayed a recovery message. After dismissing it, the synthetic note was still visible in the same lesson and the classroom process had the same PID. An explicit **Print course workbook** action opened a fresh preview in that process. Android's system picker saved a seven-page Letter PDF with both practicals, their empty results cells and no synthetic working. The same note was still visible after saving. The PDF SHA-256 was `c0d21846ba506cd6e54eb50979099d7c5a275a735665784305769ea3dd6b11b2`.

An ordinary Back action closed the next print preview without a recovery message. The note remained in place and the same classroom process opened another preview on request.

This rehearsal interrupts the preview process. The earlier zero-byte save motivated the test, and the test does not claim to prevent failed writes by Android. Physical Android devices and print services outside the emulator still need a check.

## Browser downloads

Both rebuilt downloads passed notebook privacy checks with a simulated interrupted print message. A private preview was cleared, the local note remained, and a blank preview could be requested. The 24 Chromium PDFs across Letter, A4 and A5 retained both regions' practicals, empty results cells and separate blank and personal export behavior. The rights comparison identified one changed browser source row and 3,146 matching rows, including all 1,202 lesson recordings. [Exact browser comparison](../browser-rights-b3209f2.json)

## Frozen rehearsal

Two independent source exports on the same host, with separate Cargo build directories, produced byte-identical ordered unsigned AABs and universal APKs. The unsigned APK SHA-256 is `ca5ebb8d7a8adc651a07d30996037f2a0e6fa8cf17fbe6aa1e30ff697e150d5b`. Both builds passed all 209 Node tests and the Android package checks, including 16 KB alignment for both ARM ABIs. All ten rehearsal checksums matched. The frozen rights inventory contains 3,426 pending entries and the same 221 dependency source texts as the preceding rehearsal. [Build comparison](print-recovery-b3209f2-comparison.json) · [Package checks](print-recovery-b3209f2-packages.json) · [Rights summary](print-recovery-b3209f2-rights-summary.json) · [Rights comparison](print-recovery-b3209f2-rights-delta.json)
