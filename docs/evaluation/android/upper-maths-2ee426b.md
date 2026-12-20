# Keep the active maths plot through teacher help

On the offline Android rehearsal of `4704689`, a learner traced the model arch's right foot at (8, 0), asked about the difference between a root and the highest point and listened to two teachers. **Back to my question** restored the method prompt and choice order. The selected point and open plot were gone. The offline browser replay reproduced the loss during the first inquiry reply. [Android observation](upper-maths-plot-before-device.txt) · [Browser observation](upper-maths-plot-before-browser.txt)

In `2ee426b`, an inquiry keeps the current lesson figure visible, including through **Show me another way**, teacher comparison and return to the explanation. The chart and selected point remain available while the learner reads or listens. A new problem still uses its own context. The regression checks the selected trace, original method prompt, choice order and review state. It also tries a wrong method in the returned question and then a new problem with its worked feedback withheld until requested.

## Browser downloads

Each corrected download passed the six keyboard journeys and all eighteen scheduled review questions across simulated days 1, 4 and 11. axe-core reported zero A or AA violations in the checked states. Both downloads passed the twenty-four blank and personal workbook checks across A4, Letter and A5. The earlier England and California algebra journeys passed their interval and cancellation checks. Native PDF exports on the earlier revision also passed. [Corrected browser trace](upper-maths-2ee426b-browser.txt) · [Paper rehearsal](upper-maths-4704689-paper.md)

## Corrected Android rehearsal

The Android bundle and both downloads contain classroom SHA-256 `0c394c65bbf9e3b36010609b44b561ae03b78cc486961ba722335ade31cfa013`. [Download comparison](../browser-rights-2ee426b.json)

| Unsigned package | SHA-256 |
| --- | --- |
| Ordered AAB | `92b6e20556f8b898463a4401dba5bad0c9621de0e8e610509166765998cf2e3b` |
| Universal APK | `6d41b14f6a52fc656010e484d06b340729f3d86198be67cb3208e444a26813b0` |

The build that reused dependency outputs stopped after Gradle produced the APK and AAB. Both archives passed ZIP integrity testing before ordering and package verification resumed. Both ARM ELF variants passed 16 KB checks, the universal APK passed zipalign and the ordered bundle requests 16 KB alignment. Four temporarily signed splits installed on an offline Android 16 emulator using 16,384-byte pages and ARM64 translation. The installed native library, DEX and 31 assets matched the bundle. [Package report](upper-maths-2ee426b-packages.json) · [Installed split readback](upper-maths-2ee426b-installed.json)

A fresh export reproduced the ordered AAB byte for byte. Its APK differed in exactly two members, the DEX and ART baseline profile. The fresh APK's DEX matched the ordered bundle. The reference APK's DEX omitted a method entry for the Tauri plugin accessor present in both fresh artifacts. The build check introduced on `e376d0f` rejected the observed mismatched pair and accepted the ordered bundle with the fresh APK. Both observed APKs and their evidence remain private. The two APK builds do not meet the reproducibility gate. [Byte comparison](upper-maths-2ee426b-comparison.json)

The first corrected device run reached the two teacher explanations. Repeated polling missed the short opening speaker state. A screenshot after the app reported **Finished reading** confirmed that the selected (8, 0) reading stayed visible in comparison mode. It also exposed poor contrast in the idle trace buttons and plot toggle.

A later run on the same installed splits verified both written approaches, the Android audio player starting and stopping, and the app reporting **Finished reading**. It returned to the original method with the chosen point and choice order intact, revised an incorrect method, and revealed the new problem's worked solution only after a separate request. The test observed playback state and text on a headless emulator. [England device trace](upper-maths-2ee426b-england.txt)

## TalkBack

The first cold launch triggered the system's optional notifications dialog. After dismissing it and relaunching, Tab and Enter reached the saved model arch, opened the table, toggled the plot and focused all five tracing buttons. The offline silent speech fixture logged distinct requests for (0, 0), (2, 6), (4, 8), (6, 6) and (8, 0), each with horizontal distance, vertical height and units of centimetres. The check activated the last trace and verified that the classroom still had focus. The temporary engine was removed. This checks synthesis requests on the tested emulator. [TalkBack trace](upper-maths-2ee426b-talkback.txt)
