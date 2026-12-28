#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Test Compiled PranaOS ARM64 .img Locally on PC Using QEMU (qemu-system-aarch64)
# Extracts kernel + initrd from the boot partition and boots the raw .img
# with VirtIO GPU, audio, USB keyboard/tablet, and user-mode NAT internet!
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMG_PATH="${1:-${SCRIPT_DIR}/../output/pranaos-rpi-arm64.img}"
RAM_MB="${RAM_MB:-4096}"
CPUS="${CPUS:-4}"

if [[ ! -f "${IMG_PATH}" ]]; then
  echo "ERROR: Image file not found: ${IMG_PATH}" >&2
  echo "Build it first with: sudo ./os-builder/build.sh" >&2
  exit 1
fi

command -v qemu-system-aarch64 >/dev/null 2>&1 || {
  echo "ERROR: qemu-system-aarch64 not found. Install with: sudo apt install qemu-system-arm qemu-efi-aarch64" >&2
  exit 1
}

UEFI_FW=""
for fw in \
  /usr/share/AAVMF/AAVMF_CODE.fd \
  /usr/share/qemu-efi-aarch64/QEMU_EFI.fd \
  /opt/homebrew/share/qemu/edk2-aarch64-code.fd; do
  if [[ -f "${fw}" ]]; then
    UEFI_FW="${fw}"
    break
  fi
done

# Extract kernel & initrd from partition 1 (FAT32 boot partition) for direct virt boot
TMP_BOOT="$(mktemp -d /tmp/prana-qemu.XXXXXX)"
trap 'rm -rf "${TMP_BOOT}"' EXIT

if command -v mcopy >/dev/null 2>&1; then
  # Boot partition starts at 4MiB (offset 4194304 bytes)
  mcopy -i "${IMG_PATH}@@4194304" ::/kernel8.img "${TMP_BOOT}/kernel8.img" 2>/dev/null || true
  mcopy -i "${IMG_PATH}@@4194304" ::/initramfs8 "${TMP_BOOT}/initramfs8" 2>/dev/null || true
fi

if [[ -f "${TMP_BOOT}/kernel8.img" ]]; then
  echo "[QEMU] Booting ${IMG_PATH} directly via ARM64 virt machine (${RAM_MB}MB RAM, ${CPUS} vCPUs)..."
  INITRD_ARGS=()
  [[ -f "${TMP_BOOT}/initramfs8" ]] && INITRD_ARGS=(-initrd "${TMP_BOOT}/initramfs8")

  exec qemu-system-aarch64 \
    -M virt \
    -cpu cortex-a72 \
    -smp "${CPUS}" \
    -m "${RAM_MB}" \
    -kernel "${TMP_BOOT}/kernel8.img" \
    "${INITRD_ARGS[@]}" \
    -append "root=/dev/vda2 rootfstype=ext4 rw console=ttyAMA0 console=tty0 systemd.unit=graphical.target" \
    -drive "if=none,file=${IMG_PATH},format=raw,id=hd0" \
    -device virtio-blk-pci,drive=hd0 \
    -device virtio-gpu-pci \
    -device qemu-xhci \
    -device usb-kbd \
    -device usb-tablet \
    -device virtio-net-pci,netdev=net0 \
    -netdev user,id=net0,hostfwd=tcp::2222-:22 \
    -display gtk,gl=on
elif [[ -n "${UEFI_FW}" ]]; then
  echo "[QEMU] Booting ${IMG_PATH} via ARM64 UEFI (${UEFI_FW})..."
  exec qemu-system-aarch64 \
    -M virt \
    -cpu cortex-a72 \
    -smp "${CPUS}" \
    -m "${RAM_MB}" \
    -bios "${UEFI_FW}" \
    -drive "if=none,file=${IMG_PATH},format=raw,id=hd0" \
    -device virtio-blk-pci,drive=hd0 \
    -device virtio-gpu-pci \
    -device qemu-xhci \
    -device usb-kbd \
    -device usb-tablet \
    -device virtio-net-pci,netdev=net0 \
    -netdev user,id=net0,hostfwd=tcp::2222-:22 \
    -display gtk
else
  echo "ERROR: Could not find kernel8.img in image or AAVMF UEFI firmware on host." >&2
  exit 1
fi
