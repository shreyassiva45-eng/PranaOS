# PranaOS — Production Raspberry Pi ARM64 Linux Image Build System

A complete, real Debian Bookworm (ARM64 / `aarch64`) Linux OS image builder targeting **Raspberry Pi 4 / Pi 5** and **QEMU ARM64** — supporting both **`debootstrap` + `systemd-nspawn`/`chroot`** and **`pi-gen` custom stage** workflows.

---

## 1. Directory Structure

```text
os-builder/
├── build.sh                                # Main entrypoint (--method=debootstrap | --method=pi-gen)
├── build-docker.ps1                        # Windows Docker Desktop privileged cross-build runner
├── build-wsl.sh                            # WSL2 / Native Linux runner
├── Dockerfile                              # Reproducible Debian Bookworm ARM64 cross-build container
├── config/
│   └── bharatos.env                        # OS metadata (PranaOS 1.0 Vayu, Asia/Kolkata IST, 8GB image)
├── packages/
│   ├── 01-base-hw.list                     # RPi 4/5 kernels, firmware, Mesa/Vulkan, PipeWire, Wi-Fi/BT, FUSE (AppImage)
│   ├── 02-desktop-xfce.list                # LightDM, XFCE4, Whisker Menu, Plank dock, Picom, Plymouth, Python GTK3
│   └── 03-apps-java-flatpak.list           # Chromium, Flatpak, OpenJDK 17 & 21, ARM64 LWJGL libs, VLC, Ristretto
├── scripts/
│   ├── setup-repos.sh                      # Debian Bookworm + Raspberry Pi OS + Adoptium OpenJDK repos
│   ├── package-img.sh                      # Partitions FAT32 /boot/firmware + EXT4 / -> output/pranaos-rpi-arm64.img
│   ├── package-iso.sh                      # Packages ARM64 EFI SquashFS Live ISO -> output/pranaos-arm64.iso
│   ├── test-qemu.sh                        # Boot compiled .img locally in qemu-system-aarch64 (Linux/macOS)
│   ├── test-qemu.ps1                       # Boot compiled .img locally in qemu-system-aarch64 (Windows)
│   └── validate-pipeline.py                # Automated validation suite (bash, Python, XML/SVG, .desktop, JSON)
├── chroot/
│   ├── 01-system-base.sh                   # Hostname, IST locale, repos, hardware packages, AppImage helper
│   ├── 02-desktop-theme.sh                 # LightDM lock screen, Plymouth splash, XFCE4, Plank dock, SVG icons
│   └── 03-apps-and-store.sh                # Chromium + Widevine, Canva/Gmail/Outlook PWAs, Prism ARM64, Bharat Store
├── pi-gen-stage/
│   ├── config                              # Upstream RPi-Distro/pi-gen ARM64 config
│   └── stage-pranaos/                      # Ready-to-drop-in custom pi-gen stage (prerun.sh, 00-run.sh, 01-run-chroot.sh)
├── bharat-store/
│   ├── bharat_store.py                     # Real Python3 + GTK3 frontend over APT, Flatpak (Flathub) & PWAs
│   ├── bharat-store-helper.sh              # Scoped PolicyKit privileged helper (/usr/libexec/bharat-store-helper)
│   ├── catalog.json                        # Curated ARM64 software manifest (13 real apps & games)
│   └── polkit/in.bharatos.store.policy     # PolicyKit rule for pkexec elevation
├── oobe/
│   └── bharatos_oobe.py                    # Native GTK3 11-Page First-Boot Setup Wizard
└── assets/
    ├── bin/prana-webapp.sh                 # Isolated Chromium --app + --user-data-dir web app runner
    ├── bin/prana-appimage-run.sh           # Native ARM64 AppImage launcher helper
    ├── boot/config.txt                     # RPi 4/5 64-bit, vc4-kms-v3d GPU, audio, Bluetooth
    ├── branding/os-release                 # Official PranaOS 1.0 (Vayu) /etc/os-release
    ├── branding/bharatos-wallpaper.svg     # 1920x1080 Aurora Glass wallpaper (rasterized via rsvg-convert)
    ├── chromium/bharatos-downloads.json    # Managed Chromium policy saving downloads to ~/Downloads
    ├── desktop-entries/*.desktop           # Launchers: Chromium, Canva, Gmail, Outlook, Minecraft, Bharat Store
    ├── icons/*.svg                         # Scalable icons: Canva, Gmail, Outlook, Minecraft, Bharat Store
    ├── lightdm/                            # LightDM webkit2 + GTK greeter lock/login configs
    ├── minecraft/setup-minecraft-arm64.sh  # Prism Launcher + OpenJDK 21/17 + native ARM64 GLFW/OpenAL setup
    ├── plank/dockitems/*.dockitem          # Pinned floating dock launchers
    ├── plymouth/bharatos/                  # Custom Plymouth boot splash
    └── xfce/*.xml                          # Pre-configured XFCE4 panel, desktop & theme profiles
```

---

## 2. Building the Flashable `.img`

### Option A: Native Linux or WSL2 (`debootstrap` + `systemd-nspawn` / `chroot`)
```bash
cd os-builder
chmod +x build.sh build-wsl.sh chroot/*.sh scripts/*.sh
sudo ./build.sh                  # Builds pranaos-rpi-arm64.img + pranaos-arm64.iso
# Or build .img only:
sudo ./build.sh --img-only
```

### Option B: Upstream Raspberry Pi `pi-gen` ARM64 Stage Build
```bash
cd os-builder
sudo ./build.sh --method=pi-gen
```

### Option C: Windows (Docker Desktop — Linux Containers)
```powershell
cd os-builder
.\build-docker.ps1
```

### Option D: Cloud Build (GitHub Actions)
Run the included workflow [`.github/workflows/build-bharatos-image.yml`](../.github/workflows/build-bharatos-image.yml) to compile and download `pranaos-rpi-arm64.img.xz` and `pranaos-arm64.iso`.

---

## 3. Testing the Compiled `.img` Locally on a PC Using QEMU

Before flashing to an SD card, boot `os-builder/output/pranaos-rpi-arm64.img` directly on your PC with `qemu-system-aarch64`:

### Linux / WSL2 / macOS
```bash
# Install QEMU ARM64 & UEFI firmware (Debian/Ubuntu):
sudo apt install qemu-system-arm qemu-efi-aarch64 mtools

# Launch PranaOS .img with 4 GB RAM, 4 vCPUs, VirtIO GPU & NAT internet:
./os-builder/scripts/test-qemu.sh os-builder/output/pranaos-rpi-arm64.img
```

### Windows (PowerShell)
```powershell
# Install QEMU:
winget install SoftwareFreedomConservancy.QEMU

# Launch PranaOS .img in QEMU ARM64:
.\os-builder\scripts\test-qemu.ps1 -ImagePath .\os-builder\output\pranaos-rpi-arm64.img
```

### Raw `qemu-system-aarch64` Command (Manual Reference)
```bash
qemu-system-aarch64 \
  -M virt -cpu cortex-a72 -smp 4 -m 4096 \
  -bios /usr/share/AAVMF/AAVMF_CODE.fd \
  -drive if=none,file=os-builder/output/pranaos-rpi-arm64.img,format=raw,id=hd0 \
  -device virtio-blk-pci,drive=hd0 \
  -device virtio-gpu-pci \
  -device qemu-xhci -device usb-kbd -device usb-tablet \
  -device virtio-net-pci,netdev=net0 \
  -netdev user,id=net0,hostfwd=tcp::2222-:22 \
  -display gtk
```
- **Default Login:** username `prana` / password `prana` (customizable on first boot via the 11-page GTK OOBE wizard).
- **SSH into QEMU VM (if enabled):** `ssh -p 2222 prana@localhost`.

---

## 4. Flashing to a Raspberry Pi microSD Card

See [`../FLASH_GUIDE.md`](../FLASH_GUIDE.md) for Raspberry Pi Imager, balenaEtcher, and `dd` instructions.
