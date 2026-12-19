# Offline WebView startup measurement

This disposable test app packages two classroom pages as local assets. It
requests no permissions and uses a separate app ID. It measures the page
in Android WebView without the release wrapper or the external lesson
tracks. Never sign the fixture with a release key.

Use an empty Pixel 6 API 36 Google APIs 16 KB x86_64 emulator named
`OLSStartup`, with English UI, airplane mode enabled and Wi-Fi disabled.
Use a settled boot and no other WebViews. Set ANDROID_HOME, use JDK 21,
platform 36 and build tools 37.0.0. From the repository root, set SERIAL
to this emulator's serial and run

```sh
bash tools/startup-test/install.sh "$SERIAL"
python3 tools/startup-test/measure.py "$SERIAL"
adb -s "$SERIAL" uninstall org.openlessonstudio.startupcheck
```

The installer reads the baseline from Git revision 5a63532 and the candidate
from the current index.html. Check both printed SHA-256 values. The runner
force-stops only the fixture before each start. It alternates the order of
the two pages across five pairs, requires a cold activity launch and a
visible welcome dialog, then reads the sole WebView renderer's and activity's
Linux VmHWM values one second later. Each value is a process peak in KiB.
Shared pages count in each process. The peaks can occur at different times,
so do not add them. This is a process restart with shared filesystem caches,
not a fresh OS boot or a test of memory during an entire lesson.

## Installed Android bundle

Use an isolated Pixel 6 emulator named `OLSLaunch` with the same system
image, page size and offline settings. Keep it free of accounts, other
WebViews and personal work. Use the Android CLI version specified in
the Android evaluation notes. Set SERIAL to its ADB serial and REHEARSAL
to the directory containing the ordered classroom-unsigned.aab and its
packages.json. From the repository root run

```sh
bash tools/install-emulator.sh "$SERIAL" "$REHEARSAL/classroom-unsigned.aab"
python3 tools/startup-test/package.py "$SERIAL" "$REHEARSAL"
python3 tools/check-emulator.py --device "$SERIAL" --greeting
```

The first command requires an empty installation slot and generates a
temporary test key. The measurement reads the installed splits back and
checks package metadata, native library, DEX and assets against the bundle.
Each of five attempts force-stops this test classroom, records available
guest memory and requires an activity cold start. The Android layout tool
must find the welcome control in the focused classroom. One second later
the script reads activity and sole renderer VmHWM separately. The result
does not include time to first paint. A detected process exit emits a
failed row and makes the series fail. A missing device, ambiguous renderer,
unavailable layout or focus change can interrupt the series entirely.
Keep failed and interrupted runs separate from completed samples.

For another bundle, use a fresh installation on the same disposable
emulator. The temporary signing keys differ. Never uninstall a learner's
classroom to perform this test. Run the optional greeting check from the
last welcome screen. It checks Android audio state during play, stop and
replay without recording sound.
