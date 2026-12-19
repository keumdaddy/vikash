/**
 * Reusable UI Builders: SVG icons, modals, toasts, badges, avatars, empty states
 */
window.ChoreUI = (function () {
  'use strict';

  const H = window.ChoreHelpers;
  const Config = window.ChoreConfig;

  const ICONS = {
    home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    wheel: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    assign: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    chart: '<path d="M18 20V10M12 20V4M6 20v-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    settings: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    plus: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>',
    check: '<path d="M20 6L9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    sun: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M23 9l-6 6M17 9l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    close: '<path d="M18 6L6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    undo: '<path d="M3 7v6h6M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6.7 3L3 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    search: '<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M21 21l-4.35-4.35" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    clock: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 2v4M8 2v4M3 10h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    sparkles: '<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v4M12 17h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    scale: '<path d="M12 3v18M5 8h14M6 8l-3 7h6l-3-7zM18 8l-3 7h6l-3-7zM8 21h8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    repeat: '<path d="M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  function icon(name, size) {
    const svgBody = ICONS[name] || ICONS.sparkles;
    const dim = size ? ` width="${size}" height="${size}"` : '';
    return `<svg viewBox="0 0 24 24"${dim} aria-hidden="true">${svgBody}</svg>`;
  }

  function avatar(member, sizeClass) {
    if (!member) {
      return `<span class="avatar ${sizeClass || ''}" style="background:#9CA3AF" title="Unassigned">?</span>`;
    }
    const content = member.avatar ? H.escapeHtml(member.avatar) : H.initials(member.name);
    return `<span class="avatar ${sizeClass || ''}" style="background:${H.escapeHtml(member.color)}" title="${H.escapeHtml(member.name)}">${content}</span>`;
  }

  function statusBadge(chore) {
    const st = H.getChoreEffectiveStatus(chore);
    if (st === 'completed') return `<span class="badge badge-completed">✓ Completed</span>`;
    if (st === 'overdue') return `<span class="badge badge-overdue">! Overdue</span>`;
    return `<span class="badge badge-pending">◷ Pending</span>`;
  }

  function difficultyBadge(difficulty) {
    const d = Config.DIFFICULTIES[difficulty] || Config.DIFFICULTIES.medium;
    return `<span class="badge badge-${d.id}">${d.label} · ${d.points}pt${d.points > 1 ? 's' : ''}</span>`;
  }

  function scheduleBadge(schedule) {
    if (schedule === 'daily') return `<span class="badge badge-secondary">${icon('repeat', 12)} Daily</span>`;
    if (schedule === 'weekly') return `<span class="badge badge-violet">${icon('repeat', 12)} Weekly</span>`;
    return `<span class="badge badge-neutral">One-time</span>`;
  }

  function emptyState(emoji, title, description, actionHtml) {
    return `
      <div class="empty-state">
        <div class="empty-icon">${emoji}</div>
        <h3 style="color:var(--text-primary);font-size:18px;">${H.escapeHtml(title)}</h3>
        <p style="max-width:360px;font-size:13.5px;">${H.escapeHtml(description)}</p>
        ${actionHtml ? `<div class="mt-2">${actionHtml}</div>` : ''}
      </div>
    `;
  }

  // ---- Toast Notifications ----
  function toast(message, type) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = `toast ${type || 'info'}`;
    const symbol = type === 'success' ? '✓' : type === 'error' ? '!' : 'i';
    el.innerHTML = `<span style="font-weight:800;font-size:15px;">${symbol}</span><span>${H.escapeHtml(message)}</span>`;
    container.appendChild(el);

    setTimeout(() => {
      el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  // ---- Modal System ----
  function closeModal() {
    const existing = document.getElementById('active-modal');
    if (existing) existing.remove();
    document.body.style.overflow = '';
  }

  function openModal({ title, bodyHtml, footerHtml, onMount, maxWidth }) {
    closeModal();
    const wrap = document.createElement('div');
    wrap.id = 'active-modal';
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `
      <div class="modal-panel" role="dialog" aria-modal="true" style="${maxWidth ? `max-width:${maxWidth}` : ''}">
        <div class="modal-header">
          <h2 class="modal-title">${H.escapeHtml(title)}</h2>
          <button type="button" class="icon-btn icon-btn-sm" data-modal-close aria-label="Close">
            ${icon('close')}
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;
    document.body.appendChild(wrap);
    document.body.style.overflow = 'hidden';

    wrap.addEventListener('click', (e) => {
      if (e.target === wrap || e.target.closest('[data-modal-close]')) {
        closeModal();
      }
    });

    if (typeof onMount === 'function') {
      onMount(wrap);
    }
    return wrap;
  }

  function confirmModal({ title, message, confirmLabel, confirmClass, onConfirm, requireWord }) {
    const needsWord = !!requireWord;
    openModal({
      title,
      bodyHtml: `
        <p class="secondary" style="font-size:14.5px;">${H.escapeHtml(message)}</p>
        ${needsWord ? `
          <div class="form-group mt-4">
            <label class="form-label">Type <strong>${H.escapeHtml(requireWord)}</strong> to confirm</label>
            <input type="text" class="input" id="confirm-word-input" placeholder="${H.escapeHtml(requireWord)}" autocomplete="off" />
          </div>
        ` : ''}
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" data-modal-close>Cancel</button>
        <button type="button" class="btn ${confirmClass || 'btn-danger'}" id="confirm-action-btn" ${needsWord ? 'disabled' : ''}>${H.escapeHtml(confirmLabel || 'Confirm')}</button>
      `,
      onMount: (modal) => {
        const btn = modal.querySelector('#confirm-action-btn');
        if (needsWord) {
          const inp = modal.querySelector('#confirm-word-input');
          inp.focus();
          inp.addEventListener('input', () => {
            btn.disabled = inp.value.trim().toUpperCase() !== requireWord.toUpperCase();
          });
        }
        btn.addEventListener('click', () => {
          closeModal();
          if (typeof onConfirm === 'function') onConfirm();
        });
      }
    });
  }

  return {
    icon,
    avatar,
    statusBadge,
    difficultyBadge,
    scheduleBadge,
    emptyState,
    toast,
    openModal,
    closeModal,
    confirmModal
  };
})();
