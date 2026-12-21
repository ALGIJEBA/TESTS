/* Confirmed analytical worksheet, 2026-12-21, grade 7 lesson context.
   Sources: libfile_4fd282c78bd881919bf9615cbd28a3bf,
   libfile_6772a5e8892081919cc3d533dc54e614, libfile_a69e90f6ba8481918e804e554357a861,
   libfile_6cd620d19acc8191956891f54939601f, libfile_fba407621b28819185f673e3af6a0ccd,
   libfile_dc0b9aa35c408191a5c6c36f97c54220, libfile_268ef79325688191954b206d01f083ed,
   libfile_0d86c4f111bc8191a7f94e699ab751ea; teacher keys ba12f850/a3ecd9a1.
   Extends only the confirmed grade-7 lesson. Test questions, attempts and sender stay intact. */
(()=>{'use strict';
const target=subjectCatalog.math.topics.find(t=>t.name==='Многочлены, ФСУ и функции'&&t.section==='Алгебра'&&t.grades.includes(7));
if(!target)return;
const fraction=(a,b)=>'<span class="root7-fraction"><span>'+a+'</span><span>'+b+'</span></span>';
const ratio=fraction('√x+2','√x−2'),inverse=fraction('√x−2','√x+2');
const tasks=[
 ['Сравнение выражений','A=(√7+√3)², B=(√7−√3)². Упрости A и B. Найди A+B, A−B и AB. Сравни A и B без приближённых значений корней. Почему AB — целое число?',
 'A=10+2√21; B=10−2√21. A+B=20; A−B=4√21>0, значит A>B. AB=((√7+√3)(√7−√3))²=(7−3)²=16.'],
 ['Зависимость от переменной','A=(√x+4)², B=(√x−4)². Определи ОДЗ. Найди сумму и разность. Когда A=B? Реши A−B=48. Может ли B быть больше A?',
 'ОДЗ: x≥0. A+B=2x+32; A−B=16√x. Равенство A=B только при x=0. Из16√x=48 получаем x=9. B>A невозможно, поскольку A−B≥0.'],
 ['Найди ошибку и исследуй её','Два ученика упростили √(x−6√x+9). Первый получил √x−3, второй — |√x−3|. Кто прав? Проверь ответы при x=4,9,16. Когда первый ответ верен? Запиши правильный ответ без модуля для разных x.',
 'ОДЗ: x≥0. Подкоренное выражение равно (√x−3)², а √u²=|u|. Прав второй ученик. При x=4 первый ответ−1, правильный1; при x=9 оба0; при x=16 оба1. Первый ответ верен при x≥9. Без модуля:3−√x при0≤x<9 и √x−3 при x≥9.'],
 ['Исследование алгебраической дроби','A='+fraction('x−8√x+16','x−16')+'. Найди ОДЗ, разложи числитель и знаменатель на множители, сократи дробь. Может ли A равняться нулю? Исследуй знак. Почему после сокращения нельзя подставить x=16?',
 'ОДЗ: x≥0, x≠16. Числитель (√x−4)²; знаменатель (√x−4)(√x+4). Поэтому A=(√x−4)/(√x+4) на исходной ОДЗ. Нуль невозможен: единственный кандидат x=16 исключён. A<0 при0≤x<16; A>0 при x>16. В частности A(0)=−1. Сокращение не возвращает исключённую точку.'],
 ['Двойной квадратный корень','A=√(11+6√2), B=√(11−6√2). Представь подкоренные выражения полными квадратами, упрости A и B. Найди A+B,A−B,AB. Почему сумма и произведение целые, хотя A и B иррациональны?',
 '11±6√2=(3±√2)². Поскольку3>√2, A=3+√2, B=3−√2. A+B=6; A−B=2√2; AB=7. При сложении сопряжённых выражений иррациональные части сокращаются, при умножении работает разность квадратов.'],
 ['Параметр','A=(√x+3)²−k√x−x. Раскрой скобки и приведи подобные. Найди k, при котором A не зависит от x, и значение A. При каких k выражение возрастает или убывает с увеличением x?',
 'ОДЗ: x≥0. A=(6−k)√x+9. При k=6 выражение постоянно и равно9. При k<6 возрастает, при k>6 убывает на[0;+∞).'],
 ['Геометрическое исследование','Стороны большого и малого квадратов: a=(√x)+2, b=(√x)−2. Корень только над x. Найди допустимые x для двух невырожденных квадратов, их площади и разность двумя способами. Найди x, если разность площадей40. Во сколько раз изменится разность при увеличении x в4раза?',
 'Для двух невырожденных квадратов √x−2>0, то есть x>4. Площади x+4√x+4 и x−4√x+4. Разность ΔS=8√x. Второй способ: (a−b)(a+b)=4·2√x=8√x. Если ΔS=40, то√x=5, x=25. При x→4x разность удваивается.'],
 ['Исследовательское задание','A=('+ratio+')²+('+inverse+')². Найди ОДЗ и произведение выражений в скобках. Представь A как квадрат суммы за вычетом удвоенного произведения. Докажи A≥2; найди минимум и x, при котором он достигается. Подсказка: t='+ratio+'.',
 'ОДЗ: x≥0, x≠4. Выражения в скобках равны t и1/t; их произведение1. A=t²+1/t²=(t+1/t)²−2. Надёжная оценка: A−2=(t−1/t)²≥0. Равенство при t=±1. Значение t=1 невозможно, t=−1 даёт√x=0. Минимум A=2 достигается при x=0, которое входит в ОДЗ. Если дополнительно потребовать x>0, значение2 не достигается: это лишь нижняя грань.']
];
const diagram='<figure><svg viewBox="0 0 530 240" role="img" aria-label="Два квадрата со сторонами √x плюс2 и √x минус2; для невырожденных квадратов x больше4"><g fill="#d7e5f4" stroke="#35445c"><rect x="30" y="40" width="170" height="170"/><rect x="300" y="100" width="110" height="110" fill="#cde8dd"/></g><g fill="#203b49" font-size="19"><text x="60" y="28">a=(√x)+2</text><text x="288" y="85">b=(√x)−2</text><text x="38" y="132">a²=x+4√x+4</text><text x="306" y="159">b²</text><text x="225" y="228">ΔS=(a−b)(a+b)=8√x</text></g></svg><figcaption>Схема условная. Корень только над x; обе длины положительны при x>4.</figcaption></figure>';
const section='<section class="roots-analytic7" data-roots-analytic7><h3>Квадратные корни и ФСУ — аналитические задания</h3><p>Записывай полные решения и обоснования в тетради. Сначала выпиши ОДЗ. Помни: √u²=|u|, а сокращение дроби сохраняет ограничения исходного выражения. Разборы открывай после самостоятельной работы.</p>'+tasks.map(([title,q,a],i)=>'<article><h4>'+ (i+1)+'. '+title+'</h4><p>'+q+'</p>'+(i===6?diagram:'')+'<details><summary>Разбор и проверка</summary><p>'+a+'</p></details></article>').join('')+'<p>Этот блок предназначен для письменного исследования. Автоматический балл относится к мини-тесту урока; доказательства и построения сверяй с разборами.</p></section>';
const previous=lessonHTML;lessonHTML=function(i){const html=previous(i);return i===target.extra&&!html.includes('data-roots-analytic7')?html+section:html;};
const style=document.createElement('style');style.textContent='.roots-analytic7{margin-top:24px}.roots-analytic7 article{padding:18px 0;border-bottom:1px solid #dce6ee}.roots-analytic7 h4{font-size:18px;margin:12px 0}.roots-analytic7 details{padding:12px;background:#f0f8ff;border-radius:10px}.roots-analytic7 summary{cursor:pointer;font-weight:700}.roots-analytic7 svg{display:block;width:100%;max-width:620px;height:auto}.roots-analytic7 figure{margin:18px 0}.root7-fraction{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.5;margin:0 6px}.root7-fraction>span:first-child{border-bottom:1px solid currentColor}.root7-fraction>span{padding:1px 5px}';document.head.append(style);
})();
