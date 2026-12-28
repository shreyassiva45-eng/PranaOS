'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const mailEngine = require('./mail-engine');

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const DOWNLOADS_DIR = path.join(DATA_DIR, 'downloads');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

const APP_CATALOG = [
  {
    id: 'chromium',
    name: 'Chromium Browser',
    shortName: 'Chromium',
    category: 'Browsers & Productivity',
    featured: true,
    rating: 4.9,
    size: '142 MB',
    version: '132.0 (ARM64 + Widevine)',
    publisher: 'The Chromium Authors',
    source: 'APT',
    description: 'Fast, secure open-source web browser compiled for Raspberry Pi ARM64 with Widevine DRM playback.',
    core: true,
    defaultInstalled: true,
    defaultPinned: true,
    defaultDesktop: false
  },
  {
    id: 'canva',
    name: 'Canva',
    shortName: 'Canva',
    category: 'Design & Creativity',
    featured: true,
    rating: 4.8,
    size: '18 MB',
    version: 'Desktop PWA',
    publisher: 'Canva Pty Ltd',
    source: 'Web App (PWA)',
    description: 'Create posters, presentations, social graphics, and Indian festival cards right from your PranaOS desktop.',
    core: false,
    defaultInstalled: true,
    defaultPinned: true,
    defaultDesktop: true
  },
  {
    id: 'minecraft',
    name: 'Minecraft: Java Edition',
    shortName: 'Minecraft',
    category: 'Games',
    featured: true,
    rating: 4.9,
    size: '485 MB',
    version: '1.21.4 (Prism + ARM64 LWJGL)',
    publisher: 'Mojang / Prism Launcher',
    source: 'Pi-Apps + Flatpak',
    description: 'Full Minecraft Java Edition powered by Prism Launcher, OpenJDK 21, and Mesa V3D ARM64 GPU acceleration.',
    core: false,
    defaultInstalled: true,
    defaultPinned: true,
    defaultDesktop: true
  },
  {
    id: 'vscode',
    name: 'VS Code',
    shortName: 'VS Code',
    category: 'Developer Tools',
    featured: true,
    rating: 4.9,
    size: '112 MB',
    version: '1.96 ARM64',
    publisher: 'Microsoft',
    source: 'APT',
    description: 'Lightweight yet powerful source code editor with built-in Git, debugging, and ARM64 extensions support.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'supertuxkart',
    name: 'SuperTuxKart',
    shortName: 'SuperTuxKart',
    category: 'Games',
    featured: true,
    rating: 4.7,
    size: '610 MB',
    version: '1.4 ARM64',
    publisher: 'STK Team',
    source: 'APT',
    description: 'Exciting 3D open-source arcade kart racing game with Vulkan/OpenGL acceleration on Raspberry Pi 4 & 5.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'libreoffice',
    name: 'LibreOffice Suite',
    shortName: 'LibreOffice',
    category: 'Browsers & Productivity',
    featured: false,
    rating: 4.7,
    size: '340 MB',
    version: '24.8 ARM64',
    publisher: 'The Document Foundation',
    source: 'APT',
    description: 'Complete office suite with Writer, Calc, and Impress, supporting Hindi & Indian regional language fonts.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'gimp',
    name: 'GIMP Image Editor',
    shortName: 'GIMP',
    category: 'Design & Creativity',
    featured: false,
    rating: 4.6,
    size: '165 MB',
    version: '2.10.38',
    publisher: 'GNOME / GIMP Team',
    source: 'Flatpak (Flathub)',
    description: 'Professional open-source photo retouching, image composition, and graphic authoring studio.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'firefox',
    name: 'Mozilla Firefox',
    shortName: 'Firefox',
    category: 'Browsers & Productivity',
    featured: false,
    rating: 4.8,
    size: '128 MB',
    version: '134.0 ESR',
    publisher: 'Mozilla Foundation',
    source: 'APT',
    description: 'Privacy-first web browser with hardware-accelerated rendering and built-in tracker protection.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'vlc',
    name: 'VLC Media Player',
    shortName: 'VLC',
    category: 'Design & Creativity',
    featured: false,
    rating: 4.9,
    size: '78 MB',
    version: '3.0.21',
    publisher: 'VideoLAN',
    source: 'APT',
    description: 'Plays almost every audio and video format smoothly with Raspberry Pi V4L2 hardware decoding.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'retroarch',
    name: 'RetroArch',
    shortName: 'RetroArch',
    category: 'Games',
    featured: false,
    rating: 4.8,
    size: '215 MB',
    version: '1.19.1',
    publisher: 'Libretro',
    source: 'Flatpak (Flathub)',
    description: 'Frontend for emulators, game engines, and classic arcade gaming with Bluetooth controller support.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'steamlink',
    name: 'Steam Link',
    shortName: 'Steam Link',
    category: 'Games',
    featured: false,
    rating: 4.6,
    size: '95 MB',
    version: '1.3.14 ARM64',
    publisher: 'Valve Corporation',
    source: 'APT',
    description: 'Stream your PC Steam library directly to your Raspberry Pi TV or monitor over Wi-Fi or Gigabit Ethernet.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'python-ide',
    name: 'Thonny Python IDE',
    shortName: 'Thonny IDE',
    category: 'Developer Tools',
    featured: false,
    rating: 4.8,
    size: '44 MB',
    version: '4.1.6',
    publisher: 'Aivar Annamaa',
    source: 'APT',
    description: 'Beginner-friendly Python IDE tailored for Raspberry Pi GPIO robotics, education, and scripting.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'gmail',
    name: 'Gmail',
    shortName: 'Gmail',
    category: 'Browsers & Productivity',
    featured: true,
    rating: 4.9,
    size: '10 MB',
    version: 'PranaOS Mail (IMAP/Web)',
    publisher: 'Google / PranaOS',
    source: 'Web App (PWA)',
    webUrl: 'https://mail.google.com/mail/u/0/#inbox',
    mailProvider: 'gmail',
    iconColor: '#ea4335',
    description: 'Read, compose, reply, and sync Gmail directly inside your PranaOS desktop window.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'outlook',
    name: 'Microsoft Outlook',
    shortName: 'Outlook',
    category: 'Browsers & Productivity',
    featured: true,
    rating: 4.8,
    size: '12 MB',
    version: 'PranaOS Mail (IMAP/Web)',
    publisher: 'Microsoft / PranaOS',
    source: 'Web App (PWA)',
    webUrl: 'https://outlook.live.com',
    mailProvider: 'outlook',
    iconColor: '#0078d4',
    description: 'Email, Focused Inbox, and calendar directly inside your PranaOS desktop window.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Web',
    shortName: 'WhatsApp',
    category: 'Browsers & Productivity',
    featured: false,
    rating: 4.9,
    size: '10 MB',
    version: 'Web App (PWA)',
    publisher: 'Meta',
    source: 'Web App (PWA)',
    webUrl: 'https://web.whatsapp.com',
    iconColor: '#16a34a',
    description: 'Stay connected with messages and media right from your BharatOS desktop.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  },
  {
    id: 'notion',
    name: 'Notion Workspace',
    shortName: 'Notion',
    category: 'Browsers & Productivity',
    featured: false,
    rating: 4.8,
    size: '11 MB',
    version: 'Web App (PWA)',
    publisher: 'Notion Labs',
    source: 'Web App (PWA)',
    webUrl: 'https://www.notion.so',
    iconColor: '#1e293b',
    description: 'All-in-one notes, tasks, wikis, and study planner installed as a BharatOS web app.',
    core: false,
    defaultInstalled: false,
    defaultPinned: false,
    defaultDesktop: false
  }
];

function createDefaultState() {
  return {
    setupCompleted: false,
    user: {
      name: 'Aarav Sharma',
      username: 'aarav',
      email: 'aarav.sharma@outlook.com',
      deviceName: 'pranaos-rpi5',
      avatar: 'aarav',
      country: 'India',
      language: 'English (India)',
      keyboard: 'English (India) + Hindi InScript',
      timezone: 'Asia/Kolkata',
      privacy: {
        autoTimeIST: true,
        locationServices: false,
        diagnostics: false,
        widevineDRM: true
      }
    },
    auth: {
      password: '',
      pin: '',
      defaultPasswords: ['prana', 'bharat', '1234']
    },
    settings: {
      wallpaperBlur: 18,
      wifiEnabled: true,
      wifiNetwork: 'Local Network',
      bluetoothEnabled: true,
      volume: 72,
      brightness: 90,
      themeMode: 'tricolor-glass'
    },
    customWebApps: [],
    bluetoothConnected: {},
    installedApps: APP_CATALOG.filter((a) => a.defaultInstalled).map((a) => a.id),
    pinnedDock: ['bharat-store', 'chromium', 'canva', 'minecraft', 'gallery', 'files', 'terminal', 'settings'],
    desktopIcons: ['files', 'terminal', 'gallery', 'canva', 'minecraft', 'bharat-store'],
    files: {
      '/home/aarav': ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Projects'],
      '/home/aarav/Desktop': ['Welcome-to-BharatOS.txt', 'Bharat-Store.desktop'],
      '/home/aarav/Documents': ['BharatOS-Release-Notes.md', 'RaspberryPi-GPIO-Notes.txt', 'School-Project.odt'],
      '/home/aarav/Downloads': ['bharatos-wallpaper-4k.png', 'minecraft-arm64-shader.zip'],
      '/home/aarav/Pictures': ['India-Gate-Sunset.jpg', 'BharatOS-Glass-Theme.png'],
      '/home/aarav/Projects': ['hello_bharat.py', 'pi_led_blink.py']
    },
    fileContents: {
      '/home/aarav/Desktop/Welcome-to-PranaOS.txt':
        'Namaste! Welcome to PranaOS 1.0 (Vayu) — Made in India for Raspberry Pi ARM64.\nExplore Prana Store to install Chromium, Canva, Minecraft, Gmail, Outlook, VS Code & more!',
      '/home/aarav/Documents/PranaOS-Release-Notes.md':
        '# PranaOS 1.0 "Vayu" (ARM64)\n- Target: Raspberry Pi 4 & Raspberry Pi 5\n- Audio: PipeWire + WirePlumber\n- Graphics: Mesa V3D OpenGL/Vulkan\n- Timezone: Asia/Kolkata (IST)\n- Built-in App Store: Prana Store (APT + Flatpak + Pi-Apps)',
      '/home/aarav/Documents/RaspberryPi-GPIO-Notes.txt':
        'Pin 17 (BCM): Saffron LED\nPin 27 (BCM): White LED\nPin 22 (BCM): India Green LED\nRun: python3 ~/Projects/pi_led_blink.py',
      '/home/aarav/Projects/hello_prana.py':
        '#!/usr/bin/env python3\nprint("Namaste from PranaOS on Raspberry Pi ARM64!")\n',
      '/home/aarav/Projects/pi_led_blink.py':
        '#!/usr/bin/env python3\n# Tricolor LED demo for Raspberry Pi GPIO\nPINS = {"saffron": 17, "white": 27, "green": 22}\nprint("GPIO pins configured:", PINS)\n',
      '/etc/os-release':
        'PRETTY_NAME="PranaOS 1.0 (Vayu) ARM64"\nNAME="PranaOS"\nVERSION_ID="1.0"\nVERSION="1.0 (Vayu)"\nID=pranaos\nID_LIKE=debian\nHOME_URL="https://pranaos.in"\nBUILD_ORIGIN="Made in India"\n'
    }
  };
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(MEDIA_DIR)) {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DOWNLOADS_DIR)) {
    fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
  }
}

function loadState() {
  ensureDataDir();
  if (!fs.existsSync(STATE_FILE)) {
    const initial = createDefaultState();
    saveState(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const defaults = createDefaultState();
    const merged = {
      ...defaults,
      ...parsed,
      user: { ...defaults.user, ...(parsed.user || {}) },
      auth: { ...defaults.auth, ...(parsed.auth || {}) },
      settings: { ...defaults.settings, ...(parsed.settings || {}) }
    };
    if (!merged.pinnedDock.includes('gallery')) {
      const filesIdx = merged.pinnedDock.indexOf('files');
      if (filesIdx >= 0) merged.pinnedDock.splice(filesIdx, 0, 'gallery');
      else merged.pinnedDock.push('gallery');
    }
    if (!merged.desktopIcons.includes('gallery')) {
      merged.desktopIcons.splice(2, 0, 'gallery');
    }
    return merged;
  } catch (err) {
    console.error('[BharatOS] Failed reading state.json, resetting defaults:', err.message);
    const fallback = createDefaultState();
    saveState(fallback);
    return fallback;
  }
}

function saveState(state) {
  ensureDataDir();
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

let cachedHostNet = {
  ssid: 'Local Network',
  interfaceName: 'Wi-Fi',
  signal: '100%',
  localIp: '127.0.0.1',
  online: true,
  updatedAt: 0
};

function getLocalIPv4() {
  const ifaces = os.networkInterfaces();
  for (const [name, list] of Object.entries(ifaces)) {
    for (const info of list || []) {
      if (info.family === 'IPv4' && !info.internal) {
        return { ip: info.address, iface: name };
      }
    }
  }
  return { ip: '127.0.0.1', iface: 'Offline' };
}

function refreshHostNetwork() {
  const now = Date.now();
  if (now - cachedHostNet.updatedAt < 8000) return;
  cachedHostNet.updatedAt = now;

  const { ip, iface } = getLocalIPv4();
  cachedHostNet.localIp = ip;
  cachedHostNet.interfaceName = iface;
  cachedHostNet.online = ip !== '127.0.0.1';

  if (process.platform === 'win32') {
    execFile('netsh', ['wlan', 'show', 'interfaces'], { timeout: 2500 }, (err, stdout) => {
      if (!err && stdout) {
        const ssidMatch = stdout.match(/^\s*SSID\s*:\s*(.+)$/m);
        const sigMatch = stdout.match(/^\s*Signal\s*:\s*(\d+%)/m);
        const stateMatch = stdout.match(/^\s*State\s*:\s*(.+)$/m);
        if (ssidMatch && ssidMatch[1].trim()) {
          cachedHostNet.ssid = ssidMatch[1].trim();
          cachedHostNet.signal = sigMatch ? sigMatch[1] : '100%';
          cachedHostNet.online = !stateMatch || stateMatch[1].toLowerCase().includes('connected');
          return;
        }
      }
      cachedHostNet.ssid = ip !== '127.0.0.1' ? `${iface} (${ip})` : 'Disconnected';
    });
  } else {
    execFile('iwgetid', ['-r'], { timeout: 2000 }, (err, stdout) => {
      if (!err && stdout && stdout.trim()) {
        cachedHostNet.ssid = stdout.trim();
      } else {
        cachedHostNet.ssid = ip !== '127.0.0.1' ? `${iface} (${ip})` : 'Disconnected';
      }
    });
  }
}

refreshHostNetwork();

function getMergedCatalog(state) {
  const custom = Array.isArray(state.customWebApps) ? state.customWebApps : [];
  return [...APP_CATALOG, ...custom];
}

function listDownloads() {
  ensureDataDir();
  const names = fs.readdirSync(DOWNLOADS_DIR);
  const items = [];
  for (const name of names) {
    const full = path.join(DOWNLOADS_DIR, name);
    const stat = fs.statSync(full);
    if (!stat.isFile()) continue;
    const ext = path.extname(name).toLowerCase();
    const kind = VIDEO_EXTS.has(ext) ? 'video' : IMAGE_EXTS.has(ext) ? 'image' : 'file';
    items.push({
      name,
      kind,
      url: `/downloads/${encodeURIComponent(name)}`,
      size: stat.size,
      createdAt: stat.mtimeMs
    });
  }
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

function sanitizeStateForClient(state) {
  refreshHostNetwork();
  const mergedCatalog = getMergedCatalog(state);
  const catalogWithStatus = mergedCatalog.map((app) => ({
    ...app,
    installed: state.installedApps.includes(app.id)
  }));
  const realDownloads = listDownloads();
  const filesCopy = { ...(state.files || {}) };
  const dlNames = realDownloads.map((d) => d.name);
  filesCopy['/home/aarav/Downloads'] = Array.from(new Set([...dlNames, ...(filesCopy['/home/aarav/Downloads'] || [])]));
  return {
    setupCompleted: Boolean(state.setupCompleted),
    user: state.user,
    hasCustomPassword: Boolean(state.auth.password && state.auth.password.length > 0),
    settings: {
      ...state.settings,
      wifiNetwork: state.settings.wifiOverride || cachedHostNet.ssid,
      localIp: cachedHostNet.localIp,
      signal: cachedHostNet.signal,
      online: cachedHostNet.online
    },
    installedApps: state.installedApps,
    pinnedDock: state.pinnedDock,
    desktopIcons: state.desktopIcons,
    customWebApps: state.customWebApps || [],
    bluetoothConnected: state.bluetoothConnected || {},
    downloads: realDownloads,
    catalog: catalogWithStatus,
    files: filesCopy,
    fileContents: state.fileContents
  };
}

function getSystemStats(state) {
  refreshHostNetwork();
  const totalMemMB = Math.round(os.totalmem() / (1024 * 1024));
  const usedMemMB = Math.round((os.totalmem() - os.freemem()) / (1024 * 1024));
  const load = os.loadavg()[0];
  const cpuLoad = load > 0
    ? Math.min(98, Math.max(4, Math.round((load / Math.max(1, os.cpus().length)) * 100)))
    : Math.min(85, Math.max(8, Math.round(14 + Math.abs(Math.sin(Date.now() / 3500)) * 18)));
  const tempC = (41.0 + (cpuLoad / 100) * 14).toFixed(1);
  return {
    hostname: 'pranaos-rpi5',
    arch: 'aarch64 (ARM64)',
    kernel: '6.6.62-v8-pranaos+',
    board: `Host Internet: ${cachedHostNet.ssid}`,
    cpuPercent: cpuLoad,
    ramUsedMB: usedMemMB,
    ramTotalMB: totalMemMB,
    tempC: Number(tempC),
    batteryPercent: 94,
    wifiEnabled: state.settings.wifiEnabled && cachedHostNet.online,
    wifiNetwork: cachedHostNet.ssid,
    wifiSignal: cachedHostNet.signal,
    localIp: cachedHostNet.localIp,
    online: cachedHostNet.online,
    volume: state.settings.volume,
    uptimeSec: Math.floor(os.uptime()),
    hostNode: process.version,
    hostPlatform: os.platform()
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString('utf8');
      if (body.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (e) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  const data = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(data);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.ogv': 'video/ogg',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.m4v': 'video/x-m4v',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.apk': 'application/vnd.android.package-archive',
  '.exe': 'application/vnd.microsoft.portable-executable',
  '.msi': 'application/x-msi',
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
  '.7z': 'application/x-7z-compressed',
  '.pdf': 'application/pdf',
  '.deb': 'application/vnd.debian.binary-package',
  '.iso': 'application/x-iso9660-image',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

const DOWNLOADABLE_EXT_RE = /\.(mp4|webm|mkv|mov|avi|m4v|ogg|ogv|png|jpe?g|webp|gif|bmp|svg|apk|exe|msi|zip|rar|7z|tar|gz|xz|pdf|deb|rpm|iso|img|mp3|wav|flac|m4a|docx?|xlsx?|pptx?)(\?.*)?$/i;

const MIME_TO_EXT = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-matroska': '.mkv',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'application/vnd.android.package-archive': '.apk',
  'application/x-msdownload': '.exe',
  'application/vnd.microsoft.portable-executable': '.exe',
  'application/x-msi': '.msi',
  'application/zip': '.zip',
  'application/pdf': '.pdf',
  'audio/mpeg': '.mp3'
};

function inferDownloadFilename(urlStr, contentDisposition, contentType, preferredName) {
  let raw = preferredName || '';
  if (!raw && contentDisposition) {
    const utf8m = contentDisposition.match(/filename\*=UTF-8''([^;\r\n]+)/i);
    const plainm = contentDisposition.match(/filename=["']?([^"';\r\n]+)["']?/i);
    raw = utf8m ? decodeURIComponent(utf8m[1]) : plainm ? plainm[1] : '';
  }
  if (!raw) {
    try {
      raw = path.basename(decodeURIComponent(new URL(urlStr).pathname));
    } catch (_) {}
  }
  let safe = path.basename(String(raw || '')).replace(/[^a-zA-Z0-9._ -]/g, '_').trim();
  if (!safe || safe === '.' || safe === '..') safe = `download-${Date.now()}`;
  if (!path.extname(safe)) {
    const cleanMime = String(contentType || '').split(';')[0].trim().toLowerCase();
    safe += MIME_TO_EXT[cleanMime] || '.bin';
  }
  return safe;
}

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.bmp']);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.ogg', '.ogv', '.mov', '.mkv', '.avi', '.m4v']);

function listMediaFiles() {
  ensureDataDir();
  const items = [];
  for (const [dir, prefix] of [[MEDIA_DIR, '/media/'], [DOWNLOADS_DIR, '/downloads/']]) {
    const names = fs.readdirSync(dir);
    for (const name of names) {
      const full = path.join(dir, name);
      const stat = fs.statSync(full);
      if (!stat.isFile()) continue;
      const ext = path.extname(name).toLowerCase();
      const kind = VIDEO_EXTS.has(ext) ? 'video' : IMAGE_EXTS.has(ext) ? 'image' : null;
      if (!kind) continue;
      items.push({
        name,
        kind,
        url: `${prefix}${encodeURIComponent(name)}`,
        fromDownloads: dir === DOWNLOADS_DIR,
        size: stat.size,
        createdAt: stat.mtimeMs
      });
    }
  }
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

function serveMediaStream(req, res, rawName) {
  ensureDataDir();
  const safeName = path.basename(decodeURIComponent(rawName));
  const fullPath = path.join(MEDIA_DIR, safeName);
  if (!fullPath.startsWith(MEDIA_DIR) || !fs.existsSync(fullPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Media not found');
    return;
  }
  const stat = fs.statSync(fullPath);
  const ext = path.extname(safeName).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const range = req.headers.range;

  if (range) {
    const match = range.match(/bytes=(\d+)-(\d*)/);
    if (match) {
      const start = parseInt(match[1], 10);
      const end = match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
      if (start >= stat.size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': mime
      });
      fs.createReadStream(fullPath, { start, end }).pipe(res);
      return;
    }
  }

  res.writeHead(200, {
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    'Content-Type': mime
  });
  fs.createReadStream(fullPath).pipe(res);
}

function serveStatic(req, res, urlPath) {
  let cleanPath = decodeURIComponent(urlPath.split('?')[0]);
  if (cleanPath === '/' || cleanPath === '') {
    cleanPath = '/index.html';
  }
  const resolved = path.normalize(path.join(PUBLIC_DIR, cleanPath));
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }
  fs.readFile(resolved, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Internal Server Error');
      }
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(content);
  });
}

function handleTerminalCommand(state, rawCmd) {
  const trimmed = String(rawCmd || '').trim();
  if (!trimmed) return { output: '' };
  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const args = parts.slice(1);
  const userSlug = state.user.username || 'aarav';

  switch (cmd) {
    case 'help':
      return {
        output: [
          'BharatOS Terminal (v1.0 Swaraj ARM64) — Available commands:',
          '  neofetch            Show BharatOS system information',
          '  uname -a            Print kernel and architecture',
          '  whoami              Print current user',
          '  date                Show current IST (Asia/Kolkata) date & time',
          '  ls [dir]            List files in home/Desktop/Documents/Projects',
          '  cat <file>          Read a file (try: cat /etc/os-release)',
          '  bharat-store list   List installed & available Bharat Store packages',
          '  lock                Lock BharatOS screen immediately',
          '  oobe                Re-run First-Time User Setup Wizard',
          '  clear               Clear terminal output'
        ].join('\n')
      };
    case 'whoami':
      return { output: `${userSlug} (${state.user.name})` };
    case 'uname':
      return {
        output: args.includes('-a')
          ? 'Linux bharatos-rpi5 6.6.62-v8-bharatos+ #1 SMP PREEMPT aarch64 GNU/Linux'
          : 'Linux'
      };
    case 'date': {
      const ist = new Intl.DateTimeFormat('en-IN', {
        timeZone: state.user.timezone || 'Asia/Kolkata',
        dateStyle: 'full',
        timeStyle: 'long'
      }).format(new Date());
      return { output: `${ist} (IST)` };
    }
    case 'neofetch':
      return {
        output: [
          '        .-=========-.        ' + `${userSlug}@pranaos-rpi5`,
          '      .\'  PRANA OS   \'.      --------------------------',
          '     /   .-=======-.   \\     OS: PranaOS 1.0 (Vayu) ARM64',
          '    |   |  ( * )   |   |     Host: Raspberry Pi 5 Model B (8GB)',
          '     \\   \'-=======-\'   /     Kernel: 6.6.62-v8-pranaos+',
          '      \'.  MADE IN IN .\'      DE: PranaOS Aurora Glass Desktop',
          '        \'-=========-\'        Audio: PipeWire 1.2 + WirePlumber',
          '                             GPU: Broadcom VideoCore VII (Mesa V3D)',
          `                             Region: ${state.user.country} (${state.user.timezone})`,
          `                             Packages: ${state.installedApps.length} Prana Store apps installed`
        ].join('\n')
      };
    case 'ls': {
      const target = args[0] || '';
      const base = '/home/aarav';
      const dirKey = !target || target === '~'
        ? base
        : target.startsWith('/')
          ? target.replace(/\/$/, '')
          : `${base}/${target.replace(/^~\//, '').replace(/\/$/, '')}`;
      const entries = state.files[dirKey];
      if (!entries) return { output: `ls: cannot access '${target}': No such file or directory` };
      return { output: entries.join('   ') };
    }
    case 'cat': {
      const fileArg = args[0];
      if (!fileArg) return { output: 'Usage: cat <filepath>' };
      let key = fileArg;
      if (key.startsWith('~/')) key = '/home/aarav/' + key.slice(2);
      if (!key.startsWith('/')) key = '/home/aarav/Desktop/' + key;
      const content = state.fileContents[key];
      if (!content) return { output: `cat: ${fileArg}: No such file or directory` };
      return { output: content };
    }
    case 'bharat-store': {
      const sub = (args[0] || 'list').toLowerCase();
      if (sub === 'list') {
        const lines = APP_CATALOG.map((app) => {
          const mark = state.installedApps.includes(app.id) ? '[installed]' : '[available]';
          return `  ${mark.padEnd(12)} ${app.id.padEnd(14)} ${app.name} (${app.source})`;
        });
        return { output: 'Bharat Store ARM64 Repository:\n' + lines.join('\n') };
      }
      return { output: 'Usage: bharat-store list' };
    }
    case 'pwd':
      return { output: `/home/${userSlug}` };
    case 'wifi':
    case 'ip':
    case 'ifconfig':
      refreshHostNetwork();
      return {
        output: [
          `Interface: ${cachedHostNet.interfaceName}`,
          `Network / SSID: ${cachedHostNet.ssid}`,
          `Signal: ${cachedHostNet.signal}`,
          `Local IPv4: ${cachedHostNet.localIp}`,
          `Internet Status: ${cachedHostNet.online ? 'Connected (Shared Host Internet)' : 'Offline'}`
        ].join('\n')
      };
    case 'echo':
      return { output: args.join(' ') };
    case 'lock':
      return { output: 'Locking session...', action: 'lock' };
    case 'oobe':
      return { output: 'Launching BharatOS First-Time Setup...', action: 'oobe' };
    default:
      return { output: `bash: ${cmd}: command not found (type 'help' for BharatOS commands)` };
  }
}

let state = loadState();

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = urlObj.pathname;

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, os: 'BharatOS 1.0', uptime: process.uptime() });
    }

    if (pathname === '/api/state' && req.method === 'GET') {
      return sendJson(res, 200, sanitizeStateForClient(state));
    }

    if (pathname === '/api/system/stats' && req.method === 'GET') {
      return sendJson(res, 200, getSystemStats(state));
    }

    if (pathname === '/api/store/apps' && req.method === 'GET') {
      const apps = getMergedCatalog(state).map((app) => ({
        ...app,
        installed: state.installedApps.includes(app.id)
      }));
      return sendJson(res, 200, { apps });
    }

    if (pathname === '/api/oobe/complete' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || 'Aarav Sharma').trim() || 'Aarav Sharma';
      const username = name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 16) || 'bharat';
      state.user = {
        ...state.user,
        name,
        username,
        email: String(body.email || state.user.email || '').trim(),
        deviceName: String(body.deviceName || state.user.deviceName || 'bharatos-rpi5').trim() || 'bharatos-rpi5',
        avatar: String(body.avatar || state.user.avatar || 'aarav'),
        country: String(body.country || 'India'),
        language: String(body.language || 'English (India)'),
        keyboard: String(body.keyboard || 'English (India) + Hindi InScript'),
        timezone: String(body.timezone || 'Asia/Kolkata'),
        privacy: { ...(state.user.privacy || {}), ...(body.privacy || {}) }
      };
      if (typeof body.password === 'string' && body.password.trim().length > 0) {
        state.auth.password = body.password.trim();
      }
      if (typeof body.pin === 'string' && body.pin.trim().length > 0) {
        state.auth.pin = body.pin.trim();
      }
      if (typeof body.wifiNetwork === 'string' && body.wifiNetwork.trim()) {
        state.settings.wifiOverride = body.wifiNetwork.trim();
      }
      if (Array.isArray(body.selectedApps)) {
        for (const appId of body.selectedApps) {
          if (getMergedCatalog(state).some((a) => a.id === appId)) {
            if (!state.installedApps.includes(appId)) state.installedApps.push(appId);
            if (!state.desktopIcons.includes(appId)) state.desktopIcons.push(appId);
            if (!state.pinnedDock.includes(appId)) {
              const sIdx = state.pinnedDock.indexOf('settings');
              if (sIdx >= 0) state.pinnedDock.splice(sIdx, 0, appId);
              else state.pinnedDock.push(appId);
            }
          }
        }
      }
      state.setupCompleted = true;
      saveState(state);
      return sendJson(res, 200, { ok: true, state: sanitizeStateForClient(state) });
    }

    if (pathname === '/api/oobe/reset' && req.method === 'POST') {
      state.setupCompleted = false;
      saveState(state);
      return sendJson(res, 200, { ok: true, state: sanitizeStateForClient(state) });
    }

    if (pathname === '/api/auth/unlock' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const candidate = String(body.password || '');
      const customPwd = state.auth.password;
      const customPin = state.auth.pin;
      const valid =
        (customPwd && candidate === customPwd) ||
        (customPin && candidate === customPin) ||
        candidate === 'prana' ||
        state.auth.defaultPasswords.includes(candidate);

      if (!valid) {
        return sendJson(res, 401, {
          ok: false,
          error: customPwd
            ? 'Incorrect password/PIN. Enter your configured password (or demo: prana / bharat / 1234).'
            : 'Incorrect password. Please try again (demo password: prana, bharat, or 1234).'
        });
      }
      return sendJson(res, 200, { ok: true, user: state.user });
    }

    if (pathname === '/api/store/install' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const appId = String(body.appId || '');
      const catalogItem = getMergedCatalog(state).find((a) => a.id === appId);
      if (!catalogItem) {
        return sendJson(res, 404, { ok: false, error: 'App not found in Bharat Store' });
      }
      if (!state.installedApps.includes(appId)) {
        state.installedApps.push(appId);
      }
      if (!state.desktopIcons.includes(appId)) {
        state.desktopIcons.push(appId);
      }
      if (!state.pinnedDock.includes(appId)) {
        const settingsIdx = state.pinnedDock.indexOf('settings');
        if (settingsIdx >= 0) {
          state.pinnedDock.splice(settingsIdx, 0, appId);
        } else {
          state.pinnedDock.push(appId);
        }
      }
      saveState(state);
      return sendJson(res, 200, { ok: true, appId, state: sanitizeStateForClient(state) });
    }

    if (pathname === '/api/store/install-web-app' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const rawName = String(body.name || '').trim();
      let rawUrl = String(body.url || '').trim();
      if (!rawUrl) {
        return sendJson(res, 400, { ok: false, error: 'Please provide a valid website URL.' });
      }
      if (!/^https?:\/\//i.test(rawUrl)) rawUrl = `https://${rawUrl}`;
      let parsedUrl;
      try {
        parsedUrl = new URL(rawUrl);
      } catch (_) {
        return sendJson(res, 400, { ok: false, error: 'Invalid website URL format.' });
      }
      const hostLabel = parsedUrl.hostname.replace(/^www\./, '').split('.')[0];
      const finalName = rawName || (hostLabel.charAt(0).toUpperCase() + hostLabel.slice(1));
      const slug = `web-${finalName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || Date.now()}`;

      state.customWebApps = (state.customWebApps || []).filter((w) => w.id !== slug);
      const webApp = {
        id: slug,
        name: finalName,
        shortName: finalName.slice(0, 14),
        category: String(body.category || 'Browsers & Productivity'),
        featured: true,
        rating: 4.9,
        size: 'Web App',
        version: 'PWA (Web)',
        publisher: parsedUrl.hostname,
        source: 'Web App (PWA)',
        webUrl: parsedUrl.toString(),
        iconColor: String(body.iconColor || '#0078d4'),
        description: `Installed web app for ${parsedUrl.hostname}. Runs inside BharatOS desktop & dock.`,
        core: false,
        custom: true
      };
      state.customWebApps.push(webApp);
      if (!state.installedApps.includes(slug)) state.installedApps.push(slug);
      if (!state.desktopIcons.includes(slug)) state.desktopIcons.push(slug);
      if (!state.pinnedDock.includes(slug)) {
        const sIdx = state.pinnedDock.indexOf('settings');
        if (sIdx >= 0) state.pinnedDock.splice(sIdx, 0, slug);
        else state.pinnedDock.push(slug);
      }
      saveState(state);
      return sendJson(res, 200, { ok: true, app: webApp, state: sanitizeStateForClient(state) });
    }

    if (pathname === '/api/store/uninstall' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const appId = String(body.appId || '');
      const catalogItem = getMergedCatalog(state).find((a) => a.id === appId);
      if (!catalogItem) {
        return sendJson(res, 404, { ok: false, error: 'App not found in Bharat Store' });
      }
      if (catalogItem.core) {
        return sendJson(res, 400, { ok: false, error: `${catalogItem.name} is a core system browser and cannot be removed.` });
      }
      state.installedApps = state.installedApps.filter((id) => id !== appId);
      state.desktopIcons = state.desktopIcons.filter((id) => id !== appId);
      state.pinnedDock = state.pinnedDock.filter((id) => id !== appId);
      state.customWebApps = (state.customWebApps || []).filter((w) => w.id !== appId);
      saveState(state);
      return sendJson(res, 200, { ok: true, appId, state: sanitizeStateForClient(state) });
    }

    if (pathname === '/api/downloads/list' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, items: listDownloads() });
    }

    if (pathname === '/api/downloads/save' && req.method === 'POST') {
      ensureDataDir();
      const body = await readJsonBody(req);
      if (body.dataBase64 && body.filename) {
        const safe = path.basename(String(body.filename)).replace(/[^a-zA-Z0-9._ -]/g, '_');
        const buf = Buffer.from(String(body.dataBase64), 'base64');
        const dest = path.join(DOWNLOADS_DIR, safe);
        fs.writeFileSync(dest, buf);
        return sendJson(res, 200, {
          ok: true,
          item: { name: safe, url: `/downloads/${encodeURIComponent(safe)}`, size: buf.length },
          downloads: listDownloads(),
          state: sanitizeStateForClient(state)
        });
      }
      const targetUrl = String(body.url || '').trim();
      if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
        return sendJson(res, 400, { ok: false, error: 'Please provide a valid HTTP/HTTPS file URL to download.' });
      }
      const parsed = new URL(targetUrl);
      const upstream = await fetch(parsed.toString(), {
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/132.0.0.0 Safari/537.36' }
      });
      if (!upstream.ok) {
        return sendJson(res, 502, { ok: false, error: `Download failed (HTTP ${upstream.status})` });
      }
      const cd = upstream.headers.get('content-disposition') || '';
      const ct = upstream.headers.get('content-type') || 'application/octet-stream';
      const finalName = inferDownloadFilename(upstream.url || parsed.toString(), cd, ct, body.filename);
      const dest = path.join(DOWNLOADS_DIR, finalName);
      const out = fs.createWriteStream(dest);
      let bytes = 0;
      const MAX_DL = 500 * 1024 * 1024;
      const reader = upstream.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > MAX_DL) {
          out.destroy();
          fs.unlink(dest, () => {});
          return sendJson(res, 413, { ok: false, error: 'File exceeds 500 MB download limit.' });
        }
        out.write(Buffer.from(value));
      }
      await new Promise((resolve, reject) => {
        out.end(resolve);
        out.on('error', reject);
      });
      return sendJson(res, 200, {
        ok: true,
        item: { name: finalName, url: `/downloads/${encodeURIComponent(finalName)}`, size: bytes, contentType: ct },
        downloads: listDownloads(),
        state: sanitizeStateForClient(state)
      });
    }

    if (pathname.startsWith('/api/downloads/') && req.method === 'DELETE') {
      ensureDataDir();
      const name = path.basename(decodeURIComponent(pathname.slice('/api/downloads/'.length)));
      const target = path.join(DOWNLOADS_DIR, name);
      if (target.startsWith(DOWNLOADS_DIR) && fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
      return sendJson(res, 200, { ok: true, downloads: listDownloads(), state: sanitizeStateForClient(state) });
    }

    if (pathname.startsWith('/downloads/') && req.method === 'GET') {
      ensureDataDir();
      const safeName = path.basename(decodeURIComponent(pathname.slice('/downloads/'.length)));
      const fullPath = path.join(DOWNLOADS_DIR, safeName);
      if (!fullPath.startsWith(DOWNLOADS_DIR) || !fs.existsSync(fullPath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Downloaded file not found');
        return;
      }
      const stat = fs.statSync(fullPath);
      const ext = path.extname(safeName).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      const forceAttach = urlObj.searchParams.get('save') === '1';
      const range = req.headers.range;
      if (range && !forceAttach) {
        const match = range.match(/bytes=(\d+)-(\d*)/);
        if (match) {
          const start = parseInt(match[1], 10);
          const end = match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
          if (start < stat.size && start <= end) {
            res.writeHead(206, {
              'Content-Range': `bytes ${start}-${end}/${stat.size}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': end - start + 1,
              'Content-Type': mime
            });
            fs.createReadStream(fullPath, { start, end }).pipe(res);
            return;
          }
        }
      }
      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': stat.size,
        'Accept-Ranges': 'bytes',
        'Content-Disposition': `${forceAttach ? 'attachment' : 'inline'}; filename="${safeName}"`
      });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }

    if (pathname === '/api/network/wifi-scan' && req.method === 'GET') {
      refreshHostNetwork();
      const activeSsid = state.settings.wifiOverride || cachedHostNet.ssid;
      const networks = await new Promise((resolve) => {
        const list = [];
        if (process.platform === 'win32') {
          execFile('netsh', ['wlan', 'show', 'networks', 'mode=bssid'], { timeout: 6000 }, (err, stdout) => {
            if (!err && stdout) {
              const blocks = stdout.split(/\r?\n(?=SSID\s+\d+\s*:)/);
              for (const blk of blocks) {
                const sm = blk.match(/^SSID\s+\d+\s*:[ \t]*([^\r\n]*)/m);
                const auth = blk.match(/Authentication\s*:[ \t]*([^\r\n]+)/);
                const band = blk.match(/Band\s*:[ \t]*([^\r\n]+)/);
                const sigMatches = [...blk.matchAll(/Signal\s*:\s*(\d+)%/g)].map((m) => Number(m[1]));
                const bestSig = sigMatches.length ? Math.max(...sigMatches) : 70;
                const ssid = sm ? sm[1].trim() : '';
                if (ssid && !/^Network type/i.test(ssid) && !list.some((n) => n.ssid === ssid)) {
                  list.push({
                    ssid,
                    security: auth ? auth[1].trim() : 'WPA2-Personal',
                    band: band ? band[1].trim() : '5 GHz',
                    signalNum: bestSig,
                    signal: `${bestSig}%`,
                    connected: ssid === activeSsid
                  });
                }
              }
            }
            if (activeSsid && activeSsid !== 'Disconnected' && !list.some((n) => n.ssid === activeSsid)) {
              const sNum = parseInt(String(cachedHostNet.signal || '95'), 10) || 95;
              list.unshift({ ssid: activeSsid, security: 'WPA2-Personal', band: '5 GHz', signalNum: sNum, signal: `${sNum}%`, connected: true });
            }
            list.sort((a, b) => (b.connected ? 1 : 0) - (a.connected ? 1 : 0) || b.signalNum - a.signalNum);
            resolve(list);
          });
        } else {
          execFile('nmcli', ['-t', '-f', 'SSID,SIGNAL,SECURITY', 'dev', 'wifi', 'list'], { timeout: 5000 }, (err, stdout) => {
            if (!err && stdout) {
              for (const line of stdout.split('\n')) {
                const [ssid, sig, sec] = line.split(':');
                if (ssid && !list.some((n) => n.ssid === ssid)) {
                  const sNum = parseInt(sig || '75', 10) || 75;
                  list.push({ ssid, security: sec || 'WPA2', band: 'Wi-Fi', signalNum: sNum, signal: `${sNum}%`, connected: ssid === activeSsid });
                }
              }
            }
            resolve(list);
          });
        }
      });
      return sendJson(res, 200, { ok: true, wifiEnabled: state.settings.wifiEnabled, activeSsid, localIp: cachedHostNet.localIp, networks });
    }

    if (pathname === '/api/network/wifi-connect' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const ssid = String(body.ssid || '').trim();
      if (!ssid) return sendJson(res, 400, { ok: false, error: 'SSID required' });
      state.settings.wifiEnabled = true;
      state.settings.wifiOverride = ssid;
      state.settings.wifiNetwork = ssid;
      saveState(state);
      return sendJson(res, 200, { ok: true, ssid, state: sanitizeStateForClient(state) });
    }

    if (pathname === '/api/network/bluetooth-scan' && req.method === 'GET') {
      const devices = await new Promise((resolve) => {
        const found = [];
        if (process.platform === 'win32') {
          const psCmd = "Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue | Where-Object { $_.InstanceId -like 'BTHENUM\\DEV_*' -or $_.InstanceId -like 'BTHLE\\DEV_*' } | Select-Object FriendlyName,Status,InstanceId | ConvertTo-Json -Compress";
          execFile('powershell', ['-NoProfile', '-Command', psCmd], { timeout: 9000 }, (err, stdout) => {
            if (!err && stdout && stdout.trim()) {
              try {
                const parsed = JSON.parse(stdout.trim());
                const arr = Array.isArray(parsed) ? parsed : [parsed];
                for (const dev of arr) {
                  if (!dev || !dev.FriendlyName) continue;
                  const name = String(dev.FriendlyName).trim();
                  if (!name) continue;
                  const macMatch = String(dev.InstanceId || '').match(/DEV_([0-9A-Fa-f]{12})/);
                  const mac = macMatch ? macMatch[1].match(/.{2}/g).join(':') : '';
                  const id = 'win-' + (mac || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  if (!found.some((d) => d.id === id)) {
                    found.push({
                      id,
                      name,
                      mac,
                      type: /bud|pod|audio|head|spinx|decibel|ptron|speaker|epic/i.test(name) ? 'Audio' : /mouse|key/i.test(name) ? 'Input' : 'Bluetooth Device',
                      statusText: dev.Status === 'OK' ? 'Active / Ready' : 'Paired / Nearby',
                      paired: true,
                      hostDevice: true
                    });
                  }
                }
              } catch (_) {}
            }
            const connMap = state.bluetoothConnected || {};
            resolve(found.map((d) => ({
              ...d,
              connected: typeof connMap[d.id] === 'boolean' ? connMap[d.id] : d.statusText === 'Active / Ready'
            })));
          });
        } else {
          execFile('bluetoothctl', ['devices'], { timeout: 4000 }, (err, stdout) => {
            if (!err && stdout) {
              for (const line of stdout.split('\n')) {
                const m = line.match(/^Device\s+([0-9A-Fa-f:]+)\s+(.+)$/);
                if (m) {
                  found.push({ id: `bt-${m[1]}`, name: m[2].trim(), mac: m[1], type: 'Bluetooth Device', statusText: 'Nearby / Paired', paired: true, hostDevice: true });
                }
              }
            }
            const connMap = state.bluetoothConnected || {};
            resolve(found.map((d) => ({ ...d, connected: Boolean(connMap[d.id]) })));
          });
        }
      });
      return sendJson(res, 200, { ok: true, bluetoothEnabled: state.settings.bluetoothEnabled, devices });
    }

    if (pathname === '/api/network/bluetooth-toggle' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const id = String(body.id || '').trim();
      const connected = Boolean(body.connected);
      if (!id) return sendJson(res, 400, { ok: false, error: 'Device ID required' });
      state.bluetoothConnected = { ...(state.bluetoothConnected || {}), [id]: connected };
      saveState(state);
      return sendJson(res, 200, { ok: true, id, connected, state: sanitizeStateForClient(state) });
    }

    if (pathname === '/api/settings' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (typeof body.name === 'string' && body.name.trim()) {
        state.user.name = body.name.trim();
        state.user.username = state.user.name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 16) || 'bharat';
      }
      if (typeof body.avatar === 'string' && body.avatar.trim()) {
        state.user.avatar = body.avatar.trim();
      }
      if (typeof body.country === 'string' && body.country.trim()) {
        state.user.country = body.country.trim();
      }
      if (typeof body.language === 'string' && body.language.trim()) {
        state.user.language = body.language.trim();
      }
      if (typeof body.newPassword === 'string') {
        state.auth.password = body.newPassword.trim();
      }
      if (typeof body.wallpaperBlur === 'number') {
        state.settings.wallpaperBlur = Math.max(0, Math.min(40, body.wallpaperBlur));
      }
      if (typeof body.volume === 'number') {
        state.settings.volume = Math.max(0, Math.min(100, body.volume));
      }
      if (typeof body.wifiEnabled === 'boolean') {
        state.settings.wifiEnabled = body.wifiEnabled;
      }
      if (typeof body.bluetoothEnabled === 'boolean') {
        state.settings.bluetoothEnabled = body.bluetoothEnabled;
      }
      saveState(state);
      return sendJson(res, 200, { ok: true, state: sanitizeStateForClient(state) });
    }

    if (pathname === '/api/media/list' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, items: listMediaFiles() });
    }

    if (pathname === '/api/media/upload' && req.method === 'POST') {
      ensureDataDir();
      const rawName = decodeURIComponent(String(req.headers['x-filename'] || 'upload.bin'));
      const base = path.basename(rawName).replace(/[^a-zA-Z0-9._ -]/g, '_');
      const ext = path.extname(base).toLowerCase();
      if (!IMAGE_EXTS.has(ext) && !VIDEO_EXTS.has(ext)) {
        return sendJson(res, 400, { ok: false, error: 'Unsupported file format. Upload PNG, JPG, GIF, WEBP, SVG, MP4, WEBM, MOV, or OGG.' });
      }
      const uniqueName = `${Date.now()}-${base}`;
      const destPath = path.join(MEDIA_DIR, uniqueName);
      const out = fs.createWriteStream(destPath);
      let bytes = 0;
      const MAX_BYTES = 250 * 1024 * 1024;
      await new Promise((resolve, reject) => {
        req.on('data', (chunk) => {
          bytes += chunk.length;
          if (bytes > MAX_BYTES) {
            out.destroy();
            fs.unlink(destPath, () => {});
            reject(new Error('File exceeds 250 MB upload limit'));
          }
        });
        req.pipe(out);
        out.on('finish', resolve);
        out.on('error', reject);
        req.on('error', reject);
      });
      return sendJson(res, 200, {
        ok: true,
        item: {
          name: uniqueName,
          kind: VIDEO_EXTS.has(ext) ? 'video' : 'image',
          url: `/media/${encodeURIComponent(uniqueName)}`,
          size: bytes
        },
        items: listMediaFiles()
      });
    }

    if (pathname.startsWith('/api/media/') && req.method === 'DELETE') {
      ensureDataDir();
      const name = path.basename(decodeURIComponent(pathname.slice('/api/media/'.length)));
      const target = path.join(MEDIA_DIR, name);
      if (target.startsWith(MEDIA_DIR) && fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
      return sendJson(res, 200, { ok: true, items: listMediaFiles() });
    }

    if (pathname.startsWith('/media/') && req.method === 'GET') {
      return serveMediaStream(req, res, pathname.slice('/media/'.length));
    }

    if (pathname === '/api/terminal/exec' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const result = handleTerminalCommand(state, body.command);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (pathname === '/api/mail/state' && req.method === 'GET') {
      const provider = (urlObj.searchParams.get('provider') || 'gmail').toLowerCase() === 'outlook' ? 'outlook' : 'gmail';
      const store = mailEngine.loadMailStore();
      const acc = store.accounts[provider];
      const hasLive = Boolean(mailEngine.liveCreds[provider]);
      return sendJson(res, 200, {
        ok: true,
        provider,
        meta: mailEngine.PROVIDERS[provider],
        account: { ...acc, imapConnected: hasLive },
        messages: store.messages[provider] || []
      });
    }

    if (pathname === '/api/mail/signin' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const provider = String(body.provider || 'gmail').toLowerCase() === 'outlook' ? 'outlook' : 'gmail';
      const email = String(body.email || '').trim();
      const appPassword = String(body.appPassword || '').replace(/\s+/g, '');
      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
      }
      const store = mailEngine.loadMailStore();
      if (appPassword) {
        try {
          const liveMsgs = await mailEngine.fetchImapInbox(provider, email, appPassword, 15);
          mailEngine.liveCreds[provider] = { email, password: appPassword };
          store.accounts[provider] = { signedIn: true, email, mode: 'imap', imapConnected: true };
          const localSent = (store.messages[provider] || []).filter((m) => m.folder === 'sent');
          store.messages[provider] = [...liveMsgs, ...localSent];
          mailEngine.saveMailStore(store);
          return sendJson(res, 200, {
            ok: true,
            provider,
            account: store.accounts[provider],
            messages: store.messages[provider]
          });
        } catch (err) {
          return sendJson(res, 401, {
            ok: false,
            error: `IMAP Sign-In failed: ${err.message}. Use a 16-character App Password (or leave App Password blank for instant BharatOS Mail mode).`
          });
        }
      }
      store.accounts[provider] = { signedIn: true, email, mode: 'local', imapConnected: false };
      mailEngine.saveMailStore(store);
      return sendJson(res, 200, {
        ok: true,
        provider,
        account: store.accounts[provider],
        messages: store.messages[provider] || []
      });
    }

    if (pathname === '/api/mail/sync' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const provider = String(body.provider || 'gmail').toLowerCase() === 'outlook' ? 'outlook' : 'gmail';
      const store = mailEngine.loadMailStore();
      const creds = mailEngine.liveCreds[provider];
      if (creds) {
        try {
          const liveMsgs = await mailEngine.fetchImapInbox(provider, creds.email, creds.password, 15);
          const localSent = (store.messages[provider] || []).filter((m) => m.folder === 'sent');
          store.messages[provider] = [...liveMsgs, ...localSent];
          mailEngine.saveMailStore(store);
        } catch (err) {
          return sendJson(res, 502, { ok: false, error: err.message });
        }
      }
      return sendJson(res, 200, { ok: true, messages: store.messages[provider] || [] });
    }

    if (pathname === '/api/mail/signout' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const provider = String(body.provider || 'gmail').toLowerCase() === 'outlook' ? 'outlook' : 'gmail';
      mailEngine.liveCreds[provider] = null;
      const store = mailEngine.loadMailStore();
      store.accounts[provider] = { signedIn: false, email: '', mode: 'local', imapConnected: false };
      mailEngine.saveMailStore(store);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/mail/send' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const provider = String(body.provider || 'gmail').toLowerCase() === 'outlook' ? 'outlook' : 'gmail';
      const to = String(body.to || '').trim();
      const subject = String(body.subject || '(No Subject)').trim();
      const text = String(body.body || '').trim();
      if (!to) return sendJson(res, 400, { ok: false, error: 'Recipient email (To) is required.' });

      const store = mailEngine.loadMailStore();
      const acc = store.accounts[provider];
      const fromAddr = acc.email || (provider === 'gmail' ? 'user@gmail.com' : 'user@outlook.com');
      let smtpNotice = '';
      if (mailEngine.liveCreds[provider]) {
        try {
          await mailEngine.sendSmtpMail(provider, mailEngine.liveCreds[provider].email, mailEngine.liveCreds[provider].password, to, subject, text);
          smtpNotice = 'Sent via real TLS SMTP!';
        } catch (err) {
          smtpNotice = err.message;
        }
      }
      const msg = {
        id: `msg-${Date.now()}`,
        folder: 'sent',
        from: fromAddr,
        to,
        subject,
        body: text,
        date: new Date().toISOString(),
        unread: false,
        starred: false
      };
      store.messages[provider] = [msg, ...(store.messages[provider] || [])];

      // Cross-deliver inside BharatOS between Gmail and Outlook or self
      const lowerTo = to.toLowerCase();
      for (const targetProv of ['gmail', 'outlook']) {
        const targetEmail = (store.accounts[targetProv].email || '').toLowerCase();
        if (
          (targetEmail && lowerTo === targetEmail) ||
          (targetProv === 'outlook' && /@(outlook|hotmail|live)\./i.test(lowerTo)) ||
          (targetProv === 'gmail' && /@gmail\./i.test(lowerTo))
        ) {
          store.messages[targetProv] = [
            { ...msg, id: `rx-${Date.now()}-${targetProv}`, folder: 'inbox', unread: true },
            ...(store.messages[targetProv] || [])
          ];
        }
      }
      mailEngine.saveMailStore(store);
      return sendJson(res, 200, { ok: true, notice: smtpNotice || 'Email sent!', messages: store.messages[provider] });
    }

    if (pathname === '/api/mail/update' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const provider = String(body.provider || 'gmail').toLowerCase() === 'outlook' ? 'outlook' : 'gmail';
      const id = String(body.id || '');
      const store = mailEngine.loadMailStore();
      let list = store.messages[provider] || [];
      if (body.action === 'delete') {
        const target = list.find((m) => m.id === id);
        if (target && target.folder !== 'trash') {
          target.folder = 'trash';
        } else {
          list = list.filter((m) => m.id !== id);
        }
      } else {
        const target = list.find((m) => m.id === id);
        if (target) {
          if (typeof body.unread === 'boolean') target.unread = body.unread;
          if (typeof body.starred === 'boolean') target.starred = body.starred;
          if (typeof body.folder === 'string') target.folder = body.folder;
        }
      }
      store.messages[provider] = list;
      mailEngine.saveMailStore(store);
      return sendJson(res, 200, { ok: true, messages: list });
    }

    if (pathname === '/api/browser/search' && req.method === 'GET') {
      const q = (urlObj.searchParams.get('q') || '').trim();
      if (!q) return sendJson(res, 200, { ok: true, query: '', results: [] });
      const results = [];
      const decodeXml = (s) =>
        String(s || '')
          .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/<[^>]+>/g, '')
          .trim();

      try {
        const bingRss = `https://www.bing.com/search?q=${encodeURIComponent(q)}&format=rss`;
        const bRes = await fetch(bingRss, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/132.0.0.0 Safari/537.36' }
        });
        if (bRes.ok) {
          const xml = await bRes.text();
          const itemMatches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
          for (const m of itemMatches.slice(0, 12)) {
            const blk = m[1];
            const t = blk.match(/<title>([\s\S]*?)<\/title>/i);
            const l = blk.match(/<link>([\s\S]*?)<\/link>/i);
            const d = blk.match(/<description>([\s\S]*?)<\/description>/i);
            const url = l ? decodeXml(l[1]) : '';
            if (url && /^https?:\/\//i.test(url)) {
              let host = 'Web';
              try { host = new URL(url).hostname.replace(/^www\./, ''); } catch (_) {}
              results.push({
                title: t ? decodeXml(t[1]) : host,
                snippet: d ? decodeXml(d[1]) : url,
                url,
                source: host
              });
            }
          }
        }
      } catch (_) {}

      try {
        const wikiUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=4&namespace=0&format=json`;
        const wRes = await fetch(wikiUrl, { headers: { 'User-Agent': 'BharatOS-Chromium/1.0' } });
        if (wRes.ok) {
          const wData = await wRes.json();
          const titles = wData[1] || [];
          const descs = wData[2] || [];
          const links = wData[3] || [];
          for (let i = 0; i < titles.length; i++) {
            if (!results.some((r) => r.url === links[i])) {
              results.push({
                title: titles[i],
                snippet: descs[i] || `Wikipedia article on ${titles[i]}`,
                url: links[i],
                source: 'wikipedia.org'
              });
            }
          }
        }
      } catch (_) {}

      return sendJson(res, 200, { ok: true, query: q, results });
    }

    if (pathname === '/api/browser/proxy' && req.method === 'GET') {
      const targetRaw = (urlObj.searchParams.get('url') || '').trim();
      const autoDownload = urlObj.searchParams.get('autodownload') === '1';
      let target;
      try {
        target = new URL(targetRaw);
      } catch (_) {
        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h3>Invalid URL</h3>');
        return;
      }
      if (!['http:', 'https:'].includes(target.protocol)) {
        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h3>Only HTTP/HTTPS URLs are allowed</h3>');
        return;
      }
      const hostLower = target.hostname.toLowerCase();
      if (
        hostLower === 'localhost' ||
        hostLower.startsWith('127.') ||
        hostLower.startsWith('10.') ||
        hostLower.startsWith('192.168.') ||
        hostLower === '0.0.0.0' ||
        hostLower === '::1'
      ) {
        res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h3>Local network addresses load directly (toggle Proxy OFF)</h3>');
        return;
      }
      try {
        const upstream = await fetch(target.toString(), {
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
          }
        });
        const finalUrl = upstream.url || target.toString();
        const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
        const contentDisp = upstream.headers.get('content-disposition') || '';

        // Detect Google / Microsoft / OAuth Sign-In redirects that reject localhost iframe cookies/CORS
        let finalHost = '';
        try { finalHost = new URL(finalUrl).hostname.toLowerCase(); } catch (_) {}
        if (/^(accounts\.google\.com|login\.live\.com|login\.microsoftonline\.com|appleid\.apple\.com)$/i.test(finalHost)) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
            body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;font-family:'Segoe UI',sans-serif;background:linear-gradient(135deg,#0c2b6e,#1e3a8a,#138808);color:#fff;}
            .card{max-width:460px;background:rgba(255,255,255,0.95);color:#0f172a;padding:28px;border-radius:18px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,0.35);}
            h2{margin:0 0 10px;color:#0c2b6e;} p{font-size:14px;color:#475569;line-height:1.55;margin:0 0 18px;}
            a.btn{display:inline-block;padding:11px 22px;border-radius:10px;background:#0078d4;color:#fff;text-decoration:none;font-weight:700;font-size:14px;}
            a.btn:hover{background:#005ea6;}
          </style></head><body><div class="card">
            <h2>Secure Sign-In Required</h2>
            <p><strong>${finalHost}</strong> blocks sign-in inside embedded localhost frames for account security. Click below to sign in using your real browser session with full cookies &amp; Gmail/Outlook access.</p>
            <a class="btn" href="${target.toString().replace(/"/g, '&quot;')}" target="_blank" rel="noopener">Open Secure Native Window &#8599;</a>
          </div></body></html>`);
          return;
        }

        const isBinaryDownload =
          autoDownload ||
          /attachment/i.test(contentDisp) ||
          DOWNLOADABLE_EXT_RE.test(finalUrl) ||
          /^(video\/|audio\/|application\/(vnd\.android\.package-archive|x-msdownload|vnd\.microsoft\.portable-executable|x-msi|zip|x-zip|pdf|octet-stream|x-7z|vnd\.rar|x-iso9660|vnd\.debian))/i.test(contentType);

        if (isBinaryDownload && !contentType.includes('text/html')) {
          ensureDataDir();
          const finalName = inferDownloadFilename(finalUrl, contentDisp, contentType, '');
          const dest = path.join(DOWNLOADS_DIR, finalName);
          const out = fs.createWriteStream(dest);
          let bytes = 0;
          const MAX_DL = 500 * 1024 * 1024;
          const reader = upstream.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > MAX_DL) {
              out.destroy();
              fs.unlink(dest, () => {});
              throw new Error('File exceeds 500 MB download limit');
            }
            out.write(Buffer.from(value));
          }
          await new Promise((resolve, reject) => {
            out.end(resolve);
            out.on('error', reject);
          });
          const dlUrl = `/downloads/${encodeURIComponent(finalName)}`;
          const kb = Math.max(1, Math.round(bytes / 1024));
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
            body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;font-family:'Segoe UI',sans-serif;background:#f1f5f9;color:#0f172a;}
            .card{max-width:460px;background:#fff;padding:28px;border-radius:16px;text-align:center;box-shadow:0 12px 32px rgba(15,23,42,0.12);border:1px solid #e2e8f0;}
            .btn{display:inline-block;margin:6px;padding:9px 16px;border-radius:8px;text-decoration:none;font-weight:600;font-size:13px;border:none;cursor:pointer;}
            .pri{background:#138808;color:#fff;} .sec{background:#0c2b6e;color:#fff;} .lit{background:#e2e8f0;color:#1e293b;}
          </style></head><body><div class="card">
            <div style="font-size:40px;margin-bottom:8px;">&#9989;</div>
            <h2 style="margin:0 0 8px;color:#0c2b6e;">Downloaded to BharatOS Storage</h2>
            <p style="font-size:14px;color:#475569;margin:0 0 16px;"><strong>${finalName.replace(/</g, '&lt;')}</strong> (${kb} KB)<br/>Saved in <code>Downloads/</code></p>
            <a class="btn pri" href="${dlUrl}" target="_blank" rel="noopener">Open File</a>
            <a class="btn sec" href="${dlUrl}?save=1">Save Copy to PC</a>
            <button class="btn lit" onclick="history.back()">&larr; Go Back</button>
          </div><script>
            try { window.parent.postMessage({ type: 'bharatos-download-complete', name: ${JSON.stringify(finalName)}, size: ${bytes}, url: ${JSON.stringify(dlUrl)} }, '*'); } catch(_) {}
          </script></body></html>`);
          return;
        }

        if (contentType.includes('text/html')) {
          let html = await upstream.text();
          html = html.replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, '');
          const baseTag = `<base href="${finalUrl.replace(/"/g, '&quot;')}">`;
          const navHelper = `<script>
(function(){
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'bharatos-browser-url', url: ${JSON.stringify(finalUrl)}, title: document.title || '' }, '*');
    }
    var DL_RE = /\\.(mp4|webm|mkv|mov|avi|m4v|ogg|png|jpe?g|webp|gif|svg|apk|exe|msi|zip|rar|7z|pdf|deb|iso|mp3|wav)(\\?.*)?$/i;
    document.addEventListener('click', function(e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var raw = a.getAttribute('href');
      if (!raw || raw.startsWith('#') || raw.startsWith('javascript:') || raw.startsWith('mailto:')) return;
      try {
        var resolved = new URL(raw, ${JSON.stringify(finalUrl)}).toString();
        if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
          e.preventDefault();
          var isDl = a.hasAttribute('download') || DL_RE.test(resolved);
          window.location.href = '/api/browser/proxy?url=' + encodeURIComponent(resolved) + (isDl ? '&autodownload=1' : '');
        }
      } catch(_) {}
    }, true);
    document.addEventListener('submit', function(e) {
      var form = e.target;
      if (!form || !form.action) return;
      if ((form.method || 'get').toLowerCase() === 'get') {
        try {
          var actionUrl = new URL(form.getAttribute('action') || '', ${JSON.stringify(finalUrl)});
          var fd = new FormData(form);
          fd.forEach(function(v, k) { actionUrl.searchParams.set(k, String(v)); });
          e.preventDefault();
          window.location.href = '/api/browser/proxy?url=' + encodeURIComponent(actionUrl.toString());
        } catch(_) {}
      }
    }, true);
  } catch(_) {}
})();
</script>`;
          if (/<head[^>]*>/i.test(html)) {
            html = html.replace(/<head[^>]*>/i, (m) => `${m}${baseTag}${navHelper}`);
          } else {
            html = `${baseTag}${navHelper}${html}`;
          }
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store'
          });
          res.end(html);
        } else {
          const buf = Buffer.from(await upstream.arrayBuffer());
          res.writeHead(200, { 'Content-Type': contentType });
          res.end(buf);
        }
      } catch (err) {
        res.writeHead(502, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<div style="font-family:sans-serif;padding:24px;"><h3>Could not load ${target.hostname}</h3><p>${err.message}</p></div>`);
      }
      return;
    }

    if (req.method === 'GET') {
      return serveStatic(req, res, pathname);
    }

    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[BharatOS API Error]', err);
    sendJson(res, 500, { ok: false, error: err.message || 'Server error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`PranaOS Web Preview running at http://localhost:${PORT}`);
});
