/* PHYS&MATH: navigation over the existing, unchanged learning materials. */
(()=>{'use strict';
const main=document.querySelector('main'),home=document.getElementById('home');
const header=document.querySelector('body>header');header.innerHTML='<a class="logo" href="#pm/home">PHYS&MATH</a><nav class="pm-topnav" aria-label="Главная навигация"><a href="#pm/labs">Лаборатория</a><a href="#pm/tests">Тесты</a></nav>';
const footer=document.querySelector('body>footer');if(footer)footer.textContent='PHYS&MATH · Математика и физика';
let portal=document.createElement('section');portal.id='pm-directory';portal.className='page';main.append(portal);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
const url=(kind,level,subject)=>'#pm/'+[kind,level,subject].filter(Boolean).join('/');
function link(text,href,cls){const a=el('a',text,cls);a.href=href;return a;}
function levels(kind,root){const h=el('div',null,'pm-band');h.append(el('h2','Выбери класс'));root.append(h);const grid=el('div',null,'pm-grades');for(let g=5;g<=11;g++){const a=link('',url(kind,g),'pm-grade');a.append(el('b',String(g)),el('span','класс'));grid.append(a);}root.append(grid);const heading=el('div',null,'pm-band');heading.style.marginTop='32px';heading.append(el('h2','Подготовка к экзаменам'));root.append(heading);const exams=el('div',null,'pm-exams');for(const exam of ['ОГЭ','ЕГЭ']){const a=link('',url(kind,exam),'pm-exam');a.append(el('b',exam),el('span',kind==='labs'?'Модели и эксперименты':'Теория и тесты'));exams.append(a);}root.append(exams);}
home.replaceChildren();const hero=el('div',null,'pm-hero');hero.innerHTML='<p class="pm-kicker">Твоя формула понимания</p><h1 class="pm-title">PHYS<span>&</span>MATH</h1><p class="pm-tagline">Разбирайся в формулах. Проверяй идеи.<br>Открывай математику и физику.</p><span class="pm-doodle one" aria-hidden="true">∑</span><span class="pm-doodle two" aria-hidden="true">✳</span><span class="pm-doodle three" aria-hidden="true">F = ma</span><span class="pm-doodle four" aria-hidden="true">√x</span>';const quant=el('figure',null,'pm-quant');const quantImage=el('img');quantImage.src='assets/quant.svg';quantImage.alt='Квант — сиреневая частица с глазами и жёлтыми орбитами';quantImage.width=180;quantImage.height=144;quantImage.decoding='async';quant.append(quantImage,el('figcaption','Квант · твой напарник в открытиях'));hero.prepend(quant);home.append(hero);levels('tests',home);home.append(el('p','Тесты для практики. Лаборатория для открытий. Выбирай свой маршрут.','pm-caption'));
const bottom=el('div',null,'pm-footer');bottom.append(el('span','PHYS&MATH · Понимание начинается с интереса'),link('Как пользоваться','#pm/help'));home.append(bottom);
function empty(root){const n=el('div',null,'pm-empty');n.append(el('h3','Скоро будет'),el('p','Материалы для этого раздела появятся здесь.'));root.append(n);}
function labs(subject,level){const grades=level==='ЕГЭ'?[10,11]:[level==='ОГЭ'?9:Number(level)];const found=new Map();for(const grade of grades){renderCatalog(subject,grade);const r=document.getElementById(subject);for(const card of r.querySelectorAll('.learning-labs .card')){const name=card.querySelector('h3')?.textContent||'';if(/стереометр|3D-конструктор/.test(name))continue;if(!found.has(name))found.set(name,card);}}return [...found.values()];}
function stereo(root) {
 const card=el('div',null,'card');
 const constructors=el('div',null,'pm-filter');
 constructors.style.margin='14px 0 0';
 constructors.append(link('3D-конструктор','./stereometry/index.html'),link('Свободное построение','./stereometry/free.html'));
 card.append(el('h3','Стереометрия ЕГЭ. Что построить?'),el('p','20 задач с кратким ответом и 10 задач с доказательством. 3D-модели, плоские чертежи и пошаговые разборы.'),link('Открыть тренажёр','./stereometry/ege.html','button'),constructors);
 root.append(card);
}
function route(){if(!location.hash.startsWith('#pm/'))return;const [,kind='home',level,subject]=decodeURIComponent(location.hash.slice(1)).split('/');header.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash===url(kind)?'page':'false'));if(kind==='home'){showPageOriginal('home');return;}portal.replaceChildren();const crumbs=el('nav',null,'breadcrumbs');crumbs.append(link('Главная','#pm/home','button'));if(kind==='help'){showPage('instructions');return;}const label=kind==='labs'?'Лаборатория':'Тесты';crumbs.append(link(label,url(kind),'button'));portal.append(crumbs,el('h1',level?label+' · '+(/^[5-9]$|^1[01]$/.test(level)?level+' класс':level):label));
if(!level){portal.append(el('p',kind==='labs'?'Меняй параметры и наблюдай, как работают законы.':'Выбирай тему, повторяй теорию и проверяй знания.'));levels(kind,portal);showPageOriginal(portal.id);return;}
const filters=el('nav',null,'pm-filter');filters.setAttribute('aria-label','Предмет');for(const s of ['math','physics']){const a=link(subjectCatalog[s].title,url(kind,level,s));a.setAttribute('aria-current',s===subject?'page':'false');filters.append(a);}portal.append(filters);
if(!subject||!subjectCatalog[subject]){const grid=el('div',null,'cards');for(const s of ['math','physics']){const card=el('div',null,'card');card.append(el('h3',subjectCatalog[s].title),link('Открыть',url(kind,level,s),'button'));grid.append(card);}portal.append(grid);showPageOriginal(portal.id);return;}
portal.append(el('h2',subjectCatalog[subject].title));const grid=el('div',null,'cards');portal.append(grid);
if(subject==='math'&&['5','6'].includes(level)){
 const decimal=el('div',null,'card');
 const course=level==='6'&&kind==='labs';
 decimal.append(el('h3','Десятичные дроби'),el('p',course?'Разряды, перевод дробей, вычисления и задачи на моделях.':'Умножение и деление на моделях, задачи и тест из 15 вопросов.'),link(kind==='labs'?'Открыть лабораторию':'Пройти тест','./laboratoriya-drobej/decimals.html'+(course?'#course':kind==='labs'?'':'#test'),'button'));
 grid.append(decimal);
}
if(level==='ОГЭ'&&subject==='math'){
 const training=el('div',null,'card');
 training.append(el('h3','ОГЭ 2027 · Математика'),el('p','Интерактивные лаборатории, варианты на время, разбор ошибок и личный прогресс.'),link('Открыть тренажёр','./oge-2027.html'+(kind==='labs'?'#labs':'#variants'),'button'));
 grid.append(training);
}
if(kind==='labs'){
 const cards=labs(subject,level);
 if(subject==='physics'&&level==='10'){
  const pressure=el('div',null,'card');
  pressure.append(el('h3','Давление и плавучесть'),el('p','Десять опытов по давлению твёрдых тел, жидкостей и газов, три задачи и итоговая проверка.'),link('Открыть лабораторию','./pressure/','button'));
  cards.unshift(pressure);
 }
 if(subject==='math'&&['5','6','7','8'].includes(String(level))){
  const existing=cards.findIndex(card=>card.querySelector('h3')?.textContent==='Лаборатория линейных уравнений');
  const balance=el('div',null,'card');
  balance.append(el('h3','Равновесие уравнений'),el('p','Перетаскивай грузы, сохраняй равновесие и проверяй преобразования.'),link('Открыть лабораторию','./equation-balance.html','button'));
  if(existing>=0)cards[existing]=balance;
  else cards.unshift(balance);
 }
 grid.append(...cards);
 if(level==='ЕГЭ'&&subject==='math')stereo(grid);
 if(!grid.children.length)empty(grid);
}
else{const topics=(level==='ОГЭ'||level==='ЕГЭ')?examTopics(subject,level):subjectCatalog[subject].topics.filter(t=>t.grades.includes(Number(level)));const unique=new Set();for(const topic of topics){const key=topic.extra===undefined?'page:'+topic.page:'extra:'+topic.extra;if(unique.has(key))continue;unique.add(key);const card=el('div',null,'card');card.append(el('h3',topic.name),el('p','Короткая теория, тест и разбор ответов.'));const b=el('button','Теория и тест','button');b.type='button';b.onclick=()=>{renderCatalog(subject,level==='ОГЭ'?9:level==='ЕГЭ'?11:Number(level),topic);const r=document.getElementById(subject);r.prepend(link('К списку тем',url(kind,level,subject),'button'));};card.append(b);grid.append(card);}if(!grid.children.length)empty(grid);}
showPageOriginal(portal.id);
}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#pm/"]');if(a&&a.hash===location.hash){e.preventDefault();route();}});
window.addEventListener('hashchange',route);if(location.hash.startsWith('#pm/'))route();else if(!location.hash)showPageOriginal('home');
// Keep legacy and dynamically rendered return controls consistent.
function softenBackButtons(){
 for(const control of main.querySelectorAll('button,a.button')){
  const text=control.textContent.trim();
  if(control.classList.contains('pm-back')&&control.querySelector('.pm-back-icon'))continue;
  if(!/^(?:←|Назад(?:\s|$)|К списку тем$)/.test(text))continue;
  control.setAttribute('aria-label',text.replace(/^←\s*/, '')||'Назад');
  control.title=control.getAttribute('aria-label');control.classList.add('pm-back');
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('class','pm-back-icon');icon.setAttribute('viewBox','0 0 32 32');
  icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d','M25 16H7 M15 7L7.8 14.2Q6 16 7.8 17.8L15 25');
  path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');
  path.setAttribute('stroke-width','4');path.setAttribute('stroke-linecap','round');
  path.setAttribute('stroke-linejoin','round');icon.append(path);control.replaceChildren(icon);
 }
}
const backObserver=new MutationObserver(softenBackButtons);
backObserver.observe(main,{childList:true,subtree:true,characterData:true});
softenBackButtons();
})();
