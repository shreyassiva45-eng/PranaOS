#!/usr/bin/env bash
set -euo pipefail

# Launches an isolated Chromium desktop web application (--app + dedicated profile dir)
# Usage: prana-webapp <slug> <url> <wm-class>
SLUG="${1:?Missing app slug}"
URL="${2:?Missing app URL}"
WM_CLASS="${3:-PranaWebApp}"

PROFILE_DIR="${HOME}/.local/share/prana-webapps/${SLUG}"
mkdir -p "${PROFILE_DIR}"

exec /usr/bin/chromium \
  --user-data-dir="${PROFILE_DIR}" \
  --app="${URL}" \
  --class="${WM_CLASS}" \
  --enable-features=VaapiVideoDecoder \
  --ignore-gpu-blocklist \
  --no-first-run \
  --no-default-browser-check
