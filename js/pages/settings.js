/**
 * Page 7: Settings (Theme, Sound, Wheel Palettes, Fairness Mode, Backup, Reset)
 */
window.ChorePages = window.ChorePages || {};

window.ChorePages.settings = (function () {
  'use strict';

  const Store = window.ChoreStore;
  const Config = window.ChoreConfig;
  const UI = window.ChoreUI;
  const H = window.ChoreHelpers;

  function render(container) {
    const state = Store.getState();
    const s = state.settings;

    container.innerHTML = `
      <div class="page-enter flex-col gap-5" style="max-width:880px;">
        <div>
          <h2 style="font-size:24px;">Settings &amp; Preferences</h2>
          <p class="muted" style="font-size:13.5px;">Customize appearance, spinning wheel colors, sounds, fairness rules, and household data</p>
        </div>

        <!-- Appearance -->
        <section class="card">
          <h3 class="card-title mb-3">${UI.icon('sun', 18)} Appearance</h3>
          <div class="setting-row">
            <div>
              <div class="fw-700">Dark Mode</div>
              <div class="muted" style="font-size:13px;">Switch between warm light mode and midnight dark mode</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="set-dark-mode" ${s.theme === 'dark' ? 'checked' : ''} />
              <span class="switch-slider"></span>
            </label>
          </div>
          <div class="setting-row">
            <div>
              <div class="fw-700">Confetti Celebrations</div>
              <div class="muted" style="font-size:13px;">Launch colorful confetti when chores are completed or won</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="set-confetti" ${s.confettiEnabled !== false ? 'checked' : ''} />
              <span class="switch-slider"></span>
            </label>
          </div>
          <div class="setting-row">
            <div>
              <div class="fw-700">Pending Chore Notifications</div>
              <div class="muted" style="font-size:13px;">Show overdue &amp; due-today alerts in the top notification bell</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="set-notifs" ${s.notificationsEnabled !== false ? 'checked' : ''} />
              <span class="switch-slider"></span>
            </label>
          </div>
        </section>

        <!-- Sound -->
        <section class="card">
          <h3 class="card-title mb-3">${UI.icon('volume', 18)} Sound Effects</h3>
          <div class="setting-row">
            <div>
              <div class="fw-700">Enable Sound Effects</div>
              <div class="muted" style="font-size:13px;">Play wheel ticks, winner fanfare, and completion chimes</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="set-sound" ${s.soundEnabled !== false ? 'checked' : ''} />
              <span class="switch-slider"></span>
            </label>
          </div>
          <div class="setting-row">
            <div style="flex:1;">
              <div class="fw-700">Volume (${Math.round((s.soundVolume ?? 0.6) * 100)}%)</div>
              <input type="range" min="0" max="100" step="5" value="${Math.round((s.soundVolume ?? 0.6) * 100)}" id="set-volume" style="width:100%;max-width:280px;margin-top:6px;accent-color:var(--primary);" />
            </div>
            <button type="button" class="btn btn-sm btn-outline" id="set-test-sound">Test Sound</button>
          </div>
        </section>

        <!-- Wheel Color Palette -->
        <section class="card">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div>
              <h3 class="card-title">${UI.icon('wheel', 18)} Spinning Wheel Colors</h3>
              <p class="card-subtitle">Pick a palette or use each member's unique avatar color</p>
            </div>
          </div>
          <div class="setting-row" style="border-bottom:1px solid var(--border-subtle);padding-bottom:14px;margin-bottom:14px;">
            <div>
              <div class="fw-700">Use Member Colors on Wheel</div>
              <div class="muted" style="font-size:13px;">Match each member slice to their personal color instead of the theme palette</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="set-custom-member-colors" ${s.useCustomWheelColors ? 'checked' : ''} />
              <span class="switch-slider"></span>
            </label>
          </div>
          <div class="grid grid-2">
            ${Object.values(Config.WHEEL_PALETTES).map(p => `
              <div class="palette-card ${s.wheelPalette === p.id ? 'active' : ''}" data-palette="${p.id}" role="button" tabindex="0">
                <div class="flex items-center justify-between">
                  <strong style="font-size:14.5px;">${H.escapeHtml(p.name)}</strong>
                  ${s.wheelPalette === p.id ? `<span class="badge badge-primary">Active</span>` : ''}
                </div>
                <p class="muted" style="font-size:12px;margin-top:2px;">${H.escapeHtml(p.description)}</p>
                <div class="palette-dots">
                  ${p.colors.slice(0, 6).map(c => `<span style="background:${c};"></span>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Fairness & Automation -->
        <section class="card">
          <h3 class="card-title mb-3">${UI.icon('scale', 18)} Fairness &amp; Scheduling</h3>
          <div class="setting-row flex-wrap">
            <div>
              <div class="fw-700">Fairness Distribution Mode</div>
              <div class="muted" style="font-size:13px;">Control how priority is calculated for wheel spins &amp; auto-assignments</div>
            </div>
            <select class="select" id="set-fairness-mode" style="width:auto;min-width:220px;">
              <option value="points" ${s.fairnessMode === 'points' ? 'selected' : ''}>Balanced by Difficulty Points</option>
              <option value="count" ${s.fairnessMode === 'count' ? 'selected' : ''}>Balanced by Chore Count</option>
              <option value="random" ${s.fairnessMode === 'random' ? 'selected' : ''}>Pure Uniform Random</option>
            </select>
          </div>
          <div class="setting-row">
            <div>
              <div class="fw-700">Auto-Schedule Recurring Chores</div>
              <div class="muted" style="font-size:13px;">Automatically create the next Daily or Weekly task when completed</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="set-auto-recur" ${s.autoRecur !== false ? 'checked' : ''} />
              <span class="switch-slider"></span>
            </label>
          </div>
        </section>

        <!-- Backup & Reset -->
        <section class="card">
          <h3 class="card-title mb-3">${UI.icon('download', 18)} Data Backup &amp; Reset</h3>
          <div class="setting-row flex-wrap">
            <div>
              <div class="fw-700">Export / Import Household Data</div>
              <div class="muted" style="font-size:13px;">Download a JSON backup of members, chores, history, and settings</div>
            </div>
            <div class="flex gap-2">
              <button type="button" class="btn btn-sm btn-outline" id="set-export-btn">${UI.icon('download', 15)} Export JSON</button>
              <button type="button" class="btn btn-sm btn-outline" id="set-import-btn">${UI.icon('upload', 15)} Import JSON</button>
              <input type="file" accept="application/json,.json" id="set-import-file" hidden />
            </div>
          </div>
          <div class="setting-row flex-wrap">
            <div>
              <div class="fw-700">Restore Sample Data</div>
              <div class="muted" style="font-size:13px;">Reset to the default 4 members and 8 starter household chores</div>
            </div>
            <button type="button" class="btn btn-sm btn-outline" id="set-reset-sample">Restore Defaults</button>
          </div>
          <div class="setting-row flex-wrap">
            <div>
              <div class="fw-700 text-danger">Erase All Household Data</div>
              <div class="muted" style="font-size:13px;">Permanently delete all members, chores, and history from this browser</div>
            </div>
            <button type="button" class="btn btn-sm btn-danger" id="set-reset-empty">Reset All Data</button>
          </div>
        </section>
      </div>
    `;

    // Bindings
    container.querySelector('#set-dark-mode').addEventListener('change', (e) => {
      Store.updateSettings({ theme: e.target.checked ? 'dark' : 'light' });
      UI.toast(e.target.checked ? 'Dark mode enabled' : 'Light mode enabled', 'info');
    });

    container.querySelector('#set-confetti').addEventListener('change', (e) => {
      Store.updateSettings({ confettiEnabled: e.target.checked });
    });

    container.querySelector('#set-notifs').addEventListener('change', (e) => {
      Store.updateSettings({ notificationsEnabled: e.target.checked });
    });

    container.querySelector('#set-sound').addEventListener('change', (e) => {
      Store.updateSettings({ soundEnabled: e.target.checked });
      if (e.target.checked) window.ChoreSound.click();
    });

    const vol = container.querySelector('#set-volume');
    vol.addEventListener('input', () => {
      Store.updateSettings({ soundVolume: Number(vol.value) / 100 });
    });

    container.querySelector('#set-test-sound').addEventListener('click', () => {
      window.ChoreSound.win();
    });

    container.querySelector('#set-custom-member-colors').addEventListener('change', (e) => {
      Store.updateSettings({ useCustomWheelColors: e.target.checked });
      UI.toast(e.target.checked ? 'Wheel will use member colors!' : 'Wheel will use selected palette.', 'info');
    });

    container.querySelectorAll('[data-palette]').forEach(card => {
      card.addEventListener('click', () => {
        Store.updateSettings({ wheelPalette: card.dataset.palette, useCustomWheelColors: false });
        window.ChoreSound.click();
        UI.toast('Wheel palette updated!', 'success');
      });
    });

    container.querySelector('#set-fairness-mode').addEventListener('change', (e) => {
      Store.updateSettings({ fairnessMode: e.target.value });
      UI.toast('Fairness distribution mode updated.', 'info');
    });

    container.querySelector('#set-auto-recur').addEventListener('change', (e) => {
      Store.updateSettings({ autoRecur: e.target.checked });
    });

    container.querySelector('#set-export-btn').addEventListener('click', () => {
      const json = Store.exportJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `household-chore-wheel-backup-${H.todayIso()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      UI.toast('Backup downloaded!', 'success');
    });

    const fileInput = container.querySelector('#set-import-file');
    container.querySelector('#set-import-btn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = Store.importJson(String(reader.result || ''));
        if (res.ok) {
          UI.toast('Household data imported successfully!', 'success');
        } else {
          UI.toast(res.error, 'error');
        }
      };
      reader.readAsText(file);
    });

    container.querySelector('#set-reset-sample').addEventListener('click', () => {
      UI.confirmModal({
        title: 'Restore Sample Data',
        message: 'Replace your current data with the default starter members and 8 sample chores?',
        confirmLabel: 'Restore Defaults',
        confirmClass: 'btn-primary',
        onConfirm: () => {
          Store.resetAllData('sample');
          UI.toast('Sample household data restored!', 'success');
        }
      });
    });

    container.querySelector('#set-reset-empty').addEventListener('click', () => {
      UI.confirmModal({
        title: 'Reset All Household Data',
        message: 'This will permanently erase all members, chores, and history saved in this browser.',
        confirmLabel: 'Erase Everything',
        confirmClass: 'btn-danger',
        requireWord: 'RESET',
        onConfirm: () => {
          Store.resetAllData('empty');
          UI.toast('All household data cleared.', 'info');
        }
      });
    });
  }

  return { render };
})();
