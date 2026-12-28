#!/usr/bin/env bash
set -euo pipefail

# pi-gen host-side hook: copies PranaOS files into target ROOTFS_DIR
mkdir -p "${ROOTFS_DIR}/opt/bharatos-build"
cp -a "${STAGE_WORK_DIR}/../files/"* "${ROOTFS_DIR}/opt/bharatos-build/" 2>/dev/null || cp -a files/* "${ROOTFS_DIR}/opt/bharatos-build/"
rsvg-convert -w 1920 -h 1080 \
  "${ROOTFS_DIR}/opt/bharatos-build/assets/branding/bharatos-wallpaper.svg" \
  -o "${ROOTFS_DIR}/opt/bharatos-build/assets/branding/bharatos-wallpaper.png"
