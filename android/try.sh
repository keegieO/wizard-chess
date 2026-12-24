# Runs on the test phone in GitHub Actions: opens the game, taps into it and takes pictures.
A=com.austxn.wizardchess; mkdir -p shots; shot(){ adb exec-out screencap -p > "shots/$1.png"; }
adb install -r out/wizard-chess-test.apk || exit 1
adb logcat -c; adb shell am start -W -n $A/.MainActivity; sleep 75; shot 1-open
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $A | tr -d '\r')
node android/try.mjs; R=$?
adb logcat -d > shots/log.txt; grep -iE "FATAL|chromium.*(ERROR|Uncaught)" shots/log.txt | head -20
adb shell pidof $A || { echo 'The app is not running any more'; exit 1; }
exit $R
