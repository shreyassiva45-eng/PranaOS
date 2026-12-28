#!/usr/bin/env bash
set -euo pipefail

# Configures APT repositories for Debian Bookworm ARM64, Raspberry Pi OS ARM64,
# Eclipse Adoptium Temurin OpenJDK (17 & 21), and Flathub (Flatpak ARM64).

DEBIAN_RELEASE="${DEBIAN_RELEASE:-bookworm}"
DEBIAN_MIRROR="${DEBIAN_MIRROR:-http://deb.debian.org/debian}"
RPI_ARCHIVE_URL="${RPI_ARCHIVE_URL:-http://archive.raspberrypi.com/debian}"

mkdir -p /etc/apt/keyrings

echo "[Repos] Configuring Debian ${DEBIAN_RELEASE} (main, contrib, non-free, non-free-firmware)..."
cat > /etc/apt/sources.list <<EOF
deb ${DEBIAN_MIRROR} ${DEBIAN_RELEASE} main contrib non-free non-free-firmware
deb ${DEBIAN_MIRROR} ${DEBIAN_RELEASE}-updates main contrib non-free non-free-firmware
deb http://security.debian.org/debian-security ${DEBIAN_RELEASE}-security main contrib non-free non-free-firmware
EOF

echo "[Repos] Adding Raspberry Pi OS ARM64 archive key & repo (Widevine, RPi kernels, firmware)..."
curl -fsSL https://archive.raspberrypi.com/debian/raspberrypi.gpg.key \
  | gpg --dearmor --yes -o /etc/apt/keyrings/raspberrypi-archive-keyring.gpg
cat > /etc/apt/sources.list.d/raspi.list <<EOF
deb [signed-by=/etc/apt/keyrings/raspberrypi-archive-keyring.gpg] ${RPI_ARCHIVE_URL} ${DEBIAN_RELEASE} main
EOF

echo "[Repos] Adding Eclipse Adoptium (Temurin OpenJDK 17/21 ARM64) repository..."
curl -fsSL https://packages.adoptium.net/artifactory/api/gpg/key/public \
  | gpg --dearmor --yes -o /etc/apt/keyrings/adoptium.gpg
cat > /etc/apt/sources.list.d/adoptium.list <<EOF
deb [arch=arm64 signed-by=/etc/apt/keyrings/adoptium.gpg] https://packages.adoptium.net/artifactory/deb ${DEBIAN_RELEASE} main
EOF

apt-get update
echo "[Repos] All APT repositories configured cleanly."
