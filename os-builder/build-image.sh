#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# BharatOS ARM64 Image Builder (Raspberry Pi 4 & Raspberry Pi 5)
# Orchestrates debootstrap + qemu-aarch64-static chroot -> .img + .iso
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/config/bharatos.env"

WORK_DIR="${WORK_DIR:-${SCRIPT_DIR}/work}"
ROOTFS_DIR="${WORK_DIR}/rootfs"
OUT_DIR="${OUT_DIR:-${SCRIPT_DIR}/output}"
QEMU_BIN="/usr/bin/qemu-aarch64-static"

log() {
  echo "[BharatOS Build] $*"
}

require_root() {
  if [[ "$(id -u)" -ne 0 ]]; then
    echo "ERROR: build-image.sh must run as root (use sudo or Docker)." >&2
    exit 1
  fi
}

check_host_deps() {
  local deps=(debootstrap qemu-aarch64-static chroot parted mkfs.vfat mkfs.ext4 mksquashfs xorriso rsvg-convert rsync)
  local missing=()
  for d in "${deps[@]}"; do
    if ! command -v "$d" >/dev/null 2>&1; then
      missing+=("$d")
    fi
  done
  if [[ ${#missing[@]} -gt 0 ]]; then
    echo "ERROR: Missing required host tools: ${missing[*]}" >&2
    echo "Install them on Debian/Ubuntu or use os-builder/Dockerfile." >&2
    exit 1
  fi
}

cleanup_mounts() {
  set +e
  for m in dev/pts dev proc sys run; do
    if mountpoint -q "${ROOTFS_DIR}/${m}" 2>/dev/null; then
      umount -lf "${ROOTFS_DIR}/${m}"
    fi
  done
}
trap cleanup_mounts EXIT

stage_debootstrap() {
  log "Bootstrapping Debian ${DEBIAN_RELEASE} (${ARCH}) into ${ROOTFS_DIR}..."
  rm -rf "${ROOTFS_DIR}"
  mkdir -p "${ROOTFS_DIR}" "${OUT_DIR}"

  debootstrap \
    --arch="${ARCH}" \
    --foreign \
    --components="main,contrib,non-free,non-free-firmware" \
    --include="apt-transport-https,ca-certificates,curl,gnupg,locales,sudo,systemd,systemd-sysv" \
    "${DEBIAN_RELEASE}" \
    "${ROOTFS_DIR}" \
    "${DEBIAN_MIRROR}"

  cp "${QEMU_BIN}" "${ROOTFS_DIR}/usr/bin/qemu-aarch64-static"
  chmod +x "${ROOTFS_DIR}/usr/bin/qemu-aarch64-static"

  log "Running debootstrap --second-stage inside ARM64 chroot..."
  chroot "${ROOTFS_DIR}" /debootstrap/debootstrap --second-stage
}

mount_chroot_fs() {
  mount --bind /dev "${ROOTFS_DIR}/dev"
  mount --bind /dev/pts "${ROOTFS_DIR}/dev/pts"
  mount -t proc proc "${ROOTFS_DIR}/proc"
  mount -t sysfs sysfs "${ROOTFS_DIR}/sys"
  mount -t tmpfs tmpfs "${ROOTFS_DIR}/run"
  cp /etc/resolv.conf "${ROOTFS_DIR}/etc/resolv.conf"
}

stage_copy_assets() {
  log "Copying BharatOS branding, Plymouth, LightDM, XFCE, OOBE & Bharat Store assets..."
  mkdir -p "${ROOTFS_DIR}/opt/bharatos-build"
  rsync -a "${SCRIPT_DIR}/config" "${ROOTFS_DIR}/opt/bharatos-build/"
  rsync -a "${SCRIPT_DIR}/assets" "${ROOTFS_DIR}/opt/bharatos-build/"
  rsync -a "${SCRIPT_DIR}/chroot" "${ROOTFS_DIR}/opt/bharatos-build/"
  rsync -a "${SCRIPT_DIR}/bharat-store" "${ROOTFS_DIR}/opt/bharatos-build/"
  rsync -a "${SCRIPT_DIR}/oobe" "${ROOTFS_DIR}/opt/bharatos-build/"

  # Render crisp 1920x1080 PNG wallpaper from SVG for Plymouth, LightDM, and XFCE
  rsvg-convert -w 1920 -h 1080 \
    "${SCRIPT_DIR}/assets/branding/bharatos-wallpaper.svg" \
    -o "${ROOTFS_DIR}/opt/bharatos-build/assets/branding/bharatos-wallpaper.png"
}

run_chroot_stages() {
  mount_chroot_fs
  for script in 01-system-base.sh 02-desktop-theme.sh 03-apps-and-store.sh; do
    log "Executing chroot stage: ${script}"
    chroot "${ROOTFS_DIR}" /usr/bin/env \
      DEBIAN_FRONTEND=noninteractive \
      LANG=C.UTF-8 \
      /bin/bash "/opt/bharatos-build/chroot/${script}"
  done

  log "Cleaning temporary build files inside rootfs..."
  chroot "${ROOTFS_DIR}" apt-get autoremove -y
  chroot "${ROOTFS_DIR}" apt-get clean
  rm -rf "${ROOTFS_DIR}/opt/bharatos-build" "${ROOTFS_DIR}/var/lib/apt/lists/"*
  rm -f "${ROOTFS_DIR}/usr/bin/qemu-aarch64-static"
  cleanup_mounts
}

main() {
  require_root
  check_host_deps
  stage_debootstrap
  stage_copy_assets
  run_chroot_stages

  log "Packaging bootable Raspberry Pi raw image (${OUTPUT_IMG})..."
  "${SCRIPT_DIR}/scripts/package-img.sh" "${ROOTFS_DIR}" "${OUT_DIR}/${OUTPUT_IMG}"

  log "Packaging bootable ARM64 ISO archive (${OUTPUT_ISO})..."
  "${SCRIPT_DIR}/scripts/package-iso.sh" "${ROOTFS_DIR}" "${OUT_DIR}/${OUTPUT_ISO}"

  log "Build complete! Artifacts generated in ${OUT_DIR}:"
  ls -lh "${OUT_DIR}"
}

main "$@"
