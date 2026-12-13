// Credit card transactions dashboard: loads docs/data.json (columnar, one row per
// card-week) and aggregates in the browser for the selected filters.
(async () => {
  const data = await fetch('data.json').then((r) => r.json());
  const C = data.columns, L = data.labels, N = data.rows;
  const root = document.querySelector('.viz-root');
  const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();

  // ---------- formatting ----------
  const money = (v) => (Math.abs(v) >= 1e6 ? '$' + (v / 1e6).toFixed(2) + 'M' : Math.abs(v) >= 1e3 ? '$' + (v / 1e3).toFixed(0) + 'K' : '$' + v.toFixed(0));
  const moneyAxis = (v) => (v >= 1e6 ? '$' + +(v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? '$' + +(v / 1e3).toFixed(0) + 'K' : '$' + v);
  const moneyFull = (v) => '$' + Math.round(v).toLocaleString('en-US');
  const num = (v) => (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'K' : String(Math.round(v)));
  const pct = (v) => (v * 100).toFixed(1) + '%';
  const STATE_NAMES = { AK: 'Alaska', AL: 'Alabama', AR: 'Arkansas', AZ: 'Arizona', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DC: 'District of Columbia', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', IA: 'Iowa', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', MA: 'Massachusetts', MD: 'Maryland', ME: 'Maine', MI: 'Michigan', MN: 'Minnesota', MO: 'Missouri', MS: 'Mississippi', MT: 'Montana', NC: 'North Carolina', ND: 'North Dakota', NE: 'Nebraska', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NV: 'Nevada', NY: 'New York', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VA: 'Virginia', VT: 'Vermont', WA: 'Washington', WI: 'Wisconsin', WV: 'West Virginia', WY: 'Wyoming' };
  const GENDER = { F: 'Female', M: 'Male' };
  const pretty = { gender: (v) => GENDER[v] || v, state: (v) => STATE_NAMES[v] || v };

  // ---------- filters ----------
  const state = { qtr: -1, card: -1, gender: -1 };
  const CARD_ORDER = ['Blue', 'Silver', 'Gold', 'Platinum'];
  document.querySelectorAll('.filter').forEach((el) => {
    const key = el.dataset.filter;
    let opts = L[key].map((label, i) => ({ label, i }));
    if (key === 'card') opts.sort((a, b) => CARD_ORDER.indexOf(a.label) - CARD_ORDER.indexOf(b.label));
    const seg = document.createElement('div');
    seg.className = 'seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', el.firstElementChild.textContent);
    for (const o of [{ label: 'All', i: -1 }, ...opts]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = key === 'gender' && o.i >= 0 ? pretty.gender(o.label) : o.label;
      b.dataset.value = o.i;
      b.setAttribute('aria-pressed', String(o.i === -1));
      b.addEventListener('click', () => { state[key] = o.i; sync(); render(); });
      seg.append(b);
    }
    el.append(seg);
  });
  function sync() {
    document.querySelectorAll('.filter').forEach((el) => el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.value === state[el.dataset.filter]))));
  }
  document.getElementById('reset').addEventListener('click', () => { Object.keys(state).forEach((k) => (state[k] = -1)); sync(); render(); });

  function selected() {
    const idx = [];
    for (let r = 0; r < N; r++) {
      if (state.qtr >= 0 && C.qtr[r] !== state.qtr) continue;
      if (state.card >= 0 && C.card[r] !== state.card) continue;
      if (state.gender >= 0 && C.gender[r] !== state.gender) continue;
      idx.push(r);
    }
    return idx;
  }
  function groupBy(idx, key, value = 'revenue') {
    const sums = new Map();
    for (const r of idx) sums.set(C[key][r], (sums.get(C[key][r]) || 0) + C[value][r]);
    return [...sums].map(([k, v]) => ({ label: pretty[key] ? pretty[key](L[key][k]) : L[key][k], value: v }));
  }

  // ---------- KPIs ----------
  function kpis(idx) {
    let rev = 0, amt = 0, int = 0, cnt = 0, rb = 0, act = 0;
    for (const r of idx) { rev += C.revenue[r]; amt += C.amount[r]; int += C.interest[r]; cnt += C.count[r]; rb += C.revolving[r]; act += C.activated[r]; }
    const tiles = [
      ['Revenue', money(rev), moneyFull(rev)],
      ['Transaction amount', money(amt), moneyFull(amt)],
      ['Interest earned', money(int), moneyFull(int)],
      ['Transactions', num(cnt), Math.round(cnt).toLocaleString('en-US') + ' total'],
      ['Revolving balance', money(rb), moneyFull(rb)],
      ['Activated in 30 days', idx.length ? pct(act / idx.length) : '–', idx.length.toLocaleString('en-US') + ' card-weeks'],
    ];
    document.getElementById('kpis').innerHTML = tiles.map(([k, v, sub]) => `<div class="kpi"><span>${k}</span><strong>${v}</strong><em>${sub}</em></div>`).join('');
  }

  // ---------- charts ----------
  Chart.defaults.font.family = getComputedStyle(root).fontFamily;
  Chart.defaults.animation.duration = 250;
  const charts = {};
  // value labels at the end of horizontal bars (selective direct labels; the axis is hidden)
  const endLabels = {
    id: 'endLabels',
    afterDatasetsDraw(chart) {
      if (chart.options.indexAxis !== 'y') return;
      const { ctx } = chart;
      ctx.save();
      ctx.font = '12px ' + Chart.defaults.font.family;
      ctx.fillStyle = css('--text-secondary');
      ctx.textBaseline = 'middle';
      chart.getDatasetMeta(0).data.forEach((bar, i) => ctx.fillText(money(chart.data.datasets[0].data[i]), bar.x + 6, bar.y));
      ctx.restore();
    },
  };

  function barChart(key, rows, { horizontal = true } = {}) {
    const canvas = document.querySelector(`[data-chart="${key}"] canvas`);
    const color = css('--series-1'), text = css('--text-secondary'), grid = css('--grid');
    const cfg = {
      type: 'bar',
      data: { labels: rows.map((r) => r.label), datasets: [{ data: rows.map((r) => r.value), backgroundColor: color, hoverBackgroundColor: color, borderRadius: 4, borderSkipped: 'start', maxBarThickness: horizontal ? 18 : 40, categoryPercentage: 0.8, barPercentage: 0.9 }] },
      options: {
        indexAxis: horizontal ? 'y' : 'x',
        maintainAspectRatio: false,
        layout: { padding: { right: horizontal ? 64 : 0 } },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' Revenue ' + moneyFull(c.parsed[horizontal ? 'x' : 'y']) } } },
        scales: horizontal
          ? { x: { display: false, beginAtZero: true }, y: { grid: { display: false }, border: { display: false }, ticks: { color: text } } }
          : { x: { grid: { display: false }, border: { color: grid }, ticks: { color: text } }, y: { beginAtZero: true, grid: { color: grid }, border: { display: false }, ticks: { color: text, callback: (v) => moneyAxis(v), maxTicksLimit: 5 } } },
      },
      plugins: [endLabels],
    };
    if (charts[key]) charts[key].destroy();
    charts[key] = new Chart(canvas, cfg);
    tables[key] = { head: ['', 'Revenue'], rows: rows.map((r) => [r.label, moneyFull(r.value)]) };
  }

  function weeklyChart(idx) {
    const weeks = new Map();
    for (const r of idx) weeks.set(C.week[r], (weeks.get(C.week[r]) || 0) + C.revenue[r]);
    const pts = [...weeks].sort((a, b) => a[0] - b[0]);
    const canvas = document.querySelector('[data-chart="weekly"] canvas');
    const color = css('--series-1'), text = css('--text-secondary'), grid = css('--grid');
    if (charts.weekly) charts.weekly.destroy();
    charts.weekly = new Chart(canvas, {
      type: 'line',
      data: { labels: pts.map((p) => 'Week ' + p[0]), datasets: [{ data: pts.map((p) => p[1]), borderColor: color, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, pointHoverBackgroundColor: color, pointHoverBorderColor: css('--surface-1'), pointHoverBorderWidth: 2, tension: 0.25, fill: false }] },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { label: (c) => 'Revenue ' + moneyFull(c.parsed.y) } } },
        scales: {
          x: { grid: { display: false }, border: { color: grid }, ticks: { color: text, maxTicksLimit: 13, maxRotation: 0 } },
          y: { beginAtZero: true, grid: { color: grid }, border: { display: false }, ticks: { color: text, callback: (v) => moneyAxis(v), maxTicksLimit: 5 } },
        },
      },
      plugins: [{ id: 'crosshair', afterDatasetsDraw(chart) {
        const a = chart.tooltip && chart.tooltip.getActiveElements();
        if (!a || !a.length) return;
        const { ctx, chartArea } = chart, x = a[0].element.x;
        ctx.save(); ctx.strokeStyle = text; ctx.globalAlpha = 0.4; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, chartArea.top); ctx.lineTo(x, chartArea.bottom); ctx.stroke(); ctx.restore();
      } }],
    });
    tables.weekly = { head: ['Week', 'Revenue'], rows: pts.map((p) => ['Week ' + p[0], moneyFull(p[1])]) };
  }

  // ---------- table view ----------
  const tables = {};
  const showingTable = new Set();
  document.querySelectorAll('.panel[data-chart]').forEach((panel) => {
    const key = panel.dataset.chart;
    panel.querySelector('.toggle').addEventListener('click', (e) => {
      showingTable.has(key) ? showingTable.delete(key) : showingTable.add(key);
      e.target.textContent = showingTable.has(key) ? 'Chart' : 'Table';
      drawTable(panel, key);
    });
  });
  function drawTable(panel, key) {
    const chartEl = panel.querySelector('.chart');
    let wrap = panel.querySelector('.table-wrap');
    if (!showingTable.has(key)) { chartEl.hidden = false; if (wrap) wrap.remove(); return; }
    chartEl.hidden = true;
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'table-wrap'; panel.append(wrap); }
    const t = tables[key];
    wrap.innerHTML = `<table><thead><tr><th>${t.head[0]}</th><th class="num">${t.head[1]}</th></tr></thead><tbody>${t.rows.map(([a, b]) => `<tr><td>${a}</td><td class="num">${b}</td></tr>`).join('')}</tbody></table>`;
  }

  // ---------- render ----------
  const byValue = (a, b) => b.value - a.value;
  const AGE_ORDER = ['20-29', '30-39', '40-49', '50-59', '60+'];
  function render() {
    const idx = selected();
    kpis(idx);
    weeklyChart(idx);
    barChart('exp', groupBy(idx, 'exp').sort(byValue));
    barChart('state', groupBy(idx, 'state').sort(byValue).slice(0, 10));
    barChart('card', groupBy(idx, 'card').sort((a, b) => CARD_ORDER.indexOf(a.label) - CARD_ORDER.indexOf(b.label)));
    barChart('method', groupBy(idx, 'method').sort(byValue));
    barChart('job', groupBy(idx, 'job').sort(byValue));
    barChart('age', groupBy(idx, 'age').sort((a, b) => AGE_ORDER.indexOf(a.label) - AGE_ORDER.indexOf(b.label)), { horizontal: false });
    document.querySelectorAll('.panel[data-chart]').forEach((p) => drawTable(p, p.dataset.chart));
  }
  render();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);
})();
