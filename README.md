<div align="center">

# 🌿 PranaOS

**A fast, lightweight, Debian-based ARM64 Linux operating system crafted for Raspberry Pi and single-board computers.**

*Breathe life into compact hardware with a clean custom desktop, native app support, and the built-in **Prana Store**.*

[![Architecture](https://shields.io)](https://github.com)
[![Base](https://shields.io)](https://debian.org)
[![Platform](https://shields.io)](https://raspberrypi.com)
[![License](https://shields.io)](LICENSE)

[Features](#-key-features) • [Architecture](#-system-architecture) • [Software Stack](#-pre-installed-software-stack) • [Building](#-building-from-source) • [Testing in QEMU](#-testing-in-qemu) • [Flashing](#-flashing-to-sd-card) • [Roadmap](#-roadmap)

</div>

---

## 📖 Overview

**PranaOS** is an open-source ARM64 Linux distribution designed to bridge the gap between lightweight embedded systems and a full, modern desktop experience. Built on top of **Debian Bookworm (ARM64)**, PranaOS eliminates bloat while keeping the tools, web apps, and games users rely on every day ready out of the box.

Instead of relying on simulated web shells or stripped-down terminals, PranaOS provides a **real, hardware-accelerated Linux desktop environment** powered by `APT`, `Flatpak`, and `AppImage`—all managed effortlessly through **Prana Store**.

---

## ✨ Key Features

* **⚡ Lightweight & Hardware-Accelerated:** Built on Debian Bookworm (ARM64) with full **Mesa OpenGL / Vulkan** GPU acceleration for smooth window transitions, 1080p/4K video playback, and responsive multitasking.
* **🎨 Custom Desktop Experience:** Features a tailored **LightDM** login/lock screen, a clean taskbar, custom icon themes, and an intuitive app launcher engineered for speed and low RAM consumption.
* **🛍️ Prana Store (Built-in App Center):** A native GUI software center that wraps `APT`, `Flatpak` (Flathub), and `AppImage` packages—allowing users to search, install, update, and remove real Linux applications with one click.
* **🌐 Standalone Desktop Web Apps (PWAs):** Pre-configured isolated Chromium app windows (`--app` mode) with native `.desktop` launchers and icons for **Canva**, **Gmail**, **Outlook**, and Google Workspace tools.
* **🎮 Native Gaming Support:** Comes pre-loaded with **OpenJDK 17/21** and **Prism Launcher**, configured with native ARM64 LWJGL libraries so **Minecraft: Java Edition** runs natively without manual driver hacks.
* **📦 Reproducible Image Builder:** Uses a modular `pi-gen` / `debootstrap` build pipeline to compile a clean, bootable `.img` file ready for Raspberry Pi microSD cards or local QEMU emulation.

---

## 🏗️ System Architecture

PranaOS is structured in modular layers so developers can customize the UI, kernel parameters, or pre-installed packages independently:

```text
+-------------------------------------------------------------------+
|                   PranaOS User Interface Layer                    |
|   Custom Lock Screen • Taskbar • App Launcher • Prana Store GUI   |
+-------------------------------------------------------------------+
|                  Applications & Runtime Layer                     |
|   Chromium (Widevine) • Canva / Gmail / Outlook • Prism Launcher  |
+-------------------------------------------------------------------+
|                   Package & Sandbox Management                    |
|        APT (Debian Repos)  •  Flatpak (Flathub)  •  AppImage      |
+-------------------------------------------------------------------+
|                  Display & Graphics Stack                         |
|           LightDM • X11 / Wayland • Mesa 3D (OpenGL/Vulkan)       |
+-------------------------------------------------------------------+
|                  Core OS & Kernel Layer                           |
|       Debian Bookworm (ARM64) • Raspberry Pi Linux Kernel         |
+-------------------------------------------------------------------+
