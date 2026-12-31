#!/usr/bin/env bash
# Android 调试包，仅使用本地调试签名。
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
BT="$SDK/build-tools/${BUILD_TOOLS_VERSION:-34.0.0}"
AJAR="$SDK/platforms/android-34/android.jar"
KEY="${DEBUG_KEYSTORE:-$HOME/.android/debug.keystore}"
[[ -x "$BT/aapt2" && -f "$AJAR" ]] || { echo '请设置 ANDROID_SDK_ROOT 并安装 Android 34 和 build-tools。'; exit 1; }
[[ -f "$KEY" ]] || { echo '请通过 DEBUG_KEYSTORE 指定已有的 Android 调试签名文件。'; exit 1; }
if [[ -n "${JAVA_HOME:-}" ]]; then export PATH="$JAVA_HOME/bin:$PATH"; fi
cd "$SRC"
node tools/build.mjs
OUT="$SRC/dist/pocket-forge-test.apk"
BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT
mkdir -p "$BUILD"/{assets/www,classes,gen}
cp dist/generator.html "$BUILD/assets/www/index.html"
sed -e 's/package="com.annluo.pentphone"/package="com.annluo.pentgenerator.test"/' \
    -e 's/android:versionCode="106"/android:versionCode="15"/' \
    -e 's/android:versionName="4.6.4"/android:versionName="0.7.0"/' \
    -e 's/android:label="p-ent-phone"/android:label="掌间造物 测试版"/' \
    -e 's/android:name=".MainActivity"/android:name="com.annluo.pentphone.MainActivity"/' \
    -e 's/android:name=".CameraFileProvider"/android:name="com.annluo.pentphone.CameraFileProvider"/' \
    -e 's/com.annluo.pentphone.fileprovider/com.annluo.pentgenerator.test.fileprovider/' \
    android-shell/AndroidManifest.xml > "$BUILD/AndroidManifest.xml"
"$BT/aapt2" compile --dir android-shell/res -o "$BUILD/res.zip"
"$BT/aapt2" link -o "$BUILD/app-unsigned.apk" -I "$AJAR" --manifest "$BUILD/AndroidManifest.xml" -A "$BUILD/assets" --java "$BUILD/gen" "$BUILD/res.zip" --min-sdk-version 24 --target-sdk-version 34
find android-shell/src "$BUILD/gen" -name '*.java' -print0 | xargs -0 javac --release 8 -encoding UTF-8 -cp "$AJAR" -d "$BUILD/classes"
"$BT/d8" --min-api 24 --lib "$AJAR" --output "$BUILD" "$BUILD"/classes/com/annluo/pentphone/*.class
cd "$BUILD"
zip -q app-unsigned.apk classes.dex
"$BT/zipalign" -f 4 app-unsigned.apk app-aligned.apk
"$BT/apksigner" sign --ks "$KEY" --ks-pass pass:android --key-pass pass:android --out "$OUT" app-aligned.apk
"$BT/apksigner" verify "$OUT"
echo "SIGN_OK $OUT"
