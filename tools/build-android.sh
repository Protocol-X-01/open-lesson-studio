#!/usr/bin/env bash
# Local rehearsal only. No upload key is read, no Play operations are performed.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK}"
: "${NDK_HOME:?Set NDK_HOME to the installed NDK}"
: "${BUNDLETOOL_JAR:?Set BUNDLETOOL_JAR to bundletool-all.jar}"
export RUSTUP_TOOLCHAIN="${RUSTUP_TOOLCHAIN:-stable}"
export CARGO_BUILD_JOBS="${CARGO_BUILD_JOBS:-6}"
signing_dir=$(mktemp -d)
export OLS_KEYSTORE_PROPS="$signing_dir/unsigned"
trap 'rmdir "$signing_dir"' EXIT
build_tools="$ANDROID_HOME/build-tools/${BUILD_TOOLS_VERSION:-37.0.0}"
test -x "$build_tools/zipalign"
test -f "$BUNDLETOOL_JAR"
node tools/check-embedded.mjs --preflight "${CARGO_TARGET_DIR:-app/src-tauri/target}"
node --test test.mjs ./*.test.mjs
(
    cd app
    npm ci --ignore-scripts --no-audit --no-fund
    npm run stage
    npm run tauri -- android build --ci --target aarch64 armv7 --apk --aab
)
outputs=app/src-tauri/gen/android/app/build/outputs
python3 tools/order-android-bundle.py "$outputs"/bundle/universalRelease/app-universal-release.aab \
  "$outputs"/rehearsal/classroom-unsigned.aab
python3 tools/check-android.py --bundletool "$BUNDLETOOL_JAR" --build-tools "$build_tools" \
  --assets-target "${CARGO_TARGET_DIR:-app/src-tauri/target}" --abi arm64-v8a --abi armeabi-v7a \
  "$outputs"/bundle/universalRelease/*.aab "$outputs"/rehearsal/classroom-unsigned.aab "$outputs"/apk/universal/release/*.apk \
  --report "$outputs/rehearsal/packages.json"
