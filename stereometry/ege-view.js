import { sub, mul, dot, cross, unit, plane, signed, mean, edgesOf, sectionOf } from './ege-geometry.js';

const colors = { ink: '#211a51', violet: '#6250da', face: '#d9d2fa', edge: '#645c8d', height: '#137f78', amber: '#a75912' };
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const hypot = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Drawing {
  constructor(canvas, onPick) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onPick = onPick;
    this.model = null;
    this.scene = {};
    this.pointers = new Map();
    this.transparent = true;
    this.reset();
    new ResizeObserver(() => this.render()).observe(canvas);
    canvas.addEventListener('pointerdown', event => this.pointerDown(event));
    canvas.addEventListener('pointermove', event => this.pointerMove(event));
    canvas.addEventListener('pointerup', event => this.pointerUp(event, true));
    canvas.addEventListener('pointercancel', event => this.pointerUp(event, false));
    canvas.addEventListener('wheel', event => {
      if (document.activeElement !== canvas) return;
      event.preventDefault();
      this.scaleBy(Math.exp(clamp(-event.deltaY, -150, 150) / 420));
    }, { passive: false });
    canvas.addEventListener('keydown', event => {
      const actions = {
        ArrowLeft: () => { this.yaw -= 0.12; }, ArrowRight: () => { this.yaw += 0.12; },
        ArrowUp: () => { this.elevation = clamp(this.elevation + 0.1, -1.5, 1.57); },
        ArrowDown: () => { this.elevation = clamp(this.elevation - 0.1, -1.5, 1.57); },
        '+': () => this.scaleBy(1.15), '=': () => this.scaleBy(1.15), '-': () => this.scaleBy(1 / 1.15)
      };
      if (!actions[event.key]) return;
      event.preventDefault();
      actions[event.key]();
      this.render();
    });
  }

  reset() {
    this.yaw = 0.58;
    this.elevation = 0.47;
    this.zoom = 1;
    this.render();
  }

  top() {
    this.yaw = 0;
    this.elevation = Math.PI / 2;
    this.zoom = 1;
    this.render();
  }

  scaleBy(factor) {
    this.zoom = clamp(this.zoom * factor, 0.55, 2.6);
    this.render();
  }

  setScene(model, scene) {
    if (this.scene.frame !== scene.frame) this.zoom = 1;
    this.model = model;
    this.scene = scene;
    this.render();
  }

  pointerDown(event) {
    if (event.button !== 0) return;
    this.canvas.focus({ preventScroll: true });
    this.canvas.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, movement: 0 });
    this.canvas.classList.toggle('is-dragging', this.pointers.size > 1);
    if (this.pointers.size > 1) this.pointers.forEach(p => { p.movement = 8; });
  }

  pointerMove(event) {
    const pointer = this.pointers.get(event.pointerId);
    const rect = this.canvas.getBoundingClientRect();
    if (!pointer) {
      if (event.pointerType === 'mouse') {
        const hovered = this.hitPoint(event.clientX - rect.left, event.clientY - rect.top);
        if (hovered !== this.hovered) {
          this.hovered = hovered;
          this.canvas.classList.toggle('is-over-point', Boolean(hovered));
          this.render();
        }
      }
      return;
    }
    const next = { x: event.clientX, y: event.clientY };
    const dx = next.x - pointer.x, dy = next.y - pointer.y;
    const other = [...this.pointers].find(([id]) => id !== event.pointerId)?.[1];
    pointer.movement += Math.abs(dx) + Math.abs(dy);
    if (other) {
      const before = hypot(pointer, other);
      if (before > 5) this.scaleBy(hypot(next, other) / before);
    } else if (!this.scene.frame && pointer.movement > 5) {
      this.yaw -= dx * 0.009;
      this.elevation = clamp(this.elevation + dy * 0.009, -1.5, Math.PI / 2);
      this.canvas.classList.add('is-dragging');
      this.hovered = null;
      this.render();
    }
    Object.assign(pointer, next);
  }

  pointerUp(event, commit) {
    const pointer = this.pointers.get(event.pointerId);
    this.pointers.delete(event.pointerId);
    if (!this.pointers.size) this.canvas.classList.remove('is-dragging');
    if (!commit || !pointer || pointer.movement >= 7) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    const point = this.hitPoint(x, y);
    if (point) { this.onPick({ point }); return; }
    const face = this.faceTargets?.find(target => contains(target.points, { x, y }));
    if (face) this.onPick({ face: face.index });
  }

  hitPoint(x, y) {
    const point = { x, y };
    const label = this.labelTargets?.find(({ box }) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h);
    if (label) return label.id;
    const nearby = this.pointTargets?.map(target => ({ ...target, d: hypot(target, point) })).filter(target => target.d < 16);
    return nearby?.sort((a, b) => a.d - b.d)[0]?.id;
  }

  render() {
    if (!this.model) return;
    const { canvas, ctx, model, scene } = this;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.round(width * pixelRatio), h = Math.round(height * pixelRatio);
    if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const { p } = model;
    const layers = scene.layers.filter(Boolean);
    const names = new Set(model.initial);
    const lines = [], polygons = [], angles = [];
    for (const layer of layers) {
      layer.points.forEach(id => names.add(id));
      layer.lines.forEach(([a, b, style]) => lines.push([p[a], p[b], style]));
      layer.faces.forEach(ids => polygons.push(ids.map(id => p[id])));
      angles.push(...layer.angles);
    }
    if (scene.highlight?.every(id => p[id])) lines.push([...scene.highlight.map(id => p[id]), 'height']);
    if (scene.preview?.marks) lines.push(...scene.preview.marks.map(([a, b, style]) => [a, b, style === 'extension' ? 'try-extension' : 'try']));
    if (scene.preview?.polygon) polygons.push(scene.preview.polygon);
    if (scene.slideSurface) polygons.push(sectionOf(model, scene.slideSurface));

    const frame = scene.frame?.map(id => p[id]);
    const flat = frame && plane(...frame.slice(0, 3));
    const inPlane = point => !flat || Math.abs(signed(point, flat)) < 1e-6;
    const right = flat ? unit(sub(frame[1], frame[0])) : [Math.cos(this.yaw), Math.sin(this.yaw), 0];
    const towards = flat ? flat.normal : [Math.sin(this.yaw) * Math.cos(this.elevation), -Math.cos(this.yaw) * Math.cos(this.elevation), Math.sin(this.elevation)];
    const up = cross(towards, right);
    const fitPoints = flat ? frame : [...names].map(id => p[id]).concat(lines.flatMap(([a, b]) => [a, b]), scene.preview?.point ? [scene.preview.point] : []);
    const raw = point => [dot(point, right), dot(point, up)];
    const extents = fitPoints.map(raw);
    const span = i => [Math.min(...extents.map(v => v[i])), Math.max(...extents.map(v => v[i]))];
    const [minX, maxX] = span(0), [minY, maxY] = span(1);
    const padding = width < 420 ? 76 : 122;
    const scale = this.zoom * Math.min((width - padding) / Math.max(maxX - minX, 1), (height - padding) / Math.max(maxY - minY, 1));
    const screen = point => {
      const [x, y] = raw(point);
      return { x: width / 2 + (x - (minX + maxX) / 2) * scale, y: height / 2 - (y - (minY + maxY) / 2) * scale };
    };
    const vertices = [...new Set(model.faces.flat())].map(id => p[id]);
    const center = mean(vertices);
    const visibleEdges = new Set();
    const faces = model.faces.map((ids, index) => {
      const points = ids.map(id => p[id]);
      const surface = plane(...points.slice(0, 3));
      const outward = dot(sub(center, surface.origin), surface.normal) > 0 ? mul(surface.normal, -1) : surface.normal;
      return { ids, index, points, facing: dot(outward, towards) > 1e-6, depth: dot(mean(points), towards) };
    }).sort((a, b) => a.depth - b.depth);
    if (!flat) {
      for (const face of faces) {
        if (face.facing) edgesOf([face.ids]).forEach(edge => visibleEdges.add(edgeKey(edge)));
        if (this.transparent || face.facing) {
          drawPolygon(ctx, face.points.map(screen), face.index === 0 ? '#bcb1ef' : colors.face, this.transparent ? 0.16 : 0.77);
        }
      }
    }
    this.faceTargets = faces.slice().reverse().filter(face => face.facing || (flat && face.points.every(inPlane))).map(face => ({ index: face.index, points: face.points.map(screen) }));
    if (scene.face !== undefined) {
      const face = model.faces[scene.face]?.map(id => p[id]);
      if (face?.every(inPlane)) drawPolygon(ctx, face.map(screen), colors.violet, 0.19);
    }
    const outline = edgesOf([...(flat ? model.faces.filter(ids => ids.every(id => inPlane(p[id]))) : model.faces)]);
    for (const edge of outline) {
      const visible = flat || visibleEdges.has(edgeKey(edge));
      drawLine(ctx, ...edge.map(id => screen(p[id])), colors.edge, visible ? 2 : 1.35, visible ? [] : [5, 5], visible ? 0.75 : 0.52);
    }
    if (flat) {
      for (const [a, b] of model.edges) {
        if (inPlane(p[a]) && inPlane(p[b])) drawLine(ctx, screen(p[a]), screen(p[b]), colors.edge, 1.45, [], 0.6);
      }
    }
    for (const points of polygons) {
      if (points.length < 3 || !points.every(inPlane)) continue;
      const poly = points.map(screen);
      drawPolygon(ctx, poly, colors.violet, 0.14);
      poly.forEach((point, i) => drawLine(ctx, point, poly[(i + 1) % poly.length], colors.violet, 2.1, [], 0.9));
    }
    for (const [a, b, type] of lines) {
      if (!inPlane(a) || !inPlane(b)) continue;
      const isTrial = type === 'try' || type === 'try-extension';
      const color = isTrial ? colors.amber : type === 'height' ? colors.height : colors.violet;
      const dash = type === 'extension' || type === 'try-extension' ? [10, 4, 2, 4] : type === 'aux' ? [3, 5] : [];
      drawLine(ctx, screen(a), screen(b), color, type === 'height' ? 3.6 : 2.6, dash);
    }
    for (const { a, b, c, right: squared } of angles) {
      if ([p[a], p[b], p[c]].every(inPlane)) drawAngle(ctx, screen(p[a]), screen(p[b]), screen(p[c]), squared, flat);
    }
    if (scene.preview?.point && inPlane(scene.preview.point)) drawPoint(ctx, screen(scene.preview.point), colors.amber, 5);

    this.pointTargets = [...names].filter(id => inPlane(p[id]) && (!flat || frame.includes(p[id]))).map(id => ({ id, ...screen(p[id]) }));
    this.labelTargets = [];
    const centerScreen = { x: width / 2, y: height / 2 };
    ctx.font = `700 ${width < 400 ? 14 : 16}px system-ui, sans-serif`;
    for (const spot of this.pointTargets) {
      const active = scene.selection?.includes(spot.id) || this.hovered === spot.id;
      drawPoint(ctx, spot, active ? colors.violet : colors.ink, active ? 5.2 : 3.2);
    }
    for (const spot of this.pointTargets) {
      const active = scene.selection?.includes(spot.id) || this.hovered === spot.id;
      const box = labelBox(ctx, spot, centerScreen, this.pointTargets, this.labelTargets, width, height);
      if (!box) continue;
      this.labelTargets.push({ id: spot.id, box });
      ctx.fillStyle = active ? '#e9e2ff' : '#fcfbffec';
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.w, box.h, 6);
      ctx.fill();
      ctx.fillStyle = active ? colors.violet : colors.ink;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(spot.id, box.x + box.w / 2, box.y + box.h / 2);
    }
  }
}

const edgeKey = edge => edge.slice().sort().join(':');

function contains(points, p) {
  let inside = false;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  });
  return inside;
}

function drawPoint(ctx, point, color, radius) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, 2 * Math.PI);
  ctx.fill();
}

function drawLine(ctx, a, b, color, width, dash = [], opacity = 1) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

function drawPolygon(ctx, points, fill, opacity) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAngle(ctx, a, b, c, squared, flat) {
  const radius = Math.min(20, hypot(a, b) * 0.31, hypot(c, b) * 0.31);
  if (radius < 5) return;
  const first = Math.atan2(a.y - b.y, a.x - b.x), last = Math.atan2(c.y - b.y, c.x - b.x);
  const change = Math.atan2(Math.sin(last - first), Math.cos(last - first));
  if (squared && flat) {
    const u = { x: Math.cos(first) * radius * 0.65, y: Math.sin(first) * radius * 0.65 };
    const v = { x: Math.cos(last) * radius * 0.65, y: Math.sin(last) * radius * 0.65 };
    const middle = { x: b.x + u.x + v.x, y: b.y + u.y + v.y };
    drawLine(ctx, { x: b.x + u.x, y: b.y + u.y }, middle, colors.height, 1.8);
    drawLine(ctx, middle, { x: b.x + v.x, y: b.y + v.y }, colors.height, 1.8);
  } else if (!squared) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, radius, first, first + change, change < 0);
    ctx.strokeStyle = colors.height;
    ctx.lineWidth = 2.3;
    ctx.stroke();
  }
}

function labelBox(ctx, dot, center, dots, labels, width, height) {
  const w = Math.ceil(ctx.measureText(dot.id).width) + 10, h = 22;
  const outwardX = dot.x > center.x ? 1 : -1;
  const outwardY = dot.y > center.y ? 1 : -1;
  const directions = [[outwardX, outwardY], [outwardX, -outwardY], [-outwardX, outwardY], [-outwardX, -outwardY], [outwardX, 0], [-outwardX, 0], [0, outwardY], [0, -outwardY]];
  for (const gap of [7, 18, 30]) {
    for (const [dx, dy] of directions) {
      const x = dot.x + dx * (gap + w / 2) - w / 2, y = dot.y + dy * (gap + h / 2) - h / 2;
      if (x < 3 || y < 3 || x + w > width - 3 || y + h > height - 3) continue;
      if (labels.some(({ box }) => x < box.x + box.w + 2 && x + w + 2 > box.x && y < box.y + box.h + 2 && y + h + 2 > box.y)) continue;
      if (dots.some(p => p.x > x - 5 && p.x < x + w + 5 && p.y > y - 5 && p.y < y + h + 5)) continue;
      return { x, y, w, h };
    }
  }
  return null;
}
