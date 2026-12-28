'use strict';

window.BharatApps = (() => {
  /* =========================================================
     1. CHROMIUM BROWSER (Multi-Tab + Live Web + Search + Proxy)
     ========================================================= */
  function openChromium() {
    const wrap = document.createElement('div');
    wrap.className = 'browser-shell';

    const SPEED_DIAL = [
      { title: 'Wikipedia', sub: 'Encyclopedia', url: 'https://en.wikipedia.org/wiki/India', mode: 'direct' },
      { title: 'OpenStreetMap', sub: 'India Maps', url: 'https://www.openstreetmap.org/export/embed.html?bbox=68.0%2C6.5%2C97.5%2C35.5&layer=mapnik', mode: 'direct' },
      { title: 'ISRO', sub: 'Space Agency', url: 'https://www.isro.gov.in/', mode: 'proxy' },
      { title: 'Raspberry Pi', sub: 'Official Docs', url: 'https://www.raspberrypi.com/documentation/', mode: 'proxy' },
      { title: 'Canva Studio', sub: 'Design App', url: 'bharatos://canva', mode: 'internal' },
      { title: 'Minecraft 3D', sub: 'Java Edition', url: 'bharatos://minecraft', mode: 'internal' },
      { title: 'PranaOS Docs', sub: 'ARM64 Guide', url: 'bharatos://docs', mode: 'internal' },
      { title: 'Bing Web', sub: 'Live Search', url: 'https://www.bing.com', mode: 'direct' }
    ];

    let tabSeq = 1;
    let tabs = [{ id: 1, title: 'New Tab', url: 'bharatos://home', history: ['bharatos://home'], idx: 0, useProxy: false }];
    let activeTabId = 1;

    wrap.innerHTML = `
      <div class="browser-tabs-bar" id="cr-tabs"></div>
      <div class="browser-toolbar">
        <button class="browser-nav-btn" id="cr-back" type="button" title="Back">&larr;</button>
        <button class="browser-nav-btn" id="cr-fwd" type="button" title="Forward">&rarr;</button>
        <button class="browser-nav-btn" id="cr-reload" type="button" title="Reload">&#x21bb;</button>
        <button class="browser-nav-btn" id="cr-home" type="button" title="Home">Home</button>
        <input class="browser-url-input" id="cr-url" placeholder="Type ANY URL (e.g. github.com, bbc.com, python.org) or search..." />
        <button class="browser-nav-btn" id="cr-go" type="button">Go</button>
        <button class="browser-nav-btn" id="cr-download" type="button" title="Download file/URL into BharatOS internal Downloads storage">&#8595; Download</button>
        <button class="browser-nav-btn" id="cr-install-webapp" type="button" title="Install current website as a BharatOS Desktop &amp; Dock app">+ App</button>
        <button class="browser-nav-btn" id="cr-proxy-toggle" type="button" title="Toggle BharatOS Proxy (ON by default so any site loads inside the window)">Proxy: ON</button>
        <button class="browser-nav-btn" id="cr-external" type="button" title="Open current URL in a full browser tab">Open &#8599;</button>
      </div>
      <div class="browser-bookmarks">
        <button class="browser-bm" data-go="bharatos://home" type="button">PranaOS Home</button>
        <button class="browser-bm" data-go="https://en.wikipedia.org/wiki/India" type="button">Wikipedia India</button>
        <button class="browser-bm" data-go="https://www.openstreetmap.org/export/embed.html?bbox=68.0%2C6.5%2C97.5%2C35.5&layer=mapnik" type="button">India Map</button>
        <button class="browser-bm" data-go="https://www.raspberrypi.com/documentation/" data-proxy="1" type="button">Raspberry Pi Docs</button>
        <button class="browser-bm" data-go="bharatos://docs" type="button">BharatOS ARM64</button>
      </div>
      <div class="browser-viewport" id="cr-view"></div>
    `;

    const tabsEl = wrap.querySelector('#cr-tabs');
    const urlInput = wrap.querySelector('#cr-url');
    const view = wrap.querySelector('#cr-view');
    const proxyBtn = wrap.querySelector('#cr-proxy-toggle');

    function currentTab() {
      return tabs.find((t) => t.id === activeTabId) || tabs[0];
    }

    function escapeHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function renderTabs() {
      tabsEl.innerHTML = tabs.map((t) => `
        <button type="button" class="browser-tab ${t.id === activeTabId ? 'active' : ''}" data-tab-id="${t.id}">
          <span class="browser-tab-title">${escapeHtml(t.title)}</span>
          ${tabs.length > 1 ? `<span class="browser-tab-close" data-close-tab="${t.id}">&times;</span>` : ''}
        </button>
      `).join('') + `<button type="button" class="browser-tab-add" id="cr-new-tab" title="New Tab">+</button>`;

      tabsEl.querySelectorAll('[data-tab-id]').forEach((btn) => {
        btn.onclick = (e) => {
          const closeId = e.target.dataset.closeTab;
          if (closeId) {
            const num = Number(closeId);
            tabs = tabs.filter((t) => t.id !== num);
            if (activeTabId === num) activeTabId = tabs[tabs.length - 1].id;
            renderTabs();
            renderViewport();
            return;
          }
          activeTabId = Number(btn.dataset.tabId);
          renderTabs();
          renderViewport();
        };
      });
      tabsEl.querySelector('#cr-new-tab').onclick = () => {
        tabSeq += 1;
        tabs.push({ id: tabSeq, title: 'New Tab', url: 'bharatos://home', history: ['bharatos://home'], idx: 0, useProxy: false });
        activeTabId = tabSeq;
        renderTabs();
        renderViewport();
      };
    }

    function normalizeTarget(raw) {
      const s = String(raw || '').trim();
      if (!s) return { type: 'internal', url: 'bharatos://home' };
      if (s.startsWith('bharatos://')) return { type: 'internal', url: s };
      if (/^https?:\/\//i.test(s)) return { type: 'url', url: s };
      if (/^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?(\/.*)?$/i.test(s)) {
        return { type: 'url', url: `http://${s}`, isLocal: true };
      }
      if (!/\s/.test(s) && /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(s)) {
        return { type: 'url', url: `https://${s}` };
      }
      return { type: 'search', query: s, url: `bharatos://search?q=${encodeURIComponent(s)}` };
    }

    async function renderSearchPage(query) {
      view.innerHTML = `<div class="browser-search-results"><p style="color:#475569;">Searching live web for <strong>${escapeHtml(query)}</strong>...</p></div>`;
      try {
        const res = await fetch(`/api/browser/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        const items = data.results || [];
        view.innerHTML = `
          <div class="browser-search-results">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <h3 style="color:#0c2b6e;">Results for "${escapeHtml(query)}"</h3>
              <div style="display:flex;gap:8px;">
                <button type="button" class="browser-nav-btn" id="sr-open-google">Search on Google &#8599;</button>
                <button type="button" class="browser-nav-btn" id="sr-open-yt">YouTube &#8599;</button>
              </div>
            </div>
            ${items.length === 0 ? `
              <div class="search-result-card">
                <p style="font-size:0.86rem;color:#475569;">No instant results returned. Click <strong>Search on Google &#8599;</strong> above to view full live results.</p>
              </div>
            ` : items.map((item) => `
              <article class="search-result-card">
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
                  <div style="min-width:0;">
                    <h4 data-open-url="${escapeHtml(item.url)}">${escapeHtml(item.title)}</h4>
                    <div style="font-size:0.74rem;color:#15803d;margin-bottom:5px;word-break:break-all;">${escapeHtml(item.url)} &bull; ${escapeHtml(item.source)}</div>
                  </div>
                  <div style="display:flex;gap:5px;flex-shrink:0;">
                    <button type="button" class="browser-nav-btn" data-pop-url="${escapeHtml(item.url)}" title="Open in full browser tab">Open &#8599;</button>
                    <button type="button" class="browser-nav-btn" data-pin-url="${escapeHtml(item.url)}" data-pin-name="${escapeHtml(item.source)}" title="Install as BharatOS App">+ App</button>
                  </div>
                </div>
                <p style="font-size:0.83rem;color:#334155;line-height:1.45;">${escapeHtml(item.snippet)}</p>
              </article>
            `).join('')}
          </div>`;

        view.querySelector('#sr-open-google').onclick = () => window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank', 'noopener');
        view.querySelector('#sr-open-yt').onclick = () => window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, '_blank', 'noopener');
        view.querySelectorAll('[data-open-url]').forEach((h) => {
          h.onclick = () => navigate(h.dataset.openUrl, true);
        });
        view.querySelectorAll('[data-pop-url]').forEach((b) => {
          b.onclick = () => window.open(b.dataset.popUrl, '_blank', 'noopener');
        });
        view.querySelectorAll('[data-pin-url]').forEach((b) => {
          b.onclick = async () => {
            const r = await fetch('/api/store/install-web-app', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: b.dataset.pinName, url: b.dataset.pinUrl })
            });
            const d = await r.json();
            if (r.ok && d.ok) {
              window.BharatApp.updateState(d.state);
              window.BharatDesktop.toast(`Installed ${d.app.name} onto Desktop & Dock!`);
            }
          };
        });
      } catch (_) {
        view.innerHTML = `<div class="browser-search-results"><p>Unable to reach search backend. Try opening <a href="https://www.google.com/search?q=${encodeURIComponent(query)}" target="_blank" rel="noopener">Google Search</a>.</p></div>`;
      }
    }

    function renderViewport() {
      const tab = currentTab();
      urlInput.value = tab.url;
      proxyBtn.textContent = tab.useProxy ? 'Proxy: ON' : 'Proxy: Auto';

      if (tab.url === 'bharatos://canva') {
        launch('canva');
        tab.url = 'bharatos://home';
      }
      if (tab.url === 'bharatos://minecraft') {
        launch('minecraft');
        tab.url = 'bharatos://home';
      }

      if (tab.url === 'bharatos://home') {
        const st = window.BharatApp.getState();
        const netLabel = (st && st.settings && st.settings.wifiNetwork) || 'Local Host Internet';
        const ipLabel = (st && st.settings && st.settings.localIp) || '';
        view.innerHTML = `
          <div style="max-width:680px;margin:24px auto;padding:0 20px;text-align:center;">
            <div style="width:54px;height:54px;margin:0 auto 10px;color:#0d2b8a;">${window.BharatIcons.ashokaChakra('#0d2b8a')}</div>
            <h2 style="font-size:1.45rem;color:#0c2b6e;margin-bottom:6px;">PranaOS Chromium (ARM64)</h2>
            <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;background:#ecfdf5;color:#047857;font-size:0.76rem;font-weight:600;margin-bottom:10px;border:1px solid #a7f3d0;">
              <span style="width:8px;height:8px;border-radius:50%;background:#10b981;display:inline-block;"></span>
              Using Local Internet: ${escapeHtml(netLabel)}${ipLabel ? ` (${escapeHtml(ipLabel)})` : ''}
            </div>
            <p style="font-size:0.84rem;color:#475569;margin-bottom:14px;">Search anything or type any public or local URL (like <code>localhost:3000</code>, <code>192.168.1.1</code>, <code>wikipedia.org</code>).</p>
            <div style="display:flex;gap:8px;max-width:480px;margin:0 auto 12px;">
              <input id="cr-home-search" type="text" placeholder="Search Wikipedia, Raspberry Pi, India..." style="flex:1;padding:10px 14px;border-radius:999px;border:1px solid #cbd5e1;font-size:0.88rem;outline:none;" />
              <button id="cr-home-search-btn" class="btn-primary-os" type="button">Search</button>
            </div>
            <div class="browser-speeddial">
              ${SPEED_DIAL.map((s) => `
                <button type="button" class="speeddial-card" data-sd-url="${s.url}" data-sd-proxy="${s.mode === 'proxy' ? '1' : '0'}">
                  <div style="font-weight:700;color:#0c2b6e;font-size:0.86rem;">${s.title}</div>
                  <div style="font-size:0.74rem;color:#64748b;margin-top:3px;">${s.sub}</div>
                </button>`).join('')}
            </div>
          </div>`;

        const hs = view.querySelector('#cr-home-search');
        view.querySelector('#cr-home-search-btn').onclick = () => navigate(hs.value);
        hs.addEventListener('keydown', (e) => { if (e.key === 'Enter') navigate(hs.value); });
        view.querySelectorAll('[data-sd-url]').forEach((b) => {
          b.onclick = () => navigate(b.dataset.sdUrl);
        });
        return;
      }

      if (tab.url === 'bharatos://docs') {
        view.innerHTML = `
          <div style="max-width:680px;margin:24px auto;padding:0 20px;line-height:1.65;">
            <h2 style="color:#0c2b6e;margin-bottom:10px;">PranaOS 1.0 (Vayu) ARM64 Overview</h2>
            <p style="font-size:0.88rem;color:#334155;">Built for Raspberry Pi 4 &amp; Pi 5 with PipeWire audio, Mesa V3D OpenGL/Vulkan acceleration, Plymouth aurora boot splash, LightDM spatial lock screen, and the native Prana Store.</p>
          </div>`;
        return;
      }

      if (tab.url.startsWith('bharatos://search?q=')) {
        const q = decodeURIComponent(tab.url.slice('bharatos://search?q='.length));
        renderSearchPage(q);
        return;
      }

      // Live web page rendering (Direct iframe or BharatOS Server Proxy)
      const iframeSrc = tab.useProxy ? `/api/browser/proxy?url=${encodeURIComponent(tab.url)}` : tab.url;
      view.innerHTML = `
        <iframe
          class="browser-iframe"
          src="${escapeHtml(iframeSrc)}"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          referrerpolicy="no-referrer"
          title="Chromium Tab Viewport"
        ></iframe>`;
    }

    function navigate(raw, forceProxy) {
      const target = normalizeTarget(raw);
      const tab = currentTab();
      if (target.url === 'bharatos://canva') return launch('canva');
      if (target.url === 'bharatos://minecraft') return launch('minecraft');

      const isDirectEmbed = target.isLocal || target.url.includes('openstreetmap.org/export/embed') || /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.)/i.test(target.url);
      const nextProxy = typeof forceProxy === 'boolean' ? forceProxy : !isDirectEmbed;
      tab.url = target.url;
      tab.useProxy = nextProxy;
      tab.history = tab.history.slice(0, tab.idx + 1);
      tab.history.push(target.url);
      tab.idx = tab.history.length - 1;

      if (target.type === 'search') {
        tab.title = `Search: ${target.query}`;
      } else if (target.type === 'internal') {
        tab.title = target.url === 'bharatos://docs' ? 'BharatOS Docs' : 'New Tab';
      } else {
        try {
          tab.title = new URL(target.url).hostname.replace(/^www\./, '');
        } catch (_) {
          tab.title = 'Web Page';
        }
      }
      renderTabs();
      renderViewport();
    }

    const onFrameMsg = async (e) => {
      if (!document.body.contains(wrap)) {
        window.removeEventListener('message', onFrameMsg);
        return;
      }
      if (e.data && e.data.type === 'bharatos-browser-url' && e.data.url) {
        const tab = currentTab();
        tab.url = e.data.url;
        if (e.data.title) tab.title = e.data.title.slice(0, 24);
        urlInput.value = e.data.url;
        renderTabs();
      }
      if (e.data && e.data.type === 'bharatos-download-complete' && e.data.name) {
        window.BharatDesktop.toast(`Downloaded "${e.data.name}" to internal Downloads!`);
        try {
          const r = await fetch('/api/state');
          const fresh = await r.json();
          window.BharatApp.updateState(fresh);
        } catch (_) {}
      }
    };
    window.addEventListener('message', onFrameMsg);

    wrap.querySelector('#cr-go').onclick = () => navigate(urlInput.value);
    urlInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') navigate(urlInput.value); });
    wrap.querySelector('#cr-home').onclick = () => navigate('bharatos://home');
    wrap.querySelector('#cr-reload').onclick = () => renderViewport();
    wrap.querySelector('#cr-back').onclick = () => {
      const tab = currentTab();
      if (tab.idx > 0) {
        tab.idx -= 1;
        tab.url = tab.history[tab.idx];
        renderTabs();
        renderViewport();
      }
    };
    wrap.querySelector('#cr-fwd').onclick = () => {
      const tab = currentTab();
      if (tab.idx < tab.history.length - 1) {
        tab.idx += 1;
        tab.url = tab.history[tab.idx];
        renderTabs();
        renderViewport();
      }
    };
    proxyBtn.onclick = () => {
      const tab = currentTab();
      if (tab.url.startsWith('http')) {
        tab.useProxy = !tab.useProxy;
        renderViewport();
        window.BharatDesktop.toast(tab.useProxy ? 'BharatOS Proxy enabled for this tab' : 'Direct mode enabled');
      }
    };
    wrap.querySelector('#cr-external').onclick = () => {
      const tab = currentTab();
      const targetUrl = tab.url.startsWith('http') ? tab.url : 'https://www.google.com';
      window.open(targetUrl, '_blank', 'noopener');
    };
    wrap.querySelector('#cr-download').onclick = async () => {
      const tab = currentTab();
      const defaultUrl = tab.url.startsWith('http') ? tab.url : '';
      const dlUrl = window.prompt('Enter file URL to save into BharatOS internal storage (Downloads):', defaultUrl);
      if (!dlUrl || !dlUrl.trim()) return;
      window.BharatDesktop.toast('Downloading to BharatOS internal storage...');
      try {
        const res = await fetch('/api/downloads/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: dlUrl.trim() })
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          window.BharatApp.updateState(data.state);
          window.BharatDesktop.toast(`Saved "${data.item.name}" to internal Downloads!`);
        } else {
          window.BharatDesktop.toast(data.error || 'Download failed');
        }
      } catch (_) {
        window.BharatDesktop.toast('Download failed');
      }
    };
    wrap.querySelector('#cr-install-webapp').onclick = async () => {
      const tab = currentTab();
      const defUrl = tab.url.startsWith('http') ? tab.url : 'https://outlook.live.com';
      const url = window.prompt('Website URL to install as a BharatOS App:', defUrl);
      if (!url || !url.trim()) return;
      const name = window.prompt('App Name (e.g. Outlook, Spotify, Figma):', tab.title && tab.title !== 'New Tab' ? tab.title : '');
      const res = await fetch('/api/store/install-web-app', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: (name || '').trim(), url: url.trim() })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        window.BharatApp.updateState(data.state);
        window.BharatDesktop.toast(`Installed ${data.app.name} onto Desktop & Dock!`);
      } else {
        window.BharatDesktop.toast(data.error || 'Install failed');
      }
    };
    wrap.querySelectorAll('[data-go]').forEach((b) => {
      b.onclick = () => navigate(b.dataset.go);
    });

    renderTabs();
    renderViewport();

    window.BharatWM.openWindow({
      id: 'chromium',
      title: 'Chromium Browser — ARM64',
      iconHtml: window.BharatIcons.appIcon('chromium'),
      width: 900,
      height: 580,
      contentEl: wrap
    });
  }

  /* =========================================================
     2. CANVA STUDIO (Drag-and-Drop Designer + Live Canva.com Launch)
     ========================================================= */
  function openCanva() {
    const wrap = document.createElement('div');
    wrap.className = 'canva-app';

    let bgPreset = 'bharat';
    let bgCustom = '#ffffff';
    let selectedId = 2;
    let nextId = 10;
    let elements = [
      { id: 1, type: 'rect', x: 55, y: 76, w: 530, h: 245, fill: 'rgba(255,255,255,0.92)', radius: 18 },
      { id: 2, type: 'text', x: 320, y: 185, text: 'PranaOS — Made in India', fontSize: 32, fill: '#0c2b6e', bold: true },
      { id: 3, type: 'text', x: 320, y: 230, text: 'Click & drag any element • Add shapes, stickers, or upload photos', fontSize: 15, fill: '#ea580c', bold: false },
      { id: 4, type: 'badge', x: 320, y: 280, text: 'DESIGNED IN CANVA STUDIO', fill: '#138808', textColor: '#ffffff' }
    ];
    let dragState = null;

    wrap.innerHTML = `
      <div class="canva-topbar">
        <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.9rem;">
          <span>Canva Studio</span>
          <span style="font-size:0.72rem;opacity:0.85;font-weight:500;">PranaOS Design Suite</span>
        </div>
        <div class="canva-topbar-actions">
          <button id="cv-upload-btn" class="canva-top-btn" type="button">+ Upload Image</button>
          <input id="cv-upload-input" type="file" accept="image/*" class="hidden" />
          <button id="cv-export-btn" class="canva-top-btn solid" type="button">Download PNG</button>
          <button id="cv-open-live" class="canva-top-btn" type="button" title="Launch real Canva.com in standalone PWA window">Open Live Canva.com &#8599;</button>
        </div>
      </div>

      <div class="canva-workspace">
        <aside class="canva-tools">
          <h4>Templates</h4>
          <button class="canva-btn" data-tpl="bharat" type="button">Tricolor Glass Poster</button>
          <button class="canva-btn" data-tpl="youtube" type="button">YouTube Thumbnail</button>
          <button class="canva-btn" data-tpl="diwali" type="button">Festive Card</button>
          <button class="canva-btn" data-tpl="blank" type="button">Clean White Canvas</button>

          <h4>Add Elements</h4>
          <button class="canva-btn" data-add="heading" type="button">+ Add Heading</button>
          <button class="canva-btn" data-add="subtext" type="button">+ Add Subheading</button>
          <button class="canva-btn" data-add="rect" type="button">+ Rounded Card</button>
          <button class="canva-btn" data-add="circle" type="button">+ Accent Circle</button>
          <button class="canva-btn" data-add="badge" type="button">+ Pill Badge</button>
          <button class="canva-btn" data-add="tricolor" type="button">+ Tricolor Ribbon</button>
        </aside>

        <div class="canva-stage-wrap">
          <canvas id="canva-canvas" class="canva-canvas" width="640" height="400"></canvas>
          <span style="font-size:0.74rem;color:#475569;">Drag elements directly on the canvas &bull; Edit properties on the right</span>
        </div>

        <aside class="canva-inspector" id="cv-inspector"></aside>
      </div>
    `;

    const canvas = wrap.querySelector('#canva-canvas');
    const ctx = canvas.getContext('2d');
    const inspector = wrap.querySelector('#cv-inspector');

    function drawRoundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function getBounds(el) {
      if (el.type === 'rect' || el.type === 'image' || el.type === 'tricolor') {
        return { x: el.x, y: el.y, w: el.w, h: el.h };
      }
      if (el.type === 'circle') {
        return { x: el.x - el.r, y: el.y - el.r, w: el.r * 2, h: el.r * 2 };
      }
      if (el.type === 'badge') {
        return { x: el.x - 115, y: el.y - 18, w: 230, h: 36 };
      }
      ctx.font = `${el.bold ? 'bold ' : ''}${el.fontSize || 24}px Segoe UI, sans-serif`;
      const tw = Math.max(80, ctx.measureText(el.text || '').width);
      const th = (el.fontSize || 24) * 1.25;
      return { x: el.x - tw / 2, y: el.y - th * 0.78, w: tw, h: th };
    }

    function drawCanvas(includeSelection = true) {
      if (bgPreset === 'custom') {
        ctx.fillStyle = bgCustom;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        if (bgPreset === 'bharat') {
          g.addColorStop(0, '#0c2b6e');
          g.addColorStop(0.55, '#ff8c2b');
          g.addColorStop(1, '#138808');
        } else if (bgPreset === 'youtube') {
          g.addColorStop(0, '#0f172a');
          g.addColorStop(0.55, '#4338ca');
          g.addColorStop(1, '#ec4899');
        } else if (bgPreset === 'diwali') {
          g.addColorStop(0, '#581c87');
          g.addColorStop(0.5, '#ea580c');
          g.addColorStop(1, '#facc15');
        } else {
          g.addColorStop(0, '#ffffff');
          g.addColorStop(1, '#f1f5f9');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      for (const el of elements) {
        ctx.save();
        if (el.type === 'rect') {
          ctx.fillStyle = el.fill;
          drawRoundRect(el.x, el.y, el.w, el.h, el.radius || 12);
          ctx.fill();
        } else if (el.type === 'circle') {
          ctx.fillStyle = el.fill;
          ctx.beginPath();
          ctx.arc(el.x, el.y, el.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (el.type === 'tricolor') {
          const band = el.h / 3;
          ctx.fillStyle = '#FF9933'; ctx.fillRect(el.x, el.y, el.w, band);
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(el.x, el.y + band, el.w, band);
          ctx.fillStyle = '#138808'; ctx.fillRect(el.x, el.y + band * 2, el.w, band);
        } else if (el.type === 'badge') {
          ctx.fillStyle = el.fill;
          drawRoundRect(el.x - 115, el.y - 18, 230, 36, 18);
          ctx.fill();
          ctx.fillStyle = el.textColor || '#ffffff';
          ctx.font = 'bold 13px Segoe UI, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(el.text, el.x, el.y + 5);
        } else if (el.type === 'image' && el.img) {
          ctx.drawImage(el.img, el.x, el.y, el.w, el.h);
        } else if (el.type === 'text') {
          ctx.fillStyle = el.fill;
          ctx.font = `${el.bold ? 'bold ' : ''}${el.fontSize || 24}px Segoe UI, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(el.text, el.x, el.y);
        }

        if (includeSelection && el.id === selectedId) {
          const b = getBounds(el);
          ctx.strokeStyle = '#00c4cc';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
        }
        ctx.restore();
      }
    }

    function renderInspector() {
      const sel = elements.find((e) => e.id === selectedId);
      if (!sel) {
        inspector.innerHTML = `
          <h4 style="color:#0c2b6e;">Canvas Properties</h4>
          <label>Custom Background
            <input id="cv-bg-color" type="color" value="${bgCustom}" />
          </label>
          <p style="color:#64748b;line-height:1.45;">Click any item on the canvas to edit its text, color, or size.</p>`;
        inspector.querySelector('#cv-bg-color').oninput = (e) => {
          bgPreset = 'custom';
          bgCustom = e.target.value;
          drawCanvas();
        };
        return;
      }

      inspector.innerHTML = `
        <h4 style="color:#0c2b6e;">Selected: ${sel.type.toUpperCase()}</h4>
        ${typeof sel.text === 'string' ? `
          <label>Text Content
            <input id="cv-prop-text" type="text" value="${sel.text.replace(/"/g, '&quot;')}" />
          </label>` : ''}
        ${sel.type === 'text' ? `
          <label>Font Size (${sel.fontSize}px)
            <input id="cv-prop-size" type="range" min="12" max="64" value="${sel.fontSize}" />
          </label>` : ''}
        ${sel.type === 'rect' || sel.type === 'image' || sel.type === 'tricolor' ? `
          <label>Width (${Math.round(sel.w)}px)
            <input id="cv-prop-w" type="range" min="40" max="620" value="${Math.round(sel.w)}" />
          </label>
          <label>Height (${Math.round(sel.h)}px)
            <input id="cv-prop-h" type="range" min="18" max="380" value="${Math.round(sel.h)}" />
          </label>` : ''}
        ${sel.type === 'circle' ? `
          <label>Radius (${sel.r}px)
            <input id="cv-prop-r" type="range" min="16" max="160" value="${sel.r}" />
          </label>` : ''}
        ${sel.fill && sel.fill.startsWith('#') ? `
          <label>Color
            <input id="cv-prop-color" type="color" value="${sel.fill}" />
          </label>` : ''}
        <div style="display:flex;gap:6px;margin-top:6px;">
          <button id="cv-front" class="btn-secondary-os" style="flex:1;padding:6px;font-size:0.74rem;" type="button">Bring Front</button>
          <button id="cv-del" class="btn-store-uninstall" style="flex:1;padding:6px;font-size:0.74rem;" type="button">Delete</button>
        </div>
      `;

      const pt = inspector.querySelector('#cv-prop-text');
      if (pt) pt.oninput = () => { sel.text = pt.value; drawCanvas(); };
      const ps = inspector.querySelector('#cv-prop-size');
      if (ps) ps.oninput = () => { sel.fontSize = Number(ps.value); drawCanvas(); };
      const pw = inspector.querySelector('#cv-prop-w');
      if (pw) pw.oninput = () => { sel.w = Number(pw.value); drawCanvas(); };
      const ph = inspector.querySelector('#cv-prop-h');
      if (ph) ph.oninput = () => { sel.h = Number(ph.value); drawCanvas(); };
      const pr = inspector.querySelector('#cv-prop-r');
      if (pr) pr.oninput = () => { sel.r = Number(pr.value); drawCanvas(); };
      const pc = inspector.querySelector('#cv-prop-color');
      if (pc) pc.oninput = () => { sel.fill = pc.value; drawCanvas(); };

      inspector.querySelector('#cv-front').onclick = () => {
        elements = elements.filter((e) => e.id !== sel.id);
        elements.push(sel);
        drawCanvas();
      };
      inspector.querySelector('#cv-del').onclick = () => {
        elements = elements.filter((e) => e.id !== sel.id);
        selectedId = null;
        renderInspector();
        drawCanvas();
      };
    }

    function canvasPos(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    canvas.addEventListener('mousedown', (e) => {
      const p = canvasPos(e);
      let hit = null;
      for (let i = elements.length - 1; i >= 0; i--) {
        const b = getBounds(elements[i]);
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          hit = elements[i];
          break;
        }
      }
      selectedId = hit ? hit.id : null;
      if (hit) {
        dragState = { el: hit, dx: p.x - hit.x, dy: p.y - hit.y };
        canvas.style.cursor = 'grabbing';
      }
      renderInspector();
      drawCanvas();
    });

    window.addEventListener('mousemove', (e) => {
      if (!dragState) return;
      const p = canvasPos(e);
      dragState.el.x = Math.round(p.x - dragState.dx);
      dragState.el.y = Math.round(p.y - dragState.dy);
      drawCanvas();
    });

    window.addEventListener('mouseup', () => {
      if (dragState) {
        dragState = null;
        canvas.style.cursor = 'grab';
      }
    });

    wrap.querySelectorAll('[data-tpl]').forEach((btn) => {
      btn.onclick = () => {
        bgPreset = btn.dataset.tpl;
        if (bgPreset === 'youtube') {
          elements = [
            { id: ++nextId, type: 'text', x: 320, y: 170, text: 'RASPBERRY PI 5 + BHARATOS', fontSize: 34, fill: '#ffffff', bold: true },
            { id: ++nextId, type: 'badge', x: 320, y: 235, text: 'FULL ARM64 DEMO', fill: '#ff7a18', textColor: '#ffffff' }
          ];
        } else if (bgPreset === 'diwali') {
          elements = [
            { id: ++nextId, type: 'circle', x: 320, y: 200, r: 120, fill: '#f59e0b' },
            { id: ++nextId, type: 'text', x: 320, y: 205, text: 'Shubh Deepavali', fontSize: 34, fill: '#ffffff', bold: true }
          ];
        } else if (bgPreset === 'blank') {
          elements = [
            { id: ++nextId, type: 'text', x: 320, y: 200, text: 'Start Your Design', fontSize: 30, fill: '#0f172a', bold: true }
          ];
        } else {
          elements = [
            { id: ++nextId, type: 'rect', x: 55, y: 76, w: 530, h: 245, fill: 'rgba(255,255,255,0.92)', radius: 18 },
            { id: ++nextId, type: 'text', x: 320, y: 185, text: 'BharatOS — Made in India', fontSize: 32, fill: '#0c2b6e', bold: true },
            { id: ++nextId, type: 'badge', x: 320, y: 255, text: 'MADE IN INDIA ARM64', fill: '#138808', textColor: '#ffffff' }
          ];
        }
        selectedId = elements[elements.length - 1].id;
        renderInspector();
        drawCanvas();
      };
    });

    wrap.querySelectorAll('[data-add]').forEach((btn) => {
      btn.onclick = () => {
        const kind = btn.dataset.add;
        let item;
        if (kind === 'heading') item = { id: ++nextId, type: 'text', x: 320, y: 130, text: 'New Heading', fontSize: 34, fill: '#1e293b', bold: true };
        if (kind === 'subtext') item = { id: ++nextId, type: 'text', x: 320, y: 250, text: 'Add your description here', fontSize: 18, fill: '#334155', bold: false };
        if (kind === 'rect') item = { id: ++nextId, type: 'rect', x: 200, y: 130, w: 220, h: 120, fill: '#2563eb', radius: 14 };
        if (kind === 'circle') item = { id: ++nextId, type: 'circle', x: 320, y: 200, r: 52, fill: '#ff7a18' };
        if (kind === 'badge') item = { id: ++nextId, type: 'badge', x: 320, y: 310, text: 'NEW BADGE', fill: '#7c3aed', textColor: '#ffffff' };
        if (kind === 'tricolor') item = { id: ++nextId, type: 'tricolor', x: 120, y: 330, w: 400, h: 24 };
        if (item) {
          elements.push(item);
          selectedId = item.id;
          renderInspector();
          drawCanvas();
        }
      };
    });

    const uploadInput = wrap.querySelector('#cv-upload-input');
    wrap.querySelector('#cv-upload-btn').onclick = () => uploadInput.click();
    uploadInput.onchange = () => {
      const file = uploadInput.files && uploadInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(240 / img.width, 180 / img.height, 1);
          const item = { id: ++nextId, type: 'image', img, x: 200, y: 110, w: Math.round(img.width * scale), h: Math.round(img.height * scale) };
          elements.push(item);
          selectedId = item.id;
          renderInspector();
          drawCanvas();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    };

    wrap.querySelector('#cv-export-btn').onclick = async () => {
      drawCanvas(false);
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      const fname = `bharatos-canva-${Date.now()}.png`;
      a.download = fname;
      a.href = dataUrl;
      a.click();
      drawCanvas(true);
      try {
        const b64 = dataUrl.split(',')[1];
        const res = await fetch('/api/downloads/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: fname, dataBase64: b64 })
        });
        const d = await res.json();
        if (d.ok) window.BharatApp.updateState(d.state);
      } catch (_) {}
      window.BharatDesktop.toast(`Saved ${fname} to internal Downloads!`);
    };

    wrap.querySelector('#cv-open-live').onclick = () => {
      window.open('https://www.canva.com', 'CanvaBharatOS', 'width=1240,height=800');
      window.BharatDesktop.toast('Launched Canva.com in standalone PWA window');
    };

    renderInspector();
    drawCanvas();

    window.BharatWM.openWindow({
      id: 'canva',
      title: 'Canva — Design Studio',
      iconHtml: window.BharatIcons.appIcon('canva'),
      width: 920,
      height: 540,
      contentEl: wrap
    });
  }

  /* =========================================================
     3. MINECRAFT: JAVA EDITION (Playable 3D Voxel Engine + Classic Web Launch)
     ========================================================= */
  function openMinecraft() {
    const wrap = document.createElement('div');
    wrap.className = 'mc-shell';

    const BLOCKS = [
      { id: 1, name: 'Grass', top: '#4ead3f', side: '#7c5230', dark: '#5e3d22' },
      { id: 2, name: 'Stone', top: '#94a3b8', side: '#64748b', dark: '#475569' },
      { id: 3, name: 'Oak', top: '#b45309', side: '#92400e', dark: '#78350f' },
      { id: 4, name: 'Leaves', top: '#22c55e', side: '#15803d', dark: '#166534' },
      { id: 5, name: 'Brick', top: '#dc2626', side: '#b91c1c', dark: '#991b1b' },
      { id: 6, name: 'Saffron', top: '#ff9933', side: '#ea580c', dark: '#c2410c' },
      { id: 7, name: 'Water', top: '#38bdf8', side: '#0284c7', dark: '#0369a1' }
    ];

    wrap.innerHTML = `
      <div class="mc-banner">
        <div>
          <strong style="font-size:0.96rem;">Minecraft: Java Edition 1.21.4 (3D Voxel Engine)</strong>
          <div style="font-size:0.72rem;color:#bbf7d0;">Prism Launcher &bull; OpenJDK 21 &bull; ARM64 Mesa V3D</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button id="mc-day-btn" class="mc-play-btn" type="button">Sunset / Day</button>
          <button id="mc-reset-btn" class="mc-play-btn" type="button">New Seed</button>
          <button id="mc-classic-btn" class="mc-play-btn alt" type="button">Minecraft Classic Web &#8599;</button>
        </div>
      </div>

      <div class="mc-viewport">
        <canvas id="mc-3d" class="mc-3d-canvas" width="760" height="440"></canvas>
        <div class="mc-hud-top">
          <div id="mc-coords" class="mc-hud-pill">XYZ: 0.0 / 3.0 / 0.0</div>
          <div id="mc-fps" class="mc-hud-pill">60 FPS &bull; ARM64 V3D</div>
        </div>
        <div class="mc-crosshair">+</div>
        <div class="mc-controls-hint">WASD / Arrows: Move &bull; Space: Jump &bull; Drag Mouse: Look 360&deg; &bull; Click: Place Block &bull; Right-Click / X: Mine</div>
        <div class="mc-hotbar" id="mc-hotbar">
          ${BLOCKS.map((b, i) => `
            <button type="button" class="mc-slot ${i === 0 ? 'active' : ''}" data-slot="${b.id}" style="background:${b.top};">
              ${i + 1}:${b.name}
            </button>`).join('')}
        </div>
      </div>
    `;

    const canvas = wrap.querySelector('#mc-3d');
    const ctx = canvas.getContext('2d');
    const coordsEl = wrap.querySelector('#mc-coords');
    const fpsEl = wrap.querySelector('#mc-fps');

    const world = new Map();
    const keyOf = (x, y, z) => `${x},${y},${z}`;
    let selectedBlock = 1;
    let isSunset = false;

    const player = { x: 0, y: 2.8, z: 7.5, vy: 0, yaw: 0, pitch: -0.22 };
    const keys = new Set();
    let dragging = false;
    let movedDuringDrag = false;
    let lastMouse = { x: 0, y: 0 };
    let rafId = null;
    let seed = 1;

    function generateWorld() {
      world.clear();
      seed += 1;
      for (let x = -7; x <= 7; x++) {
        for (let z = -7; z <= 7; z++) {
          const h = Math.round(Math.sin((x + seed) * 0.45) * Math.cos((z - seed) * 0.45) * 1.4);
          for (let y = -1; y <= h; y++) {
            const type = y === h ? (h < 0 ? 7 : 1) : 2;
            world.set(keyOf(x, y, z), type);
          }
        }
      }
      // Add two classic voxel oak trees + a small BharatOS tricolor monument
      const trees = [[-3, -2], [4, -3]];
      for (const [tx, tz] of trees) {
        const base = 1;
        world.set(keyOf(tx, base, tz), 3);
        world.set(keyOf(tx, base + 1, tz), 3);
        world.set(keyOf(tx, base + 2, tz), 3);
        for (let lx = -1; lx <= 1; lx++) {
          for (let lz = -1; lz <= 1; lz++) {
            world.set(keyOf(tx + lx, base + 3, tz + lz), 4);
          }
        }
        world.set(keyOf(tx, base + 4, tz), 4);
      }
      // Small tricolor pillar at center
      world.set(keyOf(0, 1, 0), 4);
      world.set(keyOf(0, 2, 0), 2);
      world.set(keyOf(0, 3, 0), 6);

      player.x = 0;
      player.y = 3.2;
      player.z = 8.2;
      player.yaw = 0;
      player.pitch = -0.22;
    }

    function projectPoint(wx, wy, wz, cosY, sinY, cosP, sinP, fov, cx, cy) {
      const dx = wx - player.x;
      const dy = wy - player.y;
      const dz = wz - player.z;
      const rx = dx * cosY - dz * sinY;
      const rz1 = dx * sinY + dz * cosY;
      const ry = dy * cosP - rz1 * sinP;
      const rz = -(dy * sinP + rz1 * cosP);
      if (rz <= 0.15) return null;
      return {
        sx: cx + (rx / rz) * fov,
        sy: cy - (ry / rz) * fov,
        z: rz
      };
    }

    function raycastTarget() {
      const step = 0.2;
      const dirX = -Math.sin(player.yaw) * Math.cos(player.pitch);
      const dirY = Math.sin(player.pitch);
      const dirZ = -Math.cos(player.yaw) * Math.cos(player.pitch);
      let prev = null;
      for (let d = 0.8; d <= 9.0; d += step) {
        const bx = Math.round(player.x + dirX * d);
        const by = Math.round(player.y + dirY * d);
        const bz = Math.round(player.z + dirZ * d);
        const k = keyOf(bx, by, bz);
        if (world.has(k)) {
          return { hit: [bx, by, bz], prev };
        }
        prev = [bx, by, bz];
      }
      return null;
    }

    const FACES = [
      { n: [0, 1, 0], shade: 'top', verts: [[-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
      { n: [0, -1, 0], shade: 'dark', verts: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [-0.5, -0.5, -0.5]] },
      { n: [0, 0, 1], shade: 'side', verts: [[-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, -0.5, 0.5]] },
      { n: [0, 0, -1], shade: 'dark', verts: [[0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5], [-0.5, -0.5, -0.5]] },
      { n: [1, 0, 0], shade: 'side', verts: [[0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [0.5, -0.5, -0.5]] },
      { n: [-1, 0, 0], shade: 'dark', verts: [[-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [-0.5, 0.5, 0.5], [-0.5, -0.5, 0.5]] }
    ];

    let lastTime = performance.now();
    let frameCount = 0;
    let fpsMark = lastTime;

    function loop(now) {
      if (!document.body.contains(canvas)) {
        cancelAnimationFrame(rafId);
        return;
      }
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const speed = 5.4 * dt;
      const sinY = Math.sin(player.yaw);
      const cosY = Math.cos(player.yaw);
      if (keys.has('KeyW') || keys.has('ArrowUp')) { player.x -= sinY * speed; player.z -= cosY * speed; }
      if (keys.has('KeyS') || keys.has('ArrowDown')) { player.x += sinY * speed; player.z += cosY * speed; }
      if (keys.has('KeyA') || keys.has('ArrowLeft')) { player.x -= cosY * speed; player.z += sinY * speed; }
      if (keys.has('KeyD') || keys.has('ArrowRight')) { player.x += cosY * speed; player.z -= sinY * speed; }
      if (keys.has('Space') && player.y <= 2.9) { player.vy = 6.2; }

      player.vy -= 16 * dt;
      player.y += player.vy * dt;
      if (player.y < 2.8) { player.y = 2.8; player.vy = 0; }

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
      if (isSunset) {
        sky.addColorStop(0, '#1e1b4b');
        sky.addColorStop(0.55, '#ea580c');
        sky.addColorStop(1, '#fde047');
      } else {
        sky.addColorStop(0, '#1d8cf8');
        sky.addColorStop(0.65, '#7dd3fc');
        sky.addColorStop(1, '#e0f2fe');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Sun
      ctx.fillStyle = isSunset ? '#fb923c' : '#fef08a';
      ctx.fillRect(canvas.width - 110, 34, 46, 46);

      const fov = 460;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const cosP = Math.cos(player.pitch);
      const sinP = Math.sin(player.pitch);

      const quads = [];
      const target = raycastTarget();
      const targetKey = target ? keyOf(...target.hit) : null;

      world.forEach((blockId, key) => {
        const [bx, by, bz] = key.split(',').map(Number);
        const blk = BLOCKS.find((b) => b.id === blockId) || BLOCKS[0];
        const isHit = key === targetKey;

        for (const f of FACES) {
          // Neighbor culling
          if (world.has(keyOf(bx + f.n[0], by + f.n[1], bz + f.n[2]))) continue;
          // Backface check relative to camera
          const vx = bx + f.n[0] * 0.5 - player.x;
          const vy = by + f.n[1] * 0.5 - player.y;
          const vz = bz + f.n[2] * 0.5 - player.z;
          if (vx * f.n[0] + vy * f.n[1] + vz * f.n[2] > 0) continue;

          const pts = [];
          let avgZ = 0;
          let visible = true;
          for (const [ox, oy, oz] of f.verts) {
            const p = projectPoint(bx + ox, by + oy, bz + oz, cosY, sinY, cosP, sinP, fov, cx, cy);
            if (!p) { visible = false; break; }
            pts.push(p);
            avgZ += p.z;
          }
          if (!visible) continue;
          quads.push({ pts, depth: avgZ / 4, color: blk[f.shade], isHit });
        }
      });

      quads.sort((a, b) => b.depth - a.depth);
      for (const q of quads) {
        ctx.beginPath();
        ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
        ctx.lineTo(q.pts[1].sx, q.pts[1].sy);
        ctx.lineTo(q.pts[2].sx, q.pts[2].sy);
        ctx.lineTo(q.pts[3].sx, q.pts[3].sy);
        ctx.closePath();
        ctx.fillStyle = q.color;
        ctx.fill();
        ctx.strokeStyle = q.isHit ? '#ffffff' : 'rgba(15, 23, 42, 0.25)';
        ctx.lineWidth = q.isHit ? 2 : 0.8;
        ctx.stroke();
      }

      coordsEl.textContent = `XYZ: ${player.x.toFixed(1)} / ${player.y.toFixed(1)} / ${player.z.toFixed(1)}`;
      frameCount += 1;
      if (now - fpsMark >= 500) {
        fpsEl.textContent = `${Math.round((frameCount * 1000) / (now - fpsMark))} FPS • ARM64 V3D`;
        frameCount = 0;
        fpsMark = now;
      }

      rafId = requestAnimationFrame(loop);
    }

    canvas.addEventListener('mousedown', (e) => {
      dragging = true;
      movedDuringDrag = false;
      lastMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastMouse.x;
      const dy = e.clientY - lastMouse.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) movedDuringDrag = true;
      player.yaw -= dx * 0.006;
      player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - dy * 0.005));
      lastMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => { dragging = false; });

    canvas.addEventListener('click', () => {
      if (movedDuringDrag) return;
      const t = raycastTarget();
      if (t && t.prev) {
        world.set(keyOf(...t.prev), selectedBlock);
      }
    });

    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const t = raycastTarget();
      if (t) world.delete(keyOf(...t.hit));
    });

    const onKeyDown = (e) => {
      if (!document.body.contains(canvas)) {
        window.removeEventListener('keydown', onKeyDown);
        return;
      }
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      keys.add(e.code);
      if (e.key >= '1' && e.key <= String(BLOCKS.length)) {
        selectedBlock = Number(e.key);
        wrap.querySelectorAll('.mc-slot').forEach((s) => s.classList.toggle('active', Number(s.dataset.slot) === selectedBlock));
      }
      if (e.key.toLowerCase() === 'x') {
        const t = raycastTarget();
        if (t) world.delete(keyOf(...t.hit));
      }
    };
    const onKeyUp = (e) => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    wrap.querySelectorAll('.mc-slot').forEach((btn) => {
      btn.onclick = () => {
        selectedBlock = Number(btn.dataset.slot);
        wrap.querySelectorAll('.mc-slot').forEach((s) => s.classList.toggle('active', s === btn));
      };
    });
    wrap.querySelector('#mc-day-btn').onclick = () => { isSunset = !isSunset; };
    wrap.querySelector('#mc-reset-btn').onclick = () => generateWorld();
    wrap.querySelector('#mc-classic-btn').onclick = () => {
      window.open('https://classic.minecraft.net', 'MinecraftClassic', 'width=1200,height=760');
      window.BharatDesktop.toast('Launched official Minecraft Classic Web');
    };

    generateWorld();
    rafId = requestAnimationFrame(loop);

    window.BharatWM.openWindow({
      id: 'minecraft',
      title: 'Minecraft: Java Edition — 3D ARM64',
      iconHtml: window.BharatIcons.appIcon('minecraft'),
      width: 820,
      height: 540,
      contentEl: wrap
    });
  }

  /* =========================================================
     4. MEDIA GALLERY — PHOTOS & VIDEOS DISPLAYER
     ========================================================= */
  function openGallery(preselectName) {
    const wrap = document.createElement('div');
    wrap.className = 'gallery-shell';

    function makeSvgDataUrl(svg) {
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    const BUILTIN_MEDIA = [
      {
        id: 'builtin-tricolor',
        name: 'BharatOS-Glass-Wallpaper.svg',
        kind: 'image',
        builtin: true,
        url: makeSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b2c73"/><stop offset="50%" stop-color="#ff8c2b"/><stop offset="100%" stop-color="#138808"/></linearGradient></defs><rect width="1200" height="720" fill="url(#g)"/><circle cx="940" cy="180" r="140" fill="rgba(255,255,255,0.18)"/><circle cx="240" cy="560" r="170" fill="rgba(255,255,255,0.14)"/><text x="600" y="365" font-family="Segoe UI,sans-serif" font-size="78" font-weight="700" fill="#ffffff" text-anchor="middle">BharatOS</text><text x="600" y="425" font-family="Segoe UI,sans-serif" font-size="26" letter-spacing="8" fill="rgba(255,255,255,0.9)" text-anchor="middle">MADE IN INDIA • ARM64</text></svg>`)
      },
      {
        id: 'builtin-indiagate',
        name: 'India-Gate-Sunset.svg',
        kind: 'image',
        builtin: true,
        url: makeSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="48%" stop-color="#ea580c"/><stop offset="100%" stop-color="#fde047"/></linearGradient></defs><rect width="1200" height="720" fill="url(#sky)"/><circle cx="600" cy="430" r="130" fill="#fef08a" opacity="0.9"/><rect y="540" width="1200" height="180" fill="#14532d"/><rect x="440" y="210" width="320" height="330" rx="8" fill="#7c2d12"/><rect x="420" y="190" width="360" height="32" rx="4" fill="#9a3412"/><path d="M525 540 V390 A75 75 0 0 1 675 390 V540 Z" fill="#fef08a"/><text x="600" y="650" font-family="Segoe UI,sans-serif" font-size="30" font-weight="600" fill="#ffffff" text-anchor="middle">New Delhi • India Gate Sunset</text></svg>`)
      },
      {
        id: 'builtin-demo-video',
        name: 'BharatOS-Sample-Video.mp4',
        kind: 'video',
        builtin: true,
        url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
      }
    ];

    let uploaded = [];
    let filter = 'all';
    let selectedUrl = null;
    let zoom = 1;
    let rotation = 0;

    wrap.innerHTML = `
      <div class="gallery-toolbar">
        <div class="gallery-filters">
          <button type="button" class="gallery-pill active" data-gfilter="all">All Media</button>
          <button type="button" class="gallery-pill" data-gfilter="image">Photos</button>
          <button type="button" class="gallery-pill" data-gfilter="video">Videos</button>
        </div>
        <div class="gallery-actions">
          <button id="gal-upload-btn" class="gallery-btn primary" type="button">+ Open Photos / Videos</button>
          <input id="gal-file-input" type="file" accept="image/*,video/*" multiple class="hidden" />
          <button id="gal-url-btn" class="gallery-btn" type="button">+ Open Media URL</button>
        </div>
      </div>
      <div class="gallery-body">
        <aside class="gallery-sidebar" id="gal-list"></aside>
        <div class="gallery-stage-wrap">
          <div class="gallery-stage" id="gal-stage"></div>
          <div class="gallery-stage-bar" id="gal-bar"></div>
        </div>
      </div>
      <div class="gallery-drop-mask hidden" id="gal-drop-mask">Drop Photos or Videos anywhere to display &amp; save in BharatOS</div>
    `;

    const listEl = wrap.querySelector('#gal-list');
    const stageEl = wrap.querySelector('#gal-stage');
    const barEl = wrap.querySelector('#gal-bar');
    const fileInput = wrap.querySelector('#gal-file-input');
    const dropMask = wrap.querySelector('#gal-drop-mask');

    function allItems() {
      const combined = [...uploaded, ...BUILTIN_MEDIA];
      if (filter === 'all') return combined;
      return combined.filter((i) => i.kind === filter);
    }

    function escapeHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function renderStage(items) {
      const active = items.find((i) => i.url === selectedUrl) || items[0];
      if (!active) {
        stageEl.innerHTML = `<div style="text-align:center;color:#94a3b8;"><p style="font-size:1rem;margin-bottom:8px;">No media in this category yet.</p><p style="font-size:0.82rem;">Click <strong>+ Open Photos / Videos</strong> or drag &amp; drop files here!</p></div>`;
        barEl.innerHTML = `<span>0 items</span>`;
        return;
      }
      selectedUrl = active.url;
      const idx = items.indexOf(active);

      if (active.kind === 'video' && active.embedUrl) {
        stageEl.innerHTML = `
          <iframe
            id="gal-embed"
            src="${escapeHtml(active.embedUrl)}"
            style="width:100%;height:100%;max-width:860px;aspect-ratio:16/9;border:none;border-radius:10px;background:#000;"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowfullscreen
          ></iframe>`;
        barEl.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;">
            <strong style="color:#ffffff;">${escapeHtml(active.name)}</strong>
            <span style="color:#94a3b8;">(${idx + 1}/${items.length})</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="gallery-btn" id="gal-prev">&larr; Prev</button>
            <button type="button" class="gallery-btn" id="gal-next">Next &rarr;</button>
          </div>`;
      } else if (active.kind === 'video') {
        stageEl.innerHTML = `
          <video id="gal-video" controls autoplay playsinline src="${escapeHtml(active.url)}"></video>`;
        barEl.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;">
            <strong style="color:#ffffff;">${escapeHtml(active.name.replace(/^\d+-/, ''))}</strong>
            <span style="color:#94a3b8;">(${idx + 1}/${items.length})</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="gallery-btn" id="gal-prev">&larr; Prev</button>
            <button type="button" class="gallery-btn" id="gal-next">Next &rarr;</button>
            <select id="gal-speed" class="gallery-btn" style="background:#1e293b;">
              <option value="0.5">0.5x</option>
              <option value="1" selected>1x Speed</option>
              <option value="1.5">1.5x</option>
              <option value="2">2x</option>
            </select>
            <button type="button" class="gallery-btn" id="gal-fs">Fullscreen</button>
            ${!active.builtin ? `<button type="button" class="gallery-btn" id="gal-del" style="background:#991b1b;">Delete</button>` : ''}
          </div>`;

        const vid = stageEl.querySelector('#gal-video');
        barEl.querySelector('#gal-speed').onchange = (e) => { vid.playbackRate = Number(e.target.value); };
        barEl.querySelector('#gal-fs').onclick = () => { if (vid.requestFullscreen) vid.requestFullscreen(); };
      } else {
        stageEl.innerHTML = `
          <img id="gal-img" src="${escapeHtml(active.url)}" alt="${escapeHtml(active.name)}" style="transform:scale(${zoom}) rotate(${rotation}deg);" />`;
        barEl.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;">
            <strong style="color:#ffffff;">${escapeHtml(active.name.replace(/^\d+-/, ''))}</strong>
            <span style="color:#94a3b8;">(${idx + 1}/${items.length})</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="gallery-btn" id="gal-prev">&larr; Prev</button>
            <button type="button" class="gallery-btn" id="gal-next">Next &rarr;</button>
            <button type="button" class="gallery-btn" id="gal-zoom-out">&minus;</button>
            <button type="button" class="gallery-btn" id="gal-zoom-in">&plus;</button>
            <button type="button" class="gallery-btn" id="gal-rotate">Rotate 90&deg;</button>
            <button type="button" class="gallery-btn" id="gal-fs">Fullscreen</button>
            ${!active.builtin ? `<button type="button" class="gallery-btn" id="gal-del" style="background:#991b1b;">Delete</button>` : ''}
          </div>`;

        const imgEl = stageEl.querySelector('#gal-img');
        const applyTransform = () => { imgEl.style.transform = `scale(${zoom}) rotate(${rotation}deg)`; };
        barEl.querySelector('#gal-zoom-in').onclick = () => { zoom = Math.min(3, +(zoom + 0.25).toFixed(2)); applyTransform(); };
        barEl.querySelector('#gal-zoom-out').onclick = () => { zoom = Math.max(0.4, +(zoom - 0.25).toFixed(2)); applyTransform(); };
        barEl.querySelector('#gal-rotate').onclick = () => { rotation = (rotation + 90) % 360; applyTransform(); };
        barEl.querySelector('#gal-fs').onclick = () => { if (stageEl.requestFullscreen) stageEl.requestFullscreen(); };
      }

      barEl.querySelector('#gal-prev').onclick = () => {
        const nextIdx = (idx - 1 + items.length) % items.length;
        selectedUrl = items[nextIdx].url;
        zoom = 1; rotation = 0;
        renderAll();
      };
      barEl.querySelector('#gal-next').onclick = () => {
        const nextIdx = (idx + 1) % items.length;
        selectedUrl = items[nextIdx].url;
        zoom = 1; rotation = 0;
        renderAll();
      };
      const delBtn = barEl.querySelector('#gal-del');
      if (delBtn) {
        delBtn.onclick = async () => {
          const res = await fetch(`/api/media/${encodeURIComponent(active.name)}`, { method: 'DELETE' });
          const data = await res.json();
          if (data.ok) {
            uploaded = data.items || [];
            selectedUrl = null;
            renderAll();
            window.BharatDesktop.toast('Deleted media file');
          }
        };
      }
    }

    function renderAll() {
      const items = allItems();
      if (!selectedUrl && items.length > 0) {
        const match = preselectName ? items.find((i) => i.name.toLowerCase().includes(preselectName.toLowerCase())) : null;
        selectedUrl = (match || items[0]).url;
      }

      listEl.innerHTML = items.map((item) => {
        const displayName = item.name.replace(/^\d+-/, '');
        const thumbHtml = item.kind === 'image'
          ? `<img src="${escapeHtml(item.url)}" alt="" />`
          : `<span style="color:#ff9933;">&#9654;</span>`;
        return `
          <button type="button" class="gallery-thumb ${item.url === selectedUrl ? 'active' : ''}" data-media-url="${escapeHtml(item.url)}">
            <div class="gallery-thumb-preview">${thumbHtml}</div>
            <div class="gallery-thumb-meta">
              <div class="gallery-thumb-name">${escapeHtml(displayName)}</div>
              <div class="gallery-thumb-sub">${item.kind === 'video' ? 'Video' : 'Photo'}${item.builtin ? ' • Built-in' : ''}</div>
            </div>
          </button>`;
      }).join('');

      listEl.querySelectorAll('[data-media-url]').forEach((btn) => {
        btn.onclick = () => {
          selectedUrl = btn.dataset.mediaUrl;
          zoom = 1; rotation = 0;
          renderAll();
        };
      });

      renderStage(items);
    }

    async function uploadFiles(fileList) {
      const files = Array.from(fileList || []);
      const MAX_UPLOAD = 250 * 1024 * 1024;
      for (const file of files) {
        const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|ogg|ogv|mov|mkv|m4v)$/i.test(file.name);
        if (file.size > MAX_UPLOAD) {
          const blobUrl = URL.createObjectURL(file);
          uploaded.unshift({
            id: `local-${Date.now()}`,
            name: file.name,
            kind: isVideo ? 'video' : 'image',
            builtin: true,
            url: blobUrl
          });
          selectedUrl = blobUrl;
          zoom = 1; rotation = 0;
          renderAll();
          window.BharatDesktop.toast(`Streaming large local file: ${file.name}`);
          continue;
        }
        try {
          window.BharatDesktop.toast(`Loading ${file.name}...`);
          const res = await fetch('/api/media/upload', {
            method: 'POST',
            headers: { 'X-Filename': encodeURIComponent(file.name) },
            body: file
          });
          const data = await res.json();
          if (res.ok && data.ok) {
            uploaded = data.items || [];
            selectedUrl = data.item.url;
            zoom = 1; rotation = 0;
            renderAll();
            window.BharatDesktop.toast(`Added ${file.name} to Gallery!`);
          } else {
            const blobUrl = URL.createObjectURL(file);
            uploaded.unshift({
              id: `local-${Date.now()}`,
              name: file.name,
              kind: isVideo ? 'video' : 'image',
              builtin: true,
              url: blobUrl
            });
            selectedUrl = blobUrl;
            renderAll();
            window.BharatDesktop.toast(`Opened ${file.name} locally`);
          }
        } catch (err) {
          window.BharatDesktop.toast(`Error opening ${file.name}`);
        }
      }
    }

    async function loadServerMedia() {
      try {
        const res = await fetch('/api/media/list');
        const data = await res.json();
        if (data.ok) uploaded = data.items || [];
      } catch (_) {}
      renderAll();
    }

    wrap.querySelectorAll('[data-gfilter]').forEach((btn) => {
      btn.onclick = () => {
        filter = btn.dataset.gfilter;
        wrap.querySelectorAll('[data-gfilter]').forEach((b) => b.classList.toggle('active', b === btn));
        selectedUrl = null;
        renderAll();
      };
    });

    wrap.querySelector('#gal-upload-btn').onclick = () => fileInput.click();
    fileInput.onchange = () => {
      if (fileInput.files && fileInput.files.length) {
        uploadFiles(fileInput.files);
        fileInput.value = '';
      }
    };

    function parseEmbedVideo(url) {
      const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (yt) return { title: `YouTube (${yt[1]})`, embedUrl: `https://www.youtube.com/embed/${yt[1]}?autoplay=1` };
      const vm = url.match(/vimeo\.com\/(\d+)/);
      if (vm) return { title: `Vimeo (${vm[1]})`, embedUrl: `https://player.vimeo.com/video/${vm[1]}?autoplay=1` };
      return null;
    }

    wrap.querySelector('#gal-url-btn').onclick = () => {
      const rawUrl = window.prompt('Paste a YouTube / Vimeo link, or direct Video (.mp4/.webm) / Photo URL:');
      if (!rawUrl || !rawUrl.trim()) return;
      const clean = rawUrl.trim();
      const embed = parseEmbedVideo(clean);
      let customItem;
      if (embed) {
        customItem = {
          id: `embed-${Date.now()}`,
          name: embed.title,
          kind: 'video',
          builtin: true,
          url: clean,
          embedUrl: embed.embedUrl
        };
      } else {
        const isVid = /\.(mp4|webm|ogg|ogv|mov|mkv|m4v)(\?.*)?$/i.test(clean);
        customItem = {
          id: `url-${Date.now()}`,
          name: clean.split('/').pop().split('?')[0] || (isVid ? 'Streamed Video' : 'Web Photo'),
          kind: isVid ? 'video' : 'image',
          builtin: true,
          url: clean
        };
      }
      uploaded.unshift(customItem);
      selectedUrl = customItem.url;
      zoom = 1; rotation = 0;
      renderAll();
    };

    wrap.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropMask.classList.remove('hidden');
    });
    wrap.addEventListener('dragleave', (e) => {
      if (!wrap.contains(e.relatedTarget)) dropMask.classList.add('hidden');
    });
    wrap.addEventListener('drop', (e) => {
      e.preventDefault();
      dropMask.classList.add('hidden');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        uploadFiles(e.dataTransfer.files);
      }
    });

    loadServerMedia();

    window.BharatWM.openWindow({
      id: 'gallery',
      title: 'Photos & Videos — PranaOS Gallery',
      iconHtml: window.BharatIcons.appIcon('gallery'),
      width: 900,
      height: 560,
      contentEl: wrap
    });
  }

  /* =========================================================
     5. FILES, TERMINAL, SETTINGS & STORE APPS
     ========================================================= */
  function openFiles() {
    const state = window.BharatApp.getState();
    const wrap = document.createElement('div');
    wrap.className = 'files-shell';
    const dirs = Object.keys(state.files || {});
    let currentDir = dirs[0] || '/home/aarav';
    let previewText = 'Select a file to inspect its contents.';

    function renderFiles() {
      const entries = (state.files && state.files[currentDir]) || [];
      const realDownloads = (window.BharatApp.getState().downloads || []);
      const isDownloadsDir = currentDir === '/home/aarav/Downloads';
      wrap.innerHTML = `
        <aside class="files-sidebar">
          ${dirs.map((d) => {
            const label = d === '/home/aarav' ? 'Home' : d.split('/').pop();
            return `<button type="button" class="files-dir-btn ${d === currentDir ? 'active' : ''}" data-dir="${d}">${label}</button>`;
          }).join('')}
        </aside>
        <div class="files-main">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="font-size:0.82rem;font-weight:700;color:#0c2b6e;">${currentDir}</div>
            ${isDownloadsDir ? `<button id="files-dl-url-btn" class="btn-primary-os" style="padding:5px 12px;font-size:0.74rem;" type="button">+ Download URL to Internal Storage</button>` : ''}
          </div>
          <div class="files-grid">
            ${entries.map((item) => {
              const dlObj = realDownloads.find((d) => d.name === item);
              const badge = dlObj ? `<div style="font-size:0.66rem;color:#15803d;margin-top:2px;">Saved (${Math.max(1, Math.round(dlObj.size / 1024))} KB)</div>` : '';
              return `
                <button type="button" class="file-item-card" data-entry="${item}">
                  <div style="font-size:1.5rem;margin-bottom:4px;">${item.includes('.') ? '📄' : '📁'}</div>
                  <div>${item}</div>
                  ${badge}
                </button>`;
            }).join('')}
          </div>
          <div class="file-preview-box">${previewText.replace(/</g, '&lt;')}</div>
        </div>
      `;

      const dlBtn = wrap.querySelector('#files-dl-url-btn');
      if (dlBtn) {
        dlBtn.onclick = async () => {
          const url = window.prompt('Enter any file URL to download into BharatOS internal storage:');
          if (!url || !url.trim()) return;
          const res = await fetch('/api/downloads/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: url.trim() })
          });
          const d = await res.json();
          if (res.ok && d.ok) {
            window.BharatApp.updateState(d.state);
            state.files = d.state.files;
            previewText = `Downloaded "${d.item.name}" (${Math.max(1, Math.round(d.item.size / 1024))} KB) into internal storage.`;
            renderFiles();
          } else {
            window.BharatDesktop.toast(d.error || 'Download failed');
          }
        };
      }

      wrap.querySelectorAll('[data-dir]').forEach((btn) => {
        btn.onclick = () => {
          currentDir = btn.dataset.dir;
          previewText = `Opened folder ${currentDir}`;
          renderFiles();
        };
      });
      wrap.querySelectorAll('[data-entry]').forEach((btn) => {
        btn.onclick = () => {
          const entry = btn.dataset.entry;
          const nextPath = `${currentDir}/${entry}`;
          const dlObj = realDownloads.find((d) => d.name === entry);
          if (state.files[nextPath]) {
            currentDir = nextPath;
            previewText = `Opened folder ${currentDir}`;
          } else if (dlObj && /\.(png|jpe?g|webp|gif|svg|mp4|webm|mov)$/i.test(entry)) {
            window.open(dlObj.url, '_blank', 'noopener');
            previewText = `Opened internally saved media: ${dlObj.name} (${dlObj.url})`;
          } else if (dlObj) {
            window.open(dlObj.url, '_blank', 'noopener');
            previewText = `Opened internally saved download: ${dlObj.name} (${Math.max(1, Math.round(dlObj.size / 1024))} KB)`;
          } else if (/\.(png|jpe?g|webp|gif|svg|mp4|webm|mov)$/i.test(entry)) {
            openGallery(entry.replace(/\.[^.]+$/, ''));
            return;
          } else if (state.fileContents[nextPath]) {
            previewText = state.fileContents[nextPath];
          } else {
            previewText = `File: ${nextPath}\nType: BharatOS ARM64 Asset`;
          }
          renderFiles();
        };
      });
    }

    renderFiles();
    window.BharatWM.openWindow({
      id: 'files',
      title: 'Files — PranaOS Home',
      iconHtml: window.BharatIcons.appIcon('files'),
      width: 680,
      height: 450,
      contentEl: wrap
    });
  }

  function openTerminal() {
    const state = window.BharatApp.getState();
    const userSlug = (state && state.user && state.user.username) || 'aarav';
    const wrap = document.createElement('div');
    wrap.className = 'terminal-shell';
    wrap.innerHTML = `
      <div class="terminal-output" id="term-out">PranaOS 1.0 (Vayu) ARM64 Terminal — Made in India
Type 'help', 'neofetch', 'cat /etc/os-release', 'wifi', or 'bharat-store list'.

</div>
      <div class="terminal-prompt-line">
        <span class="terminal-prompt">${userSlug}@pranaos:~$</span>
        <input id="term-in" class="terminal-input" type="text" autocomplete="off" spellcheck="false" />
      </div>
    `;

    const out = wrap.querySelector('#term-out');
    const input = wrap.querySelector('#term-in');

    wrap.addEventListener('click', () => input.focus());

    input.addEventListener('keydown', async (e) => {
      if (e.key !== 'Enter') return;
      const cmd = input.value.trim();
      input.value = '';
      if (cmd.toLowerCase() === 'clear') {
        out.textContent = '';
        return;
      }
      out.textContent += `${userSlug}@bharatos:~$ ${cmd}\n`;
      if (!cmd) return;
      try {
        const res = await fetch('/api/terminal/exec', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: cmd })
        });
        const data = await res.json();
        if (data.output) out.textContent += `${data.output}\n\n`;
        out.scrollTop = out.scrollHeight;
        if (data.action === 'lock') {
          setTimeout(() => window.BharatApp.lockSession(), 350);
        } else if (data.action === 'oobe') {
          setTimeout(() => window.BharatApp.runOOBE(), 350);
        }
      } catch (err) {
        out.textContent += 'Terminal backend error.\n';
      }
    });

    window.BharatWM.openWindow({
      id: 'terminal',
      title: 'Terminal — bash (ARM64)',
      iconHtml: window.BharatIcons.appIcon('terminal'),
      width: 680,
      height: 430,
      contentEl: wrap
    });
    setTimeout(() => input.focus(), 100);
  }

  let settingsSwitchTab = null;

  function openSettings(initialTab = 'account') {
    if (window.BharatWM.isOpen('settings') && typeof settingsSwitchTab === 'function') {
      window.BharatWM.focusWindow('settings');
      settingsSwitchTab(initialTab);
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'store-layout';
    let activeTab = initialTab;

    const TABS = [
      { id: 'account', label: 'Account & Security' },
      { id: 'wifi', label: 'Wi-Fi Networks' },
      { id: 'bluetooth', label: 'Bluetooth Devices' },
      { id: 'downloads', label: 'Internal Downloads' },
      { id: 'about', label: 'About PranaOS' }
    ];

    async function renderTab() {
      const state = window.BharatApp.getState();
      wrap.innerHTML = `
        <aside class="store-sidebar">
          ${TABS.map((t) => `
            <button type="button" class="store-nav-btn ${activeTab === t.id ? 'active' : ''}" data-stab="${t.id}">
              <span>${t.label}</span>
            </button>`).join('')}
        </aside>
        <section class="settings-shell" id="settings-pane" style="overflow-y:auto;"></section>
      `;

      wrap.querySelectorAll('[data-stab]').forEach((btn) => {
        btn.onclick = () => {
          activeTab = btn.dataset.stab;
          renderTab();
        };
      });

      const pane = wrap.querySelector('#settings-pane');

      if (activeTab === 'account') {
        pane.innerHTML = `
          <div class="settings-card">
            <h3>User Profile, Email &amp; Lock Screen</h3>
            <div class="settings-row">
              <label for="set-name">Display Name</label>
              <input id="set-name" type="text" value="${(state.user.name || '').replace(/"/g, '&quot;')}" />
            </div>
            <div class="settings-row">
              <label>Linked Email Account</label>
              <input type="text" value="${(state.user.email || 'Local Offline Account').replace(/"/g, '&quot;')}" disabled style="background:#f1f5f9;color:#475569;" />
            </div>
            <div class="settings-row">
              <label for="set-pass">Custom Lock Screen Password</label>
              <input id="set-pass" type="password" placeholder="Enter new password (leave blank to keep current)" />
              <span style="font-size:0.74rem;color:#64748b;">Demo passwords <strong>bharat</strong> and <strong>1234</strong> remain supported alongside your custom password.</span>
            </div>
            <div class="settings-row">
              <label for="set-blur">Lock Screen Glass Blur (${state.settings.wallpaperBlur}px)</label>
              <input id="set-blur" type="range" min="4" max="36" value="${state.settings.wallpaperBlur}" />
            </div>
            <div class="settings-actions">
              <button id="set-save-btn" class="btn-primary-os" type="button">Save Changes</button>
              <button id="set-oobe-btn" class="btn-secondary-os" type="button">Re-run 11-Page User Setup</button>
            </div>
          </div>`;

        pane.querySelector('#set-save-btn').onclick = async () => {
          const name = pane.querySelector('#set-name').value.trim();
          const newPassword = pane.querySelector('#set-pass').value;
          const wallpaperBlur = Number(pane.querySelector('#set-blur').value);
          const payload = { name, wallpaperBlur };
          if (newPassword.trim()) payload.newPassword = newPassword.trim();
          const res = await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (data.ok) {
            window.BharatApp.updateState(data.state);
            window.BharatDesktop.toast('BharatOS Settings saved!');
          }
        };
        pane.querySelector('#set-oobe-btn').onclick = () => window.BharatApp.runOOBE();
        return;
      }

      if (activeTab === 'wifi') {
        pane.innerHTML = `<div class="settings-card"><h3>Scanning nearby Wi-Fi networks...</h3></div>`;
        try {
          const res = await fetch('/api/network/wifi-scan');
          const data = await res.json();
          const nets = data.networks || [];
          pane.innerHTML = `
            <div class="settings-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <div>
                  <h3>Wi-Fi Settings</h3>
                  <div style="font-size:0.76rem;color:#64748b;">Active Host Network: <strong>${data.activeSsid || 'None'}</strong> (${data.localIp || '127.0.0.1'})</div>
                </div>
                <div style="display:flex;gap:8px;">
                  <button id="wifi-toggle-btn" class="btn-secondary-os" type="button">${data.wifiEnabled ? 'Turn Wi-Fi Off' : 'Turn Wi-Fi On'}</button>
                  <button id="wifi-rescan-btn" class="btn-primary-os" type="button">Scan Again</button>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:6px;">
                ${nets.length === 0 ? `<p style="font-size:0.84rem;color:#64748b;">No nearby Wi-Fi networks detected. Click Scan Again.</p>` : nets.map((n) => `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border-radius:10px;border:1px solid ${n.connected ? '#2563eb' : '#e2e8f0'};background:${n.connected ? '#eff6ff' : '#f8fafc'};">
                    <div>
                      <div style="font-weight:700;font-size:0.86rem;color:#0f172a;">${n.ssid} ${n.connected ? '<span style="color:#15803d;font-size:0.74rem;">• Connected</span>' : ''}</div>
                      <div style="font-size:0.74rem;color:#64748b;">Signal: ${n.signal} &bull; ${n.band || 'Wi-Fi'} &bull; ${n.security}</div>
                    </div>
                    <button type="button" class="${n.connected ? 'btn-secondary-os' : 'btn-primary-os'}" style="padding:6px 12px;font-size:0.76rem;" data-wifi-connect="${n.ssid.replace(/"/g, '&quot;')}">
                      ${n.connected ? 'Connected' : 'Connect'}
                    </button>
                  </div>`).join('')}
              </div>
            </div>`;

          pane.querySelector('#wifi-rescan-btn').onclick = () => renderTab();
          pane.querySelector('#wifi-toggle-btn').onclick = async () => {
            const r = await fetch('/api/settings', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ wifiEnabled: !data.wifiEnabled })
            });
            const d = await r.json();
            if (d.ok) { window.BharatApp.updateState(d.state); renderTab(); }
          };
          pane.querySelectorAll('[data-wifi-connect]').forEach((btn) => {
            btn.onclick = async () => {
              const ssid = btn.dataset.wifiConnect;
              const r = await fetch('/api/network/wifi-connect', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ssid })
              });
              const d = await r.json();
              if (d.ok) {
                window.BharatApp.updateState(d.state);
                window.BharatDesktop.toast(`Connected to Wi-Fi: ${ssid}`);
                renderTab();
              }
            };
          });
        } catch (_) {
          pane.innerHTML = `<div class="settings-card"><h3>Could not scan Wi-Fi networks.</h3></div>`;
        }
        return;
      }

      if (activeTab === 'bluetooth') {
        pane.innerHTML = `<div class="settings-card"><h3>Scanning Bluetooth devices...</h3></div>`;
        try {
          const res = await fetch('/api/network/bluetooth-scan');
          const data = await res.json();
          const devs = data.devices || [];
          pane.innerHTML = `
            <div class="settings-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <div>
                  <h3>Bluetooth Devices</h3>
                  <div style="font-size:0.76rem;color:#64748b;">Discoverable as <strong>${state.user.deviceName || 'bharatos-rpi5'}</strong></div>
                </div>
                <div style="display:flex;gap:8px;">
                  <button id="bt-toggle-btn" class="btn-secondary-os" type="button">${data.bluetoothEnabled ? 'Turn Bluetooth Off' : 'Turn Bluetooth On'}</button>
                  <button id="bt-rescan-btn" class="btn-primary-os" type="button">Scan Devices</button>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:6px;">
                ${devs.length === 0 ? `<p style="font-size:0.84rem;color:#64748b;">No Bluetooth devices found. Ensure Bluetooth is turned on in Windows and click Scan Devices.</p>` : devs.map((dev) => `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border-radius:10px;border:1px solid ${dev.connected ? '#2563eb' : '#e2e8f0'};background:${dev.connected ? '#eff6ff' : '#f8fafc'};">
                    <div>
                      <div style="font-weight:700;font-size:0.86rem;color:#0f172a;">${dev.name} ${dev.connected ? '<span style="color:#15803d;font-size:0.74rem;">• Connected</span>' : ''}</div>
                      <div style="font-size:0.74rem;color:#64748b;">Type: ${dev.type}${dev.mac ? ` &bull; ${dev.mac}` : ''} &bull; ${dev.statusText || 'Paired / Nearby'}</div>
                    </div>
                    <button type="button" class="${dev.connected ? 'btn-secondary-os' : 'btn-primary-os'}" style="padding:6px 12px;font-size:0.76rem;" data-bt-id="${dev.id}" data-bt-next="${dev.connected ? '0' : '1'}" data-bt-name="${dev.name.replace(/"/g, '&quot;')}">
                      ${dev.connected ? 'Disconnect' : 'Connect'}
                    </button>
                  </div>`).join('')}
              </div>
            </div>`;

          pane.querySelector('#bt-rescan-btn').onclick = () => renderTab();
          pane.querySelector('#bt-toggle-btn').onclick = async () => {
            const r = await fetch('/api/settings', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ bluetoothEnabled: !data.bluetoothEnabled })
            });
            const d = await r.json();
            if (d.ok) { window.BharatApp.updateState(d.state); renderTab(); }
          };
          pane.querySelectorAll('[data-bt-id]').forEach((btn) => {
            btn.onclick = async () => {
              const id = btn.dataset.btId;
              const nextConn = btn.dataset.btNext === '1';
              const r = await fetch('/api/network/bluetooth-toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, connected: nextConn })
              });
              const d = await r.json();
              if (d.ok) {
                window.BharatApp.updateState(d.state);
                window.BharatDesktop.toast(`${nextConn ? 'Connected to' : 'Disconnected'} ${btn.dataset.btName}`);
                renderTab();
              }
            };
          });
        } catch (_) {
          pane.innerHTML = `<div class="settings-card"><h3>Could not scan Bluetooth devices.</h3></div>`;
        }
        return;
      }

      if (activeTab === 'downloads') {
        const res = await fetch('/api/downloads/list');
        const data = await res.json();
        const items = data.items || [];
        pane.innerHTML = `
          <div class="settings-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div>
                <h3>Internal Storage &amp; Downloads</h3>
                <div style="font-size:0.75rem;color:#64748b;">Localhost Path: <code>web-preview/data/downloads/</code> &bull; Real Pi OS: <code>~/Downloads</code></div>
              </div>
              <button id="set-dl-new" class="btn-primary-os" type="button">+ Download File URL</button>
            </div>
            ${items.length === 0 ? `<p style="font-size:0.84rem;color:#64748b;padding:12px 0;">No files downloaded yet. Use Chromium's <strong>↓ Download</strong> button, Canva PNG export, or click <strong>+ Download File URL</strong>.</p>` : `
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${items.map((it) => `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;border:1px solid #e2e8f0;background:#f8fafc;">
                    <div style="min-width:0;">
                      <div style="font-weight:600;font-size:0.84rem;color:#0f172a;">${it.name}</div>
                      <div style="font-size:0.72rem;color:#64748b;">${Math.max(1, Math.round(it.size / 1024))} KB &bull; Saved internally</div>
                    </div>
                    <div style="display:flex;gap:6px;">
                      <a href="${it.url}" target="_blank" rel="noopener" class="btn-secondary-os" style="padding:5px 10px;font-size:0.74rem;text-decoration:none;">Open</a>
                      <button type="button" class="btn-store-uninstall" data-del-dl="${it.name.replace(/"/g, '&quot;')}">Delete</button>
                    </div>
                  </div>`).join('')}
              </div>`}
          </div>`;

        pane.querySelector('#set-dl-new').onclick = async () => {
          const url = window.prompt('Enter any file URL to save into BharatOS internal Downloads:');
          if (!url || !url.trim()) return;
          const r = await fetch('/api/downloads/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: url.trim() })
          });
          const d = await r.json();
          if (r.ok && d.ok) {
            window.BharatApp.updateState(d.state);
            window.BharatDesktop.toast(`Downloaded ${d.item.name} to internal storage!`);
            renderTab();
          } else {
            window.BharatDesktop.toast(d.error || 'Download failed');
          }
        };
        pane.querySelectorAll('[data-del-dl]').forEach((btn) => {
          btn.onclick = async () => {
            const r = await fetch(`/api/downloads/${encodeURIComponent(btn.dataset.delDl)}`, { method: 'DELETE' });
            const d = await r.json();
            if (d.ok) { window.BharatApp.updateState(d.state); renderTab(); }
          };
        });
        return;
      }

      pane.innerHTML = `
        <div class="settings-card">
          <h3>About PranaOS</h3>
          <div style="font-size:0.84rem;color:#334155;line-height:1.7;">
            <strong>OS:</strong> PranaOS 1.0 (Vayu) — Made in India<br/>
            <strong>Device Name:</strong> ${state.user.deviceName || 'pranaos-rpi5'}<br/>
            <strong>User &amp; Email:</strong> ${state.user.name} (${state.user.email || 'Local Account'})<br/>
            <strong>Architecture:</strong> ARM64 (aarch64) for Raspberry Pi 4 &amp; Pi 5<br/>
            <strong>Region &amp; Timezone:</strong> ${state.user.country} &bull; ${state.user.timezone} (IST)<br/>
            <strong>Language:</strong> ${state.user.language}
          </div>
        </div>`;
    }

    settingsSwitchTab = (tabName) => {
      activeTab = tabName || 'account';
      renderTab();
    };

    renderTab();

    window.BharatWM.openWindow({
      id: 'settings',
      title: 'PranaOS Settings',
      iconHtml: window.BharatIcons.appIcon('settings'),
      width: 780,
      height: 520,
      contentEl: wrap
    });
  }

  function openMailApp(provider, appObj) {
    const isOutlook = provider === 'outlook';
    const appId = (appObj && appObj.id) || provider;
    const appTitle = isOutlook ? 'Microsoft Outlook' : 'Gmail';
    const webUrl = isOutlook ? 'https://outlook.live.com' : 'https://mail.google.com/mail/u/0/#inbox';

    const wrap = document.createElement('div');
    wrap.className = `mail-app ${isOutlook ? 'outlook' : 'gmail'}`;

    let account = { signedIn: false, email: '', mode: 'local', imapConnected: false };
    let messages = [];
    let folder = 'inbox';
    let searchQ = '';
    let selectedId = null;
    let composing = null;
    let meta = { appPassUrl: isOutlook ? 'https://account.microsoft.com/security' : 'https://myaccount.google.com/apppasswords' };

    function esc(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function fmtDate(iso) {
      try {
        return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
      } catch (_) {
        return '';
      }
    }

    function filteredMessages() {
      const q = searchQ.trim().toLowerCase();
      return messages.filter((m) => {
        if (folder === 'starred') {
          if (!m.starred || m.folder === 'trash') return false;
        } else if (m.folder !== folder) {
          return false;
        }
        if (q) {
          return `${m.from} ${m.to} ${m.subject} ${m.body}`.toLowerCase().includes(q);
        }
        return true;
      });
    }

    function renderSignIn(errorText = '') {
      const st = window.BharatApp.getState();
      const defaultEmail = (st && st.user && st.user.email) || (isOutlook ? 'aarav.sharma@outlook.com' : 'shreyassiva45@gmail.com');
      const brandColor = isOutlook ? '#0078d4' : '#1a73e8';
      wrap.innerHTML = `
        <div class="mail-topbar">
          <div class="mail-brand">
            <span style="width:24px;height:24px;display:inline-flex;">${window.BharatIcons.appIcon(provider)}</span>
            <span>${appTitle}</span>
          </div>
          <button id="ml-web-ext" class="browser-nav-btn" type="button">Open Webmail &#8599;</button>
        </div>
        <div class="mail-signin-wrap">
          <form id="ml-signin-form" class="mail-signin-card">
            <div style="width:48px;height:48px;">${window.BharatIcons.appIcon(provider)}</div>
            <h2 style="margin:0;color:#0f172a;font-size:1.3rem;">Sign in to ${appTitle}</h2>
            <p style="font-size:0.82rem;color:#475569;line-height:1.5;margin:0;">
              Works directly inside BharatOS! Enter your email to open your inbox right here. Optionally add a 16-character App Password to sync live ${appTitle} IMAP emails.
            </p>
            <div>
              <label style="display:block;font-size:0.78rem;font-weight:600;color:#334155;margin-bottom:4px;">Email Address</label>
              <input id="ml-email" type="email" value="${esc(account.email || defaultEmail)}" placeholder="you@${isOutlook ? 'outlook.com' : 'gmail.com'}" required />
            </div>
            <div>
              <label style="display:block;font-size:0.78rem;font-weight:600;color:#334155;margin-bottom:4px;">
                App Password <span style="font-weight:400;color:#64748b;">(Optional — for real live IMAP sync)</span>
              </label>
              <input id="ml-apppass" type="password" placeholder="Leave blank for instant BharatOS Mail, or paste App Password" />
              <div style="font-size:0.72rem;color:#64748b;margin-top:4px;">
                Want live sync? Create an App Password at <a href="${meta.appPassUrl}" target="_blank" rel="noopener" style="color:${brandColor};">${isOutlook ? 'Microsoft Security' : 'Google App Passwords'} &#8599;</a>
              </div>
            </div>
            ${errorText ? `<div style="padding:8px 10px;border-radius:8px;background:#fee2e2;color:#991b1b;font-size:0.78rem;">${esc(errorText)}</div>` : ''}
            <div style="display:flex;gap:8px;margin-top:4px;">
              <button id="ml-signin-btn" type="submit" class="btn-primary-os" style="flex:1;background:${brandColor};">Sign In &amp; Open Inbox</button>
            </div>
          </form>
        </div>`;

      wrap.querySelector('#ml-web-ext').onclick = () => window.open(webUrl, '_blank', 'noopener');
      wrap.querySelector('#ml-signin-form').onsubmit = async (e) => {
        e.preventDefault();
        const email = wrap.querySelector('#ml-email').value.trim();
        const appPassword = wrap.querySelector('#ml-apppass').value.trim();
        const btn = wrap.querySelector('#ml-signin-btn');
        btn.disabled = true;
        btn.textContent = appPassword ? 'Connecting via TLS IMAP...' : 'Opening Inbox...';
        try {
          const res = await fetch('/api/mail/signin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider, email, appPassword })
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            renderSignIn(data.error || 'Sign-in failed');
            return;
          }
          account = data.account;
          messages = data.messages || [];
          window.BharatDesktop.toast(`Signed into ${appTitle} (${account.email})`);
          renderInbox();
        } catch (_) {
          renderSignIn('Connection error while signing in.');
        }
      };
    }

    function renderInbox() {
      const list = filteredMessages();
      const active = list.find((m) => m.id === selectedId) || list[0] || null;
      if (active) selectedId = active.id;

      const inboxUnread = messages.filter((m) => m.folder === 'inbox' && m.unread).length;
      const modeBadge = account.imapConnected ? 'Live IMAP' : 'BharatOS Mail';

      wrap.innerHTML = `
        <div class="mail-topbar">
          <div class="mail-brand">
            <span style="width:24px;height:24px;display:inline-flex;">${window.BharatIcons.appIcon(provider)}</span>
            <span>${appTitle}</span>
            <span style="font-size:0.7rem;padding:2px 8px;border-radius:999px;background:${isOutlook ? 'rgba(255,255,255,0.2)' : '#e8f0fe'};color:${isOutlook ? '#fff' : '#1967d2'};">${modeBadge}</span>
          </div>
          <input id="ml-search" class="mail-search" type="search" placeholder="Search mail..." value="${esc(searchQ)}" />
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="font-size:0.74rem;opacity:0.9;">${esc(account.email)}</span>
            <button id="ml-sync" class="browser-nav-btn" type="button">&#x21bb; Sync</button>
            <button id="ml-signout" class="browser-nav-btn" type="button">Switch Account</button>
            <button id="ml-web-ext" class="browser-nav-btn" type="button">Web &#8599;</button>
          </div>
        </div>
        <div class="mail-body">
          <aside class="mail-sidebar">
            <button id="ml-compose-open" class="mail-compose-btn" type="button">${isOutlook ? '+ New Mail' : '✎ Compose'}</button>
            <button class="mail-folder-btn ${folder === 'inbox' ? 'active' : ''}" data-mfolder="inbox" type="button">
              <span>${isOutlook ? 'Focused Inbox' : 'Inbox'}</span>${inboxUnread ? `<strong>${inboxUnread}</strong>` : ''}
            </button>
            <button class="mail-folder-btn ${folder === 'starred' ? 'active' : ''}" data-mfolder="starred" type="button"><span>Starred</span></button>
            <button class="mail-folder-btn ${folder === 'sent' ? 'active' : ''}" data-mfolder="sent" type="button"><span>Sent</span></button>
            <button class="mail-folder-btn ${folder === 'trash' ? 'active' : ''}" data-mfolder="trash" type="button"><span>Trash</span></button>
          </aside>

          <div class="mail-list">
            ${list.length === 0 ? `<div style="padding:24px;text-align:center;font-size:0.82rem;color:#64748b;">No messages in ${folder}.</div>` : list.map((m) => `
              <button type="button" class="mail-row ${m.unread ? 'unread' : ''} ${active && active.id === m.id && !composing ? 'selected' : ''}" data-mid="${esc(m.id)}">
                <div class="mail-row-top">
                  <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.folder === 'sent' ? `To: ${m.to}` : m.from.replace(/<.*>/, '').trim())}</strong>
                  <span style="flex-shrink:0;color:#64748b;font-size:0.7rem;">${m.starred ? '★ ' : ''}${fmtDate(m.date)}</span>
                </div>
                <div class="mail-row-subj" style="font-weight:${m.unread ? '700' : '500'};">${esc(m.subject)}</div>
                <div class="mail-row-snip">${esc(m.body)}</div>
              </button>`).join('')}
          </div>

          <section class="mail-reader" id="ml-reader"></section>
        </div>
      `;

      const reader = wrap.querySelector('#ml-reader');

      if (composing) {
        reader.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <h3 style="margin:0;color:#0c2b6e;">${composing.title || 'New Message'}</h3>
            <button id="ml-cancel-compose" class="btn-secondary-os" style="padding:5px 12px;font-size:0.76rem;" type="button">Discard</button>
          </div>
          <form id="ml-send-form" class="mail-compose-box">
            <input id="ml-to" type="email" placeholder="To (e.g. aarav@outlook.com or friend@gmail.com)" value="${esc(composing.to || '')}" required />
            <input id="ml-subj" type="text" placeholder="Subject" value="${esc(composing.subject || '')}" required />
            <textarea id="ml-body" placeholder="Write your message here...">${esc(composing.body || '')}</textarea>
            <div style="display:flex;gap:8px;">
              <button id="ml-send-btn" class="btn-primary-os" style="background:${isOutlook ? '#0078d4' : '#1a73e8'};" type="submit">Send Email</button>
            </div>
          </form>`;

        reader.querySelector('#ml-cancel-compose').onclick = () => { composing = null; renderInbox(); };
        reader.querySelector('#ml-send-form').onsubmit = async (e) => {
          e.preventDefault();
          const btn = reader.querySelector('#ml-send-btn');
          btn.disabled = true;
          btn.textContent = 'Sending...';
          const res = await fetch('/api/mail/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              provider,
              to: reader.querySelector('#ml-to').value.trim(),
              subject: reader.querySelector('#ml-subj').value.trim(),
              body: reader.querySelector('#ml-body').value
            })
          });
          const data = await res.json();
          if (res.ok && data.ok) {
            messages = data.messages || messages;
            composing = null;
            folder = 'sent';
            window.BharatDesktop.toast(data.notice || 'Email sent!');
            renderInbox();
          } else {
            btn.disabled = false;
            btn.textContent = 'Send Email';
            window.BharatDesktop.toast(data.error || 'Failed to send');
          }
        };
      } else if (active) {
        reader.innerHTML = `
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;border-bottom:1px solid #e2e8f0;padding-bottom:12px;">
            <div>
              <h2 style="margin:0 0 6px;font-size:1.12rem;color:#0f172a;">${esc(active.subject)}</h2>
              <div style="font-size:0.8rem;color:#475569;"><strong>From:</strong> ${esc(active.from)}</div>
              <div style="font-size:0.76rem;color:#64748b;"><strong>To:</strong> ${esc(active.to)} &bull; ${fmtDate(active.date)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0;">
              <button id="ml-star" class="browser-nav-btn" type="button">${active.starred ? '★ Starred' : '☆ Star'}</button>
              <button id="ml-reply" class="browser-nav-btn" type="button">Reply</button>
              <button id="ml-fwd" class="browser-nav-btn" type="button">Forward</button>
              <button id="ml-del" class="btn-store-uninstall" type="button">Delete</button>
            </div>
          </div>
          <div style="white-space:pre-wrap;font-size:0.88rem;line-height:1.65;color:#1e293b;">${esc(active.body)}</div>`;

        reader.querySelector('#ml-star').onclick = async () => {
          const r = await fetch('/api/mail/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider, id: active.id, starred: !active.starred })
          });
          const d = await r.json();
          if (d.ok) { messages = d.messages; renderInbox(); }
        };
        reader.querySelector('#ml-del').onclick = async () => {
          const r = await fetch('/api/mail/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider, id: active.id, action: 'delete' })
          });
          const d = await r.json();
          if (d.ok) { messages = d.messages; selectedId = null; renderInbox(); }
        };
        reader.querySelector('#ml-reply').onclick = () => {
          const emailMatch = active.from.match(/<([^>]+)>/);
          composing = {
            title: 'Reply',
            to: emailMatch ? emailMatch[1] : active.from,
            subject: active.subject.startsWith('Re:') ? active.subject : `Re: ${active.subject}`,
            body: `\n\n--- On ${fmtDate(active.date)}, ${active.from} wrote ---\n${active.body}`
          };
          renderInbox();
        };
        reader.querySelector('#ml-fwd').onclick = () => {
          composing = {
            title: 'Forward',
            to: '',
            subject: active.subject.startsWith('Fwd:') ? active.subject : `Fwd: ${active.subject}`,
            body: `\n\n--- Forwarded Message ---\nFrom: ${active.from}\nSubject: ${active.subject}\n\n${active.body}`
          };
          renderInbox();
        };
      } else {
        reader.innerHTML = `<div style="margin:auto;text-align:center;color:#64748b;">Select an email or click Compose to write a new message.</div>`;
      }

      wrap.querySelector('#ml-compose-open').onclick = () => {
        composing = { title: 'New Message', to: '', subject: '', body: '' };
        renderInbox();
      };
      wrap.querySelector('#ml-web-ext').onclick = () => window.open(webUrl, '_blank', 'noopener');
      wrap.querySelector('#ml-sync').onclick = async () => {
        window.BharatDesktop.toast(`Syncing ${appTitle}...`);
        const r = await fetch('/api/mail/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider })
        });
        const d = await r.json();
        if (d.ok) {
          messages = d.messages || messages;
          renderInbox();
          window.BharatDesktop.toast(`${appTitle} synced!`);
        } else {
          window.BharatDesktop.toast(d.error || 'Sync failed');
        }
      };
      wrap.querySelector('#ml-signout').onclick = async () => {
        await fetch('/api/mail/signout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider })
        });
        account = { signedIn: false, email: '', mode: 'local', imapConnected: false };
        renderSignIn();
      };
      wrap.querySelector('#ml-search').addEventListener('input', (e) => {
        searchQ = e.target.value;
        const pos = e.target.selectionStart;
        renderInbox();
        const ref = wrap.querySelector('#ml-search');
        if (ref) { ref.focus(); ref.setSelectionRange(pos, pos); }
      });
      wrap.querySelectorAll('[data-mfolder]').forEach((b) => {
        b.onclick = () => { folder = b.dataset.mfolder; composing = null; selectedId = null; renderInbox(); };
      });
      wrap.querySelectorAll('[data-mid]').forEach((row) => {
        row.onclick = async () => {
          selectedId = row.dataset.mid;
          composing = null;
          const m = messages.find((x) => x.id === selectedId);
          if (m && m.unread) {
            m.unread = false;
            fetch('/api/mail/update', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ provider, id: m.id, unread: false })
            }).catch(() => {});
          }
          renderInbox();
        };
      });
    }

    async function load() {
      wrap.innerHTML = `<div style="margin:auto;padding:40px;color:#475569;">Loading ${appTitle}...</div>`;
      try {
        const res = await fetch(`/api/mail/state?provider=${provider}`);
        const data = await res.json();
        if (data.ok) {
          account = data.account;
          messages = data.messages || [];
          meta = data.meta || meta;
          if (account.signedIn) renderInbox();
          else renderSignIn();
        }
      } catch (_) {
        renderSignIn('Unable to reach BharatOS Mail service.');
      }
    }

    load();

    window.BharatWM.openWindow({
      id: appId,
      title: `${appTitle} — PranaOS Mail`,
      iconHtml: window.BharatIcons.appIcon(provider),
      width: 960,
      height: 590,
      contentEl: wrap
    });
  }

  function openWebApp(app) {
    if (app.mailProvider === 'gmail' || /mail\.google\.com|gmail\.com/i.test(app.webUrl || '') || /gmail/i.test(app.id || '')) {
      return openMailApp('gmail', app);
    }
    if (app.mailProvider === 'outlook' || /outlook\.live\.com|outlook\.office|hotmail\.com/i.test(app.webUrl || '') || /outlook/i.test(app.id || '')) {
      return openMailApp('outlook', app);
    }

    const wrap = document.createElement('div');
    wrap.className = 'browser-shell';
    const isOAuthSite = /(google\.com|gmail\.com|outlook\.live\.com|outlook\.office|live\.com|microsoftonline\.com|whatsapp\.com|canva\.com|discord\.com|youtube\.com|chatgpt\.com|instagram\.com|github\.com)/i.test(app.webUrl || '');
    let mode = isOAuthSite ? 'native' : 'proxy';

    function launchNativePopup() {
      const popup = window.open(app.webUrl, `bharatos_${app.id}`, 'width=1260,height=820,menubar=no,toolbar=no,location=yes,status=no');
      if (!popup) {
        window.open(app.webUrl, '_blank', 'noopener');
      }
      window.BharatDesktop.toast(`Opened ${app.name} in secure native window`);
    }

    function renderFrame() {
      const vp = wrap.querySelector('#wa-view');
      const modeBtn = wrap.querySelector('#wa-proxy');
      if (mode === 'native') {
        modeBtn.textContent = 'Try Embedded View';
        vp.innerHTML = `
          <div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px;text-align:center;gap:14px;background:linear-gradient(135deg,#f8fafc,#eff6ff);">
            <div style="width:74px;height:74px;">${window.BharatIcons.appIcon(app.id)}</div>
            <h2 style="color:#0c2b6e;margin:0;">${app.name}</h2>
            <p style="max-width:460px;font-size:0.86rem;color:#475569;line-height:1.55;">
              <strong>${app.name}</strong> uses secure Google / Microsoft OAuth sign-in, which blocks login inside localhost iframes.
              Launch it in a standalone native window so your real signed-in session and cookies work with zero errors.
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
              <button id="wa-launch-now" class="btn-primary-os" style="background:#0078d4;padding:11px 22px;font-size:0.88rem;" type="button">Launch ${app.name} Window &#8599;</button>
              <a href="${app.webUrl.replace(/"/g, '&quot;')}" target="_blank" rel="noopener" class="btn-secondary-os" style="text-decoration:none;padding:11px 18px;">Open in Browser Tab</a>
            </div>
          </div>`;
        vp.querySelector('#wa-launch-now').onclick = launchNativePopup;
        return;
      }

      const src = mode === 'proxy' ? `/api/browser/proxy?url=${encodeURIComponent(app.webUrl)}` : app.webUrl;
      modeBtn.textContent = mode === 'proxy' ? 'Proxy: ON' : 'Proxy: Direct';
      vp.innerHTML = `
        <iframe
          class="browser-iframe"
          src="${src.replace(/"/g, '&quot;')}"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          title="${app.name}"
        ></iframe>`;
    }

    wrap.innerHTML = `
      <div class="browser-toolbar" style="justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:600;color:#0c2b6e;">
          <span>${app.name}</span>
          <span style="font-size:0.72rem;color:#64748b;">${app.webUrl}</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button id="wa-reload" class="browser-nav-btn" type="button">&#x21bb; Reload</button>
          <button id="wa-proxy" class="browser-nav-btn" type="button">Mode</button>
          <button id="wa-popout" class="browser-nav-btn" style="background:#0078d4;color:#fff;border-color:#0078d4;" type="button">Open Full App &#8599;</button>
        </div>
      </div>
      <div class="browser-viewport" id="wa-view"></div>
    `;

    wrap.querySelector('#wa-reload').onclick = () => renderFrame();
    wrap.querySelector('#wa-proxy').onclick = () => {
      mode = mode === 'native' ? 'proxy' : mode === 'proxy' ? 'direct' : 'native';
      renderFrame();
    };
    wrap.querySelector('#wa-popout').onclick = launchNativePopup;
    renderFrame();

    window.BharatWM.openWindow({
      id: app.id,
      title: `${app.name} — BharatOS Web App`,
      iconHtml: window.BharatIcons.appIcon(app.id),
      width: 900,
      height: 580,
      contentEl: wrap
    });
  }

  function openGenericStoreApp(app) {
    if (app.webUrl) return openWebApp(app);
    const wrap = document.createElement('div');
    wrap.style.cssText = 'padding:28px;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;text-align:center;gap:14px;background:linear-gradient(135deg,#f8fafc,#eef4fc);';
    const extraCode = app.id === 'vscode'
      ? `<pre style="text-align:left;width:100%;max-width:520px;background:#0f172a;color:#93c5fd;padding:14px;border-radius:10px;font-family:var(--font-mono);font-size:0.78rem;"># hello_bharat.py — Running on BharatOS ARM64\nfor color in ["Saffron", "White", "India Green"]:\n    print(f"BharatOS Theme: {color}")</pre>`
      : '';
    wrap.innerHTML = `
      <div style="width:76px;height:76px;">${window.BharatIcons.appIcon(app.id)}</div>
      <h2 style="color:#0c2b6e;">${app.name}</h2>
      <div style="font-size:0.8rem;color:#475569;padding:4px 12px;border-radius:999px;background:#e2e8f0;">
        ${app.version} &bull; Installed via ${app.source}
      </div>
      <p style="max-width:440px;font-size:0.86rem;color:#334155;line-height:1.5;">${app.description}</p>
      ${extraCode}
    `;
    window.BharatWM.openWindow({
      id: app.id,
      title: app.name,
      iconHtml: window.BharatIcons.appIcon(app.id),
      width: 640,
      height: 440,
      contentEl: wrap
    });
  }

  function openSettingsTab(tabName) {
    window.BharatDesktop.hideOverlays();
    openSettings(tabName);
  }

  function launch(appId) {
    window.BharatDesktop.hideOverlays();
    if (appId === 'bharat-store') return window.BharatStore.open();
    if (appId === 'gallery') return openGallery();
    if (appId === 'chromium') return openChromium();
    if (appId === 'canva') return openCanva();
    if (appId === 'minecraft') return openMinecraft();
    if (appId === 'files') return openFiles();
    if (appId === 'terminal') return openTerminal();
    if (appId === 'settings') return openSettings('account');

    const state = window.BharatApp.getState();
    const item = (state.catalog || []).find((a) => a.id === appId);
    if (item) {
      openGenericStoreApp(item);
    }
  }

  return { launch, openSettingsTab };
})();
