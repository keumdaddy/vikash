/**
 * Page 1: Home / Dashboard
 */
window.ChorePages = window.ChorePages || {};

window.ChorePages.dashboard = (function () {
  'use strict';

  const Store = window.ChoreStore;
  const Fairness = window.ChoreFairness;
  const UI = window.ChoreUI;
  const H = window.ChoreHelpers;

  function render(container) {
    const state = Store.getState();
    const metrics = Fairness.computeMemberMetrics(state);
    const chores = state.chores;

    const total = chores.length;
    const completed = chores.filter(c => c.status === 'completed').length;
    const overdue = chores.filter(c => H.isOverdue(c)).length;
    const pending = total - completed;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    const recentAssigned = state.history
      .filter(h => h.type === 'assigned')
      .slice(0, 5);

    const priorityChores = chores
      .filter(c => c.status !== 'completed')
      .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
      .slice(0, 5);

    container.innerHTML = `
      <div class="page-enter flex-col gap-5">
        <!-- Hero Banner -->
        <section class="hero-banner">
          <div class="hero-content">
            <span class="hero-eyebrow">${UI.icon('sparkles', 14)} Fair &amp; Fun Household Organizer</span>
            <h2 class="hero-title">${H.escapeHtml(state.householdName)}</h2>
            <p class="hero-desc">
              ${pending > 0
                ? `${pending} chore${pending === 1 ? '' : 's'} waiting to be done${overdue > 0 ? ` (${overdue} overdue!)` : ''}. Spin the wheel to assign tasks fairly and keep everyone balanced.`
                : 'Amazing teamwork! Every single chore is completed for now. Add a new chore or spin for fun.'}
            </p>
            <div class="flex flex-wrap gap-3">
              <button type="button" class="btn btn-white btn-lg" data-nav="wheel">
                ${UI.icon('wheel', 20)} Spin the Wheel
              </button>
              <button type="button" class="btn btn-ghost-white" id="dash-assign-all-btn">
                ${UI.icon('assign', 18)} Fairly Assign All
              </button>
              <button type="button" class="btn btn-ghost-white" id="dash-add-chore-btn">
                ${UI.icon('plus', 18)} Add Chore
              </button>
            </div>
          </div>
          <div class="hero-wheel-preview" data-nav="wheel" role="button" tabindex="0" aria-label="Open Spin the Wheel">
            <span>SPIN</span>
          </div>
        </section>

        <!-- KPI Stat Cards -->
        <section class="grid grid-4">
          <div class="card stat-card card-hover" data-nav="chores" style="cursor:pointer;">
            <div class="stat-icon" style="background:var(--primary-soft);color:var(--primary);">
              ${UI.icon('list')}
            </div>
            <div>
              <div class="stat-value">${total}</div>
              <div class="stat-label">Total Chores</div>
            </div>
          </div>
          <div class="card stat-card card-hover" data-nav="assignments" style="cursor:pointer;">
            <div class="stat-icon" style="background:var(--warning-soft);color:var(--warning);">
              ${UI.icon('clock')}
            </div>
            <div>
              <div class="stat-value">${pending}</div>
              <div class="stat-label">Pending${overdue > 0 ? ` · ${overdue} overdue` : ''}</div>
            </div>
          </div>
          <div class="card stat-card card-hover" data-nav="stats" style="cursor:pointer;">
            <div class="stat-icon" style="background:var(--success-soft);color:var(--success);">
              ${UI.icon('check')}
            </div>
            <div>
              <div class="stat-value">${completed}</div>
              <div class="stat-label">Completed Chores</div>
            </div>
          </div>
          <div class="card stat-card card-hover" data-nav="stats" style="cursor:pointer;">
            <div class="stat-icon" style="background:var(--accent-violet-soft);color:var(--accent-violet);">
              ${UI.icon('scale')}
            </div>
            <div>
              <div class="stat-value">${metrics.fairnessScore}%</div>
              <div class="stat-label">Fairness Score</div>
            </div>
          </div>
        </section>

        <!-- Progress Card -->
        <section class="card">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div>
              <h3 class="card-title">${UI.icon('trophy', 18)} Household Completion Progress</h3>
              <p class="card-subtitle">${completed} of ${total} active chores done ${metrics.nextPriority ? `· Next fair priority: <strong style="color:var(--primary);">${H.escapeHtml(metrics.nextPriority.member.name)}</strong>` : ''}</p>
            </div>
            <span class="font-display fw-700" style="font-size:22px;color:var(--success);">${pct}%</span>
          </div>
          <div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
        </section>

        <!-- Two-Column Overview -->
        <section class="grid grid-asymmetric">
          <!-- Upcoming / Pending Chores -->
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Upcoming Chores</h3>
                <p class="card-subtitle">Check off chores as your household completes them</p>
              </div>
              <button type="button" class="btn btn-sm btn-outline" data-nav="chores">View All</button>
            </div>
            ${priorityChores.length === 0
              ? UI.emptyState('🎉', 'All caught up!', 'Every chore is complete. Add another task or enjoy your sparkling home.')
              : `<div class="flex-col gap-2">
                  ${priorityChores.map(c => {
                    const member = Store.getMemberById(c.assignedMemberId);
                    const over = H.isOverdue(c);
                    return `
                      <div class="chore-item ${over ? 'overdue' : ''}">
                        <button type="button" class="check-btn" data-toggle-complete="${c.id}" title="Mark as completed" aria-label="Mark ${H.escapeHtml(c.name)} as completed">
                          ${UI.icon('check', 14)}
                        </button>
                        <div class="chore-main">
                          <div class="chore-name truncate">${H.escapeHtml(c.name)}</div>
                          <div class="chore-meta">
                            ${UI.difficultyBadge(c.difficulty)}
                            <span class="badge ${over ? 'badge-overdue' : 'badge-neutral'}">${UI.icon('calendar', 12)} ${H.formatDate(c.dueDate)}</span>
                            <span class="muted" style="font-size:12px;">${H.formatDuration(c.estimatedMinutes)}</span>
                          </div>
                        </div>
                        <div class="flex items-center gap-2">
                          ${member
                            ? `${UI.avatar(member, 'avatar-sm')}<span class="fw-600" style="font-size:13px;">${H.escapeHtml(member.name)}</span>`
                            : `<span class="badge badge-neutral">Unassigned</span>`
                          }
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>`
            }
          </div>

          <!-- Right column: Household Members + Recently Assigned -->
          <div class="flex-col gap-5">
            <div class="card">
              <div class="card-header">
                <div>
                  <h3 class="card-title">Household Members</h3>
                  <p class="card-subtitle">${state.members.length} member${state.members.length === 1 ? '' : 's'} sharing responsibilities</p>
                </div>
                <button type="button" class="btn btn-sm btn-outline" data-nav="members">Manage</button>
              </div>
              ${state.members.length === 0
                ? UI.emptyState('👥', 'No members yet', 'Add roommates or family members to start spinning.', `<button class="btn btn-sm btn-primary" data-nav="members">Add Members</button>`)
                : `<div class="flex-col gap-2">
                    ${metrics.list.map(item => `
                      <div class="flex items-center justify-between gap-3" style="padding:8px 10px;border-radius:var(--radius-md);background:var(--bg-surface-2);">
                        <div class="flex items-center gap-3 min-w-0">
                          ${UI.avatar(item.member)}
                          <div style="min-width:0;">
                            <div class="fw-700 truncate" style="font-size:14px;">
                              ${H.escapeHtml(item.member.name)}
                              ${item.member.excluded ? '<span class="badge badge-neutral" style="margin-left:4px;font-size:10px;">Paused</span>' : ''}
                            </div>
                            <div class="muted" style="font-size:12px;">
                              ${item.activeCount} active · ${item.completedCount} done
                            </div>
                          </div>
                        </div>
                        <span class="badge badge-primary">${item.completedPoints} pts</span>
                      </div>
                    `).join('')}
                  </div>`
              }
            </div>

            <div class="card">
              <div class="card-header">
                <div>
                  <h3 class="card-title">Recently Assigned</h3>
                  <p class="card-subtitle">Latest wheel spins and fair draws</p>
                </div>
                <button type="button" class="btn btn-sm btn-outline" data-nav="assignments">History</button>
              </div>
              ${recentAssigned.length === 0
                ? `<p class="muted" style="font-size:13.5px;text-align:center;padding:18px 0;">No assignments yet — spin the wheel to get started!</p>`
                : `<div class="timeline">
                    ${recentAssigned.map(h => {
                      const m = Store.getMemberById(h.memberId);
                      const bg = m ? m.color : 'var(--primary)';
                      const methodLabel = h.method === 'wheel' ? '🎡 Wheel' : h.method === 'auto' ? '⚖️ Auto' : '✋ Manual';
                      return `
                        <div class="timeline-item">
                          <span class="timeline-dot" style="background:${bg};color:#fff;">${m ? H.escapeHtml(m.avatar) : '📌'}</span>
                          <div style="flex:1;min-width:0;">
                            <div style="font-size:13.5px;">
                              <strong>${H.escapeHtml(h.choreName)}</strong>
                              <span class="muted"> → </span>
                              <strong>${H.escapeHtml(h.memberName)}</strong>
                            </div>
                            <div class="muted" style="font-size:12px;">${methodLabel} · ${H.formatDateTime(h.timestamp)}</div>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>`
              }
            </div>
          </div>
        </section>
      </div>
    `;

    // Bind events
    container.querySelectorAll('[data-toggle-complete]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Store.toggleChoreComplete(btn.dataset.toggleComplete);
        if (res.ok && res.completed) {
          window.ChoreSound.complete();
          const rect = btn.getBoundingClientRect();
          window.ChoreConfetti.launch({ x: rect.left + 12, y: rect.top, count: 95 });
          UI.toast(
            res.spawnedRecurring
              ? `Completed "${res.chore.name}"! Next ${res.chore.schedule} task scheduled.`
              : `Awesome! "${res.chore.name}" marked complete.`,
            'success'
          );
        }
      });
    });

    const assignAllBtn = container.querySelector('#dash-assign-all-btn');
    if (assignAllBtn) {
      assignAllBtn.addEventListener('click', () => {
        const res = Store.assignAllBalanced();
        if (res.ok) {
          window.ChoreSound.win();
          window.ChoreConfetti.launch({ count: 70 });
          UI.toast(`Fairly assigned ${res.count} chore${res.count === 1 ? '' : 's'}!`, 'success');
        } else {
          UI.toast(res.error, 'info');
        }
      });
    }

    const addChoreBtn = container.querySelector('#dash-add-chore-btn');
    if (addChoreBtn) {
      addChoreBtn.addEventListener('click', () => {
        window.ChorePages.chores.openChoreModal(null);
      });
    }
  }

  return { render };
})();
