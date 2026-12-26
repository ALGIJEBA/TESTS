import { AREA, HULL, clamp, format } from './model.js';

export const WIDTH = 740, HEIGHT = 392;
const line = (x1, y1, x2, y2, cls = 'outline') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
const path = (d, cls = 'outline') => `<path d="${d}" class="${cls}"/>`;
const rect = (x, y, w, h, cls, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${cls}"/>`;
const dot = (x, y, cls = 'probe', r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
const text = (x, y, value, cls = '', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${value}</text>`;
const bracket = (x, y1, y2) => line(x, y1, x, y2, 'dimension') + line(x - 5, y1, x + 5, y1, 'dimension') + line(x - 5, y2, x + 5, y2, 'dimension');
const arrow = (x1, y1, x2, y2, color = 'force') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="arrow ${color}" marker-end="url(#arrow-${color})"/>`;
const hotspot = (id, x, y, r = 19) => `<circle class="hotspot" cx="${x}" cy="${y}" r="${r}" data-gesture="${id}"/>`;
const group = (contents, cls = '') => `<g class="${cls}">${contents}</g>`;
const heightText = (value, units, digits = 2) => `${format(value, digits)} ${units}`;

const defs = `<defs>
  <linearGradient id="water" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#bde8ed" stop-opacity=".72"/><stop offset="1" stop-color="#90ccd8" stop-opacity=".78"/></linearGradient>
  <linearGradient id="helium" x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f1e9ff"/><stop offset="1" stop-color="#bfb0f4"/></linearGradient>
  <pattern id="floor" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10 10 0" stroke="#c2b9dc" stroke-width="1"/></pattern>
  ${[['force', '#4b3598'], ['up', '#147c77'], ['press', '#ae691f']].map(([id, color]) => `<marker id="arrow-${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto-start-reverse"><path d="M1 1 9 5 1 9z" fill="${color}"/></marker>`).join('')}
</defs>`;

function box(s, q, ui) {
  const [a, b, c] = [[0.30, 0.10, 0.05], [0.30, 0.05, 0.10], [0.10, 0.05, 0.30]][s.face];
  const scale = 740, w = a * scale, h = c * scale * 0.71, dx = b * scale * 0.86, dy = b * scale * 0.54;
  const x = (WIDTH - w - dx) / 2, y = 287, left = x + w;
  return text(141, 69, 'Площадь контакта', 'caption') + rect(141 - a * 165, 111 - b * 165, a * 330, b * 330, ui.highlight ? 'footprint active-area' : 'footprint', 3)
    + path('M76 287H666', 'outline') + rect(76, y + 3, 590, 25, 'pattern')
    + path(`M${x} ${y}h${w}l${dx} ${-dy}h${-w}Z`, ui.highlight ? 'contact active-area' : 'contact')
    + path(`M${x} ${y}v${-h}h${w}v${h}Z`, 'solid-main') + path(`M${left} ${y}l${dx} ${-dy}v${-h}l${-dx} ${dy}Z`, 'solid-dark')
    + path(`M${x} ${y - h}h${w}l${dx} ${-dy}h${-w}Z`, 'solid-light')
    + line(x, y, left, y, ui.highlight ? 'contact-line active-area' : 'contact-line')
    + arrow(left + dx + 80, 161, left + dx + 80, 236, 'force')
    + text(left + dx + 80, 144, ui.values ? `F⊥ = ${heightText(q.force, 'Н')}` : 'F⊥', 'measure')
    + text(WIDTH / 2, 348, `Опора ${format(a)} × ${format(b)} м`, 'measure')
    + text(WIDTH / 2, 374, `S = ${heightText(AREA[s.face], 'м²', 3)}`, 'caption');
}

function vesselShape(x, topW, bottomW, top, bottom, surface) {
  const widthAt = y => topW + (bottomW - topW) * (y - top) / (bottom - top);
  const waterW = widthAt(surface);
  return path(`M${x - waterW / 2} ${surface}H${x + waterW / 2}L${x + bottomW / 2} ${bottom}H${x - bottomW / 2}Z`, 'water')
    + path(`M${x - topW / 2} ${top}L${x - bottomW / 2} ${bottom}H${x + bottomW / 2}L${x + topW / 2} ${top}`)
    + line(x - waterW / 2, surface, x + waterW / 2, surface, 'waterline');
}

export const vesselSurface = state => 306 - (72 + state.depth * 32);
function vessels(s, q, ui) {
  const end = 306, surface = vesselSurface(s);
  const sensor = surface + (end - surface - 9) * s.probe / 100;
  const wide = 112 + Math.sqrt(s.area / 0.03) * 55;
  const centers = [127, 363, 605];
  return vesselShape(centers[0], 91, 91, 55, end, surface) + vesselShape(centers[1], wide, wide, 55, end, surface) + vesselShape(centers[2], 180, 90, 55, end, surface)
    + line(70, sensor, 689, sensor, ui.highlight ? 'guide active-area' : 'guide')
    + centers.map((x, i) => dot(x, sensor, 'probe') + hotspot('vessel-probe', x, sensor) + text(x, 336, ['Узкий', 'Широкий', 'Расширенный'][i], 'measure')).join('')
    + bracket(221, surface, sensor) + text(219, (surface + sensor) / 2 + 5, 'h', 'caption', 'end')
    + line(363 - wide / 2, end, 363 + wide / 2, end, ui.highlight ? 'contact-line active-area' : 'contact-line')
    + text(363, 370, ui.values ? `У всех датчиков pизб = ${heightText(q.gauge, 'кПа')}` : 'Датчики на одной горизонтали', 'caption');
}

function press(s, q, ui) {
  const x1 = 179, x2 = 525, y = 133, floor = 317;
  const w1 = 48 + Math.sqrt(s.small) * 10, w2 = 73 + Math.sqrt(s.large) * 9;
  const move = q.lift ? ui.motion : 0;
  const scale = Math.min(20, 49 / q.stroke, 37 / s.rise);
  const left = y + move * q.stroke * scale, right = y - move * s.rise * scale;
  const showLoad = ui.values;
  return path(`M${x1} 268V${floor}H${x2}V270`, 'pipe-border') + path(`M${x1} 268V${floor}H${x2}V270`, 'pipe-water')
    + [[x1, w1, left], [x2, w2, right]].map(([x, w, level]) => rect(x - w / 2, level, w, 270 - level, 'water')
      + path(`M${x - w / 2} 90V275H${x + w / 2}V90`)
      + rect(x - w / 2 - 2, level - 8, w + 4, 14, ui.highlight ? 'piston active-area' : 'piston', 3)
      + line(x, level - 38, x, level - 8, 'outline')).join('')
    + rect(x2 - 36, right - 74, 72, 36, 'solid-main', 5) + text(x2, right - 50, heightText(s.load, 'кг'), 'caption')
    + arrow(x1, 31, x1, left - 44, 'press') + text(x1 - 20, 54, 'F₁', 'measure', 'end')
    + arrow(x2 + w2 / 2 + 31, right + 26, x2 + w2 / 2 + 31, Math.max(34, right - 29), 'up')
    + text(x2 + w2 / 2 + 37, right + 43, 'F₂', 'measure', 'start')
    + dot(x1 - 11, 177, 'probe') + text(x1 - 25, 183, 'A', 'caption', 'end')
    + dot(x2 - 19, 232, 'probe') + text(x2 - 35, 238, 'B', 'caption', 'end')
    + (ui.highlight || ui.motion ? line(x1 - 11, 177, 354, 177, 'guide active-area') + line(354, 177, 354, 232, 'guide active-area') + line(354, 232, x2 - 19, 232, 'guide active-area') : '')
    + text(WIDTH / 2, 367, showLoad ? `Прибавка у A и B = ${heightText(q.increase, 'кПа')}` : 'Датчики A и B на разных глубинах', 'measure');
}

const tube = (left, right, yL, yR) => `M${left} ${yL}V280Q${left} 326 ${left + 48} 326H${right - 48}Q${right} 326 ${right} 280V${yR}`;
function oil(s, q, ui) {
  const left = 243, right = 482, boundary = 218, yW = boundary - q.water * 3.2, yO = boundary - q.oil * 3.2;
  const guideY = { boundary, upper: yW, lower: 291 };
  return path(tube(left, right, 76, 76), 'tube-border') + path(tube(left, right, 76, 76), 'tube-inner') + path(tube(left, right, yW, boundary), 'tube-liquid')
    + (s.fluid ? line(right, boundary, right, yO, 'tube-oil') : '')
    + line(left - 17, yW, left + 17, yW, 'waterline') + line(right - 17, yO, right + 17, yO, s.fluid ? 'oil-line' : 'waterline')
    + (s.fluid ? line(right - 18, boundary, right + 18, boundary, 'outline') : '')
    + (ui.highlight ? line(179, boundary, 548, boundary, 'guide active-area') : '')
    + (ui.reference ? line(178, guideY[ui.reference], 550, guideY[ui.reference], ui.reference === 'boundary' && s.fluid ? 'guide correct-guide' : 'guide') : '')
    + (s.fluid ? ['upper', 'boundary', 'lower'].map(id => dot(580, guideY[id], 'reference-point') + hotspot(`oil-${id}`, 580, guideY[id], 14)).join('') : '')
    + (s.fluid && (ui.reference === 'boundary' || ui.highlight) ? bracket(196, yW, boundary) + bracket(530, yO, boundary) + text(185, (yW + boundary) / 2 + 5, 'hводы', 'caption', 'end') + text(544, (yO + boundary) / 2 + 5, 'hмасла', 'caption', 'start') : '')
    + text(left, 368, 'Вода', 'measure') + text(right, 368, s.fluid ? 'Вода и масло' : 'Вода', 'measure');
}

function barometer(s, q, ui) {
  const zero = 292, ratio = 0.245, columnTop = zero - q.column * ratio;
  const x = 349;
  const scale = [0, 200, 400, 600, 800].map(value => line(411, zero - value * ratio, 425, zero - value * ratio, 'dimension') + text(437, zero - value * ratio + 5, value, 'caption', 'start')).join('');
  return rect(208, zero, 289, 49, 'mercury', 3)
    + path('M208 284v57h289v-57')
    + rect(x - 18, 49, 36, zero + 28 - 49, 'glass', 14)
    + rect(x - 15, columnTop, 30, zero + 29 - columnTop, 'mercury', 3)
    + line(x - 15, columnTop, x + 15, columnTop, 'waterline') + line(211, zero, x - 19, zero, 'pressure-line') + line(x + 19, zero, 494, zero, 'pressure-line')
    + arrow(256, 206, 256, 278, 'press') + text(255, 190, 'pатм', 'measure')
    + bracket(304, columnTop, zero) + text(292, (columnTop + zero) / 2 + 4, 'h', 'measure', 'end')
    + (ui.highlight ? line(304, columnTop, 414, columnTop, 'guide active-area') + line(259, zero, 414, zero, 'guide active-area') : '')
    + scale + text(440, 73, 'мм', 'caption', 'start')
    + text(161, 67, 'Почти вакуум', 'caption') + line(223, 63, x - 23, 63, 'dimension')
    + text(355, 372, ui.values ? `Столб ртути ${heightText(q.column, 'мм', 1)}` : 'Барометр Торричелли', 'measure');
}

function manometer(s, q, ui) {
  const x1 = 261, x2 = 464;
  const yL = 204 + s.relative * 8.6, yR = 204 - s.relative * 8.6;
  return path(tube(x1, x2, 104, 100), 'tube-border') + path(tube(x1, x2, 104, 100), 'tube-inner') + path(tube(x1, x2, yL, yR), 'tube-liquid')
    + rect(x1 - 70, 38, 140, 62, 'gasbox', 12) + text(x1, 77, 'Газ', 'measure') + text(x2, 72, 'Атмосфера', 'caption')
    + arrow(x1, 113, x1, Math.max(125, yL - 11), 'press') + arrow(x2, 85, x2, yR - 11, 'press')
    + line(x1 - 17, yL, x1 + 17, yL, 'waterline') + line(x2 - 17, yR, x2 + 17, yR, 'waterline')
    + line(x1, yL, 525, yL, ui.highlight ? 'guide active-area' : 'guide') + line(x2, yR, 525, yR, ui.highlight ? 'guide active-area' : 'guide')
    + bracket(533, Math.min(yL, yR), Math.max(yL, yR)) + text(551, (yL + yR) / 2 + 6, 'Δh', 'caption', 'start')
    + text(WIDTH / 2, 367, ui.values ? `Перепад ${heightText(q.difference, 'см')}` : 'Сравни уровни воды', 'measure');
}

function dynamometer(s, q, ui) {
  const x = 364, surface = 174, scale = 2.8, lower = surface + s.depth * scale, top = lower - q.size * 100 * scale;
  const spring = Array.from({ length: 10 }, (_, i) => `${x + (i % 2 ? 10 : -10)} ${35 + i * 4.7}`).join(' ');
  return rect(102, surface, 536, 180, 'water') + path('M102 129v225h536V129') + line(102, surface, 638, surface, 'waterline')
    + rect(x - 32, 19, 64, 70, 'glass', 10) + `<polyline points="${spring}" class="outline"/>`
    + line(x, 89, x, top, 'dimension') + rect(x - 47, top, 94, lower - top, ui.highlight ? 'solid-main active-area' : 'solid-main', 4)
    + hotspot('depth-load', x, (top + lower) / 2, 36)
    + arrow(x + 52, (lower + top) / 2, x + 52, lower + 55, 'force') + text(x + 73, lower + 56, 'mg', 'measure', 'start')
    + (q.buoyancy > 0 ? arrow(x - 52, lower, x - 52, top - 31, 'up') + text(x - 65, top - 29, 'Fₐ', 'measure', 'end') : '')
    + arrow(x + 15, top - 9, x + 15, 98, 'up') + text(x + 27, 105, 'T', 'caption', 'start')
    + line(x - 47, top, 202, top, ui.highlight ? 'guide active-area' : 'guide') + line(x - 47, lower, 202, lower, ui.highlight ? 'guide active-area' : 'guide')
    + text(191, top - 5, ui.values ? `${format(q.topP, 2)} кПа` : 'p сверху', 'caption', 'end')
    + text(191, lower + 14, ui.values ? `${format(q.bottomP, 2)} кПа` : 'p снизу', 'caption', 'end')
    + text(471, 57, ui.values ? `T = ${heightText(q.tension, 'Н')}` : 'Динамометр', 'measure', 'start');
}

function block(s, q, ui) {
  const water = 179, size = 66, initial = 244;
  const final = q.net > 1e-8 ? water - size * (1 - q.fraction / 100) : q.net < -1e-8 ? 350 - size : initial;
  const y = initial + (final - initial) * (ui.motion ?? 0);
  const buoyancy = q.fullBuoyancy * clamp((y + size - water) / size, 0, 1);
  return rect(103, water, 534, 171, 'water') + path('M103 106v244h534V106') + line(103, water, 637, water, 'waterline')
    + rect(332, y, 76, size, ui.highlight ? 'solid-main active-area' : 'solid-main', 6)
    + arrow(309, y + size / 2, 309, y + size / 2 - buoyancy * 3.7, 'up')
    + arrow(431, y + 23, 431, Math.min(344, y + 23 + q.gravity * 3.7), 'force')
    + text(288, y - 6, 'Fₐ', 'measure', 'end') + text(452, Math.min(341, y + size / 2 + 16), 'mg', 'measure', 'start')
    + (q.net < -1e-8 && ui.motion === 1 ? arrow(367, 349, 367, 349 - Math.abs(q.net) * 4.7, 'up') + text(390, 345, 'N', 'caption', 'start') : '')
    + text(WIDTH / 2, 100, ui.values ? `При освобождении · ${q.outcome.toLowerCase()}` : 'Брусок целиком под водой', 'measure');
}

function ship(s, q, ui) {
  const surface = 209, yDeck = surface - (HULL.height - Math.min(q.draft, 0.88)) * 158;
  const yBottom = yDeck + HULL.height * 158;
  const boxes = Array.from({ length: 4 }, (_, i) => {
    const onboard = i < s.cargo, x = onboard ? 204 + i * 57 : 558 + (i - s.cargo) % 2 * 64, y = onboard ? yDeck - 44 : 282 + Math.floor((i - s.cargo) / 2) * 47;
    const action = onboard ? 'cargo-unload' : 'cargo-load';
    return `<g data-gesture="${action}" class="cargo">${rect(x, y, 48, 36, onboard ? 'solid-main' : 'solid-light', 5)}${text(x + 24, y + 24, '260', 'caption')}</g>`;
  }).join('');
  return rect(54, surface, 485, 132, 'water') + line(54, surface, 539, surface, 'waterline')
    + path(`M146 ${yDeck}H478L433 ${yBottom}H179Z`, 'hull') + line(151, yDeck, 473, yDeck, 'outline')
    + line(99, surface, 498, surface, ui.highlight ? 'guide active-area' : 'guide')
    + rect(158, yDeck - 60, 315, 69, 'dropzone', 10).replace('class="dropzone"', 'class="dropzone" data-drop="ship"')
    + arrow(487, surface + 34, 487, surface - 30, 'up') + text(488, surface - 45, 'Fₐ', 'caption')
    + arrow(518, surface - 35, 518, surface + (q.floating ? 29 : 53), 'force') + text(518, surface + (q.floating ? 51 : 75), 'mg', 'caption')
    + bracket(105, surface, yBottom) + text(93, (surface + yBottom) / 2 + 5, 'd', 'measure', 'end')
    + text(609, 263, 'Грузы, кг', 'caption') + boxes
    + text(300, 372, !q.floating ? 'Борт уходит под воду' : ui.values ? `Осадка ${heightText(q.draft, 'м', 3)}` : 'Ватерлиния', 'measure');
}

function balloon(s, q, ui) {
  const r = 88 + (s.volume - 5) * 2.2;
  return `<ellipse cx="370" cy="150" rx="${r}" ry="104" class="envelope${ui.highlight ? ' active-area' : ''}"/>`
    + path('M305 230 351 281h38l46-51M352 280h36') + rect(336, 284, 68, 46, 'solid-main', 6)
    + arrow(194, 238, 194, 106, 'up') + text(178, 104, 'Fₐ', 'measure', 'end')
    + arrow(543, 89, 543, 180, 'force') + text(559, 143, 'P газа', 'caption', 'start')
    + arrow(543, 224, 543, 314, 'force') + text(559, 274, 'P обол. и груза', 'caption', 'start')
    + text(370, 152, `V = ${heightText(s.volume, 'м³')}`, 'measure')
    + text(WIDTH / 2, 369, ui.values ? `Равнодействующая ${heightText(Math.abs(q.net), 'Н')} ${q.net > 1e-8 ? 'вверх' : q.net < -1e-8 ? 'вниз' : '· равновесие'}` : 'Сравни силы вверх и вниз', 'measure');
}

const gasBottom = 324;
const gasTop = v => gasBottom - (84 + v * 27);
function gas(s, q, ui) {
  const y = gasTop(q.volume);
  return rect(211, y, 316, gasBottom - y, 'gasbox') + path('M211 23V324H527V23')
    + rect(208, y - 10, 322, 20, ui.highlight ? 'piston active-area' : 'piston', 5)
    + line(369, Math.max(8, y - 53), 369, y - 10, 'outline')
    + Array.from({ length: 31 }, () => dot(369, (gasBottom + y) / 2, 'particle', 4.4)).join('')
    + dot(211, y + (gasBottom - y) * 0.48, 'probe') + dot(527, y + (gasBottom - y) * 0.48, 'probe')
    + text(194, 171, ui.values ? `p = ${heightText(q.pressure, 'кПа')}` : 'Датчик p', 'measure', 'end')
    + text(547, 170, `T = ${heightText(q.temperature, 'К')}`, 'measure', 'start')
    + text(547, 206, `V = ${heightText(q.volume, 'л')}`, 'measure', 'start')
    + text(WIDTH / 2, 366, 'Каждая точка обозначает частицу газа', 'caption');
}

function aquarium(s, q, ui) {
  const y0 = 91, bottom = 294, y = y0 + (bottom - y0) * s.sensor / 100, x = 175 + s.sensor * 3.55;
  const arrows = [0.15, 0.32, 0.49, 0.66, 0.83, 0.97].map((part, i) => {
    const mark = y0 + (bottom - y0) * part;
    return arrow(533, mark, 533 + 88 * part, mark, 'press') + (i < 5 ? arrow(190 + i * 73, bottom + 6, 190 + i * 73, bottom + 55, 'press') : '');
  }).join('');
  return rect(156, y0, 376, bottom - y0, 'water') + path(`M156 55V${bottom}H532V55`, ui.highlight ? 'outline active-area' : 'outline')
    + line(156, y0, 532, y0, 'waterline') + arrows
    + dot(532, y, 'probe') + hotspot('wall-sensor', 532, y) + dot(x, bottom, 'probe') + hotspot('bottom-sensor', x, bottom)
    + text(510, y - 12, 'B', 'measure', 'end') + text(x, bottom - 13, 'A', 'measure')
    + text(335, 379, ui.values ? `Дно A ${format(q.bottomP, 2)} кПа · стенка B ${format(q.wallPointP, 2)} кПа` : 'Сравни длину стрелок на дне и стенке', 'caption')
    + bracket(109, y0, bottom) + text(94, 195, 'h', 'measure', 'end');
}

const throat = s => 46 * Math.sqrt(s.small / s.large);
function pipe(s, q, ui) {
  const half = throat(s), mid = 206, low = mid - half, high = mid + half;
  const manometer = (x, y, p) => {
    const h = clamp(p / 100, 0, 1) * 70;
    return path(`M${x} ${y}V73`, 'outline') + line(x, 73 + (70 - h), x, y, 'pipe-indicator') + (ui.values ? text(x, 54, heightText(p, 'кПа'), 'measure') : '');
  };
  return path(`M70 160H259L429 ${low}H668V${high}H429L259 252H70Z`, 'water')
    + path(`M70 160H259L429 ${low}H668M70 252H259L429 ${high}H668`, ui.highlight ? 'outline active-area' : 'outline')
    + manometer(186, 160, q.p1) + manometer(552, low, q.p2)
    + dot(186, 160, 'probe') + dot(552, low, 'probe')
    + text(185, 140, 'A', 'caption') + text(552, low - 15, 'B', 'caption')
    + Array.from({ length: 26 }, () => dot(83, mid, 'flow-particle', 3.8)).join('')
    + (ui.values ? text(183, 307, `v₁ = ${heightText(q.speed1, 'м/с')}`, 'measure') + text(550, 307, `v₂ = ${heightText(q.speed2, 'м/с')}`, 'measure') : '')
    + text(WIDTH / 2, 370, 'Установившийся горизонтальный поток', 'caption');
}

const diagrams = { box, vessels, press, oil, barometer, manometer, dynamometer, block, ship, balloon, isothermal: gas, isochoric: gas, isobaric: gas, aquarium, pipe };

export function draw(svg, id, params, result, ui) {
  svg.innerHTML = defs + diagrams[id](params, result, ui);
  animate(svg, id, params, result, 0);
}

const bounce = (x, size) => size - Math.abs(((x % (2 * size)) + 2 * size) % (2 * size) - size);
const seed = i => ((i * 1933 + 571) % 2789) / 2789;

export function animate(svg, id, s, q, seconds) {
  if (id.startsWith('iso')) {
    const y = gasTop(q.volume) + 10, h = gasBottom - y - 7;
    const speed = 42 * Math.sqrt(q.temperature / 300);
    svg.querySelectorAll('.particle').forEach((el, i) => {
      const x = bounce(i * 83.1 + (0.25 + seed(i + 11)) * seconds * speed, 302);
      const z = bounce(i * 47.8 + (0.19 + seed(i * 2 + 7)) * seconds * speed * (i % 3 ? 1 : -1), h);
      el.setAttribute('cx', 218 + x); el.setAttribute('cy', y + z);
      el.classList.toggle('impact', x < 5 || x > 297 || z < 5 || z > h - 5);
    });
  } else if (id === 'pipe') {
    const span1 = 189, span2 = 410, a = span1 / q.speed1, b = span2 / q.speed2;
    svg.querySelectorAll('.flow-particle').forEach((el, i, all) => {
      const progress = (seconds * 44 + (a + b) * i / all.length) % (a + b);
      const x = 70 + (progress < a ? progress * q.speed1 : span1 + (progress - a) * q.speed2);
      const half = 46 + (throat(s) - 46) * clamp((x - 259) / 170, 0, 1);
      el.setAttribute('cx', x); el.setAttribute('cy', 206 + (seed(i) * 1.9 - 0.95) * half);
    });
  }
}
