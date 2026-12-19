/**
 * Household Chore Wheel — App Shell & Hash Router
 */
(function () {
  'use strict';

  const Store = window.ChoreStore;
  const UI = window.ChoreUI;
  const H = window.ChoreHelpers;

  const ROUTES = [
    { id: 'dashboard', label: 'Dashboard', title: 'Household Chore Wheel', subtitle: 'Overview of chores & household activity', icon: 'home' },
    { id: 'wheel', label: 'Spin the Wheel', title: 'Spin the Wheel', subtitle: 'Random & fair interactive chore spinner', icon: 'wheel' },
    { id: 'chores', label: 'Manage Chores', title: 'Manage Chores', subtitle: 'Add, edit, filter, and track tasks', icon: 'list' },
    { id: 'members', label: 'Members', title: 'Household Members', subtitle: 'Colors, avatars, and rotation pool', icon: 'users' },
    { id: 'assignments', label: 'Assignments', title: 'Chore Assignments', subtitle: 'Auto-balance, manual edits & undo', icon: 'assign' },
    { id: 'stats', label: 'Statistics', title: 'History & Statistics', subtitle: 'Weekly/monthly fairness insights', icon: 'chart' },
    { id: 'settings', label: 'Settings', title: 'Settings', subtitle: 'Theme, sound, palettes & backups', icon: 'settings' }
  ];

  let currentRoute = 'dashboard';
  let notifOpen = false;

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
  }

  function getRouteFromHash() {
    const raw = (window.location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    return ROUTES.some(r => r.id === raw) ? raw : 'dashboard';
  }

  function navigate(routeId) {
    const safe = ROUTES.some(r => r.id === routeId) ? routeId : 'dashboard';
    if (window.location.hash !== `#${safe}`) {
      window.location.hash = safe;
    } else {
      renderAll();
    }
    closeMobileSidebar();
  }

  function openMobileSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-backdrop').classList.add('open');
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.remove('open');
  }

  function renderNav() {
    const state = Store.getState();
    const pendingCount = state.chores.filter(c => c.status !== 'completed').length;
    const overdueCount = state.chores.filter(c => H.isOverdue(c)).length;

    const navEl = document.getElementById('sidebar-nav');
    navEl.innerHTML = ROUTES.map(r => {
      let badgeHtml = '';
      if (r.id === 'chores' && pendingCount > 0) {
        badgeHtml = `<span class="nav-badge ${overdueCount > 0 ? 'danger' : ''}">${pendingCount}</span>`;
      } else if (r.id === 'members') {
        badgeHtml = `<span class="nav-badge">${state.members.length}</span>`;
      }
      return `
        <a href="#${r.id}" class="nav-item ${currentRoute === r.id ? 'active' : ''}" data-nav="${r.id}">
          ${UI.icon(r.icon)}
          <span>${r.label}</span>
          ${badgeHtml}
        </a>
      `;
    }).join('');

    const bottomNav = document.getElementById('bottom-nav');
    bottomNav.innerHTML = `
      <a href="#dashboard" class="bottom-nav-item ${currentRoute === 'dashboard' ? 'active' : ''}" data-nav="dashboard">
        ${UI.icon('home')}<span>Home</span>
      </a>
      <a href="#chores" class="bottom-nav-item ${currentRoute === 'chores' ? 'active' : ''}" data-nav="chores">
        ${UI.icon('list')}<span>Chores</span>
      </a>
      <a href="#wheel" class="bottom-nav-item ${currentRoute === 'wheel' ? 'active' : ''}" data-nav="wheel" aria-label="Spin the Wheel">
        <span class="bottom-nav-spin">${UI.icon('wheel', 22)}</span>
      </a>
      <a href="#assignments" class="bottom-nav-item ${currentRoute === 'assignments' ? 'active' : ''}" data-nav="assignments">
        ${UI.icon('assign')}<span>Assign</span>
      </a>
      <a href="#stats" class="bottom-nav-item ${currentRoute === 'stats' ? 'active' : ''}" data-nav="stats">
        ${UI.icon('chart')}<span>Stats</span>
      </a>
    `;
  }

  function renderTopbar() {
    const state = Store.getState();
    const route = ROUTES.find(r => r.id === currentRoute) || ROUTES[0];
    document.getElementById('topbar-title').textContent = route.title;
    document.getElementById('topbar-subtitle').textContent = route.subtitle;

    const isDark = state.settings.theme === 'dark';
    const isMuted = !state.settings.soundEnabled;

    const themeBtn = document.getElementById('topbar-theme-btn');
    themeBtn.innerHTML = UI.icon(isDark ? 'sun' : 'moon');
    themeBtn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';

    const soundBtn = document.getElementById('topbar-sound-btn');
    soundBtn.innerHTML = UI.icon(isMuted ? 'mute' : 'volume');
    soundBtn.title = isMuted ? 'Unmute sound effects' : 'Mute sound effects';

    // Pending & Overdue Notifications
    const notifAlerts = state.settings.notificationsEnabled === false
      ? []
      : state.chores.filter(c => {
          if (c.status === 'completed') return false;
          return H.isOverdue(c) || c.dueDate === H.todayIso();
        });

    const notifCountEl = document.getElementById('notif-count');
    if (notifAlerts.length > 0) {
      notifCountEl.style.display = 'grid';
      notifCountEl.textContent = notifAlerts.length > 9 ? '9+' : String(notifAlerts.length);
    } else {
      notifCountEl.style.display = 'none';
    }

    const pop = document.getElementById('notif-popover');
    if (notifOpen) {
      pop.style.display = 'block';
      pop.innerHTML = `
        <div class="flex items-center justify-between mb-2">
          <strong style="font-size:14px;">Chore Reminders (${notifAlerts.length})</strong>
          <button type="button" class="btn btn-sm btn-outline" id="notif-goto-chores" style="padding:4px 10px;">View All</button>
        </div>
        ${state.settings.notificationsEnabled === false
          ? `<p class="muted" style="font-size:13px;padding:12px 0;">Notifications are turned off in Settings.</p>`
          : notifAlerts.length === 0
            ? `<p class="muted" style="font-size:13px;padding:14px 0;text-align:center;">🎉 No overdue or due-today chores!</p>`
            : `<div class="flex-col gap-2" style="max-height:260px;overflow-y:auto;">
                ${notifAlerts.map(c => {
                  const over = H.isOverdue(c);
                  const m = Store.getMemberById(c.assignedMemberId);
                  return `
                    <div class="flex items-center justify-between gap-2" style="padding:8px 10px;border-radius:var(--radius-sm);background:var(--bg-surface-2);">
                      <div style="min-width:0;">
                        <div class="fw-600 truncate" style="font-size:13px;">${H.escapeHtml(c.name)}</div>
                        <div class="muted" style="font-size:11.5px;">${m ? H.escapeHtml(m.name) : 'Unassigned'} · ${over ? 'Overdue' : 'Due today'}</div>
                      </div>
                      <span class="badge ${over ? 'badge-overdue' : 'badge-pending'}">${over ? 'Late' : 'Today'}</span>
                    </div>
                  `;
                }).join('')}
              </div>`
        }
      `;
      const gotoBtn = pop.querySelector('#notif-goto-chores');
      if (gotoBtn) {
        gotoBtn.addEventListener('click', () => {
          notifOpen = false;
          navigate('chores');
        });
      }
    } else {
      pop.style.display = 'none';
    }
  }

  function renderPage() {
    const content = document.getElementById('page-content');
    const pageModule = window.ChorePages[currentRoute] || window.ChorePages.dashboard;
    if (typeof pageModule.render === 'function') {
      pageModule.render(content);
    }
  }

  function renderAll() {
    const state = Store.getState();
    applyTheme(state.settings.theme);
    renderNav();
    renderTopbar();
    renderPage();
  }

  function init() {
    Store.load();
    currentRoute = getRouteFromHash();

    // Global delegated navigation clicks
    document.addEventListener('click', (e) => {
      const navTarget = e.target.closest('[data-nav]');
      if (navTarget) {
        e.preventDefault();
        const dest = navTarget.dataset.nav;
        if (dest !== currentRoute) {
          if (window.ChorePages.wheel && typeof window.ChorePages.wheel.cleanup === 'function') {
            window.ChorePages.wheel.cleanup();
          }
          navigate(dest);
        } else {
          closeMobileSidebar();
        }
        return;
      }

      // Close notification popover on outside click
      if (notifOpen && !e.target.closest('#notif-wrapper')) {
        notifOpen = false;
        renderTopbar();
      }
    });

    // Global Escape key closes modal/popover/sidebar
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        UI.closeModal();
        closeMobileSidebar();
        if (notifOpen) {
          notifOpen = false;
          renderTopbar();
        }
      }
    });

    // Hash routing
    window.addEventListener('hashchange', () => {
      const next = getRouteFromHash();
      if (next !== currentRoute) {
        if (currentRoute === 'wheel' && window.ChorePages.wheel && window.ChorePages.wheel.cleanup) {
          window.ChorePages.wheel.cleanup();
        }
        currentRoute = next;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        renderAll();
      }
    });

    // Sidebar controls
    document.getElementById('mobile-menu-btn').addEventListener('click', openMobileSidebar);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    // Topbar buttons
    document.getElementById('topbar-theme-btn').addEventListener('click', () => {
      const isDark = Store.getState().settings.theme === 'dark';
      Store.updateSettings({ theme: isDark ? 'light' : 'dark' });
    });

    document.getElementById('topbar-sound-btn').addEventListener('click', () => {
      const enabled = Store.getState().settings.soundEnabled !== false;
      Store.updateSettings({ soundEnabled: !enabled });
      UI.toast(!enabled ? 'Sound effects enabled' : 'Sound muted', 'info');
    });

    document.getElementById('topbar-notif-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      notifOpen = !notifOpen;
      renderTopbar();
    });

    // Subscribe to state updates
    Store.subscribe(() => {
      applyTheme(Store.getState().settings.theme);
      renderNav();
      renderTopbar();
      // Keep the wheel smooth while it animates
      renderPage();
    });

    renderAll();

    // Friendly initial reminder toast if overdue chores exist
    const overdue = Store.getState().chores.filter(c => H.isOverdue(c)).length;
    if (overdue > 0 && Store.getState().settings.notificationsEnabled !== false) {
      setTimeout(() => {
        UI.toast(`Reminder: ${overdue} overdue chore${overdue === 1 ? '' : 's'} need attention.`, 'error');
      }, 900);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
