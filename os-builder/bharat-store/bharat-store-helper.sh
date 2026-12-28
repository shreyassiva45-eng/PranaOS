#!/usr/bin/env bash
set -euo pipefail

# Privileged PolicyKit helper for Bharat Store (strictly scoped to APT package operations)
ACTION="${1:?Usage: bharat-store-helper <install|remove|upgrade> [package]}"
PKG="${2:-}"

export DEBIAN_FRONTEND=noninteractive

case "${ACTION}" in
  install)
    [[ -n "${PKG}" && "${PKG}" =~ ^[a-z0-9][a-z0-9+.-]+$ ]] || { echo "Invalid package name" >&2; exit 2; }
    apt-get update
    apt-get install -y "${PKG}"
    ;;
  remove)
    [[ -n "${PKG}" && "${PKG}" =~ ^[a-z0-9][a-z0-9+.-]+$ ]] || { echo "Invalid package name" >&2; exit 2; }
    apt-get remove -y "${PKG}"
    apt-get autoremove -y
    ;;
  upgrade)
    apt-get update
    apt-get upgrade -y
    ;;
  *)
    echo "Unsupported action: ${ACTION}" >&2
    exit 2
    ;;
esac
