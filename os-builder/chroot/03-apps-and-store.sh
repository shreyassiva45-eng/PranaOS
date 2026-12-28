#!/usr/bin/env bash
set -euo pipefail

# Stage 03: Real Native Applications — Chromium + Widevine DRM, Isolated Canva/Gmail/Outlook Web Apps,
# Adoptium OpenJDK 17/21 + Prism Launcher (ARM64 LWJGL), Flatpak (Flathub), Native GTK Bharat Store, OOBE
source /opt/bharatos-build/config/bharatos.env

echo "[Stage 03] Installing Chromium, Flatpak, OpenJDK 17/21, LWJGL native libs & media players..."
mapfile -t APP_PKGS < <(grep -vE '^\s*(#|$)' /opt/bharatos-build/packages/03-apps-java-flatpak.list)
apt-get install -y --no-install-recommends "${APP_PKGS[@]}"

# Install Adoptium Temurin OpenJDK 21 if repository is reachable (alongside Debian OpenJDK 17/21)
apt-get install -y temurin-21-jre || true

# Install Widevine DRM CDM for ARM64 Chromium from Raspberry Pi archive
apt-get install -y libwidevinecdm0 || true

echo "[Stage 03] Enabling Flathub ARM64 remote & pre-installing Prism Launcher..."
flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo || true
flatpak install -y --noninteractive flathub org.prismlauncher.PrismLauncher || true

echo "[Stage 03] Installing isolated Chromium Web App runner & Minecraft ARM64 LWJGL setup..."
install -m 755 /opt/bharatos-build/assets/bin/prana-webapp.sh /usr/local/bin/prana-webapp
install -m 755 /opt/bharatos-build/assets/minecraft/setup-minecraft-arm64.sh \
  /usr/local/bin/bharatos-setup-minecraft

echo "[Stage 03] Configuring Chromium internal storage downloads policy (~/Downloads)..."
mkdir -p /etc/chromium/policies/managed \
         "/home/${DEFAULT_USER}/Downloads" \
         "/home/${DEFAULT_USER}/Pictures" \
         "/home/${DEFAULT_USER}/Videos"
install -m 644 /opt/bharatos-build/assets/chromium/bharatos-downloads.json \
  /etc/chromium/policies/managed/bharatos-downloads.json

echo "[Stage 03] Installing Native GTK3 Bharat Store & PolicyKit Helper..."
mkdir -p /usr/share/bharat-store /usr/libexec /usr/share/polkit-1/actions
install -m 755 /opt/bharatos-build/bharat-store/bharat_store.py /usr/share/bharat-store/bharat_store.py
install -m 644 /opt/bharatos-build/bharat-store/catalog.json /usr/share/bharat-store/catalog.json
install -m 755 /opt/bharatos-build/bharat-store/bharat-store-helper.sh /usr/libexec/bharat-store-helper
install -m 644 /opt/bharatos-build/bharat-store/polkit/in.bharatos.store.policy \
  /usr/share/polkit-1/actions/in.bharatos.store.policy

cat > /usr/bin/bharat-store <<'EOF'
#!/usr/bin/env bash
exec python3 /usr/share/bharat-store/bharat_store.py "$@"
EOF
chmod 755 /usr/bin/bharat-store

echo "[Stage 03] Installing 11-Page First-Boot User Setup Wizard (OOBE)..."
mkdir -p /usr/share/bharatos-oobe /var/lib/bharatos
install -m 755 /opt/bharatos-build/oobe/bharatos_oobe.py /usr/share/bharatos-oobe/bharatos_oobe.py
cat > /usr/bin/bharatos-oobe <<'EOF'
#!/usr/bin/env bash
if [[ -f /var/lib/bharatos/oobe-done ]]; then
  exit 0
fi
exec python3 /usr/share/bharatos-oobe/bharatos_oobe.py "$@"
EOF
chmod 755 /usr/bin/bharatos-oobe

cat > /etc/skel/.config/autostart/bharatos-oobe.desktop <<'EOF'
[Desktop Entry]
Type=Application
Name=PranaOS First-Time Setup
Exec=/usr/bin/bharatos-oobe
OnlyShowIn=XFCE;
X-GNOME-Autostart-enabled=true
EOF

echo "[Stage 03] Installing Desktop Launchers (Chromium, Canva, Gmail, Outlook, Minecraft, Bharat Store)..."
for entry in bharat-store.desktop chromium-bharatos.desktop canva-pwa.desktop gmail-pwa.desktop outlook-pwa.desktop minecraft-java.desktop; do
  install -m 644 "/opt/bharatos-build/assets/desktop-entries/${entry}" "/usr/share/applications/${entry}"
done

for entry in bharat-store.desktop canva-pwa.desktop gmail-pwa.desktop outlook-pwa.desktop minecraft-java.desktop; do
  install -m 755 "/opt/bharatos-build/assets/desktop-entries/${entry}" "/etc/skel/Desktop/${entry}"
  install -m 755 "/opt/bharatos-build/assets/desktop-entries/${entry}" "/home/${DEFAULT_USER}/Desktop/${entry}"
done

cp /etc/skel/.config/autostart/bharatos-oobe.desktop "/home/${DEFAULT_USER}/.config/autostart/bharatos-oobe.desktop"
chown -R "${DEFAULT_USER}:${DEFAULT_USER}" "/home/${DEFAULT_USER}"
update-desktop-database /usr/share/applications || true

echo "[Stage 03] Complete."
