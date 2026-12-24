#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="$SDK/build-tools/35.0.0"
PLATFORM="$SDK/platforms/android-35/android.jar"

# Load optional local signing config (excluded from Git via .gitignore)
if [ -f "$PROJECT_DIR/keystore.env" ]; then
  # shellcheck disable=SC1091
  source "$PROJECT_DIR/keystore.env"
fi

KEYSTORE="${VS_KEYSTORE:-$PROJECT_DIR/videoskill-release.keystore}"
KEY_ALIAS="${VS_KEY_ALIAS:-videoskill}"
if [ -z "${VS_STORE_PASS:-}" ]; then
  echo "WARN: Using default dev keystore password. Set VS_STORE_PASS / keystore.env for public releases."
  STORE_PASS="videoskill2026"
else
  STORE_PASS="$VS_STORE_PASS"
fi
KEY_PASS="${VS_KEY_PASS:-$STORE_PASS}"

BUILD_DIR="$PROJECT_DIR/build"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/gen" "$BUILD_DIR/obj" "$BUILD_DIR/compiled_res" "$BUILD_DIR/dex" "$BUILD_DIR/out"

echo "1/6 Compiling resources with aapt2..."
"$BUILD_TOOLS/aapt2" compile --dir "$PROJECT_DIR/res" -o "$BUILD_DIR/compiled_res/res.zip"

echo "2/6 Linking APK & generating R.java..."
"$BUILD_TOOLS/aapt2" link \
  -I "$PLATFORM" \
  --manifest "$PROJECT_DIR/AndroidManifest.xml" \
  -A "$PROJECT_DIR/assets" \
  --java "$BUILD_DIR/gen" \
  -o "$BUILD_DIR/out/unsigned.apk" \
  "$BUILD_DIR/compiled_res/res.zip" \
  --auto-add-overlay

echo "3/6 Compiling Java sources..."
javac --release 11 -classpath "$PLATFORM" -d "$BUILD_DIR/obj" \
  "$BUILD_DIR/gen/kh/videoskill/studio/R.java" \
  "$PROJECT_DIR/java/kh/videoskill/studio/MainActivity.java"

echo "4/6 Dexing bytecode with d8..."
find "$BUILD_DIR/obj" -name "*.class" | xargs "$BUILD_TOOLS/d8" --lib "$PLATFORM" --output "$BUILD_DIR/dex"

echo "5/6 Packaging classes.dex & zipaligning..."
(cd "$BUILD_DIR/dex" && zip -q "$BUILD_DIR/out/unsigned.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f -p 4 "$BUILD_DIR/out/unsigned.apk" "$BUILD_DIR/out/aligned.apk"

if [ ! -f "$KEYSTORE" ]; then
  echo "   Generating new signing keystore at $KEYSTORE ..."
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass "$STORE_PASS" \
    -keypass "$KEY_PASS" \
    -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Thong Chamroeun,O=VideoSkill Studio,C=KH" >/dev/null 2>&1
fi

FINAL_APK="/home/antigravity/VideoSkill-Studio.apk"
echo "6/6 Signing APK with apksigner..."
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass "pass:$STORE_PASS" \
  --key-pass "pass:$KEY_PASS" \
  --ks-key-alias "$KEY_ALIAS" \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "$FINAL_APK" \
  "$BUILD_DIR/out/aligned.apk"

echo "Verifying alignment & signature..."
"$BUILD_TOOLS/zipalign" -c 4 "$FINAL_APK"
"$BUILD_TOOLS/apksigner" verify --verbose "$FINAL_APK" | grep -E "Verifies|Verified using"
"$BUILD_TOOLS/apksigner" verify --print-certs "$FINAL_APK" | head -n 4

sha256sum "$FINAL_APK" > "${FINAL_APK}.sha256"
echo "SHA-256: $(cat "${FINAL_APK}.sha256")"
ls -lh "$FINAL_APK"
echo "BUILD COMPLETE: $FINAL_APK"
