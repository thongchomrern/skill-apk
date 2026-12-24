#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="/home/antigravity/skill-apk-repo"
WEB_SRC="/home/antigravity/videoskill-studio"
AND_SRC="/home/antigravity/videoskill-android"
COMMIT_MSG="${1:-Sync VideoSkill Studio source code}"

mkdir -p "$REPO_DIR/videoskill-studio" "$REPO_DIR/videoskill-android"

python3 - "$WEB_SRC" "$AND_SRC" "$REPO_DIR" <<'PY'
import shutil
from pathlib import Path
import sys

web_src, and_src, repo_dir = map(Path, sys.argv[1:4])

def copy_tree(src: Path, dst: Path, skip_dirs: set[str], skip_exts: set[str], skip_names: set[str]):
    if dst.exists():
        shutil.rmtree(dst)
    dst.mkdir(parents=True, exist_ok=True)
    for item in src.rglob("*"):
        rel = item.relative_to(src)
        if any(part in skip_dirs for part in rel.parts):
            continue
        if item.name in skip_names:
            continue
        if item.is_file():
            if item.suffix.lower() in skip_exts:
                continue
            target = dst / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(item, target)

copy_tree(
    web_src,
    repo_dir / "videoskill-studio",
    skip_dirs={"__pycache__", "data"},
    skip_exts={".pyc", ".apk", ".sha256", ".keystore", ".jks"},
    skip_names={".env", "keystore.env", ".DS_Store"},
)
copy_tree(
    and_src,
    repo_dir / "videoskill-android",
    skip_dirs={"build"},
    skip_exts={".apk", ".aab", ".idsig", ".sha256", ".keystore", ".jks"},
    skip_names={".env", "keystore.env", ".DS_Store"},
)
print("Synced web & android source into", repo_dir)
PY

# Keep checksum of latest built APK if present
if [ -f "/home/antigravity/videoskill-studio/static/downloads/VideoSkill-Studio.apk.sha256" ]; then
  cp "/home/antigravity/videoskill-studio/static/downloads/VideoSkill-Studio.apk.sha256" "$REPO_DIR/VideoSkill-Studio.apk.sha256"
fi

cd "$REPO_DIR"

# Safety check: refuse to commit any keystore or env secret
git add -A
if git diff --cached --name-only | grep -E '\.(keystore|jks)$|(^|/)keystore\.env$|(^|/)\.env$|\.apk$' >/dev/null; then
  echo "ABORT: Sensitive file or APK detected in git staging!" >&2
  git reset
  exit 1
fi

if git diff --cached --quiet; then
  echo "No source changes to commit."
else
  git commit -m "$COMMIT_MSG"
fi

echo "Attempting push to origin/main..."
git push origin main
