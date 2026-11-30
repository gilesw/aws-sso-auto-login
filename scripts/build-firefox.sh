#!/usr/bin/env bash
# Builds the Firefox extension into dist/firefox from the Chrome sources.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
out="$root/dist/firefox"

rm -rf "$out"
mkdir -p "$out"
cp -R "$root/background.js" "$root/content.js" "$root/popup.html" "$root/images" "$out/"

# Firefox MV3 has no service workers, and 128 (ESR) grants host permissions at install.
jq '.background = { scripts: ["background.js"] }
  | .browser_specific_settings = {
      gecko: { id: "aws-sso-auto-login@gilesw", strict_min_version: "128.0" }
    }' "$root/manifest.json" > "$out/manifest.json"

if [[ "${1:-}" == "--zip" ]]; then
  (cd "$out" && rm -f ../firefox.zip && zip -qr ../firefox.zip .)
  echo "Built $root/dist/firefox.zip"
else
  echo "Built $out"
fi
