#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:?Set ANDROID_HOME to an Android SDK installation}"
bt="$sdk/build-tools/35.0.0"
android="$sdk/platforms/android-35/android.jar"
mkdir -p out/classes out/dex
"$bt/aapt2" compile --dir res -o out/compiled.zip
"$bt/aapt2" link -o out/base.apk -I "$android" --manifest AndroidManifest.xml -A assets out/compiled.zip
javac -encoding UTF-8 --release 8 -classpath "$android" -d out/classes src/in/softvim/counter/Arena.java
"$bt/d8" --lib "$android" --min-api 26 --output out/dex out/classes/in/softvim/counter/Arena.class
(cd out/dex && zip -q ../base.apk classes.dex)
"$bt/zipalign" -f 4 out/base.apk out/aligned.apk
if [[ ! -f out/debug.jks ]]; then
 keytool -genkeypair -keystore out/debug.jks -alias counter -keyalg RSA -keysize 2048 -validity 8500 -dname "CN=Counter Test" -storepass android -keypass android
fi
"$bt/apksigner" sign --ks out/debug.jks --ks-key-alias counter --ks-pass pass:android --key-pass pass:android --out out/Counter.apk out/aligned.apk
"$bt/apksigner" verify --verbose out/Counter.apk
"$bt/aapt" dump badging out/Counter.apk >out/badging.txt
grep "launchable-activity: name='in.softvim.counter.Arena'" out/badging.txt
sha256sum out/Counter.apk >out/Counter.apk.sha256
