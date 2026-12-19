/**
 * Page 4: Household Members Management
 */
window.ChorePages = window.ChorePages || {};

window.ChorePages.members = (function () {
  'use strict';

  const Store = window.ChoreStore;
  const Config = window.ChoreConfig;
  const Fairness = window.ChoreFairness;
  const UI = window.ChoreUI;
  const H = window.ChoreHelpers;

  function openMemberModal(memberId) {
    const state = Store.getState();
    const editing = memberId ? Store.getMemberById(memberId) : null;
    let chosenColor = editing ? editing.color : Config.MEMBER_COLORS[state.members.length % Config.MEMBER_COLORS.length];
    let chosenAvatar = editing ? editing.avatar : Config.AVATARS[state.members.length % Config.AVATARS.length];

    UI.openModal({
      title: editing ? 'Edit Household Member' : 'Add Household Member',
      bodyHtml: `
        <form id="member-form" class="flex-col gap-4" novalidate>
          <div class="flex items-center justify-center" style="padding:8px 0;">
            <span class="avatar avatar-xl" id="mf-preview" style="background:${chosenColor};">${H.escapeHtml(chosenAvatar)}</span>
          </div>
          <div class="form-group">
            <label class="form-label" for="mf-name">Member Name *</label>
            <input class="input" id="mf-name" type="text" maxlength="32" placeholder="e.g. Alex" value="${editing ? H.escapeHtml(editing.name) : ''}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Unique Color</label>
            <div class="swatch-grid" id="mf-swatches">
              ${Config.MEMBER_COLORS.map(c => `
                <button type="button" class="swatch ${c === chosenColor ? 'active' : ''}" data-color="${c}" style="background:${c};" aria-label="Color ${c}"></button>
              `).join('')}
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Avatar Icon</label>
            <div class="avatar-picker" id="mf-avatars">
              ${Config.AVATARS.map(av => `
                <button type="button" class="avatar-option ${av === chosenAvatar ? 'active' : ''}" data-avatar="${av}">${av}</button>
              `).join('')}
            </div>
          </div>
          <div id="mf-error-wrap" style="display:none;">
            <div class="form-error" id="mf-error"></div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" data-modal-close>Cancel</button>
        <button type="button" class="btn btn-primary" id="mf-save-btn">${editing ? 'Save Changes' : 'Add Member'}</button>
      `,
      onMount: (modal) => {
        const preview = modal.querySelector('#mf-preview');
        modal.querySelector('#mf-name').focus();

        modal.querySelectorAll('[data-color]').forEach(sw => {
          sw.addEventListener('click', () => {
            chosenColor = sw.dataset.color;
            preview.style.background = chosenColor;
            modal.querySelectorAll('[data-color]').forEach(s => s.classList.remove('active'));
            sw.classList.add('active');
          });
        });

        modal.querySelectorAll('[data-avatar]').forEach(btn => {
          btn.addEventListener('click', () => {
            chosenAvatar = btn.dataset.avatar;
            preview.textContent = chosenAvatar;
            modal.querySelectorAll('[data-avatar]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
          });
        });

        const save = () => {
          const name = modal.querySelector('#mf-name').value;
          const res = editing
            ? Store.updateMember(editing.id, { name, color: chosenColor, avatar: chosenAvatar })
            : Store.addMember({ name, color: chosenColor, avatar: chosenAvatar });
          if (!res.ok) {
            modal.querySelector('#mf-error').textContent = res.error;
            modal.querySelector('#mf-error-wrap').style.display = 'block';
            return;
          }
          UI.closeModal();
          window.ChoreSound.click();
          UI.toast(editing ? `Updated ${res.member.name}` : `Added ${res.member.name} to the household!`, 'success');
        };

        modal.querySelector('#mf-save-btn').addEventListener('click', save);
        modal.querySelector('#member-form').addEventListener('submit', (e) => {
          e.preventDefault();
          save();
        });
      }
    });
  }

  function render(container) {
    const state = Store.getState();
    const metrics = Fairness.computeMemberMetrics(state);

    container.innerHTML = `
      <div class="page-enter flex-col gap-5">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 style="font-size:24px;">Household Members</h2>
            <p class="muted" style="font-size:13.5px;">${state.members.length} member${state.members.length === 1 ? '' : 's'} · ${metrics.eligible.length} active in wheel draws</p>
          </div>
          <button type="button" class="btn btn-primary" id="members-add-btn">
            ${UI.icon('plus', 17)} Add Member
          </button>
        </div>

        ${state.members.length === 0
          ? `<div class="card">${UI.emptyState('👥', 'No household members yet', 'Add family members or roommates to assign chores and spin the wheel together.', `<button class="btn btn-primary" id="empty-add-member">${UI.icon('plus', 16)} Add First Member</button>`)}</div>`
          : `<div class="grid grid-3">
              ${metrics.list.map(item => {
                const m = item.member;
                const isNext = metrics.nextPriority && metrics.nextPriority.member.id === m.id && !m.excluded;
                return `
                  <article class="card card-hover member-card" style="--member-color:${H.escapeHtml(m.color)};">
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-3 min-w-0">
                        ${UI.avatar(m, 'avatar-lg')}
                        <div style="min-width:0;">
                          <h3 class="truncate" style="font-size:18px;">${H.escapeHtml(m.name)}</h3>
                          <div class="flex flex-wrap gap-1 mt-1">
                            ${m.excluded
                              ? `<span class="badge badge-neutral">Paused from draw</span>`
                              : isNext
                                ? `<span class="badge badge-primary">⭐ Next Priority</span>`
                                : `<span class="badge badge-completed">In Rotation</span>`
                            }
                          </div>
                        </div>
                      </div>
                      <div class="flex gap-1">
                        <button type="button" class="icon-btn icon-btn-sm" data-edit-member="${m.id}" title="Edit member" aria-label="Edit ${H.escapeHtml(m.name)}">${UI.icon('edit', 15)}</button>
                        <button type="button" class="icon-btn icon-btn-sm" data-delete-member="${m.id}" title="Delete member" aria-label="Delete ${H.escapeHtml(m.name)}" style="color:var(--danger);">${UI.icon('trash', 15)}</button>
                      </div>
                    </div>

                    <div class="member-stat-row">
                      <div>
                        <div class="member-stat-val">${item.activeCount}</div>
                        <div class="member-stat-lbl">Active</div>
                      </div>
                      <div>
                        <div class="member-stat-val">${item.completedCount}</div>
                        <div class="member-stat-lbl">Completed</div>
                      </div>
                      <div>
                        <div class="member-stat-val">${item.completedPoints}</div>
                        <div class="member-stat-lbl">Points</div>
                      </div>
                    </div>

                    <div>
                      <div class="flex justify-between mb-1" style="font-size:12px;">
                        <span class="muted fw-600">Contribution share</span>
                        <span class="fw-700">${item.contributionPct}%</span>
                      </div>
                      <div class="progress-track sm">
                        <div class="progress-fill" style="width:${item.contributionPct}%;background:${H.escapeHtml(m.color)};"></div>
                      </div>
                    </div>

                    <div class="flex items-center justify-between pt-1" style="border-top:1px solid var(--border-subtle);padding-top:10px;">
                      <span class="secondary fw-600" style="font-size:12.5px;">Include in wheel draws</span>
                      <label class="switch">
                        <input type="checkbox" data-include-member="${m.id}" ${m.excluded ? '' : 'checked'} />
                        <span class="switch-slider"></span>
                      </label>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>`
        }
      </div>
    `;

    container.querySelector('#members-add-btn').addEventListener('click', () => openMemberModal(null));
    const emptyBtn = container.querySelector('#empty-add-member');
    if (emptyBtn) emptyBtn.addEventListener('click', () => openMemberModal(null));

    container.querySelectorAll('[data-edit-member]').forEach(btn => {
      btn.addEventListener('click', () => openMemberModal(btn.dataset.editMember));
    });

    container.querySelectorAll('[data-delete-member]').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = Store.getMemberById(btn.dataset.deleteMember);
        if (!m) return;
        UI.confirmModal({
          title: 'Remove Member',
          message: `Remove "${m.name}" from the household? Any pending chores assigned to ${m.name} will become unassigned.`,
          confirmLabel: 'Remove',
          onConfirm: () => {
            Store.deleteMember(m.id);
            UI.toast(`Removed ${m.name}.`, 'info');
          }
        });
      });
    });

    container.querySelectorAll('[data-include-member]').forEach(inp => {
      inp.addEventListener('change', () => {
        Store.updateMember(inp.dataset.includeMember, { excluded: !inp.checked });
        const m = Store.getMemberById(inp.dataset.includeMember);
        if (m) {
          UI.toast(m.excluded ? `${m.name} paused from wheel draws.` : `${m.name} included in wheel draws!`, 'info');
        }
      });
    });
  }

  return { render, openMemberModal };
})();
