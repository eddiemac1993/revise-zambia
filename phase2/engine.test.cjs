'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const E=require('./engine.js');
function prng(seed){
  return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2**32;};
}
const numeric=x=>{const [a,b=1]=x.split('/').map(Number);return a/b;};
const json=x=>JSON.parse(x.replace(/\{/g,'[').replace(/\}/g,']'));
const sum=x=>x.reduce((p,q)=>p+q,0);
const sorted=x=>[...x].sort((a,b)=>a-b);
const nearest=(x,interval)=>{
  const lower=x-x%interval,upper=lower+interval;
  return x-lower<upper-x?lower:upper;
};
function independent(q) {
  const x=q.spec, {a,b,c,d,e,n,mode,level}=x;
  const {topic}=q;
  switch(topic) {
   case 'numbers': {
     // Parse displayed operands. Check precedence independently by factoring.
     const values=q.prompt.match(/\d+/g).map(Number);
     return values.length===3?(q.prompt.includes('(')?values[2]*values[0]+values[2]*values[1]:values[0]+values[1]*values[2]):
      values[0]*values[2]+values[1]*values[2]-values[3]/values[4];}
   case 'integers': if(mode==='temperature'){
     // Walking along the number line can also be counted discretely.
     const count=Array.from({length:x.delta},(_,i)=>x.start+i+1);
     assert.equal(q.diagram.start,x.start);
     return count[count.length-1];
   }
   if(mode==='divide') return -Math.abs(x.a*x.b/x.b);
   if(mode==='subtract') return b-a;
   return sum(Array(b).fill(-a))+(level===2?c:0);
   case 'fractions': return mode==='strip'?n/d:(x.a-x.sub)/100+n/d;
   case 'percentages': return mode==='share'?(a/100)*b:mode==='discount'?a-(a*b)/100:Math.round(((a-(a*b)/100)*(1+c/100))*100+1e-9)/100;
   case 'approximation': return mode==='error'?100*Math.abs(1-x.estimate/x.actual):mode==='significant'
      ?nearest(x.raw,10**(Math.floor(Math.log10(x.raw))+1-x.sf)):nearest(a,100)+(mode==='estimate'?nearest(b,100):0);
   case 'sets': {
     const union=new Set([...a,...b]);
     return mode==='union'?sorted(union):mode==='intersection'?a.filter(i=>b.includes(i)):mode==='difference'?a.filter(i=>!b.includes(i)):x.all.filter(i=>!union.has(i));
   }
   case 'algebra': {
     if(mode==='evaluate')return sum([...Array(a).fill(x.x),b]);
     const f=t=>level===1?sum([a*t,b,c*t,d]):sum(Array(a).fill(b*t+c))-(d*t+d);
     return [f(1)-f(0),f(0)];
   }
   case 'matrices': {
     if(mode==='transpose')return [[a[0][0],a[1][0]],[a[0][1],a[1][1]]];
     if(mode==='add')return [[a[0][0]+b[0][0],a[0][1]+b[0][1]],[a[1][0]+b[1][0],a[1][1]+b[1][1]]];
     const cols=[[b[0][0],b[1][0]],[b[0][1],b[1][1]]];
     return a.map(row=>cols.map(col=>sum(row.map((v,i)=>v*col[i]))));
   }
   case 'angles': return mode==='opposite'?a:180-sum(mode==='straight'?[a]:[b,c]);
   case 'pythagoras': {
     assert(Math.abs(Math.hypot(x.a,x.b)-x.c)<1e-8);
     return x.miss==='c'?Math.hypot(x.a,x.b):Math.round(Math.sqrt(x.c**2-(x.miss==='b'?x.a:x.b)**2));
   }
   case 'statistics': {
     const {labels,values,index,ranges}=x;
     if(mode==='frequency')return values[index];
     if(mode==='total')return sum(values);
     const list=(labels||ranges.map(([low,high])=>(low+high)/2)).flatMap((score,i)=>Array(values[i]).fill(score));
     if(mode==='median') return sum([list[Math.ceil(list.length/2)-1],list[Math.floor(list.length/2)]])/2;
     return sum(list)/list.length;
   }
   default: throw Error(topic);
  }
}
function answerValues(q){
  if(q.kind==='set'||q.kind==='matrix')return json(q.answer);
  if(q.kind==='linear'){
    const [a,b]=q.answer.replace(/ /g,'').split('x');
    return [a===''?1:a==='-'?-1:Number(a),Number(b||0)];
  }
  return numeric(q.answer);
}
const context={};vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'engine.js'),'utf8'),context);
assert.deepEqual(Array.from(context.LNEngine.topics,t=>t.id),E.topics.map(t=>t.id));
let total=0;
for(const [ix,t] of E.topics.entries()){
 const rng=prng(0x79FD01+ix*997),prompts=new Set(),modes=new Set();
 for(let i=0;i<1200;i++){
  const q=E.make(t.id,i%3,rng),expect=independent(q);
  assert.equal(q.topic,t.id);
  assert(q.prompt.trim()&&q.hint.trim()&&q.steps.length>=1&&q.answer.trim());
  assert(q.steps.every(s=>typeof s==='string'&&s.length));
  assert.equal(E.mark(q,q.answer),true);
  assert.equal(E.mark(q,''),false);
  assert.equal(E.mark(q,'Infinity'),false);
  assert.equal(E.mark(q,'1e9'),false);
  const actual=answerValues(q);
  if(q.kind==='number'){
   assert(Math.abs(actual-expect)<1e-9*Math.max(1,Math.abs(expect)),JSON.stringify(q));
   assert(E.mark(q,String(expect)),JSON.stringify(q));
   assert(!E.mark(q,String(expect+1)),JSON.stringify(q));
  }else{
   assert.deepEqual(actual,expect,JSON.stringify(q));
   if(q.kind==='set'){
    assert(E.mark(q,expect.slice().reverse().join(';')));
    assert(!E.mark(q,[...expect,9999].join(',')));
   }
   if(q.kind==='matrix'){
    assert(E.mark(q,expect.map(r=>r.join(',')).join(';')));
    assert(E.mark(q,JSON.stringify(expect)));
    assert(!E.mark(q,'['+expect[0].join(',')+']'));
   }
   if(q.kind==='linear'){
    assert(E.mark(q,expect[1]+(expect[0]>0?'+':'')+expect[0]+'*x'));
    assert(!E.mark(q,(expect[1]+1)+(expect[0]>0?'+':'')+expect[0]+'x'));
   }
  }
  prompts.add(q.prompt);modes.add(q.spec.mode||q.spec.miss);total++;
 }
 assert(prompts.size>350, t.id+' lacked variety: '+prompts.size);
 console.log(t.id+': 1200 verified ('+prompts.size+' distinct prompts; '+modes.size+' variations)');
}
const r=prng(891);
let q;
do {q=E.make('fractions',0,r);} while(q.answer!=='1/2');
for(const x of ['2/4',' 0.5 ','.5','+1 / 2'])assert(E.mark(q,x),x);
for(const x of ['1 / 0','1 2','0.5xyz','2**1','½+0','1,2'])assert(!E.mark(q,x),x);
assert(!E.mark(E.make('algebra',1,r),'2xx'));
assert(!E.mark(E.make('algebra',1,r),'2**x'));
let a={level:0};
for(const [response,want] of [[true,0],[true,0],[true,1],[true,1],[true,1],[true,2],[false,2],[true,2],[false,2],[false,1],[false,1],[false,0],[false,0],[false,0]]){
 a=E.adaptive(a,response);assert.equal(a.level,want);
}
console.log(total+' questions independently checked; acceptance, browser export and adaptive sequences passed.');
