const fs=require('fs'),vm=require('vm'),assert=require('assert');
const {JSDOM,VirtualConsole}=require('jsdom');
const source=fs.readFileSync('powers-fractions-homework-8.js','utf8'),html=fs.readFileSync('index.html','utf8');
function boot(grade=8){const c={subjectCatalog:{math:{topics:[{name:'Все действия с обыкновенными и алгебраическими дробями',grades:[grade],extra:42}]}},lessonHTML:i=>'old:'+i,document:{createElement:()=>({}),head:{append(){}}}};vm.createContext(c);vm.runInContext(source,c);return c;}
const c=boot(),lesson=c.lessonHTML(42);assert(lesson.startsWith('old:42'));assert.equal(c.lessonHTML(3),'old:3');assert.equal(boot(7).lessonHTML(42),'old:42');vm.runInContext(source,c);assert.equal((c.lessonHTML(42).match(/data-powers-fractions8/g)||[]).length,1);
const card=new JSDOM(lesson),d=card.window.document,items=[...d.querySelectorAll('.powers-fractions8 li')];
assert.equal(items.length,5);assert.equal(items[0].querySelector('.pf8-expression').textContent,'2⁻³');
const expressions=items.map(n=>n.querySelector('.pf8-expression').innerHTML.replace(/<span class="pf8-fraction"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g,'($1)/($2)'));
assert.deepEqual(expressions,['2⁻³','((2)/(3))⁻²','(x²−16)/(x−4)','(x²+6x+9)/(x+3)','(x²−9)/(x−3)=0']);
assert.equal(d.querySelectorAll('.pf8-hint').length,5);assert(items[4].textContent.includes('проверь корень подстановкой'));
assert(!d.querySelector('input,button,details,[data-correct]'));assert(!/Софь|Тамар|PHYS&MATH|x=−3|1\/8|9\/4|Ответы|освоил/.test(d.body.textContent));
assert(!/extraTests\.push|fetch\(|sendExtra\s*=|submitExtra\s*=|doPost|sessionStorage|correctIndex/.test(source));
assert(html.includes('<script src="powers-fractions-homework-8.js?v=1"></script>'));
// Original domains remain excluded even when the polynomial quotient extends there.
assert.equal(2**-3,1/8);assert(Math.abs((2/3)**-2-9/4)<1e-12);
for(const x of [-7,-3,0,3,7])assert.equal((x*x-16)/(x-4),x+4);
assert(!Number.isFinite((4*4-16)/(4-4)));
for(const x of [-7,0,3,7])assert.equal((x*x+6*x+9)/(x+3),x+3);
assert(!Number.isFinite(((-3)**2+6*(-3)+9)/(-3+3)));
const equation=x=>x===3?NaN:(x*x-9)/(x-3);assert.equal(equation(-3),0);assert(Number.isNaN(equation(3)));assert.notEqual(equation(0),0);
card.window.close();
function page(text){const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));const inline=text.replace(/<script src="([^"]+)"><\/script>/g,(_,s)=>'<script>'+fs.readFileSync(s.split('?')[0],'utf8')+'</script>');const dom=new JSDOM(inline,{url:'https://algijeba.github.io/TESTS/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.scrollTo=()=>{};w.requestAnimationFrame=()=>0;w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({measureText:()=>({width:30}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});}});return {dom,errors};}
const loaded=w=>new Promise(r=>w.addEventListener('load',()=>setTimeout(r,30)));
(async()=>{const before=page(html.replace('<script src="powers-fractions-homework-8.js?v=1"></script>',''));await loaded(before.dom.window);const questions=before.dom.window.eval('JSON.stringify(extraTests)');before.dom.window.close();const after=page(html),w=after.dom.window;await loaded(w);assert.equal(w.eval('JSON.stringify(extraTests)'),questions);const index=w.eval('subjectCatalog.math.topics.find(t=>t.name==="Все действия с обыкновенными и алгебраическими дробями"&&t.grades.includes(8)).extra');w.eval('openExtra('+index+')');const root=w.document.getElementById('extra-root');assert.equal(root.querySelectorAll('[data-powers-fractions8] li').length,5);assert.equal(root.querySelectorAll('.triangle-question').length,15);assert(root.querySelector('[data-dec22="fractions8"]'));w.eval('openExtra(6)');assert(!w.document.querySelector('#extra-root [data-powers-fractions8]'));assert.deepEqual(after.errors,[]);w.close();console.log('Five source homework tasks: grade-8 scope, hints without answers, zero RHS, original domains, root check and unchanged native questions verified');})().catch(e=>{console.error(e);process.exitCode=1;});
