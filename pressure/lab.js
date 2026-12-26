import { models, format, startingValues, parseNumber, clamp } from './model.js';
import { experiments, lesson, combined, quiz, molecular, atmosphereModels } from './lessons.js';
import { draw, animate, vesselSurface } from './scene.js';
import { plot } from './chart.js';

const $ = id => document.getElementById(id);
const CACHE = 'physmath.pressure.v1';
const STAGES = ['Предскажи', 'Проверь', 'Объясни', 'Реши'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const diagram = $('diagram');

function restore() {
  try { return JSON.parse(localStorage.getItem(CACHE)) ?? {}; }
  catch { return {}; }
}

const state = restore();
state.labs ??= {};
state.tasks ??= {};
state.quiz ??= { choices: [], evaluated: false };
let index = 0, id = 'box', tab = 'experiments', taskIndex = 0;
let attempt, model, content, status, hintLevel, selectedPrediction, viewGraph;
let reference, explanationMode, drag, motion, motionStart, animationFrame = 0, paused = reduce.matches;

function save() {
  try { localStorage.setItem(CACHE, JSON.stringify(state)); }
  catch { /* The simulation still runs without persistent storage. */ }
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function action(label, cls, callback, options = {}) {
  const button = el('button', cls, label);
  button.type = options.submit ? 'submit' : 'button';
  button.disabled = Boolean(options.disabled);
  if (options.pressed !== undefined) button.setAttribute('aria-pressed', options.pressed);
  if (callback) button.addEventListener('click', callback);
  return button;
}

const valueLabel = (value, unit, digits) => `${format(value, digits)}${unit ? ' ' + unit : ''}`;
const fieldLabel = (field, value) => field.options ? field.options[value] : valueLabel(value, field.unit);
const completed = item => item.modes.every(([mode]) => state.labs[mode]?.answer?.solved);
const params = () => attempt.params;
const result = () => model.compute(params());

function setStatus(message, kind = '') {
  status = message ? { message, kind } : null;
  renderStatus();
}

function renderStatus() {
  const node = $('step-feedback');
  node.hidden = !status;
  node.textContent = status?.message ?? '';
  node.dataset.kind = status?.kind ?? '';
}

function openExperiment(next, mode, navigate = false) {
  index = clamp(next, 0, experiments.length - 1);
  const experiment = experiments[index];
  id = experiment.modes.some(([name]) => name === mode) ? mode : experiment.modes[0][0];
  model = models[id]; content = lesson[id];
  state.labs[id] ??= { params: startingValues(id), stage: 0, reached: 0, axis: model.fields[0].key, samples: [], answer: {}, draft: '' };
  attempt = state.labs[id];
  hintLevel = 0; selectedPrediction = attempt.prediction; viewGraph = 0;
  reference = ''; status = null; drag = null; motion = 0; motionStart = null; explanationMode = 'choice';
  if (navigate) history.replaceState(null, '', `#exp-${index + 1}${id === experiment.modes[0][0] ? '' : '-' + id}`);
  $('experiment-title').textContent = experiment.title;
  $('topic').textContent = `Опыт ${index + 1} из ${experiments.length} · ${experiment.topic}`;
  $('experiment-lead').textContent = content.lead;
  diagram.setAttribute('aria-label', experiment.title + (experiment.modes.length > 1 ? ' · ' + experiment.modes.find(([modeId]) => modeId === id)[1] : ''));
  const modeBox = $('modes');
  modeBox.hidden = experiment.modes.length < 2;
  modeBox.replaceChildren(...experiment.modes.map(([modeId, name]) => action(name, 'quiet', () => openExperiment(index, modeId, true), { pressed: modeId === id })));
  const plots = model.plots ?? [];
  $('graph-choices').hidden = plots.length < 2;
  $('atmosphere-extra').hidden = id !== 'barometer';
  renderExperimentNav(); renderStep(); renderVisuals();
  save();
}

function renderExperimentNav() {
  $('progress-count').textContent = `${experiments.filter(completed).length} из ${experiments.length}`;
  $('experiment-list').replaceChildren(...experiments.map((experiment, i) => {
    const b = action('', completed(experiment) ? 'done' : '', () => openExperiment(i, undefined, true));
    b.append(el('strong', '', String(i + 1)), el('span', '', experiment.short));
    b.setAttribute('aria-label', `Опыт ${i + 1}. ${experiment.title}`);
    if (i === index) b.setAttribute('aria-current', 'step');
    return b;
  }));
  $('previous').disabled = index === 0;
  $('next').textContent = index === experiments.length - 1 ? 'К комбинированным задачам →' : 'Следующий опыт →';
}

function changeStage(stage) {
  attempt.stage = stage;
  attempt.reached = Math.max(attempt.reached, stage);
  hintLevel = 0; status = null;
  renderStep(); renderVisuals(); save();
  $('step-heading').focus({ preventScroll: true });
}

function renderStep() {
  const stage = attempt.stage;
  $('steps').replaceChildren(...STAGES.map((name, i) => {
    const b = action(name, i < attempt.reached ? 'done' : '', () => changeStage(i), { disabled: i > attempt.reached });
    if (i === stage) b.setAttribute('aria-current', 'step');
    return b;
  }));
  $('step-heading').textContent = ['Что произойдёт?', 'Пара измерений', 'Почему так происходит?', 'Задача по опыту'][stage];
  const target = $('interaction');
  target.replaceChildren();
  [renderPrediction, renderMeasurement, renderExplanation, renderPractice][stage](target);
  $('hint').textContent = ['Нужна подсказка', 'Следующая подсказка', 'Показать формулу', 'Скрыть подсказку'][hintLevel];
  $('hint-box').hidden = !hintLevel;
  if (hintLevel === 3) $('hint-box').innerHTML = `<span>Связь величин</span>${content.formula}`;
  else $('hint-box').textContent = content.hints[hintLevel - 1] ?? '';
  renderStatus();
}

function renderPrediction(root) {
  const data = content.predict;
  root.append(el('p', 'step-copy', data.question));
  const options = el('div', 'options');
  data.options.forEach((value, i) => {
    const b = action(value, 'option', () => {
      selectedPrediction = i; renderStep();
      $('interaction').querySelectorAll('.option')[i]?.focus({ preventScroll: true });
    }, { pressed: selectedPrediction === i });
    options.append(b);
  });
  root.append(options, action('Проверить прогноз опытом', 'primary', () => {
    attempt.prediction = selectedPrediction;
    changeStage(1);
  }, { disabled: selectedPrediction === undefined }));
}

function renderMeasurement(root) {
  root.append(el('p', 'step-copy', content.measure));
  const inputLabel = el('label', 'parameter-head', 'Что меняем');
  const axis = el('select');
  axis.setAttribute('aria-label', 'Что меняем');
  axis.append(...model.fields.map(field => new Option(field.label, field.key)));
  axis.value = attempt.axis;
  axis.disabled = attempt.samples.length === 1;
  inputLabel.append(axis); root.append(inputLabel);
  axis.onchange = () => {
    attempt.axis = axis.value; attempt.samples = []; status = null;
    save(); renderStep(); renderVisuals();
    $('interaction').querySelector('.parameter-head select')?.focus({ preventScroll: true });
  };
  const field = model.fields.find(field => field.key === attempt.axis);
  const active = el('div', 'parameter'), label = el('label', '', field.label), value = el('output', '', fieldLabel(field, params()[field.key]));
  value.id = 'active-value';
  const control = field.options ? el('select') : el('input');
  control.id = 'active-control';
  control.setAttribute('aria-label', `${field.label}${field.unit ? ', ' + field.unit : ''}`);
  label.htmlFor = control.id;
  label.append(value);
  if (field.options) control.append(...field.options.map((option, i) => new Option(option, String(i))));
  else { control.type = 'range'; control.min = field.min; control.max = field.max; control.step = field.step; }
  control.value = params()[field.key];
  control.addEventListener(field.options ? 'change' : 'input', () => setParameter(field.key, Number(control.value)));
  active.append(label, control); root.append(active);

  const fixed = model.fields.filter(item => item.key !== attempt.axis);
  if (fixed.length) {
    const box = el('details', 'fixed-values'), list = el('ul');
    for (const item of fixed) list.append(el('li', '', `${item.label} · ${fieldLabel(item, params()[item.key])}`));
    box.append(el('summary', '', 'Зафиксированные параметры'), list); root.append(box);
  }

  const actions = el('div', 'actions'), count = attempt.samples.length;
  if (count < 2) actions.append(action(count === 0 ? 'Записать замер A' : 'Записать замер B', 'primary', recordSample));
  if (count) actions.append(action('Снять новую пару', 'quiet', () => {
    attempt.samples = []; status = null; save(); renderStep(); renderVisuals();
  }));
  if (count === 2) actions.append(action('К объяснению', 'primary', () => changeStage(2)));
  root.append(actions);
  if (count) root.append(table());
  if (count === 2 && attempt.prediction !== undefined) root.append(el('p', 'model-note', `Твой прогноз · ${content.predict.options[attempt.prediction]}`));
}

function table() {
  const table = el('table', 'measurement-table');
  const header = table.createTHead().insertRow();
  for (const title of ['Величина', 'Замер A', 'Замер B']) header.append(el('th', '', title));
  const body = table.createTBody();
  const field = model.fields.find(field => field.key === attempt.axis);
  const values = attempt.samples.map(sample => model.compute(sample));
  const insert = (label, a, b) => {
    const row = body.insertRow();
    row.append(el('th', '', label), el('td', '', a ?? '—'), el('td', '', b ?? '—'));
  };
  insert(field.label, ...attempt.samples.map(sample => fieldLabel(field, sample[field.key])));
  for (const metric of model.metrics) insert(`${metric.label}, ${metric.unit}`, ...values.map(value => format(value[metric.key], metric.digits)));
  return table;
}

function recordSample() {
  if (attempt.samples.length === 1 && attempt.samples[0][attempt.axis] === params()[attempt.axis]) {
    setStatus('Измени выбранный параметр. Для сравнения нужны два разных значения.', 'error'); return;
  }
  attempt.samples.push({ ...params() });
  if (attempt.samples.length === 2) attempt.reached = Math.max(attempt.reached, 2);
  status = { message: attempt.samples.length === 1 ? 'Замер A записан. Остальные параметры зафиксированы.' : 'Оба замера записаны. Сравни показания в таблице.', kind: 'ok' };
  save(); renderStep(); renderVisuals();
}

function setParameter(key, raw) {
  if (attempt.stage !== 1 || attempt.axis !== key) return;
  const field = model.fields.find(field => field.key === key);
  const value = field.options ? clamp(Math.round(raw), 0, field.options.length - 1)
    : Number(clamp(field.min + Math.round((raw - field.min) / field.step) * field.step, field.min, field.max).toFixed(6));
  if (key === 'fluid' && !value) reference = '';
  params()[key] = value;
  motion = 0; motionStart = null;
  if (status?.kind === 'error') setStatus(null);
  $('active-control').value = value;
  $('active-value').textContent = fieldLabel(field, value);
  save(); renderVisuals();
}

function renderExplanation(root) {
  root.append(el('p', 'step-copy', content.cause.question));
  const modeBar = el('div', 'modes');
  modeBar.append(...[['choice', 'Выбрать причину'], ['written', 'Своими словами']].map(([value, name]) => action(name, 'quiet', () => {
    explanationMode = value; renderStep();
  }, { pressed: explanationMode === value })));
  root.append(modeBar);
  if (explanationMode === 'written') {
    const label = el('label', 'parameter-head', 'Объясни одним предложением'), input = el('textarea');
    input.value = attempt.draft; input.maxLength = 1000;
    input.addEventListener('input', () => { attempt.draft = input.value; save(); });
    label.append(input);
    const row = el('div', 'actions');
    row.append(action('Сверить объяснение', 'primary', () => {
      if (!input.value.trim()) { setStatus('Запиши, какая величина изменилась и почему.', 'error'); input.focus(); return; }
      attempt.explained = true;
      attempt.reached = Math.max(attempt.reached, 3);
      setStatus('Сравни своё объяснение с разбором.', 'ok');
      save(); renderStep(); renderVisuals();
    }));
    root.append(label, row);
  } else {
    const options = el('div', 'options');
    content.cause.options.forEach((value, i) => {
      const selected = attempt.reason === i;
      const correct = i === content.cause.correct;
      options.append(action(value, `option${selected ? correct ? ' correct' : ' incorrect' : ''}`, () => {
        attempt.reason = i;
        if (correct) { attempt.explained = true; attempt.reached = Math.max(attempt.reached, 3); }
        setStatus(correct ? 'Причина выбрана верно.' : 'Сверь объяснение с измерениями и попробуй ещё раз.', correct ? 'ok' : 'error');
        save(); renderStep(); renderVisuals();
        $('interaction').querySelectorAll('.option')[i]?.focus({ preventScroll: true });
      }, { pressed: selected }));
    });
    root.append(options);
  }
  if (attempt.explained) {
    const formula = el('div', 'formula-box');
    formula.append(el('p', '', content.explain));
    const math = el('div', 'formula-scroll');
    math.innerHTML = content.formula + (id.startsWith('iso') ? molecular : '');
    formula.append(math);
    if (id.startsWith('iso')) formula.append(el('p', 'model-note', 'n — концентрация частиц, m₀ — масса одной частицы, ν — количество вещества.'));
    const row = el('div', 'actions'); row.append(action('К задаче', 'primary', () => changeStage(3)));
    root.append(formula, row);
  }
}

function renderPractice(root) {
  renderQuestion(root, content.practice, attempt.answer, ok => {
    if (ok) { attempt.answer.solved = true; renderExperimentNav(); }
    save();
  });
}

function renderQuestion(root, data, answer, onCheck) {
  answer.entries ??= {};
  const form = el('form'), fields = el('div', 'answer-fields'), message = el('div', 'feedback');
  message.setAttribute('role', 'status'); message.hidden = true;
  form.noValidate = true;
  form.append(el('p', 'step-copy', data.prompt), fields);
  const controls = [];
  for (const field of data.fields) {
    const label = el('label', '', field.label + (field.unit ? `, ${field.unit}` : ''));
    const input = el(field.options ? 'select' : 'input');
    if (field.options) input.append(new Option('Выбери вариант', ''), ...field.options.map((option, i) => new Option(option, String(i))));
    else { input.type = 'text'; input.inputMode = 'decimal'; input.autocomplete = 'off'; input.maxLength = 28; }
    input.value = answer.entries[field.key] ?? '';
    input.addEventListener('input', () => {
      answer.entries[field.key] = input.value; delete label.dataset.grade;
      message.hidden = true; save();
    });
    label.append(input); fields.append(label); controls.push({ field, input, label });
  }
  const actions = el('div', 'actions'); actions.append(action('Проверить', 'primary', null, { submit: true }));
  const key = el('details', 'answer-key'); key.hidden = !answer.attempted;
  key.append(el('summary', '', 'Открыть разбор'));
  const steps = el('ol'); data.steps.forEach(step => steps.append(el('li', '', step))); key.append(steps);
  form.append(actions, message, key);
  function feedback(text, kind) { message.textContent = text; message.dataset.kind = kind; message.hidden = false; }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const parsed = controls.map(({ field, input }) => field.options ? input.value === '' ? null : Number(input.value) : parseNumber(input.value));
    const missing = parsed.indexOf(null);
    if (missing !== -1) { feedback('Заполни все поля числами или выбери указанный вариант. Можно писать десятичные дроби с запятой.', 'error'); controls[missing].input.focus(); return; }
    const verdicts = controls.map(({ field, label }, i) => {
      const good = field.options ? parsed[i] === field.value : Math.abs(parsed[i] - field.value) <= field.tolerance;
      label.dataset.grade = good ? 'ok' : 'error';
      return good;
    });
    const correct = verdicts.every(Boolean);
    answer.attempted = true; answer.solved ||= correct;
    key.hidden = false;
    feedback(correct ? 'Верно. Можно сверить ход решения.' : `Верных полей ${verdicts.filter(Boolean).length} из ${verdicts.length}. Сверь расчёт с разбором.`, correct ? 'ok' : 'error');
    onCheck(correct);
  });
  root.append(form);
}

function sceneActions() {
  const actions = $('scene-buttons');
  const focusIndex = [...actions.children].indexOf(document.activeElement);
  const controls = [];
  const testing = attempt.stage === 1;
  const active = key => testing && attempt.axis === key;
  if (id === 'box' && testing) controls.push(action('Повернуть коробку', 'quiet', () => setParameter('face', (params().face + 1) % 3), { disabled: !active('face') }));
  if ((id === 'press' || id === 'block') && attempt.stage > 0) controls.push(action(id === 'press' ? 'Нажать на поршень' : 'Отпустить брусок', 'quiet', runMotion));
  if (id === 'oil' && testing) {
    controls.push(action(params().fluid ? 'Убрать масло' : 'Налить масло', 'quiet', () => setParameter('fluid', params().fluid ? 0 : 1), { disabled: !active('fluid') }));
    if (params().fluid) for (const [value, name] of [['upper', 'Уровень воды'], ['boundary', 'Граница жидкостей'], ['lower', 'У изгиба']]) {
      controls.push(action(name, 'quiet', () => setReference(value), { pressed: reference === value }));
    }
  }
  if (id === 'ship' && testing) {
    controls.push(action('Поставить ящик', 'quiet', () => setParameter('cargo', params().cargo + 1), { disabled: !active('cargo') || params().cargo === 4 }));
    controls.push(action('Снять ящик', 'quiet', () => setParameter('cargo', params().cargo - 1), { disabled: !active('cargo') || params().cargo === 0 }));
  }
  if (id.startsWith('iso') || id === 'pipe') controls.push(action(paused ? 'Включить движение' : 'Пауза движения', 'quiet', event => {
    paused = !paused;
    event.currentTarget.textContent = paused ? 'Включить движение' : 'Пауза движения';
    ensureAnimation();
  }));
  actions.hidden = !controls.length;
  actions.replaceChildren(...controls);
  if (focusIndex >= 0) actions.children[focusIndex]?.focus({ preventScroll: true });
}

function setReference(next) {
  if (!params().fluid || attempt.stage !== 1) return;
  reference = next;
  setStatus(next === 'boundary' ? 'Отсчёт верный. На этой горизонтали в обеих ветвях можно сравнить давление воды.' : 'Выбери горизонталь, которая проходит через границу воды и масла.', next === 'boundary' ? 'ok' : 'error');
  drawDiagram(); sceneActions();
}

function sketchFlags() {
  return { values: attempt.stage > 0, highlight: hintLevel >= 2, reference, motion };
}

function drawDiagram() {
  const draggable = { vessels: 'probe', dynamometer: 'depth', ship: 'cargo', aquarium: 'sensor' };
  diagram.classList.toggle('is-draggable', attempt.stage === 1 && draggable[id] === attempt.axis);
  draw(diagram, id, params(), result(), sketchFlags());
}

function renderVisuals() {
  drawDiagram(); sceneActions(); renderReadouts(); renderGraph(); ensureAnimation();
}

function renderReadouts() {
  $('instruments').hidden = attempt.stage === 0;
  $('model-status').textContent = id === 'barometer' ? 'Для ртути g = 9,81 м/с²' : 'g = 10 м/с²';
  if (attempt.stage === 0) return;
  const values = result(), area = $('readouts');
  area.replaceChildren(...model.metrics.map(metric => {
    const card = el('div'), measure = el('dd', '', format(values[metric.key], metric.digits) + ' ');
    measure.append(el('span', '', metric.unit));
    card.append(el('dt', '', metric.label), measure);
    return card;
  }));
  const notices = {
    press: values.lift ? 'Большой поршень может поднимать груз квазистатически. Работа и ход рассчитаны для идеального пресса.' : 'Силы большого поршня недостаточно для подъёма груза. Ходы и работа в таблице показывают идеальный расчёт для выбранного перемещения.',
    block: values.outcome ? `При освобождении брусок ${values.outcome.toLowerCase()}.` : '',
    ship: id === 'ship' ? values.floating ? 'Судно плавает. Осадка меньше высоты борта.' : 'Борт достиг воды. Судно потеряло запас плавучести.' : '',
    manometer: id === 'manometer' ? values.relative > 0 ? 'Уровень ниже со стороны газа.' : values.relative < 0 ? 'Уровень ниже со стороны атмосферы.' : 'Вода на одном уровне, давления равны.' : '',
    oil: id === 'oil' ? params().fluid ? 'Точки на горизонтали через границу жидкостей можно сравнить в воде.' : 'Пока в обеих ветвях только вода. Свободные уровни равны.' : '',
    dynamometer: id === 'dynamometer' ? 'Избыточные давления отсчитаны от давления воздуха. Натяжение и сила Архимеда вместе уравновешивают силу тяжести.' : '',
    balloon: id === 'balloon' ? 'Под знаком «+» подразумевается направление вверх.' : ''
  };
  const hint = id.startsWith('iso') ? 'Модель показывает больше ударов о стенки при сжатии и больший темп движения при нагревании. Частиц на рисунке условно 31, количество газа фиксировано.' : notices[id];
  $('model-note').hidden = !hint;
  $('model-note').textContent = hint ?? '';
}

function renderGraph() {
  const graph = model.plots?.[viewGraph];
  $('graphs').hidden = !graph || attempt.stage === 0;
  if (!graph || attempt.stage === 0) return;
  const choices = $('graph-choices');
  choices.replaceChildren(...model.plots.map((spec, i) => action(spec.title, 'quiet', () => {
    viewGraph = i; renderGraph();
    $('graph-choices').children[i]?.focus({ preventScroll: true });
  }, { pressed: viewGraph === i })));
  $('plot').innerHTML = plot(graph, params(), model.compute, attempt.samples, Boolean(attempt.advanced));
  $('graph-note').textContent = graph.note;
  const extra = $('atmosphere-extra');
  extra.hidden = id !== 'barometer';
  if (id === 'barometer') {
    extra.replaceChildren(action(attempt.advanced ? 'Скрыть линейное приближение' : 'Показать линейное приближение', 'text-action', () => {
      attempt.advanced = !attempt.advanced; save(); renderGraph();
      extra.querySelector('button').focus({ preventScroll: true });
    }));
    if (attempt.advanced) {
      const formula = el('div', 'formula-box');
      formula.innerHTML = `<p>Фиолетовая линия — изотермическая модель. Зелёный пунктир — приближение у поверхности на первых 1,5 км.</p><div class="formula-scroll">${atmosphereModels}</div>`;
      extra.append(formula);
    }
  }
}

function runMotion() {
  if (id === 'press') setStatus(result().lift ? 'Малый поршень опускается. Большой поднимает груз и проходит меньший путь.' : 'Нажатие дало одинаковую прибавку у A и B. Груз слишком тяжёл для выбранных площадей и силы.', 'ok');
  else if (id === 'block') setStatus(`Брусок ${result().outcome.toLowerCase()}.`, 'ok');
  motion = reduce.matches ? 1 : 0;
  motionStart = reduce.matches ? null : performance.now();
  drawDiagram(); ensureAnimation();
}

function ensureAnimation() {
  const particles = tab === 'experiments' && (id.startsWith('iso') || id === 'pipe') && !paused;
  if ((particles || motionStart !== null) && !animationFrame && !document.hidden) animationFrame = requestAnimationFrame(frame);
}

function frame(time) {
  animationFrame = 0;
  if (tab !== 'experiments') return;
  if (motionStart !== null) {
    const t = clamp((time - motionStart) / 800, 0, 1);
    motion = t * (2 - t);
    drawDiagram();
    if (t === 1) motionStart = null;
  }
  if (!paused && (id.startsWith('iso') || id === 'pipe')) animate(diagram, id, params(), result(), time / 1000);
  ensureAnimation();
}

function xy(event) { return new DOMPoint(event.clientX, event.clientY).matrixTransform(diagram.getScreenCTM().inverse()); }

function gestureKey(name) {
  return ({ 'vessel-probe': 'probe', 'depth-load': 'depth', 'wall-sensor': 'sensor', 'bottom-sensor': 'sensor', 'cargo-load': 'cargo', 'cargo-unload': 'cargo' })[name];
}

function beginGesture(event) {
  const item = event.target.closest('[data-gesture]');
  if (!item || attempt.stage !== 1 || event.button !== 0) return;
  const kind = item.dataset.gesture;
  if (kind.startsWith('oil-')) { setReference(kind.slice(4)); return; }
  if (attempt.axis !== gestureKey(kind)) { setStatus('Выбери этот параметр в поле «Что меняем».', 'error'); return; }
  event.preventDefault();
  drag = { kind, id: event.pointerId };
  diagram.setPointerCapture(event.pointerId);
  moveGesture(event);
}

function moveGesture(event) {
  if (!drag || drag.id !== event.pointerId) return;
  const p = xy(event);
  switch (drag.kind) {
    case 'vessel-probe': {
      const surface = vesselSurface(params());
      setParameter('probe', 100 * (p.y - surface) / (297 - surface));
      break;
    }
    case 'depth-load': {
      if (drag.offset === undefined) drag.offset = params().depth - (p.y - 174) / 2.8;
      setParameter('depth', (p.y - 174) / 2.8 + drag.offset);
      break;
    }
    case 'wall-sensor': setParameter('sensor', 100 * (p.y - 91) / 203); break;
    case 'bottom-sensor': setParameter('sensor', 100 * (p.x - 175) / 355); break;
    default: {
      if (!drag.ghost) {
        diagram.insertAdjacentHTML('beforeend', '<g class="drag-ghost"><rect class="solid-main" width="48" height="36" rx="5"/><text x="24" y="24" text-anchor="middle" class="caption">260</text></g>');
        drag.ghost = diagram.lastElementChild;
      }
      drag.ghost.setAttribute('transform', `translate(${p.x - 24} ${p.y - 18})`);
    }
  }
}

function endGesture(event, commit) {
  if (!drag || drag.id !== event.pointerId) return;
  const { kind, ghost } = drag;
  drag = null;
  ghost?.remove();
  if (!commit || !kind.startsWith('cargo')) return;
  const p = xy(event);
  const bounds = diagram.querySelector('[data-drop="ship"]').getBBox();
  if (kind === 'cargo-load' && p.x >= bounds.x && p.x <= bounds.x + bounds.width && p.y >= bounds.y && p.y <= bounds.y + bounds.height) setParameter('cargo', params().cargo + 1);
  if (kind === 'cargo-unload' && p.x > 535 && p.y > 210) setParameter('cargo', params().cargo - 1);
}

function renderTask(next) {
  taskIndex = clamp(next, 0, combined.length - 1);
  const task = combined[taskIndex];
  $('task-list').replaceChildren(...combined.map((entry, i) => action(entry.title, 'quiet', () => renderTask(i), { pressed: taskIndex === i })));
  const container = $('task-content'); container.replaceChildren(el('h3', '', task.title));
  state.tasks[taskIndex] ??= {};
  renderQuestion(container, task, state.tasks[taskIndex], () => save());
  const sketch = { ...startingValues(task.scene), ...[{ depth: 3, area: 6 }, {}, { relative: 5 }][taskIndex] };
  draw($('task-diagram'), task.scene, sketch, models[task.scene].compute(sketch), { values: false, motion: 0, reference: '', highlight: false });
}

function renderQuiz() {
  const form = $('quiz-form');
  const current = state.quiz;
  form.replaceChildren();
  if (current.evaluated) {
    const score = quiz.filter((question, i) => current.choices[i] === question.correct).length;
    form.append(el('p', 'quiz-score', `${score} из ${quiz.length} верно · ${20 * score} %`));
  }
  for (const [i, question] of quiz.entries()) {
    const card = el('section', 'lab-card quiz-question'), fieldset = el('fieldset');
    fieldset.append(el('legend', '', `${i + 1}. ${question.question}`));
    const options = el('div', 'options');
    question.options.forEach((value, j) => {
      const label = el('label', 'quiz-option'), input = el('input');
      input.type = 'radio'; input.name = `quiz-${i}`; input.value = String(j);
      input.checked = current.choices[i] === j; input.disabled = current.evaluated;
      input.addEventListener('change', () => { current.choices[i] = j; save(); });
      label.append(input, el('span', '', value)); options.append(label);
    });
    fieldset.append(options); card.append(fieldset);
    if (current.evaluated) {
      const good = current.choices[i] === question.correct;
      const recap = el('p', 'feedback', `${good ? 'Верно.' : 'Верный вариант — ' + question.options[question.correct] + '.'} ${question.detail}`);
      recap.dataset.kind = good ? 'ok' : 'error';
      const experiment = experiments.findIndex(item => item.modes.some(([mode]) => mode === question.mode));
      card.append(recap, action(`Повторить опыт ${experiment + 1} · ${experiments[experiment].short}`, 'text-action', () => {
        location.hash = `exp-${experiment + 1}-${question.mode}`;
        window.scrollTo({ top: 0 });
      }));
    }
    form.append(card);
  }
  const actions = el('div', 'actions');
  const hint = el('div', 'feedback'); hint.id = 'quiz-feedback'; hint.hidden = true; hint.setAttribute('role', 'status');
  if (current.evaluated) actions.append(action('Пройти ещё раз', 'quiet', () => {
    state.quiz = { choices: [], evaluated: false }; save(); renderQuiz();
  }));
  else actions.append(action('Проверить ответы', 'primary', null, { submit: true }));
  form.append(actions, hint);
}

function route() {
  const hash = location.hash.slice(1);
  const match = /^exp-(\d{1,2})(?:-([a-z]+))?$/.exec(hash);
  tab = hash === 'tasks' ? 'tasks' : hash === 'quiz' ? 'quiz' : 'experiments';
  for (const key of ['experiments', 'tasks', 'quiz']) $(`${key}-panel`).hidden = tab !== key;
  for (const link of document.querySelectorAll('.work-tabs a')) {
    if (link.dataset.tab === tab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (tab === 'experiments') openExperiment(match ? Number(match[1]) - 1 : 0, match?.[2]);
  else if (tab === 'tasks') renderTask(taskIndex);
  else renderQuiz();
}

$('previous').onclick = () => { openExperiment(index - 1, undefined, true); $('experiment-title').scrollIntoView({ block: 'nearest' }); };
$('next').onclick = () => {
  if (index === experiments.length - 1) location.hash = 'tasks';
  else { openExperiment(index + 1, undefined, true); $('experiment-title').scrollIntoView({ block: 'nearest' }); }
};
$('hint').onclick = () => { hintLevel = (hintLevel + 1) % 4; renderStep(); drawDiagram(); };
$('quiz-form').addEventListener('submit', event => {
  event.preventDefault();
  const incomplete = quiz.findIndex((_, i) => state.quiz.choices[i] == null);
  if (incomplete !== -1) {
    const hint = $('quiz-feedback'); hint.hidden = false; hint.dataset.kind = 'error'; hint.textContent = 'Ответь на все пять вопросов.';
    $('quiz-form').querySelector(`[name="quiz-${incomplete}"]`)?.focus(); return;
  }
  state.quiz.evaluated = true; save(); renderQuiz(); $('quiz-heading').scrollIntoView({ block: 'start' });
});
diagram.addEventListener('pointerdown', beginGesture);
diagram.addEventListener('pointermove', moveGesture);
diagram.addEventListener('pointerup', event => endGesture(event, true));
diagram.addEventListener('pointercancel', event => endGesture(event, false));
window.addEventListener('hashchange', route);
document.addEventListener('visibilitychange', ensureAnimation);
route();
