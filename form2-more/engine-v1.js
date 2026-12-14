/* Form 2 Mathematics I, Zambia Ministry of Education, sections 2.1, 2.2, 2.4, 2.5 and 2.6.
   https://www.edu.gov.zm/wp-content/uploads/2025/04/MATHEMATICS-O-LEVEL-FORMS-1-4.pdf#page=23
   Original practice; not ECZ exam questions. Reuses Form 1 numeric marking and adaptation. */
((root) => {
'use strict';
const base=typeof module==='object'&&module.exports?require('../phase2/engine.js'):root.LNEngine;
const topics=[
 {id:'coordinate',label:'Coordinate geometry',source:'2.1'},
 {id:'functions',label:'Relations and functions',source:'2.2'},
 {id:'polygons',label:'Polygons',source:'2.4'},
 {id:'equations',label:'Linear and simultaneous equations',source:'2.5'},
 {id:'travel',label:'Distance–time problems',source:'2.6'}
];
const minus=s=>s.replace(/[−–]/g,'-');
const glyphs={'½':'1/2','⅓':'1/3','⅔':'2/3','¼':'1/4','¾':'3/4','⅕':'1/5','⅖':'2/5','⅗':'3/5','⅘':'4/5','⅙':'1/6','⅚':'5/6','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'};
function normal(s) {
 s=minus(s.trim());
 const v=s.match(/^([+-]?)([0-9]*)\s*([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])$/);
 if(v){const [a,b]=glyphs[v[3]].split('/').map(Number);return v[1]+(Number(v[2]||0)*b+a)+'/'+b;}
 return s;
}
const numeric=(answer,s,unit)=>base.mark({kind:'number',answer:String(answer),unit},normal(s));
function mark(q,s){
 if(typeof s!=='string'||s.length>120)return false;
 s=minus(s.trim());
 if(q.kind==='choice'){
  s=s.toLowerCase().replace(/[.!]$/,'').trim();
  return q.expected ? ['yes','y','function','it is a function'].includes(s) : ['no','n','not a function','it is not a function'].includes(s);
 }
 if(q.kind!=='pair'){
  if(q.spec.mode==='linear') s=s.replace(/^x\s*=\s*/i,'');
  if(q.unit==='km')s=s.replace(/\s*km\s*$/i,'');
  if(q.unit==='km/h')s=s.replace(/\s*(?:km\s*\/\s*h(?:r)?|kph|km\s+per\s+hour)\s*$/i,'');
  return numeric(q.answer,s,(q.unit==='km/h'||q.unit==='km')?undefined:q.unit);
 }
 if(s.startsWith('(')&&s.endsWith(')'))s=s.slice(1,-1);
 const parts=s.split(/[,;]\s*|\s+(?:and\s+)?(?=[xy]\s*=)/i);
 if(parts.length!==2)return false;
 if(parts.every(p=>/^\s*[xy]\s*=/i.test(p))){
  const labels=parts.map(p=>p.trim()[0].toLowerCase());
  if(labels[0]===labels[1])return false;
  return parts.every((p,i)=>numeric(q.expected[labels[i]==='x'?0:1],p.replace(/^\s*[xy]\s*=\s*/i,'')));
 }
 return parts.every((p,i)=>numeric(q.expected[i],p));
}
function fraction(a,b) {
 if(b<0){a=-a;b=-b;}
 let x=Math.abs(a),y=b;
 while(y){const t=x%y;x=y;y=t;}
 return b/x===1?String(a/x):a/x+'/'+b/x;
}
const point=(x,y)=>'('+x+', '+y+')';
const signed=n=>n<0?' - '+(-n):' + '+n;
const term=(a,letter)=>a===1?letter:a===-1?'-'+letter:a+letter;
const expression=(a,b)=>term(a,'x')+(b?signed(b):'');
function make(topic,level,rng=Math.random){
 if(!topics.some(t=>t.id===topic)||!Number.isInteger(level)||level<0||level>2)throw Error('Unknown Form 2 topic or level');
 const pick=(a,b)=>a+Math.floor(rng()*(b-a+1));
 const non=(a,b)=>{const x=pick(a,b-1);return x>=0?x+1:x;};
 const num=(prompt,answer,hint,steps,spec,extra={})=>({topic,level,prompt,answer:String(answer),hint,steps,spec:{...spec,level},kind:'number',...extra});
 const pair=(prompt,a,b,hint,steps,spec)=>num(prompt,point(a,b),hint,steps,spec,{kind:'pair',expected:[a,b],format:'Enter an ordered pair, for example (2, -3).'});
 if(topic==='coordinate'){
  const x1=pick(-15,12),y1=pick(-17,16),dx=pick(1,18),dy=non(-18,19),x2=x1+dx,y2=y1+dy;
  const pts='A'+point(x1,y1)+' and B'+point(x2,y2);
  if(level===0)return pair('Find the midpoint of '+pts+'.',fraction(x1+x2,2),fraction(y1+y2,2),
   'Average the x-values and y-values separately.', ['Add the x-values: '+x1+' + ('+x2+') = '+(x1+x2)+'.','Add the y-values: '+y1+' + ('+y2+') = '+(y1+y2)+'.','Divide each sum by 2.'],{mode:'mid',x1,y1,x2,y2});
  const perp=level===2, ans=perp?fraction(-dx,dy):fraction(dy,dx);
  return num('Find the gradient of '+(perp?'a line perpendicular to the line through ':'the line through ')+pts+'. Give an exact value.',ans,
   perp?'Find the original gradient first. Perpendicular gradients multiply to -1.':'Gradient is change in y divided by change in x.',
   ['Rise: '+y2+' - ('+y1+') = '+dy+'. Run: '+x2+' - ('+x1+') = '+dx+'.','Original gradient: '+fraction(dy,dx)+'.',...(perp?['Take the negative reciprocal: '+ans+'.']:[])],{mode:perp?'perp':'gradient',x1,y1,x2,y2});
 }
 if(topic==='functions'){
  const a=non(-8,12),b=pick(-16,18),c=non(-7,9),d=pick(-13,18),x=pick(-14,14);
  if(level===0&&pick(0,3)===0){
   const relation=[[x,a],[x+1,b],[x+2,c]], repeated=pick(0,1)===1;
   if(repeated)relation.push([x,a+pick(1,8)]);
   return num('Is the relation {'+relation.map(v=>point(...v)).join(', ')+'} a function? Answer yes or no.',repeated?'No':'Yes','Each input in a function has exactly one output.',
    [repeated?'The input '+x+' has two different outputs.':'Each input appears once, so each has one output.'],{mode:'relation',relation},{kind:'choice',expected:!repeated,format:'Enter Yes or No.'});
  }
  const y=a*x+b;
  if(level===0)return num('Given f(x) = '+expression(a,b)+', find f('+x+').',y,'Replace x with the given number.',
   ['Multiply '+a+' by '+x+': '+(a*x)+'.','Add ('+b+'): '+y+'.'],{mode:'value',a,b,x});
  if(level===1)return num('Given f(x) = '+expression(a,b)+' and f(x) = '+y+', find x.',x,'Undo the addition, then divide by the coefficient.',
   ['Subtract ('+b+') from both sides: '+term(a,'x')+' = '+(y-b)+'.','Divide both sides by '+a+' to get '+x+'.'],{mode:'inverse',a,b,y});
  const inner=c*x+d, outer=a*inner+b;
  return num('f(x) = '+expression(a,b)+' and g(x) = '+expression(c,d)+'. Find f(g('+x+')).',outer,'Find the inner value first.',
   ['g('+x+') = '+c+' x ('+x+')'+signed(d)+' = '+inner+'.','Substitute '+inner+' into f: '+a+' x ('+inner+')'+signed(b)+' = '+outer+'.'],{mode:'composite',a,b,c,d,x});
 }
 if(topic==='polygons'){
  const n=pick(3,level===0?70:60),sum=(n-2)*180;
  if(level===0)return num('Find the sum of the interior angles of a '+n+'-sided polygon, in degrees.',sum,'Split a polygon into n - 2 triangles.',
   [n+' sides give '+(n-2)+' triangles.','Multiply by 180: '+sum+' degrees.'],{mode:'sum',n},{unit:'deg'});
  if(level===1)return num('Find each interior angle of a regular '+n+'-sided polygon, in degrees. Give an exact value.',fraction(sum,n),'Divide the sum by the number of equal angles.',
   ['The interior sum is '+sum+' degrees.','Divide by '+n+': '+fraction(sum,n)+' degrees.'],{mode:'interior',n},{unit:'deg'});
  return num('Each exterior angle of a regular polygon is '+fraction(360,n)+' degrees. How many sides does it have?',n,'The exterior angles make one full turn.',
   ['The total exterior angle is 360 degrees.','Divide 360 by '+fraction(360,n)+' to get '+n+' sides.'],{mode:'sides',n});
 }
 if(topic==='equations'){
  const x=pick(-18,24),y=pick(-18,24),a=non(-9,11),b=pick(-35,36),z=a*x+b;
  if(level===0)return num('Solve '+expression(a,b)+' = '+z+' for x.',x,'First remove the constant, then divide.',
   ['Subtract ('+b+') on both sides: '+term(a,'x')+' = '+(z-b)+'.','Divide by '+a+' to get x = '+x+'.'],{mode:'linear',a,b,z});
  const c=level===1?1:pick(2,9),e=pick(c+1,c+8),k=level===1?1:pick(2,6),r=c*x+k*y,t=e*x+k*y;
  return pair('Solve simultaneously: '+term(c,'x')+' + '+term(k,'y')+' = '+r+'; '+term(e,'x')+' + '+term(k,'y')+' = '+t+'. Give (x, y).',x,y,
   'Subtract the first equation from the second to eliminate y.',
   ['Subtract: '+term(e-c,'x')+' = '+(t-r)+'.','Divide by '+(e-c)+' to get x = '+x+'.','Substitute in the first equation: '+k+' × y = '+(r-c*x)+', so y = '+y+'.'],{mode:'system',c,e,k,r,t});
 }
 const speed=pick(12,99),h=pick(1,7),dist=speed*h;
 if(level===0)return num('A distance–time graph shows a cyclist travels '+dist+' km in '+h+' hours at steady speed. Find the speed in km/h.',speed,
  'Divide change in distance by change in time.',['Speed = '+dist+' / '+h+' = '+speed+' km/h.'],{mode:'speed',dist,h},{unit:'km/h'});
 if(level===1)return num('A bus moves at '+speed+' km/h for '+(h*20)+' minutes. Find the distance in km. Give an exact value.',fraction(speed*h,3),
  'Convert the time to hours first.',['Time = '+(h*20)+' / 60 = '+fraction(h,3)+' hours.','Multiply by '+speed+': '+fraction(speed*h,3)+' km.'],{mode:'distance',speed,minutes:h*20},{unit:'km'});
 const pause=pick(1,3),t2=pick(1,5),d2=pick(15,125)*t2,total=dist+d2, time=h+pause+t2;
 return num('A distance–time graph shows '+dist+' km in '+h+' h, a stop of '+pause+' h, then '+d2+' more km in '+t2+' h. Find the average speed over the whole trip in km/h. Give an exact value.',fraction(total,time),
  'Total time includes the stop. Divide total distance by total time.',
  ['Total distance = '+total+' km.','Total time = '+h+' + '+pause+' + '+t2+' = '+time+' h.','Average speed = '+fraction(total,time)+' km/h.'],{mode:'average',dist,h,pause,t2,d2},{unit:'km/h'});
}
const api={topics,make,mark,adaptive:base.adaptive};if(typeof module==='object'&&module.exports)module.exports=api;else root.LNForm2=api;
})(globalThis);
