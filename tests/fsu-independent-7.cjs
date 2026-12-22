const fs=require('fs'),vm=require('vm'),assert=require('assert');
const {JSDOM,VirtualConsole}=require('jsdom');
const source=fs.readFileSync('fsu-independent-7.js','utf8'),html=fs.readFileSync('index.html','utf8');
function boot(grade=7){const c={subjectCatalog:{math:{topics:[{name:'Многочлены, ФСУ и функции',grades:[grade],extra:42}]}},lessonHTML:i=>'old:'+i,document:{createElement:()=>({}),head:{append(){}}}};vm.createContext(c);vm.runInContext(source,c);return c;}
const c=boot(),lesson=c.lessonHTML(42);assert(lesson.startsWith('old:42'));assert.equal(c.lessonHTML(3),'old:3');assert.equal(boot(8).lessonHTML(42),'old:42');
vm.runInContext(source,c);assert.equal((c.lessonHTML(42).match(/data-fsu-independent7/g)||[]).length,1);
const cardPage=new JSDOM(lesson),d=cardPage.window.document;
assert.equal(d.querySelectorAll('[data-fsu-independent-card]').length,8);
assert.equal(d.querySelectorAll('[data-fsu-independent-mc]>li').length,10);
assert.equal(d.querySelectorAll('.fsu-independent-options>span').length,30);
assert.equal(d.querySelectorAll('[data-fsu-independent-written]>li').length,5);
assert.equal(d.querySelector('[data-fsu-independent-written]').start,11);
assert.equal(d.querySelectorAll('[data-fsu-independent-homework]>li').length,4);
assert.deepEqual([...d.querySelectorAll('[data-fsu-independent-homework]>li')].map(n=>n.textContent),['(2x+3)²','(3x−1)²','(2x−5)(2x+5)','(x+2)(x+6)']);
assert(!d.querySelector('input,button,details,[data-correct]'));
assert(!/Тамар|Виктор|освои|PHYS&MATH|минут|преподавател|ключи|правильный ответ/i.test(d.body.textContent));
assert(!/extraTests\.push|fetch\(|sendExtra\s*=|submitExtra\s*=|doPost|sessionStorage|correctIndex/.test(source));
assert(html.includes('<script src="fsu-independent-7.js?v=1"></script>'));
assert(html.indexOf('fsu-independent-7.js')>html.indexOf('materials-20261222.js'));
assert(html.indexOf('fsu-independent-7.js')<html.indexOf('physmath.js?v=4'));
// Formula signs, middle terms and the ordinary-product distractors checked independently.
for(const x of [-5,-1,0,2,7]){
 assert.equal((x+3)**2,x*x+6*x+9);assert.equal((x-3)**2,x*x-6*x+9);
 assert.equal((2*x-3)**2,4*x*x-12*x+9);assert.equal((2*x-3)*(2*x+3),4*x*x-9);
 assert.equal((3*x+2)**2,9*x*x+12*x+4);assert.equal((2*x-5)**2,4*x*x-20*x+25);
 assert.equal((5*x+2)*(5*x-2),25*x*x-4);assert.equal((x-1)*(x+4),x*x+3*x-4);
 assert.equal((x+3)**2-(x-3)**2,12*x);
 assert.equal((2*x+3)**2,4*x*x+12*x+9);assert.equal((3*x-1)**2,9*x*x-6*x+1);
 assert.equal((2*x-5)*(2*x+5),4*x*x-25);assert.equal((x+2)*(x+6),x*x+8*x+12);
}
cardPage.window.close();
// Full-site integration: only the target lesson gains cards; native questions are identical.
function page(text){const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));const inline=text.replace(/<script src="([^"]+)"><\/script>/g,(_,s)=>'<script>'+fs.readFileSync(s.split('?')[0],'utf8')+'</script>');
 const dom=new JSDOM(inline,{url:'https://algijeba.github.io/TESTS/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.scrollTo=()=>{};w.requestAnimationFrame=()=>0;w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({measureText:()=>({width:30}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});}});return {dom,errors};}
const loaded=w=>new Promise(r=>w.addEventListener('load',()=>setTimeout(r,30)));
(async()=>{
 const before=page(html.replace('<script src="fsu-independent-7.js?v=1"></script>',''));await loaded(before.dom.window);
 const questions=before.dom.window.eval('JSON.stringify(extraTests)');before.dom.window.close();
 const after=page(html),w=after.dom.window;await loaded(w);assert.equal(w.eval('JSON.stringify(extraTests)'),questions);
 const index=w.eval('subjectCatalog.math.topics.find(t=>t.name==="Многочлены, ФСУ и функции"&&t.grades.includes(7)).extra');w.eval('openExtra('+index+')');
 const root=w.document.getElementById('extra-root');assert.equal(root.querySelectorAll('[data-fsu-independent-card]').length,8);
 assert.equal(root.querySelectorAll('.triangle-question').length,15);assert.equal(root.querySelectorAll('.polynomials7 svg').length,4);
 assert(root.querySelector('[data-roots-analytic7]'));assert(root.querySelector('[data-dec22="fsu7"]'));
 for(const i of [6,w.eval('subjectCatalog.math.topics.find(t=>t.name==="Все действия с обыкновенными и алгебраическими дробями").extra')]){w.eval('openExtra('+i+')');assert(!w.document.querySelector('#extra-root [data-fsu-independent7]'));}
 assert.deepEqual(after.errors,[]);w.close();console.log('Eight confirmed grade-7 cards: 10 choices + 5 written tasks, 4 homework items, no keys, isolated route and preserved native tests verified');
})().catch(e=>{console.error(e);process.exitCode=1;});
