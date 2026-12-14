#!/usr/bin/env bash
set -euo pipefail
source_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
out="${1:?usage: bash edition/package.sh OUT_DIR}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
for target in chromium firefox; do
  mkdir -p "$work/$target"
  cp -R "$source_dir/icons" "$work/$target/"
  cp "$source_dir/"{LICENSE,NOTICE.md,PRIVACY.md,manifest.json,popup.html,popup.css,popup.mjs,promotions.mjs} "$work/$target/"
  if [[ "$target" == firefox ]]; then cp "$source_dir/manifest.firefox.json" "$work/$target/manifest.json"; fi
  # Build from this explicit allowlist with stable order and no paths outside the archive root.
  (cd "$work/$target"; find . -type f -print | LC_ALL=C sort | zip -q -X "$work/$target.zip" -@)
  mv "$work/$target.zip" "$out/Lilium-Loot-Calendar-0.1.0-$target.zip"
done
