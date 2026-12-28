#!/usr/bin/env bash
set -euo pipefail

# Packages ARM64 rootfs into a bootable Raspberry Pi microSD image (bharatos-rpi-arm64.img)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/../config/bharatos.env"

ROOTFS_DIR="${1:?Usage: package-img.sh <rootfs_dir> <output_img>}"
OUT_IMG="${2:?Usage: package-img.sh <rootfs_dir> <output_img>}"

WORK_MNT="$(mktemp -d /tmp/bharatos-img.XXXXXX)"
LOOP_DEV=""

cleanup() {
  set +e
  sync
  mountpoint -q "${WORK_MNT}/boot/firmware" && umount "${WORK_MNT}/boot/firmware"
  mountpoint -q "${WORK_MNT}" && umount "${WORK_MNT}"
  [[ -n "${LOOP_DEV}" ]] && losetup -d "${LOOP_DEV}"
  rm -rf "${WORK_MNT}"
}
trap cleanup EXIT

echo "[IMG] Allocating ${IMG_SIZE_MB}MB raw disk image: ${OUT_IMG}"
mkdir -p "$(dirname "${OUT_IMG}")"
rm -f "${OUT_IMG}"
truncate -s "${IMG_SIZE_MB}M" "${OUT_IMG}"

echo "[IMG] Creating MBR partition table (FAT32 boot + EXT4 rootfs)..."
parted -s "${OUT_IMG}" mklabel msdos
parted -s "${OUT_IMG}" mkpart primary fat32 4MiB "$((BOOT_PART_MB + 4))MiB"
parted -s "${OUT_IMG}" set 1 boot on
parted -s "${OUT_IMG}" set 1 lba on
parted -s "${OUT_IMG}" mkpart primary ext4 "$((BOOT_PART_MB + 4))MiB" 100%

LOOP_DEV="$(losetup --find --show --partscan "${OUT_IMG}")"
BOOT_PART="${LOOP_DEV}p1"
ROOT_PART="${LOOP_DEV}p2"

echo "[IMG] Formatting ${BOOT_PART} (FAT32) and ${ROOT_PART} (EXT4)..."
mkfs.vfat -F 32 -n BHARATBOOT "${BOOT_PART}"
mkfs.ext4 -F -L BHARATROOT "${ROOT_PART}"

mount "${ROOT_PART}" "${WORK_MNT}"
mkdir -p "${WORK_MNT}/boot/firmware"
mount "${BOOT_PART}" "${WORK_MNT}/boot/firmware"

echo "[IMG] Copying ARM64 rootfs into partitioned image..."
rsync -aHAX --exclude='/boot/firmware/*' "${ROOTFS_DIR}/" "${WORK_MNT}/"
if [[ -d "${ROOTFS_DIR}/boot/firmware" ]]; then
  rsync -rltD "${ROOTFS_DIR}/boot/firmware/" "${WORK_MNT}/boot/firmware/"
fi

BOOT_PARTUUID="$(blkid -s PARTUUID -o value "${BOOT_PART}")"
ROOT_PARTUUID="$(blkid -s PARTUUID -o value "${ROOT_PART}")"

echo "[IMG] Writing /boot/firmware/cmdline.txt and /etc/fstab (PARTUUID=${ROOT_PARTUUID})..."
cat > "${WORK_MNT}/boot/firmware/cmdline.txt" <<EOF
console=serial0,115200 console=tty1 root=PARTUUID=${ROOT_PARTUUID} rootfstype=ext4 fsck.repair=yes rootwait quiet splash plymouth.ignore-serial-consoles
EOF

cat > "${WORK_MNT}/etc/fstab" <<EOF
proc                  /proc           proc    defaults          0       0
PARTUUID=${BOOT_PARTUUID}  /boot/firmware  vfat    defaults,flush    0       2
PARTUUID=${ROOT_PARTUUID}  /               ext4    defaults,noatime  0       1
EOF

sync
cleanup
trap - EXIT

sha256sum "${OUT_IMG}" > "${OUT_IMG}.sha256"
echo "[IMG] Bootable Raspberry Pi image ready: ${OUT_IMG}"
