import { chapters, finalQuestions } from './decimal-curriculum.js';
import { renderers, el, button, form, installDrag } from './decimal-interactions.js';
import { equalDecimal, equalFraction } from './decimal-model.js';

const root = document.getElementById('decimal-course');
const key = 'physmath.decimals.course.v1';
const items = chapters.flatMap((chapter, unit) => chapter.cards.map((card, index) => ({ ...card, unit, index })));
const itemById = new Map(items.map(item => [item.id, item]));

function restore() {
  try { return JSON.parse(localStorage.getItem(key)) ?? {}; }
  catch { return {}; }
}

const saved = restore();
saved.entries ??= {};
saved.completed ??= {};
saved.quiz ??= { position: 0, answers: [], drafts: {} };
let item = items[0], drop, level = 0, caption = '', outcome = '', focusNext = '', quizOpen = false;

function save() {
  try { localStorage.setItem(key, JSON.stringify(saved)); }
  catch { /* The course remains available in this tab. */ }
}

root.innerHTML = `<header class="dc-header">
  <a class="dc-brand" href="../index.html#pm/home">PHYS&amp;MATH</a>
  <a class="dc-back" href="../index.html#pm/labs/6/math">← Лаборатории 6 класса</a>
</header>
<main class="dc-main">
  <div class="dc-hero"><div><p class="dc-topic">Математика · 6 класс</p><h1>Десятичные дроби</h1><p>Собери число на модели, прочитай запись и попробуй вычислить самостоятельно.</p></div><p class="dc-progress" id="dc-progress"></p></div>
  <nav class="dc-chapters" id="dc-chapters" aria-label="Темы лаборатории"></nav>
  <div id="dc-exercise">
    <div class="dc-tools"><label for="dc-example-list">Задание в теме</label><select id="dc-example-list"></select></div>
    <div class="dc-board">
      <section class="dc-card dc-figure" aria-labelledby="dc-model-title"><h2 id="dc-model-title">Модель</h2><div id="dc-model"></div></section>
      <section class="dc-card dc-activity" aria-labelledby="dc-title">
        <div class="dc-question-head"><p id="dc-unit" class="dc-topic"></p><h2 id="dc-title" tabindex="-1"></h2><p id="dc-prompt"></p></div>
        <div class="dc-question-body"><div id="dc-work"></div>
          <div class="dc-feedback" id="dc-feedback" role="status" hidden></div>
          <div id="dc-hint" class="dc-tip" aria-live="polite"></div>
          <div id="dc-review" class="dc-review" hidden></div>
        </div>
      </section>
    </div>
    <div class="dc-navigation" id="dc-navigation"></div>
  </div>
  <section id="dc-final" class="dc-card dc-quiz" aria-label="Итоговая проверка" hidden></section>
</main>`;

const $ = id => document.getElementById('dc-' + id);
installDrag(root, (value, target) => drop?.(value, target));

function routeTo(id, options = {}) {
  focusNext = options.focus ? 'title' : '';
  if (options.repeat && itemById.has(id)) {
    const target = itemById.get(id);
    saved.entries[id] = id === 'sub-borrow' ? { stage: target.data.plan.actions.findIndex(action => action.kind === 'borrow') } : {};
  }
  const hash = `#course/${id}`;
  if (location.hash === hash) route();
  else location.hash = hash;
}

function route() {
  if (!/^#course(?:\/|$)/.test(location.hash)) { drop = null; return; }
  const request = location.hash.split('/')[1];
  quizOpen = request === 'itog';
  if (!quizOpen) {
    item = itemById.get(request) ?? itemById.get(saved.last) ?? items[0];
    saved.last = item.id;
  }
  level = 0; caption = ''; outcome = ''; drop = null;
  save(); render();
  if (focusNext && !quizOpen) { $('title').focus({ preventScroll: true }); $('title').scrollIntoView({ block: 'nearest' }); }
  focusNext = '';
}

function renderNav() {
  const controls = [];
  chapters.forEach((unit, index) => controls.push(button(unit.title, () => routeTo(unit.cards[0].id), { pressed: !quizOpen && item.unit === index })));
  controls.push(button('Итог · 7', () => routeTo('itog'), { pressed: quizOpen }));
  $('chapters').replaceChildren(...controls);
  $('progress').textContent = `Пройдено ${items.filter(entry => saved.completed[entry.id]).length} из ${items.length}`;
}

function note(message, kind = '') {
  caption = message; outcome = kind;
  const target = $('feedback');
  target.hidden = !message;
  target.textContent = message;
  target.dataset.kind = kind;
}

function render() {
  renderNav();
  $('exercise').hidden = quizOpen; $('final').hidden = !quizOpen;
  if (quizOpen) { renderQuiz(); return; }
  renderLesson();
}

function renderLesson() {
  const data = item.data, unit = chapters[item.unit];
  const mem = saved.entries[item.id] ??= {};
  const options = $('example-list');
  if (options.dataset.unit !== String(item.unit)) {
    options.dataset.unit = String(item.unit);
    options.replaceChildren(...unit.cards.map((card, i) => new Option(`${i + 1}. ${card.title}`, card.id)));
  }
  options.value = item.id;
  options.onchange = () => routeTo(options.value);
  $('unit').textContent = `${unit.title} · задание ${item.index + 1} из ${unit.cards.length}`;
  $('title').textContent = item.title;
  $('prompt').textContent = item.prompt;
  $('model-title').textContent = item.kind === 'column' ? 'Разрядная таблица' : 'Модель';
  const model = $('model'), work = $('work');
  model.replaceChildren(); work.replaceChildren();
  let hints = [];
  const ctx = {
    model, work, mem, data, level, done: Boolean(mem.done), save,
    warn: message => note(message, 'error'), hints: (...steps) => { hints = steps; },
    refresh(message) {
      const focused = document.activeElement?.getAttribute('aria-label');
      if (message) { caption = message; outcome = 'ok'; level = 0; }
      else if (outcome === 'error') { caption = ''; outcome = ''; }
      save(); renderLesson();
      if (focused) root.querySelector(`[aria-label="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
    },
    finish() {
      mem.done = true; saved.completed[item.id] = true;
      level = 0; caption = 'Готово. Сверь действие с записью.'; outcome = 'ok';
      save(); render();
    }
  };
  renderers[item.kind](ctx);
  drop = ctx.done ? null : ctx.drop;
  note(caption, outcome);

  const hint = $('hint'); hint.replaceChildren(); hint.hidden = ctx.done || !hints.length;
  if (!hint.hidden) {
    const trigger = button(['Напомни, как', 'Подсветить на модели', 'Показать один шаг', 'Скрыть подсказку'][level], () => {
      level = (level + 1) % 4;
      renderLesson();
      $('hint').querySelector('button').focus({ preventScroll: true });
    }, { kind: 'dc-text' });
    hint.append(trigger);
    if (level && hints[level - 1]) hint.append(el('p', 'dc-hint-text' + (level === 3 ? ' dc-hint-example' : ''), hints[level - 1]));
  }
  const review = $('review'); review.hidden = !ctx.done;
  if (ctx.done) {
    review.replaceChildren(el('h3', '', 'Что получилось'));
    const line = el('p'); line.innerHTML = item.why; review.append(line);
  }
  const index = items.indexOf(item);
  const navigation = $('navigation');
  navigation.replaceChildren(button('← Предыдущее задание', () => routeTo(items[index - 1].id, { focus: true }), { disabled: index === 0 }),
    button('Начать этот пример заново', () => { saved.entries[item.id] = {}; level = 0; caption = ''; outcome = ''; save(); renderLesson(); }),
    button(index === items.length - 1 ? 'К итоговой проверке →' : 'Следующее задание →', () => routeTo(index === items.length - 1 ? 'itog' : items[index + 1].id, { focus: true }), { kind: ctx.done ? 'dc-primary' : 'dc-quiet' }));
}

function renderQuiz() {
  drop = null;
  const quiz = saved.quiz;
  const panel = $('final'); panel.replaceChildren(el('p', 'dc-topic', 'Итоговая проверка'));
  const reset = () => { saved.quiz = { position: 0, answers: [], drafts: {} }; save(); renderQuiz(); };
  if (quiz.position >= finalQuestions.length) {
    const score = quiz.answers.filter(Boolean).length;
    panel.append(el('h2', '', `Правильно ${score} из ${finalQuestions.length}`));
    const list = el('ul', 'dc-report');
    finalQuestions.forEach((question, i) => {
      const row = el('li', '', `${question.topic} · ${quiz.answers[i] ? 'верно' : 'повторить'}`);
      if (!quiz.answers[i]) row.append(button('Открыть упражнение', () => routeTo(question.repeat, { repeat: true, focus: true })));
      list.append(row);
    });
    panel.append(list, button('Пройти итог ещё раз', reset, { kind: 'dc-primary' }));
    return;
  }

  const i = quiz.position, exercise = finalQuestions[i], mem = quiz.drafts[i] ??= {};
  panel.append(el('h2', '', `${i + 1} из ${finalQuestions.length} · ${exercise.topic}`));
  const prompt = el('p', 'dc-instruction'); prompt.innerHTML = exercise.prompt; panel.append(prompt);
  if (i < quiz.answers.length) {
    const review = el('div', 'dc-review');
    const good = quiz.answers[i];
    review.append(el('h3', '', good ? 'Верно' : 'Разбор'));
    const line = el('p'); line.innerHTML = exercise.why; review.append(line); panel.append(review);
    const row = el('div', 'dc-actions');
    if (!good) row.append(button(exercise.repeat === 'sub-borrow' ? 'Повторить обмен целой на доли' : 'Повторить этот шаг', () => routeTo(exercise.repeat, { repeat: true, focus: true })));
    row.append(button(i + 1 === finalQuestions.length ? 'Показать итог' : 'Следующий вопрос', () => { quiz.position++; save(); renderQuiz(); }, { kind: 'dc-primary' }));
    panel.append(row);
    return;
  }

  const feedback = el('p', 'dc-feedback'); feedback.hidden = true; feedback.setAttribute('role', 'status');
  const fields = exercise.fraction ? [{ label: 'Числитель' }, { label: 'Знаменатель' }] : exercise.fields;
  form({ work: panel, mem, save, done: false }, fields, values => {
    const missing = values.findIndex(value => !value.trim() || !/^\d+(?:[,.]\d+)?$/.test(value.trim()));
    if (missing !== -1) { feedback.hidden = false; feedback.textContent = 'Заполни все поля числами.'; return missing; }
    if (exercise.fraction && (!values.every(value => /^\d+$/.test(value.trim())) || /^0+$/.test(values[1].trim()))) {
      feedback.hidden = false; feedback.textContent = 'В дроби нужны целые числа и положительный знаменатель.'; return 1;
    }
    quiz.answers.push(exercise.fraction ? equalFraction(...values, ...exercise.fraction) : exercise.fields.every((field, j) => equalDecimal(values[j], field.answer)));
    save(); renderQuiz();
  }, { fraction: Boolean(exercise.fraction) });
  panel.append(feedback);
}

window.addEventListener('hashchange', route);
route();
