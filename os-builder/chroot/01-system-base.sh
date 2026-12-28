#!/usr/bin/env bash
set -euo pipefail

# Stage 01: Base ARM64 System, Repositories, Raspberry Pi 4/5 Kernel, Mesa GPU, PipeWire, Wi-Fi/BT, AppImage FUSE
source /opt/bharatos-build/config/bharatos.env

echo "[Stage 01] Configuring hostname (${HOSTNAME}), locale (${DEFAULT_LOCALE}), and timezone (${DEFAULT_TIMEZONE})..."
echo "${HOSTNAME}" > /etc/hostname
cat > /etc/hosts <<EOF
127.0.0.1       localhost
127.0.1.1       ${HOSTNAME}
::1             localhost ip6-localhost ip6-loopback
EOF

ln -sf "/usr/share/zoneinfo/${DEFAULT_TIMEZONE}" /etc/localtime
echo "${DEFAULT_TIMEZONE}" > /etc/timezone
sed -i 's/^# *en_IN UTF-8/en_IN UTF-8/' /etc/locale.gen
sed -i 's/^# *en_US.UTF-8 UTF-8/en_US.UTF-8 UTF-8/' /etc/locale.gen
sed -i 's/^# *hi_IN UTF-8/hi_IN UTF-8/' /etc/locale.gen
locale-gen
update-locale LANG="${DEFAULT_LOCALE}"

echo "[Stage 01] Setting up Debian Bookworm, Raspberry Pi OS ARM64, and Adoptium OpenJDK repositories..."
/bin/bash /opt/bharatos-build/scripts/setup-repos.sh

echo "[Stage 01] Installing Stage 01 hardware & system packages from packages/01-base-hw.list..."
mapfile -t BASE_PKGS < <(grep -vE '^\s*(#|$)' /opt/bharatos-build/packages/01-base-hw.list)
apt-get install -y --no-install-recommends "${BASE_PKGS[@]}"

echo "[Stage 01] Installing AppImage execution helper & MIME support..."
install -m 755 /opt/bharatos-build/assets/bin/prana-appimage-run.sh /usr/local/bin/prana-appimage-run

echo "[Stage 01] Applying PranaOS /etc/os-release and /boot/firmware/config.txt..."
install -m 644 /opt/bharatos-build/assets/branding/os-release /etc/os-release
cp /etc/os-release /usr/lib/os-release
echo "${OS_PRETTY_NAME} — Made in India \\n \\l" > /etc/issue

mkdir -p /boot/firmware
install -m 644 /opt/bharatos-build/assets/boot/config.txt /boot/firmware/config.txt

echo "[Stage 01] Creating default user (${DEFAULT_USER}) with hardware access groups..."
if ! id "${DEFAULT_USER}" >/dev/null 2>&1; then
  useradd -m -s /bin/bash -G sudo,audio,video,plugdev,netdev,bluetooth,render "${DEFAULT_USER}"
  echo "${DEFAULT_USER}:${DEFAULT_PASS}" | chpasswd
fi

systemctl enable NetworkManager
systemctl enable bluetooth
echo "[Stage 01] Complete."
