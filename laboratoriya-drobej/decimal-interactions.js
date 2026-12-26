import { places, frac, notation, equalDecimal, equalFraction, shiftedDigits, showShift } from './decimal-model.js';

export function el(tag, name, text) {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(text, fn, options = {}) {
  const node = el('button', options.kind ?? 'dc-quiet', text);
  node.type = options.submit ? 'submit' : 'button';
  if (fn) node.addEventListener('click', fn);
  if (options.pressed !== undefined) node.setAttribute('aria-pressed', options.pressed);
  if (options.disabled) node.disabled = true;
  return node;
}

function html(tag, name, contents) {
  const node = el(tag, name);
  node.innerHTML = contents;
  return node;
}

function paragraph(ctx, value) { ctx.work.append(el('p', 'dc-instruction', value)); }
function positive(text) { return Number.isInteger(Number(text)) && Number(text) > 0; }
function mark(ctx, node, condition = true) { if (ctx.level >= 2 && condition) node.classList.add('dc-emphasis'); return node; }

export function installDrag(root, dropped) {
  let pointer, ignoreClick = false;
  root.addEventListener('pointerdown', event => {
    const source = event.target.closest('[data-drag]');
    if (!source || source.disabled || event.button !== 0) return;
    pointer = { id: event.pointerId, value: source.dataset.drag, label: source.dataset.ghost ?? source.textContent, x: event.clientX, y: event.clientY };
  });
  root.addEventListener('click', event => {
    if (!ignoreClick) return;
    event.preventDefault(); event.stopImmediatePropagation();
  }, true);
  window.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    if (!pointer.ghost && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) >= 7) {
      pointer.ghost = el('div', 'dc-drag-ghost', pointer.label);
      document.body.append(pointer.ghost);
      root.setPointerCapture(event.pointerId);
    }
    if (pointer.ghost) {
      pointer.ghost.style.left = `${event.clientX}px`;
      pointer.ghost.style.top = `${event.clientY}px`;
    }
  });
  function finish(event, commit) {
    if (pointer?.id !== event.pointerId) return;
    const current = pointer;
    pointer = null;
    if (!current.ghost) return;
    current.ghost.remove();
    ignoreClick = true;
    setTimeout(() => { ignoreClick = false; }, 0);
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-drop]');
    if (commit && target && root.contains(target)) dropped(current.value, target.dataset.drop);
  }
  window.addEventListener('pointerup', event => finish(event, true));
  window.addEventListener('pointercancel', event => finish(event, false));
}

export function form(ctx, fields, onSubmit, options = {}) {
  const panel = el('form', 'dc-form'), row = el('div', options.fraction ? 'dc-fraction-fields' : 'dc-fields');
  panel.noValidate = true;
  ctx.mem.inputs ??= {};
  const prefix = options.prefix ?? 'value';
  const inputs = fields.map(({ label }, i) => {
    const wrap = el('label', '', label), input = el('input');
    input.autocomplete = 'off'; input.inputMode = options.fraction ? 'numeric' : 'decimal'; input.maxLength = 28;
    input.value = ctx.mem.inputs[`${prefix}${i}`] ?? '';
    input.readOnly = ctx.done;
    input.oninput = () => { ctx.mem.inputs[`${prefix}${i}`] = input.value; wrap.removeAttribute('data-error'); ctx.save(); };
    wrap.append(input); row.append(wrap);
    return { input, wrap };
  });
  panel.append(row, button(options.caption ?? 'Проверить', null, { kind: 'dc-primary', submit: true, disabled: ctx.done }));
  panel.onsubmit = event => {
    event.preventDefault();
    if (!ctx.done) {
      inputs.forEach(item => item.wrap.removeAttribute('data-error'));
      const bad = onSubmit(inputs.map(({ input }) => input.value));
      if (Number.isInteger(bad) && inputs[bad]) {
        inputs[bad].wrap.dataset.error = 'true'; inputs[bad].input.focus();
      }
    }
  };
  ctx.work.append(panel);
}

function digitsTable(labels, rows, { makeCell, sign = '', result, highlighted = -1 } = {}) {
  const table = el('table', 'dc-table');
  const head = table.createTHead().insertRow();
  head.append(el('th', 'dc-sign', ''));
  labels.forEach((name, i) => {
    if (i === 1) head.append(el('th', 'dc-comma', ''));
    const cell = el('th', i === highlighted ? 'dc-emphasis' : '', name);
    cell.scope = 'col'; head.append(cell);
  });
  const body = table.createTBody();
  rows.forEach((row, r) => {
    const line = body.insertRow();
    line.className = r === 2 ? 'dc-result-row' : '';
    line.append(el('td', 'dc-sign', r === 1 ? sign : r === 2 ? '=' : ''));
    row.forEach((digit, c) => {
      if (c === 1) line.append(el('td', 'dc-comma', ','));
      const cell = el('td', c === highlighted ? 'dc-lit-cell' : '');
      if (makeCell && r < 2) cell.append(makeCell(r, c, digit));
      else cell.textContent = digit ?? '·';
      line.append(cell);
    });
  });
  if (result) table.dataset.total = result;
  return table;
}

function slotBoard(ctx, rows, labels, accept, options = {}) {
  const values = ctx.mem.slots ??= {};
  const get = (r, c) => values[`${r}-${c}`];
  const selected = ctx.mem.digit;
  const placeDigit = (token, r, c) => {
    if (ctx.done || !/^\d$/.test(token) || rows[r]?.[c] == null) return;
    const result = accept(token, r, c);
    if (result) { ctx.warn(result); return; }
    values[`${r}-${c}`] = token;
    ctx.mem.digit = null;
    ctx.refresh();
  };
  const table = digitsTable(labels, rows, {
    sign: options.sign,
    highlighted: ctx.level >= 2 ? options.focus ?? 1 : -1,
    makeCell(r, c, expected) {
      if (expected === null) return el('span', 'dc-empty', '—');
      const slot = button(get(r, c) ?? '□', () => {
        if (ctx.mem.digit != null) placeDigit(ctx.mem.digit, r, c);
        else if (get(r, c) != null) { delete values[`${r}-${c}`]; ctx.refresh(); }
        else ctx.warn('Выбери цифру ниже, затем нажми на разряд. Цифру можно и перетащить.');
      }, { kind: 'dc-slot', disabled: ctx.done, pressed: get(r, c) !== undefined });
      slot.dataset.drop = `digit:${r}:${c}`;
      slot.setAttribute('aria-label', `${rows.length > 1 ? (r === 0 ? 'Первое число, ' : 'Второе число, ') : ''}${labels[c]}${get(r, c) == null ? '' : ', ' + get(r, c)}`);
      return slot;
    }
  });
  ctx.model.append(table);
  const palette = el('div', 'dc-palette');
  for (let digit = 0; digit < 10; digit++) {
    const token = button(String(digit), () => {
      ctx.mem.digit = String(digit); ctx.refresh();
    }, { kind: 'dc-token', pressed: selected === String(digit), disabled: ctx.done });
    token.dataset.drag = String(digit);
    token.setAttribute('aria-label', `Цифра ${digit}`);
    palette.append(token);
  }
  ctx.model.append(palette);
  ctx.drop = (token, target) => {
    const [, r, c] = /^digit:(\d+):(\d+)$/.exec(target) ?? [];
    if (r !== undefined) placeDigit(token, Number(r), Number(c));
  };
  return () => rows.every((row, r) => row.every((digit, c) => digit === null || equalDecimal(get(r, c) ?? '', digit)));
}

function grid({ cols = 10, rows = 10, selected = () => false, onPick, emphasis = () => false, label = 'Квадрат из ста клеток' }) {
  const board = el('div', 'dc-grid');
  board.style.setProperty('--cols', cols);
  board.setAttribute('role', 'group'); board.setAttribute('aria-label', label);
  for (let i = 0; i < cols * rows; i++) {
    const col = i % cols, row = Math.floor(i / cols), active = selected(col, row);
    const className = `dc-cell${active ? ' painted' : ''}${emphasis(col, row) ? ' guide-cell' : ''}`;
    const cell = onPick ? button('', () => onPick(col, row), { kind: className, pressed: active }) : el('span', className);
    if (onPick) {
      cell.setAttribute('aria-label', `Ряд ${row + 1}, столбец ${col + 1}`);
      cell.tabIndex = i === 0 ? 0 : -1;
      cell.addEventListener('keydown', event => {
        const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols };
        const offset = offsets[event.key];
        if (offset === undefined) return;
        event.preventDefault(); board.children[Math.min(cols * rows - 1, Math.max(0, i + offset))].focus();
      });
    }
    board.append(cell);
  }
  return board;
}

function staticDigits(ctx, digits, highlight = 1) {
  ctx.model.append(digitsTable(places.slice(0, digits.length), [digits], { highlighted: ctx.level >= 2 ? highlight : -1 }));
}

function choice(ctx) {
  const data = ctx.data;
  if (data.digits) staticDigits(ctx, data.digits, 2);
  ctx.hints(data.hint, 'Подсвечен разряд, который помогает прочитать число.', 'Считай места от запятой вправо. Первое — десятые, второе — сотые.');
  const options = el('div', 'dc-options');
  data.choices.forEach((option, i) => options.append(button(option, () => {
    if (i === data.correct) { ctx.mem.choice = i; ctx.finish(); }
    else ctx.warn('Начни от запятой и посчитай места до последней ненулевой цифры.');
  }, { kind: 'dc-option', pressed: ctx.mem.choice === i, disabled: ctx.done })));
  ctx.work.append(options);
}

function numbers(ctx) {
  if (ctx.data.digits) staticDigits(ctx, ctx.data.digits, 1);
  ctx.hints(ctx.data.hint ?? 'Какая величина известна и что с ней нужно сделать?', 'На модели выделена граница целой и дробной частей.', 'Прочитай цифры слева от запятой. Для дробной части сохрани цифры справа и поставь перед запятой ноль.');
  form(ctx, ctx.data.fields, values => {
    const wrong = ctx.data.fields.findIndex((field, i) => !equalDecimal(values[i], field.answer));
    if (wrong >= 0) { ctx.warn('Проверь, какую часть числа просит записать это поле.'); return wrong; }
    ctx.finish();
  });
}

function place(ctx) {
  const data = ctx.data;
  const sheets = el('div', 'dc-sheets');
  for (let i = 0; i < data.plates; i++) sheets.append(grid({ selected: () => true }));
  sheets.append(grid({ selected: (c, r) => r * 10 + c < data.cells, emphasis: (c, r) => ctx.level >= 2 && r * 10 + c < data.cells }));
  ctx.model.append(sheets);
  ctx.hints('Сколько целых квадратов? Сколько отдельных клеток?', 'Подсвечены сотые в неполном квадрате и их разряд.', 'Первую цифру ставим в столбец «Целые». Для пустого разряда десятых бери ноль.');
  const ready = slotBoard(ctx, [data.digits], places.slice(0, data.digits.length), (token, r, c) => Number(token) === data.digits[c] ? '' : 'Сверь отдельно целые квадраты, полные столбцы и оставшиеся клетки.');
  ctx.work.append(button('Проверить запись', () => ready() ? ctx.finish() : ctx.warn('Заполни все пустые разряды.'), { kind: 'dc-primary', disabled: ctx.done }));
}

function shade(ctx) {
  const data = ctx.data, unit = data.unit;
  const selected = ctx.mem.paint ??= [];
  const zoom = unit === 'thousandth';
  const tenth = unit === 'tenth';
  const key = (c, r) => tenth ? c : r * 10 + c;
  const added = ctx.mem.painted === true;
  const update = id => {
    const at = selected.indexOf(id);
    if (at < 0) selected.push(id); else selected.splice(at, 1);
    ctx.refresh();
  };
  ctx.hints(zoom ? 'Что получится, если одну сотую разделить на десять частей?' : tenth ? 'Сколько клеток составляет одну десятую квадрата?' : 'Какая часть всего квадрата приходится на одну клетку?', zoom ? 'Подсвечена одна сотая. Её десять частей показаны крупнее.' : 'На сетке выделена первая нужная доля.', zoom ? 'Закрась первую маленькую часть увеличенной сотой. Остальные части отметь самостоятельно.' : tenth ? 'Нажми на любую клетку первого столбца. Закрасится одна десятая.' : 'Закрась первую клетку. Она соответствует одной сотой.');
  const group = el('div', 'dc-model-subgroup');
  const board = zoom ? grid({ selected: (c, r) => c === 0 && r === 0, emphasis: (c, r) => c === 0 && r === 0 }) : grid({ selected: (c, r) => selected.includes(key(c, r)), onPick: added || ctx.done ? null : (c, r) => update(key(c, r)), emphasis: (c, r) => ctx.level >= 2 && c === 0 && (tenth || r === 0) });
  group.append(board);
  if (zoom) {
    if (!ctx.mem.zoom) {
      ctx.model.append(group);
      ctx.work.append(button('Увеличить одну сотую', () => { ctx.mem.zoom = true; ctx.refresh(); }, { kind: 'dc-primary' }));
      return;
    }
    group.append(el('p', 'dc-small', 'Одна сотая крупным планом'));
    group.append(grid({ rows: 1, label: 'Десять частей одной сотой', selected: c => selected.includes(c), onPick: added || ctx.done ? null : c => update(c), emphasis: c => ctx.level >= 2 && c === 0 }));
  }
  group.append(el('p', 'dc-small', zoom ? `Частей увеличенной сотой закрашено ${selected.length} из 10` : `Закрашено ${selected.length * (tenth ? 10 : 1)} клеток из 100`));
  ctx.model.append(group);
  if (!added) {
    const nearby = el('div', 'dc-actions');
    nearby.append(button('Закрасить ещё одну долю', () => {
      const cursor = Array.from({ length: tenth || zoom ? 10 : 100 }, (_, i) => i).find(i => !selected.includes(i));
      if (cursor !== undefined) update(cursor);
    }), button('Убрать одну долю', () => { selected.pop(); ctx.refresh(); }, { disabled: !selected.length }));
    ctx.work.append(nearby, button('Проверить закраску', () => {
      if (selected.length !== data.count) { ctx.warn(selected.length > data.count ? 'Закрашено больше долей, чем нужно. Убери лишние.' : 'Посчитай доли. Закрась ещё столько, сколько не хватает.'); return; }
      ctx.mem.painted = true;
      ctx.refresh('Закраска готова. Теперь собери запись в таблице.');
    }, { kind: 'dc-primary' }));
  } else {
    ctx.hints('Какой разряд обозначает закрашенную долю?', 'Закрашенная доля и её разряд отмечены.', `Поставь ${data.count} в столбец «${places.at(data.digits.length - 1)}». Остальные разряды заполни самостоятельно.`);
    const ready = slotBoard(ctx, [data.digits], places.slice(0, data.digits.length), (token, _, c) => Number(token) === data.digits[c] ? '' : 'Посмотри, какие доли закрашены. Десятые, сотые и тысячные занимают разные столбцы.', { focus: data.digits.length - 1 });
    ctx.work.append(button('Проверить запись', () => ready() ? ctx.finish() : ctx.warn('Заполни все разряды, в том числе разряды без закрашенных долей.'), { kind: 'dc-primary', disabled: ctx.done }));
  }
}

function equal(ctx) {
  ctx.mem.halves ??= [false, false];
  const second = ctx.mem.second === true;
  ctx.model.append(grid({ selected: col => col < 5, emphasis: col => ctx.level >= 2 && col < 5 }));
  ctx.model.append(el('p', 'dc-big-value', second ? '0,50' : '0,5'));
  ctx.hints('Изменилась ли закрашенная область, если добавить ноль справа после запятой?', 'Подсвечена одна и та же закрашенная область из 50 клеток.', 'Переключись с 0,5 на 0,50 и ещё раз посчитай столбцы.');
  const switches = el('div', 'dc-actions');
  [false, true].forEach((value, i) => switches.append(button(value ? 'Показать 0,50' : 'Показать 0,5', () => {
    ctx.mem.second = value; ctx.mem.halves[i] = true; ctx.refresh();
  }, { pressed: value === second })));
  ctx.work.append(switches, button('Закрашена та же часть', () => {
    if (!ctx.mem.halves[0] || !ctx.mem.halves[1]) { ctx.warn('Переключи обе записи и сравни сетку.'); return; }
    ctx.finish();
  }, { kind: 'dc-primary', disabled: ctx.done }));
}

function compare(ctx) {
  const visible = Boolean(ctx.mem.line);
  ctx.model.append(digitsTable(places.slice(0, 3), [[0, 8, 0], [0, 7, 5]], { highlighted: ctx.level >= 2 ? 1 : -1 }));
  const plot = Array.from({ length: 11 }, (_, i) => `<line x1="${30 + 54 * i}" y1="51" x2="${30 + 54 * i}" y2="66"/>`).join('');
  if (visible) ctx.model.append(html('div', 'dc-number-line', `<svg viewBox="0 0 600 115" role="img" aria-label="Числовая прямая от нуля до единицы. 0,8 правее 0,75."><line x1="30" y1="58" x2="570" y2="58"/>${plot}<text x="30" y="94">0</text><text x="570" y="94">1</text><circle cx="435" cy="58" r="7"/><text x="435" y="35">0,75</text><circle cx="462" cy="58" r="7" class="dc-point-other"/><text x="477" y="97">0,8</text></svg>`));
  ctx.hints('Сколько десятых в каждом числе?', 'Выделен первый разряд после запятой.', 'Запиши 0,8 как 0,80 и сравни 80 сотых с 75 сотыми.');
  ctx.work.append(button(visible ? 'Скрыть числовую прямую' : 'Показать числовую прямую', () => { ctx.mem.line = !visible; ctx.refresh(); }, { pressed: visible }));
  const operators = el('div', 'dc-actions');
  for (const sign of ['<', '=', '>']) operators.append(button(sign, () => {
    ctx.mem.sign = sign;
    if (sign === '>') ctx.finish();
    else ctx.warn('Начни сравнение с десятых. На прямой большее число расположено правее.');
  }, { kind: 'dc-option', pressed: ctx.mem.sign === sign, disabled: ctx.done }));
  ctx.work.append(operators);
}

function quarters(ctx) {
  const selected = ctx.mem.parts ??= [];
  const board = el('div', 'dc-quarters');
  for (let i = 0; i < 4; i++) {
    const tile = button('', () => {
      const at = selected.indexOf(i);
      if (at >= 0) selected.splice(at, 1); else selected.push(i);
      ctx.refresh();
    }, { kind: 'dc-quarter', pressed: selected.includes(i), disabled: ctx.done || ctx.mem.quarters });
    tile.setAttribute('aria-label', `Четверть ${i + 1}`);
    for (let j = 0; j < 25; j++) tile.append(el('span'));
    mark(ctx, tile, i === 0); board.append(tile);
  }
  ctx.model.append(board, el('p', 'dc-small', `${selected.length} четверти · ${selected.length * 25} клеток из 100`));
  return selected;
}

function convert(ctx) {
  const { n, d, target, answer, quarters: demo } = ctx.data;
  if (demo) {
    const selected = quarters(ctx);
    if (!ctx.mem.quarters) {
      ctx.hints('Сколько из четырёх равных частей нужно взять?', 'Выделена одна четверть. В ней 25 клеток.', 'Закрась первую четверть. Затем докрась остальные нужные части.');
      ctx.work.append(button('Проверить четверти', () => {
        if (selected.length !== n) { ctx.warn('Возьми три четверти из четырёх.'); return; }
        ctx.mem.quarters = true; ctx.refresh('Закрашено 75 клеток из 100.');
      }, { kind: 'dc-primary' }));
      return;
    }
  }
  const equation = html('p', 'dc-equation', `${frac(n, d)} = ${ctx.mem.factor ? `${frac(`${n} · ${ctx.mem.factor}`, `${d} · ${ctx.mem.factor}`)} = ${frac(n * ctx.mem.factor, target)}` : frac('?', target)}`);
  ctx.model.append(mark(ctx, equation));
  if (!ctx.mem.factor) {
    ctx.hints(`На что умножить ${d}, чтобы получилось ${target}?`, 'Выделены исходная дробь и новый знаменатель.', `Запиши ${d} · □ = ${target}. Тот же множитель понадобится в числителе.`);
    form(ctx, [{ label: 'Общий множитель' }], ([input]) => {
      if (!equalDecimal(input, target / d)) { ctx.warn(`Проверь, получится ли ${target} после умножения ${d} на это число.`); return 0; }
      ctx.mem.factor = target / d; ctx.refresh('Умножили обе части дроби на одно и то же число.');
    }, { prefix: 'factor' });
  } else {
    ctx.hints('Какой разряд обозначает новый знаменатель?', 'Рядом со знаменателем показано точное число долей.', `Сначала запиши целую часть, затем посчитай ${String(target).length - 1} места после запятой.`);
    form(ctx, [{ label: 'Десятичная дробь' }], ([input]) => {
      if (!equalDecimal(input, answer)) { ctx.warn(`Знаменатель ${target} задаёт число мест после запятой. Проверь разряды.`); return 0; }
      ctx.finish();
    }, { prefix: 'decimal' });
  }
}

function reverse(ctx) {
  const data = ctx.data, reduced = ctx.mem.base === true;
  const d = data.value.split(',')[1].length;
  ctx.model.append(mark(ctx, html('p', 'dc-equation', `${notation(data.value)} = ${reduced ? `${frac(data.n, data.d)} = ${frac('?', '?')}` : frac('?', '?')}`)));
  paragraph(ctx, reduced ? 'Сократи числитель и знаменатель на общий делитель.' : 'Запиши числитель и знаменатель.');
  if (reduced) ctx.hints('Какое число больше единицы делит и 48, и 100?', 'Подсвечена запись с сотыми.', 'Раздели сначала 48 на 4. То же действие выполни со знаменателем.');
  else ctx.hints('Сколько знаков стоит после запятой?', 'Подсвечено исходное число, от него зависит знаменатель.', `Отдели ${d} места после запятой. Это доли единицы со знаменателем ${data.d}.`);
  form(ctx, [{ label: 'Числитель' }, { label: 'Знаменатель' }], ([n, d]) => {
    if (!positive(d)) { ctx.warn('В знаменателе запиши целое положительное число.'); return 1; }
    if (reduced && (!equalDecimal(n, data.simplest[0]) || !equalDecimal(d, data.simplest[1]))) {
      ctx.warn('Нужна сокращённая дробь. Проверь общий делитель числителя и знаменателя.'); return 0;
    }
    if (!reduced && !equalFraction(n, d, data.n, data.d)) { ctx.warn('Проверь, какую долю целого задают числитель и знаменатель.'); return 1; }
    if (data.reduce && !reduced) {
      if (!equalDecimal(n, data.n) || !equalDecimal(d, data.d)) { ctx.warn('Сначала запиши дробь в сотых. Следующий шаг — сокращение.'); return 1; }
      ctx.mem.base = true; ctx.refresh('Запись в сотых готова. Теперь сократи дробь.');
    } else ctx.finish();
  }, { fraction: true, prefix: reduced ? 'reduced' : 'fraction' });
}

function groupsBoard(ctx, limits, total, unit, onDone) {
  const counts = ctx.mem.groups ??= limits.map(() => 0);
  const remaining = () => total - counts.reduce((sum, n) => sum + n, 0);
  const touchRack = (at, amount = 1) => {
    if (ctx.done || remaining() <= 0) return;
    if (counts[at] >= limits[at]) { ctx.warn('Эта группа уже заполнена. Выбери следующую.'); return; }
    counts[at] += Math.min(amount, remaining(), limits[at] - counts[at]);
    onDone(remaining(), counts);
    ctx.refresh();
  };
  const rack = el('div', 'dc-racks');
  for (const [i, cap] of limits.entries()) {
    const b = button('', () => touchRack(i), { kind: 'dc-rack', disabled: ctx.done });
    b.style.setProperty('--count', cap);
    b.dataset.drop = `rack:${i}`;
    b.setAttribute('aria-label', `Группа ${i + 1}, частей ${counts[i]} из ${cap}`);
    for (let k = 0; k < cap; k++) b.append(el('i', k < counts[i] ? 'filled' : ''));
    rack.append(mark(ctx, b, counts[i] < cap && i === counts.findIndex((v, j) => v < limits[j])));
  }
  ctx.model.append(rack);
  if (!remaining()) return remaining;
  const source = button(`Осталось ${remaining()} · ${unit}`, () => {
    const index = counts.findIndex((n, i) => n < limits[i]);
    if (index >= 0) touchRack(index);
  }, { kind: 'dc-token', disabled: ctx.done });
  source.dataset.drag = 'part'; source.dataset.ghost = unit;
  ctx.model.append(source);
  ctx.drop = (token, target) => {
    const at = /^rack:(\d+)$/.exec(target)?.[1];
    if (token === 'part' && at !== undefined) touchRack(Number(at));
  };
  ctx.work.append(button('Заполнить следующую группу', () => {
    const index = counts.findIndex((n, i) => n < limits[i]);
    if (index >= 0) touchRack(index, limits[index]);
  }));
  return remaining;
}

function tiles(ctx) {
  const data = ctx.data;
  const capacity = Array(data.full + 1).fill(data.n);
  paragraph(ctx, 'Нажимай на плитки или переноси доли из запаса. Целая плитка заполнена до края.');
  ctx.hints('Сколько долей помещается в одну целую плитку?', 'Подсвечена плитка, которую можно достроить.', `Заполни одну плитку из ${data.n} долей. Затем продолжай собирать целые.`);
  const remaining = groupsBoard(ctx, capacity, data.total, data.n === 5 ? 'пятые' : 'четверти', () => {});
  if (remaining()) return;
  const counts = ctx.mem.groups;
  const complete = counts.filter(n => n === data.n).length;
  if (complete !== data.full) {
    paragraph(ctx, 'Собери как можно больше полных плиток. Можно пересобрать их по порядку.');
    ctx.work.append(button('Вернуть доли в запас', () => { ctx.mem.groups.fill(0); ctx.refresh(); }, { kind: 'dc-primary' }));
    return;
  }
  if (!ctx.mem.counted) {
    ctx.hints('Где на рисунке полностью заполненные плитки?', 'Полные плитки и оставшиеся части можно посчитать на модели.', `Число долей в целой плитке равно ${data.n}. Число целых и остаток запиши по рисунку.`);
    form(ctx, [{ label: 'Сколько целых?' }, { label: 'Сколько долей осталось?' }], ([whole, left]) => {
      if (!equalDecimal(whole, data.full)) { ctx.warn('Считай только полностью заполненные плитки.'); return 0; }
      if (!equalDecimal(left, data.left)) { ctx.warn('Посчитай доли за пределами полных плиток.'); return 1; }
      ctx.mem.counted = true; ctx.refresh('Частное показывает целые, остаток — доли после последней целой плитки.');
    }, { prefix: 'pieces' });
    return;
  }
  ctx.model.append(html('p', 'dc-equation', notation(`${data.total} = ${data.n} · ${data.full} + ${data.left}`)), html('p', 'dc-equation', `${frac(data.total, data.n)} = ${data.full}${frac(data.left, data.n)}`));
  if (data.reverse && !ctx.mem.composed) {
    ctx.hints('Сколько долей в полных плитках вместе?', 'Выделена связь целых плиток и оставшихся частей.', `В полных плитках ${data.n} · ${data.full} долей. Прибавь остаток и запиши числитель.`);
    paragraph(ctx, 'Собери исходную неправильную дробь.');
    form(ctx, [{ label: 'Числитель' }, { label: 'Знаменатель' }], ([n, d]) => {
      if (!equalDecimal(n, data.total)) { ctx.warn('Умножь число целых на число долей в одной плитке. Прибавь остаток.'); return 0; }
      if (!equalDecimal(d, data.n)) { ctx.warn('Знаменатель показывает, на сколько равных долей разделена одна плитка.'); return 1; }
      ctx.mem.composed = true; ctx.refresh('Исходная дробь собрана.');
    }, { prefix: 'recompose', fraction: true });
  } else {
    ctx.hints('Как записать доли после целой части?', 'Целое и оставшиеся равные части показаны в записи.', `Оставь целую часть ${data.full}. Дробную часть переведи в десятые или сотые.`);
    form(ctx, [{ label: 'Десятичное число' }], ([raw]) => {
      if (!equalDecimal(raw, data.answer)) { ctx.warn('Сохрани число целых. Приведи оставшуюся дробь к знаменателю 10 или 100.'); return 0; }
      ctx.finish();
    }, { prefix: 'decimal' });
  }
}

function counters(ctx, values, names) {
  const tray = el('div', 'dc-counters');
  values.forEach((amount, i) => {
    const item = el('div', 'dc-counter');
    item.append(el('b', '', `${names[i]} ${amount}`));
    const marks = el('div', 'dc-bits');
    for (let j = 0; j < amount; j++) marks.append(el('i', 'bit-' + i));
    item.append(marks); tray.append(item);
  });
  ctx.model.append(tray);
}

function column(ctx) {
  const { plan, a, b, op, note } = ctx.data;
  const advance = why => { ctx.mem.stage = pos + 1; ctx.refresh(why); };
  const pos = ctx.mem.stage ?? 0;
  const step = plan.actions[pos];
  const title = col => plan.columns[col].toLowerCase();
  if (step.kind === 'align') {
    ctx.hints('Что стоит сразу справа от запятой в каждом числе?', 'Подсвечен столбец десятых. Запятые стоят на одной линии.', 'Сначала поставь целые под целыми. Теперь найди место каждой цифры справа от запятой.');
    if (note) paragraph(ctx, note);
    const ready = slotBoard(ctx, plan.given, plan.columns, (token, r, c) => Number(token) === plan.given[r][c] ? '' : note && token === '7' && r === 1 ? 'Поставь семёрку в разряд десятых. В записи 0,7 одна цифра после запятой.' : 'Поставь сотые под сотыми. Посмотри, где окажутся запятые.', { sign: op });
    ctx.work.append(button('Проверить столбик', () => ready() ? advance('Целые под целыми, десятые под десятыми, сотые под сотыми.') : ctx.warn('Заполни все клетки, соответствующие исходным цифрам. Пустое место справа пока оставь.'), { kind: 'dc-primary' }));
    return;
  }

  ctx.model.append(digitsTable(plan.columns, [...step.rows, step.result], { sign: op, highlighted: ctx.level >= 2 ? step.col ?? 1 : -1 }));
  if (step.carries.some(Boolean)) ctx.model.append(el('p', 'dc-small', `После обмена +1 в разряде «${title(step.carries.findIndex(Boolean))}».`));
  switch (step.kind) {
    case 'pad': {
      paragraph(ctx, `У числа ${step.row ? b : a} пустой разряд «${title(step.col)}».`);
      ctx.hints('Меняется ли величина числа при дописывании нуля справа после запятой?', 'Выделен пустой разряд.', 'Поставь ноль в свободную клетку справа.');
      ctx.work.append(button('Дописать ноль', () => advance('Ноль в конце десятичной записи сохраняет её значение.'), { kind: 'dc-primary' }));
      break;
    }
    case 'borrow': {
      counters(ctx, step.rows[0], plan.columns);
      paragraph(ctx, `В разряде «${title(step.col)}» нужны дополнительные доли. Выбери, что обменять.`);
      ctx.hints('В каком разряде не хватает долей? Что можно обменять на доли этого разряда?', 'Выделен разряд, который должен получить десять долей.', `Возьми одну долю из разряда «${title(step.from)}». Проверь, сколько долей станет в следующем разряде.`);
      const choices = el('div', 'dc-options');
      const pool = [0, ...plan.columns.slice(1).map((_, i) => i + 1)].slice(0, -1);
      pool.forEach(i => choices.append(button(i === 0 ? 'Обменять одну целую на десять десятых' : 'Обменять одну десятую на десять сотых', () => {
        if (i !== step.from) { ctx.warn('Посмотри, в каком старшем разряде есть доля для следующего обмена.'); return; }
        advance(step.why);
      }, { kind: 'dc-option' })));
      ctx.work.append(choices);
      break;
    }
    case 'compute': {
      counters(ctx, step.rows[0], plan.columns);
      paragraph(ctx, `Вычисли в разряде «${title(step.col)}».`);
      ctx.model.append(html('p', 'dc-equation', notation(step.expression + ' = ?')));
      ctx.hints('Какие две цифры или количества стоят в одном столбце?', 'Выделен текущий разряд.', `В этом разряде выполняем ${step.expression}. Запиши значение.`);
      form(ctx, [{ label: 'Результат в разряде' }], ([raw]) => {
        if (!equalDecimal(raw, step.expected)) {
          ctx.warn(step.col === 1 && op === '+' && step.expected >= 10 ? 'Сложи все десятые. Сначала запиши их общее количество.' : 'Вычисляй в выделенном столбце. Учитывай обмен, если он уже выполнен.'); return 0;
        }
        advance(step.why);
      }, { prefix: 'compute' + pos });
      break;
    }
    case 'carry': {
      counters(ctx, plan.columns.map((_, i) => i === step.col ? step.amount : 0), plan.columns);
      paragraph(ctx, `Получилось ${step.amount} долей в разряде «${title(step.col)}». Обменяй десять.`);
      ctx.hints('Сколько долей одного разряда образуют одну долю старшего?', 'На модели показано количество долей перед обменом.', `Замени группу из десяти на одну долю разряда «${title(step.col - 1)}».`);
      ctx.work.append(button(step.col === 1 ? 'Обменять десять десятых на одну целую' : 'Обменять десять сотых на одну десятую', () => advance(step.why), { kind: 'dc-primary' }));
      break;
    }
    case 'total': {
      ctx.hints('Где должна стоять запятая в ответе?', 'В итоговой строке цифры уже стоят по разрядам.', 'Запиши целую часть, поставь запятую на линии остальных запятых и допиши доли.');
      form(ctx, [{ label: 'Ответ' }], ([raw]) => {
        if (!equalDecimal(raw, step.expected)) { ctx.warn('Считай нижнюю строку таблицы. Запятая ответа стоит под другими запятыми.'); return 0; }
        ctx.finish();
      }, { prefix: 'columnTotal' });
    }
  }
}

function groups(ctx) {
  ctx.hints('Сколько десятых в каждой группе?', 'Подсвечена следующая группа, в которой должно быть четыре десятых.', 'Собери первую группу из четырёх десятых. Продолжай для остальных.');
  const remaining = groupsBoard(ctx, [4, 4, 4], 12, 'десятые', () => {});
  if (remaining()) return;
  if (ctx.mem.exchanged) {
    counters(ctx, [1, 2], ['Целые', 'Десятые']);
    ctx.model.append(el('p', 'dc-big-value', '1,2'));
  } else {
    counters(ctx, [12], ['Десятых всего']);
    ctx.hints('Сколько десятых составляют целую?', 'Выделены все 12 десятых.', 'Объедини первые 10 десятых в одну целую.');
    ctx.work.append(button('Обменять десять десятых на целую', () => {
      ctx.mem.exchanged = true; ctx.finish();
    }, { kind: 'dc-primary' }));
  }
}

function scale(ctx) {
  const { division, value } = ctx.data;
  const power = ctx.mem.power ?? 1;
  const shift = ctx.mem.shift ?? 0;
  const sign = division ? ':' : '·', target = power * (division ? -1 : 1);
  const digits = shiftedDigits(value, shift, 4, 5);
  const labels = ['Тысячи', 'Сотни', 'Десятки', 'Целые', 'Десятые', 'Сотые', 'Тысячные', 'Десятитысячные', 'Стотысячные'];
  const table = el('div', 'dc-shift');
  table.style.setProperty('--shift-cols', labels.length + 1);
  const flat = [...digits[0].slice(-4), ...digits[1].slice(0, 5)];
  labels.forEach((name, i) => {
    if (i === 4) table.append(el('span', 'dc-shift-comma', ','));
    const box = el('div', flat[i] === '0' ? 'dc-shift-cell muted' : 'dc-shift-cell');
    box.append(el('span', 'dc-small', name), el('b', '', flat[i]));
    table.append(mark(ctx, box, flat[i] !== '0'));
  });
  ctx.model.append(el('p', 'dc-big-value', `${value} ${sign} ${10 ** power}`), table, el('p', 'dc-equation', `Сейчас в таблице ${showShift(value, shift)}`));
  ctx.hints('Деление уменьшает размер каждой доли, умножение увеличивает. Куда должны перейти цифры?', 'Подсвечены цифры в таблице. Запятая остаётся на месте между разрядами.', division ? 'При делении на 10 сделай один шаг вправо. Для 100 и 1000 повтори шаг нужное число раз.' : 'При умножении на 10 сделай один шаг влево. Для 100 и 1000 повтори шаг нужное число раз.');
  const row = el('div', 'dc-actions');
  row.append(button('← На разряд влево', () => { ctx.mem.shift = Math.min(3, shift + 1); ctx.refresh(); }, { disabled: ctx.done || shift === 3 }), button('На разряд вправо →', () => { ctx.mem.shift = Math.max(-3, shift - 1); ctx.refresh(); }, { disabled: ctx.done || shift === -3 }));
  ctx.work.append(row, button('Проверить сдвиг', () => {
    if (shift !== target) { ctx.warn(`Проверь направление и число шагов. В числе ${10 ** power} ${power} ${power === 1 ? 'ноль' : 'нуля'}.`); return; }
    if (power < 3) { ctx.mem.power = power + 1; ctx.mem.shift = 0; ctx.refresh(`${value} ${sign} ${10 ** power} = ${showShift(value, shift)}. Попробуй следующую степень десяти.`); }
    else ctx.finish();
  }, { kind: 'dc-primary', disabled: ctx.done }));
}

function writeProduct(ctx, first, second, showResult) {
  const written = el('div', 'dc-product');
  written.append(el('span', '', String(first)), el('span', '', '× ' + second), el('strong', '', showResult ? String(first * second) : '?'));
  ctx.model.append(written);
}

function area(ctx) {
  const { width, height } = ctx.data;
  const w = ctx.mem.width ?? 0, h = ctx.mem.height ?? 0;
  const edit = (x, y) => { ctx.mem.width = x; ctx.mem.height = y; ctx.refresh(); };
  ctx.model.append(grid({ cols: 12, rows: 10, label: 'Сетка, квадратная клетка имеет площадь одна сотая', selected: (c, r) => c < w && r < h, onPick: ctx.mem.rectangle ? null : (c, r) => edit(c + 1, r + 1), emphasis: (c, r) => ctx.level >= 2 && c < width && r === height - 1 }));
  ctx.model.append(el('p', 'dc-small', `Выбрано столбцов ${w}, рядов ${h}`));
  if (!ctx.mem.rectangle) {
    ctx.hints('Сколько десятых в длине 1,2? Сколько десятых в ширине 0,3?', 'Показан край прямоугольника. В каждом столбце десятые по длине.', 'Возьми 12 столбцов. Число рядов определи по ширине самостоятельно.');
    const controls = el('div', 'dc-fields');
    for (const [label, value, max, update] of [['Столбцы', w, 12, n => edit(n, h)], ['Ряды', h, 10, n => edit(w, n)]]) {
      const wrapper = el('label', '', label), input = el('input');
      input.type = 'range'; input.min = '0'; input.max = String(max); input.value = String(value);
      input.onchange = () => update(Number(input.value));
      wrapper.append(input); controls.append(wrapper);
    }
    ctx.work.append(controls, button('Проверить прямоугольник', () => {
      if (w !== width || h !== height) { ctx.warn('Сравни размеры: 1,2 — двенадцать десятых, 0,3 — три десятых.'); return; }
      ctx.mem.rectangle = true; ctx.refresh('Прямоугольник построен. Теперь посчитай его клетки.');
    }, { kind: 'dc-primary' }));
  } else {
    writeProduct(ctx, width, height, Boolean(ctx.mem.counted));
    ctx.hints('Сколько клеток в каждом ряду? Сколько рядов?', 'На сетке выделен один ряд. Его длину умножь на число рядов.', 'Одна клетка имеет площадь 0,01. Определи, какая дробь соответствует всем клеткам.');
    const field = ctx.mem.counted ? { label: 'Площадь прямоугольника' } : { label: 'Сколько клеток?' };
    form(ctx, [field], ([raw]) => {
      const expected = ctx.mem.counted ? '0,36' : '36';
      if (!equalDecimal(raw, expected)) { ctx.warn(ctx.mem.counted ? 'Запиши общее число сотых долей. В ответе два знака после запятой.' : 'Умножь число клеток в одном ряду на число рядов.'); return 0; }
      if (ctx.mem.counted) ctx.finish();
      else { ctx.mem.counted = true; ctx.refresh('Получилось 36 клеток. Каждая имеет площадь в одну сотую.'); }
    }, { prefix: ctx.mem.counted ? 'area-value' : 'area-cells' });
  }
}

function multiply(ctx) {
  const { a, b, count, answer } = ctx.data;
  const integral = value => Number(value.replace(',', ''));
  const placesAfter = value => value.split(',')[1].length;
  const counted = Boolean(ctx.mem.counted);
  const equation = html('p', 'dc-equation', `${a.replace(/,(.+)/, ',<mark>$1</mark>')} · ${b.replace(/,(.+)/, ',<mark>$1</mark>')}`);
  if (ctx.level < 2) equation.classList.add('dc-unmarked');
  ctx.model.append(equation);
  writeProduct(ctx, integral(a), integral(b), counted);
  if (!counted) {
    ctx.hints('Сколько цифр справа от запятой у каждого множителя?', 'Выделены знаки после запятых.', `У первого множителя ${placesAfter(a)} ${placesAfter(a) === 1 ? 'знак' : 'знака'}. Посчитай их у второго и сложи количества.`);
    form(ctx, [{ label: 'Сколько знаков будет после запятой?' }], ([raw]) => {
      if (!equalDecimal(raw, count)) { ctx.warn('Считай все цифры справа от запятой, в том числе нули.'); return 0; }
      ctx.mem.counted = true; ctx.refresh(`После запятой нужно ${count} знака.`);
    }, { prefix: 'count' });
  } else {
    ctx.hints('Хватает ли цифр, чтобы отделить нужные разряды?', 'Показано целое произведение без запятой.', `Отдели ${count} знака справа. Если цифр мало, сначала допиши слева нули.`);
    form(ctx, [{ label: 'Произведение' }], ([raw]) => {
      if (!equalDecimal(raw, answer)) { ctx.warn('Расставь запятую справа налево. Добавь недостающие нули слева от цифр.' ); return 0; }
      ctx.finish();
    }, { prefix: 'multiply' });
  }
}

function bottle(fill, label) {
  const vessel = el('div', 'dc-bottle');
  const water = el('i'); water.style.height = `${Math.min(100, Math.max(0, fill))}%`;
  vessel.append(water);
  const wrap = el('div', 'dc-bottle-wrap'); wrap.append(vessel, el('span', '', label));
  return wrap;
}

function share(ctx) {
  const d = ctx.data;
  const liters = ctx.mem.liters ??= Array(d.receivers).fill(0);
  const parts = ctx.mem.tenths ??= Array(d.receivers).fill(0);
  const total = list => list.reduce((sum, n) => sum + n, 0);
  const withWholes = liters.every(v => v === d.per);
  const withTenths = parts.every(v => v === d.tenth);
  const exchanged = Boolean(ctx.mem.exchanged);
  const nextBottle = at => {
    const list = exchanged ? parts : liters;
    const limit = exchanged ? d.tenth : d.per;
    if (ctx.done || list[at] >= limit || (withWholes && !exchanged)) { if (!ctx.done) ctx.warn('В этом сосуде уже достаточно. Сравни его с другими.'); return; }
    list[at]++; ctx.refresh();
  };
  const vessels = el('div', 'dc-vessels');
  for (let i = 0; i < d.receivers; i++) {
    const volume = `${liters[i]}${parts[i] ? ',' + parts[i] : ''} л`;
    const control = button('', () => nextBottle(i), { kind: 'dc-vessel', disabled: ctx.done || withTenths || withWholes && !exchanged });
    control.dataset.drop = 'bottle:' + i;
    control.setAttribute('aria-label', `Сосуд ${i + 1}, ${volume}`);
    control.append(bottle((liters[i] * 10 + parts[i]) / (10 * d.per + d.tenth) * 92, volume));
    vessels.append(mark(ctx, control, i === 0));
  }
  ctx.model.append(vessels);
  if (!withWholes || exchanged && !withTenths) {
    const count = exchanged ? d.left * 10 + d.tenths - total(parts) : d.whole - total(liters);
    const caption = exchanged ? 'Налить одну десятую литра' : 'Налить один литр';
    ctx.model.append(el('p', 'dc-small', exchanged ? `В запасе десятых ${count}` : `В запасе целых литров ${count} и десятых ${d.tenths}`));
    const pour = button(caption, () => nextBottle((exchanged ? parts : liters).findIndex(n => n < (exchanged ? d.tenth : d.per))), { kind: 'dc-token' });
    pour.dataset.drag = 'pour'; pour.dataset.ghost = exchanged ? '0,1 л' : '1 л';
    ctx.work.append(pour);
    ctx.drop = (token, target) => {
      const at = /^bottle:(\d+)$/.exec(target)?.[1];
      if (token === 'pour' && at !== undefined) nextBottle(Number(at));
    };
    ctx.hints('Сколько сосудов? Сколько одинаковых порций доступно сейчас?', 'На рисунке отмечен первый сосуд. Сравни уровень с другими.', exchanged ? 'Разлей оставшиеся десятые по одной в каждый сосуд, повторяя круг.' : 'Налей сначала по одному целому литру в каждый сосуд.');
    return;
  }
  if (!exchanged) {
    ctx.hints('Сколько десятых в одном оставшемся литре?', 'Литры уже распределены. Посмотри на оставшийся объём.', 'Запиши остаток в десятых. Тогда его можно объединить с уже имеющимися десятыми.');
    if (d.padded && !ctx.mem.padded) {
      ctx.model.append(el('p', 'dc-big-value', '5 = 5,□'));
      ctx.work.append(button('Дописать ноль после запятой', () => { ctx.mem.padded = true; ctx.refresh('Пять целых можно записать как 5,0.'); }, { kind: 'dc-primary' }));
    } else {
      ctx.model.append(el('p', 'dc-big-value', `Остаток ${d.left} л и ${d.tenths} десятых`));
      ctx.work.append(button('Обменять литр на десять десятых', () => {
        ctx.mem.exchanged = true;
        ctx.refresh(`Теперь в запасе ${d.left * 10 + d.tenths} десятых. Раздай их поровну.`);
      }, { kind: 'dc-primary' }));
    }
    return;
  }
  const scaledRemainder = d.left * 10 + d.tenths;
  const visual = el('div', 'dc-long-division');
  visual.append(el('pre', '', `${d.padded ? '5,0' : d.total}\n−${d.per * d.receivers}\n ──\n ${scaledRemainder}\n−${d.tenth * d.receivers}\n ──\n  0`), html('div', 'dc-divisor', `<span>${d.receivers}</span><b>${ctx.done ? d.answer : `${d.per},□`}</b>`));
  ctx.model.append(visual, el('p', 'dc-small', 'Когда начинаем делить десятые, ставим запятую в частном.'));
  ctx.hints('Сколько целых литров и сколько десятых в одном сосуде?', 'В записи отмечено место запятой в частном.', 'Запиши число целых, поставь запятую и запиши число десятых.');
  form(ctx, [{ label: 'Частное' }], ([raw]) => {
    if (!equalDecimal(raw, d.answer)) { ctx.warn('Сверь ответ с одним сосудом. Целые идут до запятой, оставшиеся десятые после неё.'); return 0; }
    ctx.finish();
  }, { prefix: 'quotient' });
}

function rescale(ctx) {
  const { a, b, factor, whole, answer, bottles } = ctx.data;
  if (bottles) {
    const filled = ctx.mem.bottles ?? 0;
    const visuals = el('div', 'dc-vessels');
    for (let i = 0; i < 4; i++) visuals.append(bottle(i < filled ? 78 : 0, '0,6 л'));
    ctx.model.append(visuals, el('p', 'dc-small', `Сока в запасе ${['2,4', '1,8', '1,2', '0,6', '0'][filled]} л`));
    if (filled < 4) {
      ctx.hints('Какой объём нужен на одну бутылку?', 'На бутылках указан их одинаковый объём.', 'Отлей первые 0,6 л. Повтори для следующей бутылки.');
      ctx.work.append(button('Налить 0,6 л', () => { ctx.mem.bottles = filled + 1; ctx.refresh(); }, { kind: 'dc-primary' }));
      return;
    }
  }
  ctx.model.append(mark(ctx, html('p', 'dc-equation', notation(ctx.mem.scaled ? `${a} : ${b} = ${whole[0]} : ${whole[1]}` : `${a} : ${b}`))));
  if (!ctx.mem.scaled) {
    ctx.hints('Сколько знаков после запятой в делителе?', 'Выделено деление. Второе число — делитель.', 'Представь перенос разрядов до целого делителя. Такой же перенос сделай в делимом.');
    const row = el('div', 'dc-actions');
    for (const power of [10, 100, 1000]) row.append(button(`Оба числа · ${power}`, () => {
      if (power !== factor) { ctx.warn('Выбери минимальный множитель. Подумай, сколько мест требуется для делителя.'); return; }
      ctx.mem.scaled = true; ctx.refresh(bottles ? 'Теперь все объёмы выражены в десятых литра. Число бутылок сохраняется.' : 'Мы изменили единицу счёта для обоих чисел. Частное сохраняется.');
    }));
    ctx.work.append(row);
  } else {
    ctx.hints('Как выполнить деление после того, как делитель стал целым?', 'Выделено упрощённое деление.', `Начни с записи ${whole[0]} : ${whole[1]}. Если в делимом есть запятая, учти разряды.`);
    form(ctx, [{ label: 'Частное' }], ([raw]) => {
      if (!equalDecimal(raw, answer)) { ctx.warn('Раздели числа в новой записи. Проверь частное умножением на делитель.'); return 0; }
      ctx.finish();
    }, { prefix: 'divide' });
  }
}

function storyModel(ctx) {
  const { illustration, known } = ctx.data;
  if (illustration === 'juice' || illustration === 'remaining') {
    const vessels = el('div', 'dc-vessels');
    vessels.append(bottle(87, known[0]), bottle(36, known.at(-1)));
    ctx.model.append(vessels);
    if (illustration === 'remaining') {
      const bar = el('div', 'dc-juice-total');
      bar.setAttribute('aria-label', 'Начальный объём 4,8 литра. Отмечено 0,6 литра, которые выпили.');
      bar.append(el('span'), mark(ctx, el('span', 'dc-consumed')));
      ctx.model.append(bar, el('p', 'dc-small', 'На полоске отмечено 0,6 л выпитого сока.'));
    }
  } else if (illustration === 'price') {
    const tag = el('div', 'dc-price-mark');
    tag.append(el('b', '', '82,40 ₽'), el('span', '', 'за 1 кг'));
    ctx.model.append(tag, el('p', 'dc-equation', 'Купили 1,5 кг'));
  } else {
    const bars = el('div', `dc-bars ${illustration === 'ribbon' ? 'dc-ribbon' : ''}`);
    known.forEach((item, i) => {
      const bar = el('div', i ? 'small-bar' : 'big-bar', item);
      bars.append(bar);
    });
    ctx.model.append(bars);
  }
}

function story(ctx) {
  const d = ctx.data;
  storyModel(ctx);
  if (!ctx.mem.read) {
    const marked = ctx.mem.known ??= [];
    const actions = el('div', 'dc-actions');
    for (const [i, text] of d.known.entries()) actions.append(mark(ctx, button(text, () => {
      const at = marked.indexOf(i);
      if (at >= 0) marked.splice(at, 1); else marked.push(i);
      ctx.refresh();
    }, { pressed: marked.includes(i) })));
    ctx.model.append(actions);
    paragraph(ctx, 'Отметь данные на схеме. Затем выбери, что требуется найти.');
    ctx.hints('Что известно? Где в условии вопрос?', 'Подсвечены числа с единицами измерения.', 'Отметь на схеме первую известную величину, затем прочитай вопрос задачи.');
    const answers = el('div', 'dc-options');
    for (const option of [d.other, d.ask]) answers.append(button(option, () => {
      if (marked.length !== d.known.length) { ctx.warn('Сначала отметь все данные на схеме.'); return; }
      if (option !== d.ask) { ctx.warn('Прочитай последнее предложение. Какую величину просит найти задача?'); return; }
      ctx.mem.read = true; ctx.refresh('Условие разобрано. Теперь составь план.');
    }, { kind: 'dc-option' }));
    ctx.work.append(answers);
    return;
  }
  ctx.model.append(el('p', 'dc-small', `Ищем ${d.ask.toLowerCase()}.`));
  const picked = ctx.mem.actions ??= [];
  if (picked.length < d.actions.length) {
    const choose = (value, position) => {
      if (position !== picked.length || value !== d.actions[position]) {
        ctx.model.querySelector('.dc-consumed')?.classList.add('dc-emphasis');
        ctx.warn(d.actions.length === 2 ? 'Какой объём сока действительно будут разливать? Покажи на рисунке, какая часть уже выпита.' : 'Посмотри на подписи схемы. Свяжи данные с тем, что нужно найти.'); return;
      }
      picked.push(value); ctx.refresh();
    };
    ctx.hints(d.actions.length === 2 ? 'Какой объём сока действительно будут разливать?' : 'Нужно объединить величины, найти остаток или число равных порций?', 'На схеме подписаны известные величины. Определи, какая из них нужна первой.', d.actions.length === 2 ? 'Сначала из начального объёма вычти выпитое. Для следующего шага используй остаток.' : `Подумай, как выполнить действие «${d.actions[0].toLowerCase()}».`);
    const slots = el('div', 'dc-plan');
    d.actions.forEach((_, i) => {
      const slot = el('p', 'dc-plan-step', `${i + 1}. ${picked[i] ?? 'Выбери действие'}`);
      slot.dataset.drop = 'plan:' + i; slots.append(mark(ctx, slot, i === picked.length));
    });
    ctx.model.append(slots);
    paragraph(ctx, 'Нажимай на действия по порядку или переноси их в план.');
    const options = el('div', 'dc-options');
    for (const option of [d.decoy, ...d.actions.slice().reverse()]) {
      if (picked.includes(option)) continue;
      const control = button(option, () => choose(option, picked.length), { kind: 'dc-option' });
      control.dataset.drag = option;
      options.append(control);
    }
    ctx.work.append(options);
    ctx.drop = (token, target) => {
      const pos = /^plan:(\d+)$/.exec(target)?.[1];
      if (pos !== undefined) choose(token, Number(pos));
    };
  } else {
    ctx.model.append(el('p', 'dc-equation', d.formula));
    ctx.hints('Что вычисляешь в первом действии?', 'План записан рядом со схемой.', d.actions.length === 2 ? 'Из 4,8 л вычти 0,6 л. Используй полученный объём для второго действия.' : `Выполни действие ${d.formula} и запиши число в указанной единице.`);
    form(ctx, d.fields, values => {
      const wrong = d.fields.findIndex((f, i) => !equalDecimal(values[i], f.answer));
      if (wrong >= 0) { ctx.warn(d.actions.length === 2 && wrong === 0 ? 'Проверь, сколько сока осталось перед розливом.' : 'Сверь порядок действий и вычисление с рисунком.'); return wrong; }
      ctx.finish();
    });
  }
}

export const renderers = { choice, numbers, place, shade, equal, compare, convert, reverse, tiles, column, groups, scale, area, multiply, share, rescale, story };
