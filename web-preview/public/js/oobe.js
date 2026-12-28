'use strict';

window.BharatOOBE = (() => {
  const TOTAL_STEPS = 11;

  const COUNTRIES = [
    { name: 'Australia', tz: 'Australia/Sydney' },
    { name: 'Canada', tz: 'America/Toronto' },
    { name: 'Germany', tz: 'Europe/Berlin' },
    { name: 'India', tz: 'Asia/Kolkata', badge: 'Recommended • IST' },
    { name: 'Indonesia', tz: 'Asia/Jakarta' },
    { name: 'Japan', tz: 'Asia/Tokyo' },
    { name: 'Nepal', tz: 'Asia/Kathmandu' },
    { name: 'Singapore', tz: 'Asia/Singapore' },
    { name: 'Sri Lanka', tz: 'Asia/Colombo' },
    { name: 'United Arab Emirates', tz: 'Asia/Dubai' },
    { name: 'United Kingdom', tz: 'Europe/London' },
    { name: 'United States', tz: 'America/New_York' }
  ];

  const LANGUAGES = [
    { name: 'English (India)', keyboard: 'English (India) + Hindi InScript' },
    { name: 'हिन्दी (Hindi)', keyboard: 'Hindi InScript (Devanagari)' },
    { name: 'தமிழ் (Tamil)', keyboard: 'Tamil 99 + English' },
    { name: 'मराठी (Marathi)', keyboard: 'Marathi InScript + English' },
    { name: 'বাংলা (Bengali)', keyboard: 'Bengali Probhat + English' },
    { name: 'తెలుగు (Telugu)', keyboard: 'Telugu InScript + English' }
  ];

  const OPTIONAL_APPS = [
    { id: 'outlook', label: 'Microsoft Outlook (Email & Calendar)', sub: 'Web App (PWA)' },
    { id: 'vscode', label: 'VS Code (Developer Tools)', sub: 'ARM64 Editor' },
    { id: 'whatsapp', label: 'WhatsApp Web (Messaging)', sub: 'Web App (PWA)' },
    { id: 'supertuxkart', label: 'SuperTuxKart (3D Racing Game)', sub: 'ARM64 Game' },
    { id: 'notion', label: 'Notion Workspace (Notes & Docs)', sub: 'Web App (PWA)' },
    { id: 'vlc', label: 'VLC Media Player', sub: 'HD Video & Audio' }
  ];

  let step = 0;
  let scannedWifi = [];
  let draft = {
    country: 'India',
    timezone: 'Asia/Kolkata',
    language: 'English (India)',
    keyboard: 'English (India) + Hindi InScript',
    wifiNetwork: '',
    licenseAccepted: true,
    deviceName: 'pranaos-rpi5',
    email: '',
    name: 'Aarav Sharma',
    avatar: 'aarav',
    password: '',
    pin: '',
    privacy: {
      autoTimeIST: true,
      locationServices: false,
      diagnostics: false,
      widevineDRM: true
    },
    selectedApps: ['outlook']
  };
  let onCompleteCb = null;

  function els() {
    return {
      brandIcon: document.getElementById('oobe-brand-icon'),
      dotsWrap: document.getElementById('oobe-step-dots'),
      illustration: document.getElementById('oobe-illustration'),
      caption: document.getElementById('oobe-caption'),
      heading: document.getElementById('oobe-heading'),
      subtext: document.getElementById('oobe-subtext'),
      content: document.getElementById('oobe-step-content'),
      backBtn: document.getElementById('oobe-back-btn'),
      skipBtn: document.getElementById('oobe-skip-btn'),
      nextBtn: document.getElementById('oobe-next-btn')
    };
  }

  function escapeAttr(val) {
    return String(val || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function stepArt(kind) {
    const svgMap = {
      wifi: `<svg viewBox="0 0 220 220" width="100%" height="100%"><circle cx="110" cy="110" r="82" fill="#e0f2fe"/><path d="M54 96 A78 78 0 0 1 166 96" fill="none" stroke="#0284c7" stroke-width="12" stroke-linecap="round"/><path d="M76 122 A48 48 0 0 1 144 122" fill="none" stroke="#2563eb" stroke-width="12" stroke-linecap="round"/><circle cx="110" cy="148" r="11" fill="#0c2b6e"/></svg>`,
      shield: `<svg viewBox="0 0 220 220" width="100%" height="100%"><path d="M110 26 L176 52 V112 C176 154 146 184 110 198 C74 184 44 154 44 112 V52 Z" fill="#1d4ed8"/><path d="M84 114 L103 133 L140 90" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      device: `<svg viewBox="0 0 220 220" width="100%" height="100%"><rect x="34" y="48" width="152" height="102" rx="14" fill="#0f172a"/><rect x="46" y="60" width="128" height="78" rx="8" fill="#2563eb"/><rect x="86" y="150" width="48" height="14" fill="#64748b"/><rect x="64" y="164" width="92" height="10" rx="5" fill="#94a3b8"/></svg>`,
      email: `<svg viewBox="0 0 220 220" width="100%" height="100%"><rect x="30" y="54" width="160" height="112" rx="18" fill="#0078d4"/><path d="M36 64 L110 118 L184 64" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      lock: `<svg viewBox="0 0 220 220" width="100%" height="100%"><circle cx="110" cy="110" r="82" fill="#fff7ed"/><rect x="66" y="98" width="88" height="66" rx="14" fill="#ff7a18"/><path d="M82 98 V76 A28 28 0 0 1 138 76 V98" fill="none" stroke="#0c2b6e" stroke-width="12" stroke-linecap="round"/><circle cx="110" cy="130" r="9" fill="#ffffff"/></svg>`,
      apps: `<svg viewBox="0 0 220 220" width="100%" height="100%"><rect x="42" y="42" width="60" height="60" rx="14" fill="#ff9933"/><rect x="118" y="42" width="60" height="60" rx="14" fill="#2563eb"/><rect x="42" y="118" width="60" height="60" rx="14" fill="#138808"/><rect x="118" y="118" width="60" height="60" rx="14" fill="#7c3aed"/></svg>`,
      ready: `<svg viewBox="0 0 220 220" width="100%" height="100%"><circle cx="110" cy="110" r="82" fill="#dcfce7"/><path d="M74 114 L98 138 L148 84" fill="none" stroke="#138808" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    };
    return svgMap[kind] || window.BharatIcons.oobeGlobe();
  }

  function renderDots(ui) {
    let dotsHtml = `<span style="font-size:0.78rem;font-weight:700;color:#475569;margin-right:8px;">Page ${step + 1} of ${TOTAL_STEPS}</span>`;
    for (let i = 0; i < TOTAL_STEPS; i++) {
      const cls = i === step ? 'active' : i < step ? 'done' : '';
      dotsHtml += `<span class="dot ${cls}"></span>`;
    }
    ui.dotsWrap.innerHTML = dotsHtml;
  }

  async function loadWifiForOOBE() {
    try {
      const res = await fetch('/api/network/wifi-scan');
      const data = await res.json();
      if (data.ok && Array.isArray(data.networks)) {
        scannedWifi = data.networks;
        if (!draft.wifiNetwork && data.activeSsid) {
          draft.wifiNetwork = data.activeSsid;
        }
      }
    } catch (_) {}
  }

  function renderStep() {
    const ui = els();
    renderDots(ui);
    ui.backBtn.classList.toggle('hidden', step === 0);

    // PAGE 1: Country or Region
    if (step === 0) {
      ui.illustration.innerHTML = window.BharatIcons.oobeGlobe();
      ui.caption.textContent = 'PranaOS 1.0 (Vayu) • Made in India';
      ui.heading.textContent = 'Is this the right country or region?';
      ui.subtext.textContent = 'Sets regional formats and Indian Standard Time (IST).';
      ui.nextBtn.textContent = 'Yes';

      ui.content.innerHTML = `<div class="oobe-list">${COUNTRIES.map((c) => `
        <button type="button" class="oobe-option ${c.name === draft.country ? 'selected' : ''}" data-country="${c.name}" data-tz="${c.tz}">
          <span>${c.name}</span>${c.badge ? `<span class="oobe-option-sub">${c.badge}</span>` : ''}
        </button>`).join('')}</div>`;
      ui.content.querySelectorAll('.oobe-option').forEach((btn) => {
        btn.onclick = () => {
          draft.country = btn.dataset.country;
          draft.timezone = btn.dataset.tz || 'Asia/Kolkata';
          renderStep();
        };
      });
      const active = ui.content.querySelector('.oobe-option.selected');
      if (active) active.scrollIntoView({ block: 'center', behavior: 'instant' });
      return;
    }

    // PAGE 2: Keyboard & Language
    if (step === 1) {
      ui.illustration.innerHTML = window.BharatIcons.oobeKeyboard();
      ui.caption.textContent = `Region: ${draft.country}`;
      ui.heading.textContent = 'Is this the right keyboard layout?';
      ui.subtext.textContent = 'Includes built-in Indian language scripts and Noto fonts.';
      ui.nextBtn.textContent = 'Yes';

      ui.content.innerHTML = `
        <div class="oobe-list">${LANGUAGES.map((l) => `
          <button type="button" class="oobe-option ${l.name === draft.language ? 'selected' : ''}" data-lang="${l.name}" data-kb="${l.keyboard}">
            <span>${l.name}</span><span class="oobe-option-sub">${l.keyboard}</span>
          </button>`).join('')}</div>
        <div class="oobe-tz-chip">Timezone: ${draft.timezone} (IST)</div>`;
      ui.content.querySelectorAll('.oobe-option').forEach((btn) => {
        btn.onclick = () => {
          draft.language = btn.dataset.lang;
          draft.keyboard = btn.dataset.kb;
          renderStep();
        };
      });
      return;
    }

    // PAGE 3: Connect to Wi-Fi Network
    if (step === 2) {
      ui.illustration.innerHTML = stepArt('wifi');
      ui.caption.textContent = 'Local Host Internet Detected';
      ui.heading.textContent = "Let's connect you to a network";
      ui.subtext.textContent = 'Choose your Wi-Fi network to use local internet, Prana Store, and web apps.';
      ui.nextBtn.textContent = 'Next';

      const list = scannedWifi.length ? scannedWifi : [{ ssid: draft.wifiNetwork || 'Local Host Wi-Fi', security: 'WPA2-Personal', signal: '100%', connected: true }];
      if (!draft.wifiNetwork && list[0]) draft.wifiNetwork = list[0].ssid;

      ui.content.innerHTML = `<div class="oobe-list">${list.map((n) => `
        <button type="button" class="oobe-option ${n.ssid === draft.wifiNetwork ? 'selected' : ''}" data-ssid="${escapeAttr(n.ssid)}">
          <span>${escapeAttr(n.ssid)}</span>
          <span class="oobe-option-sub">${n.signal || '100%'} • ${n.connected ? 'Connected' : n.security}</span>
        </button>`).join('')}</div>`;
      ui.content.querySelectorAll('.oobe-option').forEach((btn) => {
        btn.onclick = () => {
          draft.wifiNetwork = btn.dataset.ssid;
          renderStep();
        };
      });
      return;
    }

    // PAGE 4: License Agreement
    if (step === 3) {
      ui.illustration.innerHTML = stepArt('shield');
      ui.caption.textContent = 'Open Source • Made in India';
      ui.heading.textContent = 'Please review the License Agreement';
      ui.subtext.textContent = 'PranaOS is free, open-source Linux software built for Raspberry Pi ARM64.';
      ui.nextBtn.textContent = 'Accept';

      ui.content.innerHTML = `
        <div style="max-height:230px;overflow-y:auto;padding:14px;border-radius:8px;border:1px solid #d5dfed;background:#f8fafc;font-size:0.82rem;color:#334155;line-height:1.58;">
          <strong>PranaOS 1.0 (Vayu) Software License &amp; Terms</strong><br/><br/>
          1. PranaOS is built upon Debian ARM64, Raspberry Pi OS kernels, Mesa V3D, PipeWire, XFCE, and open-source packages licensed under GNU GPLv3 and MIT licenses.<br/><br/>
          2. Your files, downloads, photos, videos, and account credentials are stored locally in internal storage on your device.<br/><br/>
          3. Third-party apps installed from Prana Store (Chromium, Canva, Gmail, Outlook, Minecraft via Prism Launcher) remain subject to their respective publishers' terms.
        </div>`;
      return;
    }

    // PAGE 5: Name Your Device
    if (step === 4) {
      ui.illustration.innerHTML = stepArt('device');
      ui.caption.textContent = `Hostname: ${draft.deviceName || 'bharatos-rpi5'}`;
      ui.heading.textContent = 'Let\'s name your device';
      ui.subtext.textContent = 'Make it easy to identify your Raspberry Pi on your Wi-Fi and Bluetooth network.';
      ui.nextBtn.textContent = 'Next';

      ui.content.innerHTML = `
        <div class="oobe-form-stack">
          <div class="oobe-field">
            <label for="oobe-device-input">Device Name</label>
            <input id="oobe-device-input" type="text" value="${escapeAttr(draft.deviceName)}" placeholder="e.g. bharatos-rpi5" maxlength="24" />
            <div class="oobe-hint">Letters, numbers, and hyphens only (no spaces).</div>
          </div>
        </div>`;
      const devInput = document.getElementById('oobe-device-input');
      devInput.oninput = () => {
        draft.deviceName = devInput.value.replace(/[^a-zA-Z0-9-]/g, '');
        ui.caption.textContent = `Hostname: ${draft.deviceName || 'bharatos-rpi5'}`;
      };
      return;
    }

    // PAGE 6: Enter Your Email (Account Sign-In)
    if (step === 5) {
      ui.illustration.innerHTML = stepArt('email');
      ui.caption.textContent = 'Sync Email, Outlook & Bharat Store';
      ui.heading.textContent = 'Enter your email address';
      ui.subtext.textContent = 'Link your email (Outlook, Gmail, or BharatOS ID) for quick web app sign-in and account recovery.';
      ui.nextBtn.textContent = 'Next';

      ui.content.innerHTML = `
        <div class="oobe-form-stack">
          <div class="oobe-field">
            <label for="oobe-email-input">Email Address</label>
            <input id="oobe-email-input" type="email" value="${escapeAttr(draft.email)}" placeholder="e.g. aarav.sharma@outlook.com" />
            <div class="oobe-hint">You can leave this blank to use an offline local BharatOS account.</div>
          </div>
        </div>`;
      const emInput = document.getElementById('oobe-email-input');
      emInput.oninput = () => { draft.email = emInput.value; };
      setTimeout(() => emInput.focus(), 60);
      return;
    }

    // PAGE 7: User Profile & Avatar
    if (step === 6) {
      ui.illustration.innerHTML = `<div style="width:168px;height:168px;border-radius:50%;overflow:hidden;box-shadow:0 16px 38px rgba(13,43,138,0.22);border:5px solid #ffffff;">${window.BharatIcons.avatar(draft.avatar)}</div>`;
      ui.caption.textContent = `${draft.name || 'Aarav Sharma'} • ${draft.email || 'Local Account'}`;
      ui.heading.textContent = "Who's going to use this PranaOS PC?";
      ui.subtext.textContent = 'Choose your display name and profile picture shown on the Lock Screen.';
      ui.nextBtn.textContent = 'Next';

      ui.content.innerHTML = `
        <div class="oobe-form-stack">
          <div class="oobe-field">
            <label for="oobe-name-input">Full Name</label>
            <input id="oobe-name-input" type="text" value="${escapeAttr(draft.name)}" placeholder="e.g. Aarav Sharma" maxlength="40" />
          </div>
          <div class="oobe-field">
            <label>Choose Profile Avatar</label>
            <div class="oobe-avatar-picker">
              ${['aarav', 'ananya', 'rohan'].map((av) => `
                <button type="button" class="oobe-avatar-choice ${draft.avatar === av ? 'selected' : ''}" data-avatar="${av}">
                  ${window.BharatIcons.avatar(av)}
                </button>`).join('')}
            </div>
          </div>
        </div>`;
      const nameInput = document.getElementById('oobe-name-input');
      nameInput.oninput = () => {
        draft.name = nameInput.value;
        ui.caption.textContent = `${draft.name.trim() || 'Aarav Sharma'} • ${draft.email || 'Local Account'}`;
      };
      ui.content.querySelectorAll('.oobe-avatar-choice').forEach((btn) => {
        btn.onclick = () => { draft.avatar = btn.dataset.avatar; renderStep(); };
      });
      return;
    }

    // PAGE 8: Create Lock Screen Password & Quick PIN
    if (step === 7) {
      ui.illustration.innerHTML = stepArt('lock');
      ui.caption.textContent = 'PranaOS Security';
      ui.heading.textContent = 'Create a password & quick PIN';
      ui.subtext.textContent = 'Protect your PranaOS desktop on the Start / Lock Screen.';
      ui.nextBtn.textContent = 'Next';

      ui.content.innerHTML = `
        <div class="oobe-form-stack">
          <div class="oobe-field">
            <label for="oobe-pass-input">Account Password</label>
            <input id="oobe-pass-input" type="password" value="${escapeAttr(draft.password)}" placeholder="Leave blank to use demo password (prana or 1234)" />
          </div>
          <div class="oobe-field">
            <label for="oobe-pin-input">Quick Unlock PIN (Optional, 4–6 digits)</label>
            <input id="oobe-pin-input" type="password" value="${escapeAttr(draft.pin)}" placeholder="e.g. 2026" maxlength="6" />
            <div class="oobe-hint">You can unlock with your password, your PIN, or demo defaults (<strong>prana</strong> / <strong>bharat</strong> / <strong>1234</strong>).</div>
          </div>
        </div>`;
      document.getElementById('oobe-pass-input').oninput = (e) => { draft.password = e.target.value; };
      document.getElementById('oobe-pin-input').oninput = (e) => { draft.pin = e.target.value; };
      return;
    }

    // PAGE 9: Privacy Settings
    if (step === 8) {
      ui.illustration.innerHTML = stepArt('shield');
      ui.caption.textContent = 'Your Privacy, Your Control';
      ui.heading.textContent = 'Choose privacy settings for your device';
      ui.subtext.textContent = 'Toggle system permissions before entering BharatOS.';
      ui.nextBtn.textContent = 'Accept';

      const items = [
        { key: 'autoTimeIST', title: 'Automatic IST Clock (Asia/Kolkata)', desc: 'Keep system clock synced with Indian Standard Time.' },
        { key: 'widevineDRM', title: 'Widevine DRM for Chromium', desc: 'Enable HD playback on OTT & educational video platforms.' },
        { key: 'locationServices', title: 'Location Services', desc: 'Allow weather and maps apps to detect your city.' },
        { key: 'diagnostics', title: 'Optional Crash Diagnostics', desc: 'Send anonymous kernel crash logs to improve BharatOS.' }
      ];
      ui.content.innerHTML = `
        <div class="oobe-list">${items.map((it) => `
          <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 14px;border-radius:8px;border:1px solid #dbe4f0;background:#ffffff;cursor:pointer;">
            <div>
              <div style="font-size:0.88rem;font-weight:600;color:#1e293b;">${it.title}</div>
              <div style="font-size:0.75rem;color:#64748b;">${it.desc}</div>
            </div>
            <input type="checkbox" data-priv="${it.key}" ${draft.privacy[it.key] ? 'checked' : ''} style="width:18px;height:18px;accent-color:#0067c0;" />
          </label>`).join('')}</div>`;
      ui.content.querySelectorAll('[data-priv]').forEach((cb) => {
        cb.onchange = () => { draft.privacy[cb.dataset.priv] = cb.checked; };
      });
      return;
    }

    // PAGE 10: Customize Experience & Starter Web Apps
    if (step === 9) {
      ui.illustration.innerHTML = stepArt('apps');
      ui.caption.textContent = 'Personalize Bharat Store';
      ui.heading.textContent = 'Let\'s customize your BharatOS apps';
      ui.subtext.textContent = 'Chromium, Canva, Minecraft & Gallery are pre-installed. Pick extra apps to add now:';
      ui.nextBtn.textContent = 'Next';

      ui.content.innerHTML = `
        <div class="oobe-list">${OPTIONAL_APPS.map((app) => {
          const checked = draft.selectedApps.includes(app.id);
          return `
            <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border-radius:8px;border:1px solid ${checked ? '#0067c0' : '#dbe4f0'};background:${checked ? '#eff6ff' : '#ffffff'};cursor:pointer;">
              <div>
                <div style="font-size:0.86rem;font-weight:600;color:#1e293b;">${app.label}</div>
                <div style="font-size:0.74rem;color:#64748b;">${app.sub}</div>
              </div>
              <input type="checkbox" data-oobe-app="${app.id}" ${checked ? 'checked' : ''} style="width:18px;height:18px;accent-color:#0067c0;" />
            </label>`;
        }).join('')}</div>`;
      ui.content.querySelectorAll('[data-oobe-app]').forEach((cb) => {
        cb.onchange = () => {
          const id = cb.dataset.oobeApp;
          if (cb.checked && !draft.selectedApps.includes(id)) draft.selectedApps.push(id);
          if (!cb.checked) draft.selectedApps = draft.selectedApps.filter((x) => x !== id);
          renderStep();
        };
      });
      return;
    }

    // PAGE 11: Final Summary & Finish Setup
    ui.illustration.innerHTML = stepArt('ready');
    ui.caption.textContent = 'Almost there — Namaste!';
    ui.heading.textContent = 'Your PranaOS PC is ready!';
    ui.subtext.textContent = 'Review your setup choices below and click Finish Setup to enter PranaOS.';
    ui.nextBtn.textContent = 'Finish Setup';

    ui.content.innerHTML = `
      <div style="padding:16px;border-radius:10px;border:1px solid #dbe4f0;background:#f8fafc;display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:0.82rem;color:#1e293b;">
        <div><strong>Region:</strong> ${escapeAttr(draft.country)} (IST)</div>
        <div><strong>Language:</strong> ${escapeAttr(draft.language)}</div>
        <div><strong>Wi-Fi:</strong> ${escapeAttr(draft.wifiNetwork || 'Local Host Internet')}</div>
        <div><strong>Device:</strong> ${escapeAttr(draft.deviceName || 'bharatos-rpi5')}</div>
        <div><strong>User:</strong> ${escapeAttr(draft.name || 'Aarav Sharma')}</div>
        <div><strong>Email:</strong> ${escapeAttr(draft.email || 'Local Offline Account')}</div>
        <div style="grid-column:1 / -1;"><strong>Extra Apps Selected:</strong> ${draft.selectedApps.length ? draft.selectedApps.join(', ') : 'Default Core Suite'}</div>
      </div>`;
  }

  async function finishSetup() {
    const ui = els();
    ui.nextBtn.disabled = true;
    ui.nextBtn.textContent = 'Getting ready...';
    try {
      const res = await fetch('/api/oobe/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country: draft.country,
          timezone: draft.timezone || 'Asia/Kolkata',
          language: draft.language,
          keyboard: draft.keyboard,
          wifiNetwork: draft.wifiNetwork,
          deviceName: draft.deviceName || 'bharatos-rpi5',
          email: draft.email,
          name: draft.name.trim() || 'Aarav Sharma',
          avatar: draft.avatar,
          password: draft.password,
          pin: draft.pin,
          privacy: draft.privacy,
          selectedApps: draft.selectedApps
        })
      });
      const data = await res.json();
      if (data.ok && typeof onCompleteCb === 'function') {
        onCompleteCb(data.state);
      }
    } finally {
      ui.nextBtn.disabled = false;
    }
  }

  function init(initialState, onComplete) {
    onCompleteCb = onComplete;
    const ui = els();
    ui.brandIcon.innerHTML = window.BharatIcons.ashokaChakra('#0d2b8a');

    if (initialState && initialState.user) {
      draft.name = initialState.user.name || 'Aarav Sharma';
      draft.email = initialState.user.email || '';
      draft.deviceName = initialState.user.deviceName || 'bharatos-rpi5';
      draft.avatar = initialState.user.avatar || 'aarav';
      draft.country = initialState.user.country || 'India';
      draft.language = initialState.user.language || 'English (India)';
      if (initialState.settings && initialState.settings.wifiNetwork) {
        draft.wifiNetwork = initialState.settings.wifiNetwork;
      }
    }

    ui.backBtn.onclick = () => {
      if (step > 0) {
        step -= 1;
        renderStep();
      }
    };

    ui.nextBtn.onclick = () => {
      if (step < TOTAL_STEPS - 1) {
        step += 1;
        renderStep();
      } else {
        finishSetup();
      }
    };

    ui.skipBtn.onclick = () => {
      finishSetup();
    };
  }

  async function open(state) {
    step = 0;
    if (state && state.user) {
      draft.name = state.user.name || 'Aarav Sharma';
      draft.email = state.user.email || '';
      draft.deviceName = state.user.deviceName || 'bharatos-rpi5';
      draft.avatar = state.user.avatar || 'aarav';
      draft.country = state.user.country || 'India';
      draft.language = state.user.language || 'English (India)';
      draft.password = '';
      draft.pin = '';
    }
    renderStep();
    await loadWifiForOOBE();
    if (step === 2) renderStep();
  }

  return { init, open };
})();
