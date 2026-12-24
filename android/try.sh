# Runs on the test phone in GitHub Actions: opens the game, taps into it and takes pictures.
A=com.austxn.wizardchess; mkdir -p shots; 
adb shell wm size 480x1040; adb shell wm density 190 # a small screen: this phone draws 3D without a graphics chip
adb shell settings put secure immersive_mode_confirmations confirmed
adb install -r out/wizard-chess-test.apk || exit 1
adb logcat -c; adb shell am start -W -n $A/.MainActivity; sleep 40; timeout 30 adb exec-out screencap -p > shots/1-open.png
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $A | tr -d '\r')
timeout 600 node android/try.mjs; R=$?
timeout 20 adb logcat -d > shots/log.txt; grep -iE "FATAL|chromium.*(ERROR|Uncaught)" shots/log.txt | head -20
timeout 20 adb shell pidof $A; [ $? = 1 ] && { echo 'The app is not running any more'; exit 1; }
exit $R
