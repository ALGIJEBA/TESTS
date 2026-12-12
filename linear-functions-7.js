/* Source: confirmed lesson, 2026-12-12, libfile_d5dc36a609088191b8566893d43832b4.
   Personal profile data omitted. Open tasks retain their conditions; numeric tuples
   adapt written solutions to the existing test engine and all-attempt submission. */
(()=>{'use strict';
 const title='Линейные функции: графики и системы';
 const choice=(q,options,correctIndex,explanation)=>({q,options,correctIndex,explanation});
 const questions=[
  choice('Найди значение функции y = 3x − 1 при x = 2.',['3','5','6','7'],1,'3·2 − 1 = 5.'),
  choice('В какой точке график y = −4x + 6 пересекает ось Oy?',['(6; 0)','(−4; 0)','(0; 6)','(0; −4)'],2,'На оси Oy x = 0, поэтому y = 6.'),
  choice('Какая функция убывает?',['y = 4x + 2','y = x − 5','y = −3x + 1','y = 7'],2,'У линейной функции с k < 0 значения y уменьшаются при росте x.'),
  choice('Найди y при x = 0 для функции y = −x + 2.',['−2','0','1','2'],3,'Подставь x = 0: y = 2.'),
  choice('Какая точка принадлежит графику y = 2x + 1?',['(2; 5)','(2; 4)','(0; 0)','(−1; 1)'],0,'При x = 2 получаем y = 5.'),
  choice('Где график y = 3x − 6 пересекает ось Ox?',['(0; −6)','(−2; 0)','(2; 0)','(6; 0)'],2,'На Ox y = 0: 3x − 6 = 0, x = 2.'),
  choice('Какие две прямые параллельны?',['y = 2x + 1 и y = 2x − 5','y = 2x + 1 и y = −2x + 1','y = x + 3 и y = 3x + 1','y = −x + 2 и y = x + 2'],0,'Коэффициенты k равны, а b различны.'),
  choice('Найди точку пересечения y = x + 4 и y = −x + 2.',['(1; 5)','(−1; 3)','(2; 6)','(−2; 0)'],1,'x + 4 = −x + 2 → x = −1; y = 3.'),
  choice('Функция y = −3x + 5. Как изменится y, если x увеличится на 2?',['Увеличится на 6','Уменьшится на 3','Увеличится на 2','Уменьшится на 6'],3,'Изменение y равно k·Δx = −3·2 = −6.'),
  choice('График y = kx + 1 проходит через точку (2; 7). Найди k.',['2','3','4','6'],1,'7 = 2k + 1 → k = 3.'),
  {q:'Составь таблицу и построй в тетради график y = −x + 3 при x = −1, 0, 2. Введи три значения y в этом порядке через точку с запятой.',answer:'4;3;1',explanation:'−(−1)+3=4; −0+3=3; −2+3=1. Отметь (−1;4), (0;3), (2;1) и проведи прямую.'},
  {q:'Прямая проходит через A(0;−2) и B(3;4). Найди формулу y = kx + b. Введи k; b.',answer:'2;-2',explanation:'При x=0 получаем b=−2. Затем 4=3k−2 → k=2, поэтому y=2x−2.'},
  {q:'Найди точку пересечения y = 2x + 1 и y = −x + 7. Введи x; y.',answer:'2;5',explanation:'2x+1=−x+7 → 3x=6 → x=2; y=5. Проверка: −2+7=5.'},
  {q:'При каком a график y = ax − 3 проходит через M(−2;5)?',answer:'-4',explanation:'5=−2a−3 → −2a=8 → a=−4.'},
  {q:'Поездка: 80 рублей за посадку и 15 рублей за километр. Составь y = kx + b. Найди стоимость 6 км и расстояние за 200 рублей. Введи k; b; стоимость; расстояние.',answer:'15;80;170;8',explanation:'y=15x+80, x≥0. За 6 км: 15·6+80=170 руб. 15x+80=200 → x=8 км.'}
 ];
 for(const q of questions.filter(q=>!q.options)){
  const expected=q.answer.split(';');
  q.check=value=>{const parts=String(value).trim().split(';');return parts.length===expected.length&&parts.every((v,n)=>numericAnswerMatches(v,expected[n]));};
 }
 const index=extraTests.length;
 extraTests.push({title,questions});tutoringLessons.push([title,[],'','']);
 subjectCatalog.math.topics.push({name:title,grades:[7],section:'Алгебра',extra:index});
 try{const saved=JSON.parse(sessionStorage.getItem('tests-attempt-v1:'+title)||'null');if(saved&&saved.payload?.testTitle===title&&saved.payload.total===15&&Array.isArray(saved.selected)&&saved.selected.length===15)extraStates.set(index,saved);}catch{}
 function graph(lines,label){
  const X=x=>240+x*30,Y=y=>200-y*25;
  let grid='';for(let x=-6;x<=6;x++)grid+=`<path d="M${X(x)} 25V350" stroke="#dce4df"/><text x="${X(x)}" y="218" font-size="11" text-anchor="middle">${x}</text>`;
  for(let y=-6;y<=7;y++)grid+=`<path d="M60 ${Y(y)}H420" stroke="#dce4df"/><text x="228" y="${Y(y)+4}" font-size="11" text-anchor="end">${y}</text>`;
  const plots=lines.map(([k,b,color])=>{let d='';for(let x=-6;x<=6;x+=0.1){const y=k*x+b;d+=(d?'L':'M')+X(x).toFixed(1)+' '+Y(y).toFixed(1);}return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.5"/>`;}).join('');
  return `<figure><svg viewBox="0 0 480 380" role="img" aria-label="${label}"><svg x="60" y="25" width="360" height="325" viewBox="60 25 360 325">${grid}<path d="M60 200H420M240 25V350" stroke="#52645e" stroke-width="1.5"/>${plots}</svg><text x="435" y="204">x</text><text x="250" y="20">y</text></svg><figcaption>${label}</figcaption></figure>`;
 }
 const theory=`<div class="linear7-lesson"><h2>${title}</h2><p>Занятие на 60 минут: от координат и таблицы значений к пересечению графиков.</p>
 <article class="card"><h3>1. Диагностика · 5 минут</h3><ol><li>Дана A(3;−2). Какая координата указывает движение вправо или влево, какая — вверх или вниз? Где находится B(−2;4)?</li><li>Найди y: y = 2x + 3 при x = −1.</li><li>Вырази y: 3x + y = 9.</li></ol><p>Если трудно работать с координатами, сначала повтори оси Ox и Oy, знаки координат и построение отдельных точек.</p></article>
 <article class="card"><h3>2. Функция и график · 10 минут</h3><p>Такси: посадка стоит 100 рублей, каждый километр — 20 рублей. Если x — расстояние, y — стоимость, то y = 20x + 100, x ≥ 0.</p><table class="learning-table"><caption>Расстояние и стоимость</caption><tr><th>x, км</th><td>0</td><td>1</td><td>2</td><td>3</td><td>5</td></tr><tr><th>y, рублей</th><td>100</td><td>120</td><td>140</td><td>160</td><td>200</td></tr></table><p>Функция каждому допустимому x ставит в соответствие ровно одно y. x — аргумент, y — значение функции. График — множество точек (x; y).</p><p>Если проехать на 2 км больше, насколько увеличится стоимость?</p></article>
 <article class="card"><h3>3. Построение прямой · 10 минут</h3><p>Для y = 2x + 1 сначала составь таблицу, затем отметь точки и проведи прямую.</p><table class="learning-table"><caption>Пример y = 2x + 1</caption><tr><th>x</th><td>−2</td><td>−1</td><td>0</td><td>1</td><td>2</td></tr><tr><th>y</th><td>−3</td><td>−1</td><td>1</td><td>3</td><td>5</td></tr></table>${graph([[2,1,'#426a8c']],'График y = 2x + 1')}<p>Для прямой достаточно двух точек; третья помогает проверить построение. A(3;7) принадлежит графику: 2·3+1=7. B(3;8) не принадлежит: 8 ≠ 7.</p></article>
 <article class="card"><h3>4. Коэффициенты k и b · 10 минут</h3><p>В y = kx + b коэффициент b задаёт пересечение с Oy: (0; b). При увеличении x на 1 значение y изменяется на k. При k &gt; 0 функция возрастает, при k &lt; 0 убывает, при k = 0 график горизонтален.</p>${graph([[2,1,'#426a8c'],[-1,1,'#a85e48'],[2,-2,'#638446']],'Синий: y = 2x + 1; красный: y = −x + 1; зелёный: y = 2x − 2')}<ol><li>У каких функций одинаковая точка пересечения с Oy?</li><li>Какие прямые параллельны?</li><li>Какая функция убывает?</li><li>Что изменится, если b увеличить на 3?</li></ol></article>
 <article class="card"><h3>5. Практика и системы · 20 минут</h3><ol start="4"><li>Построй y = −2x + 4. Составь таблицу при x = −1, 0, 1, 2, 3. Найди пересечения с обеими осями.</li><li>Построй y = (1/2)x − 2. Выбери x так, чтобы y были целыми.</li><li>Прямая проходит через A(0;3) и B(2;7). Найди k и b в y = kx + b.</li><li>M(−2;5) принадлежит графику y = 3x + b. Найди b.</li></ol><h4>Разобранный пример</h4><p>Для системы y = x + 1, y = −x + 5 приравниваем значения: x+1=−x+5 → 2x=4 → x=2, y=3. Решение (2;3) — общая точка графиков.</p>${graph([[1,1,'#426a8c'],[-1,5,'#a85e48']],'Пересечение y = x + 1 и y = −x + 5')}<ol start="8"><li>Найди пересечение y = 2x − 3 и y = −x + 6. Проверь алгебраически.</li><li>Как расположены y = 2x + 1 и y = 2x − 4? Сколько решений имеет система?</li><li>При каком a прямые y = ax + 4 и y = 3x − 2 пересекаются при x = 2? Объясни без обязательного построения.</li></ol></article>
 <article class="card"><h3>6. Домашнее задание и проверка · 5 минут</h3><ol><li>Построй y = 3x − 2 и y = −x + 6 на одной плоскости. Найди пересечение.</li><li>Какие прямые параллельны: y = 2x − 4, y = −2x + 3, y = 2x + 5?</li><li>Прямая проходит через A(0;−3) и B(2;5). Найди её формулу.</li><li>При каком a точка M(3;10) принадлежит y = ax − 2?</li><li>В резервуаре 150 литров воды, каждую минуту вытекает 10 литров. Составь зависимость количества воды от времени, построй график, найди время опустошения и допустимые значения времени.</li></ol><p>Тест: 10 заданий с выбором и 5 открытых. Решения и построения выполни в тетради; в открытых полях введи запрошенные числа через точку с запятой. Объяснения доступны после завершения теста.</p><p>К чтению графиков без формулы переходи после самостоятельного построения двух прямых и объяснения смысла k и b.</p></article></div>`;
 const previous=lessonHTML;lessonHTML=function(i){return i===index?theory:previous(i);};
 const css=document.createElement('style');css.textContent='.linear7-lesson .card{margin:18px 0;padding:20px}.linear7-lesson figure{margin:16px 0;max-width:480px}.linear7-lesson svg{width:100%;height:auto}.linear7-lesson figcaption{font-size:.9em}.linear7-lesson table{display:block;max-width:100%;overflow-x:auto;border-collapse:collapse}.linear7-lesson td,.linear7-lesson th{padding:10px;border:1px solid #ccd8d1}';document.head.append(css);
 function openLink(){if(location.hash!=='#linear-functions-7')return;catalogSelection={subject:'math',grade:7,topic:subjectCatalog.math.topics.find(t=>t.extra===index)};openExtra(index);addTestBreadcrumb();}window.addEventListener('hashchange',openLink);openLink();
})();
