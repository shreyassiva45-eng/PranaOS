#!/usr/bin/env python3
"""
BharatOS 11-Page First-Time User Setup Wizard (Windows-11-style OOBE for Raspberry Pi ARM64)
Pages:
  1. Country or Region (default: India -> Asia/Kolkata IST)
  2. Keyboard & Language Layout
  3. Connect to Wi-Fi Network (nmcli scan)
  4. License Agreement
  5. Name Your Device (hostname)
  6. Enter Your Email Account
  7. User Profile Name
  8. Create Password & Quick PIN
  9. Privacy & DRM Settings
 10. Customize Starter Apps (Outlook, VS Code, VLC, etc.)
 11. Summary & Apply Configuration
"""

import json
import subprocess
import sys
from pathlib import Path

OOBE_MARKER = Path("/var/lib/bharatos/oobe-done")
PROFILE_FILE = Path("/var/lib/bharatos/user-profile.json")

COUNTRIES = [
    ("India", "Asia/Kolkata"),
    ("Australia", "Australia/Sydney"),
    ("Canada", "America/Toronto"),
    ("Germany", "Europe/Berlin"),
    ("Japan", "Asia/Tokyo"),
    ("Nepal", "Asia/Kathmandu"),
    ("Singapore", "Asia/Singapore"),
    ("Sri Lanka", "Asia/Colombo"),
    ("United Arab Emirates", "Asia/Dubai"),
    ("United Kingdom", "Europe/London"),
    ("United States", "America/New_York"),
]

LANGUAGES = [
    ("English (India)", "en_IN.UTF-8"),
    ("Hindi (Devanagari)", "hi_IN.UTF-8"),
    ("Tamil (India)", "ta_IN.UTF-8"),
    ("Marathi (India)", "mr_IN.UTF-8"),
    ("English (United States)", "en_US.UTF-8"),
]


def scan_wifi_networks():
    try:
        res = subprocess.run(
            ["nmcli", "-t", "-f", "SSID,SIGNAL,SECURITY", "dev", "wifi", "list"],
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=5,
            check=False,
        )
        nets = []
        for line in res.stdout.splitlines():
            parts = line.split(":")
            if parts and parts[0].strip():
                nets.append((parts[0].strip(), parts[1] if len(parts) > 1 else "80", parts[2] if len(parts) > 2 else "WPA2"))
        return nets or [("Local Ethernet / Wi-Fi", "100", "Connected")]
    except Exception:
        return [("Local Ethernet / Wi-Fi", "100", "Connected")]


def apply_system_config(cfg):
    subprocess.run(["pkexec", "timedatectl", "set-timezone", cfg["timezone"]], check=False)
    subprocess.run(["pkexec", "localectl", "set-locale", f"LANG={cfg['locale']}"], check=False)
    if cfg.get("device_name"):
        subprocess.run(["pkexec", "hostnamectl", "set-hostname", cfg["device_name"]], check=False)
    if cfg.get("full_name"):
        subprocess.run(["pkexec", "chfn", "-f", cfg["full_name"], "bharat"], check=False)
    if cfg.get("password"):
        proc = subprocess.Popen(["pkexec", "chpasswd"], stdin=subprocess.PIPE, text=True)
        proc.communicate(f"bharat:{cfg['password']}\n")
    OOBE_MARKER.parent.mkdir(parents=True, exist_ok=True)
    PROFILE_FILE.write_text(json.dumps({k: v for k, v in cfg.items() if k not in ("password", "pin")}, indent=2), encoding="utf-8")
    OOBE_MARKER.write_text("completed=true\n", encoding="utf-8")


def run_gui():
    import gi

    gi.require_version("Gtk", "3.0")
    from gi.repository import Gtk

    class BharatOOBEWindow(Gtk.Window):
        TOTAL_PAGES = 11

        def __init__(self):
            super().__init__(title="BharatOS — First-Time User Setup (11 Steps)")
            self.set_default_size(820, 520)
            self.set_position(Gtk.WindowPosition.CENTER)
            self.set_border_width(24)

            self.step = 0
            self.cfg = {
                "country": "India",
                "timezone": "Asia/Kolkata",
                "locale": "en_IN.UTF-8",
                "wifi": "",
                "device_name": "bharatos-rpi5",
                "email": "",
                "full_name": "Aarav Sharma",
                "password": "",
                "pin": "",
                "privacy": {"auto_ist": True, "widevine": True, "diagnostics": False},
                "starter_apps": ["outlook"],
            }

            self.root_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=14)
            self.add(self.root_box)

            self.step_badge = Gtk.Label(xalign=1)
            self.root_box.pack_start(self.step_badge, False, False, 0)

            self.heading = Gtk.Label(xalign=0)
            self.root_box.pack_start(self.heading, False, False, 0)

            self.content_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
            self.root_box.pack_start(self.content_box, True, True, 0)

            footer = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
            self.back_btn = Gtk.Button(label="Back")
            self.back_btn.connect("clicked", self.on_back)
            self.next_btn = Gtk.Button(label="Yes")
            self.next_btn.connect("clicked", self.on_next)
            footer.pack_start(self.back_btn, False, False, 0)
            footer.pack_end(self.next_btn, False, False, 0)
            self.root_box.pack_end(footer, False, False, 0)

            self.active_entries = {}
            self.render_step()

        def clear_content(self):
            self.active_entries = {}
            for child in self.content_box.get_children():
                self.content_box.remove(child)

        def capture_inputs(self):
            for key, widget in self.active_entries.items():
                if isinstance(widget, Gtk.Entry):
                    self.cfg[key] = widget.get_text().strip()

        def render_step(self):
            self.clear_content()
            self.step_badge.set_markup(f"<small><b>Page {self.step + 1} of {self.TOTAL_PAGES}</b></small>")
            self.back_btn.set_sensitive(self.step > 0)
            self.next_btn.set_label("Next")

            if self.step == 0:
                self.heading.set_markup("<b><xx-large>Is this the right country or region?</xx-large></b>")
                self.next_btn.set_label("Yes")
                sc = Gtk.ScrolledWindow()
                lb = Gtk.ListBox()
                for country, tz in COUNTRIES:
                    row = Gtk.ListBoxRow()
                    row.add(Gtk.Label(label=f"  {country} ({tz})", xalign=0))
                    row.data = (country, tz)
                    lb.add(row)
                    if country == self.cfg["country"]:
                        lb.select_row(row)
                lb.connect("row-selected", lambda _b, r: self._set_country(r))
                sc.add(lb)
                self.content_box.pack_start(sc, True, True, 0)
            elif self.step == 1:
                self.heading.set_markup("<b><xx-large>Is this the right keyboard &amp; language?</xx-large></b>")
                self.next_btn.set_label("Yes")
                lb = Gtk.ListBox()
                for label, code in LANGUAGES:
                    row = Gtk.ListBoxRow()
                    row.add(Gtk.Label(label=f"  {label} ({code})", xalign=0))
                    row.locale = code
                    lb.add(row)
                    if code == self.cfg["locale"]:
                        lb.select_row(row)
                lb.connect("row-selected", lambda _b, r: self._set_locale(r))
                self.content_box.pack_start(lb, True, True, 0)
            elif self.step == 2:
                self.heading.set_markup("<b><xx-large>Let's connect you to Wi-Fi</xx-large></b>")
                lb = Gtk.ListBox()
                for ssid, sig, sec in scan_wifi_networks():
                    row = Gtk.ListBoxRow()
                    row.add(Gtk.Label(label=f"  {ssid}  ({sig}% • {sec})", xalign=0))
                    row.ssid = ssid
                    lb.add(row)
                lb.connect("row-selected", lambda _b, r: self._set_wifi(r))
                self.content_box.pack_start(lb, True, True, 0)
            elif self.step == 3:
                self.heading.set_markup("<b><xx-large>BharatOS License Agreement</xx-large></b>")
                self.next_btn.set_label("Accept")
                lbl = Gtk.Label(
                    label="BharatOS 1.0 (Swaraj) is built with Debian ARM64, Raspberry Pi OS kernels, Mesa V3D, PipeWire, and open-source licenses. All downloads and personal files remain stored in your local internal storage (~/Downloads).",
                    xalign=0,
                )
                lbl.set_line_wrap(True)
                self.content_box.pack_start(lbl, True, True, 0)
            elif self.step == 4:
                self.heading.set_markup("<b><xx-large>Name your BharatOS device</xx-large></b>")
                ent = Gtk.Entry()
                ent.set_text(self.cfg["device_name"])
                self.active_entries["device_name"] = ent
                self.content_box.pack_start(Gtk.Label(label="Hostname:", xalign=0), False, False, 0)
                self.content_box.pack_start(ent, False, False, 0)
            elif self.step == 5:
                self.heading.set_markup("<b><xx-large>Enter your email address</xx-large></b>")
                ent = Gtk.Entry()
                ent.set_placeholder_text("e.g. aarav.sharma@outlook.com")
                ent.set_text(self.cfg["email"])
                self.active_entries["email"] = ent
                self.content_box.pack_start(Gtk.Label(label="Email (Outlook / Gmail / BharatOS ID):", xalign=0), False, False, 0)
                self.content_box.pack_start(ent, False, False, 0)
            elif self.step == 6:
                self.heading.set_markup("<b><xx-large>Who's going to use this device?</xx-large></b>")
                ent = Gtk.Entry()
                ent.set_text(self.cfg["full_name"])
                self.active_entries["full_name"] = ent
                self.content_box.pack_start(Gtk.Label(label="Full Name:", xalign=0), False, False, 0)
                self.content_box.pack_start(ent, False, False, 0)
            elif self.step == 7:
                self.heading.set_markup("<b><xx-large>Create your password &amp; PIN</xx-large></b>")
                p_ent = Gtk.Entry()
                p_ent.set_visibility(False)
                p_ent.set_placeholder_text("Lock Screen Password")
                pin_ent = Gtk.Entry()
                pin_ent.set_visibility(False)
                pin_ent.set_placeholder_text("Optional Quick PIN")
                self.active_entries["password"] = p_ent
                self.active_entries["pin"] = pin_ent
                self.content_box.pack_start(Gtk.Label(label="Password:", xalign=0), False, False, 0)
                self.content_box.pack_start(p_ent, False, False, 0)
                self.content_box.pack_start(Gtk.Label(label="Quick PIN:", xalign=0), False, False, 0)
                self.content_box.pack_start(pin_ent, False, False, 0)
            elif self.step == 8:
                self.heading.set_markup("<b><xx-large>Choose privacy settings</xx-large></b>")
                self.next_btn.set_label("Accept")
                for key, label in [
                    ("auto_ist", "Sync clock automatically with IST (Asia/Kolkata)"),
                    ("widevine", "Enable Widevine DRM for Chromium streaming"),
                    ("diagnostics", "Send optional anonymous crash reports"),
                ]:
                    cb = Gtk.CheckButton(label=label)
                    cb.set_active(self.cfg["privacy"][key])
                    cb.connect("toggled", lambda w, k=key: self.cfg["privacy"].__setitem__(k, w.get_active()))
                    self.content_box.pack_start(cb, False, False, 0)
            elif self.step == 9:
                self.heading.set_markup("<b><xx-large>Choose starter apps to add</xx-large></b>")
                for app_id, label in [("outlook", "Microsoft Outlook (Web App)"), ("vlc", "VLC Media Player"), ("vscode", "VS Code (ARM64)")]:
                    cb = Gtk.CheckButton(label=label)
                    cb.set_active(app_id in self.cfg["starter_apps"])
                    cb.connect("toggled", lambda w, aid=app_id: self._toggle_app(aid, w.get_active()))
                    self.content_box.pack_start(cb, False, False, 0)
            else:
                self.heading.set_markup("<b><xx-large>Your BharatOS PC is ready!</xx-large></b>")
                self.next_btn.set_label("Finish Setup")
                summary = (
                    f"Region: {self.cfg['country']} ({self.cfg['timezone']})\n"
                    f"Locale: {self.cfg['locale']}\n"
                    f"Device: {self.cfg['device_name']}\n"
                    f"User: {self.cfg['full_name']} ({self.cfg['email'] or 'Local Account'})\n"
                    f"Internal Downloads Folder: ~/Downloads"
                )
                self.content_box.pack_start(Gtk.Label(label=summary, xalign=0), True, True, 0)

            self.content_box.show_all()

        def _set_country(self, row):
            if row:
                self.cfg["country"], self.cfg["timezone"] = row.data

        def _set_locale(self, row):
            if row:
                self.cfg["locale"] = row.locale

        def _set_wifi(self, row):
            if row:
                self.cfg["wifi"] = row.ssid

        def _toggle_app(self, app_id, active):
            if active and app_id not in self.cfg["starter_apps"]:
                self.cfg["starter_apps"].append(app_id)
            elif not active and app_id in self.cfg["starter_apps"]:
                self.cfg["starter_apps"].remove(app_id)

        def on_back(self, _btn):
            self.capture_inputs()
            if self.step > 0:
                self.step -= 1
                self.render_step()

        def on_next(self, _btn):
            self.capture_inputs()
            if self.step < self.TOTAL_PAGES - 1:
                self.step += 1
                self.render_step()
            else:
                apply_system_config(self.cfg)
                Gtk.main_quit()

    win = BharatOOBEWindow()
    win.connect("destroy", Gtk.main_quit)
    win.show_all()
    Gtk.main()


if __name__ == "__main__":
    if OOBE_MARKER.exists():
        sys.exit(0)
    run_gui()
