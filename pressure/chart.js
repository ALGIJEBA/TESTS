import { format } from './model.js';

const W = 720, H = 280, left = 73, right = 689, top = 33, bottom = 225;

export function plot(spec, params, compute, records, advanced = false) {
  const [min, max] = typeof spec.domain === 'function' ? spec.domain(params) : spec.domain;
  const samples = Array.from({ length: 81 }, (_, i) => {
    const x = min + (max - min) * i / 80;
    return [x, spec.at(x, params)];
  });
  const alternate = advanced && spec.alternate ? Array.from({ length: 28 }, (_, i) => {
    const x = min + (spec.alternate.max - min) * i / 27;
    return [x, spec.alternate.at(x, params)];
  }) : [];
  const maxY = Math.max(...samples.map(v => v[1]), ...alternate.map(v => v[1]));
  const scaleY = 10 ** Math.floor(Math.log10(Math.max(0.01, maxY) / 4));
  const step = ([1, 2, 2.5, 5, 10].find(n => n * scaleY >= maxY / 4) ?? 10) * scaleY;
  const cap = step * 4;
  const x = v => left + (v - min) / (max - min) * (right - left);
  const y = v => bottom - v / cap * (bottom - top);
  const path = series => series.map(([a, b], i) => `${i ? 'L' : 'M'}${x(a).toFixed(2)} ${y(b).toFixed(2)}`).join('');
  const tick = (at, base, label) => `<text x="${at}" y="${base}">${label}</text>`;
  const hTicks = Array.from({ length: 5 }, (_, i) => min + (max - min) * i / 4).map(value =>
    `<line x1="${x(value)}" x2="${x(value)}" y1="${top}" y2="${bottom}"/>${tick(x(value), 247, format(value, max < 0.1 ? 4 : 3))}`).join('');
  const vTicks = Array.from({ length: 5 }, (_, i) => step * i).map(value =>
    `<line x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}"/>${tick(left - 8, y(value) + 4, format(value, 2))}`).join('');
  const groupedMarks = new Map();
  for (const { p, label } of [...records.map((p, i) => ({ p, label: i ? 'B' : 'A' })), { p: params, label: '' }]) {
    const [a, b] = spec.reading(compute(p));
    if (a < min - 1e-8 || a > max + 1e-8 || Math.abs(b - spec.at(clampNear(a, min, max), params)) > 1e-6 * Math.max(1, Math.abs(b))) continue;
    const cx = x(a), cy = y(b), key = `${Math.round(cx)},${Math.round(cy)}`;
    const previous = groupedMarks.get(key);
    if (previous && label) previous.labels.push(label);
    else if (!previous) groupedMarks.set(key, { cx, cy, labels: label ? [label] : [] });
  }
  const marks = [...groupedMarks.values()].map(({ cx, cy, labels }) => {
    const alignRight = cx > right - 25;
    const caption = labels.length ? `<text x="${cx + (alignRight ? -9 : 9)}" y="${cy - 9}" text-anchor="${alignRight ? 'end' : 'start'}" class="point-label">${labels.join('·')}</text>` : '';
    return `<circle cx="${cx}" cy="${cy}" r="${labels.length ? 6.3 : 4.5}" class="${labels.length ? 'measurement-dot' : 'current-dot'}"/>${caption}`;
  }).join('');
  const fill = spec.fill ? `<path d="${path(samples)}L${right} ${bottom}H${left}Z" class="plot-fill"/>` : '';
  const alt = alternate.length ? `<path d="${path(alternate)}" class="plot-alternate"/>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="plot" role="img" aria-label="${spec.y} в зависимости от ${spec.x}">
    <g class="plot-ticks-x">${hTicks}</g><g class="plot-ticks-y">${vTicks}</g>
    <path d="M${left} ${top}V${bottom}H${right}" class="plot-axis"/>
    ${fill}<path d="${path(samples)}" class="plot-curve"/>${alt}${marks}
    <text x="${left}" y="19" class="axis-title">${spec.y}</text>
    <text x="${right}" y="272" class="axis-title end">${spec.x}</text>
  </svg>`;
}

function clampNear(value, min, max) { return Math.min(max, Math.max(min, value)); }
