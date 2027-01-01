#!/usr/bin/env bash
# Android 构建：默认测试，正式由 build-release-apk.sh 显式选择。
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
BT="$SDK/build-tools/${BUILD_TOOLS_VERSION:-34.0.0}"
AJAR="$SDK/platforms/android-34/android.jar"
CHANNEL="${PF_BUILD_CHANNEL:-test}"
if [[ "$CHANNEL" == release ]]; then
  KEY="${RELEASE_KEYSTORE:?必须指定正式签名文件 RELEASE_KEYSTORE}"
  [[ -n "${PF_RELEASE_ALIAS:-}" ]] || { echo '必须指定正式签名别名 PF_RELEASE_ALIAS'; exit 1; }
  if [[ -n "${DEBUG_KEYSTORE:-}" && "$KEY" -ef "$DEBUG_KEYSTORE" ]]; then echo '正式与测试签名必须分开'; exit 1; fi
else
  [[ "$CHANNEL" == test ]] || exit 1
  KEY="${DEBUG_KEYSTORE:-$HOME/.android/debug.keystore}"
fi
[[ -x "$BT/aapt2" && -f "$AJAR" ]] || { echo '请设置 ANDROID_SDK_ROOT 并安装 Android 34 和 build-tools。'; exit 1; }
[[ -f "$KEY" ]] || { echo '请通过 DEBUG_KEYSTORE 指定已有的 Android 调试签名文件。'; exit 1; }
if [[ -n "${JAVA_HOME:-}" ]]; then export PATH="$JAVA_HOME/bin:$PATH"; fi
# Provide test credentials through the environment or an interactive prompt.
if [[ -z "${PF_STORE_PASS:-}" ]]; then read -rsp "$CHANNEL 密钥库密码 " PF_STORE_PASS; echo; fi
export PF_STORE_PASS
export PF_KEY_PASS="${PF_KEY_PASS:-$PF_STORE_PASS}"
cd "$SRC"
node tools/build.mjs
OUT="$SRC/dist/pocket-forge-$CHANNEL.apk"
BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT
mkdir -p "$BUILD"/{assets/www,classes,gen}
cp dist/generator.html "$BUILD/assets/www/index.html"
# The shell owns its own package and version. Fail closed on stale metadata.
MANIFEST=android-shell/AndroidManifest.xml
PACKAGE=com.annluo.pentgenerator.test
if [[ "$CHANNEL" == release ]]; then MANIFEST=android-shell/AndroidManifest.release.xml; PACKAGE=com.annluo.pocketforge; fi
VERSION=$(node -p 'require("./package.json").version')
grep -Fq "package=\"$PACKAGE\"" "$MANIFEST"
grep -Fq "android:versionName=\"$VERSION\"" "$MANIFEST"
cp "$MANIFEST" "$BUILD/AndroidManifest.xml"
"$BT/aapt2" compile --dir android-shell/res -o "$BUILD/res.zip"
"$BT/aapt2" link -o "$BUILD/app-unsigned.apk" -I "$AJAR" --manifest "$BUILD/AndroidManifest.xml" -A "$BUILD/assets" --java "$BUILD/gen" "$BUILD/res.zip" --min-sdk-version 24 --target-sdk-version 34
find android-shell/src "$BUILD/gen" -name '*.java' -print0 | xargs -0 javac --release 8 -encoding UTF-8 -cp "$AJAR" -d "$BUILD/classes"
"$BT/d8" --min-api 24 --lib "$AJAR" --output "$BUILD" "$BUILD"/classes/com/annluo/pentgenerator/test/*.class
cd "$BUILD"
zip -q app-unsigned.apk classes.dex
"$BT/zipalign" -f 4 app-unsigned.apk app-aligned.apk
SIGN_ARGS=()
if [[ "$CHANNEL" == release ]]; then SIGN_ARGS=(--ks-key-alias "$PF_RELEASE_ALIAS"); fi
"$BT/apksigner" sign "${SIGN_ARGS[@]}" --ks "$KEY" --ks-pass env:PF_STORE_PASS --key-pass env:PF_KEY_PASS --out "$BUILD/verified.apk" app-aligned.apk
"$BT/apksigner" verify --verbose "$BUILD/verified.apk"
if [[ "$CHANNEL" == release ]]; then
  # Existing public v0.7.6 release certificate; prevents a debug-signed "release".
  "$BT/apksigner" verify --print-certs "$BUILD/verified.apk" | grep -Fq 'certificate SHA-256 digest: 2f46be86c7fc30efafd7f4ecaff1f8dc2f0146bd0c1dabc8a608e0a3670bb25d' || { echo '正式签名与已发布 v0.7.6 不一致，未输出 APK。'; exit 1; }
fi
"$BT/zipalign" -c 4 "$BUILD/verified.apk"
mv "$BUILD/verified.apk" "$OUT"
echo "SIGN_OK $OUT"
