'use strict';

window.BharatWM = (() => {
  const windows = new Map();
  let zCounter = 110;
  let onChangeCb = null;

  function stage() {
    return document.getElementById('window-stage');
  }

  function notifyChange() {
    if (typeof onChangeCb === 'function') {
      onChangeCb(Array.from(windows.keys()));
    }
  }

  function focusWindow(id) {
    windows.forEach((win, key) => {
      win.el.classList.toggle('focused', key === id);
    });
    const target = windows.get(id);
    if (!target) return;
    zCounter += 1;
    target.el.style.zIndex = String(zCounter);
    if (target.el.classList.contains('minimized')) {
      target.el.classList.remove('minimized');
    }
  }

  function closeWindow(id) {
    const win = windows.get(id);
    if (!win) return;
    win.el.remove();
    windows.delete(id);
    notifyChange();
  }

  function closeAll() {
    windows.forEach((win) => win.el.remove());
    windows.clear();
    notifyChange();
  }

  function minimizeWindow(id) {
    const win = windows.get(id);
    if (!win) return;
    win.el.classList.add('minimized');
    win.el.classList.remove('focused');
  }

  function toggleMaximize(id) {
    const win = windows.get(id);
    if (!win) return;
    win.el.classList.toggle('maximized');
    focusWindow(id);
  }

  function openWindow(opts) {
    const {
      id,
      title,
      iconHtml = '',
      width = 760,
      height = 500,
      x,
      y,
      contentEl
    } = opts;

    if (windows.has(id)) {
      const existing = windows.get(id);
      existing.el.classList.remove('minimized');
      focusWindow(id);
      return existing;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const clampedW = Math.min(width, vw - 40);
    const clampedH = Math.min(height, vh - 130);
    const offsetCount = windows.size % 6;
    const startX = typeof x === 'number' ? x : Math.max(24, Math.round((vw - clampedW) / 2) + offsetCount * 22);
    const startY = typeof y === 'number' ? y : Math.max(58, Math.round((vh - clampedH) / 2 - 20) + offsetCount * 18);

    const el = document.createElement('div');
    el.className = 'os-window focused';
    el.dataset.winId = id;
    el.style.width = `${clampedW}px`;
    el.style.height = `${clampedH}px`;
    el.style.left = `${Math.min(startX, Math.max(16, vw - clampedW - 16))}px`;
    el.style.top = `${Math.min(startY, Math.max(54, vh - clampedH - 94))}px`;
    zCounter += 1;
    el.style.zIndex = String(zCounter);

    el.innerHTML = `
      <div class="win-titlebar">
        <div class="win-traffic-lights">
          <button type="button" class="win-dot close" title="Close" aria-label="Close ${title}"></button>
          <button type="button" class="win-dot min" title="Minimize" aria-label="Minimize ${title}"></button>
          <button type="button" class="win-dot max" title="Maximize" aria-label="Maximize ${title}"></button>
        </div>
        <div class="win-title">
          <span class="win-title-icon">${iconHtml}</span>
          <span>${title}</span>
        </div>
        <div style="width:52px;"></div>
      </div>
      <div class="win-body"></div>
      <div class="win-resize-handle" title="Resize"></div>
    `;

    const bodyEl = el.querySelector('.win-body');
    if (contentEl instanceof HTMLElement) {
      bodyEl.appendChild(contentEl);
    } else if (typeof contentEl === 'string') {
      bodyEl.innerHTML = contentEl;
    }

    el.addEventListener('mousedown', () => focusWindow(id));
    el.querySelector('.win-dot.close').addEventListener('click', (e) => {
      e.stopPropagation();
      closeWindow(id);
    });
    el.querySelector('.win-dot.min').addEventListener('click', (e) => {
      e.stopPropagation();
      minimizeWindow(id);
    });
    el.querySelector('.win-dot.max').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMaximize(id);
    });

    const titlebar = el.querySelector('.win-titlebar');
    titlebar.addEventListener('dblclick', () => toggleMaximize(id));

    titlebar.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      if (el.classList.contains('maximized')) return;
      focusWindow(id);
      const rect = el.getBoundingClientRect();
      const shiftX = e.clientX - rect.left;
      const shiftY = e.clientY - rect.top;

      function onMove(ev) {
        const nextLeft = Math.max(-rect.width + 120, Math.min(window.innerWidth - 120, ev.clientX - shiftX));
        const nextTop = Math.max(48, Math.min(window.innerHeight - 110, ev.clientY - shiftY));
        el.style.left = `${nextLeft}px`;
        el.style.top = `${nextTop}px`;
      }

      function onUp() {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      }

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    const resizer = el.querySelector('.win-resize-handle');
    resizer.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      if (el.classList.contains('maximized')) return;
      focusWindow(id);
      const startW = el.offsetWidth;
      const startH = el.offsetHeight;
      const sx = e.clientX;
      const sy = e.clientY;

      function onResize(ev) {
        const nw = Math.max(360, Math.min(window.innerWidth - 32, startW + (ev.clientX - sx)));
        const nh = Math.max(260, Math.min(window.innerHeight - 110, startH + (ev.clientY - sy)));
        el.style.width = `${nw}px`;
        el.style.height = `${nh}px`;
      }

      function onStop() {
        window.removeEventListener('mousemove', onResize);
        window.removeEventListener('mouseup', onStop);
      }

      window.addEventListener('mousemove', onResize);
      window.addEventListener('mouseup', onStop);
    });

    stage().appendChild(el);
    const winObj = { id, el, bodyEl };
    windows.set(id, winObj);
    focusWindow(id);
    notifyChange();
    return winObj;
  }

  function isOpen(id) {
    return windows.has(id);
  }

  function setOnChange(cb) {
    onChangeCb = cb;
  }

  return { openWindow, closeWindow, closeAll, focusWindow, minimizeWindow, toggleMaximize, isOpen, setOnChange };
})();
