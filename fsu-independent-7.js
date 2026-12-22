/* Confirmed student cards, 2026-12-22 13:57 UTC, grade-7 lesson context.
   Library: libfile_442b0e81c9908191b95e58b48c0b1c3f, libfile_cd1c9d173b1c81918a1cdab987c7e6bb,
   libfile_3a885b8e1d8881918b1696bacafa56cd, libfile_032bf9cbcbfc819190223e7b046bd718,
   libfile_c636b830ac948191a423b03739714a4b, libfile_adde82a9c7e48191a92f9131efbd60f8,
   libfile_c1fb9ab1e1888191bea921daffc825cc, libfile_baa6ab83ebd08191bb47532ef34ab6e8.
   Written cards have no answer keys; the existing scored test and Sheets sender are unchanged. */
(()=>{
'use strict';
const target=subjectCatalog.math.topics.find(t=>t.name==='Многочлены, ФСУ и функции'&&t.grades.includes(7));
if(!target||!Number.isInteger(target.extra))return;
const list=(items,start=1,attribute='')=>'<ol start="'+start+'" '+attribute+'>'+items.map(x=>'<li>'+x+'</li>').join('')+'</ol>';
const card=(title,body,key)=>'<article data-fsu-independent-card="'+key+'"><h4>'+title+'</h4>'+body+'</article>';
const choice=(question,options)=>question+'<div class="fsu-independent-options">'+options.map((x,i)=>'<span>'+['А','Б','В'][i]+') '+x+'</span>').join('')+'</div>';
const first=[
 choice('(x+4)² равно:',['x²+16','x²+8x+16','x²+4x+16']),
 choice('(x−5)² равно:',['x²−25','x²−10x−25','x²−10x+25']),
 choice('(2x−3)(2x+3) равно:',['4x²−9','4x²+9','2x²−9']),
 choice('В (3x−4)² выражение a равно:',['x','3x','9x²']),
 choice('Среднее слагаемое в (2x+7)² равно:',['14x','28x²','28x'])
];
const second=[
 choice('Где применима формула разности квадратов?',['(x+2)(x+3)','(x−2)(x+2)','(x−2)²']),
 choice('Последнее слагаемое после раскрытия (5x−2)² равно:',['4','−4','2']),
 choice('(3x)² равно:',['3x²','6x²','9x²']),
 choice('(x+1)(x+3) равно:',['x²+4x+3','x²+3','x²+4x+4']),
 choice('В (x−6)(x+6) средние слагаемые исчезают, потому что:',['они одинаковые','их сумма равна нулю','одно из них равно нулю'])
];
const body=card('Разминка',list(['Раскрой скобки: 3x(x−2).','Упрости: 2x²+3x−x²+5x.','Раскрой скобки: (x+2)(x+3).','Раскрой скобки: (x+1)(x+4).']), 'warmup')+
 card('Три формулы сокращённого умножения',
 '<p><strong>Квадрат суммы:</strong> (x+3)²=x²+3x+3x+9=x²+6x+9.<br>(a+b)²=a²+2ab+b².</p>'+ 
 '<p><strong>Квадрат разности:</strong> (x−3)²=x²−3x−3x+9=x²−6x+9.<br>(a−b)²=a²−2ab+b².</p>'+
 '<p><strong>Разность квадратов:</strong> (x−3)(x+3)=x²+3x−3x−9=x²−9.<br>(a−b)(a+b)=a²−b².</p>'+
 '<h5>Памятка</h5>'+list(['Сравни скобки и знаки: одинаковые скобки — квадрат суммы или разности; одинаковые выражения с противоположными знаками — разность квадратов.','Выпиши целиком a и b.','Вычисли части выбранной формулы.','Если сомневаешься, проверь обычным умножением скобок.'])+
 '<p>Пример: (2x−3)². Здесь a=2x, b=3; (2x)²=4x²; −2·2x·3=−12x; 3²=9. Поэтому (2x−3)²=4x²−12x+9.</p>', 'formulas')+
 card('Самостоятельно с памяткой','<p>Раскрой скобки.</p>'+list(['(2x+5)²','(3x−2)²','(4x−1)(4x+1)','(x+2)(x+5)'])+'<p>В № 4 объясни, подходит ли одна из трёх формул сокращённого умножения, и выбери способ решения.</p>', 'practice')+
 card('Мини-исследование: куда делись 12x?','<p>Сравни выражения: (2x−3)² и (2x−3)(2x+3).</p>'+list(['Не раскрывая скобки, предположи, в каком выражении останется слагаемое с x.','Выпиши только два перекрёстных произведения для каждого выражения.','Одной фразой объясни разницу.']), 'research')+
 card('Проверка самостоятельности · 1–5','<p>Выбери один ответ. Запиши выбор в тетради.</p>'+list(first,1,'data-fsu-independent-mc'), 'check1')+
 card('Проверка самостоятельности · 6–10','<p>Выбери один ответ. Запиши выбор в тетради.</p>'+list(second,6,'data-fsu-independent-mc'), 'check2')+
 card('Проверка самостоятельности · 11–15','<p>Запиши решение.</p>'+list([
 'Раскрой (3x+2)². Подпиши a и b.',
 'Исправь запись (2x−5)²=4x²−25. Назови правильную формулу.',
 'Упрости (5x+2)(5x−2).',
 'Раскрой (x−1)(x+4) обычным умножением скобок.',
 'Упрости (x+3)²−(x−3)². Покажи, какие слагаемые сократились.'
 ],11,'data-fsu-independent-written'), 'check3')+
 card('Домашнее задание','<p>Перед каждым выражением запиши подходящую формулу или укажи, что нужно перемножить скобки обычным способом. Затем раскрой скобки.</p>'+list(['(2x+3)²','(3x−1)²','(2x−5)(2x+5)','(x+2)(x+6)'],1,'data-fsu-independent-homework'), 'homework');
const section='<section class="fsu-independent7" data-fsu-independent7><h3>От умножения многочленов к ФСУ</h3>'+body+'</section>';
const previous=lessonHTML;
lessonHTML=function(i){const html=previous(i);return i===target.extra&&!html.includes('data-fsu-independent7')?html+section:html;};
const style=document.createElement('style');style.textContent='.fsu-independent7{margin-top:28px}.fsu-independent7 article{margin:18px 0;padding:20px;border:1px solid #d5c6e7;border-radius:14px;background:#fcf9ff}.fsu-independent7 h4{font-size:20px;color:#753967;margin:0 0 14px}.fsu-independent7 h5{font-size:18px;margin:14px 0}.fsu-independent7 li{padding:10px 0;line-height:1.8;overflow-wrap:anywhere}.fsu-independent7 ol{padding-left:26px}.fsu-independent-options{display:flex;flex-wrap:wrap;gap:8px 22px;margin-top:8px}.fsu-independent-options span{display:inline-block}';document.head.append(style);
})();
