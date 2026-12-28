#!/usr/bin/env python3
"""
Bharat Store (PranaOS) — Production Native GTK3 Frontend over APT, Flatpak (Flathub ARM64), and Chromium PWAs.
Features:
  - Curated ARM64 catalog + Live APT (`apt-cache search`) and Flatpak (`flatpak search`) discovery
  - Real Install / Remove / Launch / Update All (`apt-get upgrade` + `flatpak update`)
  - Built-in Web App (PWA) Creator generating isolated Chromium `--app=...` desktop launchers
  - Streaming command output log panel inside the GUI
  - Full CLI mode (--list, --search, --install, --uninstall, --update-all, --install-webapp)
"""

import argparse
import json
import os
import shlex
import shutil
import subprocess
import sys
import threading
from pathlib import Path

CATALOG_PATHS = [
    Path("/usr/share/bharat-store/catalog.json"),
    Path(__file__).resolve().parent / "catalog.json",
]
HELPER_BIN = "/usr/libexec/bharat-store-helper"


def load_catalog():
    for path in CATALOG_PATHS:
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
    raise FileNotFoundError("Bharat Store catalog.json not found")


def is_installed(app):
    backend = app["backend"]
    pkg = app["package"]
    if backend == "apt":
        res = subprocess.run(
            ["dpkg-query", "-W", "-f=${Status}", pkg],
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            check=False,
        )
        return "install ok installed" in res.stdout
    if backend == "flatpak":
        res = subprocess.run(
            ["flatpak", "info", pkg],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
        return res.returncode == 0
    if backend == "pwa":
        return Path(app["desktop_file"]).exists() or (Path.home() / "Desktop" / Path(app["desktop_file"]).name).exists()
    return False


def sync_desktop_shortcut(app, install=True):
    desktop_dir = Path.home() / "Desktop"
    desktop_dir.mkdir(parents=True, exist_ok=True)
    src = Path(app["desktop_file"])
    dst = desktop_dir / src.name
    if install and src.exists():
        shutil.copy2(src, dst)
        os.chmod(dst, 0o755)
    elif not install and dst.exists():
        dst.unlink()


def install_custom_webapp(name, url):
    clean_url = url.strip()
    if not clean_url.startswith(("http://", "https://")):
        clean_url = "https://" + clean_url
    slug = "".join(ch if ch.isalnum() else "-" for ch in name.lower()).strip("-") or "webapp"
    wm_class = "".join(ch for ch in name.title() if ch.isalnum()) + "PWA"
    desktop_content = (
        "[Desktop Entry]\n"
        "Version=1.0\n"
        "Type=Application\n"
        f"Name={name}\n"
        f"Comment={name} Standalone Web App on PranaOS\n"
        f"Exec=/usr/local/bin/prana-webapp {slug} {clean_url} {wm_class}\n"
        "Icon=web-browser\n"
        "Terminal=false\n"
        "Categories=Network;WebBrowser;\n"
        f"StartupWMClass={wm_class}\n"
        "StartupNotify=true\n"
    )
    apps_dir = Path.home() / ".local" / "share" / "applications"
    desktop_dir = Path.home() / "Desktop"
    apps_dir.mkdir(parents=True, exist_ok=True)
    desktop_dir.mkdir(parents=True, exist_ok=True)
    app_file = apps_dir / f"prana-pwa-{slug}.desktop"
    desk_file = desktop_dir / f"prana-pwa-{slug}.desktop"
    app_file.write_text(desktop_content, encoding="utf-8")
    desk_file.write_text(desktop_content, encoding="utf-8")
    os.chmod(app_file, 0o755)
    os.chmod(desk_file, 0o755)
    return True, f"Installed isolated web app '{name}' ({clean_url}) to Applications & Desktop."


def search_repositories(query, limit=12):
    """Live search across real APT and Flatpak Flathub repositories."""
    found = []
    if not query.strip():
        return found

    if shutil.which("apt-cache"):
        res = subprocess.run(
            ["apt-cache", "search", query],
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            check=False,
        )
        for line in res.stdout.splitlines()[:limit]:
            if " - " in line:
                pkg, desc = line.split(" - ", 1)
                pkg = pkg.strip()
                found.append(
                    {
                        "id": f"apt-{pkg}",
                        "name": pkg,
                        "category": "APT Repository",
                        "backend": "apt",
                        "package": pkg,
                        "launch_cmd": pkg,
                        "desktop_file": f"/usr/share/applications/{pkg}.desktop",
                        "description": desc.strip(),
                    }
                )

    if shutil.which("flatpak"):
        res = subprocess.run(
            ["flatpak", "search", "--columns=name,application,description", query],
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            check=False,
        )
        for line in res.stdout.splitlines()[:limit]:
            parts = line.split("\t")
            if len(parts) >= 2 and "." in parts[1]:
                name, app_id = parts[0].strip(), parts[1].strip()
                desc = parts[2].strip() if len(parts) > 2 else "Flathub ARM64 Flatpak application"
                found.append(
                    {
                        "id": f"fp-{app_id}",
                        "name": name,
                        "category": "Flathub ARM64",
                        "backend": "flatpak",
                        "package": app_id,
                        "launch_cmd": f"flatpak run {app_id}",
                        "desktop_file": f"/var/lib/flatpak/exports/share/applications/{app_id}.desktop",
                        "description": desc,
                    }
                )
    return found


def build_package_command(app, action):
    backend = app["backend"]
    pkg = app["package"]
    if backend == "apt":
        op = "install" if action == "install" else "remove"
        if Path(HELPER_BIN).exists():
            return ["pkexec", HELPER_BIN, op, pkg]
        return ["pkexec", "apt-get", op, "-y", pkg]
    if backend == "flatpak":
        if action == "install":
            return ["flatpak", "install", "-y", "--noninteractive", "flathub", pkg]
        return ["flatpak", "uninstall", "-y", "--noninteractive", pkg]
    return None


def run_streaming(cmd, log_cb=None):
    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    lines = []
    assert proc.stdout is not None
    for line in proc.stdout:
        lines.append(line)
        if log_cb:
            log_cb(line)
    proc.wait()
    return proc.returncode == 0, "".join(lines)


def perform_action(app, action, log_cb=None):
    if app["backend"] == "pwa":
        src = Path(app["desktop_file"])
        if action == "install" and not src.exists():
            return install_custom_webapp(app["name"], app.get("url", "https://pranaos.in"))
        sync_desktop_shortcut(app, install=(action == "install"))
        return True, f"{app['name']} shortcut updated."

    cmd = build_package_command(app, action)
    if not cmd:
        return False, f"Unsupported backend: {app['backend']}"
    if log_cb:
        log_cb(f"$ {' '.join(cmd)}\n")
    ok, out = run_streaming(cmd, log_cb=log_cb)
    if ok:
        sync_desktop_shortcut(app, install=(action == "install"))
        return True, f"Completed {action} for {app['name']}."
    return False, out or f"Command failed for {app['name']}"


def update_all_packages(log_cb=None):
    apt_cmd = ["pkexec", HELPER_BIN, "upgrade"] if Path(HELPER_BIN).exists() else ["pkexec", "apt-get", "upgrade", "-y"]
    if log_cb:
        log_cb(f"$ {' '.join(apt_cmd)}\n")
    ok1, _ = run_streaming(apt_cmd, log_cb=log_cb)
    ok2 = True
    if shutil.which("flatpak"):
        fp_cmd = ["flatpak", "update", "-y", "--noninteractive"]
        if log_cb:
            log_cb(f"$ {' '.join(fp_cmd)}\n")
        ok2, _ = run_streaming(fp_cmd, log_cb=log_cb)
    return ok1 and ok2, "System APT & Flatpak updates finished." if (ok1 and ok2) else "Update completed with warnings."


def launch_app(app):
    parts = shlex.split(app["launch_cmd"])
    subprocess.Popen(parts, start_new_session=True)


def run_gui(catalog):
    import gi

    gi.require_version("Gtk", "3.0")
    from gi.repository import GLib, Gtk

    class BharatStoreWindow(Gtk.Window):
        def __init__(self):
            super().__init__(title="Bharat Store — PranaOS Native App Store (APT + Flatpak + PWA)")
            self.set_default_size(980, 660)
            self.set_border_width(12)
            self.catalog = catalog
            self.live_results = []
            self.active_category = "Featured"

            root = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
            self.add(root)

            # Header Toolbar
            header = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
            title = Gtk.Label(xalign=0)
            title.set_markup("<b><big>Bharat Store</big></b>  <small>PranaOS ARM64 • APT + Flathub + Isolated Web Apps</small>")
            header.pack_start(title, True, True, 0)

            self.search_entry = Gtk.SearchEntry()
            self.search_entry.set_placeholder_text("Search catalog or press Enter for live APT/Flathub...")
            self.search_entry.set_width_chars(32)
            self.search_entry.connect("search-changed", lambda _: self.refresh_list())
            self.search_entry.connect("activate", self.on_live_repo_search)
            header.pack_start(self.search_entry, False, False, 0)

            pwa_btn = Gtk.Button(label="+ Web App")
            pwa_btn.connect("clicked", self.on_create_webapp_dialog)
            header.pack_start(pwa_btn, False, False, 0)

            upd_btn = Gtk.Button(label="Update All")
            upd_btn.connect("clicked", self.on_update_all)
            header.pack_start(upd_btn, False, False, 0)
            root.pack_start(header, False, False, 0)

            # Main Content Split
            body = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
            root.pack_start(body, True, True, 0)

            sidebar = Gtk.ListBox()
            sidebar.set_size_request(195, -1)
            for cat in [
                "Featured",
                "Browsers & Productivity",
                "Design & Creativity",
                "Games",
                "Developer Tools",
                "Installed",
                "Live Repo Search",
            ]:
                row = Gtk.ListBoxRow()
                lbl = Gtk.Label(label=cat, xalign=0)
                lbl.set_margin_top(8)
                lbl.set_margin_bottom(8)
                lbl.set_margin_start(10)
                row.add(lbl)
                row.cat_name = cat
                sidebar.add(row)
            sidebar.connect("row-selected", self.on_category_selected)
            body.pack_start(sidebar, False, False, 0)

            scrolled = Gtk.ScrolledWindow()
            scrolled.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)
            self.cards_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
            scrolled.add(self.cards_box)
            body.pack_start(scrolled, True, True, 0)

            # Streaming APT/Flatpak Output Log
            log_exp = Gtk.Expander(label="Package Manager Output Log (APT / Flatpak)")
            log_scroll = Gtk.ScrolledWindow()
            log_scroll.set_min_content_height(110)
            self.log_view = Gtk.TextView()
            self.log_view.set_editable(False)
            self.log_view.set_monospace(True)
            log_scroll.add(self.log_view)
            log_exp.add(log_scroll)
            root.pack_end(log_exp, False, False, 0)

            self.status_bar = Gtk.Label(label="Ready — APT + Flathub ARM64 + AppImage enabled", xalign=0)
            root.pack_end(self.status_bar, False, False, 0)

            self.refresh_list()

        def append_log(self, text):
            buf = self.log_view.get_buffer()
            buf.insert(buf.get_end_iter(), text)
            return False

        def on_category_selected(self, _box, row):
            if row:
                self.active_category = row.cat_name
                self.refresh_list()

        def on_live_repo_search(self, _entry):
            q = self.search_entry.get_text().strip()
            if not q:
                return
            self.status_bar.set_text(f"Searching live APT & Flathub repos for '{q}'...")
            self.active_category = "Live Repo Search"

            def worker():
                results = search_repositories(q)
                GLib.idle_add(self._set_live_results, q, results)

            threading.Thread(target=worker, daemon=True).start()

        def _set_live_results(self, q, results):
            self.live_results = results
            self.status_bar.set_text(f"Found {len(results)} packages in APT & Flathub for '{q}'")
            self.refresh_list()
            return False

        def on_create_webapp_dialog(self, _btn):
            dialog = Gtk.Dialog(title="Install Any Website as Desktop App", transient_for=self, flags=0)
            dialog.add_buttons(Gtk.STOCK_CANCEL, Gtk.ResponseType.CANCEL, Gtk.STOCK_OK, Gtk.ResponseType.OK)
            box = dialog.get_content_area()
            box.set_spacing(8)
            box.set_border_width(12)
            name_ent = Gtk.Entry()
            name_ent.set_placeholder_text("App Name (e.g. Canva, Gmail, Outlook, Spotify)")
            url_ent = Gtk.Entry()
            url_ent.set_placeholder_text("URL (e.g. https://outlook.live.com)")
            box.add(Gtk.Label(label="Application Name:", xalign=0))
            box.add(name_ent)
            box.add(Gtk.Label(label="Website URL:", xalign=0))
            box.add(url_ent)
            dialog.show_all()
            if dialog.run() == Gtk.ResponseType.OK:
                name = name_ent.get_text().strip()
                url = url_ent.get_text().strip()
                if name and url:
                    ok, msg = install_custom_webapp(name, url)
                    self.status_bar.set_text(msg)
                    self.append_log(msg + "\n")
            dialog.destroy()

        def on_update_all(self, _btn):
            self.status_bar.set_text("Updating APT & Flatpak packages...")

            def worker():
                ok, msg = update_all_packages(log_cb=lambda line: GLib.idle_add(self.append_log, line))
                GLib.idle_add(self.on_action_done, ok, msg)

            threading.Thread(target=worker, daemon=True).start()

        def refresh_list(self):
            for child in self.cards_box.get_children():
                self.cards_box.remove(child)

            source_list = self.live_results if self.active_category == "Live Repo Search" else self.catalog
            query = self.search_entry.get_text().strip().lower()

            for app in source_list:
                installed = is_installed(app)
                if self.active_category != "Live Repo Search":
                    if query and query not in (app["name"] + app["description"] + app["package"]).lower():
                        continue
                    if self.active_category == "Installed" and not installed:
                        continue
                    if self.active_category not in ("Featured", "Installed") and app["category"] != self.active_category:
                        continue

                card = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
                card.set_margin_top(4)
                card.set_margin_bottom(4)
                info = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=3)
                name_lbl = Gtk.Label(xalign=0)
                name_lbl.set_markup(
                    f"<b>{GLib.markup_escape_text(app['name'])}</b>  "
                    f"<small>[{app['backend'].upper()} • {GLib.markup_escape_text(app['package'])}]</small>"
                )
                desc_lbl = Gtk.Label(label=app["description"], xalign=0)
                desc_lbl.set_line_wrap(True)
                info.pack_start(name_lbl, False, False, 0)
                info.pack_start(desc_lbl, False, False, 0)
                card.pack_start(info, True, True, 0)

                btn_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=6)
                if installed:
                    launch_btn = Gtk.Button(label="Launch")
                    launch_btn.connect("clicked", lambda _, a=app: launch_app(a))
                    remove_btn = Gtk.Button(label="Remove")
                    remove_btn.connect("clicked", lambda _, a=app: self.run_async_action(a, "uninstall"))
                    btn_box.pack_start(launch_btn, False, False, 0)
                    btn_box.pack_start(remove_btn, False, False, 0)
                else:
                    install_btn = Gtk.Button(label="Install")
                    install_btn.connect("clicked", lambda _, a=app: self.run_async_action(a, "install"))
                    btn_box.pack_start(install_btn, False, False, 0)

                card.pack_end(btn_box, False, False, 0)
                self.cards_box.pack_start(card, False, False, 0)

            self.cards_box.show_all()

        def run_async_action(self, app, action):
            self.status_bar.set_text(f"Running {action} for {app['name']}...")

            def worker():
                ok, msg = perform_action(app, action, log_cb=lambda line: GLib.idle_add(self.append_log, line))
                GLib.idle_add(self.on_action_done, ok, msg)

            threading.Thread(target=worker, daemon=True).start()

        def on_action_done(self, ok, msg):
            prefix = "Done: " if ok else "Error: "
            self.status_bar.set_text(prefix + msg.splitlines()[-1])
            self.refresh_list()
            return False

    win = BharatStoreWindow()
    win.connect("destroy", Gtk.main_quit)
    win.show_all()
    Gtk.main()


def main():
    parser = argparse.ArgumentParser(description="Bharat Store — Real APT + Flatpak + PWA Manager for PranaOS")
    parser.add_argument("--list", action="store_true", help="List curated catalog apps and install status")
    parser.add_argument("--search", metavar="QUERY", help="Live search APT & Flathub repositories")
    parser.add_argument("--install", metavar="APP_ID", help="Install an app from catalog by ID")
    parser.add_argument("--uninstall", metavar="APP_ID", help="Uninstall an app by ID")
    parser.add_argument("--update-all", action="store_true", help="Upgrade all APT & Flatpak packages")
    parser.add_argument("--install-webapp", nargs=2, metavar=("NAME", "URL"), help="Create isolated Chromium web app launcher")
    args = parser.parse_args()

    if args.install_webapp:
        ok, msg = install_custom_webapp(args.install_webapp[0], args.install_webapp[1])
        print(msg)
        return 0 if ok else 1

    if args.update_all:
        ok, msg = update_all_packages(log_cb=sys.stdout.write)
        print(msg)
        return 0 if ok else 1

    if args.search:
        for item in search_repositories(args.search):
            print(f"[{item['backend'].upper():7}] {item['package']:32} {item['description']}")
        return 0

    catalog = load_catalog()
    by_id = {item["id"]: item for item in catalog}

    if args.list:
        for app in catalog:
            status = "installed" if is_installed(app) else "available"
            print(f"[{status:9}] {app['id']:14} {app['name']} ({app['backend']}:{app['package']})")
        return 0

    if args.install:
        app = by_id.get(args.install)
        if not app:
            print(f"Unknown app ID: {args.install}", file=sys.stderr)
            return 1
        ok, msg = perform_action(app, "install", log_cb=sys.stdout.write)
        print(msg)
        return 0 if ok else 1

    if args.uninstall:
        app = by_id.get(args.uninstall)
        if not app:
            print(f"Unknown app ID: {args.uninstall}", file=sys.stderr)
            return 1
        ok, msg = perform_action(app, "uninstall", log_cb=sys.stdout.write)
        print(msg)
        return 0 if ok else 1

    run_gui(catalog)
    return 0


if __name__ == "__main__":
    sys.exit(main())
