# PranaOS 1.0 (Vayu) — Build & microSD Flashing Guide

**PranaOS** is a Made-in-India 64-bit Linux operating system tailored for **Raspberry Pi 4** and **Raspberry Pi 5** (ARM64 / `aarch64`), featuring:
- Custom **Plymouth** aurora glass boot splash (`PranaOS — Made in India`)
- Windows-style **11-Page First-Time User Setup Wizard (OOBE)** (`India` / `Asia/Kolkata` IST default)
- Spatial frosted-glass **LightDM** graphical login & password lock screen
- **XFCE + Plank** floating dock desktop homepage with PipeWire audio, Wi-Fi/Bluetooth, and Mesa V3D GPU acceleration
- Built-in **Prana Store** (APT + Flathub ARM64 + Pi-Apps + Any Web App) plus pre-installed **Chromium (Widevine DRM)**, **Canva PWA**, **VLC & Ristretto**, and **Minecraft: Java Edition (Prism Launcher + OpenJDK 21 + ARM64 LWJGL)**

---

## 1. Building `bharatos-rpi-arm64.img` and `bharatos-arm64.iso`

Choose any of the three supported build environments:

### Option A: Windows (Docker Desktop — Linux Containers)
```powershell
cd os-builder
.\build-docker.ps1
```

### Option B: WSL2 (Ubuntu/Debian) or Native Linux Host
```bash
cd os-builder
chmod +x build-wsl.sh
./build-wsl.sh
```

### Option C: One-Click Cloud Build (GitHub Actions)
Push this repository to GitHub and trigger **Actions → Build BharatOS ARM64 Image (.img + .iso)**. Both `bharatos-rpi-arm64.img.xz` and `bharatos-arm64.iso` (plus `.sha256` checksums) will be generated and uploaded automatically.

Generated output files live in `os-builder/output/`:
- `bharatos-rpi-arm64.img` — Bootable raw disk image for Raspberry Pi microSD cards
- `bharatos-arm64.iso` — Bootable ARM64 UEFI Live ISO for QEMU / UTM virtual machines

---

## 2. Flashing `bharatos-rpi-arm64.img` to a microSD Card

> **Requirements:** A 16 GB or larger Class 10 / UHS-I (A2 recommended) microSD card and a Raspberry Pi 4 (4GB/8GB) or Raspberry Pi 5 (4GB/8GB).

### Method 1: Raspberry Pi Imager (Recommended)
1. Download and open **Raspberry Pi Imager** ([raspberrypi.com/software](https://www.raspberrypi.com/software/)).
2. Click **Choose Device** → select **Raspberry Pi 5** or **Raspberry Pi 4**.
3. Click **Choose OS** → scroll down and select **Use custom** → pick `os-builder/output/bharatos-rpi-arm64.img` (or `.img.xz`).
4. Click **Choose Storage** → select your microSD card.
5. Click **Next** → choose **No** when prompted to apply OS customisation (BharatOS includes its own First-Time Setup Wizard!) → click **Yes** to flash and verify.

### Method 2: balenaEtcher
1. Open **balenaEtcher** ([etcher.balena.io](https://etcher.balena.io/)).
2. Click **Flash from file** → select `bharatos-rpi-arm64.img`.
3. Click **Select target** → choose your microSD card.
4. Click **Flash!** and wait until verification finishes.

### Method 3: Linux `dd` (Advanced)
```bash
# Replace /dev/sdX with your microSD device (check with `lsblk`)
sudo dd if=os-builder/output/bharatos-rpi-arm64.img of=/dev/sdX bs=4M status=progress conv=fsync
sync
```

---

## 3. First Boot on Raspberry Pi 4 / Pi 5

1. Insert the microSD card into your Raspberry Pi, connect HDMI, keyboard/mouse, and power on.
2. You will see the **BharatOS — Made in India** Plymouth splash screen transitioning into the **LightDM** frosted-glass login screen.
3. **Default Login Credentials:**
   - **Username:** `bharat`
   - **Password:** `bharat` (you can immediately set your own name, region, language, and custom password during the First-Time Setup Wizard!).
4. After logging in, the **BharatOS First-Time User Setup Wizard** runs once to confirm **India (IST)**, keyboard layout, and your user password.
5. Launch **Bharat Store**, **Chromium**, **Canva**, or **Minecraft: Java Edition** directly from the Homepage or floating bottom dock!

---

## 4. Testing `bharatos-arm64.iso` in a VM (QEMU / UTM)

### QEMU ARM64 (Linux / Windows / macOS)
```bash
qemu-system-aarch64 \
  -M virt -cpu cortex-a72 -m 4096 -smp 4 \
  -bios /usr/share/AAVMF/AAVMF_CODE.fd \
  -device virtio-gpu-pci \
  -device qemu-xhci -device usb-kbd -device usb-tablet \
  -cdrom os-builder/output/bharatos-arm64.iso
```

### UTM (macOS Apple Silicon)
1. Create a new **Virtualize → Linux** VM (ARM64) with 4 GB RAM.
2. Attach `bharatos-arm64.iso` as the boot ISO image and start the VM.

---

## 5. Verifying Phase 2 Build Scripts Locally

Run the automated validation suite at any time before building:
```bash
python os-builder/scripts/validate-pipeline.py
```
