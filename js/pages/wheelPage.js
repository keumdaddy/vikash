/**
 * Page 2: Interactive Spin the Wheel
 */
window.ChorePages = window.ChorePages || {};

window.ChorePages.wheel = (function () {
  'use strict';

  const Store = window.ChoreStore;
  const Fairness = window.ChoreFairness;
  const UI = window.ChoreUI;
  const H = window.ChoreHelpers;
  const WheelLib = window.ChoreWheel;

  let activeWheel = null;
  let wheelMode = 'members'; // 'members' | 'chores'
  let selectedChoreId = '';
  let useFairnessBoost = true;
  let lastResult = null;
  let lastRotation = 0;
  let spaceHandler = null;

  function buildSegments(state) {
    if (wheelMode === 'members') {
      const eligible = state.members.filter(m => !m.excluded);
      const useCustom = state.settings.useCustomWheelColors;
      const palette = Store.getWheelColors(eligible.length);
      return eligible.map((m, idx) => ({
        id: m.id,
        label: m.name,
        badge: m.avatar,
        color: useCustom ? m.color : palette[idx],
        data: m
      }));
    } else {
      const pool = state.chores.filter(c => c.status !== 'completed');
      const palette = Store.getWheelColors(pool.length);
      return pool.map((c, idx) => ({
        id: c.id,
        label: c.name,
        badge: c.difficulty === 'hard' ? '🔥' : c.difficulty === 'medium' ? '⚡' : '✨',
        color: palette[idx],
        data: c
      }));
    }
  }

  function render(container) {
    cleanup();
    const state = Store.getState();
    const metrics = Fairness.computeMemberMetrics(state);
    const pendingChores = state.chores.filter(c => c.status !== 'completed');
    const unassignedChores = pendingChores.filter(c => !c.assignedMemberId);

    if (!selectedChoreId || !pendingChores.some(c => c.id === selectedChoreId)) {
      selectedChoreId = (unassignedChores[0] || pendingChores[0] || {}).id || '';
    }

    const segments = buildSegments(state);
    const canSpin = segments.length > 0;
    const isMuted = !state.settings.soundEnabled;
    const hasUndo = state.undoStack && state.undoStack.length > 0;

    container.innerHTML = `
      <div class="page-enter flex-col gap-5">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div class="segmented" role="tablist" aria-label="Wheel Mode">
            <button type="button" class="seg-btn ${wheelMode === 'members' ? 'active' : ''}" data-wheel-mode="members">
              👥 Spin for Member
            </button>
            <button type="button" class="seg-btn ${wheelMode === 'chores' ? 'active' : ''}" data-wheel-mode="chores">
              🧹 Spin for Chore
            </button>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <button type="button" class="btn btn-sm btn-outline" id="wheel-mute-btn">
              ${UI.icon(isMuted ? 'mute' : 'volume', 16)} ${isMuted ? 'Sound Off' : 'Sound On'}
            </button>
            ${hasUndo ? `
              <button type="button" class="btn btn-sm btn-outline" id="wheel-undo-btn">
                ${UI.icon('undo', 16)} Undo Last
              </button>
            ` : ''}
          </div>
        </div>

        <div class="grid grid-wheel">
          <!-- Wheel Stage Card -->
          <div class="card wheel-stage">
            <div class="wheel-container">
              <!-- Top pointer flapper -->
              <svg class="wheel-pointer" id="wheel-pointer" viewBox="0 0 44 52" aria-hidden="true">
                <path d="M22 50L5 16C1 8 8 2 22 2s21 6 17 14L22 50z" fill="#FF4B2B" stroke="#FFFFFF" stroke-width="3"/>
                <circle cx="22" cy="14" r="5" fill="#FFFFFF"/>
              </svg>
              <canvas id="chore-wheel-canvas" class="wheel-canvas"></canvas>
              <button type="button" class="wheel-center-btn" id="wheel-center-spin" ${canSpin ? '' : 'disabled'}>
                SPIN
              </button>
            </div>

            <button type="button" class="spin-btn-big" id="wheel-spin-btn" ${canSpin ? '' : 'disabled'}>
              ${UI.icon('wheel', 22)} <span id="wheel-spin-label">${canSpin ? 'SPIN THE WHEEL' : 'NO ITEMS'}</span>
            </button>
            <p class="muted mt-2" style="font-size:12.5px;">
              Tip: Press <kbd style="padding:1px 6px;border-radius:6px;background:var(--bg-surface-2);border:1px solid var(--border-strong);font-weight:700;">Space</kbd> to spin · ${segments.length} segment${segments.length === 1 ? '' : 's'} loaded
            </p>

            ${lastResult ? renderResultCard(lastResult, state) : ''}
          </div>

          <!-- Controls Side Panel -->
          <div class="flex-col gap-4">
            ${wheelMode === 'members' ? `
              <div class="card">
                <h3 class="card-title mb-2">${UI.icon('list', 18)} Chore to Assign</h3>
                <p class="card-subtitle mb-3">Choose which pending chore the wheel winner will receive</p>
                ${pendingChores.length === 0
                  ? `<p class="muted" style="font-size:13.5px;">No pending chores right now. You can still spin for fun!</p>`
                  : `<select class="select" id="wheel-chore-select">
                      <option value="">— Just pick a member (no auto-assign) —</option>
                      ${pendingChores.map(c => `
                        <option value="${c.id}" ${c.id === selectedChoreId ? 'selected' : ''}>
                          ${H.escapeHtml(c.name)} (${c.difficulty})${c.assignedMemberId ? ' · Assigned' : ' · Unassigned'}
                        </option>
                      `).join('')}
                    </select>`
                }
              </div>

              <div class="card">
                <div class="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <h3 class="card-title">${UI.icon('scale', 18)} Fairness Boost</h3>
                    <p class="card-subtitle">Give higher odds to members with fewer chores</p>
                  </div>
                  <label class="switch" title="Toggle fairness weighting">
                    <input type="checkbox" id="wheel-fairness-toggle" ${useFairnessBoost ? 'checked' : ''} ${state.settings.fairnessMode === 'random' ? 'disabled' : ''}>
                    <span class="switch-slider"></span>
                  </label>
                </div>
                ${state.settings.fairnessMode === 'random'
                  ? `<p class="muted" style="font-size:12.5px;">Fairness mode is set to Pure Random in Settings.</p>`
                  : metrics.nextPriority
                    ? `<div style="padding:10px 12px;border-radius:var(--radius-md);background:var(--primary-soft);font-size:13px;">
                        Highest priority right now: <strong style="color:var(--primary);">${H.escapeHtml(metrics.nextPriority.member.name)}</strong> (${metrics.nextPriority.activeCount} active · ${metrics.nextPriority.completedPoints} pts done)
                      </div>`
                    : ''
                }
              </div>

              <div class="card">
                <h3 class="card-title mb-2">${UI.icon('users', 18)} Include in This Draw</h3>
                <p class="card-subtitle mb-3">Tap a member to temporarily exclude them from the wheel</p>
                ${state.members.length === 0
                  ? `<button class="btn btn-sm btn-primary" data-nav="members">Add Household Members</button>`
                  : `<div class="flex flex-wrap gap-2">
                      ${state.members.map(m => {
                        const info = metrics.byId[m.id];
                        return `
                          <button type="button" class="chip ${m.excluded ? 'excluded' : 'active'}" data-toggle-exclude="${m.id}" title="${m.excluded ? 'Click to include' : 'Click to exclude from draw'}">
                            <span>${H.escapeHtml(m.avatar)}</span>
                            <span>${H.escapeHtml(m.name)}</span>
                            ${info ? `<span style="opacity:.7;font-size:11px;">(${info.activeCount})</span>` : ''}
                          </button>
                        `;
                      }).join('')}
                    </div>`
                }
              </div>
            ` : `
              <div class="card">
                <h3 class="card-title mb-2">${UI.icon('sparkles', 18)} Pending Chores on Wheel</h3>
                <p class="card-subtitle mb-3">Spin to pick which household chore gets tackled next</p>
                ${pendingChores.length === 0
                  ? UI.emptyState('✨', 'All chores done!', 'Add new chores to load the wheel.', `<button class="btn btn-sm btn-primary" data-nav="chores">Add Chores</button>`)
                  : `<div class="flex-col gap-2" style="max-height:360px;overflow-y:auto;">
                      ${pendingChores.map((c, idx) => {
                        const palette = Store.getWheelColors(pendingChores.length);
                        const m = Store.getMemberById(c.assignedMemberId);
                        return `
                          <div class="flex items-center justify-between gap-2" style="padding:8px 10px;border-radius:var(--radius-sm);background:var(--bg-surface-2);">
                            <div class="flex items-center gap-2 min-w-0">
                              <span style="width:10px;height:10px;border-radius:50%;background:${palette[idx]};flex-shrink:0;"></span>
                              <span class="fw-600 truncate" style="font-size:13.5px;">${H.escapeHtml(c.name)}</span>
                            </div>
                            <span class="muted" style="font-size:12px;flex-shrink:0;">${m ? H.escapeHtml(m.name) : H.formatDuration(c.estimatedMinutes)}</span>
                          </div>
                        `;
                      }).join('')}
                    </div>`
                }
              </div>
            `}

            <div class="card">
              <div class="flex items-center justify-between mb-2">
                <h3 class="card-title">${UI.icon('assign', 17)} Quick Actions</h3>
              </div>
              <div class="flex flex-wrap gap-2">
                <button type="button" class="btn btn-sm btn-secondary" id="wheel-assign-all-btn">
                  ${UI.icon('scale', 15)} Assign All Fairly
                </button>
                <button type="button" class="btn btn-sm btn-outline" data-nav="settings">
                  ${UI.icon('settings', 15)} Wheel Colors
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Mount canvas wheel
    const canvas = container.querySelector('#chore-wheel-canvas');
    const pointerEl = container.querySelector('#wheel-pointer');
    activeWheel = WheelLib.create({
      canvas,
      pointerEl,
      initialRotation: lastRotation,
      onTick: (speedFrac) => window.ChoreSound.tick(speedFrac),
      onFinish: (segment, _idx, finalRotation) => {
        lastRotation = finalRotation;
        setSpinningUI(false);
        window.ChoreSound.win();
        const rect = canvas.getBoundingClientRect();
        window.ChoreConfetti.launch({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 3, count: 120 });

        if (wheelMode === 'members') {
          const chore = selectedChoreId ? Store.getChoreById(selectedChoreId) : null;
          lastResult = {
            mode: 'members',
            member: segment.data,
            chore: chore || null,
            assigned: Boolean(chore)
          };
          if (chore) {
            UI.toast(`${segment.data.name} got "${chore.name}"!`, 'success');
            Store.assignChore(chore.id, segment.data.id, 'wheel');
          } else {
            UI.toast(`Selected ${segment.data.name}!`, 'success');
            render(container);
          }
        } else {
          lastResult = {
            mode: 'chores',
            chore: segment.data
          };
          UI.toast(`Selected chore: "${segment.data.name}"!`, 'success');
          render(container);
        }
      }
    });
    activeWheel.setSegments(segments);

    function setSpinningUI(spinning) {
      const btn = container.querySelector('#wheel-spin-btn');
      const center = container.querySelector('#wheel-center-spin');
      const label = container.querySelector('#wheel-spin-label');
      if (btn) btn.disabled = spinning || !canSpin;
      if (center) center.disabled = spinning || !canSpin;
      if (label) label.textContent = spinning ? 'SPINNING…' : (canSpin ? 'SPIN THE WHEEL' : 'NO ITEMS');
      container.querySelectorAll('[data-wheel-mode], [data-toggle-exclude]').forEach(el => {
        el.disabled = spinning;
      });
    }

    function triggerSpin() {
      if (!activeWheel || activeWheel.getIsSpinning() || segments.length === 0) return;
      const currentState = Store.getState();
      let idx = 0;
      if (wheelMode === 'members') {
        const eligible = segments.map(s => s.data);
        idx = Fairness.pickFairMemberIndex(eligible, currentState, useFairnessBoost);
      } else {
        idx = H.cryptoRandomInt(0, segments.length - 1);
      }
      if (idx < 0) return;
      window.ChoreSound.spinStart();
      setSpinningUI(true);
      activeWheel.spinToIndex(idx);
    }

    const spinBtn = container.querySelector('#wheel-spin-btn');
    const centerBtn = container.querySelector('#wheel-center-spin');
    if (spinBtn) spinBtn.addEventListener('click', triggerSpin);
    if (centerBtn) centerBtn.addEventListener('click', triggerSpin);

    // Spacebar shortcut
    spaceHandler = (e) => {
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName)) {
        if (document.getElementById('active-modal')) return;
        e.preventDefault();
        triggerSpin();
      }
    };
    window.addEventListener('keydown', spaceHandler);

    // Mode tabs
    container.querySelectorAll('[data-wheel-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (activeWheel && activeWheel.getIsSpinning()) return;
        wheelMode = btn.dataset.wheelMode;
        lastResult = null;
        lastRotation = 0;
        window.ChoreSound.click();
        render(container);
      });
    });

    // Chore select
    const choreSel = container.querySelector('#wheel-chore-select');
    if (choreSel) {
      choreSel.addEventListener('change', () => {
        selectedChoreId = choreSel.value;
      });
    }

    // Fairness boost toggle
    const fairToggle = container.querySelector('#wheel-fairness-toggle');
    if (fairToggle) {
      fairToggle.addEventListener('change', () => {
        useFairnessBoost = fairToggle.checked;
        UI.toast(useFairnessBoost ? 'Fairness boost enabled!' : 'Pure random draw enabled.', 'info');
      });
    }

    // Exclude member chips
    container.querySelectorAll('[data-toggle-exclude]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (activeWheel && activeWheel.getIsSpinning()) return;
        Store.toggleMemberExcluded(btn.dataset.toggleExclude);
        window.ChoreSound.click();
      });
    });

    // Mute toggle
    const muteBtn = container.querySelector('#wheel-mute-btn');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        Store.updateSettings({ soundEnabled: isMuted });
        UI.toast(isMuted ? 'Sound effects enabled' : 'Sound muted', 'info');
      });
    }

    // Undo button
    const undoBtn = container.querySelector('#wheel-undo-btn');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        const res = Store.undoLastAssignment();
        if (res.ok) {
          window.ChoreSound.undo();
          lastResult = null;
          UI.toast(`Undid: ${res.label}`, 'info');
        }
      });
    }

    // Assign all fairly
    const assignAllBtn = container.querySelector('#wheel-assign-all-btn');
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

    // Result actions
    const completeResBtn = container.querySelector('#result-complete-btn');
    if (completeResBtn) {
      completeResBtn.addEventListener('click', () => {
        const cId = completeResBtn.dataset.choreId;
        lastResult = null;
        const res = Store.toggleChoreComplete(cId);
        if (res.ok && res.completed) {
          window.ChoreSound.complete();
          window.ChoreConfetti.launch({ count: 100 });
          UI.toast(`Completed "${res.chore.name}"!`, 'success');
        }
      });
    }

    const spinAgainBtn = container.querySelector('#result-spin-again-btn');
    if (spinAgainBtn) {
      spinAgainBtn.addEventListener('click', () => {
        lastResult = null;
        render(container);
        triggerSpin();
      });
    }

    const assignChoreToFairBtn = container.querySelector('#result-assign-fair-btn');
    if (assignChoreToFairBtn) {
      assignChoreToFairBtn.addEventListener('click', () => {
        const st = Store.getState();
        const eligible = st.members.filter(m => !m.excluded);
        if (eligible.length === 0) {
          UI.toast('Add or include a household member first.', 'error');
          return;
        }
        const idx = Fairness.pickFairMemberIndex(eligible, st, true);
        const member = eligible[idx];
        const choreId = assignChoreToFairBtn.dataset.choreId;
        lastResult = { mode: 'members', member, chore: Store.getChoreById(choreId), assigned: true };
        window.ChoreSound.win();
        UI.toast(`Assigned to ${member.name} (fair pick)!`, 'success');
        Store.assignChore(choreId, member.id, 'wheel');
      });
    }
  }

  function renderResultCard(res, state) {
    if (res.mode === 'members' && res.member) {
      return `
        <div class="wheel-result-card mt-5">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--primary);">🎉 Selected Member</div>
          ${UI.avatar(res.member, 'avatar-xl')}
          <h3 style="font-size:26px;">${H.escapeHtml(res.member.name)}</h3>
          ${res.chore && res.assigned
            ? `<p class="secondary" style="font-size:14px;">Assigned to <strong>${H.escapeHtml(res.chore.name)}</strong> ${UI.difficultyBadge(res.chore.difficulty)}</p>`
            : `<p class="secondary" style="font-size:14px;">It's ${H.escapeHtml(res.member.name)}'s turn!</p>`
          }
          <div class="flex flex-wrap justify-center gap-2 mt-1">
            ${res.chore && res.assigned
              ? `<button type="button" class="btn btn-sm btn-secondary" id="result-complete-btn" data-chore-id="${res.chore.id}">${UI.icon('check', 15)} Mark Complete</button>`
              : ''
            }
            <button type="button" class="btn btn-sm btn-primary" id="result-spin-again-btn">${UI.icon('refresh', 15)} Spin Again</button>
          </div>
        </div>
      `;
    }

    if (res.mode === 'chores' && res.chore) {
      const assignedMember = Store.getMemberById(res.chore.assignedMemberId);
      return `
        <div class="wheel-result-card mt-5">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--primary);">✨ Selected Chore</div>
          <h3 style="font-size:24px;">${H.escapeHtml(res.chore.name)}</h3>
          <div class="flex flex-wrap justify-center gap-2">
            ${UI.difficultyBadge(res.chore.difficulty)}
            <span class="badge badge-neutral">${UI.icon('clock', 12)} ${H.formatDuration(res.chore.estimatedMinutes)}</span>
            <span class="badge badge-neutral">${H.escapeHtml(res.chore.category)}</span>
          </div>
          ${assignedMember ? `<p class="secondary" style="font-size:13.5px;">Assigned to <strong>${H.escapeHtml(assignedMember.name)}</strong></p>` : ''}
          <div class="flex flex-wrap justify-center gap-2 mt-1">
            <button type="button" class="btn btn-sm btn-secondary" id="result-assign-fair-btn" data-chore-id="${res.chore.id}">
              ${UI.icon('scale', 15)} Assign Fairly
            </button>
            <button type="button" class="btn btn-sm btn-primary" id="result-complete-btn" data-chore-id="${res.chore.id}">
              ${UI.icon('check', 15)} Mark Complete
            </button>
            <button type="button" class="btn btn-sm btn-outline" id="result-spin-again-btn">
              ${UI.icon('refresh', 15)} Spin Again
            </button>
          </div>
        </div>
      `;
    }
    return '';
  }

  function cleanup() {
    if (activeWheel) {
      activeWheel.destroy();
      activeWheel = null;
    }
    if (spaceHandler) {
      window.removeEventListener('keydown', spaceHandler);
      spaceHandler = null;
    }
  }

  return { render, cleanup };
})();
