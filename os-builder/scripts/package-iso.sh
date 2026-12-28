#!/usr/bin/env bash
set -euo pipefail

# Packages ARM64 rootfs into a bootable UEFI ARM64 Live ISO (bharatos-arm64.iso) for QEMU/UTM VMs
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/../config/bharatos.env"

ROOTFS_DIR="${1:?Usage: package-iso.sh <rootfs_dir> <output_iso>}"
OUT_ISO="${2:?Usage: package-iso.sh <rootfs_dir> <output_iso>}"

ISO_STAGE="$(mktemp -d /tmp/bharatos-iso.XXXXXX)"
cleanup() {
  rm -rf "${ISO_STAGE}"
}
trap cleanup EXIT

mkdir -p "${ISO_STAGE}/live" "${ISO_STAGE}/boot/grub" "${ISO_STAGE}/EFI/BOOT" "$(dirname "${OUT_ISO}")"

echo "[ISO] Compressing rootfs into SquashFS (zstd/xz)..."
mksquashfs "${ROOTFS_DIR}" "${ISO_STAGE}/live/filesystem.squashfs" \
  -comp xz \
  -e boot/firmware

KERNEL_IMG="$(find "${ROOTFS_DIR}/boot" -maxdepth 1 -name 'vmlinuz-*' | sort -V | tail -n 1 || true)"
INITRD_IMG="$(find "${ROOTFS_DIR}/boot" -maxdepth 1 -name 'initrd.img-*' | sort -V | tail -n 1 || true)"

if [[ -n "${KERNEL_IMG}" ]]; then
  cp "${KERNEL_IMG}" "${ISO_STAGE}/live/vmlinuz"
fi
if [[ -n "${INITRD_IMG}" ]]; then
  cp "${INITRD_IMG}" "${ISO_STAGE}/live/initrd.img"
fi

cat > "${ISO_STAGE}/boot/grub/grub.cfg" <<'EOF'
set default=0
set timeout=5

menuentry "BharatOS 1.0 (Swaraj) ARM64 — Live Desktop (Made in India)" {
    linux /live/vmlinuz boot=live quiet splash plymouth.ignore-serial-consoles
    initrd /live/initrd.img
}

menuentry "BharatOS 1.0 (Swaraj) ARM64 — Safe Graphics Mode" {
    linux /live/vmlinuz boot=live nomodeset
    initrd /live/initrd.img
}
EOF

echo "[ISO] Building ARM64 UEFI GRUB bootloader (bootaa64.efi)..."
if command -v grub-mkstandalone >/dev/null 2>&1; then
  grub-mkstandalone \
    --format=arm64-efi \
    --output="${ISO_STAGE}/EFI/BOOT/BOOTAA64.EFI" \
    --locales="" \
    --fonts="" \
    "boot/grub/grub.cfg=${ISO_STAGE}/boot/grub/grub.cfg"

  dd if=/dev/zero of="${ISO_STAGE}/boot/efiboot.img" bs=1M count=12
  mkfs.vfat "${ISO_STAGE}/boot/efiboot.img"
  mmd -i "${ISO_STAGE}/boot/efiboot.img" ::/EFI ::/EFI/BOOT
  mcopy -i "${ISO_STAGE}/boot/efiboot.img" "${ISO_STAGE}/EFI/BOOT/BOOTAA64.EFI" ::/EFI/BOOT/BOOTAA64.EFI
fi

echo "[ISO] Writing ISO9660 image with xorriso -> ${OUT_ISO}"
if [[ -f "${ISO_STAGE}/boot/efiboot.img" ]]; then
  xorriso -as mkisofs \
    -iso-level 3 \
    -full-iso9660-filenames \
    -volid "BHARATOS_ARM64" \
    -eltorito-alt-boot \
    -e boot/efiboot.img \
    -no-emul-boot \
    -isohybrid-gpt-basdat \
    -output "${OUT_ISO}" \
    "${ISO_STAGE}"
else
  xorriso -as mkisofs \
    -iso-level 3 \
    -full-iso9660-filenames \
    -volid "BHARATOS_ARM64" \
    -output "${OUT_ISO}" \
    "${ISO_STAGE}"
fi

sha256sum "${OUT_ISO}" > "${OUT_ISO}.sha256"
echo "[ISO] Bootable ARM64 ISO ready: ${OUT_ISO}"
