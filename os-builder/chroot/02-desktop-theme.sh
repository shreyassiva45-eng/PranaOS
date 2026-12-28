#!/usr/bin/env bash
set -euo pipefail

# Stage 02: LightDM Display Manager, XFCE4 Desktop, Plank Taskbar/Dock, Plymouth Boot Splash
source /opt/bharatos-build/config/bharatos.env

echo "[Stage 02] Installing desktop & display manager packages from packages/02-desktop-xfce.list..."
mapfile -t DE_PKGS < <(grep -vE '^\s*(#|$)' /opt/bharatos-build/packages/02-desktop-xfce.list)
apt-get install -y --no-install-recommends "${DE_PKGS[@]}"
apt-get install -y lightdm-webkit2-greeter || true

echo "[Stage 02] Installing PranaOS Aurora Wallpaper & Application SVG Icons..."
mkdir -p /usr/share/backgrounds/bharatos /usr/share/icons/hicolor/scalable/apps
install -m 644 /opt/bharatos-build/assets/branding/bharatos-wallpaper.png \
  /usr/share/backgrounds/bharatos/bharatos-wallpaper.png
install -m 644 /opt/bharatos-build/assets/branding/bharatos-wallpaper.svg \
  /usr/share/backgrounds/bharatos/bharatos-wallpaper.svg

for icon in /opt/bharatos-build/assets/icons/*.svg; do
  install -m 644 "${icon}" "/usr/share/icons/hicolor/scalable/apps/$(basename "${icon}")"
done
gtk-update-icon-cache -f /usr/share/icons/hicolor || true

echo "[Stage 02] Installing Plymouth Boot Splash..."
mkdir -p /usr/share/plymouth/themes/bharatos
install -m 644 /opt/bharatos-build/assets/plymouth/bharatos/bharatos.plymouth \
  /usr/share/plymouth/themes/bharatos/bharatos.plymouth
install -m 644 /opt/bharatos-build/assets/plymouth/bharatos/bharatos.script \
  /usr/share/plymouth/themes/bharatos/bharatos.script
cp /usr/share/backgrounds/bharatos/bharatos-wallpaper.png \
  /usr/share/plymouth/themes/bharatos/wallpaper.png
plymouth-set-default-theme bharatos || true

echo "[Stage 02] Configuring LightDM Login & Lock Screen..."
mkdir -p /etc/lightdm/lightdm.conf.d /usr/share/lightdm-webkit/themes/bharatos
install -m 644 /opt/bharatos-build/assets/lightdm/lightdm.conf \
  /etc/lightdm/lightdm.conf.d/50-bharatos.conf
install -m 644 /opt/bharatos-build/assets/lightdm/lightdm-gtk-greeter.conf \
  /etc/lightdm/lightdm-gtk-greeter.conf
install -m 644 /opt/bharatos-build/assets/lightdm/lightdm-webkit2-greeter.conf \
  /etc/lightdm/lightdm-webkit2-greeter.conf
install -m 644 /opt/bharatos-build/assets/lightdm/themes/bharatos/index.html \
  /usr/share/lightdm-webkit/themes/bharatos/index.html

echo "[Stage 02] Configuring XFCE4 Desktop, Plank Floating Dock & Compositor..."
mkdir -p /etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml \
         /etc/skel/.config/plank/dock1/launchers \
         /etc/skel/.config/autostart \
         /etc/skel/Desktop

install -m 644 /opt/bharatos-build/assets/xfce/xfce4-panel.xml \
  /etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml
install -m 644 /opt/bharatos-build/assets/xfce/xfce4-desktop.xml \
  /etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xfce4-desktop.xml
install -m 644 /opt/bharatos-build/assets/xfce/xsettings.xml \
  /etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/xsettings.xml

cp /opt/bharatos-build/assets/plank/dockitems/*.dockitem \
  /etc/skel/.config/plank/dock1/launchers/

cat > /etc/skel/.config/autostart/plank.desktop <<'EOF'
[Desktop Entry]
Type=Application
Name=PranaOS Floating Dock
Exec=plank
X-GNOME-Autostart-enabled=true
EOF

cat > /etc/skel/.config/autostart/picom.desktop <<'EOF'
[Desktop Entry]
Type=Application
Name=PranaOS Compositor
Exec=picom --backend glx --vsync --corner-radius 14
X-GNOME-Autostart-enabled=true
EOF

cp -a /etc/skel/. "/home/${DEFAULT_USER}/"
chown -R "${DEFAULT_USER}:${DEFAULT_USER}" "/home/${DEFAULT_USER}"

systemctl enable lightdm
echo "[Stage 02] Complete."
