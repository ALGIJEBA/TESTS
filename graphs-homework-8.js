/* Confirmed homework, 2026-12-04, project «8 класс». No answers disclosed. Square-root preparation: confirmed source, 2026-12-10. */
(()=>{'use strict';
 const previous=theoryPanel;
 theoryPanel=function(topic){
  const panel=previous(topic);
  if(topic.extra!==grade8FunctionsIndex)return panel;
  const homework=document.createElement('section');
  homework.id='graphs-homework-8';homework.className='section';
  homework.innerHTML=`<h2>Построение графиков функций · ДЗ</h2>
  <p>8 класс · Базовый уровень</p>
  <div class="triangle-theory"><strong>Памятка: y = kx + b</strong>Выбери x, подставь в формулу и вычисли y. Запиши пары (x; y) в таблицу, отметь точки на координатной плоскости. График линейной функции — прямая.</div>
  <article class="card"><h3>1. Построй графики</h3><p>Для каждой функции составь таблицу значений и построй график в тетради.</p>
  <ul><li>y = x + 1 при x = −1, 0, 1.</li><li>y = 2x при x = −1, 0, 1.</li><li>y = −x + 3 при x = 0, 1, 3.</li><li>y = 2x − 2 при x = 0, 1, 2.</li></ul></article>
  <article class="card"><h3>2. Прочитай график</h3><p>Построй график y = x + 3 и ответь на вопросы.</p><ol><li>Чему равен y при x = 2?</li><li>При каком x значение y равно 4?</li><li>В какой точке график пересекает ось Oy?</li></ol></article>
  <article class="card"><h3>3. Стоимость печати</h3><p>Печать одной страницы стоит 5 рублей. Пусть x — число страниц, y — стоимость печати в рублях.</p><ol><li>Запиши формулу зависимости y от x.</li><li>Заполни таблицу.</li><li>Построй график зависимости.</li><li>Сколько стоит печать 6 страниц?</li></ol>
  <table class="learning-table"><caption>Число страниц и стоимость</caption><thead><tr><th scope="col">x, страниц</th><th scope="col">0</th><th scope="col">1</th><th scope="col">2</th><th scope="col">4</th></tr></thead><tbody><tr><th scope="row">y, рублей</th><td>0</td><td>?</td><td>?</td><td>?</td></tr></tbody></table><p>Число страниц — целое неотрицательное число. Отмечай отдельные точки и не соединяй их линией.</p></article>
  <article class="card" id="square-root-preparation"><h3>К новой функции · Заметь закономерность</h3>
  <p>Функция проходит через точки: (0; 0), (1; 1), (4; 2), (9; 3), (16; 4).</p>
  <p>Заполни таблицу.</p>
  <table class="learning-table"><caption>Зависимость x и y</caption><thead><tr><th scope="col">x</th><th scope="col">0</th><th scope="col">1</th><th scope="col">4</th><th scope="col">9</th><th scope="col">16</th></tr></thead><tbody><tr><th scope="row">y</th><td>0</td><td>?</td><td>?</td><td>?</td><td>?</td></tr></tbody></table>
  <ol><li>Как связаны x и y?</li><li>Почему x растёт неравномерно, а y каждый раз увеличивается на 1?</li><li>Может ли y быть отрицательным, если это арифметический квадратный корень?</li><li>Какое y соответствует x = 25?</li></ol>
  <p>Подсказка: сравни 1², 2², 3², 4².</p><p>Подумай: будет ли график этой зависимости прямой?</p></article>`;
  panel.prepend(homework);return panel;
 };
})();
