# BharatOS ARM64 Image Builder — Windows Docker Desktop Runner
# Produces os-builder/output/bharatos-rpi-arm64.img and os-builder/output/bharatos-arm64.iso

$ErrorActionPreference = "Stop"
$BuilderDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$OutDir = Join-Path $BuilderDir "output"

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Error "Docker Desktop is not installed or not in PATH. Install Docker Desktop (Linux containers) or run build-wsl.sh inside WSL2 Ubuntu."
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

Write-Host "[BharatOS] Enabling ARM64 binfmt_misc emulation in Docker..." -ForegroundColor Cyan
docker run --rm --privileged tonistiigi/binfmt --install arm64

Write-Host "[BharatOS] Building BharatOS ARM64 builder image..." -ForegroundColor Cyan
docker build -t bharatos-arm64-builder "$BuilderDir"

Write-Host "[BharatOS] Running privileged ARM64 chroot build -> .img + .iso ..." -ForegroundColor Green
docker run --rm --privileged `
    -v "${OutDir}:/builder/output" `
    bharatos-arm64-builder

Write-Host "[BharatOS] Done! Check $OutDir for bharatos-rpi-arm64.img and bharatos-arm64.iso" -ForegroundColor Green
