#!/usr/bin/env bash
set -euo pipefail

# Native AppImage Runner & Desktop Integration Helper for ARM64
APPIMAGE_FILE="${1:?Usage: prana-appimage-run <path-to.AppImage>}"
if [[ ! -f "${APPIMAGE_FILE}" ]]; then
  echo "AppImage not found: ${APPIMAGE_FILE}" >&2
  exit 1
fi
chmod +x "${APPIMAGE_FILE}"
exec "${APPIMAGE_FILE}" "${@:2}"
