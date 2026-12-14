'use strict';
const assert=require('node:assert/strict'), E=require('./engine.js');
let seed=42871;
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const numeric=s=>{const [a,b]=String(s).split('/').map(Number);return a/(b??1);};
const nearly=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,[a,b]);
let verified=0;
for(const t of E.topics){
 const seen=new Set();
 for(let i=0;i<1200;i++){
  const q=E.make(t.id,i%3,rng),m=q.spec;
  seen.add(q.prompt);
  assert.ok(q.prompt && q.hint && q.steps.length);
  assert.equal(E.mark(q,q.answer),true,q.prompt);
  const cmp=v=>{nearly(numeric(q.answer),v);assert.equal(E.mark(q,String(v)),true);assert.equal(E.mark(q,String(v+1)),false);};
  const pair=(a,b)=>{
   nearly(numeric(q.expected[0]),a);nearly(numeric(q.expected[1]),b);assert.ok(E.mark(q,a+'; '+b));assert.ok(E.mark(q,'y='+b+' and x='+a));
   assert.equal(E.mark(q,point(a+1,b)),false);assert.equal(E.mark(q,'x='+a+', x='+b),false);
  };
  const point=(x,y)=>'('+x+','+y+')';
  switch(m.mode){
   case 'mid':pair((m.x1+m.x2)/2,(m.y1+m.y2)/2);break;
   case 'gradient':cmp((m.y2-m.y1)/(m.x2-m.x1));break;
   case 'perp':cmp((m.x1-m.x2)/(m.y2-m.y1));break;
   case 'value':cmp(m.a*m.x+m.b);break;
   case 'inverse':cmp((m.y-m.b)/m.a);break;
   case 'composite':cmp(m.a*m.c*m.x+m.a*m.d+m.b);break;
   case 'relation':{
    const seen=new Map();let good=true;
    for(const [x,y] of m.relation){if(seen.has(x)&&seen.get(x)!==y)good=false;seen.set(x,y);}
    assert.equal(q.answer,good?'Yes':'No');assert.equal(E.mark(q,good?'No':'Yes'),false);break;
   }
   case 'sum':cmp(m.n*180-360);break;
   case 'interior':cmp(180-360/m.n);break;
   case 'sides':{
    const angle=q.prompt.match(/polygon is ([-\d/]+) degrees/)[1];cmp(360/numeric(angle));break;
   }
   case 'linear':cmp((m.z-m.b)/m.a);break;
   case 'system':{
    const det=m.c*m.k-m.e*m.k;
    pair((m.r*m.k-m.t*m.k)/det,(m.c*m.t-m.e*m.r)/det);break;
   }
   case 'speed':cmp(m.dist/m.h);break;
   case 'distance':cmp(m.speed*m.minutes/60);break;
   case 'average':cmp((m.dist+m.d2)/(m.h+m.pause+m.t2));break;
   case 'expand':{
    // Evaluate the submitted polynomial at three distinct points to independently identify it.
    const parse=(x)=>String(q.answer).replace(/ /g,'').match(/[+-]?[^+-]+/g).reduce((sum,term)=>{
     if(!term.includes('x'))return sum+Number(term);
     const [c,p]=term.split('x');return sum+(c==='-'?-1:c===''||c==='+'?1:Number(c))*(p?x*x:x);
    },0);
    for(const x of [-4,0,3])nearly(parse(x),m.level===0?m.a*(m.b*x+m.c):(m.a*x+m.b)*(m.c*x+m.d)-(m.level===2?m.c:0));
    assert.ok(!E.mark(q,q.answer+'+1'));assert.ok(E.mark(q,q.answer.replace('^2','²'))); break;
   }
   case 'hire':cmp(m.deposit+m.months*m.monthly);break;
   case 'balance':case 'interest':{
    let amount=m.principal;
    for(let j=0;j<m.years;j++)amount+=amount*m.rate/100;
    if(m.mode==='interest')amount-=m.principal;
    cmp(Math.round((amount+1e-9)*100)/100);break;
   }
   case 'acceleration':cmp(m.v/m.t);break;
   case 'triangle':cmp(m.t*m.v/2);break;
   case 'trapezium':cmp(m.t*m.v/2+m.steady*m.v+m.stop*m.v/2);break;
   default:throw Error(m.mode);
  }
  assert.equal(E.mark(q,'0/0'),false);assert.equal(E.mark(q,'2+alert(1)'),false); verified++;
 }
 console.log(t.label+': 1,200 independently checked ('+seen.size+' distinct prompts)');
}
const half={answer:'1/2',kind:'number',spec:{}};
for(const s of ['½','1/2','0.5','2 / 4','.50'])assert.ok(E.mark(half,s),s);
assert.ok(E.mark({...half,answer:'-3/2'},'−1½'));
const ordered={kind:'pair',expected:[1/2,-2]};
for(const s of ['(½, −2)','1/2,-2','y=-2; x=.5','x=2/4 and y=-2'])assert.ok(E.mark(ordered,s),s);
for(const s of ['(-2, .5)','y=.5, x=-2','x=.5 x=-2','(1/0,-2)'])assert.equal(E.mark(ordered,s),false,s);
assert.ok(E.mark({answer:'15/2',kind:'number',unit:'km/h',spec:{}},'7.5 km/h'));
console.log(verified+' questions; equivalent formats and malformed input verified.');
