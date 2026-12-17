/* Confirmed homework, grade 8, 2026-12-17 13:41 UTC. No student profile data. */
(()=>{'use strict';
 const fraction=(a,b)=>'<span class="rf8-fraction"><span>'+a+'</span><span>'+b+'</span></span>';
 const tasks=['(√5 + 3)²','(2√3 − √2)²','(√18 + √8)²','(√11 − √7)(√11 + √7)','(√12 + √27)² − √75','(2√5 + √3)² − (2√5 − √3)²',fraction('x² − 7','x + √7')+', x ≠ −√7',fraction('4','√7 − √3'),'Упрости двумя способами: (√5 + √2)² − (√5 − √2)²'];
 const html='<section class="roots-fsu8-homework"><h2>Домашняя работа: квадратные корни и ФСУ</h2><p>Упрости выражения. В последнем задании запиши два способа решения.</p><ol>'+tasks.map(t=>'<li>'+t+'</li>').join('')+'</ol></section>';
 const previous=lessonHTML;
 lessonHTML=function(index){const lesson=previous(index);return extraTests[index]?.title==='Квадратные корни и ОДЗ'?lesson+html:lesson;};
 const style=document.createElement('style');style.textContent='.roots-fsu8-homework{margin:24px 0;padding:20px;border:1px solid #ccd8d1;border-radius:16px}.roots-fsu8-homework li{margin:16px 0;overflow-wrap:anywhere}.rf8-fraction{display:inline-flex;flex-direction:column;text-align:center;vertical-align:middle;line-height:1.4;margin:0 6px}.rf8-fraction>span:first-child{border-bottom:1px solid currentColor}.rf8-fraction>span{padding:0 5px}';document.head.append(style);
})();
