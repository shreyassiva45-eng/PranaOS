# Test Compiled PranaOS ARM64 .img or .iso Locally on Windows Using QEMU
param(
    [string]$ImagePath = (Join-Path (Split-Path -Parent $PSScriptRoot) "output\pranaos-rpi-arm64.img"),
    [int]$RamMB = 4096,
    [int]$Cpus = 4
)

$ErrorActionPreference = "Stop"

$Qemu = Get-Command qemu-system-aarch64 -ErrorAction SilentlyContinue
if (-not $Qemu) {
    Write-Error "qemu-system-aarch64 not found. Install QEMU for Windows from https://qemu.weilnetz.de/w64/ or via: winget install SoftwareFreedomConservancy.QEMU"
}

if (-not (Test-Path $ImagePath)) {
    Write-Error "Image not found: $ImagePath. Build it first via .\os-builder\build-docker.ps1 or WSL2 ./os-builder/build.sh"
}

$FwCandidates = @(
    "C:\Program Files\qemu\share\edk2-aarch64-code.fd",
    "C:\Program Files\qemu\share\AAVMF_CODE.fd"
)
$Bios = $FwCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $Bios) {
    Write-Error "Could not find edk2-aarch64-code.fd in C:\Program Files\qemu\share\"
}

Write-Host "[PranaOS QEMU] Booting $ImagePath (${RamMB}MB RAM, $Cpus vCPUs, NAT Internet + SSH localhost:2222)..." -ForegroundColor Cyan

& qemu-system-aarch64 `
    -M virt `
    -cpu cortex-a72 `
    -smp $Cpus `
    -m $RamMB `
    -bios $Bios `
    -drive "if=none,file=$ImagePath,format=raw,id=hd0" `
    -device virtio-blk-pci,drive=hd0 `
    -device virtio-gpu-pci `
    -device qemu-xhci `
    -device usb-kbd `
    -device usb-tablet `
    -device virtio-net-pci,netdev=net0 `
    -netdev "user,id=net0,hostfwd=tcp::2222-:22" `
    -display sdl
