import { datasets, createModel } from './ege-tasks.js';
import { build, matches, sliceData, tools } from './ege-geometry.js';
import { checkAnswer, evaluate } from './ege-answer.js';
import { Drawing } from './ege-view.js?v=2';

const $ = id => document.getElementById(id);
const phases = ['Построение', 'Доказательство', 'Вычисления', 'Решение'];
const storageKey = 'physmath.stereometry.ege.v1';
const blank = () => ({ target: false, built: 0, proof: false, method: false, reached: 0, phase: 0, help: [0, 0, 0], errors: [0, 0, 0], text: '', answer: '', attempted: false, correct: false, a: 8, b: 4, slide: 0.5 });
function readProgress() {
  try { return JSON.parse(localStorage.getItem(storageKey)) ?? {}; }
  catch { return {}; }
}
const saved = readProgress();
const rows = datasets.map((task, i) => ({ ...blank(), ...saved.rows?.[i] }));
const numberFromHash = () => /^#task-(10|[1-9])$/.exec(location.hash)?.[1];
let index = Number(numberFromHash() ?? saved.current ?? 1) - 1;
if (!datasets[index]) index = 0;
let task, state, model, phase, tool, fieldValues, activeField, face;
let targetChoice, methodChoice, proofOrder, fraction, hintCount, hintArea, viewIndex, flat;
let highlight, preview, feedback, reviewStep, showReview;
let widgets = {};
const drawing = new Drawing($('drawing'), onModelPick);

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ current: index + 1, rows })); }
  catch { /* The simulation can continue without persistence. */ }
}

function node(tag, cls, text) {
  const element = document.createElement(tag);
  if (cls) element.className = cls;
  if (text !== undefined) element.textContent = text;
  return element;
}

function button(text, cls, click, attrs = {}) {
  const control = node('button', cls, text);
  control.type = 'button';
  Object.entries(attrs).forEach(([name, value]) => control.setAttribute(name, value));
  control.addEventListener('click', click);
  return control;
}

const formatNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const join = ids => ids.join('');

function focus(id) { $(id)?.focus({ preventScroll: true }); }

function currentStep() { return task.steps[state.built]; }

function clearInteraction() {
  tool = phase === 0 && state.target && task.id <= 3 ? currentStep()?.kind : '';
  fieldValues = [];
  activeField = 0;
  face = undefined;
  fraction = '';
  preview = null;
  highlight = null;
  hintCount = 0;
  hintArea = '';
  feedback = null;
  proofOrder = [];
  targetChoice = undefined;
  methodChoice = undefined;
}

function openTask(nextIndex, { navigate = false, focusHeading = false } = {}) {
  if (!datasets[nextIndex]) return;
  index = nextIndex;
  task = datasets[index];
  state = rows[index];
  model = createModel(task, state);
  phase = state.phase;
  flat = phase === 2 && state.built === task.steps.length;
  viewIndex = 0;
  showReview = false;
  reviewStep = -1;
  clearInteraction();
  drawing.reset();
  if (navigate) history.replaceState(null, '', `#task-${task.id}`);
  save();
  render();
  if (focusHeading) {
    $('problem-title').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
}

function phaseTo(next) {
  phase = next;
  state.phase = next;
  state.reached = Math.max(state.reached, next);
  showReview = false;
  reviewStep = -1;
  flat = next === 2 && state.built === task.steps.length;
  clearInteraction();
  save();
  render();
  focus('step-title');
}

function visibleLayers() {
  return ['base', ...(state.target && task.id <= 3 ? [task.target.preview[task.target.correct]] : []),
    ...task.steps.slice(0, Math.max(state.built, reviewStep + 1)).map(step => step.show)];
}

function knownPoints() {
  return [...new Set([...model.initial, ...visibleLayers().flatMap(key => model.layers[key]?.points ?? [])])];
}

function setFeedback(message, kind, countError = false) {
  feedback = { message, kind };
  if (countError) {
    state.errors[Math.min(2, phase)]++;
    save();
  }
  renderFeedback();
}

function renderFeedback() {
  const el = $('feedback');
  el.hidden = !feedback;
  el.textContent = feedback?.message ?? '';
  el.dataset.kind = feedback?.kind ?? '';
}

function renderNavigation() {
  $('task-list').replaceChildren(...datasets.map((entry, i) => {
    const done = rows[i].correct;
    const choose = button('', `task-choice${done ? ' is-done' : ''}`, () => openTask(i, { navigate: true, focusHeading: true }), {
      'aria-label': `Задача ${entry.id}. ${entry.title}${done ? '. Решена' : ''}`,
      title: entry.title
    });
    if (i === index) choose.setAttribute('aria-current', 'step');
    choose.append(node('strong', '', entry.id), node('span', '', entry.short));
    return choose;
  }));
  $('progress-count').textContent = `${rows.filter(row => row.correct).length} из ${datasets.length}`;
  $('previous').disabled = index === 0;
  $('next').textContent = index === datasets.length - 1 ? 'Итоги работы' : 'Следующая →';
  $('next').onclick = () => index === datasets.length - 1 ? openReport() : openTask(index + 1, { navigate: true, focusHeading: true });
  $('previous').onclick = () => openTask(index - 1, { navigate: true, focusHeading: true });
}

function renderProblem() {
  $('task-index').textContent = `Задача ${task.id} из ${datasets.length}`;
  $('task-mode').textContent = task.mode;
  $('problem-title').textContent = task.title;
  $('model-name').textContent = task.type;
  $('problem-given').textContent = task.given;
  $('problem-a').textContent = task.partA ? `а) ${task.partA}` : '';
  $('problem-a').hidden = !task.partA;
  $('problem-b').textContent = task.partA ? `б) ${task.partB}` : task.partB;
  const box = $('parameters');
  box.hidden = !task.parameters;
  box.replaceChildren();
  if (!task.parameters) return;
  const grid = node('div', 'parameter-grid');
  const sliders = {};
  for (const [key, name] of [['a', 'Нижнее основание a'], ['b', 'Верхнее основание b']]) {
    const label = node('label', '', name), value = node('strong', '', state[key]), range = node('input');
    range.type = 'range';
    range.setAttribute('aria-label', name);
    range.min = key === 'a' ? 5 : 2;
    range.max = key === 'a' ? 12 : state.a - 2;
    range.value = state[key];
    label.append(value, range);
    sliders[key] = { value, range };
    grid.append(label);
    range.addEventListener('input', () => {
      state[key] = Number(range.value);
      state.b = Math.min(state.b, state.a - 2);
      sliders.b.range.max = state.a - 2;
      sliders.b.range.value = state.b;
      Object.entries(sliders).forEach(([id, controls]) => { controls.value.textContent = state[id]; });
      model = createModel(task, state);
      if (state.built > 0 && task.id === 8) state.slide = model.slice;
      preview = null;
      save();
      renderSlice();
      renderScene();
    });
  }
  box.append(grid, node('p', 'param-note', 'Меняй размеры модели. Ответ запиши через a и b.'));
}

function renderScene() {
  const keys = visibleLayers();
  const availableViews = task.views.filter(view => keys.includes(view.unlock));
  if (hintArea) keys.push(hintArea);
  if (phase === 0 && !state.target && targetChoice !== undefined) keys.push(task.target.preview[targetChoice]);
  const known = knownPoints();
  const canFlatten = availableViews.length > 0;
  viewIndex = Math.min(viewIndex, Math.max(0, availableViews.length - 1));
  if (!canFlatten) flat = false;
  const selectedView = flat ? availableViews[viewIndex] : null;
  $('plane-view').disabled = !canFlatten;
  $('plane-view').setAttribute('aria-pressed', flat);
  $('model-view').setAttribute('aria-pressed', !flat);
  $('view-top').disabled = flat;
  $('opacity').disabled = flat;
  $('mode-label').textContent = selectedView?.title ?? 'Перетащи, чтобы повернуть';
  $('plane-select-wrap').hidden = !flat || availableViews.length < 2;
  $('drawing-legend').hidden = flat;
  const select = $('plane-select');
  if (select.options.length !== availableViews.length || availableViews.some((view, i) => view.title !== select.options[i]?.text)) {
    select.replaceChildren(...availableViews.map((view, i) => new Option(view.title, i)));
  }
  select.value = String(viewIndex);
  const layers = [...new Set(keys)].map(key => model.layers[key]);
  drawing.setScene(model, {
    layers, frame: selectedView?.frame, selection: fieldValues.filter(Boolean), face,
    preview, highlight, slideSurface: tool === 'slide' && phase === 0 && currentStep()?.kind === 'slide' ? sliceData(model, state.slide).surface : null
  });
  const lengths = (model.legend ?? []).filter(([, a, b]) => known.includes(a) && known.includes(b));
  $('lengths').hidden = !lengths.length;
  $('lengths').replaceChildren(...lengths.map(([label, a, b]) => button(`${label} ${a}${b}`, 'length-button', () => {
    highlight = highlight?.[0] === a && highlight?.[1] === b ? null : [a, b];
    renderScene();
    $('lengths').querySelectorAll('button')[lengths.findIndex(item => item[0] === label)]?.focus({ preventScroll: true });
  }, { 'aria-pressed': highlight?.[0] === a && highlight?.[1] === b })));
}

function renderSteps() {
  $('steps').replaceChildren(...phases.map((label, i) => {
    const done = [state.built === task.steps.length, state.proof, state.method, state.correct][i];
    const control = button(label, `step-marker${done && phase !== i ? ' is-done' : ''}`, () => phaseTo(i));
    control.disabled = i > state.reached;
    if (phase === i) control.setAttribute('aria-current', 'step');
    return control;
  }));
}

function selectTarget(choice) {
  targetChoice = choice;
  feedback = null;
  renderInteraction();
  renderScene();
  $('interaction').querySelectorAll('.option')[choice]?.focus({ preventScroll: true });
}

function confirmTarget() {
  if (targetChoice !== task.target.correct) {
    setFeedback(task.id === 8 ? 'Сравни площади горизонтальных слоёв вверху и внизу. Одинаковая высота слоя может дать разный объём.' : 'Проверь, что выбранный объект связан и с данными условия, и с тем, что нужно построить.', 'error', true);
    return;
  }
  state.target = true;
  clearInteraction();
  save();
  renderInteraction();
  renderScene();
  setFeedback('Теперь проверь идею построением на чертеже.', 'ok');
  focus('step-title');
}

function chooseTool(value) {
  tool = value;
  fieldValues = [];
  face = undefined;
  activeField = 0;
  fraction = '';
  preview = null;
  feedback = null;
  renderInteraction();
  renderScene();
  if (widgets.toolSelect) widgets.toolSelect.focus({ preventScroll: true });
}

function renderTool(step, root) {
  const ids = knownPoints();
  const toolbox = node('div', 'input-grid');
  const guided = task.id <= 3 || (task.id === 8 && step.kind === 'slide');
  if (!guided) {
    const toolLabel = node('label', '', 'Инструмент'), list = node('select');
    list.setAttribute('aria-label', 'Инструмент');
    list.append(new Option('Выбери действие', ''), ...Object.entries(tools).filter(([id]) => id !== 'slide').map(([id, data]) => new Option(data.label, id)));
    list.value = tool;
    list.addEventListener('change', () => chooseTool(list.value));
    toolLabel.append(list);
    toolbox.append(toolLabel);
    widgets.toolSelect = list;
  }
  root.append(toolbox);
  if (!tool && guided) tool = step.kind;
  if (!tool) return;
  const data = tools[tool];
  if (guided) root.prepend(node('p', 'instrument', data.label));
  if (tool === 'slide') {
    const control = node('div', 'slice-control'), label = node('label', '', 'Высота плоскости над нижним основанием');
    const slider = node('input'), bar = node('div', 'volume-bar'), ratio = node('i'), output = node('p');
    slider.type = 'range';
    slider.setAttribute('aria-label', 'Высота плоскости над нижним основанием');
    slider.min = '0.02'; slider.max = '0.98'; slider.step = '0.001'; slider.value = state.slide;
    slider.addEventListener('input', () => {
      state.slide = Number(slider.value);
      preview = null; feedback = null;
      save(); renderFeedback(); renderSlice(); renderScene();
    });
    bar.append(ratio); label.append(slider); control.append(label, bar, output); root.append(control);
    widgets.slide = { slider, ratio, output };
    renderSlice();
  }
  widgets.fields = data.fields.map((text, i) => {
    const label = node('label', i === activeField ? 'active' : '', text), select = node('select');
    select.setAttribute('aria-label', text);
    select.append(new Option('Выбери точку', ''), ...ids.map(id => new Option(id, id)));
    select.value = fieldValues[i] ?? '';
    select.addEventListener('focus', () => { activeField = i; updateFieldFocus(); });
    select.addEventListener('change', () => {
      fieldValues[i] = select.value;
      if (select.value) activeField = nextEmpty(i);
      preview = null; feedback = null;
      updateFieldFocus(); renderFeedback(); renderScene();
    });
    label.append(select); toolbox.append(label);
    return { label, select };
  });
  if (data.face) {
    const label = node('label', '', 'Грань'), select = node('select');
    select.setAttribute('aria-label', 'Грань');
    select.append(new Option('Выбери грань', ''), ...model.faces.map((ids, i) => new Option(join(ids), i)));
    select.value = face ?? '';
    select.addEventListener('change', () => {
      face = select.value === '' ? undefined : Number(select.value);
      preview = null; feedback = null; renderFeedback(); renderScene();
    });
    label.append(select); toolbox.append(label);
    widgets.face = select;
  }
  if (data.fraction) {
    const label = node('label', '', 'Доля длины от начала'), input = node('input');
    input.type = 'text'; input.placeholder = 'Например, 1/2'; input.value = fraction;
    input.addEventListener('input', () => { fraction = input.value; });
    label.append(input); toolbox.append(label);
    widgets.fraction = input;
  }
  const actions = node('div', 'form-actions');
  actions.append(button(tool === 'slide' ? 'Проверить сечение' : 'Построить', 'primary', checkConstruction));
  if (data.fields.length) actions.append(button('Очистить выбор', 'quiet', () => chooseTool(tool)));
  root.append(actions);
}

function renderSlice() {
  if (!widgets.slide) return;
  const { lower } = sliceData(model, state.slide);
  const percent = value => formatNumber.format(value * 100) + ' %';
  widgets.slide.slider.value = state.slide;
  widgets.slide.ratio.style.width = percent(lower).replace(',', '.').replace(' ', '');
  widgets.slide.output.textContent = `Нижняя часть ${percent(lower)} · Верхняя часть ${percent(1 - lower)}`;
}

function updateFieldFocus() {
  widgets.fields?.forEach(({ label }, i) => label.classList.toggle('active', i === activeField));
}

function nextEmpty(from) {
  const count = widgets.fields?.length ?? 0;
  for (let offset = 1; offset <= count; offset++) {
    const i = (from + offset) % count;
    if (!fieldValues[i]) return i;
  }
  return from;
}

function onModelPick({ point, face: pickedFace }) {
  if (phase === 0 && widgets.fields?.length && point) {
    fieldValues[activeField] = point;
    widgets.fields[activeField].select.value = point;
    activeField = nextEmpty(activeField);
    preview = null; feedback = null;
    updateFieldFocus(); renderFeedback(); renderScene();
  } else if (phase === 0 && widgets.face && pickedFace !== undefined) {
    face = pickedFace;
    widgets.face.value = pickedFace;
    preview = null; feedback = null;
    renderFeedback(); renderScene();
  } else if (phase === 0 && !state.target && pickedFace !== undefined && task.id === 4) {
    const option = [2, 1, 3].indexOf(pickedFace);
    if (option >= 0) selectTarget(option);
  } else if (phase === 0 && !state.target && point && task.id === 1) {
    if (fieldValues.length === 2) fieldValues = [];
    if (!fieldValues.includes(point)) fieldValues.push(point);
    if (fieldValues.length === 2) {
      const option = [['A', 'C'], ['B', 'D'], ['A₁', 'K']].findIndex(pair => pair.every(id => fieldValues.includes(id)));
      if (option >= 0) { selectTarget(option); return; }
      targetChoice = undefined;
      renderInteraction();
      setFeedback('Проверь, лежат ли выбранные точки на следе плоскости ACK.', 'error', true);
    }
    renderScene();
  }
}

function checkConstruction() {
  const step = currentStep();
  let ratio;
  if (tool === 'point') {
    try { ratio = evaluate(fraction); }
    catch { setFeedback('Укажи долю длины от начала отрезка, например 1/2.', 'error'); return; }
  }
  const actual = build(model, tool, { ids: tools[tool].fields.map((_, i) => fieldValues[i]), faceIndex: face, fraction: ratio, slide: state.slide });
  preview = actual.error ? null : actual;
  if (actual.error) {
    setFeedback(actual.error, 'error', fieldValues.filter(Boolean).length === tools[tool].fields.length);
    renderScene();
    return;
  }
  const expected = build(model, step.kind, { ids: step.args, faceIndex: step.face, fraction: step.fraction, slide: model.slice });
  const correct = tool === 'slide' && step.kind === 'slide' ? Math.abs(sliceData(model, state.slide).lower - 0.5) <= 0.009 : matches(actual, expected);
  if (!correct) {
    const message = tool === 'slide' ? 'Сравни проценты и передвинь плоскость. Нужно получить примерно 50 % с каждой стороны.' : 'Пробное построение отмечено на чертеже. Сверь, лежит ли оно в нужной плоскости и проходит ли через нужные точки.';
    setFeedback(message, 'error', true);
    renderScene();
    return;
  }
  if (step.kind === 'slide') state.slide = model.slice;
  state.built++;
  clearInteraction();
  if (!currentStep()) state.reached = Math.max(state.reached, 1);
  save(); renderSteps(); renderInteraction(); renderScene();
  setFeedback(step.note, 'ok');
  focus('step-title');
}

function renderProof(root) {
  if (state.proof) {
    const chain = node('ol', 'proof-chain');
    task.proof.forEach((text, i) => chain.append(node('li', '', `${i + 1}. ${text}`)));
    root.append(chain, button('Вид в плоскости', 'primary', () => phaseTo(2)));
    return;
  }
  root.append(node('p', '', task.partA ? 'Расположи утверждения так, чтобы каждое следовало из предыдущего.' : 'Собери цепочку рассуждений перед вычислениями.'));
  const chain = node('ol', 'proof-chain');
  proofOrder.forEach((id, i) => chain.append(node('li', '', `${i + 1}. ${task.proof[id]}`)));
  root.append(chain);
  const bank = node('div', 'proof-bank');
  for (const id of [1, 2, 0]) {
    if (proofOrder.includes(id)) continue;
    bank.append(button(task.proof[id], 'proof-card', () => {
      proofOrder.push(id); feedback = null; renderInteraction();
      (root.querySelector('.proof-card') ?? $('proof-check'))?.focus({ preventScroll: true });
    }));
  }
  const actions = node('div', 'form-actions');
  const confirm = button('Проверить порядок', 'primary', () => {
    const wrong = proofOrder.findIndex((value, i) => value !== i);
    if (wrong >= 0) {
      setFeedback(`Проверь звено ${wrong + 1}. Какой факт должен быть установлен до него?`, 'error', true);
      return;
    }
    state.proof = true;
    state.reached = Math.max(state.reached, 2);
    save(); renderSteps(); renderInteraction();
    setFeedback('Цепочка готова. Теперь посмотри на плоский чертёж.', 'ok');
  }, { id: 'proof-check' });
  confirm.disabled = proofOrder.length < task.proof.length;
  actions.append(confirm);
  if (proofOrder.length) actions.append(button('Убрать последнее', 'quiet', () => { proofOrder.pop(); feedback = null; renderInteraction(); }));
  root.append(bank, actions);
}

function renderMethods(root) {
  root.append(node('p', '', 'Выбери, как связать известные и искомые величины на чертеже.'));
  const options = node('div', 'options');
  task.methods.forEach((text, i) => options.append(button(text, `option${state.method && task.method === i ? ' is-right' : ''}`, () => {
    methodChoice = i;
    if (i !== task.method) {
      setFeedback(task.methodHint, 'error', true);
      options.querySelectorAll('button').forEach((choice, n) => choice.classList.toggle('is-wrong', n === i));
      return;
    }
    state.method = true;
    state.reached = Math.max(state.reached, 3);
    save(); renderSteps(); renderInteraction();
    setFeedback('Способ подходит. Запиши вычисление и ответ.', 'ok');
    focus('to-answer');
  }, { 'aria-pressed': state.method ? task.method === i : methodChoice === i })));
  root.append(options);
  if (state.method) {
    options.querySelectorAll('button').forEach(choice => { choice.disabled = true; });
    const actions = node('div', 'form-actions');
    actions.append(button('К записи решения', 'primary', () => phaseTo(3), { id: 'to-answer' }));
    root.append(actions);
  }
}

function renderAnswer(root) {
  const form = node('form', 'solution-form');
  const reasoning = node('label', '', task.partA ? 'Обоснование пункта а' : 'Ход решения'), text = node('textarea');
  text.placeholder = 'Объясни, что ты построил и почему это помогает.';
  text.value = state.text;
  text.addEventListener('input', () => { state.text = text.value.slice(0, 3000); save(); });
  text.maxLength = 3000;
  reasoning.append(text);
  const result = node('label', '', task.partA ? 'Точный ответ к пункту б' : 'Точный ответ'), answer = node('input');
  answer.type = 'text'; answer.maxLength = 180; answer.autocomplete = 'off'; answer.value = state.answer;
  answer.placeholder = task.symbolic ? 'Выражение через a и b' : task.angle ? 'Угол или выражение для угла' : 'Число или точное выражение';
  answer.addEventListener('input', () => { state.answer = answer.value; save(); });
  result.append(answer);
  const explanation = task.angle ? 'Запись угла: например arctan(2), π/4 или 45°.' : 'Для дроби используй /, для корня √ или sqrt(...), для степени ^.';
  const note = node('p', 'param-note', explanation);
  const actions = node('div', 'form-actions');
  const check = button('Проверить ответ', 'primary', () => {});
  check.type = 'submit';
  actions.append(check);
  if (state.attempted) actions.append(button(showReview ? 'Скрыть разбор' : 'Показать разбор', 'quiet', toggleReview, { id: 'toggle-review' }));
  form.append(reasoning, result, note, actions);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const result = checkAnswer(task, answer.value);
    if (result.format) { setFeedback(result.format, 'error'); return; }
    state.attempted = true;
    state.correct = state.correct || result.correct;
    save(); renderNavigation(); renderSteps(); renderInteraction();
    setFeedback(result.correct ? 'Точный ответ совпал. Сверь своё обоснование с разбором.' : 'Значение не совпало. Проверь вычисления или открой разбор.', result.correct ? 'ok' : 'error', !result.correct);
    focus('toggle-review');
  });
  root.append(form);
}

function renderInteraction() {
  widgets = {};
  const root = $('interaction');
  root.replaceChildren();
  const title = $('step-title');
  if (phase === 0) {
    if (!state.target) {
      title.textContent = task.target.question;
      const options = node('div', 'options');
      task.target.options.forEach((text, i) => options.append(button(text, 'option', () => selectTarget(i), { 'aria-pressed': targetChoice === i })));
      const actions = node('div', 'form-actions');
      const confirm = button('Выбрать', 'primary', confirmTarget);
      confirm.disabled = targetChoice === undefined;
      actions.append(confirm);
      if (task.id === 1) root.append(node('p', '', 'Отметь две точки на чертеже или выбери отрезок ниже.'));
      root.append(options, actions);
    } else if (currentStep()) {
      title.textContent = `Построение ${state.built + 1} из ${task.steps.length}`;
      root.append(node('p', '', currentStep().prompt));
      const toolForm = node('div');
      renderTool(currentStep(), toolForm);
      root.append(toolForm);
    } else {
      title.textContent = 'Чертёж построен';
      root.append(node('p', '', 'Сформулируй, почему построенные объекты лежат в нужных плоскостях.'), button('К доказательству', 'primary', () => phaseTo(1)));
    }
  } else if (phase === 1) {
    title.textContent = 'Обоснуй построение';
    renderProof(root);
  } else if (phase === 2) {
    title.textContent = 'Реши плоскую задачу';
    renderMethods(root);
  } else {
    title.textContent = 'Запиши своё решение';
    renderAnswer(root);
  }
  $('own-answer').hidden = !(task.id >= 9 && phase < 3);
  $('hint').hidden = phase === 3 || (phase === 0 && state.target && !currentStep()) || (phase === 1 && state.proof) || (phase === 2 && state.method);
  $('hint').textContent = hintCount === 0 ? (phase === 0 ? 'Не вижу, с чего начать' : 'Нужна подсказка') : hintCount < 3 ? 'Следующая подсказка' : 'Скрыть подсказку';
  if (!hintCount || $('hint').hidden) $('hint-text').hidden = true;
  renderFeedback();
}

function renderReview() {
  const container = $('review');
  container.hidden = !showReview;
  container.replaceChildren();
  if (!showReview) return;
  const title = node('h3', '', 'Пошаговый разбор');
  title.id = 'review-title';
  const steps = node('ol');
  for (const explanation of task.solution) {
    const item = node('li');
    item.insertAdjacentHTML('beforeend', explanation);
    steps.append(item);
  }
  const exact = node('p', 'exact-answer');
  exact.append(node('strong', '', 'Ответ'));
  exact.insertAdjacentHTML('beforeend', task.exact);
  const controls = node('div', 'form-actions');
  controls.append(button(reviewStep < 0 ? 'Показать первое построение' : 'Следующее построение', 'quiet', () => {
    reviewStep++;
    flat = false;
    renderReview(); renderScene();
    $('drawing-title').scrollIntoView({ block: 'nearest' });
  }));
  controls.firstChild.disabled = reviewStep >= task.steps.length - 1;
  if (reviewStep >= 0) controls.append(button('Сначала', 'quiet', () => { reviewStep = -1; renderReview(); renderScene(); }));
  const source = node('a', '', task.source[0]);
  source.href = task.source[1]; source.target = '_blank'; source.rel = 'noopener noreferrer';
  container.append(title, steps, exact);
  if (reviewStep >= 0) container.append(node('p', '', task.steps[reviewStep].note));
  container.append(controls, node('p'));
  container.lastElementChild.append(source);
}

function toggleReview() {
  showReview = !showReview;
  if (!showReview) reviewStep = -1;
  renderReview(); renderInteraction(); renderScene();
  if (showReview) $('review').scrollIntoView({ block: 'nearest' });
  focus('toggle-review');
}

function showHint() {
  const textBox = $('hint-text');
  if (hintCount === 3) {
    hintCount = 0; hintArea = ''; preview = null; textBox.hidden = true;
    renderInteraction(); renderScene(); return;
  }
  const tier = hintCount++;
  state.help[Math.min(phase, 2)]++;
  save();
  let text;
  if (phase === 0 && !state.target) {
    text = task.hints[tier];
    hintArea = tier > 0 ? task.hintLayer : '';
  } else if (phase === 0) {
    const step = currentStep();
    if (tier === 0) text = 'Какие данные уже отмечены на чертеже? ' + step.prompt;
    if (tier === 1) {
      hintArea = state.built ? task.steps[state.built - 1].show : task.hintLayer;
      text = `Посмотри на выделенную область. Здесь пригодится инструмент «${tools[step.kind].label}».`;
    }
    if (tier === 2) {
      tool = step.kind; fieldValues = [...step.args]; face = step.face; fraction = step.fraction ? String(step.fraction) : '';
      preview = build(model, step.kind, { ids: step.args, faceIndex: step.face, fraction: step.fraction, slide: model.slice });
      text = step.kind === 'slide' ? 'Пробное сечение на рисунке показывает направление. Подвигай свой ползунок до равных объёмов.' : 'На чертеже отмечен пробный ход. Проверь отмеченные точки и нажми «Построить», чтобы выполнить его.';
    }
  } else if (phase === 1) {
    text = ['Начни с факта, следующего прямо из условия или первого построения.', 'Сравни, какие утверждения используют результат предыдущего шага.', `Начни так: ${task.proof[0]}`][tier];
  } else {
    text = ['Какие величины лежат в выбранной плоскости? Проверь, что искомый отрезок или угол на ней виден.', task.methodHint, task.methods[task.method]][tier];
  }
  renderInteraction(); renderScene();
  textBox.textContent = text;
  textBox.hidden = false;
}

function openReport() {
  const content = $('report-content');
  const count = rows.filter(row => row.correct).length;
  const table = node('table', 'report-table'), head = table.createTHead().insertRow();
  for (const label of ['Задача', 'Построение', 'Обоснование', 'Счёт']) head.append(node('th', '', label));
  const body = table.createTBody();
  datasets.forEach((entry, i) => {
    const row = body.insertRow(), record = rows[i];
    row.insertCell().textContent = `${entry.id}. ${entry.short}${record.correct ? ' ✓' : ''}`;
    record.help.forEach((hints, step) => {
      const cell = row.insertCell();
      const complete = [record.built === entry.steps.length, record.proof, record.method && record.correct][step];
      cell.textContent = hints || record.errors[step] ? `${hints} / ${record.errors[step]}` : complete ? '✓' : '—';
    });
  });
  content.replaceChildren(node('p', '', `Точный ответ получен в ${count} из ${datasets.length} задач.`), node('p', '', 'В ячейках указано число подсказок / число ошибок. Галочка отмечает шаг, пройденный самостоятельно.'), table);
  $('report').showModal();
}

function render() {
  renderNavigation(); renderProblem(); renderSteps(); renderInteraction(); renderReview(); renderScene();
  if (!hintCount) $('hint-text').hidden = true;
}

$('sources-list').append(...datasets.map(entry => {
  const item = node('li'), link = node('a', '', entry.source[0]);
  link.href = entry.source[1]; link.target = '_blank'; link.rel = 'noopener noreferrer';
  item.append(link); return item;
}));
$('model-view').onclick = () => { flat = false; renderScene(); };
$('plane-view').onclick = () => { flat = true; renderScene(); };
$('plane-select').onchange = event => { viewIndex = Number(event.target.value); renderScene(); };
$('view-top').onclick = () => drawing.top();
$('zoom-in').onclick = () => drawing.scaleBy(1.17);
$('zoom-out').onclick = () => drawing.scaleBy(1 / 1.17);
$('reset-view').onclick = () => { flat = false; drawing.reset(); renderScene(); };
$('opacity').onclick = () => {
  drawing.transparent = !drawing.transparent;
  $('opacity').setAttribute('aria-pressed', drawing.transparent);
  drawing.render();
};
$('own-answer').onclick = () => phaseTo(3);
$('hint').onclick = showHint;
$('progress').onclick = openReport;
$('close-report').onclick = () => $('report').close();
window.addEventListener('hashchange', () => { if (numberFromHash()) openTask(Number(numberFromHash()) - 1); });
openTask(index);
