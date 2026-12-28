'use strict';

window.BharatIcons = (() => {
  function ashokaChakra(color = 'currentColor') {
    const uid = Math.random().toString(36).slice(2, 7);
    let petals = '';
    for (let i = 0; i < 8; i++) {
      const deg = i * 45;
      petals += `<path d="M50 10 C60 25, 60 39, 50 50 C40 39, 40 25, 50 10 Z" fill="url(#pranaG_${uid})" opacity="0.9" transform="rotate(${deg} 50 50)" />`;
    }
    return `
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="pranaG_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ff9933"/>
            <stop offset="50%" stop-color="#22d3ee"/>
            <stop offset="100%" stop-color="#10b981"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="45" fill="none" stroke="url(#pranaG_${uid})" stroke-width="3.2" opacity="0.85"/>
        ${petals}
        <circle cx="50" cy="50" r="11" fill="#071226" stroke="#ffffff" stroke-width="2.6"/>
        <circle cx="50" cy="50" r="4.2" fill="#ff9933"/>
      </svg>`;
  }

  function indianFlag() {
    return `
      <svg viewBox="0 0 30 20" width="100%" height="100%" aria-hidden="true">
        <rect width="30" height="6.67" fill="#FF9933" />
        <rect y="6.67" width="30" height="6.67" fill="#FFFFFF" />
        <rect y="13.34" width="30" height="6.67" fill="#138808" />
        <circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" stroke-width="0.7" />
        <circle cx="15" cy="10" r="0.6" fill="#000080" />
      </svg>`;
  }

  function avatar(id = 'aarav') {
    const palettes = {
      aarav: { bg: '#d7e6f7', skin: '#d89b72', hair: '#1d2433', shirt: '#1d3b6b', tie: '#ff7a18' },
      ananya: { bg: '#fde6d6', skin: '#d59369', hair: '#1f1b24', shirt: '#0f766e', tie: '#ff9933' },
      rohan: { bg: '#dff4e3', skin: '#c8865d', hair: '#1c2029', shirt: '#7c2d12', tie: '#16a34a' }
    };
    const p = palettes[id] || palettes.aarav;
    return `
      <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
        <rect width="120" height="120" rx="60" fill="${p.bg}" />
        <path d="M22 118 C25 88, 95 88, 98 118 Z" fill="${p.shirt}" />
        <path d="M51 92 L60 112 L69 92 Z" fill="#ffffff" />
        <path d="M58 96 L60 110 L62 96 Z" fill="${p.tie}" />
        <rect x="52" y="75" width="16" height="18" rx="7" fill="${p.skin}" />
        <circle cx="60" cy="54" r="24" fill="${p.skin}" />
        <path d="M36 52 C36 28, 84 26, 84 52 C80 39, 44 37, 36 52 Z" fill="${p.hair}" />
        <circle cx="51" cy="55" r="2.6" fill="#1e2430" />
        <circle cx="69" cy="55" r="2.6" fill="#1e2430" />
        <path d="M52 65 Q60 72 68 65" fill="none" stroke="#6b3b24" stroke-width="2.5" stroke-linecap="round" />
      </svg>`;
  }

  function oobeGlobe() {
    return `
      <svg viewBox="0 0 220 220" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="oobeGlobeGrad" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stop-color="#0ea5e9" />
            <stop offset="52%" stop-color="#2563eb" />
            <stop offset="100%" stop-color="#6d28d9" />
          </linearGradient>
          <linearGradient id="planeShadow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e0e7ff" />
            <stop offset="100%" stop-color="#93c5fd" />
          </linearGradient>
          <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#2563eb" flood-opacity="0.28" />
          </filter>
        </defs>
        <circle cx="105" cy="112" r="76" fill="url(#oobeGlobeGrad)" filter="url(#softGlow)" />
        <path d="M56 76 C70 66, 94 70, 96 86 C98 102, 74 106, 72 126 C70 144, 52 146, 46 130 C39 112, 42 86, 56 76 Z" fill="rgba(255,255,255,0.22)" />
        <path d="M116 68 C136 62, 162 78, 166 102 C170 124, 152 152, 134 156 C122 158, 118 136, 108 124 C98 112, 104 74, 116 68 Z" fill="rgba(255,255,255,0.2)" />
        <polygon points="102,88 186,98 128,136 118,112" fill="#ffffff" />
        <polygon points="102,88 186,98 118,112" fill="#f8fafc" />
        <polygon points="118,112 186,98 128,136" fill="url(#planeShadow)" />
      </svg>`;
  }

  function oobeKeyboard() {
    return `
      <svg viewBox="0 0 220 220" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="kbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#2563eb" />
            <stop offset="100%" stop-color="#0d9488" />
          </linearGradient>
        </defs>
        <rect x="24" y="64" width="172" height="100" rx="18" fill="url(#kbGrad)" />
        <rect x="40" y="82" width="22" height="18" rx="4" fill="#ffffff" opacity="0.92" />
        <rect x="70" y="82" width="22" height="18" rx="4" fill="#ffffff" opacity="0.92" />
        <rect x="100" y="82" width="22" height="18" rx="4" fill="#ffffff" opacity="0.92" />
        <rect x="130" y="82" width="22" height="18" rx="4" fill="#ffffff" opacity="0.92" />
        <rect x="160" y="82" width="20" height="18" rx="4" fill="#ff9933" />
        <rect x="46" y="108" width="24" height="18" rx="4" fill="#ffffff" opacity="0.86" />
        <rect x="78" y="108" width="24" height="18" rx="4" fill="#ffffff" opacity="0.86" />
        <rect x="110" y="108" width="24" height="18" rx="4" fill="#ffffff" opacity="0.86" />
        <rect x="142" y="108" width="34" height="18" rx="4" fill="#22c55e" />
        <rect x="64" y="134" width="92" height="16" rx="5" fill="#ffffff" opacity="0.94" />
      </svg>`;
  }

  function appIcon(id) {
    const map = {
      'bharat-store': `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <path d="M22 22V17a10 10 0 0 1 20 0v5" fill="none" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>
          <rect x="10" y="20" width="44" height="38" rx="9" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
          <rect x="18" y="29" width="28" height="6" rx="2" fill="#FF9933"/>
          <rect x="18" y="36" width="28" height="6" rx="2" fill="#f8fafc" stroke="#e2e8f0" stroke-width="0.6"/>
          <circle cx="32" cy="39" r="2.2" fill="#0d2b8a"/>
          <rect x="18" y="43" width="28" height="6" rx="2" fill="#138808"/>
        </svg>`,
      chromium: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <circle cx="32" cy="32" r="28" fill="#4285F4"/>
          <path d="M32 4 A28 28 0 0 1 56.2 18 H32 Z" fill="#1A73E8"/>
          <path d="M56.2 18 A28 28 0 0 1 32 60 L44 39 Z" fill="#8AB4F8"/>
          <path d="M32 60 A28 28 0 0 1 7.8 18 L20 39 Z" fill="#669DF6"/>
          <circle cx="32" cy="32" r="13" fill="#ffffff"/>
          <circle cx="32" cy="32" r="10" fill="#1A73E8"/>
        </svg>`,
      canva: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <defs>
            <linearGradient id="canvaG" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#00C4CC"/>
              <stop offset="55%" stop-color="#3B82F6"/>
              <stop offset="100%" stop-color="#7D2AE8"/>
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#canvaG)"/>
          <path d="M42 23 C36 16, 22 18, 20 33 C18 45, 32 49, 43 41" fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round"/>
        </svg>`,
      minecraft: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <polygon points="32,6 56,19 32,32 8,19" fill="#54b848"/>
          <polygon points="8,19 32,32 32,58 8,45" fill="#7c5230"/>
          <polygon points="56,19 32,32 32,58 56,45" fill="#5e3d22"/>
          <polygon points="8,19 32,32 32,39 8,26" fill="#3f9634"/>
          <polygon points="56,19 32,32 32,39 56,26" fill="#2f7826"/>
          <rect x="14" y="34" width="6" height="6" fill="#6a4526"/>
          <rect x="38" y="37" width="6" height="6" fill="#4c3019"/>
        </svg>`,
      files: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <path d="M6 18 a6 6 0 0 1 6-6 h14 l6 6 h20 a6 6 0 0 1 6 6 v26 a6 6 0 0 1-6 6 H12 a6 6 0 0 1-6-6 Z" fill="#38bdf8"/>
          <rect x="6" y="22" width="52" height="32" rx="6" fill="#0284c7"/>
          <rect x="10" y="25" width="44" height="4" rx="2" fill="#7dd3fc" opacity="0.55"/>
        </svg>`,
      gallery: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <defs>
            <linearGradient id="galBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#ff9933"/>
              <stop offset="52%" stop-color="#ec4899"/>
              <stop offset="100%" stop-color="#2563eb"/>
            </linearGradient>
          </defs>
          <rect x="5" y="7" width="54" height="50" rx="13" fill="url(#galBg)"/>
          <circle cx="21" cy="22" r="5.5" fill="#fef08a"/>
          <path d="M10 47 L24 31 L36 42 L44 34 L54 47 Z" fill="rgba(255,255,255,0.9)"/>
          <circle cx="46" cy="21" r="9" fill="rgba(12,43,110,0.88)"/>
          <polygon points="43.5,16.8 51,21 43.5,25.2" fill="#ffffff"/>
        </svg>`,
      terminal: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="5" y="9" width="54" height="46" rx="11" fill="#111827" stroke="#475569" stroke-width="2"/>
          <polyline points="17,24 27,32 17,40" fill="none" stroke="#ff9933" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="31" y1="40" x2="46" y2="40" stroke="#22c55e" stroke-width="4.2" stroke-linecap="round"/>
        </svg>`,
      settings: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="5" y="5" width="54" height="54" rx="15" fill="#334155"/>
          <circle cx="32" cy="32" r="14" fill="none" stroke="#e2e8f0" stroke-width="6" stroke-dasharray="7 5"/>
          <circle cx="32" cy="32" r="7" fill="#94a3b8"/>
        </svg>`,
      vscode: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#1e293b"/>
          <path d="M46 14 L22 36 L14 30 L10 33 L22 44 L46 50 L52 47 V17 Z" fill="#007acc"/>
          <path d="M46 14 L52 17 V47 L46 50 Z" fill="#38bdf8"/>
        </svg>`,
      supertuxkart: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="4" y="4" width="56" height="56" rx="15" fill="#fef3c7"/>
          <rect x="14" y="30" width="36" height="14" rx="6" fill="#dc2626"/>
          <circle cx="32" cy="24" r="9" fill="#1e293b"/>
          <circle cx="32" cy="24" r="4" fill="#facc15"/>
          <circle cx="20" cy="46" r="6" fill="#111827"/>
          <circle cx="44" cy="46" r="6" fill="#111827"/>
        </svg>`,
      libreoffice: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <path d="M14 8 H38 L50 20 V56 H14 Z" rx="6" fill="#ffffff" stroke="#2563eb" stroke-width="3.5"/>
          <polygon points="38,8 50,20 38,20" fill="#2563eb"/>
          <line x1="22" y1="30" x2="42" y2="30" stroke="#3b82f6" stroke-width="3.5" stroke-linecap="round"/>
          <line x1="22" y1="39" x2="42" y2="39" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>
          <line x1="22" y1="47" x2="34" y2="47" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>
        </svg>`,
      gimp: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="4" y="4" width="56" height="56" rx="15" fill="#475569"/>
          <ellipse cx="32" cy="34" rx="19" ry="14" fill="#92400e"/>
          <circle cx="25" cy="30" r="4" fill="#ffffff"/><circle cx="26" cy="30" r="2" fill="#0f172a"/>
          <circle cx="38" cy="30" r="4" fill="#ffffff"/><circle cx="39" cy="30" r="2" fill="#0f172a"/>
          <line x1="40" y1="44" x2="54" y2="52" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>
        </svg>`,
      firefox: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <circle cx="32" cy="32" r="26" fill="#ea580c"/>
          <circle cx="34" cy="32" r="15" fill="#2563eb"/>
          <path d="M18 22 C24 10, 44 10, 50 24 C42 18, 30 20, 26 30 Z" fill="#facc15"/>
        </svg>`,
      vlc: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="4" y="4" width="56" height="56" rx="15" fill="#fff7ed"/>
          <polygon points="32,10 47,48 17,48" fill="#f97316"/>
          <polygon points="24,28 40,28 43,36 21,36" fill="#ffffff"/>
          <rect x="12" y="47" width="40" height="7" rx="3" fill="#ea580c"/>
        </svg>`,
      retroarch: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="4" y="4" width="56" height="56" rx="15" fill="#1e1b4b"/>
          <rect x="14" y="24" width="36" height="18" rx="4" fill="#e2e8f0"/>
          <rect x="21" y="29" width="5" height="5" fill="#1e1b4b"/>
          <rect x="38" y="29" width="5" height="5" fill="#1e1b4b"/>
          <polygon points="10,44 18,30 18,44" fill="#e2e8f0"/>
          <polygon points="54,44 46,30 46,44" fill="#e2e8f0"/>
        </svg>`,
      steamlink: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <circle cx="32" cy="32" r="27" fill="#1d4ed8"/>
          <circle cx="40" cy="24" r="8" fill="none" stroke="#ffffff" stroke-width="4"/>
          <circle cx="24" cy="40" r="6" fill="#ffffff"/>
          <line x1="27" y1="37" x2="35" y2="29" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
        </svg>`,
      'python-ide': `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="4" y="4" width="56" height="56" rx="15" fill="#0f172a"/>
          <rect x="18" y="14" width="22" height="18" rx="6" fill="#3b82f6"/>
          <rect x="24" y="32" width="22" height="18" rx="6" fill="#facc15"/>
          <circle cx="24" cy="20" r="2.2" fill="#ffffff"/>
          <circle cx="40" cy="44" r="2.2" fill="#0f172a"/>
        </svg>`,
      gmail: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="4" y="10" width="56" height="44" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
          <path d="M10 48 V20 L32 36 L54 20 V48" fill="none" stroke="#ea4335" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M10 48 V22" stroke="#4285f4" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M54 48 V22" stroke="#34a853" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M40 29 L54 19" stroke="#fbbc05" stroke-width="6.5" stroke-linecap="round"/>
        </svg>`,
      outlook: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0078d4"/>
          <rect x="24" y="14" width="28" height="36" rx="4" fill="#50d9ff"/>
          <path d="M24 20 L38 30 L52 20" fill="none" stroke="#0078d4" stroke-width="2.5"/>
          <rect x="10" y="18" width="24" height="28" rx="4" fill="#0364b8"/>
          <circle cx="22" cy="32" r="7" fill="none" stroke="#ffffff" stroke-width="3.2"/>
        </svg>`,
      whatsapp: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="4" y="4" width="56" height="56" rx="16" fill="#22c55e"/>
          <path d="M32 14 A17 17 0 0 0 17 40 L14 50 L24 47 A17 17 0 1 0 32 14 Z" fill="none" stroke="#ffffff" stroke-width="3.8"/>
          <path d="M26 25 C26 29 31 35 37 36" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
        </svg>`,
      notion: `
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          <rect x="5" y="5" width="54" height="54" rx="13" fill="#ffffff" stroke="#1e293b" stroke-width="3"/>
          <path d="M21 44 V20 L41 44 V20" fill="none" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
    };
    if (map[id]) return map[id];
    if (/gmail/i.test(String(id))) return map.gmail;
    if (/outlook|hotmail/i.test(String(id))) return map.outlook;
    const letter = String(id || 'W').replace(/^web-/, '').charAt(0).toUpperCase() || 'W';
    return `
      <svg viewBox="0 0 64 64" width="100%" height="100%">
        <defs><linearGradient id="wa_${letter}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0078d4"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient></defs>
        <rect x="4" y="4" width="56" height="56" rx="15" fill="url(#wa_${letter})"/>
        <text x="32" y="41" text-anchor="middle" fill="#ffffff" font-family="Segoe UI,sans-serif" font-size="28" font-weight="700">${letter}</text>
      </svg>`;
  }

  return { ashokaChakra, indianFlag, avatar, oobeGlobe, oobeKeyboard, appIcon };
})();
