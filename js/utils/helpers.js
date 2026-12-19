/**
 * Utility helpers: escaping, dates, IDs, validation, crypto random
 */
window.ChoreHelpers = (function () {
  'use strict';

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix) {
    const rand = cryptoRandomInt(100000, 999999).toString(36);
    return `${prefix || 'id'}_${Date.now().toString(36)}_${rand}`;
  }

  function cryptoRandomFloat() {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] / (0xFFFFFFFF + 1);
    }
    return Math.random();
  }

  function cryptoRandomInt(min, max) {
    return Math.floor(cryptoRandomFloat() * (max - min + 1)) + min;
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDaysIso(isoDate, days) {
    const base = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date();
    base.setDate(base.getDate() + days);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const day = String(base.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isOverdue(chore) {
    if (!chore || chore.status === 'completed' || !chore.dueDate) return false;
    return chore.dueDate < todayIso();
  }

  function getChoreEffectiveStatus(chore) {
    if (chore.status === 'completed') return 'completed';
    if (isOverdue(chore)) return 'overdue';
    return 'pending';
  }

  function formatDate(iso) {
    if (!iso) return 'No date';
    const isDateOnly = iso.length === 10;
    const d = new Date(isDateOnly ? `${iso}T12:00:00` : iso);
    if (Number.isNaN(d.getTime())) return 'Invalid date';

    const today = todayIso();
    const isoDay = isDateOnly ? iso : iso.slice(0, 10);
    if (isoDay === today) return 'Today';
    if (isoDay === addDaysIso(today, 1)) return 'Tomorrow';
    if (isoDay === addDaysIso(today, -1)) return 'Yesterday';

    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const dayLabel = formatDate(iso);
    const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    return `${dayLabel}, ${time}`;
  }

  function formatDuration(minutes) {
    const mins = Number(minutes) || 0;
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60);
    const r = mins % 60;
    return r ? `${h}h ${r}m` : `${h}h`;
  }

  function getContrastColor(hex) {
    if (!hex || hex[0] !== '#') return '#FFFFFF';
    const clean = hex.slice(1);
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean;
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return '#FFFFFF';
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.65 ? '#1F2430' : '#FFFFFF';
  }

  function validateMemberInput(name, existingMembers, ignoreId) {
    const trimmed = (name || '').trim();
    if (!trimmed) return { valid: false, error: 'Please enter a member name.' };
    if (trimmed.length < 2) return { valid: false, error: 'Name must be at least 2 characters.' };
    if (trimmed.length > 32) return { valid: false, error: 'Name must be 32 characters or fewer.' };
    const duplicate = (existingMembers || []).some(
      m => m.id !== ignoreId && m.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) return { valid: false, error: `A member named "${trimmed}" already exists.` };
    return { valid: true, value: trimmed };
  }

  function validateChoreInput(data) {
    const name = (data.name || '').trim();
    if (!name) return { valid: false, error: 'Chore name is required.' };
    if (name.length < 2) return { valid: false, error: 'Chore name must be at least 2 characters.' };
    if (name.length > 60) return { valid: false, error: 'Chore name must be 60 characters or fewer.' };

    const mins = Number(data.estimatedMinutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 600) {
      return { valid: false, error: 'Estimated time must be between 1 and 600 minutes.' };
    }

    if (data.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(data.dueDate)) {
      return { valid: false, error: 'Please select a valid due date.' };
    }

    return {
      valid: true,
      value: {
        name,
        description: (data.description || '').trim().slice(0, 240),
        category: data.category || 'General',
        difficulty: ['easy', 'medium', 'hard'].includes(data.difficulty) ? data.difficulty : 'medium',
        estimatedMinutes: Math.round(mins),
        assignedMemberId: data.assignedMemberId || null,
        dueDate: data.dueDate || todayIso(),
        schedule: ['daily', 'weekly', 'once'].includes(data.schedule) ? data.schedule : 'weekly'
      }
    };
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(parts[0] || '?').slice(0, 2).toUpperCase();
  }

  return {
    escapeHtml,
    uid,
    cryptoRandomFloat,
    cryptoRandomInt,
    todayIso,
    addDaysIso,
    isOverdue,
    getChoreEffectiveStatus,
    formatDate,
    formatDateTime,
    formatDuration,
    getContrastColor,
    validateMemberInput,
    validateChoreInput,
    initials
  };
})();
