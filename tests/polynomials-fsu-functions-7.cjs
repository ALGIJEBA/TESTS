const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('index.html','utf8'),source=fs.readFileSync('polynomials-fsu-functions-7.js','utf8');
const title='Многочлены, ФСУ и функции';
function boot(saved=null){
 const c={extraTests:[],tutoringLessons:[],extraStates:new Map(),subjectCatalog:{math:{topics:[]}},
 sessionStorage:{getItem:key=>{assert.equal(key,'tests-attempt-v1:'+title);return saved===null?null:JSON.stringify(saved);}},
 document:{createElement:()=>({}),head:{append(){}}},lessonHTML:i=>'old:'+i};
 vm.createContext(c);vm.runInContext(source,c);return c;
}
const c=boot(),q=c.extraTests[0].questions;
assert.equal(q.length,15);assert.equal(q.filter(x=>x.options).length,10);
assert.deepEqual(Array.from(c.subjectCatalog.math.topics[0].grades),[7]);assert.equal(c.subjectCatalog.math.topics[0].section,'Алгебра');
assert.equal(c.lessonHTML(8),'old:8');const lesson=c.lessonHTML(0);
assert.equal((lesson.match(/<figure>/g)||[]).length,4);
assert.equal((lesson.match(/<li>/g)||[]).length,24);
assert(lesson.includes('Ox: (1,5;0)'));assert(lesson.includes('6a+9'));
assert(!/Вера|Виктория|освоил|оплат|расписан/.test(lesson));
assert(!/fetch\(|submitExtra\s*=|sendExtra\s*=|doPost|eval\(/.test(source));
assert(html.includes('<script src="polynomials-fsu-functions-7.js?v=1"></script>'));
assert(html.indexOf('polynomials-fsu-functions-7.js')<html.indexOf('physmath.js?v=4'));
assert.deepEqual(q.slice(0,10).map(x=>x.correctIndex),[0,1,2,0,1,2,0,1,2,0]);
// Compute the three product answers independently at several x values.
for(const x of [-3,0,2]){
 assert.equal((x+2)*(x+5),x*x+7*x+10);assert.equal((x-3)*(x-4),x*x-7*x+12);
 assert.equal((2*x+1)*(x-3),2*x*x-5*x-3);
}
const good=[['3x²+13x−10','-10+13*x+3x^2','3х^2 + 13х - 10'],['16x','8*x+8x'],['(x−6)²','(6-x)^2'],['5;2;-4',' 5 ; 2 ; −4 '],['4x+7','y=7+4*x']];
good.forEach((values,i)=>values.forEach(v=>assert(q[10+i].check(v),v)));
const bad=[['3x^2+17x-10','3x2+13x-10','3x^2+13x-10junk','alert(1)'],['16','16x^2'],['(x+6)^2','x^2-12x+36'],['5;2','5;;-4','5;2;-4;0','5;2;-5'],['4x-7','4x+7;3;7;11']];
bad.forEach((values,i)=>['',...values].forEach(v=>assert(!q[10+i].check(v),v)));
const saved={payload:{testTitle:title,total:15},selected:Array(15).fill('')};assert(boot(saved).extraStates.has(0));assert(!boot({...saved,payload:{testTitle:'other',total:15}}).extraStates.has(0));
// Drive the existing submitExtra with all 15 exact answers; never send a real attempt.
c.extraIndex=0;c.crypto={randomUUID:()=> 'test_attempt_20261220'};c.confirm=()=>true;
c.document.getElementById=id=>({value:'Проверка',textContent:''});
c.document.querySelector=selector=>{
 const m=selector.match(/extra-(?:open-)?(\d+)/);assert(m,selector);const i=Number(m[1]);
 return {value:q[i].options?String(q[i].correctIndex):q[i].answer};
};
c.openExtra=()=>{};c.sendExtra=i=>{c.sent=c.extraStates.get(i).payload;};
vm.runInContext(html.slice(html.indexOf('function parseNumericAnswer('),html.indexOf('function renderExtraResults(')),c);
c.submitExtra();assert.equal(c.sent.correct,15);assert.equal(c.sent.answered,15);assert.equal(c.sent.details.length,15);
assert.equal(c.sent.details[10].answer,'3x²+13x−10');assert.equal(c.sent.details[13].expected,'5;2;−4');
const server={};vm.createContext(server);vm.runInContext(fs.readFileSync('Code.gs','utf8'),server);server.validateAttempt_(c.sent);
console.log('Polynomials grade7: source answers, expression input, 10+5 questions, diagrams, scoped routing, restored attempt and unchanged Apps Script contract passed');
// Render the whole site and exercise the real form, acknowledgement and reload.
const {JSDOM,VirtualConsole}=require('jsdom');
const inline=html.replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>'<script>'+fs.readFileSync(src.split('?')[0],'utf8')+'</script>');
function page(storage){
 const errors=[],sent=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(inline,{url:'https://algijeba.github.io/TESTS/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
  w.scrollTo=()=>{};w.requestAnimationFrame=()=>0;w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({measureText:()=>({width:30}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
  w.HTMLFormElement.prototype.submit=function(){sent.push(JSON.parse(this.querySelector('[name=payload]').value));};
  if(storage)for(const[k,v]of Object.entries(storage))w.sessionStorage.setItem(k,v);
 }});return {dom,errors,sent};
}
const loaded=w=>new Promise(r=>w.addEventListener('load',()=>setTimeout(r,30)));
(async()=>{
 let p=page(),w=p.dom.window;await loaded(w);
 const i=w.eval('extraTests.findIndex(t=>t.title==="'+title+'")');assert(i>=0);
 w.eval('renderCatalog("math",7,null,"Алгебра")');assert(w.document.getElementById('math').textContent.includes(title));
 w.eval('openExtra('+i+')');let root=w.document.getElementById('extra-root');
 assert.equal(root.querySelectorAll('.polynomials7 svg').length,4);
 assert.equal(root.querySelectorAll('.triangle-question').length,15);
 root.querySelector('#extra-name').value='Проверка';
 const test=w.eval('extraTests['+i+']');test.questions.forEach((question,j)=>{
  if(question.options)root.querySelector('[name=extra-'+j+'][value="'+question.correctIndex+'"]').checked=true;
  else root.querySelector('[name=extra-open-'+j+']').value=question.answer;
 });
 w.eval('submitExtra()');assert.equal(p.sent.length,1);const payload=p.sent[0];assert.equal(payload.correct,15);server.validateAttempt_(payload);
 assert(root.textContent.includes('100%'));assert.equal(root.querySelectorAll('.audit-topic-row').length,2);
 w.dispatchEvent(new w.MessageEvent('message',{origin:'https://script.google.com',data:{type:'TRIANGLE_TEST_SAVED',attemptId:payload.attemptId,ok:true}}));
 const storage={...w.sessionStorage};assert.deepEqual(p.errors,[]);w.close();
 p=page(storage);w=p.dom.window;await loaded(w);w.eval('openExtra('+i+')');
 assert.equal(w.eval('extraStates.get('+i+').payload.correct'),15);assert.equal(p.sent.length,0);
 assert.equal(w.document.querySelectorAll('#extra-root input[name^=extra-open-]:disabled').length,5);
 assert.deepEqual(p.errors,[]);w.close();console.log('Full-site form, 15/15 score, topic chart, Sheets payload and acknowledged reload passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
