import { Drawing } from './ege-view.js?v=2';
import { normalizeDecimal, shortGroups, shortModel, shortTasks } from './ege-short-tasks.js';

const $ = id => document.getElementById(`short-${id}`);
const storage = 'physmath.stereometry.short.v1';
const taskCount = shortTasks.length;
const perGroup = taskCount / shortGroups.length;
const blankExam = () => ({ drafts: {}, finished: false });
const blankStudy = () => ({ draft: '', correct: false, attempted: false, built: false, buildHints: 0, buildErrors: 0, mathHints: 0, mathErrors: 0 });
const hashIndex = () => /^#short-(\d{1,2})$/.exec(location.hash)?.[1];

function restore() {
  try { return JSON.parse(localStorage.getItem(storage)) ?? {}; }
  catch { return {}; }
}

function node(tag, name, text) {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text !== undefined) element.textContent = text;
  return element;
}

function button(text, style, action) {
  const control = node('button', style, text);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

function sourceLink([name, url]) {
  const link = node('a', '', name);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

const sameIds = (a, b) => a.length === b.length && a.every(id => b.includes(id));

export function createShortLab() {
  const saved = restore();
  const studies = shortTasks.map((task, i) => ({ ...blankStudy(), ...saved.studies?.[i] }));
  let exam = { ...blankExam(), ...saved.exam };
  const attempts = Array.isArray(saved.attempts) ? saved.attempts : [];
  let mode = saved.mode === 'exam' ? 'exam' : 'study';
  let index = 0, last = Number(saved.index) || 0;
  let task, record, model, layerHint, level, showReview, showMathHint, exploded;
  let selection, edge, face, flat, planeIndex, aboutAnswer, aboutBuild;
  const drawing = new Drawing($('drawing'), onPick);

  function save() {
    try { localStorage.setItem(storage, JSON.stringify({ studies, exam, attempts, mode, index })); }
    catch { /* The lab still works when storage is disabled. */ }
  }

  function answers() { return shortTasks.map((_, i) => normalizeDecimal(exam.drafts[i] ?? '')); }
  function examScore() { return answers().filter((value, i) => value === shortTasks[i].answer).length; }
  function filledCount() { return answers().filter(value => value !== null).length; }

  function openTask(next, { navigate = false, focus = false } = {}) {
    if (!shortTasks[next]) return;
    index = last = next;
    task = shortTasks[index];
    record = studies[index];
    model = shortModel(task);
    level = 0;
    layerHint = false;
    showMathHint = false;
    aboutAnswer = null;
    aboutBuild = null;
    showReview = mode === 'exam' && exam.finished;
    selection = [];
    edge = null;
    face = undefined;
    flat = showReview;
    planeIndex = 0;
    exploded = false;
    if (navigate) history.replaceState(null, '', `#short-${index + 1}`);
    drawing.reset();
    render();
    save();
    if (focus) {
      $('problem-title').focus({ preventScroll: true });
      $('problem-title').scrollIntoView({ block: 'nearest' });
    }
  }

  function openFromHash() {
    const fromHash = Number(hashIndex()) - 1;
    const next = shortTasks[fromHash] ? fromHash : shortTasks[last] ? last : 0;
    if (!task || next !== index) openTask(next);
    else renderSketch();
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    openTask(index);
  }

  function feedback(el, data) {
    el.hidden = !data;
    el.textContent = data?.message ?? '';
    el.dataset.kind = data?.kind ?? '';
  }

  function renderProgress() {
    $('progress-count').textContent = `${mode === 'exam' ? exam.finished ? examScore() : filledCount() : studies.filter(item => item.correct).length} из ${taskCount}`;
  }

  function renderNavigation() {
    const group = Math.floor(index / perGroup);
    $('group').value = String(group);
    $('study').setAttribute('aria-pressed', mode === 'study');
    $('check').setAttribute('aria-pressed', mode === 'exam');
    const values = mode === 'exam' ? answers() : null;
    const start = group * perGroup;
    $('task-list').replaceChildren(...shortTasks.slice(start, start + perGroup).map((entry, pos) => {
      const i = start + pos;
      const solved = mode === 'study' ? studies[i].correct : exam.finished && values[i] === entry.answer;
      const typed = mode === 'exam' && !exam.finished && values[i] !== null;
      const control = button('', `task-choice${solved ? ' is-done' : typed ? ' is-saved' : ''}`, () => openTask(i, { navigate: true, focus: true }));
      control.append(node('strong', '', String(i + 1)), node('span', '', entry.title));
      control.setAttribute('aria-label', `Задача ${i + 1}. ${entry.title}${solved ? '. Решена' : typed ? '. Ответ записан' : ''}`);
      if (i === index) control.setAttribute('aria-current', 'step');
      return control;
    }));
    $('previous').disabled = index === 0;
    $('next').textContent = index === taskCount - 1 ? 'Итоги работы' : 'Следующая →';
    $('finish').hidden = mode !== 'exam' || exam.finished;
    $('sources').closest('details').hidden = mode === 'exam' && !exam.finished;
    renderProgress();
  }

  function renderProblem() {
    $('task-index').textContent = `Задача ${index + 1} из ${taskCount}`;
    $('model-name').textContent = task.type;
    $('problem-title').textContent = task.title;
    $('given').innerHTML = task.given;
    $('question').innerHTML = task.question;
    $('degree').hidden = !task.angle;
    $('answer').value = mode === 'exam' ? exam.drafts[index] ?? '' : record.draft;
    $('answer').readOnly = mode === 'exam' && exam.finished;
    $('submit').hidden = $('answer').readOnly;
    $('submit').textContent = mode === 'exam' ? 'Записать ответ' : 'Проверить ответ';
    renderAnswer();
  }

  function renderAnswer() {
    const area = $('after-answer');
    area.replaceChildren();
    if (mode === 'exam' && exam.finished) {
      const value = normalizeDecimal(exam.drafts[index] ?? '');
      const correct = value === task.answer;
      const message = value === null ? 'Задача пропущена.' : correct ? 'Верный ответ.' : 'Ответ не совпал.';
      feedback($('answer-feedback'), { message, kind: correct ? 'ok' : 'error' });
      area.append(button('Начать новую проверку', 'quiet', () => {
        exam = blankExam(); openTask(0, { navigate: true, focus: true });
      }));
    } else {
      feedback($('answer-feedback'), aboutAnswer);
      if (mode === 'study' && record.attempted) {
        area.append(button(showReview ? 'Скрыть разбор' : 'Показать разбор', 'quiet', () => setReview(!showReview)));
      }
      if (mode === 'study' && !record.correct && record.mathErrors) {
        area.append(button(showMathHint ? 'Скрыть подсказку к расчёту' : 'Подсказка к расчёту', 'text-button', () => {
          showMathHint = !showMathHint;
          if (showMathHint) { record.mathHints++; save(); }
          renderAnswer();
        }));
        if (showMathHint) area.append(node('p', 'hint-text', task.mathHint));
      }
    }
  }

  function renderCoach() {
    $('coach').hidden = mode === 'exam';
    if (mode === 'exam') return;
    const area = $('build');
    area.replaceChildren();
    feedback($('build-feedback'), aboutBuild);
    $('hint-text').hidden = level === 0 || record.built;
    $('hint-text').textContent = task.hints[level - 1] ?? '';
    if (record.built) {
      const actions = node('div', 'form-actions');
      actions.append(button('Развернуть построение', 'quiet', () => {
        flat = true; planeIndex = 0; renderSketch();
        $('drawing-title').scrollIntoView({ block: 'nearest' });
      }));
      if (task.split) actions.append(button(exploded ? 'Соединить части' : 'Раздвинуть части', 'quiet', toggleSplit));
      area.append(node('p', '', task.options[0] + '.'), actions);
      return;
    }
    area.append(node('p', '', 'Выбери ключевое построение или отметь его на чертеже.'));
    const choices = node('div', 'options');
    const order = [[1, 0, 2], [2, 1, 0], [0, 2, 1]][index % 3];
    for (const id of order) choices.append(button(task.options[id], 'option', () => chooseBuild(id === 0)));
    area.append(choices);
    const hint = button(['Не вижу, с чего начать', 'Следующая подсказка', 'Следующая подсказка', 'Скрыть подсказки'][level], 'text-button', giveHint);
    hint.id = 'short-hint';
    area.append(hint);
  }

  function giveHint() {
    level = (level + 1) % 4;
    if (level) { record.buildHints++; save(); }
    layerHint = level >= 2;
    renderCoach(); renderSketch();
    $('hint')?.focus({ preventScroll: true });
  }

  function chooseBuild(correct) {
    if (correct) {
      record.built = true;
      aboutBuild = { message: task.why, kind: 'ok' };
      layerHint = false;
      selection = [];
      edge = null;
      face = undefined;
    } else {
      record.buildErrors++;
      aboutBuild = { message: 'Проверь, связывает ли выбранный ход данные с тем, что нужно найти. Можно открыть первую подсказку.', kind: 'error' };
    }
    save(); renderCoach(); renderSketch();
    if (correct) $('build').querySelector('button').focus({ preventScroll: true });
  }

  function onPick({ point, edge: pickedEdge, face: pickedFace }) {
    if (point) {
      face = undefined;
      selection = selection.includes(point) ? selection.filter(id => id !== point) : [...selection, point].slice(-Math.max(3, task.pick.length));
      edge = selection.length >= 2 ? selection.slice(-2) : null;
    } else if (pickedEdge) {
      face = undefined;
      edge = pickedEdge;
      selection = [...pickedEdge];
    } else if (pickedFace !== undefined) {
      edge = null;
      face = pickedFace;
      selection = [...model.faces[pickedFace]];
      planeIndex = hasConstruction() ? model.views.length : 0;
    }
    const candidates = [selection, selection.slice(-task.pick.length)];
    if (mode === 'study' && !record.built && candidates.some(ids => sameIds(ids, task.pick))) chooseBuild(true);
    else renderSketch();
  }

  function renderInspector() {
    const select = $('highlight');
    const root = [new Option('Ребро или грань', '')];
    for (const [label, items, prefix] of [['Рёбра', model.edges, 'edge'], ['Грани', model.faces, 'face']]) {
      const group = node('optgroup'); group.label = label;
      items.forEach((ids, i) => group.append(new Option(ids.join(''), `${prefix}-${i}`)));
      if (items.length) root.push(group);
    }
    select.replaceChildren(...root);
    $('highlight').parentElement.hidden = root.length === 1;
  }

  function hasConstruction() { return showReview || (mode === 'study' && (record.built || level === 3)); }

  function renderSketch() {
    const keyVisible = hasConstruction();
    const views = keyVisible ? [...model.views] : [];
    if (face !== undefined) views.push({ title: 'Выбранная грань', frame: model.faces[face] });
    if (!views.length) flat = false;
    planeIndex = Math.min(planeIndex, Math.max(0, views.length - 1));
    const currentView = flat ? views[planeIndex] : null;
    $('model-view').setAttribute('aria-pressed', !flat);
    $('flat-view').setAttribute('aria-pressed', flat);
    $('flat-view').disabled = views.length === 0;
    $('top').disabled = flat;
    $('opacity').disabled = flat;
    $('plane-wrap').hidden = !flat || views.length <= 1;
    $('mode-label').textContent = currentView?.title ?? 'Перетащи, чтобы повернуть';
    const picker = $('plane');
    if (picker.options.length !== views.length || views.some((item, i) => picker.options[i]?.text !== item.title)) {
      picker.replaceChildren(...views.map((item, i) => new Option(item.title, String(i))));
    }
    picker.value = String(planeIndex);
    const markedEdge = edge ? model.edges.findIndex(ids => sameIds(ids, edge)) : -1;
    $('highlight').value = face !== undefined ? `face-${face}` : markedEdge >= 0 ? `edge-${markedEdge}` : '';
    const layers = [model.layers.base, layerHint && !keyVisible && model.layers.hint, keyVisible && model.layers.key];
    drawing.setScene(model, { layers, selection, highlight: edge, face, frame: currentView?.frame, pickEdges: true });
  }

  function setReview(next) {
    showReview = next;
    if (exploded && !next) {
      exploded = false; model = shortModel(task); face = undefined; renderInspector();
    }
    flat = next;
    planeIndex = 0;
    renderReview(); renderAnswer(); renderSketch();
    if (next) $('review').scrollIntoView({ block: 'nearest' });
  }

  function toggleSplit() {
    exploded = !exploded;
    model = shortModel(task, exploded);
    face = undefined; edge = null; selection = []; flat = false;
    renderInspector(); renderReview(); renderCoach(); renderSketch();
    $('drawing-title').scrollIntoView({ block: 'nearest' });
  }

  function renderReview() {
    const area = $('review');
    area.hidden = !showReview;
    area.replaceChildren();
    if (!showReview) return;
    const steps = node('ol');
    task.solution.forEach(statement => {
      const item = node('li'); item.innerHTML = statement; steps.append(item);
    });
    const output = task.answer.replace('.', ',') + (task.angle ? '°' : '');
    const actions = node('div', 'form-actions');
    actions.append(button('Показать построение в 3D', 'quiet', () => {
      flat = false; renderSketch(); $('drawing-title').scrollIntoView({ block: 'nearest' });
    }), button('Открыть плоский чертёж', 'quiet', () => {
      flat = true; planeIndex = 0; renderSketch(); $('drawing-title').scrollIntoView({ block: 'nearest' });
    }));
    if (task.split) actions.append(button(exploded ? 'Соединить части' : 'Раздвинуть части', 'quiet', toggleSplit));
    const source = node('p'); source.append(sourceLink(task.source));
    area.append(node('h3', '', 'Разбор'), steps, node('p', 'exact-answer', `Ответ ${output}`), actions, source);
  }

  function submitAnswer(event) {
    event.preventDefault();
    if (mode === 'exam' && exam.finished) return;
    const value = normalizeDecimal($('answer').value);
    if (value === null) {
      aboutAnswer = { message: 'Запиши целое число или конечную десятичную дробь. Можно использовать запятую или точку.', kind: 'error' };
    } else if (mode === 'exam') {
      exam.drafts[index] = $('answer').value;
      aboutAnswer = { message: 'Ответ записан. Разбор откроется после завершения проверки.', kind: 'ok' };
    } else {
      const correct = value === task.answer;
      record.attempted = true;
      record.correct ||= correct;
      if (!correct) record.mathErrors++;
      aboutAnswer = { message: correct ? 'Верный ответ. Сверь способ решения с разбором.' : 'Ответ не совпал. Можно проверить расчёт или открыть разбор.', kind: correct ? 'ok' : 'error' };
    }
    save(); renderAnswer(); renderNavigation();
  }

  function finish() {
    if (exam.finished) return;
    exam.finished = true;
    attempts.push({ score: examScore(), filled: filledCount() });
    openTask(index);
    openReport();
  }

  function openReport() {
    const area = $('report-content');
    const checking = mode === 'exam';
    const score = exam.finished ? examScore() : null;
    const intro = checking ? score !== null ? `Верных ответов ${score} из ${taskCount} (${score * 5}%). Записано ответов ${filledCount()}.` : `Записано ${filledCount()} из ${taskCount} ответов. Баллы появятся после завершения проверки.` : `Верных ответов ${studies.filter(item => item.correct).length} из ${taskCount}.`;
    const table = node('table', 'report-table'), header = table.createTHead().insertRow();
    for (const title of checking ? ['Задача', 'Результат'] : ['Задача', 'Построение', 'Вычисления']) header.append(node('th', '', title));
    const tbody = table.createTBody();
    const summarize = (count, errors, done) => count || errors ? `Подсказки ${count} · ошибки ${errors}` : done ? 'Самостоятельно' : '—';
    for (const [i, entry] of shortTasks.entries()) {
      const row = tbody.insertRow(), saved = studies[i], value = normalizeDecimal(exam.drafts[i] ?? '');
      row.insertCell().append(button(`${i + 1}. ${entry.title}`, 'text-button', () => {
        $('report').close(); openTask(i, { navigate: true, focus: true });
      }));
      if (checking) row.insertCell().textContent = value === null ? 'Пропущено' : score === null ? 'Записано' : value === entry.answer ? 'Верно' : 'Ошибка';
      else {
        row.insertCell().textContent = summarize(saved.buildHints, saved.buildErrors, saved.built);
        row.insertCell().textContent = summarize(saved.mathHints, saved.mathErrors, saved.correct);
      }
    }
    area.replaceChildren(node('p', '', intro), table);
    if (checking && attempts.length > 1) area.append(node('p', '', `Предыдущая завершённая попытка — ${attempts[attempts.length - (exam.finished ? 2 : 1)].score} из ${taskCount}.`));
    $('report').showModal();
  }

  function render() {
    renderNavigation(); renderProblem(); renderCoach(); renderReview(); renderInspector(); renderSketch();
  }

  $('study').onclick = () => setMode('study');
  $('check').onclick = () => setMode('exam');
  $('group').replaceChildren(...shortGroups.map((label, i) => new Option(label, String(i))));
  $('group').onchange = event => openTask(Number(event.target.value) * perGroup, { navigate: true });
  $('previous').onclick = () => openTask(index - 1, { navigate: true, focus: true });
  $('next').onclick = () => index === taskCount - 1 ? openReport() : openTask(index + 1, { navigate: true, focus: true });
  $('finish').onclick = finish;
  $('progress').onclick = openReport;
  $('close-report').onclick = () => $('report').close();
  $('answer-form').addEventListener('submit', submitAnswer);
  $('answer').addEventListener('input', () => {
    const input = $('answer').value;
    if (mode === 'exam') {
      exam.drafts[index] = input;
      renderNavigation();
    } else record.draft = input;
    aboutAnswer = null;
    feedback($('answer-feedback'), null);
    save();
  });
  $('highlight').onchange = event => {
    const [type, i] = event.target.value.split('-');
    if (type === 'edge') onPick({ edge: model.edges[i] });
    else if (type === 'face') onPick({ face: Number(i) });
    else { edge = null; face = undefined; selection = []; renderSketch(); }
  };
  $('model-view').onclick = () => { flat = false; renderSketch(); };
  $('flat-view').onclick = () => { flat = true; renderSketch(); };
  $('plane').onchange = event => { planeIndex = Number(event.target.value); renderSketch(); };
  $('zoom-in').onclick = () => drawing.scaleBy(1.17);
  $('zoom-out').onclick = () => drawing.scaleBy(1 / 1.17);
  $('top').onclick = () => drawing.top();
  $('opacity').onclick = () => {
    drawing.transparent = !drawing.transparent;
    $('opacity').setAttribute('aria-pressed', drawing.transparent);
    drawing.render();
  };
  $('reset-view').onclick = () => { flat = false; selection = []; edge = null; face = undefined; drawing.reset(); renderSketch(); };
  $('sources').append(...shortTasks.map(entry => {
    const item = node('li'); item.append(sourceLink(entry.source)); return item;
  }));

  return { openFromHash };
}
