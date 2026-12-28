#!/usr/bin/env bash
set -euo pipefail

# pi-gen chroot-side hook: configures repos, desktop, Chromium PWAs, Minecraft Prism ARM64, and Bharat Store
source /opt/bharatos-build/config/bharatos.env || true
export DEFAULT_USER="${FIRST_USER_NAME:-prana}"
export DEFAULT_PASS="${FIRST_USER_PASS:-prana}"

/bin/bash /opt/bharatos-build/scripts/setup-repos.sh

mapfile -t DE_PKGS < <(grep -vE '^\s*(#|$)' /opt/bharatos-build/packages/02-desktop-xfce.list)
apt-get install -y --no-install-recommends "${DE_PKGS[@]}"

mapfile -t APP_PKGS < <(grep -vE '^\s*(#|$)' /opt/bharatos-build/packages/03-apps-java-flatpak.list)
apt-get install -y --no-install-recommends "${APP_PKGS[@]}" libfuse2 fuse3
apt-get install -y libwidevinecdm0 temurin-21-jre || true

flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo || true
flatpak install -y --noninteractive flathub org.prismlauncher.PrismLauncher || true

install -m 644 /opt/bharatos-build/assets/branding/os-release /etc/os-release
install -m 755 /opt/bharatos-build/assets/bin/prana-webapp.sh /usr/local/bin/prana-webapp
install -m 755 /opt/bharatos-build/assets/bin/prana-appimage-run.sh /usr/local/bin/prana-appimage-run
install -m 755 /opt/bharatos-build/assets/minecraft/setup-minecraft-arm64.sh /usr/local/bin/bharatos-setup-minecraft

mkdir -p /usr/share/icons/hicolor/scalable/apps /usr/share/bharat-store /usr/libexec /usr/share/polkit-1/actions
cp /opt/bharatos-build/assets/icons/*.svg /usr/share/icons/hicolor/scalable/apps/
install -m 755 /opt/bharatos-build/bharat-store/bharat_store.py /usr/share/bharat-store/bharat_store.py
install -m 644 /opt/bharatos-build/bharat-store/catalog.json /usr/share/bharat-store/catalog.json
install -m 755 /opt/bharatos-build/bharat-store/bharat-store-helper.sh /usr/libexec/bharat-store-helper
install -m 644 /opt/bharatos-build/bharat-store/polkit/in.bharatos.store.policy /usr/share/polkit-1/actions/in.bharatos.store.policy
install -m 644 /opt/bharatos-build/assets/desktop-entries/*.desktop /usr/share/applications/

cat > /usr/bin/bharat-store <<'EOF'
#!/usr/bin/env bash
exec python3 /usr/share/bharat-store/bharat_store.py "$@"
EOF
chmod 755 /usr/bin/bharat-store

rm -rf /opt/bharatos-build
update-desktop-database /usr/share/applications || true
