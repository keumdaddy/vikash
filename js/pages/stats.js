/**
 * Page 6: History & Statistics (Weekly / Monthly, Contribution %, Fairness)
 */
window.ChorePages = window.ChorePages || {};

window.ChorePages.stats = (function () {
  'use strict';

  const Store = window.ChoreStore;
  const Fairness = window.ChoreFairness;
  const Charts = window.ChoreCharts;
  const Config = window.ChoreConfig;
  const UI = window.ChoreUI;
  const H = window.ChoreHelpers;

  let period = 'weekly'; // 'weekly' | 'monthly'
  let historyFilter = 'all'; // 'all' | 'completed' | 'assigned'

  function buildWeeklySeries(history) {
    const out = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const count = history.filter(h => h.type === 'completed' && (h.timestamp || '').slice(0, 10) === iso).length;
      out.push({
        label: i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' }),
        value: count,
        color: i === 0 ? '#FF6B4A' : '#14B8A6'
      });
    }
    return out;
  }

  function buildMonthlySeries(history) {
    const out = [];
    const now = new Date();
    now.setHours(23, 59, 59, 999);
    const dayMs = 24 * 60 * 60 * 1000;
    for (let w = 3; w >= 0; w--) {
      const endMs = now.getTime() - w * 7 * dayMs;
      const startMs = endMs - 7 * dayMs;
      const count = history.filter(h => {
        if (h.type !== 'completed') return false;
        const ts = new Date(h.timestamp).getTime();
        return ts > startMs && ts <= endMs;
      }).length;
      out.push({
        label: w === 0 ? 'This Wk' : w === 1 ? 'Last Wk' : `${w + 1} Wks Ago`,
        value: count,
        color: w === 0 ? '#FF6B4A' : '#8B5CF6'
      });
    }
    return out;
  }

  function render(container) {
    const state = Store.getState();
    const metrics = Fairness.computeMemberMetrics(state);
    const completedLogs = state.history.filter(h => h.type === 'completed');

    const now = Date.now();
    const weekCount = completedLogs.filter(h => (now - new Date(h.timestamp).getTime()) <= 7 * 86400000).length;
    const monthCount = completedLogs.filter(h => (now - new Date(h.timestamp).getTime()) <= 30 * 86400000).length;

    const barData = period === 'weekly' ? buildWeeklySeries(state.history) : buildMonthlySeries(state.history);
    const donutSegments = metrics.list.map(item => ({
      label: item.member.name,
      value: period === 'weekly' ? item.weeklyCompleted : item.monthlyCompleted,
      color: item.member.color
    }));

    const catCounts = {};
    Config.CATEGORIES.forEach(c => { catCounts[c.id] = 0; });
    state.chores.forEach(c => {
      catCounts[c.category] = (catCounts[c.category] || 0) + 1;
    });

    const filteredHistory = state.history.filter(h => {
      if (historyFilter === 'all') return true;
      return h.type === historyFilter;
    }).slice(0, 40);

    container.innerHTML = `
      <div class="page-enter flex-col gap-5">
        <div class="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 style="font-size:24px;">History &amp; Statistics</h2>
            <p class="muted" style="font-size:13.5px;">Track household contribution, difficulty balance, and completion trends</p>
          </div>
          <div class="segmented">
            <button type="button" class="seg-btn ${period === 'weekly' ? 'active' : ''}" data-period="weekly">Weekly</button>
            <button type="button" class="seg-btn ${period === 'monthly' ? 'active' : ''}" data-period="monthly">Monthly</button>
          </div>
        </div>

        <!-- Summary KPIs -->
        <section class="grid grid-4">
          <div class="card stat-card">
            <div class="stat-icon" style="background:var(--primary-soft);color:var(--primary);">${UI.icon('check')}</div>
            <div>
              <div class="stat-value">${weekCount}</div>
              <div class="stat-label">Done (7 Days)</div>
            </div>
          </div>
          <div class="card stat-card">
            <div class="stat-icon" style="background:var(--secondary-soft);color:var(--secondary);">${UI.icon('calendar')}</div>
            <div>
              <div class="stat-value">${monthCount}</div>
              <div class="stat-label">Done (30 Days)</div>
            </div>
          </div>
          <div class="card stat-card">
            <div class="stat-icon" style="background:var(--accent-amber-soft);color:var(--accent-amber);">${UI.icon('trophy')}</div>
            <div>
              <div class="stat-value">${metrics.totalCompletedPts}</div>
              <div class="stat-label">Total Effort Pts</div>
            </div>
          </div>
          <div class="card stat-card">
            <div class="stat-icon" style="background:var(--accent-violet-soft);color:var(--accent-violet);">${UI.icon('scale')}</div>
            <div>
              <div class="stat-value">${metrics.fairnessScore}%</div>
              <div class="stat-label">Fairness Index</div>
            </div>
          </div>
        </section>

        <!-- Charts Row -->
        <section class="grid grid-asymmetric">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">${period === 'weekly' ? 'Last 7 Days Completions' : 'Last 4 Weeks Completions'}</h3>
                <p class="card-subtitle">Chores marked complete across your household</p>
              </div>
            </div>
            ${Charts.barChart(barData, { ariaLabel: 'Chore completions chart' })}
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Contribution Share (${period === 'weekly' ? '7d' : '30d'})</h3>
                <p class="card-subtitle">Percentage of completed chores per member</p>
              </div>
            </div>
            ${Charts.donutChart(
              donutSegments,
              String(period === 'weekly' ? weekCount : monthCount),
              'Completed'
            )}
          </div>
        </section>

        <!-- Member Leaderboard & Category Breakdown -->
        <section class="grid grid-asymmetric">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Member Breakdown</h3>
                <p class="card-subtitle">All-time completions, difficulty points &amp; contribution</p>
              </div>
            </div>
            ${metrics.list.length === 0
              ? `<p class="muted" style="padding:18px 0;text-align:center;">Add members to see their stats.</p>`
              : `<div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Done</th>
                        <th>Pts</th>
                        <th>Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${[...metrics.list].sort((a, b) => b.completedPoints - a.completedPoints).map(item => `
                        <tr>
                          <td>
                            <div class="flex items-center gap-2">
                              ${UI.avatar(item.member, 'avatar-sm')}
                              <strong>${H.escapeHtml(item.member.name)}</strong>
                            </div>
                          </td>
                          <td>${item.completedCount}</td>
                          <td><span class="badge badge-primary">${item.completedPoints}</span></td>
                          <td style="min-width:96px;">
                            <div class="flex items-center gap-2">
                              <div class="progress-track sm" style="flex:1;min-width:44px;">
                                <div class="progress-fill" style="width:${item.contributionPct}%;background:${H.escapeHtml(item.member.color)};"></div>
                              </div>
                              <span class="fw-700" style="font-size:12px;white-space:nowrap;">${item.contributionPct}%</span>
                            </div>
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>`
            }
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Chores by Category</h3>
                <p class="card-subtitle">Distribution of your active chore library</p>
              </div>
            </div>
            <div class="flex-col gap-3">
              ${Config.CATEGORIES.map(cat => {
                const cnt = catCounts[cat.id] || 0;
                const pct = state.chores.length > 0 ? Math.round((cnt / state.chores.length) * 100) : 0;
                return `
                  <div>
                    <div class="flex justify-between mb-1" style="font-size:13px;">
                      <span class="fw-600">${cat.label}</span>
                      <span class="muted fw-600">${cnt} chore${cnt === 1 ? '' : 's'} (${pct}%)</span>
                    </div>
                    <div class="progress-track sm">
                      <div class="progress-fill" style="width:${pct}%;background:${cat.color};"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </section>

        <!-- Full Activity History -->
        <section class="card">
          <div class="card-header flex-wrap">
            <div>
              <h3 class="card-title">Activity &amp; Assignment Log</h3>
              <p class="card-subtitle">Showing latest ${filteredHistory.length} records</p>
            </div>
            <div class="segmented">
              <button type="button" class="seg-btn ${historyFilter === 'all' ? 'active' : ''}" data-hfilter="all">All</button>
              <button type="button" class="seg-btn ${historyFilter === 'completed' ? 'active' : ''}" data-hfilter="completed">Completed</button>
              <button type="button" class="seg-btn ${historyFilter === 'assigned' ? 'active' : ''}" data-hfilter="assigned">Assigned</button>
            </div>
          </div>
          ${filteredHistory.length === 0
            ? `<p class="muted" style="text-align:center;padding:24px 0;">No activity recorded yet.</p>`
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Chore</th>
                      <th>Member</th>
                      <th>Difficulty</th>
                      <th>When</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredHistory.map(h => `
                      <tr>
                        <td>
                          ${h.type === 'completed'
                            ? `<span class="badge badge-completed">✓ Completed</span>`
                            : `<span class="badge badge-primary">${h.method === 'wheel' ? '🎡 Wheel' : h.method === 'auto' ? '⚖️ Auto' : '✋ Assigned'}</span>`
                          }
                        </td>
                        <td class="fw-600">${H.escapeHtml(h.choreName)}</td>
                        <td>${H.escapeHtml(h.memberName || 'Unassigned')}</td>
                        <td>${UI.difficultyBadge(h.difficulty)}</td>
                        <td class="muted" style="white-space:nowrap;">${H.formatDateTime(h.timestamp)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>`
          }
        </section>
      </div>
    `;

    container.querySelectorAll('[data-period]').forEach(btn => {
      btn.addEventListener('click', () => {
        period = btn.dataset.period;
        render(container);
      });
    });

    container.querySelectorAll('[data-hfilter]').forEach(btn => {
      btn.addEventListener('click', () => {
        historyFilter = btn.dataset.hfilter;
        render(container);
      });
    });
  }

  return { render };
})();
