/* Shared, deterministic numerical and rendering utilities for Weeks 5–12. */
window.ExtendedCore = (() => {
  "use strict";
  const colors = [
    "#62dfe9",
    "#ed85c9",
    "#e3d679",
    "#ae98ef",
    "#7ca7f4",
    "#efac79",
    "#91d9aa",
    "#e88694",
    "#c4cbe6",
    "#aad27d",
  ];
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const fmt = (value, d = 3) =>
    Number.isFinite(value) ? Number(value).toFixed(d) : "Unavailable";
  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
  const distance = (a, b) =>
    Math.sqrt(a.reduce((s, v, j) => s + (v - b[j]) ** 2, 0));
  function random(seed = 41) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normal(rng) {
    return (
      Math.sqrt(-2 * Math.log(Math.max(rng(), 1e-9))) *
      Math.cos(2 * Math.PI * rng())
    );
  }
  function table(caption, headers, rows) {
    return (
      "<table><caption>" +
      escape(caption) +
      "</caption><thead><tr>" +
      headers.map((h) => '<th scope="col">' + escape(h) + "</th>").join("") +
      "</tr></thead><tbody>" +
      rows
        .map(
          (row) =>
            "<tr>" +
            row.map((v) => "<td>" + escape(v) + "</td>").join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table>"
    );
  }
  function metric(label, value, detail) {
    return `<article><span>${escape(label)}</span><strong>${escape(value)}</strong><span>${escape(detail)}</span></article>`;
  }
  function scatter(points, labels = [], options = {}) {
    const {
      selected = -1,
      neighbours = [],
      interactive = false,
      axes = ["Feature 1", "Feature 2"],
      line = null,
      caption = "Observations",
    } = options;
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    let xmin = Math.min(...xs),
      xmax = Math.max(...xs),
      ymin = Math.min(...ys),
      ymax = Math.max(...ys);
    const span = Math.max(xmax - xmin, ymax - ymin, 0.1),
      cx = (xmin + xmax) / 2,
      cy = (ymin + ymax) / 2;
    xmin = cx - span * 0.62 * (460 / 280);
    xmax = cx + span * 0.62 * (460 / 280);
    ymin = cy - span * 0.62;
    ymax = cy + span * 0.62;
    const x = (v) => 65 + ((v - xmin) / (xmax - xmin)) * 460,
      y = (v) => 335 - ((v - ymin) / (ymax - ymin)) * 280;
    let out = `<svg viewBox="0 0 560 400" role="group" aria-label="${escape(caption)}"><path d="M65 40V335H530" fill="none" stroke="#66879e"/>`;
    for (let i = 0; i < 3; i++) {
      const xv = xmin + ((xmax - xmin) * i) / 2,
        yv = ymin + ((ymax - ymin) * i) / 2;
      out += `<text x="${x(xv)}" y="360" text-anchor="middle">${fmt(xv, 1)}</text><text x="55" y="${y(yv)}" text-anchor="end">${fmt(yv, 1)}</text>`;
    }
    if (line)
      out += `<line x1="${x(line[0][0])}" y1="${y(line[0][1])}" x2="${x(line[1][0])}" y2="${y(line[1][1])}" stroke="#eff1bd" stroke-width="2"/>`;
    points.forEach((p, i) => {
      const l = labels[i] ?? 0,
        marked = i === selected || neighbours.includes(i);
      out += `<g ${interactive ? `role="button" tabindex="0" data-point="${i}" aria-label="Observation ${i + 1}${i === selected ? ", selected" : ""}"` : ""}><circle cx="${x(p[0])}" cy="${y(p[1])}" r="${i === selected ? 7 : 4.5}" fill="${l < 0 ? "#a9b4c0" : colors[l % colors.length]}" opacity="${selected < 0 || marked ? 1 : 0.3}" stroke="${marked ? "#fff" : "#102434"}" stroke-width="${marked ? 2.5 : 1}"/>${interactive ? `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="10" fill="transparent"/>` : ""}</g>`;
    });
    return (
      out +
      `<text x="290" y="390" text-anchor="middle">${escape(axes[0])}</text><text transform="translate(16 195) rotate(-90)" text-anchor="middle">${escape(axes[1])}</text></svg>`
    );
  }
  function chart(
    series,
    { xlabel = "Observation", ylabel = "Value", threshold = null } = {},
  ) {
    const all = series.flatMap((s) => s.values),
      max = Math.max(...all, threshold ?? -Infinity, 0) * 1.12 || 1,
      min = Math.min(...all, threshold ?? Infinity, 0),
      n = Math.max(...series.map((s) => s.values.length)),
      x = (i) => 65 + (i / Math.max(n - 1, 1)) * 455,
      y = (v) => 325 - ((v - min) / (max - min || 1)) * 245;
    let s =
      '<svg viewBox="0 0 560 400" role="img" aria-label="' +
      escape(ylabel) +
      '"><path d="M65 50V325H525" stroke="#66879e" fill="none"/>';
    series.forEach((a, j) => {
      s += `<polyline points="${a.values.map((v, i) => x(i) + "," + y(v)).join(" ")}" stroke="${colors[j]}" fill="none" stroke-width="2"/><text x="75" y="${22 + j * 18}">${escape(a.name)}</text>`;
    });
    if (threshold !== null)
      s += `<line x1="65" y1="${y(threshold)}" x2="525" y2="${y(threshold)}" stroke="#ed85c9" stroke-dasharray="6 5"/><text x="520" y="${y(threshold) - 8}" text-anchor="end">threshold ${fmt(threshold)}</text>`;
    for (let i = 0; i < 3; i++) {
      const v = min + ((max - min) * i) / 2;
      s += `<text x="55" y="${y(v)}" text-anchor="end">${fmt(v, 2)}</text><text x="${x((i * (n - 1)) / 2)}" y="350" text-anchor="middle">${Math.round((i * (n - 1)) / 2)}</text>`;
    }
    return (
      s +
      `<text x="290" y="385" text-anchor="middle">${escape(xlabel)}</text><text transform="translate(16 195) rotate(-90)" text-anchor="middle">${escape(ylabel)}</text></svg>`
    );
  }
  function imageGrid(id, items) {
    const node = document.getElementById(id);
    node.replaceChildren();
    items.forEach(([label, values]) => {
      const f = document.createElement("figure"),
        canvas = document.createElement("canvas");
      canvas.width = 8;
      canvas.height = 8;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", label);
      const ctx = canvas.getContext("2d");
      values.forEach((v, i) => {
        const b = Math.round(Math.max(0, Math.min(1, v)) * 255);
        ctx.fillStyle = `rgb(${b},${b},${b})`;
        ctx.fillRect(i % 8, Math.floor(i / 8), 1, 1);
      });
      const cap = document.createElement("figcaption");
      cap.textContent = label;
      f.append(canvas, cap);
      node.append(f);
    });
  }
  async function data(name) {
    const r = await fetch("assets/data/extended/" + name + ".json");
    if (!r.ok) throw Error("Could not load " + name + " data");
    return r.json();
  }
  function pointEvents(id, fn) {
    const node = document.getElementById(id);
    node.onclick = (e) => {
      const p = e.target.closest("[data-point]");
      if (p) fn(Number(p.dataset.point));
    };
    node.onkeydown = (e) => {
      const p = e.target.closest("[data-point]");
      if (p && ["Enter", " "].includes(e.key)) {
        e.preventDefault();
        const i = Number(p.dataset.point);
        fn(i);
        node.querySelector('[data-point="' + i + '"]')?.focus();
      }
    };
  }
  function nearest(points, i, k = 10) {
    return points
      .map((p, j) => [j, distance(p, points[i])])
      .filter((p) => p[0] !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, k)
      .map((p) => p[0]);
  }
  function denseModel(x, m) {
    const h = m.w1[0].map((_, j) =>
      Math.tanh(m.b1[j] + x.reduce((s, v, i) => s + v * m.w1[i][j], 0)),
    );
    return h[0] === undefined
      ? []
      : m.w2[0].map(
          (_, j) =>
            1 /
            (1 +
              Math.exp(
                -m.b2[j] - h.reduce((s, v, i) => s + v * m.w2[i][j], 0),
              )),
        );
  }
  return {
    colors,
    escape,
    fmt,
    mean,
    distance,
    random,
    normal,
    table,
    metric,
    scatter,
    chart,
    imageGrid,
    data,
    pointEvents,
    nearest,
    denseModel,
  };
})();
