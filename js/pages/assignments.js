/**
 * Page 5: Chore Assignments (Fair Assign All, Random Pick, Manual, Undo, Reset, History)
 */
window.ChorePages = window.ChorePages || {};

window.ChorePages.assignments = (function () {
  'use strict';

  const Store = window.ChoreStore;
  const Fairness = window.ChoreFairness;
  const UI = window.ChoreUI;
  const H = window.ChoreHelpers;

  let filterMember = 'all';
  let filterStatus = 'active'; // 'active' | 'all' | 'completed' | 'overdue'

  function render(container) {
    const state = Store.getState();
    const metrics = Fairness.computeMemberMetrics(state);
    const chores = state.chores;

    const total = chores.length;
    const completed = chores.filter(c => c.status === 'completed').length;
    const unassigned = chores.filter(c => c.status !== 'completed' && !c.assignedMemberId).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const hasUndo = state.undoStack && state.undoStack.length > 0;
    const lastUndoLabel = hasUndo ? state.undoStack[state.undoStack.length - 1].label : '';

    const filtered = chores.filter(c => {
      const eff = H.getChoreEffectiveStatus(c);
      if (filterStatus === 'active' && eff === 'completed') return false;
      if (filterStatus === 'completed' && eff !== 'completed') return false;
      if (filterStatus === 'overdue' && eff !== 'overdue') return false;
      if (filterMember === 'unassigned' && c.assignedMemberId) return false;
      if (filterMember !== 'all' && filterMember !== 'unassigned' && c.assignedMemberId !== filterMember) return false;
      return true;
    });

    const assignmentHistory = state.history.filter(h => h.type === 'assigned').slice(0, 12);

    container.innerHTML = `
      <div class="page-enter flex-col gap-5">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 style="font-size:24px;">Chore Assignments</h2>
            <p class="muted" style="font-size:13.5px;">${unassigned} unassigned · Fairness score <strong>${metrics.fairnessScore}%</strong></p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-primary" id="assign-all-btn">
              ${UI.icon('scale', 17)} Assign All Fairly (${unassigned})
            </button>
            <button type="button" class="btn btn-outline" id="assign-undo-btn" ${hasUndo ? '' : 'disabled'} title="${H.escapeHtml(lastUndoLabel || 'No recent assignment to undo')}">
              ${UI.icon('undo', 16)} Undo Last
            </button>
            <button type="button" class="btn btn-danger-soft" id="assign-reset-btn">
              ${UI.icon('refresh', 16)} Reset Assignments
            </button>
          </div>
        </div>

        <!-- Fairness Draw Exclusion Quick Bar -->
        <div class="card" style="padding:16px 18px;">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 class="card-title" style="font-size:15px;">${UI.icon('users', 16)} Active Draw Pool</h3>
              <p class="card-subtitle">Click a member to exclude or include them for automatic assignments</p>
            </div>
            <div class="flex flex-wrap gap-2">
              ${state.members.length === 0
                ? `<button class="btn btn-sm btn-primary" data-nav="members">Add Members</button>`
                : state.members.map(m => {
                    const info = metrics.byId[m.id];
                    return `
                      <button type="button" class="chip ${m.excluded ? 'excluded' : 'active'}" data-toggle-exclude="${m.id}">
                        <span>${H.escapeHtml(m.avatar)}</span>
                        <span>${H.escapeHtml(m.name)}</span>
                        <span style="font-size:11px;opacity:.75;">${info ? `${info.activePoints}pt` : '0pt'}</span>
                      </button>
                    `;
                  }).join('')
              }
            </div>
          </div>
          <div class="mt-4">
            <div class="flex justify-between mb-1" style="font-size:12.5px;">
              <span class="muted fw-600">Completion Progress</span>
              <span class="fw-700">${completed}/${total} (${pct}%)</span>
            </div>
            <div class="progress-track sm">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
        </div>

        <div class="grid grid-asymmetric">
          <!-- Current Assignments List -->
          <div class="card">
            <div class="card-header flex-wrap">
              <h3 class="card-title">Current Assignments</h3>
              <div class="flex gap-2 flex-wrap">
                <select class="select" id="assign-status-filter" style="width:auto;padding:7px 11px;font-size:13px;">
                  <option value="active" ${filterStatus === 'active' ? 'selected' : ''}>Pending &amp; Overdue</option>
                  <option value="overdue" ${filterStatus === 'overdue' ? 'selected' : ''}>Overdue Only</option>
                  <option value="completed" ${filterStatus === 'completed' ? 'selected' : ''}>Completed</option>
                  <option value="all" ${filterStatus === 'all' ? 'selected' : ''}>All Chores</option>
                </select>
                <select class="select" id="assign-member-filter" style="width:auto;padding:7px 11px;font-size:13px;">
                  <option value="all" ${filterMember === 'all' ? 'selected' : ''}>All Members</option>
                  <option value="unassigned" ${filterMember === 'unassigned' ? 'selected' : ''}>Unassigned</option>
                  ${state.members.map(m => `<option value="${m.id}" ${filterMember === m.id ? 'selected' : ''}>${H.escapeHtml(m.name)}</option>`).join('')}
                </select>
              </div>
            </div>

            ${filtered.length === 0
              ? UI.emptyState('📋', 'No chores in this view', 'Try changing the status or member filter above.')
              : `<div class="flex-col gap-2">
                  ${filtered.map(c => {
                    const eff = H.getChoreEffectiveStatus(c);
                    return `
                      <div class="chore-item ${eff === 'completed' ? 'completed' : ''} ${eff === 'overdue' ? 'overdue' : ''}">
                        <button type="button" class="check-btn ${eff === 'completed' ? 'checked' : ''}" data-complete="${c.id}" title="Toggle completion">
                          ${UI.icon('check', 14)}
                        </button>
                        <div class="chore-main">
                          <div class="flex items-center flex-wrap gap-2">
                            <span class="chore-name">${H.escapeHtml(c.name)}</span>
                            ${UI.difficultyBadge(c.difficulty)}
                            ${eff === 'overdue' ? `<span class="badge badge-overdue">Overdue</span>` : ''}
                          </div>
                          <div class="chore-meta">
                            <span class="muted" style="font-size:12px;">Due ${H.formatDate(c.dueDate)} · ${H.formatDuration(c.estimatedMinutes)}</span>
                          </div>
                        </div>
                        <div class="chore-actions" style="gap:6px;">
                          <select class="select" data-manual-assign="${c.id}" style="width:auto;min-width:130px;padding:6px 10px;font-size:13px;" ${eff === 'completed' ? 'disabled' : ''}>
                            <option value="">Unassigned</option>
                            ${state.members.map(m => `<option value="${m.id}" ${c.assignedMemberId === m.id ? 'selected' : ''}>${H.escapeHtml(m.avatar)} ${H.escapeHtml(m.name)}</option>`).join('')}
                          </select>
                          <button type="button" class="btn btn-sm btn-outline" data-random-one="${c.id}" title="Randomly assign fairly" ${eff === 'completed' ? 'disabled' : ''}>
                            ${UI.icon('assign', 14)}
                          </button>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>`
            }
          </div>

          <!-- Assignment History -->
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Assignment History</h3>
                <p class="card-subtitle">Most recent ${assignmentHistory.length} assignments</p>
              </div>
            </div>
            ${assignmentHistory.length === 0
              ? `<p class="muted" style="text-align:center;padding:22px 0;font-size:13.5px;">No assignment history yet.</p>`
              : `<div class="timeline">
                  ${assignmentHistory.map(h => {
                    const m = Store.getMemberById(h.memberId);
                    const color = m ? m.color : 'var(--primary)';
                    const method = h.method === 'wheel' ? 'Wheel' : h.method === 'auto' ? 'Auto-Fair' : 'Manual';
                    return `
                      <div class="timeline-item">
                        <span class="timeline-dot" style="background:${color};color:#fff;">${m ? H.escapeHtml(m.avatar) : '📌'}</span>
                        <div style="flex:1;min-width:0;">
                          <div style="font-size:13.5px;">
                            <strong>${H.escapeHtml(h.choreName)}</strong>
                            <span class="muted"> → </span>
                            <strong>${H.escapeHtml(h.memberName)}</strong>
                          </div>
                          <div class="muted" style="font-size:12px;">
                            ${method} · ${H.formatDateTime(h.timestamp)}
                          </div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>`
            }
          </div>
        </div>
      </div>
    `;

    // Bindings
    container.querySelector('#assign-all-btn').addEventListener('click', () => {
      const res = Store.assignAllBalanced();
      if (res.ok) {
        window.ChoreSound.win();
        window.ChoreConfetti.launch({ count: 80 });
        UI.toast(`Fairly assigned ${res.count} chore${res.count === 1 ? '' : 's'}!`, 'success');
      } else {
        UI.toast(res.error, 'info');
      }
    });

    const undoBtn = container.querySelector('#assign-undo-btn');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        const res = Store.undoLastAssignment();
        if (res.ok) {
          window.ChoreSound.undo();
          UI.toast(`Undid: ${res.label}`, 'info');
        }
      });
    }

    container.querySelector('#assign-reset-btn').addEventListener('click', () => {
      UI.confirmModal({
        title: 'Reset All Active Assignments',
        message: 'Unassign all pending chores so you can re-spin or re-distribute them from scratch? Completed chores and history are kept safe.',
        confirmLabel: 'Reset Assignments',
        onConfirm: () => {
          const res = Store.resetAssignments();
          if (res.ok) {
            UI.toast(`Reset ${res.count} active assignment${res.count === 1 ? '' : 's'}. You can undo if needed.`, 'info');
          } else {
            UI.toast(res.error, 'info');
          }
        }
      });
    });

    container.querySelectorAll('[data-toggle-exclude]').forEach(btn => {
      btn.addEventListener('click', () => {
        Store.toggleMemberExcluded(btn.dataset.toggleExclude);
        window.ChoreSound.click();
      });
    });

    container.querySelector('#assign-status-filter').addEventListener('change', e => {
      filterStatus = e.target.value;
      render(container);
    });
    container.querySelector('#assign-member-filter').addEventListener('change', e => {
      filterMember = e.target.value;
      render(container);
    });

    container.querySelectorAll('[data-manual-assign]').forEach(sel => {
      sel.addEventListener('change', () => {
        const choreId = sel.dataset.manualAssign;
        const memberId = sel.value || null;
        const res = Store.assignChore(choreId, memberId, 'manual');
        if (res.ok) {
          window.ChoreSound.click();
          UI.toast(
            res.member ? `Assigned "${res.chore.name}" to ${res.member.name}` : `Unassigned "${res.chore.name}"`,
            'info'
          );
        }
      });
    });

    container.querySelectorAll('[data-random-one]').forEach(btn => {
      btn.addEventListener('click', () => {
        const st = Store.getState();
        const eligible = st.members.filter(m => !m.excluded);
        if (eligible.length === 0) {
          UI.toast('Add or include a household member first.', 'error');
          return;
        }
        const idx = Fairness.pickFairMemberIndex(eligible, st, true);
        const member = eligible[idx];
        const res = Store.assignChore(btn.dataset.randomOne, member.id, 'auto');
        if (res.ok) {
          window.ChoreSound.win();
          UI.toast(`Fairly assigned "${res.chore.name}" to ${member.name}!`, 'success');
        }
      });
    });

    container.querySelectorAll('[data-complete]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Store.toggleChoreComplete(btn.dataset.complete);
        if (res.ok && res.completed) {
          window.ChoreSound.complete();
          const rect = btn.getBoundingClientRect();
          window.ChoreConfetti.launch({ x: rect.left + 12, y: rect.top, count: 95 });
          UI.toast(`Completed "${res.chore.name}"!`, 'success');
        }
      });
    });
  }

  return { render };
})();
