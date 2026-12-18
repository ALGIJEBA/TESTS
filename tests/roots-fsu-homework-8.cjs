const fs=require('fs'),vm=require('vm'),assert=require('assert');
const tests=[{title:'Квадратные корни и ОДЗ',questions:[{answer:'unchanged'}]},{title:'Другая тема'}],styles=[];
const c=vm.createContext({extraTests:tests,lessonHTML:i=>'original-'+i,document:{createElement:()=>({}),head:{append:s=>styles.push(s)}}});
vm.runInContext(fs.readFileSync('roots-fsu-homework-8.js','utf8'),c);
const html=c.lessonHTML(0);assert(html.startsWith('original-0'));assert.equal(c.lessonHTML(1),'original-1');
const tasks=[...html.matchAll(/<li>(.*?)<\/li>/g)].map(m=>m[1]);assert.equal(tasks.length,14);
assert.deepEqual(tasks.slice(0,6),['(√5 + 3)²','(2√3 − √2)²','(√18 + √8)²','(√11 − √7)(√11 + √7)','(√12 + √27)² − √75','(2√5 + √3)² − (2√5 − √3)²']);
assert(tasks[6].includes('x² − 7'));assert(tasks[6].includes('x + √7'));assert(tasks[6].includes('x ≠ −√7'));assert(tasks[7].includes('√7 − √3'));assert(tasks[8].includes('двумя способами'));assert(!html.includes('<details'));assert(!html.includes('Вера'));assert(!html.includes('Софья'));assert.equal(tests[0].questions[0].answer,'unchanged');
assert(styles[0].textContent.includes('inline-flex'));
const index=fs.readFileSync('index.html','utf8');assert(index.indexOf('roots-fsu-homework-8.js')>index.indexOf('coordinates-homework-7.js'));
console.log('Roots homework: all nine source conditions, domain restriction, scoped lesson, stacked fractions and unchanged test data verified');

const f=(a,b)=>'<span class="rf8-fraction"><span>'+a+'</span><span>'+b+'</span></span>';
assert.deepEqual(tasks.slice(9),[
 f('x + √3','4')+' + '+f('x − √3','6'),
 f('x² − 9','x − 3')+' − '+f('x² − 6x + 9','x − 3'),
 f('x² − 5','x + √5')+' · '+f('2√5','x − √5'),
 f('x² − 12','x + 2√3')+' : '+f('x − 2√3','√3'),
 '★ '+f('x² − 5','x − √5')+' − '+f('x² − 2√5x + 5','x − √5')+' = 4√5'
]);
assert(html.includes('обязательно укажи ОДЗ'));assert(!html.includes('Дарьяна'));
assert(index.includes('roots-fsu-homework-8.js?v=2'));
console.log('Five confirmed radical fractions tasks and required domain instruction verified');
