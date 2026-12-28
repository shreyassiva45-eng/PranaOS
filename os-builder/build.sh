#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# PranaOS (Debian Bookworm ARM64 / Raspberry Pi OS) — Main Build Entrypoint
# Usage:
#   sudo ./build.sh                     # Default: debootstrap + systemd-nspawn/chroot -> .img + .iso
#   sudo ./build.sh --method=pi-gen     # Upstream RPi-Distro/pi-gen ARM64 stage build -> .img
#   sudo ./build.sh --img-only          # Skip ISO generation, build flashable .img only
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/config/bharatos.env"

METHOD="debootstrap"
BUILD_ISO=1

for arg in "$@"; do
  case "${arg}" in
    --method=pi-gen) METHOD="pi-gen" ;;
    --method=debootstrap) METHOD="debootstrap" ;;
    --img-only) BUILD_ISO=0 ;;
    -h|--help)
      echo "Usage: sudo $0 [--method=debootstrap|pi-gen] [--img-only]"
      exit 0
      ;;
    *)
      echo "Unknown option: ${arg}" >&2
      exit 2
      ;;
  esac
done

WORK_DIR="${WORK_DIR:-${SCRIPT_DIR}/work}"
ROOTFS_DIR="${WORK_DIR}/rootfs"
OUT_DIR="${OUT_DIR:-${SCRIPT_DIR}/output}"
QEMU_BIN="/usr/bin/qemu-aarch64-static"

log() { echo "[PranaOS Build] $*"; }

require_root() {
  if [[ "$(id -u)" -ne 0 ]]; then
    echo "ERROR: build.sh must run as root (use sudo, WSL2, or Docker)." >&2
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

run_in_rootfs() {
  local script_path="$1"
  if command -v systemd-nspawn >/dev/null 2>&1 && [[ -d /run/systemd/system ]]; then
    log "Running ${script_path} via systemd-nspawn (ARM64)..."
    systemd-nspawn \
      --directory="${ROOTFS_DIR}" \
      --resolv-conf=copy-host \
      --setenv=DEBIAN_FRONTEND=noninteractive \
      --setenv=LANG=C.UTF-8 \
      /bin/bash "${script_path}"
  else
    log "Running ${script_path} via chroot (ARM64)..."
    chroot "${ROOTFS_DIR}" /usr/bin/env \
      DEBIAN_FRONTEND=noninteractive \
      LANG=C.UTF-8 \
      /bin/bash "${script_path}"
  fi
}

build_via_pigen() {
  local pigen_dir="${WORK_DIR}/pi-gen"
  mkdir -p "${WORK_DIR}" "${OUT_DIR}"
  if [[ ! -d "${pigen_dir}/.git" ]]; then
    log "Cloning official Raspberry Pi pi-gen (arm64 branch)..."
    git clone --depth 1 --branch arm64 https://github.com/RPi-Distro/pi-gen.git "${pigen_dir}"
  fi

  log "Installing custom PranaOS stage into pi-gen..."
  rm -rf "${pigen_dir}/stage-pranaos"
  cp -a "${SCRIPT_DIR}/pi-gen-stage/stage-pranaos" "${pigen_dir}/stage-pranaos"
  cp -a "${SCRIPT_DIR}/assets" "${pigen_dir}/stage-pranaos/files/assets"
  cp -a "${SCRIPT_DIR}/bharat-store" "${pigen_dir}/stage-pranaos/files/bharat-store"
  cp -a "${SCRIPT_DIR}/oobe" "${pigen_dir}/stage-pranaos/files/oobe"
  cp -a "${SCRIPT_DIR}/packages" "${pigen_dir}/stage-pranaos/files/packages"
  cp -a "${SCRIPT_DIR}/scripts/setup-repos.sh" "${pigen_dir}/stage-pranaos/files/setup-repos.sh"
  cp "${SCRIPT_DIR}/pi-gen-stage/config" "${pigen_dir}/config"

  # Skip upstream RPi Desktop stage4/stage5 — PranaOS provides its own LightDM + XFCE + apps stage
  touch "${pigen_dir}/stage3/SKIP" "${pigen_dir}/stage4/SKIP" "${pigen_dir}/stage5/SKIP"

  log "Executing pi-gen ARM64 build..."
  (cd "${pigen_dir}" && ./build.sh)

  local built_img
  built_img="$(find "${pigen_dir}/deploy" -maxdepth 1 -name '*.img*' | sort | tail -n 1 || true)"
  if [[ -n "${built_img}" ]]; then
    cp "${built_img}" "${OUT_DIR}/"
    log "pi-gen image copied to ${OUT_DIR}/"
  fi
}

build_via_debootstrap() {
  local deps=(debootstrap qemu-aarch64-static parted mkfs.vfat mkfs.ext4 rsvg-convert rsync)
  if [[ "${BUILD_ISO}" -eq 1 ]]; then
    deps+=(mksquashfs xorriso)
  fi
  for d in "${deps[@]}"; do
    command -v "$d" >/dev/null 2>&1 || { echo "ERROR: Missing host tool '$d'" >&2; exit 1; }
  done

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
  chroot "${ROOTFS_DIR}" /debootstrap/debootstrap --second-stage

  log "Staging PranaOS packages, scripts, icons, LightDM/XFCE themes, and Bharat Store..."
  mkdir -p "${ROOTFS_DIR}/opt/bharatos-build"
  for dir in config packages scripts assets chroot bharat-store oobe; do
    rsync -a "${SCRIPT_DIR}/${dir}" "${ROOTFS_DIR}/opt/bharatos-build/"
  done

  rsvg-convert -w 1920 -h 1080 \
    "${SCRIPT_DIR}/assets/branding/bharatos-wallpaper.svg" \
    -o "${ROOTFS_DIR}/opt/bharatos-build/assets/branding/bharatos-wallpaper.png"

  if ! (command -v systemd-nspawn >/dev/null 2>&1 && [[ -d /run/systemd/system ]]); then
    mount --bind /dev "${ROOTFS_DIR}/dev"
    mount --bind /dev/pts "${ROOTFS_DIR}/dev/pts"
    mount -t proc proc "${ROOTFS_DIR}/proc"
    mount -t sysfs sysfs "${ROOTFS_DIR}/sys"
    mount -t tmpfs tmpfs "${ROOTFS_DIR}/run"
    cp /etc/resolv.conf "${ROOTFS_DIR}/etc/resolv.conf"
  fi

  for stage in 01-system-base.sh 02-desktop-theme.sh 03-apps-and-store.sh; do
    run_in_rootfs "/opt/bharatos-build/chroot/${stage}"
  done

  log "Finalizing rootfs & cleaning APT caches..."
  chroot "${ROOTFS_DIR}" /bin/bash -c "apt-get autoremove -y && apt-get clean" || true
  rm -rf "${ROOTFS_DIR}/opt/bharatos-build" "${ROOTFS_DIR}/var/lib/apt/lists/"*
  rm -f "${ROOTFS_DIR}/usr/bin/qemu-aarch64-static"
  cleanup_mounts

  log "Packaging bootable Raspberry Pi / QEMU raw disk image (${OUTPUT_IMG})..."
  "${SCRIPT_DIR}/scripts/package-img.sh" "${ROOTFS_DIR}" "${OUT_DIR}/${OUTPUT_IMG}"

  if [[ "${BUILD_ISO}" -eq 1 ]]; then
    log "Packaging bootable ARM64 UEFI Live ISO (${OUTPUT_ISO})..."
    "${SCRIPT_DIR}/scripts/package-iso.sh" "${ROOTFS_DIR}" "${OUT_DIR}/${OUTPUT_ISO}"
  fi

  log "Build complete! Output artifacts:"
  ls -lh "${OUT_DIR}"
}

main() {
  require_root
  if [[ "${METHOD}" == "pi-gen" ]]; then
    build_via_pigen
  else
    build_via_debootstrap
  fi
}

main "$@"
