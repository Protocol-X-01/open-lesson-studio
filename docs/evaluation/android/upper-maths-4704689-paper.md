# Upper-secondary maths on paper

The two browser downloads from `4704689` exported the GCSE model-arch and California Algebra I workbooks with Chromium on A4, US Letter and A5. Testing began with synthetic working already entered. A personal copy included that text under the first lesson. The blank copy exported immediately afterwards omitted it, while the classroom retained it. [Course and browser rehearsal](../upper-secondary-maths.md)

All 24 PDFs contained the teaching prompts, sample coordinates, transfer questions and a separate answer section. The twelve matching PDFs from the two downloads had identical extracted text. Visual checks of the A4 arch and A5 demand workbook showed the two labelled axes and their value tables. The broader check also inspected 64 blank A4 and Letter exports across the regional courses in `courses/pathways.json`. [Export trace](upper-maths-4704689-browser-print.txt)

The checker allows a lesson to continue onto another page. It verifies lesson order, body and answer content, plot and table presence, and the location of the synthetic working. The source PDFs are retained in the private rehearsal folder.

## Android PDF export

The installed `4704689` splits matched the bundle's ARM64 library, DEX and assets on the offline 16 KB Android 16 emulator. Android Print Spooler and the system picker saved a six-page Letter PDF for each course. The blank England workbook omitted the entered synthetic working. The personal California workbook included the synthetic working once under the first lesson and excluded it from the answer section. Both PDFs retained the plots, coordinate tables, fresh problems and answer pages. [Print trace](upper-maths-4704689-device-print.txt)

Run `tools/check-emulator.py` with `--secondary-maths england --upper-maths --maths-workbook` on a fresh disposable emulator to open the blank preview. Use `--secondary-maths us --upper-maths --maths-workbook --workbook-with-answers` to open the personal preview. Save through Android's picker. Verify the resulting file with `tools/check-workbooks.py --course COURSE --pdf FILE` and add `--with-answers` for the personal copy.

These PDFs verify the printing behavior of `4704689`. Physical printers and physical-device export remain open.
