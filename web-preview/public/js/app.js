'use strict';

window.BharatApp = (() => {
  let state = null;
  let hasOpenedInitialStore = false;

  function showScreen(screenId) {
    ['boot-screen', 'oobe-screen', 'lock-screen', 'desktop-screen'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('active', id === screenId);
    });
  }

  function getState() {
    return state;
  }

  function updateState(nextState) {
    state = nextState;
    window.BharatLockScreen.syncUser(state);
    window.BharatDesktop.sync(state);
    window.BharatStore.refreshIfOpen();
  }

  function lockSession() {
    window.BharatDesktop.hideOverlays();
    window.BharatLockScreen.syncUser(state);
    showScreen('lock-screen');
    window.BharatLockScreen.focusInput();
  }

  function unlockToDesktop() {
    window.BharatDesktop.sync(state);
    showScreen('desktop-screen');
    if (!hasOpenedInitialStore) {
      hasOpenedInitialStore = true;
      setTimeout(() => {
        window.BharatStore.open();
      }, 220);
    }
  }

  function runOOBE() {
    window.BharatDesktop.hideOverlays();
    window.BharatOOBE.open(state);
    showScreen('oobe-screen');
  }

  async function runBootSequence() {
    showScreen('boot-screen');
    const chakra = document.getElementById('boot-chakra');
    const fill = document.getElementById('boot-progress-fill');
    const status = document.getElementById('boot-status');
    if (chakra) chakra.innerHTML = window.BharatIcons.ashokaChakra('#ffffff');

    const stages = [
      { pct: 28, msg: 'Awakening PranaOS ARM64 kernel & Mesa V3D GPU...' },
      { pct: 64, msg: 'Starting PipeWire audio & Asia/Kolkata (IST) clock...' },
      { pct: 100, msg: 'PranaOS Ready — Made in India' }
    ];

    for (const s of stages) {
      if (fill) fill.style.width = `${s.pct}%`;
      if (status) status.textContent = s.msg;
      await new Promise((r) => setTimeout(r, 340));
    }

    if (!state.setupCompleted) {
      runOOBE();
    } else {
      lockSession();
    }
  }

  async function boot() {
    try {
      const res = await fetch('/api/state');
      state = await res.json();
    } catch (err) {
      console.error('Failed to fetch /api/state:', err);
      return;
    }

    window.BharatDesktop.init();
    window.BharatOOBE.init(state, (updatedState) => {
      updateState(updatedState);
      lockSession();
    });
    window.BharatLockScreen.init({
      onUnlock: () => unlockToDesktop(),
      onRunOOBE: () => runOOBE(),
      onRestart: () => {
        window.BharatWM.closeAll();
        hasOpenedInitialStore = false;
        runBootSequence();
      }
    });

    window.BharatLockScreen.syncUser(state);
    window.BharatDesktop.sync(state);
    await runBootSequence();
  }

  document.addEventListener('DOMContentLoaded', boot);

  return { getState, updateState, lockSession, runOOBE };
})();
