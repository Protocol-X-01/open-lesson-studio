#!/usr/bin/env bash
# Compare an existing local unsigned build against a fresh Git export.
set -euo pipefail
cd "$(dirname "$0")/.."
destination=""
if (( $# )); then
    if [[ $# != 2 || $1 != --assemble || -z ${2:-} || -e ${2:-} ]]; then
        echo "Usage: bash tools/reproduce-android.sh [--assemble NEW_DIRECTORY]" >&2
        exit 2
    fi
    destination=$2
    test -d "$(dirname -- "$destination")" || { echo "Missing destination parent" >&2; exit 2; }
fi
revision=$(git rev-parse --verify HEAD)
outputs=app/src-tauri/gen/android/app/build/outputs
test -f "$outputs/rehearsal/classroom-unsigned.aab"
test -f "$outputs/apk/universal/release/app-universal-release-unsigned.apk"
if [[ -n "$destination" && ! -s "$outputs/rehearsal/packages.json" ]]; then
    echo "Run tools/build-android.sh to produce the reference package report" >&2
    exit 1
fi
umask 077
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
echo "Rebuilding $revision in a fresh directory" >&2
git archive "$revision" | tar -x -C "$scratch"
(
    cd "$scratch"
    unset CARGO_TARGET_DIR CARGO_BUILD_TARGET_DIR
    if [[ -n "$destination" ]]; then
        python3 tools/spoken_package.py --both --check
    fi
    bash tools/build-android.sh
) >&2
python3 tools/compare-android.py "$outputs" "$scratch/$outputs" | tee "$scratch/comparison.json"
if [[ -n "$destination" ]]; then
    python3 tools/assemble-rehearsal.py "$revision" "$outputs/rehearsal/packages.json" \
        "$scratch/comparison.json" "$destination" >&2
fi
