#!/usr/bin/env bash
# Test Play-style splits on a fresh, disposable 16 KB emulator. Never read an upload key.
set -euo pipefail
umask 077
: "${ANDROID_HOME:?Set ANDROID_HOME}"
: "${BUNDLETOOL_JAR:?Set BUNDLETOOL_JAR}"
serial=${1:?Pass an emulator serial and a bundle}
bundle=${2:?Pass an unsigned classroom AAB}
app=org.openlessonstudio.classroom
[[ $serial =~ ^emulator-[0-9]+$ && -f "$bundle" ]]
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/build-tools/${BUILD_TOOLS_VERSION:-37.0.0}:$PATH"
device() { adb -s "$serial" "$@"; }
bundletool() { java -jar "$BUNDLETOOL_JAR" "$@"; }
[[ $(device shell getprop ro.kernel.qemu) == 1 ]]
[[ $(device shell getconf PAGE_SIZE) == 16384 ]]
[[ $(device shell getprop sys.boot_completed) == 1 ]]
[[ $(device shell cmd connectivity airplane-mode) == enabled ]]
[[ $(device shell settings get global wifi_on) == 0 ]]
[[ -z $(device shell pm list packages "$app") ]] || { echo "Use a fresh emulator without the classroom installed." >&2; exit 1; }
[[ $(bundletool dump manifest --bundle="$bundle" --xpath=/manifest/@package) == "$app" ]]
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
bundletool get-device-spec --device-id="$serial" --output="$work/device.json"
openssl rand -hex 24 > "$work/key-pass"
keytool -genkeypair -keystore "$work/local.p12" -storepass:file "$work/key-pass" \
  -alias emutest -keyalg RSA -keysize 2048 -validity 2 -dname 'CN=Temporary emulator test'
bundletool build-apks --bundle="$bundle" --output="$work/test.apks" \
  --device-spec="$work/device.json" --ks="$work/local.p12" --ks-key-alias=emutest \
  --ks-pass="file:$work/key-pass" --key-pass="file:$work/key-pass"
unzip -qq "$work/test.apks" '*.apk' -d "$work"
mapfile -d '' parts < <(find "$work" -name '*.apk' -print0)
(( ${#parts[@]} > 0 ))
for apk in "${parts[@]}"; do
  apksigner verify "$apk"
  zipalign -c -P 16 4 "$apk"
  echo "Verified $(basename "$apk")"
done
device install-multiple "${parts[@]}"
device shell am start -W -n "$app/.MainActivity"
