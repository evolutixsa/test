/* ============================================================
   Evolutix CRM - Lightweight Charts (no external libraries)
   Renders bar, horizontal-bar, donut and line charts as HTML/SVG.
   ============================================================ */
const Charts = (function () {
  const PALETTE = ["#2f6df6", "#17a673", "#e0930f", "#7a5af8", "#0ea5b7", "#e0483b", "#f25f9c", "#5b7cff"];

  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  // data: [{label, value}], opts: {money, color}
  function bars(data, opts) {
    opts = opts || {};
    const max = Math.max(1, ...data.map(d => d.value));
    const fmt = opts.money ? Store.money : (v) => v.toLocaleString();
    return `<div class="chart-bars">${data.map((d, i) => {
      const h = Math.round((d.value / max) * 100);
      const color = opts.color || PALETTE[i % PALETTE.length];
      return `<div class="bar-col">
        <div class="bar-val">${d.value ? fmt(d.value) : ""}</div>
        <div class="bar" style="height:${h}%;background:${color}"></div>
        <div class="bar-lbl">${esc(d.label)}</div>
      </div>`;
    }).join("")}</div>`;
  }

  // data: [{label, value}], opts:{money}
  function hbars(data, opts) {
    opts = opts || {};
    const max = Math.max(1, ...data.map(d => d.value));
    const fmt = opts.money ? Store.money : (v) => v.toLocaleString();
    if (!data.length) return `<div class="empty">No data</div>`;
    return data.map((d, i) => {
      const w = Math.max(4, Math.round((d.value / max) * 100));
      const color = PALETTE[i % PALETTE.length];
      return `<div class="hbar-row">
        <div class="hbar-lbl">${esc(d.label)}</div>
        <div class="hbar-track"><div class="hbar-fill" style="width:${w}%;background:${color}">${fmt(d.value)}</div></div>
      </div>`;
    }).join("");
  }

  // data: [{label, value}]
  function donut(data, opts) {
    opts = opts || {};
    const total = data.reduce((s, d) => s + d.value, 0) || 1;
    let acc = 0;
    const stops = data.map((d, i) => {
      const start = (acc / total) * 360;
      acc += d.value;
      const end = (acc / total) * 360;
      return `${PALETTE[i % PALETTE.length]} ${start}deg ${end}deg`;
    }).join(", ");
    const legend = data.map((d, i) =>
      `<div class="legend-item"><span class="legend-dot" style="background:${PALETTE[i % PALETTE.length]}"></span>${esc(d.label)} <strong style="margin-left:auto">${d.value}</strong></div>`
    ).join("");
    return `<div class="donut-wrap">
      <div class="donut" style="background:conic-gradient(${stops});position:relative">
        <div style="position:absolute;inset:26px;background:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-direction:column">
          <span style="font-size:22px;font-weight:800">${total}</span>
          <span style="font-size:10px;color:#5a6a85">${esc(opts.centerLabel || "Total")}</span>
        </div>
      </div>
      <div class="donut-legend">${legend}</div>
    </div>`;
  }

  // series: [{name,color,points:[num...]}], labels:[...]
  function line(series, labels) {
    const W = 560, H = 200, pad = 30;
    const allVals = series.flatMap(s => s.points);
    const max = Math.max(1, ...allVals);
    const stepX = (W - pad * 2) / Math.max(1, labels.length - 1);
    const y = v => H - pad - (v / max) * (H - pad * 2);
    const paths = series.map((s, i) => {
      const color = s.color || PALETTE[i % PALETTE.length];
      const pts = s.points.map((p, j) => `${pad + j * stepX},${y(p)}`).join(" ");
      const dots = s.points.map((p, j) => `<circle cx="${pad + j * stepX}" cy="${y(p)}" r="3" fill="${color}"/>`).join("");
      return `<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${pts}"/>${dots}`;
    }).join("");
    const xlabels = labels.map((l, j) =>
      `<text x="${pad + j * stepX}" y="${H - 8}" font-size="10" fill="#5a6a85" text-anchor="middle">${esc(l)}</text>`
    ).join("");
    const legend = series.map((s, i) =>
      `<span class="legend-item" style="display:inline-flex"><span class="legend-dot" style="background:${s.color || PALETTE[i % PALETTE.length]}"></span>${esc(s.name)}</span>`
    ).join("");
    return `<svg class="line-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
      <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="#e3e9f2"/>
      ${paths}${xlabels}
    </svg><div class="spark-legend">${legend}</div>`;
  }

  return { bars, hbars, donut, line, PALETTE };
})();
