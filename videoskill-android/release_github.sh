#!/usr/bin/env bash
set -euo pipefail

# Helper script to publish a new VideoSkill Studio Android release to GitHub
# Usage: ./release_github.sh 1.2.3 8 "Short release note in Khmer"
VERSION_NAME="${1:?Usage: ./release_github.sh <version_name> <version_code> [changelog_km]}"
VERSION_CODE="${2:?Usage: ./release_github.sh <version_name> <version_code> [changelog_km]}"
NOTE_KM="${3:-កែលម្អល្បឿន និងបន្ថែមមុខងារថ្មីៗ}"

REPO="thongchomrern/skill-apk"
REPO_DIR="/home/antigravity/skill-apk-repo"
ANDROID_DIR="/home/antigravity/videoskill-android"
APK_PATH="/home/antigravity/VideoSkill-Studio.apk"
DATE_TODAY="$(date -u +%F)"

echo "1/4 Updating version in AndroidManifest.xml..."
sed -i -E "s/android:versionCode=\"[0-9]+\"/android:versionCode=\"${VERSION_CODE}\"/" "$ANDROID_DIR/AndroidManifest.xml"
sed -i -E "s/android:versionName=\"[^\"]+\"/android:versionName=\"${VERSION_NAME}\"/" "$ANDROID_DIR/AndroidManifest.xml"

echo "2/4 Building & signing APK v${VERSION_NAME} (Build ${VERSION_CODE})..."
bash "$ANDROID_DIR/build_apk.sh"
APK_SIZE_MB="$(python3 -c "import os; print(round(os.path.getsize('$APK_PATH')/(1024*1024), 2))")"
SHA_LINE="$(cat "${APK_PATH}.sha256")"

echo "3/4 Updating version.json & pushing to GitHub (${REPO})..."
mkdir -p "$REPO_DIR"
python3 - <<PY
import json
data = {
    "app_name": "VideoSkill Studio",
    "version_name": "${VERSION_NAME}",
    "version_code": int("${VERSION_CODE}"),
    "released_at": "${DATE_TODAY}",
    "apk_url": f"https://github.com/${REPO}/releases/download/v${VERSION_NAME}/VideoSkill-Studio.apk",
    "apk_size_mb": float("${APK_SIZE_MB}"),
    "sha256": "${SHA_LINE}".split()[0],
    "force_update": False,
    "changelog_km": [l.strip() for l in "${NOTE_KM}".split("|") if l.strip()],
    "changelog_en": ["Release v${VERSION_NAME} (Build ${VERSION_CODE})"],
}
with open("${REPO_DIR}/version.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
with open("/home/antigravity/videoskill-studio/static/downloads/version.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
PY

cp "${APK_PATH}.sha256" "$REPO_DIR/VideoSkill-Studio.apk.sha256"
(
  git -C "$REPO_DIR" add version.json VideoSkill-Studio.apk.sha256 README.md
  git -C "$REPO_DIR" commit -m "Release v${VERSION_NAME} (Build ${VERSION_CODE})"
  git -C "$REPO_DIR" push origin main
)

echo "4/4 Creating GitHub Release v${VERSION_NAME}..."
gh release create "v${VERSION_NAME}" "$APK_PATH" "${APK_PATH}.sha256" \
  --repo "$REPO" \
  --title "VideoSkill Studio v${VERSION_NAME} (Build ${VERSION_CODE})" \
  --notes "${NOTE_KM}"

echo "DONE! All Android apps will now detect v${VERSION_NAME} automatically."
