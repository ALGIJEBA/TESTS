const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync('roots-analytic-7.js','utf8'),html=fs.readFileSync('index.html','utf8');
function boot(grade=7){
 const c={subjectCatalog:{math:{topics:[{name:'Многочлены, ФСУ и функции',section:'Алгебра',grades:[grade],extra:42}]}},
 lessonHTML:i=>'<div>original:'+i+'</div>',document:{createElement:()=>({}),head:{append(){}}}};
 vm.createContext(c);vm.runInContext(source,c);return c;
}
const c=boot(),lesson=c.lessonHTML(42);
assert.equal(c.lessonHTML(1),'<div>original:1</div>');assert.equal(boot(8).lessonHTML(42),'<div>original:42</div>');
assert(lesson.startsWith('<div>original:42</div>'));assert.equal((lesson.match(/<article>/g)||[]).length,8);
assert.equal((lesson.match(/<details>/g)||[]).length,8);assert.equal((lesson.match(/<svg /g)||[]).length,1);
assert(lesson.includes('0≤x<16'));assert(lesson.includes('x≥0, x≠4'));assert(lesson.includes('x>4'));
assert(lesson.includes('Минимум A=2 достигается при x=0'));assert(lesson.includes('√u²=|u|'));
assert(!/Вера|Виктория|освоил|оплат|расписан/.test(lesson));
assert(!/extraTests\.push|fetch\(|submitExtra|sendExtra|sessionStorage|doPost/.test(source));
assert(html.includes('<script src="roots-analytic-7.js?v=1"></script>'));
assert(html.indexOf('roots-analytic-7.js')>html.indexOf('polynomials-fsu-functions-7.js'));
assert(html.indexOf('roots-analytic-7.js')<html.indexOf('physmath.js?v=4'));
// Numerical checks target domain boundaries, signs and equality cases in the source.
const near=(a,b)=>assert(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' != '+b);
const a=(Math.sqrt(7)+Math.sqrt(3))**2,b=(Math.sqrt(7)-Math.sqrt(3))**2;
near(a+b,20);near(a-b,4*Math.sqrt(21));near(a*b,16);
for(const x of [0,4,9,16,25]){
 near((Math.sqrt(x)+4)**2-(Math.sqrt(x)-4)**2,16*Math.sqrt(x));
 near(Math.sqrt(x-6*Math.sqrt(x)+9),Math.abs(Math.sqrt(x)-3));
}
near(Math.sqrt(11+6*Math.sqrt(2))+Math.sqrt(11-6*Math.sqrt(2)),6);
near(Math.sqrt(11+6*Math.sqrt(2))*Math.sqrt(11-6*Math.sqrt(2)),7);
function rational(x){return x>=0&&x!==16?(x-8*Math.sqrt(x)+16)/(x-16):NaN;}
near(rational(0),-1);assert(rational(9)<0);assert(rational(25)>0);assert(Number.isNaN(rational(16)));
for(const x of [0,1,25])near((Math.sqrt(x)+3)**2-6*Math.sqrt(x)-x,9);
function areaDifference(x){return x>4?(Math.sqrt(x)+2)**2-(Math.sqrt(x)-2)**2:NaN;}
assert(Number.isNaN(areaDifference(4)));near(areaDifference(25),40);near(areaDifference(100)/areaDifference(25),2);
function research(x){if(x<0||x===4)return NaN;const t=(Math.sqrt(x)+2)/(Math.sqrt(x)-2);return t*t+1/(t*t);}
near(research(0),2);assert(Number.isNaN(research(4)));
for(const x of [0.01,1,3.9,4.1,9,16,100,10000])assert(research(x)>2);
console.log('Eight analytical tasks: grade-7 scope, unchanged test engine, domains, signs, modulus and attained minimum verified');
