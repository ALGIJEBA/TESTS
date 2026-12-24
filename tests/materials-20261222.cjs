const fs=require('fs'),vm=require('vm'),assert=require('assert');
const {JSDOM,VirtualConsole}=require('jsdom');
const source=fs.readFileSync('materials-20261222.js','utf8'),html=fs.readFileSync('index.html','utf8');
const titles=['Многочлены, ФСУ и функции','Все действия с обыкновенными и алгебраическими дробями','Динамика: законы Ньютона'];
const fixture={subjectCatalog:{math:{topics:[{name:titles[0],grades:[7],extra:70},{name:titles[1],grades:[8],extra:80},{name:titles[0],grades:[8],extra:81}]},physics:{topics:[{name:titles[2],grades:[10],extra:100}]}},lessonHTML:i=>'old:'+i,document:{createElement:()=>({}),head:{append(){}}}};
vm.createContext(fixture);vm.runInContext(source,fixture);
assert.equal(fixture.lessonHTML(81),'old:81');assert.equal(fixture.lessonHTML(9),'old:9');
for(const i of [70,80,100])assert(fixture.lessonHTML(i).startsWith('old:'+i));
const seven=new JSDOM(fixture.lessonHTML(70)).window.document,eight=new JSDOM(fixture.lessonHTML(80)).window.document,ten=new JSDOM(fixture.lessonHTML(100)).window.document;
assert.equal(seven.querySelector('[data-dec22-homework7]').children.length,2);
assert.equal(eight.querySelector('[data-dec22-homework8]').children.length,9);
assert.equal(eight.querySelector('[data-dec22-equations]').children.length,4);
assert.equal(ten.querySelector('[data-dec22-homework10]').children.length,2);
assert.equal(ten.querySelectorAll('svg').length,2);
assert(![...ten.querySelectorAll('.dec22-card h4')].some(h=>h.textContent.includes('Алгоритм решения')));
assert(!/[?？]/.test(ten.querySelector('[data-dec22-homework10]').textContent));
const fractions=node=>Array.from(node.querySelectorAll('.dec22-fraction'),n=>Array.from(n.children,c=>c.textContent).join('/'));
assert.deepEqual(fractions(seven.querySelector('[data-dec22-homework7]')),['3x/2','2y/3','x/2','2y/3','x/2','x/3','x/2','x/3']);
assert.deepEqual(fractions(eight.querySelector('[data-dec22-homework8]')),['x²−49/x+7','3x²−12x/6x','x²−10x+25/x²−25','3x+2/x−3','x−5/x−3','2/x+2','3/x−2','x/x²−16','2/x−4','x²−16/x+4','3/x−4','x²−9/x−3','x+3/2','x/x−2','4/x²−4','x²−4/x²+2x+4']);
assert.deepEqual(fractions(eight.querySelector('[data-dec22-equations]')),['x+5/2','x²−25/x−5','x+1/x−3','x²−4x+4/x−2']);
assert(ten.querySelector('[data-dec22-homework10]').children[0].textContent.includes('массой 4 кг'));
assert(ten.querySelector('[data-dec22-homework10]').children[0].textContent.includes('40 Н'));
assert(ten.querySelector('[data-dec22-homework10]').children[1].textContent.includes('длиной 4 м'));
for(const d of [seven,eight,ten])assert(!/Вера|Виктория|Дарьяна|освоил|оплат|расписан|PHYS&MATH/.test(d.body.textContent));
for(const selector of ['[data-dec22-homework7]','[data-dec22-homework8]','[data-dec22-equations]','[data-dec22-homework10]']){
 const node=[seven,eight,ten].map(d=>d.querySelector(selector)).find(Boolean);
 assert(!/ответ|решени|скорость в конце|конечн.*скорост/i.test(node.textContent));assert(!node.querySelector('details'));
}
assert(!/√|корн/.test(eight.querySelector('[data-dec22]').textContent));
assert(ten.body.textContent.includes('aₓ=−g(sinα+μcosα)'));
assert(ten.body.textContent.includes('пока тело остаётся на поверхности'));
assert(!/extraTests\.push|fetch\(|sendExtra\s*=|submitExtra\s*=|doPost|sessionStorage/.test(source));
// Reapplying this append-only module must not duplicate worksheets.
vm.runInContext(source,fixture);assert.equal((fixture.lessonHTML(70).match(/data-dec22="fsu7"/g)||[]).length,1);
// Independent algebra checks at both signs and zero; excluded values stay excluded.
const near=(a,b)=>assert(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' != '+b);
for(const x of [-7,-1,0,1,7])for(const y of [-3,0,2]){
 near((3*x/2-2*y/3)**2-(x/2+2*y/3)**2,2*x*x-8*x*y/3);
 near(((x/2+y)-(x/3-2*y))**2-((x/2+y)+(x/3-2*y))**2,-2*x*x/3+8*x*y/3+8*y*y);
}
for(const x of [-8,-1,0,1,6,9]){
 near((x*x-25)/(x*x+10*x+25),(x-5)/(x+5));
 near((x*x-16)/(x*x+6*x+8)*(x+2)/(x-4),1);
 near(((x*x-9)/(x+3))/((x-3)/2),2);
 near(((x*x-9)/(x-3))/((x+3)/2),2);
 near((x/(x-2)-4/(x*x-4))*(x*x-4)/(x*x+2*x+4),(x*x+2*x-4)/(x*x+2*x+4));
}
for(const [left,right,excluded] of [[x=>(x+5)/2,6,[]],[x=>(x*x-25)/(x-5),12,[5]],[x=>(x+1)/(x-3),2,[3]],[x=>(x*x-4*x+4)/(x-2),5,[2]]]){
 near(left(7),right);for(const x of excluded)assert(!Number.isFinite(left(x)));
}
const up={mg:4*10,N:4*10*.87};up.f=.2*up.N;up.net=40-up.mg*.5-up.f;
near(up.N,34.8);near(up.f,6.96);near(up.net/4,3.26);assert(up.net>0);
const down={parallel:5*10*.5,N:5*10*.87};down.f=.2*down.N;down.net=down.parallel-down.f;
near(down.N,43.5);near(down.f,8.7);near(down.net,16.3);near(down.net/5,3.26);
// Actual full-site rendering and three submissions through the existing sender.
function page(text){
 const errors=[],sent=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
 const inline=text.replace(/<script src="([^"]+)"><\/script>/g,(_,s)=>'<script>'+fs.readFileSync(s.split('?')[0],'utf8')+'</script>');
 const dom=new JSDOM(inline,{url:'https://algijeba.github.io/TESTS/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
  w.scrollTo=()=>{};w.requestAnimationFrame=()=>0;w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({measureText:()=>({width:30}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
  w.HTMLFormElement.prototype.submit=function(){sent.push({action:this.action,payload:JSON.parse(this.querySelector('[name=payload]').value)});};
 }});return {dom,errors,sent};
}
const loaded=w=>new Promise(r=>w.addEventListener('load',()=>setTimeout(r,30)));
(async()=>{
 const base=page(html.replace('<script src="materials-20261222.js?v=1"></script>',''));await loaded(base.dom.window);
 const expected=base.dom.window.eval('JSON.stringify(extraTests)');base.dom.window.close();
 const p=page(html),w=p.dom.window;await loaded(w);assert.equal(w.eval('JSON.stringify(extraTests)'),expected);
 const server={};vm.createContext(server);vm.runInContext(fs.readFileSync('Code.gs','utf8'),server);
 const cases=[['math',7,titles[0],'fsu7'],['math',8,titles[1],'fractions8'],['physics',10,titles[2],'dynamics10']];
 for(const [subject,grade,title,key] of cases){
  const index=w.eval('subjectCatalog['+JSON.stringify(subject)+'].topics.find(t=>t.name==='+JSON.stringify(title)+'&&t.grades.includes('+grade+')).extra');
  w.eval('renderCatalog('+JSON.stringify(subject)+','+grade+')');w.eval('openExtra('+index+')');
  const root=w.document.getElementById('extra-root');assert.equal(root.querySelectorAll('[data-dec22="'+key+'"]').length,1);
  root.querySelector('#extra-name').value='Проверка';
  const test=w.eval('extraTests['+index+']');assert.equal(test.questions.length,15);
  test.questions.forEach((q,j)=>{if(q.options)root.querySelector('[name=extra-'+j+'][value="'+q.correctIndex+'"]').checked=true;else root.querySelector('[name=extra-open-'+j+']').value=q.answer;});
  w.eval('submitExtra()');const {payload,action}=p.sent.at(-1);assert.equal(payload.total,15);assert.equal(payload.details.length,15);assert(action.startsWith('https://script.google.com/'));server.validateAttempt_(payload);
 }
 assert.equal(p.sent.length,3);assert.equal(new Set(p.sent.map(s=>s.payload.attemptId)).size,3);assert.equal(new Set(p.sent.map(s=>s.action)).size,1);
 assert.deepEqual(p.errors,[]);w.close();console.log('22 Dec: scoped source worksheets, domains, forces, unchanged native questions and all 3 attempt payloads verified');
})().catch(e=>{console.error(e);process.exitCode=1;});
