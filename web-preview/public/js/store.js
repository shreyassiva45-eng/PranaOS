'use strict';

window.BharatStore = (() => {
  const CATEGORIES = [
    { key: 'Featured', label: 'Home' },
    { key: 'Web Apps', label: 'Web Apps (PWA)' },
    { key: 'Browsers & Productivity', label: 'Productivity' },
    { key: 'Design & Creativity', label: 'Design & Media' },
    { key: 'Games', label: 'Games' },
    { key: 'Developer Tools', label: 'Developer Tools' },
    { key: 'Installed', label: 'Installed' }
  ];

  let activeCategory = 'Featured';
  let searchQuery = '';
  let busyApps = new Map();
  let containerEl = null;

  function renderStars(rating) {
    const full = Math.round(rating);
    return '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full));
  }

  function getFilteredApps(catalog) {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((app) => {
      if (q) {
        const hay = `${app.name} ${app.description} ${app.category} ${app.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activeCategory === 'Featured') return q ? true : app.featured;
      if (activeCategory === 'Web Apps') return Boolean(app.webUrl || app.source === 'Web App (PWA)');
      if (activeCategory === 'Installed') return app.installed;
      return app.category === activeCategory;
    });
  }

  async function installApp(appId, appName) {
    if (busyApps.has(appId)) return;
    busyApps.set(appId, 15);
    render();

    const stepTimer = setInterval(() => {
      const cur = busyApps.get(appId) || 0;
      if (cur < 88) {
        busyApps.set(appId, cur + 24);
        render();
      }
    }, 160);

    try {
      await new Promise((r) => setTimeout(r, 580));
      const res = await fetch('/api/store/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId })
      });
      const data = await res.json();
      clearInterval(stepTimer);
      busyApps.delete(appId);
      if (res.ok && data.ok) {
        window.BharatApp.updateState(data.state);
        window.BharatDesktop.toast(`Installed ${appName} — added to Desktop & Dock!`);
      } else {
        window.BharatDesktop.toast(data.error || `Failed to install ${appName}`);
      }
      render();
    } catch (err) {
      clearInterval(stepTimer);
      busyApps.delete(appId);
      window.BharatDesktop.toast(`Network error installing ${appName}`);
      render();
    }
  }

  async function uninstallApp(appId, appName) {
    if (busyApps.has(appId)) return;
    try {
      const res = await fetch('/api/store/uninstall', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        window.BharatWM.closeWindow(appId);
        window.BharatApp.updateState(data.state);
        window.BharatDesktop.toast(`Uninstalled ${appName} from PranaOS`);
      } else {
        window.BharatDesktop.toast(data.error || `Could not uninstall ${appName}`);
      }
      render();
    } catch (err) {
      window.BharatDesktop.toast(`Error uninstalling ${appName}`);
    }
  }

  function render() {
    if (!containerEl) return;
    const state = window.BharatApp.getState();
    if (!state) return;

    const catalog = state.catalog || [];
    const apps = getFilteredApps(catalog);
    const installedCount = catalog.filter((a) => a.installed).length;

    const headingTitle = searchQuery.trim()
      ? `Search results for "${searchQuery.trim()}"`
      : activeCategory === 'Featured'
        ? 'Prana Store — Featured Apps & Games'
        : `Prana Store — ${activeCategory}`;

    containerEl.innerHTML = `
      <div class="store-layout">
        <aside class="store-sidebar" aria-label="Bharat Store Categories">
          ${CATEGORIES.map((cat) => `
            <button
              type="button"
              class="store-nav-btn ${activeCategory === cat.key ? 'active' : ''}"
              data-cat="${cat.key}"
            >
              <span>${cat.label}</span>
              ${cat.key === 'Installed' ? `<span class="store-nav-count">${installedCount}</span>` : ''}
            </button>`).join('')}
          <div style="margin-top:auto;padding:10px 8px;font-size:0.72rem;color:#5b6a84;border-top:1px solid rgba(15,32,68,0.08);">
            <strong>ARM64 Repos Active</strong><br/>
            APT &bull; Flathub &bull; Pi-Apps
          </div>
        </aside>

        <section class="store-main">
          <div class="prana-store-hero">
            <div>
              <h3>Prana Store &bull; Made in India</h3>
              <p>One-click ARM64 apps, games, and any Web App (Gmail, Outlook, Canva, Minecraft &amp; more).</p>
            </div>
            <span style="padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.16);font-size:0.74rem;font-weight:700;">PranaOS 1.0 Vayu</span>
          </div>

          <div class="store-header">
            <h2>${headingTitle}</h2>
            <input
              id="bharat-store-search"
              class="store-search"
              type="search"
              placeholder="Search apps &amp; games..."
              value="${searchQuery.replace(/"/g, '&quot;')}"
            />
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 12px;margin-bottom:14px;border-radius:12px;background:rgba(255,255,255,0.88);border:1px solid rgba(12,43,110,0.12);">
            <strong style="font-size:0.78rem;color:#0c2b6e;">Install Any Web App:</strong>
            <input id="store-web-name" type="text" placeholder="App Name (e.g. Outlook)" style="padding:6px 10px;border-radius:7px;border:1px solid #cbd5e1;font-size:0.78rem;width:155px;" />
            <input id="store-web-url" type="text" placeholder="Website URL (e.g. outlook.live.com)" style="padding:6px 10px;border-radius:7px;border:1px solid #cbd5e1;font-size:0.78rem;flex:1;min-width:180px;" />
            <button id="store-web-install-btn" type="button" class="btn-store-install">+ Install Web App</button>
          </div>

          ${apps.length === 0 ? `
            <div style="padding:36px;text-align:center;color:#5b6a84;">
              No apps matched your search in Bharat Store.
            </div>
          ` : `
            <div class="store-grid">
              ${apps.map((app) => {
                const progress = busyApps.get(app.id);
                let actionsHtml = '';
                if (typeof progress === 'number') {
                  actionsHtml = `
                    <div style="width:100%;">
                      <div style="font-size:0.74rem;color:#0c2b6e;margin-bottom:4px;font-weight:600;">Installing ${app.shortName}... ${progress}%</div>
                      <div class="store-progress-bar"><div class="store-progress-inner" style="width:${progress}%"></div></div>
                    </div>`;
                } else if (app.installed) {
                  actionsHtml = `
                    <button type="button" class="btn-store-launch" data-launch="${app.id}">Launch</button>
                    ${app.core ? '<span style="font-size:0.72rem;color:#64748b;font-weight:600;">System Core</span>' : `<button type="button" class="btn-store-uninstall" data-uninstall="${app.id}" data-name="${app.name}">Uninstall</button>`}
                  `;
                } else {
                  actionsHtml = `
                    <button type="button" class="btn-store-install" data-install="${app.id}" data-name="${app.name}">Install</button>
                    <span style="font-size:0.74rem;color:#64748b;">${app.size}</span>
                  `;
                }

                return `
                  <article class="store-card" data-app-card="${app.id}">
                    <div class="store-card-top">
                      <div class="store-card-icon">${window.BharatIcons.appIcon(app.id)}</div>
                      <div class="store-card-meta">
                        <div class="store-card-title">${app.name}</div>
                        <div class="store-stars" title="${app.rating} / 5">${renderStars(app.rating)}</div>
                        <div class="store-badge-row">
                          <span class="store-source-chip">${app.source}</span>
                          <span>${app.version}</span>
                        </div>
                      </div>
                    </div>
                    <p class="store-card-desc">${app.description}</p>
                    <div class="store-card-actions">${actionsHtml}</div>
                  </article>`;
              }).join('')}
            </div>
          `}
        </section>
      </div>
    `;

    containerEl.querySelectorAll('.store-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        render();
      });
    });

    const searchInput = containerEl.querySelector('#bharat-store-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const refreshed = containerEl.querySelector('#bharat-store-search');
        if (refreshed) {
          refreshed.focus();
          refreshed.setSelectionRange(pos, pos);
        }
      });
    }

    containerEl.querySelectorAll('[data-install]').forEach((btn) => {
      btn.addEventListener('click', () => installApp(btn.dataset.install, btn.dataset.name));
    });

    containerEl.querySelectorAll('[data-uninstall]').forEach((btn) => {
      btn.addEventListener('click', () => uninstallApp(btn.dataset.uninstall, btn.dataset.name));
    });

    containerEl.querySelectorAll('[data-launch]').forEach((btn) => {
      btn.addEventListener('click', () => window.BharatApps.launch(btn.dataset.launch));
    });

    const webInstallBtn = containerEl.querySelector('#store-web-install-btn');
    if (webInstallBtn) {
      webInstallBtn.onclick = async () => {
        const name = (containerEl.querySelector('#store-web-name').value || '').trim();
        const url = (containerEl.querySelector('#store-web-url').value || '').trim();
        if (!url) {
          window.BharatDesktop.toast('Enter a website URL (e.g. outlook.live.com)');
          return;
        }
        const res = await fetch('/api/store/install-web-app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, url })
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          window.BharatApp.updateState(data.state);
          window.BharatDesktop.toast(`Installed ${data.app.name} onto BharatOS Desktop & Dock!`);
          render();
        } else {
          window.BharatDesktop.toast(data.error || 'Could not install web app');
        }
      };
    }
  }

  function open() {
    containerEl = document.createElement('div');
    containerEl.style.height = '100%';
    window.BharatWM.openWindow({
      id: 'bharat-store',
      title: 'Prana Store',
      iconHtml: window.BharatIcons.appIcon('bharat-store'),
      width: 860,
      height: 550,
      contentEl: containerEl
    });
    render();
  }

  function refreshIfOpen() {
    if (window.BharatWM.isOpen('bharat-store') && containerEl) {
      render();
    }
  }

  return { open, refreshIfOpen };
})();
