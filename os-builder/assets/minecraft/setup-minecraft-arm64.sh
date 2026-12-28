#!/usr/bin/env bash
set -euo pipefail

# Configures and launches Minecraft: Java Edition via Prism Launcher on Raspberry Pi ARM64
# Automatically detects Adoptium Temurin 21 / OpenJDK 21 / OpenJDK 17 and enables native ARM64 LWJGL (GLFW + OpenAL)

detect_java_bin() {
  for candidate in \
    /usr/lib/jvm/temurin-21-jre-arm64/bin/java \
    /usr/lib/jvm/java-21-openjdk-arm64/bin/java \
    /usr/lib/jvm/java-17-openjdk-arm64/bin/java \
    "$(command -v java || true)"; do
    if [[ -n "${candidate}" && -x "${candidate}" ]]; then
      echo "${candidate}"
      return 0
    fi
  done
  return 1
}

JAVA_BIN="$(detect_java_bin || echo "/usr/bin/java")"
GLFW_LIB="$(find /usr/lib/aarch64-linux-gnu -maxdepth 1 -name 'libglfw.so*' | head -n 1 || echo '/usr/lib/aarch64-linux-gnu/libglfw.so')"
OPENAL_LIB="$(find /usr/lib/aarch64-linux-gnu -maxdepth 1 -name 'libopenal.so*' | head -n 1 || echo '/usr/lib/aarch64-linux-gnu/libopenal.so')"

configure_prism() {
  local cfg_dir="$1"
  mkdir -p "${cfg_dir}"
  if [[ ! -f "${cfg_dir}/prismlauncher.cfg" ]]; then
    cat > "${cfg_dir}/prismlauncher.cfg" <<EOF
[General]
JavaPath=${JAVA_BIN}
MaxMemAlloc=3072
MinMemAlloc=1024
UseNativeGLFW=true
CustomGLFWPath=${GLFW_LIB}
UseNativeOpenAL=true
CustomOpenALPath=${OPENAL_LIB}
EnableFeralGamemode=false
EOF
  fi
}

configure_prism "${HOME}/.var/app/org.prismlauncher.PrismLauncher/data/PrismLauncher"
configure_prism "${HOME}/.local/share/PrismLauncher"

if flatpak info org.prismlauncher.PrismLauncher >/dev/null 2>&1; then
  exec flatpak run org.prismlauncher.PrismLauncher "$@"
elif command -v prismlauncher >/dev/null 2>&1; then
  exec prismlauncher "$@"
else
  echo "[PranaOS Minecraft] Installing Prism Launcher from Flathub ARM64..."
  flatpak install -y --noninteractive flathub org.prismlauncher.PrismLauncher
  exec flatpak run org.prismlauncher.PrismLauncher "$@"
fi
