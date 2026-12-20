#!/bin/bash
# Disposable emulator only. Use a temporary key and a separate package.
set -euo pipefail
cd "$(dirname "$0")/../.."
serial=${1:?Pass the OLSStartup emulator serial}
[[ $serial =~ ^emulator-[0-9]+$ ]]
device() { adb -s "$serial" "$@"; }
[[ $(device emu avd name | head -1 | tr -d '\r') == OLSStartup ]]
[[ $(device shell getprop ro.kernel.qemu) == 1 ]]
[[ $(device shell getconf PAGE_SIZE) == 16384 ]]
[[ $(device shell cmd connectivity airplane-mode) == enabled ]]
[[ $(device shell settings get global wifi_on) == 0 ]]
export PATH="$ANDROID_HOME/build-tools/37.0.0:$PATH"
sdk="$ANDROID_HOME/platforms/android-36/android.jar"
umask 077
work=$(mktemp -d)
trap 'rm -r -- "$work"' EXIT
mkdir "$work/classes" "$work/assets"
git show 5a63532:index.html > "$work/assets/before.html"
cp index.html "$work/assets/after.html"
sha256sum "$work/assets/"*.html
javac --release 11 -classpath "$sdk" -d "$work/classes" tools/startup-test/Startup.java
d8 --min-api 30 --lib "$sdk" --output "$work" "$work"/classes/org/openlessonstudio/startupcheck/*.class
aapt2 link --manifest tools/startup-test/AndroidManifest.xml -I "$sdk" -o "$work/test.apk" -A "$work/assets"
(cd "$work" && zip -q test.apk classes.dex)
openssl rand -hex 24 > "$work/pass"
keytool -genkeypair -keystore "$work/test.p12" -storepass:file "$work/pass" -alias local \
  -keyalg RSA -keysize 2048 -validity 2 -dname 'CN=Local startup test'
apksigner sign --ks "$work/test.p12" --ks-pass file:"$work/pass" "$work/test.apk"
device install -t "$work/test.apk"
