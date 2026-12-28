#!/usr/bin/env python3
"""
BharatOS Phase 2 OS Builder Validation Suite
Validates shell scripts, Python code, XML configs, .desktop entries, Plymouth/LightDM configs,
and Bharat Store ARM64 package catalog.
"""

import ast
import configparser
import json
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ERRORS = []


def ok(msg):
    print(f"[PASS] {msg}")


def fail(msg):
    ERRORS.append(msg)
    print(f"[FAIL] {msg}")


def validate_shell_scripts():
    scripts = sorted(ROOT.rglob("*.sh"))
    assert scripts, "No .sh scripts found"
    bash_bin = shutil.which("bash")
    # Avoid invoking WSL stub bash if it fails on Windows without a distro
    usable_bash = None
    if bash_bin and "System32" not in bash_bin:
        usable_bash = bash_bin

    for script in scripts:
        raw = script.read_bytes()
        text = raw.decode("utf-8")
        if b"\r\n" in raw:
            # Normalize CRLF -> LF automatically so Linux chroot never fails with /usr/bin/env bash\r
            script.write_bytes(raw.replace(b"\r\n", b"\n"))
            text = script.read_text(encoding="utf-8")

        if not text.startswith("#!/usr/bin/env bash"):
            fail(f"{script.relative_to(ROOT)} missing #!/usr/bin/env bash shebang")
            continue
        if "set -euo pipefail" not in text:
            fail(f"{script.relative_to(ROOT)} missing 'set -euo pipefail'")
            continue
        if usable_bash:
            res = subprocess.run([usable_bash, "-n", str(script)], capture_output=True, text=True, check=False)
            if res.returncode != 0:
                fail(f"bash -n failed for {script.relative_to(ROOT)}: {res.stderr.strip()}")
                continue
        ok(f"Shell script valid (LF, strict mode): {script.relative_to(ROOT)}")


def validate_python_files():
    py_files = sorted(ROOT.rglob("*.py"))
    for pyf in py_files:
        src = pyf.read_text(encoding="utf-8")
        try:
            ast.parse(src, filename=str(pyf))
            compile(src, str(pyf), "exec")
            ok(f"Python syntax valid: {pyf.relative_to(ROOT)}")
        except SyntaxError as exc:
            fail(f"Python syntax error in {pyf.relative_to(ROOT)}: {exc}")


def validate_xml_files():
    xml_files = sorted(
        list((ROOT / "assets").rglob("*.xml"))
        + list((ROOT / "assets").rglob("*.svg"))
        + list((ROOT / "bharat-store").rglob("*.policy"))
    )
    for xf in xml_files:
        try:
            ET.parse(xf)
            ok(f"XML/SVG valid: {xf.relative_to(ROOT)}")
        except ET.ParseError as exc:
            fail(f"XML parse error in {xf.relative_to(ROOT)}: {exc}")


def validate_desktop_entries():
    entries = sorted((ROOT / "assets" / "desktop-entries").glob("*.desktop"))
    required_keys = {"Type", "Name", "Exec", "Icon", "Categories"}
    for entry in entries:
        cp = configparser.ConfigParser(interpolation=None)
        cp.optionxform = str
        cp.read(entry, encoding="utf-8")
        if "Desktop Entry" not in cp:
            fail(f"{entry.name} missing [Desktop Entry] section")
            continue
        missing = required_keys - set(cp["Desktop Entry"].keys())
        if missing:
            fail(f"{entry.name} missing required keys: {sorted(missing)}")
            continue
        ok(f".desktop entry valid: {entry.name}")


def validate_store_catalog():
    catalog_path = ROOT / "bharat-store" / "catalog.json"
    data = json.loads(catalog_path.read_text(encoding="utf-8"))
    required_apps = {
        "chromium", "firefox", "canva", "minecraft", "supertuxkart",
        "retroarch", "steamlink", "libreoffice", "gimp", "vlc", "vscode"
    }
    found_ids = set()
    valid_backends = {"apt", "flatpak", "pi-apps", "pwa"}
    for app in data:
        for k in ("id", "name", "category", "backend", "package", "launch_cmd", "desktop_file", "description"):
            if not app.get(k):
                fail(f"Catalog item {app.get('id')} missing key '{k}'")
        if app.get("backend") not in valid_backends:
            fail(f"Catalog item {app.get('id')} has invalid backend '{app.get('backend')}'")
        found_ids.add(app["id"])

    missing_apps = required_apps - found_ids
    if missing_apps:
        fail(f"Bharat Store catalog missing required apps: {sorted(missing_apps)}")
    else:
        ok(f"Bharat Store catalog valid ({len(data)} ARM64 apps across APT/Flatpak/Pi-Apps/PWA)")


def validate_configs():
    must_exist = [
        "build.sh",
        "README.md",
        "config/bharatos.env",
        "packages/01-base-hw.list",
        "packages/02-desktop-xfce.list",
        "packages/03-apps-java-flatpak.list",
        "scripts/setup-repos.sh",
        "scripts/package-img.sh",
        "scripts/package-iso.sh",
        "scripts/test-qemu.sh",
        "scripts/test-qemu.ps1",
        "pi-gen-stage/config",
        "pi-gen-stage/stage-pranaos/prerun.sh",
        "pi-gen-stage/stage-pranaos/EXPORT_IMAGE",
        "pi-gen-stage/stage-pranaos/01-pranaos/00-run.sh",
        "pi-gen-stage/stage-pranaos/01-pranaos/01-run-chroot.sh",
        "assets/bin/prana-webapp.sh",
        "assets/bin/prana-appimage-run.sh",
        "assets/boot/config.txt",
        "assets/branding/os-release",
        "assets/chromium/bharatos-downloads.json",
        "assets/icons/canva.svg",
        "assets/icons/gmail.svg",
        "assets/icons/outlook.svg",
        "assets/icons/minecraft.svg",
        "assets/icons/bharat-store.svg",
        "assets/plymouth/bharatos/bharatos.plymouth",
        "assets/plymouth/bharatos/bharatos.script",
        "assets/lightdm/lightdm.conf",
        "assets/lightdm/lightdm-gtk-greeter.conf",
        "assets/lightdm/lightdm-webkit2-greeter.conf",
        "assets/lightdm/themes/bharatos/index.html",
        "bharat-store/bharat-store-helper.sh",
        "Dockerfile",
        "build-docker.ps1",
        "build-wsl.sh",
    ]
    for rel in must_exist:
        p = ROOT / rel
        if not p.exists():
            fail(f"Missing required Phase 2 artifact: {rel}")
        else:
            ok(f"Config/asset verified: {rel}")

    os_rel = (ROOT / "assets/branding/os-release").read_text(encoding="utf-8")
    if ('NAME="PranaOS"' not in os_rel and 'NAME="BharatOS"' not in os_rel) or "Made in India" not in os_rel:
        fail("assets/branding/os-release missing PranaOS branding")
    else:
        ok("/etc/os-release PranaOS branding verified")

    cfg_txt = (ROOT / "assets/boot/config.txt").read_text(encoding="utf-8")
    if "arm_64bit=1" not in cfg_txt or "dtoverlay=vc4-kms-v3d" not in cfg_txt:
        fail("assets/boot/config.txt missing ARM64 or Mesa V3D KMS overlay")
    else:
        ok("Raspberry Pi 4/5 ARM64 + Mesa/V3D config.txt verified")

    # Ensure non-Windows config files use LF endings
    for rel in ("config/bharatos.env", "assets/boot/config.txt", "assets/branding/os-release"):
        p = ROOT / rel
        raw = p.read_bytes()
        if b"\r\n" in raw:
            p.write_bytes(raw.replace(b"\r\n", b"\n"))


def main():
    print("=== BharatOS Phase 2 OS Builder Validation ===")
    validate_shell_scripts()
    validate_python_files()
    validate_xml_files()
    validate_desktop_entries()
    validate_store_catalog()
    validate_configs()

    if ERRORS:
        print(f"\nVALIDATION FAILED with {len(ERRORS)} error(s):")
        for e in ERRORS:
            print(f"  - {e}")
        return 1

    print("\nALL_PHASE2_VALIDATIONS_PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
