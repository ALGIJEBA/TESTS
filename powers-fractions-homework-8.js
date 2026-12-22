/* Confirmed grade-8 homework, 2026-12-22 17:16 UTC.
   Source: libfile_9f3d0e9c41ac8191a62ec9c58601d6f6.
   Last confirmed correction: the equation in task 5 equals zero.
   Append only; native tests and attempt transport are unchanged. */
(()=>{
'use strict';
const target=subjectCatalog.math.topics.find(t=>t.name==='Все действия с обыкновенными и алгебраическими дробями'&&t.grades.includes(8));
if(!target||!Number.isInteger(target.extra))return;
const f=(n,d)=>'<span class="pf8-fraction"><span>'+n+'</span><span>'+d+'</span></span>';
const tasks=[
 ['Вычисли.','2⁻³','a<sup>−n</sup>='+f('1','a<sup>n</sup>')+', a≠0.'],
 ['Вычисли.','('+f('2','3')+')⁻²','('+f('a','b')+')<sup>−n</sup>=('+f('b','a')+')<sup>n</sup>, a≠0, b≠0.'],
 ['Сократи дробь. Сначала запиши, при каком x знаменатель равен нулю.',f('x²−16','x−4'),'a²−b²=(a−b)(a+b).'],
 ['Сократи дробь и запиши ОДЗ.',f('x²+6x+9','x+3'),'a²+2ab+b²=(a+b)².'],
 ['Реши уравнение. Запиши ОДЗ, разложи числитель на множители, сократи дробь и проверь корень подстановкой.',f('x²−9','x−3')+'=0','a²−b²=(a−b)(a+b).']
];
const section='<section class="powers-fractions8" data-powers-fractions8><h3>Степени, дроби и уравнение — домашнее задание</h3><ol>'+tasks.map(([q,expression,hint])=>'<li><p>'+q+'</p><p class="pf8-expression">'+expression+'</p><div class="pf8-hint"><strong>Подсказка: </strong>'+hint+'</div></li>').join('')+'</ol></section>';
const previous=lessonHTML;
lessonHTML=function(i){const html=previous(i);return i===target.extra&&!html.includes('data-powers-fractions8')?html+section:html;};
const style=document.createElement('style');style.textContent='.powers-fractions8{margin-top:28px}.powers-fractions8 ol{padding-left:26px}.powers-fractions8 li{padding:18px 0;border-bottom:1px solid #cfe0c6;line-height:1.8}.powers-fractions8 .pf8-expression{font-size:23px;margin:12px 0}.powers-fractions8 .pf8-hint{position:static;width:auto;min-width:0;padding:12px 16px;margin:12px 0;background:#eff7e9;border:1px solid #d5e5c9;border-radius:12px;overflow-wrap:anywhere}.pf8-fraction{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.4;margin:2px 6px}.pf8-fraction>span{padding:1px 5px}.pf8-fraction>span:first-child{border-bottom:1px solid currentColor}';document.head.append(style);
})();
