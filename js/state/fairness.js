/**
 * Fairness engine: tracks workload & difficulty, weights draws, and balances assignments
 */
window.ChoreFairness = (function () {
  'use strict';

  const Config = window.ChoreConfig;
  const H = window.ChoreHelpers;

  function pointsOf(difficulty) {
    return (Config.DIFFICULTIES[difficulty] || Config.DIFFICULTIES.medium).points;
  }

  function computeMemberMetrics(state) {
    const members = state.members || [];
    const chores = state.chores || [];
    const history = state.history || [];

    const now = Date.now();
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const monthMs = 30 * 24 * 60 * 60 * 1000;

    // Last assigned member for back-to-back repeat avoidance
    const lastAssignedEntry = history.find(h => h.type === 'assigned' && h.memberId);
    const lastAssignedMemberId = lastAssignedEntry ? lastAssignedEntry.memberId : null;

    const map = {};
    members.forEach(m => {
      map[m.id] = {
        member: m,
        activeCount: 0,
        activePoints: 0,
        overdueCount: 0,
        completedCount: 0,
        completedPoints: 0,
        weeklyCompleted: 0,
        weeklyPoints: 0,
        monthlyCompleted: 0,
        monthlyPoints: 0,
        assignedHistoryCount: 0,
        totalLoadPoints: 0,
        contributionPct: 0,
        weight: 1,
        isLastAssigned: m.id === lastAssignedMemberId
      };
    });

    chores.forEach(c => {
      if (!c.assignedMemberId || !map[c.assignedMemberId]) return;
      const pts = pointsOf(c.difficulty);
      if (c.status !== 'completed') {
        map[c.assignedMemberId].activeCount += 1;
        map[c.assignedMemberId].activePoints += pts;
        if (H.isOverdue(c)) {
          map[c.assignedMemberId].overdueCount += 1;
        }
      }
    });

    history.forEach(h => {
      if (!h.memberId || !map[h.memberId]) return;
      const ts = new Date(h.timestamp).getTime();
      const age = now - ts;
      const pts = h.points || pointsOf(h.difficulty);

      if (h.type === 'assigned') {
        map[h.memberId].assignedHistoryCount += 1;
      } else if (h.type === 'completed') {
        map[h.memberId].completedCount += 1;
        map[h.memberId].completedPoints += pts;
        if (age <= weekMs) {
          map[h.memberId].weeklyCompleted += 1;
          map[h.memberId].weeklyPoints += pts;
        }
        if (age <= monthMs) {
          map[h.memberId].monthlyCompleted += 1;
          map[h.memberId].monthlyPoints += pts;
        }
      }
    });

    const list = Object.values(map);
    const totalCompleted = list.reduce((sum, item) => sum + item.completedCount, 0);
    const totalCompletedPts = list.reduce((sum, item) => sum + item.completedPoints, 0);

    const mode = state.settings?.fairnessMode || 'points';

    list.forEach(item => {
      item.totalLoadPoints = item.activePoints + item.weeklyPoints * 0.75 + item.completedPoints * 0.25;
      item.contributionPct = totalCompleted > 0
        ? Math.round((item.completedCount / totalCompleted) * 100)
        : 0;
      item.pointsContributionPct = totalCompletedPts > 0
        ? Math.round((item.completedPoints / totalCompletedPts) * 100)
        : 0;
    });

    // Compute draw weights (higher weight = more priority to receive the next chore)
    const eligible = list.filter(x => !x.member.excluded);
    if (eligible.length > 0 && mode !== 'random') {
      const loads = eligible.map(x =>
        mode === 'count' ? (x.activeCount + x.weeklyCompleted * 0.6) : x.totalLoadPoints
      );
      const maxLoad = Math.max(...loads);
      eligible.forEach((item, idx) => {
        let w = (maxLoad - loads[idx]) + 1.25;
        if (item.isLastAssigned && eligible.length > 1) {
          w *= 0.45;
        }
        item.weight = Math.max(0.25, Number(w.toFixed(2)));
      });
    } else {
      eligible.forEach(item => { item.weight = 1; });
    }

    // Household fairness score (0-100%, higher = more balanced)
    let fairnessScore = 100;
    if (members.length >= 2) {
      const values = list.map(x => mode === 'count' ? (x.activeCount + x.completedCount) : (x.activePoints + x.completedPoints));
      const total = values.reduce((a, b) => a + b, 0);
      if (total > 0) {
        const mean = total / values.length;
        const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
        const std = Math.sqrt(variance);
        const cv = mean > 0 ? std / mean : 0;
        fairnessScore = Math.round(Math.max(0, Math.min(100, (1 - Math.min(cv, 1)) * 100)));
      }
    }

    const sortedByPriority = [...eligible].sort((a, b) => b.weight - a.weight || a.activePoints - b.activePoints);

    return {
      list,
      byId: map,
      eligible,
      totalCompleted,
      totalCompletedPts,
      fairnessScore,
      lastAssignedMemberId,
      nextPriority: sortedByPriority[0] || null
    };
  }

  /**
   * Weighted random pick among eligible members (respects fairnessMode)
   */
  function pickFairMemberIndex(items, state, useWeights) {
    if (!items || items.length === 0) return -1;
    if (items.length === 1) return 0;

    if (!useWeights || state.settings?.fairnessMode === 'random') {
      return H.cryptoRandomInt(0, items.length - 1);
    }

    const metrics = computeMemberMetrics(state);
    const weights = items.map(m => {
      const info = metrics.byId[m.id];
      return info ? Math.max(0.25, info.weight) : 1;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = H.cryptoRandomFloat() * total;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return items.length - 1;
  }

  /**
   * Fairly assign all unassigned pending chores using difficulty-descending min-load scheduling
   */
  function planBalancedAssignments(state) {
    const eligible = (state.members || []).filter(m => !m.excluded);
    if (eligible.length === 0) {
      return { ok: false, error: 'Add or include at least one household member before assigning chores.' };
    }

    const unassigned = (state.chores || [])
      .filter(c => c.status !== 'completed' && !c.assignedMemberId)
      .sort((a, b) => pointsOf(b.difficulty) - pointsOf(a.difficulty));

    if (unassigned.length === 0) {
      return { ok: false, error: 'All pending chores are already assigned!' };
    }

    const metrics = computeMemberMetrics(state);
    const mode = state.settings?.fairnessMode || 'points';

    const workingLoad = {};
    const workingCount = {};
    eligible.forEach(m => {
      const info = metrics.byId[m.id];
      workingLoad[m.id] = info ? info.totalLoadPoints : 0;
      workingCount[m.id] = info ? info.activeCount : 0;
    });

    let lastPicked = metrics.lastAssignedMemberId;
    const assignments = [];

    unassigned.forEach(chore => {
      const pts = pointsOf(chore.difficulty);

      if (mode === 'random') {
        const pool = eligible.length > 1
          ? eligible.filter(m => m.id !== lastPicked)
          : eligible;
        const chosen = pool[H.cryptoRandomInt(0, pool.length - 1)];
        assignments.push({ choreId: chore.id, memberId: chosen.id });
        lastPicked = chosen.id;
        return;
      }

      // Sort by lowest load (or lowest count), softly avoiding repeating the last picked person
      const ranked = [...eligible].sort((a, b) => {
        const scoreA = (mode === 'count' ? workingCount[a.id] : workingLoad[a.id]) + (a.id === lastPicked && eligible.length > 1 ? 0.9 : 0);
        const scoreB = (mode === 'count' ? workingCount[b.id] : workingLoad[b.id]) + (b.id === lastPicked && eligible.length > 1 ? 0.9 : 0);
        if (Math.abs(scoreA - scoreB) < 0.01) {
          return H.cryptoRandomFloat() - 0.5;
        }
        return scoreA - scoreB;
      });

      const chosen = ranked[0];
      assignments.push({ choreId: chore.id, memberId: chosen.id });
      workingLoad[chosen.id] += pts;
      workingCount[chosen.id] += 1;
      lastPicked = chosen.id;
    });

    return { ok: true, assignments };
  }

  return {
    pointsOf,
    computeMemberMetrics,
    pickFairMemberIndex,
    planBalancedAssignments
  };
})();
