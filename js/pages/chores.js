/**
 * Page 3: Manage Chores (CRUD, filters, schedules, task tracking)
 */
window.ChorePages = window.ChorePages || {};

window.ChorePages.chores = (function () {
  'use strict';

  const Store = window.ChoreStore;
  const Config = window.ChoreConfig;
  const UI = window.ChoreUI;
  const H = window.ChoreHelpers;

  let filters = {
    search: '',
    status: 'all',
    category: 'all',
    memberId: 'all',
    schedule: 'all'
  };

  function openChoreModal(choreId) {
    const state = Store.getState();
    const editing = choreId ? Store.getChoreById(choreId) : null;
    const defaults = editing || {
      name: '',
      description: '',
      category: 'Cleaning',
      difficulty: 'medium',
      estimatedMinutes: 25,
      assignedMemberId: '',
      dueDate: H.todayIso(),
      schedule: 'weekly'
    };

    UI.openModal({
      title: editing ? 'Edit Chore' : 'Add New Chore',
      bodyHtml: `
        <form id="chore-form" class="form-grid" novalidate>
          <div class="form-group full">
            <label class="form-label" for="cf-name">Chore Name *</label>
            <input class="input" id="cf-name" type="text" maxlength="60" placeholder="e.g. Vacuuming the living room" value="${H.escapeHtml(defaults.name)}" required />
          </div>
          <div class="form-group full">
            <label class="form-label" for="cf-desc">Description</label>
            <textarea class="textarea" id="cf-desc" maxlength="240" placeholder="Optional notes or checklist details...">${H.escapeHtml(defaults.description || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="cf-cat">Category</label>
            <select class="select" id="cf-cat">
              ${Config.CATEGORIES.map(cat => `<option value="${cat.id}" ${defaults.category === cat.id ? 'selected' : ''}>${cat.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="cf-diff">Difficulty Level</label>
            <select class="select" id="cf-diff">
              <option value="easy" ${defaults.difficulty === 'easy' ? 'selected' : ''}>Easy (1 point)</option>
              <option value="medium" ${defaults.difficulty === 'medium' ? 'selected' : ''}>Medium (2 points)</option>
              <option value="hard" ${defaults.difficulty === 'hard' ? 'selected' : ''}>Hard (3 points)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="cf-time">Estimated Time (minutes) *</label>
            <input class="input" id="cf-time" type="number" min="1" max="600" value="${defaults.estimatedMinutes}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="cf-due">Due Date</label>
            <input class="input" id="cf-due" type="date" value="${H.escapeHtml(defaults.dueDate || H.todayIso())}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="cf-schedule">Schedule</label>
            <select class="select" id="cf-schedule">
              ${Config.SCHEDULES.map(sc => `<option value="${sc.id}" ${defaults.schedule === sc.id ? 'selected' : ''}>${sc.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="cf-member">Assigned Member</label>
            <select class="select" id="cf-member">
              <option value="">Unassigned</option>
              ${state.members.map(m => `<option value="${m.id}" ${defaults.assignedMemberId === m.id ? 'selected' : ''}>${H.escapeHtml(m.avatar)} ${H.escapeHtml(m.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full" id="cf-error-wrap" style="display:none;">
            <div class="form-error" id="cf-error"></div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" data-modal-close>Cancel</button>
        <button type="button" class="btn btn-primary" id="cf-save-btn">${editing ? 'Save Changes' : 'Add Chore'}</button>
      `,
      onMount: (modal) => {
        const nameInp = modal.querySelector('#cf-name');
        nameInp.focus();
        const save = () => {
          const payload = {
            name: modal.querySelector('#cf-name').value,
            description: modal.querySelector('#cf-desc').value,
            category: modal.querySelector('#cf-cat').value,
            difficulty: modal.querySelector('#cf-diff').value,
            estimatedMinutes: modal.querySelector('#cf-time').value,
            dueDate: modal.querySelector('#cf-due').value,
            schedule: modal.querySelector('#cf-schedule').value,
            assignedMemberId: modal.querySelector('#cf-member').value || null
          };
          const res = editing ? Store.updateChore(editing.id, payload) : Store.addChore(payload);
          if (!res.ok) {
            modal.querySelector('#cf-error').textContent = res.error;
            modal.querySelector('#cf-error-wrap').style.display = 'flex';
            return;
          }
          UI.closeModal();
          window.ChoreSound.click();
          UI.toast(editing ? `Updated "${res.chore.name}"` : `Added "${res.chore.name}"`, 'success');
        };
        modal.querySelector('#cf-save-btn').addEventListener('click', save);
        modal.querySelector('#chore-form').addEventListener('submit', (e) => {
          e.preventDefault();
          save();
        });
      }
    });
  }

  function applyFilters(chores) {
    const q = filters.search.trim().toLowerCase();
    return chores.filter(c => {
      if (q && !c.name.toLowerCase().includes(q) && !(c.description || '').toLowerCase().includes(q) && !c.category.toLowerCase().includes(q)) {
        return false;
      }
      if (filters.status !== 'all' && H.getChoreEffectiveStatus(c) !== filters.status) return false;
      if (filters.category !== 'all' && c.category !== filters.category) return false;
      if (filters.schedule !== 'all' && c.schedule !== filters.schedule) return false;
      if (filters.memberId === 'unassigned' && c.assignedMemberId) return false;
      if (filters.memberId !== 'all' && filters.memberId !== 'unassigned' && c.assignedMemberId !== filters.memberId) return false;
      return true;
    });
  }

  function render(container) {
    const state = Store.getState();
    const list = applyFilters(state.chores);
    const total = state.chores.length;
    const completed = state.chores.filter(c => c.status === 'completed').length;
    const overdue = state.chores.filter(c => H.isOverdue(c)).length;

    container.innerHTML = `
      <div class="page-enter flex-col gap-5">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 style="font-size:24px;">Manage Chores</h2>
            <p class="muted" style="font-size:13.5px;">${total} total · ${total - completed} pending · ${completed} completed${overdue ? ` · <span class="text-danger fw-600">${overdue} overdue</span>` : ''}</p>
          </div>
          <div class="flex gap-2">
            <button type="button" class="btn btn-primary" id="chores-add-btn">
              ${UI.icon('plus', 17)} Add Chore
            </button>
          </div>
        </div>

        <!-- Schedule quick tabs -->
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div class="segmented">
            ${['all', 'daily', 'weekly', 'once'].map(sc => `
              <button type="button" class="seg-btn ${filters.schedule === sc ? 'active' : ''}" data-schedule-tab="${sc}">
                ${sc === 'all' ? 'All Schedules' : sc === 'once' ? 'One-time' : sc[0].toUpperCase() + sc.slice(1)}
              </button>
            `).join('')}
          </div>
          ${(filters.search || filters.status !== 'all' || filters.category !== 'all' || filters.memberId !== 'all' || filters.schedule !== 'all')
            ? `<button type="button" class="btn btn-sm btn-outline" id="chores-clear-filters">Clear Filters</button>`
            : ''
          }
        </div>

        <!-- Search & Filter Toolbar -->
        <div class="card" style="padding:14px 16px;">
          <div class="toolbar">
            <div class="search-box">
              ${UI.icon('search')}
              <input class="input" type="search" id="chores-search" placeholder="Search chores by name, notes, or category..." value="${H.escapeHtml(filters.search)}" />
            </div>
            <select class="select" id="chores-status-filter" style="width:auto;min-width:140px;">
              <option value="all" ${filters.status === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="pending" ${filters.status === 'pending' ? 'selected' : ''}>Pending</option>
              <option value="overdue" ${filters.status === 'overdue' ? 'selected' : ''}>Overdue</option>
              <option value="completed" ${filters.status === 'completed' ? 'selected' : ''}>Completed</option>
            </select>
            <select class="select" id="chores-cat-filter" style="width:auto;min-width:145px;">
              <option value="all" ${filters.category === 'all' ? 'selected' : ''}>All Categories</option>
              ${Config.CATEGORIES.map(c => `<option value="${c.id}" ${filters.category === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}
            </select>
            <select class="select" id="chores-member-filter" style="width:auto;min-width:155px;">
              <option value="all" ${filters.memberId === 'all' ? 'selected' : ''}>All Members</option>
              <option value="unassigned" ${filters.memberId === 'unassigned' ? 'selected' : ''}>Unassigned</option>
              ${state.members.map(m => `<option value="${m.id}" ${filters.memberId === m.id ? 'selected' : ''}>${H.escapeHtml(m.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- Chores List -->
        <div class="flex-col gap-3">
          ${list.length === 0
            ? `<div class="card">${UI.emptyState('🧹', total === 0 ? 'No chores yet' : 'No matching chores', total === 0 ? 'Add your first household chore to get started.' : 'Try adjusting your search or filter selections.', `<button class="btn btn-sm btn-primary" id="empty-add-chore">${UI.icon('plus', 15)} Add Chore</button>`)}</div>`
            : list.map(c => {
                const eff = H.getChoreEffectiveStatus(c);
                const member = Store.getMemberById(c.assignedMemberId);
                return `
                  <article class="chore-item ${eff === 'completed' ? 'completed' : ''} ${eff === 'overdue' ? 'overdue' : ''}">
                    <button type="button" class="check-btn ${eff === 'completed' ? 'checked' : ''}" data-complete="${c.id}" title="${eff === 'completed' ? 'Mark as pending' : 'Mark as completed'}" aria-label="Toggle ${H.escapeHtml(c.name)} complete">
                      ${UI.icon('check', 14)}
                    </button>
                    <div class="chore-main">
                      <div class="flex items-center flex-wrap gap-2">
                        <span class="chore-name">${H.escapeHtml(c.name)}</span>
                        ${UI.statusBadge(c)}
                      </div>
                      ${c.description ? `<p class="secondary mt-1" style="font-size:13px;">${H.escapeHtml(c.description)}</p>` : ''}
                      <div class="chore-meta">
                        <span class="badge badge-neutral">${H.escapeHtml(c.category)}</span>
                        ${UI.difficultyBadge(c.difficulty)}
                        ${UI.scheduleBadge(c.schedule)}
                        <span class="muted flex items-center gap-1" style="font-size:12px;">${UI.icon('clock', 13)} ${H.formatDuration(c.estimatedMinutes)}</span>
                        <span class="muted flex items-center gap-1" style="font-size:12px;">${UI.icon('calendar', 13)} Due ${H.formatDate(c.dueDate)}</span>
                        ${c.completedAt ? `<span class="text-success fw-600" style="font-size:12px;">Done ${H.formatDateTime(c.completedAt)}</span>` : ''}
                      </div>
                    </div>
                    <div class="chore-actions">
                      <div class="flex items-center gap-2" style="margin-right:6px;">
                        ${member ? UI.avatar(member, 'avatar-sm') : ''}
                        <span class="fw-600" style="font-size:12.5px;color:var(--text-secondary);">${member ? H.escapeHtml(member.name) : 'Unassigned'}</span>
                      </div>
                      <button type="button" class="icon-btn icon-btn-sm" data-edit="${c.id}" title="Edit chore" aria-label="Edit ${H.escapeHtml(c.name)}">${UI.icon('edit', 15)}</button>
                      <button type="button" class="icon-btn icon-btn-sm" data-delete="${c.id}" title="Delete chore" aria-label="Delete ${H.escapeHtml(c.name)}" style="color:var(--danger);">${UI.icon('trash', 15)}</button>
                    </div>
                  </article>
                `;
              }).join('')
          }
        </div>
      </div>
    `;

    // Bindings
    container.querySelector('#chores-add-btn').addEventListener('click', () => openChoreModal(null));
    const emptyAdd = container.querySelector('#empty-add-chore');
    if (emptyAdd) emptyAdd.addEventListener('click', () => openChoreModal(null));

    const searchInp = container.querySelector('#chores-search');
    searchInp.addEventListener('input', () => {
      filters.search = searchInp.value;
      const pos = searchInp.selectionStart;
      render(container);
      const next = container.querySelector('#chores-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });

    container.querySelector('#chores-status-filter').addEventListener('change', e => {
      filters.status = e.target.value;
      render(container);
    });
    container.querySelector('#chores-cat-filter').addEventListener('change', e => {
      filters.category = e.target.value;
      render(container);
    });
    container.querySelector('#chores-member-filter').addEventListener('change', e => {
      filters.memberId = e.target.value;
      render(container);
    });

    container.querySelectorAll('[data-schedule-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        filters.schedule = btn.dataset.scheduleTab;
        render(container);
      });
    });

    const clearBtn = container.querySelector('#chores-clear-filters');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        filters = { search: '', status: 'all', category: 'all', memberId: 'all', schedule: 'all' };
        render(container);
      });
    }

    container.querySelectorAll('[data-complete]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Store.toggleChoreComplete(btn.dataset.complete);
        if (res.ok && res.completed) {
          window.ChoreSound.complete();
          const rect = btn.getBoundingClientRect();
          window.ChoreConfetti.launch({ x: rect.left + 12, y: rect.top, count: 100 });
          UI.toast(
            res.spawnedRecurring
              ? `Completed "${res.chore.name}"! Scheduled next ${res.chore.schedule} occurrence.`
              : `Completed "${res.chore.name}"!`,
            'success'
          );
        } else if (res.ok) {
          UI.toast(`Reopened "${res.chore.name}".`, 'info');
        }
      });
    });

    container.querySelectorAll('[data-edit]').forEach(btn => {
      btn.addEventListener('click', () => openChoreModal(btn.dataset.edit));
    });

    container.querySelectorAll('[data-delete]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = Store.getChoreById(btn.dataset.delete);
        if (!c) return;
        UI.confirmModal({
          title: 'Delete Chore',
          message: `Are you sure you want to delete "${c.name}"? This action cannot be undone.`,
          confirmLabel: 'Delete',
          onConfirm: () => {
            Store.deleteChore(c.id);
            UI.toast(`Deleted "${c.name}"`, 'info');
          }
        });
      });
    });
  }

  return { render, openChoreModal };
})();
