/**
 * Reusable crisp SVG charts: Bar/Column chart, Donut chart, Horizontal Breakdown
 */
window.ChoreCharts = (function () {
  'use strict';

  const H = window.ChoreHelpers;

  /**
   * Responsive SVG column bar chart for weekly/monthly completion counts
   */
  function barChart(data, options) {
    const opts = options || {};
    const height = opts.height || 220;
    const padTop = 24;
    const padBottom = 34;
    const padLeft = 32;
    const padRight = 14;
    const width = 560;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const maxVal = Math.max(4, ...data.map(d => d.value));
    const gridSteps = 4;

    const barSlot = innerW / Math.max(1, data.length);
    const barW = Math.min(44, barSlot * 0.6);

    const gridLines = [];
    for (let i = 0; i <= gridSteps; i++) {
      const y = padTop + (innerH * i) / gridSteps;
      const val = Math.round(maxVal * (1 - i / gridSteps));
      gridLines.push(`
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="var(--border-subtle)" stroke-dasharray="4 4" />
        <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--text-muted)" font-weight="600">${val}</text>
      `);
    }

    const bars = data.map((d, i) => {
      const x = padLeft + i * barSlot + (barSlot - barW) / 2;
      const bh = (d.value / maxVal) * innerH;
      const y = padTop + innerH - bh;
      const color = d.color || 'var(--primary)';
      return `
        <g>
          <rect x="${x}" y="${padTop}" width="${barW}" height="${innerH}" rx="8" fill="var(--bg-surface-2)" opacity="0.55" />
          <rect x="${x}" y="${y}" width="${barW}" height="${Math.max(0, bh)}" rx="8" fill="${H.escapeHtml(color)}">
            <title>${H.escapeHtml(d.label)}: ${d.value} completed</title>
          </rect>
          ${d.value > 0 ? `<text x="${x + barW / 2}" y="${Math.max(14, y - 6)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--text-primary)">${d.value}</text>` : ''}
          <text x="${x + barW / 2}" y="${height - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text-secondary)">${H.escapeHtml(d.label)}</text>
        </g>
      `;
    }).join('');

    return `
      <div class="chart-wrap">
        <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;max-height:${height + 30}px;" role="img" aria-label="${H.escapeHtml(opts.ariaLabel || 'Bar chart')}">
          ${gridLines.join('')}
          ${bars}
        </svg>
      </div>
    `;
  }

  /**
   * Donut chart for member contribution percentage
   */
  function donutChart(segments, centerLabel, centerSub) {
    const size = 210;
    const cx = size / 2;
    const cy = size / 2;
    const r = 76;
    const stroke = 26;
    const circ = 2 * Math.PI * r;
    const total = segments.reduce((sum, s) => sum + s.value, 0);

    if (total <= 0) {
      return `
        <div class="flex flex-col items-center justify-center" style="padding:18px 0;">
          <svg viewBox="0 0 ${size} ${size}" style="width:190px;height:190px;">
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--bg-surface-2)" stroke-width="${stroke}" />
            <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="var(--font-display)" font-size="24" font-weight="700" fill="var(--text-muted)">0</text>
            <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="12" fill="var(--text-muted)" font-weight="600">No data yet</text>
          </svg>
        </div>
      `;
    }

    let offset = 0;
    const arcs = segments.filter(s => s.value > 0).map(s => {
      const frac = s.value / total;
      const len = frac * circ;
      const dashOffset = -offset;
      offset += len;
      return `
        <circle
          cx="${cx}" cy="${cy}" r="${r}"
          fill="none"
          stroke="${H.escapeHtml(s.color)}"
          stroke-width="${stroke}"
          stroke-dasharray="${len} ${circ - len}"
          stroke-dashoffset="${dashOffset}"
          transform="rotate(-90 ${cx} ${cy})"
        >
          <title>${H.escapeHtml(s.label)}: ${s.value} (${Math.round(frac * 100)}%)</title>
        </circle>
      `;
    }).join('');

    const legend = segments.map(s => {
      const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
      return `
        <span class="legend-item">
          <span class="legend-dot" style="background:${H.escapeHtml(s.color)}"></span>
          <span>${H.escapeHtml(s.label)}</span>
          <strong style="color:var(--text-primary);">${pct}%</strong>
        </span>
      `;
    }).join('');

    return `
      <div class="flex flex-col items-center">
        <svg viewBox="0 0 ${size} ${size}" style="width:196px;height:196px;">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--bg-surface-2)" stroke-width="${stroke}" />
          ${arcs}
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="var(--font-display)" font-size="28" font-weight="700" fill="var(--text-primary)">${H.escapeHtml(centerLabel)}</text>
          <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11.5" fill="var(--text-muted)" font-weight="600">${H.escapeHtml(centerSub || '')}</text>
        </svg>
        <div class="chart-legend justify-center">${legend}</div>
      </div>
    `;
  }

  return {
    barChart,
    donutChart
  };
})();
