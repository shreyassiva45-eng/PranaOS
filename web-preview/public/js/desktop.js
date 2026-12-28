'use strict';

window.BharatDesktop = (() => {
  const SYSTEM_APP_META = {
    'bharat-store': { name: 'Prana Store', shortName: 'Prana Store' },
    gallery: { name: 'Photos & Videos', shortName: 'Gallery' },
    files: { name: 'Files', shortName: 'Files' },
    terminal: { name: 'Terminal', shortName: 'Terminal' },
    settings: { name: 'Settings', shortName: 'Settings' }
  };

  let statsTimer = null;

  function getAppLabel(id, state) {
    if (SYSTEM_APP_META[id]) return SYSTEM_APP_META[id].shortName;
    const cat = (state.catalog || []).find((a) => a.id === id);
    return cat ? cat.shortName : id;
  }

  function toast(message) {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const item = document.createElement('div');
    item.className = 'toast';
    item.textContent = message;
    stack.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transition = 'opacity 0.25s';
      setTimeout(() => item.remove(), 260);
    }, 3000);
  }

  function renderDesktopIcons(state) {
    const container = document.getElementById('desktop-icons');
    if (!container) return;
    const iconIds = state.desktopIcons || [];
    container.innerHTML = iconIds.map((id) => `
      <button type="button" class="desktop-icon" data-launch-icon="${id}" title="Open ${getAppLabel(id, state)}">
        <span class="desktop-icon-art">${window.BharatIcons.appIcon(id)}</span>
        <span class="desktop-icon-label">${getAppLabel(id, state)}</span>
      </button>
    `).join('');

    container.querySelectorAll('[data-launch-icon]').forEach((btn) => {
      btn.addEventListener('click', () => window.BharatApps.launch(btn.dataset.launchIcon));
    });
  }

  function renderDock(state) {
    const dock = document.getElementById('dock-bar');
    if (!dock) return;
    const pinned = state.pinnedDock || [];

    const launcherHtml = `
      <button type="button" class="dock-item launcher-btn" id="dock-launcher-btn" title="BharatOS Apps Grid">
        ${window.BharatIcons.ashokaChakra('#0d2b8a')}
      </button>
    `;

    const pinnedHtml = pinned.map((id) => {
      const running = window.BharatWM.isOpen(id) ? 'running' : '';
      return `
        <button type="button" class="dock-item ${running}" data-dock-app="${id}" title="${getAppLabel(id, state)}">
          ${window.BharatIcons.appIcon(id)}
        </button>`;
    }).join('');

    const utilHtml = `
      <span class="dock-divider"></span>
      <button type="button" class="dock-utility-btn" id="dock-util-stats" title="System Stats &amp; Control Center">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line>
          <line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line>
          <line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line>
          <line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line>
          <line x1="17" y1="16" x2="23" y2="16"></line>
        </svg>
      </button>
      <button type="button" class="dock-utility-btn" id="dock-util-lock" title="Lock Screen">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="4" y="11" width="16" height="10" rx="2.5"></rect>
          <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
        </svg>
      </button>
    `;

    dock.innerHTML = launcherHtml + pinnedHtml + utilHtml;

    dock.querySelector('#dock-launcher-btn').onclick = () => toggleAppGrid();
    dock.querySelectorAll('[data-dock-app]').forEach((btn) => {
      btn.onclick = () => window.BharatApps.launch(btn.dataset.dockApp);
    });
    dock.querySelector('#dock-util-stats').onclick = () => toggleControlCenter();
    dock.querySelector('#dock-util-lock').onclick = () => window.BharatApp.lockSession();
  }

  function renderAppGrid(query = '') {
    const state = window.BharatApp.getState();
    const grid = document.getElementById('app-grid-items');
    const userLabel = document.getElementById('app-grid-user');
    if (!grid || !state) return;

    if (userLabel) userLabel.textContent = `${state.user.name} • ${state.user.country}`;

    const coreIds = ['bharat-store', 'gallery', 'files', 'terminal', 'settings'];
    const installedIds = state.installedApps || [];
    const allIds = Array.from(new Set([...coreIds, ...installedIds]));
    const q = query.trim().toLowerCase();

    const filtered = allIds.filter((id) => getAppLabel(id, state).toLowerCase().includes(q));
    grid.innerHTML = filtered.map((id) => `
      <button type="button" class="app-grid-tile" data-grid-launch="${id}">
        <span class="app-grid-tile-icon">${window.BharatIcons.appIcon(id)}</span>
        <span class="app-grid-tile-name">${getAppLabel(id, state)}</span>
      </button>
    `).join('');

    grid.querySelectorAll('[data-grid-launch]').forEach((btn) => {
      btn.onclick = () => window.BharatApps.launch(btn.dataset.gridLaunch);
    });
  }

  function toggleAppGrid(forceState) {
    const overlay = document.getElementById('app-grid-overlay');
    const open = typeof forceState === 'boolean' ? forceState : overlay.classList.contains('hidden');
    if (open) {
      document.getElementById('control-center').classList.add('hidden');
      const search = document.getElementById('app-grid-search');
      if (search) search.value = '';
      renderAppGrid('');
      overlay.classList.remove('hidden');
      if (search) setTimeout(() => search.focus(), 60);
    } else {
      overlay.classList.add('hidden');
    }
  }

  function toggleControlCenter(forceState) {
    const cc = document.getElementById('control-center');
    const open = typeof forceState === 'boolean' ? forceState : cc.classList.contains('hidden');
    if (open) {
      document.getElementById('app-grid-overlay').classList.add('hidden');
      cc.classList.remove('hidden');
      pollSystemStats();
    } else {
      cc.classList.add('hidden');
    }
  }

  function hideOverlays() {
    document.getElementById('app-grid-overlay').classList.add('hidden');
    document.getElementById('control-center').classList.add('hidden');
  }

  async function pollSystemStats() {
    try {
      const res = await fetch('/api/system/stats');
      const stats = await res.json();
      const cpu = document.getElementById('cc-cpu');
      const ram = document.getElementById('cc-ram');
      const temp = document.getElementById('cc-temp');
      const board = document.getElementById('cc-board');
      const wifiSub = document.getElementById('cc-wifi-sub');
      const wifiBtn = document.getElementById('cc-wifi-btn');
      const statusToggle = document.getElementById('status-control-toggle');
      const mbWifi = document.getElementById('menubar-wifi-name');
      if (cpu) cpu.textContent = `${stats.cpuPercent}%`;
      if (ram) ram.textContent = `${(stats.ramUsedMB / 1024).toFixed(1)} / ${(stats.ramTotalMB / 1024).toFixed(0)} GB`;
      if (temp) temp.textContent = `${stats.tempC}°C`;
      if (board) board.textContent = `${stats.wifiNetwork} (${stats.localIp})`;
      if (wifiSub) wifiSub.textContent = stats.wifiEnabled ? `${stats.wifiNetwork} • ${stats.wifiSignal || '100%'}` : 'Off';
      if (mbWifi) mbWifi.textContent = stats.wifiEnabled ? stats.wifiNetwork : 'Wi-Fi Off';
      if (wifiBtn) wifiBtn.classList.toggle('active', Boolean(stats.wifiEnabled));
      if (statusToggle) statusToggle.title = `Connected: ${stats.wifiNetwork} (${stats.localIp})`;
    } catch (e) {
      // Ignore transient polling errors
    }
  }

  function sync(state) {
    renderDesktopIcons(state);
    renderDock(state);
    const vol = document.getElementById('cc-volume');
    const volVal = document.getElementById('cc-volume-val');
    if (vol && state.settings) {
      vol.value = String(state.settings.volume ?? 72);
      if (volVal) volVal.textContent = `${vol.value}%`;
    }
    const wifiBtn = document.getElementById('cc-wifi-btn');
    const wifiSub = document.getElementById('cc-wifi-sub');
    if (wifiBtn && state.settings) {
      wifiBtn.classList.toggle('active', Boolean(state.settings.wifiEnabled));
      if (wifiSub) wifiSub.textContent = state.settings.wifiEnabled ? state.settings.wifiNetwork : 'Off';
    }
    const btBtn = document.getElementById('cc-bt-btn');
    const btSub = document.getElementById('cc-bt-sub');
    if (btBtn && state.settings) {
      btBtn.classList.toggle('active', Boolean(state.settings.bluetoothEnabled));
      if (btSub) btSub.textContent = state.settings.bluetoothEnabled ? 'Ready' : 'Off';
    }
  }

  function init() {
    const flag = document.getElementById('status-flag');
    if (flag) flag.innerHTML = window.BharatIcons.indianFlag();
    const wm = document.getElementById('desktop-chakra-watermark');
    if (wm) wm.innerHTML = window.BharatIcons.ashokaChakra('#ffffff');
    const gridChakra = document.getElementById('grid-chakra-icon');
    if (gridChakra) {
      gridChakra.style.cssText = 'width:34px;height:34px;display:inline-flex;';
      gridChakra.innerHTML = window.BharatIcons.ashokaChakra('#22d3ee');
    }
    const mbLogo = document.getElementById('menubar-logo');
    if (mbLogo) mbLogo.innerHTML = window.BharatIcons.ashokaChakra('#22d3ee');
    const mbBrand = document.getElementById('menubar-brand-btn');
    if (mbBrand) mbBrand.onclick = () => toggleAppGrid();
    document.querySelectorAll('[data-quick-open]').forEach((btn) => {
      btn.onclick = () => window.BharatApps.launch(btn.dataset.quickOpen);
    });

    document.getElementById('status-lock-btn').onclick = () => window.BharatApp.lockSession();
    document.getElementById('cc-lock-btn').onclick = () => window.BharatApp.lockSession();
    const statusToggle = document.getElementById('status-control-toggle');
    statusToggle.onclick = () => toggleControlCenter();
    statusToggle.ondblclick = () => window.BharatApps.openSettingsTab('wifi');
    document.getElementById('cc-settings-btn').onclick = () => window.BharatApps.openSettingsTab('account');
    document.getElementById('cc-open-wifi').onclick = () => {
      hideOverlays();
      window.BharatApps.openSettingsTab('wifi');
    };
    document.getElementById('cc-open-bt').onclick = () => {
      hideOverlays();
      window.BharatApps.openSettingsTab('bluetooth');
    };
    document.getElementById('cc-restart-btn').onclick = () => {
      hideOverlays();
      window.BharatLockScreen.showPowerModal('restart');
    };

    const volSlider = document.getElementById('cc-volume');
    volSlider.addEventListener('input', () => {
      document.getElementById('cc-volume-val').textContent = `${volSlider.value}%`;
    });
    volSlider.addEventListener('change', async () => {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ volume: Number(volSlider.value) })
      });
      const data = await res.json();
      if (data.ok) window.BharatApp.updateState(data.state);
    });

    const wifiBtn = document.getElementById('cc-wifi-btn');
    wifiBtn.title = 'Click to toggle Wi-Fi • Double-click to open all Wi-Fi networks';
    let wifiClickTimer = null;
    wifiBtn.onclick = () => {
      clearTimeout(wifiClickTimer);
      wifiClickTimer = setTimeout(async () => {
        const st = window.BharatApp.getState();
        const res = await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ wifiEnabled: !st.settings.wifiEnabled })
        });
        const data = await res.json();
        if (data.ok) window.BharatApp.updateState(data.state);
      }, 220);
    };
    wifiBtn.ondblclick = () => {
      clearTimeout(wifiClickTimer);
      hideOverlays();
      window.BharatApps.openSettingsTab('wifi');
    };

    const btBtn = document.getElementById('cc-bt-btn');
    btBtn.title = 'Click to toggle Bluetooth • Double-click to open Bluetooth devices';
    let btClickTimer = null;
    btBtn.onclick = () => {
      clearTimeout(btClickTimer);
      btClickTimer = setTimeout(async () => {
        const st = window.BharatApp.getState();
        const res = await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bluetoothEnabled: !st.settings.bluetoothEnabled })
        });
        const data = await res.json();
        if (data.ok) window.BharatApp.updateState(data.state);
      }, 220);
    };
    btBtn.ondblclick = () => {
      clearTimeout(btClickTimer);
      hideOverlays();
      window.BharatApps.openSettingsTab('bluetooth');
    };

    document.getElementById('app-grid-search').addEventListener('input', (e) => {
      renderAppGrid(e.target.value);
    });
    document.getElementById('grid-btn-store').onclick = () => window.BharatApps.launch('bharat-store');
    document.getElementById('grid-btn-lock').onclick = () => window.BharatApp.lockSession();
    document.getElementById('grid-btn-close').onclick = () => toggleAppGrid(false);
    document.getElementById('app-grid-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'app-grid-overlay') toggleAppGrid(false);
    });

    window.BharatWM.setOnChange(() => {
      const st = window.BharatApp.getState();
      if (st) renderDock(st);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideOverlays();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        const desktopActive = document.getElementById('desktop-screen').classList.contains('active');
        if (desktopActive) {
          e.preventDefault();
          window.BharatApp.lockSession();
        }
      }
    });

    if (statsTimer) clearInterval(statsTimer);
    pollSystemStats();
    statsTimer = setInterval(pollSystemStats, 5000);
  }

  return { init, sync, toast, hideOverlays, toggleAppGrid, toggleControlCenter };
})();
