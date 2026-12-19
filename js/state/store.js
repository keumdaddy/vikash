/**
 * Centralized reactive store backed by localStorage
 */
window.ChoreStore = (function () {
  'use strict';

  const Config = window.ChoreConfig;
  const H = window.ChoreHelpers;

  let state = null;
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(Config.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.chores)) {
          const defaults = Config.createDefaultState();
          state = {
            ...defaults,
            ...parsed,
            settings: { ...defaults.settings, ...(parsed.settings || {}) },
            history: Array.isArray(parsed.history) ? parsed.history : [],
            undoStack: Array.isArray(parsed.undoStack) ? parsed.undoStack : []
          };
          return state;
        }
      }
    } catch (err) {
      console.warn('Could not read saved household data, using defaults.', err);
    }
    state = Config.createDefaultState();
    save();
    return state;
  }

  function save() {
    try {
      localStorage.setItem(Config.STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Failed to persist state to localStorage.', err);
    }
  }

  function notify() {
    save();
    listeners.forEach(fn => {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    if (!state) load();
    return state;
  }

  function getMemberById(id) {
    return getState().members.find(m => m.id === id) || null;
  }

  function getChoreById(id) {
    return getState().chores.find(c => c.id === id) || null;
  }

  function getDifficultyPoints(difficulty) {
    const d = Config.DIFFICULTIES[difficulty];
    return d ? d.points : 1;
  }

  function pushUndo(actionLabel, snapshotChores, addedHistoryIds) {
    const s = getState();
    s.undoStack = s.undoStack || [];
    s.undoStack.push({
      id: H.uid('undo'),
      label: actionLabel,
      chores: JSON.parse(JSON.stringify(snapshotChores)),
      addedHistoryIds: addedHistoryIds || [],
      timestamp: new Date().toISOString()
    });
    if (s.undoStack.length > 15) {
      s.undoStack = s.undoStack.slice(-15);
    }
  }

  function addHistory(entry) {
    const s = getState();
    const record = {
      id: H.uid('h'),
      timestamp: new Date().toISOString(),
      ...entry
    };
    s.history.unshift(record);
    if (s.history.length > 250) {
      s.history = s.history.slice(0, 250);
    }
    return record;
  }

  // ---- Members CRUD ----
  function addMember({ name, color, avatar }) {
    const s = getState();
    const check = H.validateMemberInput(name, s.members);
    if (!check.valid) return { ok: false, error: check.error };

    const nextColor = color || Config.MEMBER_COLORS[s.members.length % Config.MEMBER_COLORS.length];
    const nextAvatar = avatar || Config.AVATARS[s.members.length % Config.AVATARS.length];
    const member = {
      id: H.uid('m'),
      name: check.value,
      color: nextColor,
      avatar: nextAvatar,
      excluded: false,
      createdAt: new Date().toISOString()
    };
    s.members.push(member);
    notify();
    return { ok: true, member };
  }

  function updateMember(id, patch) {
    const s = getState();
    const member = s.members.find(m => m.id === id);
    if (!member) return { ok: false, error: 'Member not found.' };

    if (patch.name !== undefined) {
      const check = H.validateMemberInput(patch.name, s.members, id);
      if (!check.valid) return { ok: false, error: check.error };
      member.name = check.value;
    }
    if (patch.color) member.color = patch.color;
    if (patch.avatar) member.avatar = patch.avatar;
    if (typeof patch.excluded === 'boolean') member.excluded = patch.excluded;

    notify();
    return { ok: true, member };
  }

  function toggleMemberExcluded(id) {
    const m = getMemberById(id);
    if (!m) return;
    m.excluded = !m.excluded;
    notify();
    return m.excluded;
  }

  function deleteMember(id) {
    const s = getState();
    const idx = s.members.findIndex(m => m.id === id);
    if (idx === -1) return { ok: false, error: 'Member not found.' };
    s.members.splice(idx, 1);
    s.chores.forEach(c => {
      if (c.assignedMemberId === id && c.status !== 'completed') {
        c.assignedMemberId = null;
      }
    });
    notify();
    return { ok: true };
  }

  // ---- Chores CRUD ----
  function addChore(data) {
    const check = H.validateChoreInput(data);
    if (!check.valid) return { ok: false, error: check.error };

    const s = getState();
    const chore = {
      id: H.uid('c'),
      ...check.value,
      status: 'pending',
      completedAt: null,
      createdAt: new Date().toISOString()
    };
    s.chores.unshift(chore);

    if (chore.assignedMemberId) {
      const member = getMemberById(chore.assignedMemberId);
      addHistory({
        type: 'assigned',
        choreId: chore.id,
        choreName: chore.name,
        memberId: chore.assignedMemberId,
        memberName: member ? member.name : 'Unknown',
        difficulty: chore.difficulty,
        points: getDifficultyPoints(chore.difficulty),
        method: 'manual'
      });
    }

    notify();
    return { ok: true, chore };
  }

  function updateChore(id, data) {
    const s = getState();
    const chore = s.chores.find(c => c.id === id);
    if (!chore) return { ok: false, error: 'Chore not found.' };

    const merged = { ...chore, ...data };
    const check = H.validateChoreInput(merged);
    if (!check.valid) return { ok: false, error: check.error };

    const prevMember = chore.assignedMemberId;
    Object.assign(chore, check.value);

    if (chore.assignedMemberId && chore.assignedMemberId !== prevMember) {
      const member = getMemberById(chore.assignedMemberId);
      addHistory({
        type: 'assigned',
        choreId: chore.id,
        choreName: chore.name,
        memberId: chore.assignedMemberId,
        memberName: member ? member.name : 'Unknown',
        difficulty: chore.difficulty,
        points: getDifficultyPoints(chore.difficulty),
        method: 'manual'
      });
    }

    notify();
    return { ok: true, chore };
  }

  function deleteChore(id) {
    const s = getState();
    const idx = s.chores.findIndex(c => c.id === id);
    if (idx === -1) return { ok: false, error: 'Chore not found.' };
    s.chores.splice(idx, 1);
    notify();
    return { ok: true };
  }

  // ---- Assignments ----
  function assignChore(choreId, memberId, method) {
    const s = getState();
    const chore = s.chores.find(c => c.id === choreId);
    if (!chore) return { ok: false, error: 'Chore not found.' };

    const snapshot = JSON.parse(JSON.stringify(s.chores));
    const addedHistoryIds = [];

    chore.assignedMemberId = memberId || null;
    if (chore.status === 'completed') {
      chore.status = 'pending';
      chore.completedAt = null;
    }

    let member = null;
    if (memberId) {
      member = getMemberById(memberId);
      const rec = addHistory({
        type: 'assigned',
        choreId: chore.id,
        choreName: chore.name,
        memberId,
        memberName: member ? member.name : 'Unknown',
        difficulty: chore.difficulty,
        points: getDifficultyPoints(chore.difficulty),
        method: method || 'manual'
      });
      addedHistoryIds.push(rec.id);
    }

    pushUndo(
      member ? `Assign "${chore.name}" to ${member.name}` : `Unassign "${chore.name}"`,
      snapshot,
      addedHistoryIds
    );
    notify();
    return { ok: true, chore, member };
  }

  function assignAllBalanced() {
    const s = getState();
    const plan = window.ChoreFairness.planBalancedAssignments(s);
    if (!plan.ok) return plan;

    const snapshot = JSON.parse(JSON.stringify(s.chores));
    const addedHistoryIds = [];

    plan.assignments.forEach(({ choreId, memberId }) => {
      const chore = s.chores.find(c => c.id === choreId);
      const member = getMemberById(memberId);
      if (!chore || !member) return;
      chore.assignedMemberId = memberId;
      const rec = addHistory({
        type: 'assigned',
        choreId: chore.id,
        choreName: chore.name,
        memberId,
        memberName: member.name,
        difficulty: chore.difficulty,
        points: getDifficultyPoints(chore.difficulty),
        method: 'auto'
      });
      addedHistoryIds.push(rec.id);
    });

    pushUndo(`Assign all ${plan.assignments.length} chores`, snapshot, addedHistoryIds);
    notify();
    return { ok: true, count: plan.assignments.length, assignments: plan.assignments };
  }

  function resetAssignments() {
    const s = getState();
    const activeAssigned = s.chores.filter(c => c.status !== 'completed' && c.assignedMemberId);
    if (activeAssigned.length === 0) {
      return { ok: false, error: 'There are no active assignments to reset.' };
    }
    const snapshot = JSON.parse(JSON.stringify(s.chores));
    s.chores.forEach(c => {
      if (c.status !== 'completed') {
        c.assignedMemberId = null;
      }
    });
    pushUndo(`Reset ${activeAssigned.length} assignments`, snapshot, []);
    notify();
    return { ok: true, count: activeAssigned.length };
  }

  function undoLastAssignment() {
    const s = getState();
    if (!s.undoStack || s.undoStack.length === 0) {
      return { ok: false, error: 'Nothing to undo.' };
    }
    const entry = s.undoStack.pop();
    s.chores = entry.chores;
    if (entry.addedHistoryIds && entry.addedHistoryIds.length > 0) {
      const idSet = new Set(entry.addedHistoryIds);
      s.history = s.history.filter(h => !idSet.has(h.id));
    }
    notify();
    return { ok: true, label: entry.label };
  }

  // ---- Completion ----
  function toggleChoreComplete(choreId) {
    const s = getState();
    const chore = s.chores.find(c => c.id === choreId);
    if (!chore) return { ok: false, error: 'Chore not found.' };

    let spawnedRecurring = null;

    if (chore.status === 'completed') {
      chore.status = 'pending';
      chore.completedAt = null;
      notify();
      return { ok: true, completed: false, chore };
    }

    chore.status = 'completed';
    chore.completedAt = new Date().toISOString();

    const member = getMemberById(chore.assignedMemberId);
    addHistory({
      type: 'completed',
      choreId: chore.id,
      choreName: chore.name,
      memberId: chore.assignedMemberId || null,
      memberName: member ? member.name : 'Unassigned',
      difficulty: chore.difficulty,
      points: getDifficultyPoints(chore.difficulty),
      method: 'complete'
    });

    // Auto-create next occurrence for recurring chores if enabled
    if (s.settings.autoRecur && (chore.schedule === 'daily' || chore.schedule === 'weekly')) {
      const daysAhead = chore.schedule === 'daily' ? 1 : 7;
      const baseDate = chore.dueDate && chore.dueDate >= H.todayIso() ? chore.dueDate : H.todayIso();
      const nextDue = H.addDaysIso(baseDate, daysAhead);

      const alreadyExists = s.chores.some(
        c => c.id !== chore.id &&
          c.status !== 'completed' &&
          c.name.toLowerCase() === chore.name.toLowerCase() &&
          c.dueDate === nextDue
      );

      if (!alreadyExists) {
        spawnedRecurring = {
          id: H.uid('c'),
          name: chore.name,
          description: chore.description,
          category: chore.category,
          difficulty: chore.difficulty,
          estimatedMinutes: chore.estimatedMinutes,
          assignedMemberId: null,
          dueDate: nextDue,
          schedule: chore.schedule,
          status: 'pending',
          completedAt: null,
          createdAt: new Date().toISOString()
        };
        s.chores.push(spawnedRecurring);
      }
    }

    notify();
    return { ok: true, completed: true, chore, spawnedRecurring };
  }

  // ---- Settings & Data Management ----
  function updateSettings(patch) {
    const s = getState();
    s.settings = { ...s.settings, ...patch };
    notify();
    return s.settings;
  }

  function resetAllData(mode) {
    const currentTheme = getState().settings.theme;
    if (mode === 'empty') {
      const fresh = Config.createDefaultState();
      fresh.members = [];
      fresh.chores = [];
      fresh.history = [];
      fresh.undoStack = [];
      fresh.settings.theme = currentTheme;
      state = fresh;
    } else {
      const fresh = Config.createDefaultState();
      fresh.settings.theme = currentTheme;
      state = fresh;
    }
    notify();
    return state;
  }

  function exportJson() {
    return JSON.stringify(getState(), null, 2);
  }

  function importJson(raw) {
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.chores)) {
        return { ok: false, error: 'Invalid backup file format.' };
      }
      const defaults = Config.createDefaultState();
      state = {
        ...defaults,
        ...parsed,
        settings: { ...defaults.settings, ...(parsed.settings || {}) },
        history: Array.isArray(parsed.history) ? parsed.history : [],
        undoStack: []
      };
      notify();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  }

  function getWheelColors(count) {
    const s = getState();
    const palette = Config.WHEEL_PALETTES[s.settings.wheelPalette] || Config.WHEEL_PALETTES.vibrant;
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push(palette.colors[i % palette.colors.length]);
    }
    return out;
  }

  return {
    load,
    getState,
    subscribe,
    getMemberById,
    getChoreById,
    getDifficultyPoints,
    addMember,
    updateMember,
    toggleMemberExcluded,
    deleteMember,
    addChore,
    updateChore,
    deleteChore,
    assignChore,
    assignAllBalanced,
    resetAssignments,
    undoLastAssignment,
    toggleChoreComplete,
    updateSettings,
    resetAllData,
    exportJson,
    importJson,
    getWheelColors
  };
})();
