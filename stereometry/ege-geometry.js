export const add = (a, b) => a.map((v, i) => v + b[i]);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const mul = (a, k) => a.map(v => v * k);
export const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = a => Math.hypot(...a);
export const unit = a => mul(a, 1 / length(a));
export const mix = (a, b, t = 0.5) => add(a, mul(sub(b, a), t));
export const mean = points => mul(points.reduce(add, [0, 0, 0]), 1 / points.length);
export const distance = (a, b) => length(sub(a, b));
const EPS = 1e-7;
export const samePoint = (a, b) => distance(a, b) < EPS;

export function plane(a, b, c) {
  const normal = cross(sub(b, a), sub(c, a));
  return length(normal) > EPS ? { origin: a, normal: unit(normal) } : null;
}

export const signed = (p, surface) => dot(sub(p, surface.origin), surface.normal);
export const projectPlane = (p, surface) => sub(p, mul(surface.normal, signed(p, surface)));

export function projectLine(p, a, b) {
  const d = sub(b, a);
  const square = dot(d, d);
  return square > EPS ? add(a, mul(d, dot(sub(p, a), d) / square)) : null;
}

export function intersectLines(a, b, c, d) {
  const u = sub(b, a), v = sub(d, c), w = sub(c, a);
  const axis = cross(u, v), square = dot(axis, axis);
  if (square < EPS) return null;
  const p = add(a, mul(u, dot(cross(w, v), axis) / square));
  const q = add(c, mul(v, dot(cross(w, u), axis) / square));
  return samePoint(p, q) ? p : null;
}

export function edgesOf(faces) {
  const unique = new Map();
  for (const face of faces) {
    face.forEach((a, i) => {
      const b = face[(i + 1) % face.length];
      unique.set([a, b].sort().join(':'), [a, b]);
    });
  }
  return [...unique.values()];
}

export function sectionOf(model, surface) {
  const points = [];
  const insert = p => { if (!points.some(q => samePoint(p, q))) points.push(p); };
  for (const [i, j] of model.edges) {
    const a = model.p[i], b = model.p[j];
    const fa = signed(a, surface), fb = signed(b, surface);
    if (Math.abs(fa) < EPS) insert(a);
    if (Math.abs(fb) < EPS) insert(b);
    if (fa * fb < 0) insert(mix(a, b, fa / (fa - fb)));
  }
  if (points.length < 3) return [];
  const center = mean(points);
  const u = unit(sub(points[0], center)), v = cross(surface.normal, u);
  const angle = p => Math.atan2(dot(sub(p, center), v), dot(sub(p, center), u));
  return points.sort((a, b) => angle(a) - angle(b));
}

function pointOnSegment(p, a, b) {
  return samePoint(p, projectLine(p, a, b) ?? a) && dot(sub(p, a), sub(p, b)) <= EPS;
}

function intersectionWithFace(model, anchor, direction, face) {
  const surface = plane(...face.slice(0, 3).map(name => model.p[name]));
  if (Math.abs(signed(anchor, surface)) > EPS || Math.abs(dot(direction, surface.normal)) > EPS) return null;
  const boundary = edgesOf([face]).map(edge => edge.map(name => model.p[name]));
  const hits = boundary.flatMap(([a, b]) => {
    const p = intersectLines(anchor, add(anchor, direction), a, b);
    return p && pointOnSegment(p, a, b) && !samePoint(p, anchor) ? [p] : [];
  });
  return hits.sort((a, b) => distance(a, anchor) - distance(b, anchor))[0] ?? null;
}

export const tools = {
  segment: { label: 'Отрезок', fields: ['Начало отрезка', 'Конец отрезка'] },
  point: { label: 'Точка на отрезке', fields: ['Начало отрезка', 'Конец отрезка'], fraction: true },
  parallel: { label: 'Параллельная прямая', fields: ['Через какую точку?', 'Начало направления', 'Конец направления'], face: true },
  intersect: { label: 'Пересечение прямых', fields: ['Первая прямая · точка 1', 'Первая прямая · точка 2', 'Вторая прямая · точка 1', 'Вторая прямая · точка 2'] },
  project: { label: 'Проекция на плоскость', fields: ['Что проецируем?', 'Точка плоскости 1', 'Точка плоскости 2', 'Точка плоскости 3'] },
  perpendicular: { label: 'Перпендикуляр к прямой', fields: ['Из какой точки?', 'Прямая · точка 1', 'Прямая · точка 2'] },
  section: { label: 'Сечение по трём точкам', fields: ['Первая точка плоскости', 'Вторая точка плоскости', 'Третья точка плоскости'] },
  parallelSection: { label: 'Сечение параллельно грани', fields: ['Через какую точку?'], face: true },
  slide: { label: 'Сдвиг секущей плоскости', fields: [] }
};

export function sliceData(model, t) {
  const { a, b, height } = model.dimensions;
  const c = a + (b - a) * t;
  return { c, lower: (a ** 3 - c ** 3) / (a ** 3 - b ** 3), surface: { origin: [0, 0, t * height], normal: [0, 0, 1] } };
}

export function build(model, kind, { ids = [], fraction, faceIndex, slide } = {}) {
  const input = ids.map(id => model.p[id]);
  if (input.length !== tools[kind].fields.length || input.some(p => !p)) return { error: 'Сначала выбери все точки для построения.' };
  const [a, b, c, d] = input;
  const face = model.faces[faceIndex];
  if (tools[kind].face && !face) return { error: 'Выбери грань на чертеже или в списке.' };
  if (kind === 'segment') {
    if (samePoint(a, b)) return { error: 'Для отрезка нужны две разные точки.' };
    return { marks: [[a, b]], endpoints: [a, b] };
  }
  if (kind === 'point') {
    if (!(fraction > 0 && fraction < 1) || samePoint(a, b)) return { error: 'Нужны разные концы отрезка и доля строго между 0 и 1.' };
    const point = mix(a, b, fraction);
    return { point, marks: [[a, b]], endpoints: [a, b] };
  }
  if (kind === 'intersect') {
    const point = intersectLines(a, b, c, d);
    if (!point) return { error: 'Нет единственной общей точки. Проверь, лежат ли две разные непараллельные прямые в одной плоскости.' };
    return { point, marks: [[a, b, 'extension'], [c, d, 'extension'], [a, point, 'extension'], [c, point, 'extension']] };
  }
  if (kind === 'parallel') {
    if (samePoint(b, c)) return { error: 'Направление задают две разные точки.' };
    const point = intersectionWithFace(model, a, sub(c, b), face);
    if (!point) return { error: 'Прямая должна лежать в выбранной грани и пересекать её границу. Проверь точку и направление.' };
    return { point, marks: [[a, point]], endpoints: [a, point] };
  }
  if (kind === 'perpendicular') {
    const point = projectLine(a, b, c);
    if (!point || samePoint(point, a)) return { error: 'Укажи точку вне прямой и две разные точки на прямой.' };
    return { point, marks: [[a, point]], footFrom: a };
  }
  if (kind === 'project') {
    const surface = plane(b, c, d);
    if (!surface) return { error: 'Три точки плоскости не могут лежать на одной прямой.' };
    const point = projectPlane(a, surface);
    return { point, surface, marks: [[a, point]], footFrom: a };
  }
  let surface;
  if (kind === 'parallelSection') {
    surface = { origin: a, normal: plane(...face.slice(0, 3).map(id => model.p[id])).normal };
  } else if (kind === 'slide') {
    surface = sliceData(model, slide).surface;
  } else {
    surface = plane(a, b, c);
  }
  if (!surface) return { error: 'Чтобы задать плоскость, выбери три точки, которые не лежат на одной прямой.' };
  const polygon = sectionOf(model, surface);
  if (polygon.length < 3) return { error: 'Эта плоскость не образует многоугольного сечения тела.' };
  return { surface, polygon };
}

export function matches(actual, expected) {
  if (actual.error || expected.error) return false;
  if (expected.point && (!actual.point || !samePoint(actual.point, expected.point))) return false;
  if (expected.footFrom && (!actual.footFrom || !samePoint(actual.footFrom, expected.footFrom))) return false;
  if (expected.surface && (!actual.surface || Math.abs(signed(actual.surface.origin, expected.surface)) > EPS || length(cross(actual.surface.normal, expected.surface.normal)) > EPS)) return false;
  return !expected.endpoints || (actual.endpoints && expected.endpoints.every(p => actual.endpoints.some(q => samePoint(p, q))));
}

export function polygonArea(points) {
  const a = points[0];
  return points.slice(1, -1).reduce((sum, b, i) => sum + length(cross(sub(b, a), sub(points[i + 2], a))) / 2, 0);
}
