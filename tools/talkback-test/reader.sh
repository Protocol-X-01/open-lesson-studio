#!/usr/bin/env bash
# Only operate on the disposable emulator reserved for this test.
set -euo pipefail
serial=${1:?Pass an emulator reserved for the TalkBack test}
[[ $serial =~ ^emulator-[0-9]+$ ]]
device() { adb -s "$serial" "$@"; }
[[ $(device emu avd name | head -1 | tr -d '\r') =~ ^(OLSPictures|OLSHelp|OLSExplain6|OLSPanels80|OLSDiscard5|OLSHunt|OLSPrimaryA11y|OLSMeasure1FBF|OLSTeacherVoices|OLSPrimary018|OLSMatter3febbcf|OLSAlgebra0bb44a5|OLSMathsNative|OLSUpperMaths|OLSCurrentEngland|OLSPhysicsEngland|OLSChemistryReader)$ ]]
[[ $(device shell getprop ro.kernel.qemu) == 1 ]]
fixture=org.openlessonstudio.speechtest
reader=com.google.android.marvin.talkback/.TalkBackService
engine=$(device shell settings get secure tts_default_synth)
services=$(device shell settings get secure enabled_accessibility_services)
[[ $engine == null || $engine == "$fixture" ]]
[[ $services == null || $services == "$reader" ]]
case ${2:-} in
    start)
        [[ $(device shell cmd connectivity airplane-mode) == enabled ]]
        [[ $(device shell settings get global wifi_on) == 0 ]]
        [[ $(device shell pm list packages "$fixture") == "package:$fixture" ]]
        device shell settings put secure tts_default_synth "$fixture"
        device shell settings put secure enabled_accessibility_services "$reader"
        device shell settings put secure accessibility_enabled 1
        ;;
    stop|remove)
        device shell settings delete secure enabled_accessibility_services
        device shell settings put secure accessibility_enabled 0
        device shell settings delete secure tts_default_synth
        if [[ $2 == remove ]]; then device uninstall "$fixture"; fi
        ;;
    *) echo "Choose start, stop or remove" >&2; exit 2 ;;
esac
