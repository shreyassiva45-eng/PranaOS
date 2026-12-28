#!/usr/bin/env bash
set -euo pipefail

# pi-gen stage prerun: copies previous stage rootfs into current stage
if [ ! -d "${ROOTFS_DIR}" ]; then
  copy_previous
fi
