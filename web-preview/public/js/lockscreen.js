'use strict';

window.BharatLockScreen = (() => {
  let clockTimer = null;
  let callbacks = {};

  function formatIST() {
    const now = new Date();
    const timeStr = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(now).toUpperCase();

    const dateStr = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    }).format(now);

    return { timeStr, dateStr };
  }

  function updateClock() {
    const { timeStr, dateStr } = formatIST();
    const lockTime = document.getElementById('lock-time');
    const lockDate = document.getElementById('lock-date');
    const desktopClock = document.getElementById('desktop-clock');
    if (lockTime) lockTime.textContent = timeStr;
    if (lockDate) lockDate.textContent = dateStr;
    if (desktopClock) desktopClock.textContent = `${timeStr} IST`;
  }

  function syncUser(state) {
    const avatarEl = document.getElementById('lock-avatar');
    const welcomeEl = document.getElementById('lock-welcome');
    const wallpaperEl = document.getElementById('lock-wallpaper');
    if (avatarEl) avatarEl.innerHTML = window.BharatIcons.avatar(state.user.avatar || 'aarav');
    if (welcomeEl) welcomeEl.textContent = `Welcome, ${state.user.name || 'Aarav Sharma'}`;
    if (wallpaperEl && state.settings) {
      wallpaperEl.style.setProperty('--lock-blur', `${state.settings.wallpaperBlur ?? 18}px`);
    }
    const wifiIcon = document.querySelector('.lock-footer-status .status-icon-btn');
    if (wifiIcon && state.settings && state.settings.wifiNetwork) {
      wifiIcon.title = `Connected: ${state.settings.wifiNetwork}${state.settings.localIp ? ` (${state.settings.localIp})` : ''}`;
    }
  }

  function showPowerModal(mode) {
    const overlay = document.getElementById('power-overlay');
    const card = document.getElementById('power-modal-card');
    overlay.classList.remove('hidden');

    if (mode === 'emergency') {
      card.innerHTML = `
        <div style="width:52px;height:52px;color:#0d2b8a;">${window.BharatIcons.ashokaChakra('#0d2b8a')}</div>
        <h3>PranaOS Recovery &amp; Emergency</h3>
        <p style="font-size:0.86rem;color:#475569;line-height:1.5;">
          Demo credentials: <strong>prana</strong>, <strong>bharat</strong>, or <strong>1234</strong>.<br/>
          You can also reset and re-run the 11-Page User Setup cleanly.
        </p>
        <div style="display:flex;gap:10px;margin-top:6px;">
          <button id="pm-reopen-oobe" class="btn-primary-os" type="button">Run User Setup</button>
          <button id="pm-close" class="btn-secondary-os" type="button">Back to Lock Screen</button>
        </div>
      `;
      document.getElementById('pm-close').onclick = () => overlay.classList.add('hidden');
      document.getElementById('pm-reopen-oobe').onclick = () => {
        overlay.classList.add('hidden');
        if (callbacks.onRunOOBE) callbacks.onRunOOBE();
      };
    } else if (mode === 'restart') {
      card.innerHTML = `
        <div class="boot-chakra-spin" style="width:56px;height:56px;color:#0d2b8a;">${window.BharatIcons.ashokaChakra('#0d2b8a')}</div>
        <h3>Restarting PranaOS...</h3>
        <p style="font-size:0.84rem;color:#475569;">Safely stopping PipeWire &amp; Wayfire services</p>
      `;
      setTimeout(() => {
        overlay.classList.add('hidden');
        if (callbacks.onRestart) callbacks.onRestart();
      }, 1100);
    } else if (mode === 'shutdown') {
      card.innerHTML = `
        <div style="width:56px;height:56px;color:#0d2b8a;">${window.BharatIcons.ashokaChakra('#0d2b8a')}</div>
        <h3>PranaOS Powered Off</h3>
        <p style="font-size:0.86rem;color:#475569;">It is now safe to unplug your Raspberry Pi.</p>
        <button id="pm-poweron" class="btn-primary-os" type="button">Power On PranaOS</button>
      `;
      document.getElementById('pm-poweron').onclick = () => {
        overlay.classList.add('hidden');
        if (callbacks.onRestart) callbacks.onRestart();
      };
    }
  }

  function init(opts) {
    callbacks = opts || {};
    const watermark = document.getElementById('lock-chakra-watermark');
    if (watermark) watermark.innerHTML = window.BharatIcons.ashokaChakra('#ffffff');

    updateClock();
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(updateClock, 1000);

    const form = document.getElementById('lock-form');
    const input = document.getElementById('lock-password-input');
    const group = document.getElementById('lock-input-group');
    const errorEl = document.getElementById('lock-error');
    const eyeBtn = document.getElementById('lock-toggle-eye');

    eyeBtn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      eyeBtn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      eyeBtn.style.color = showing ? 'rgba(255,255,255,0.82)' : '#ff9933';
    });

    input.addEventListener('input', () => {
      if (errorEl.textContent) errorEl.textContent = '';
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorEl.textContent = '';
      const pwd = input.value;
      try {
        const res = await fetch('/api/auth/unlock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: pwd })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          errorEl.textContent = data.error || 'Incorrect password. Try bharat or 1234.';
          group.classList.remove('shake');
          void group.offsetWidth;
          group.classList.add('shake');
          input.select();
          return;
        }
        input.value = '';
        input.type = 'password';
        if (callbacks.onUnlock) callbacks.onUnlock();
      } catch (err) {
        errorEl.textContent = 'Connection error while verifying password.';
      }
    });

    document.getElementById('lock-btn-emergency').onclick = () => showPowerModal('emergency');
    document.getElementById('lock-btn-switch').onclick = () => {
      if (callbacks.onRunOOBE) callbacks.onRunOOBE();
    };
    document.getElementById('lock-btn-restart').onclick = () => showPowerModal('restart');
    document.getElementById('lock-btn-shutdown').onclick = () => showPowerModal('shutdown');
    document.getElementById('lock-footer-power').onclick = () => showPowerModal('shutdown');
  }

  function focusInput() {
    const input = document.getElementById('lock-password-input');
    const errorEl = document.getElementById('lock-error');
    if (errorEl) errorEl.textContent = '';
    if (input) {
      input.value = '';
      setTimeout(() => input.focus(), 180);
    }
  }

  return { init, syncUser, focusInput, showPowerModal };
})();
