const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
const numeric=html.slice(html.indexOf('function parseNumericAnswer('),html.indexOf('function questionTextForResults('));
const source=fs.readFileSync('linear-functions-7.js','utf8');
function boot(saved=null,hash=''){
 const title='Линейные функции: графики и системы';
 const ctx={catalogSelection:null,extraTests:[],tutoringLessons:[],extraStates:new Map(),subjectCatalog:{math:{topics:[]}},
  sessionStorage:{getItem:key=>{assert.equal(key,'tests-attempt-v1:'+title);return saved===null?null:JSON.stringify(saved);}},
  document:{createElement:()=>({}),head:{append(){}}},lessonHTML:i=>'old:'+i,location:{hash},
  window:{addEventListener(){}},openExtra(i){ctx.opened=i;},addTestBreadcrumb(){ctx.breadcrumb=true;}};
 vm.createContext(ctx);vm.runInContext(numeric+'\n'+source,ctx);return ctx;
}
const ctx=boot(),test=ctx.extraTests[0],questions=test.questions;
assert.equal(questions.length,15);assert.equal(questions.filter(q=>q.options).length,10);
assert.deepEqual(Array.from(ctx.subjectCatalog.math.topics[0].grades),[7]);
assert.equal(ctx.subjectCatalog.math.topics[0].section,'Алгебра');
assert.equal(ctx.lessonHTML(99),'old:99');
const lesson=ctx.lessonHTML(0);
assert.equal((lesson.match(/<article /g)||[]).length,6);
assert.equal((lesson.match(/<figure>/g)||[]).length,3);
assert(!/Виктор|профил|Сама|С помощью/.test(lesson));
assert(!/fetch|doPost|endpoint|submitExtra\s*=/.test(source));
const numericAnswers=[3*2-1,'(0; 6)','y = −3x + 1',2,'(2; 5)','(2; 0)','y = 2x + 1 и y = 2x − 5','(−1; 3)','Уменьшится на 6',3];
questions.slice(0,10).forEach((q,i)=>assert.equal(q.options[q.correctIndex],String(numericAnswers[i])));
const expected=[[-(-1)+3,-0+3,-2+3],[(4-(-2))/3,-2],[6/3,2*(6/3)+1],[(5+3)/(-2)],[15,80,15*6+80,(200-80)/15]];
questions.slice(10).forEach((q,i)=>{
 assert(q.check(expected[i].join(';')));
 assert(q.check(expected[i].map(n=>n*2+'/2').join(';')));
 assert(!q.check(expected[i].concat(999).join(';')));
 assert(!q.check(expected[i].map(n=>n+1).join(';')));
 assert(!q.check(''));assert(!q.check('1/0'));
});
assert(!questions[11].check('2;--2'));
const saved={payload:{testTitle:test.title,total:15},selected:Array(15).fill('')};
assert(boot(saved).extraStates.has(0));assert(!boot({...saved,selected:[]}).extraStates.has(0));
const linked=boot(null,'#linear-functions-7');assert.equal(linked.opened,0);assert(linked.breadcrumb);
assert.equal(linked.catalogSelection.grade,7);
assert(html.includes('<script src="linear-functions-7.js?v=1"></script>'));
assert(html.indexOf('linear-functions-7.js')<html.indexOf('physmath.js?v=4'));
console.log('Linear functions: routing, 10+5 questions, numeric tuples, restored attempts, diagrams and source privacy verified');
