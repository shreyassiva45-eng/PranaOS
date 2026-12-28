#!/usr/bin/env bash
set -euo pipefail

# BharatOS ARM64 Image Builder — Native Linux / WSL2 Runner
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "[BharatOS] Checking host packages for ARM64 cross-build..."
sudo apt-get update
sudo apt-get install -y \
  debootstrap qemu-user-static binfmt-support parted dosfstools e2fsprogs \
  squashfs-tools xorriso grub-efi-arm64-bin mtools librsvg2-bin rsync xz-utils

sudo update-binfmts --enable qemu-aarch64 || true

chmod +x "${SCRIPT_DIR}/build.sh" \
  "${SCRIPT_DIR}/build-image.sh" \
  "${SCRIPT_DIR}/chroot/"*.sh \
  "${SCRIPT_DIR}/scripts/"*.sh \
  "${SCRIPT_DIR}/assets/bin/"*.sh \
  "${SCRIPT_DIR}/assets/minecraft/setup-minecraft-arm64.sh" \
  "${SCRIPT_DIR}/bharat-store/bharat-store-helper.sh"

echo "[PranaOS] Launching full ARM64 image build..."
sudo "${SCRIPT_DIR}/build.sh" "$@"
