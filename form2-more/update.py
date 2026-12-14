"""Apply the new Form 2 strands to the existing browser-only engine."""
from pathlib import Path
import sys
P=Path(__file__).resolve().parent
ADDITIONS=r"""
 if(topic==='algebra'){
  const a=non(-8,12),b=non(-10,12),c=non(-8,9),d=non(-11,13);
  const inline=(k,n)=>term(k,'x')+signed(n);
  const form=level===0?[0,a*b,a*c]:[a*c,a*d+b*c,b*d];
  if(level===2)form[2]-=c;
  const canon=polyText(form);
  const given=level===0?a+'('+inline(b,c)+')':'('+inline(a,b)+')('+inline(c,d)+')'+(level===2?signed(-c):'');
  const steps=level===0?['Multiply both terms by '+a+'.', 'The x-term is '+term(form[1],'x')+' and the constant is '+form[2]+'.']:
   ['Multiply first terms: '+a*c+'x^2.', 'The middle terms are '+term(a*d,'x')+' and '+term(b*c,'x')+'.',
   'Combine the middle terms to get '+term(form[1],'x')+'.', 'Multiply the constants: '+b*d+'.'+(level===2?' Then add ('+(-c)+') to get '+form[2]+'.':'')];
  return num('Expand and simplify '+given+'. Enter your answer without brackets.',canon,'Distribute each term, then group like powers of x.',[...steps,'Expanded answer: '+canon+'.'],{mode:'expand',a,b,c,d},{kind:'poly',expected:form,format:'Use x^2 or x² for x squared. Terms can be in any order.'});
 }
 if(topic==='finance'){
  const money=cents=>'K'+(cents/100).toFixed(2);
  if(level===0){
   const deposit=pick(15,120)*25,months=pick(3,24),monthly=pick(15,95)*10;
   const total=deposit+months*monthly;
   return num('A bicycle is offered on hire purchase: a K'+deposit+' deposit, then '+months+' monthly payments of K'+monthly+'. Find the total price in kwacha.',(total).toFixed(2),'Add the deposit to the sum of all monthly payments.',
    ['Total instalments = '+months+' x K'+monthly+' = K'+(months*monthly)+'.','Add the K'+deposit+' deposit: K'+total+'.'],{mode:'hire',deposit,months,monthly},{unit:'K'});
  }
  const principal=pick(9,140)*25,rate=pick(2,18),years=level===1?2:3;
  const numerator=principal*100*(100+rate)**years,denominator=100**years;
  const cents=Math.floor((2*numerator+denominator)/(2*denominator));
  const answer=level===2?cents-principal*100:cents;
  return num('K'+principal+' is saved at '+rate+'% compound interest per year for '+years+' years, compounded annually. Find the '+(level===2?'interest earned (not the final balance)':'final balance')+' to the nearest ngwee. Round only at the end.',(answer/100).toFixed(2),
   'Multiply by (1 + annual rate as a decimal) once for each year. Keep full precision until the end.',
   ['The annual multiplier is '+(1+rate/100).toFixed(2)+'.','Final balance = K'+principal+' x '+(1+rate/100).toFixed(2)+'^'+years+', rounded to '+money(cents)+'.',...(level===2?['Subtract the initial K'+principal+': '+money(answer)+' interest.']:[])],{mode:level===2?'interest':'balance',principal,rate,years},{unit:'K'});
 }
 if(topic==='velocity'){
  const t=pick(5,40),rate=pick(1,7),v=rate*t,steady=pick(5,45),stop=pick(5,30);
  if(level===0) return num('A vehicle accelerates uniformly from rest to '+v+' m/s in '+t+' seconds. Find its acceleration in m/s².',rate,'Divide the change in velocity by elapsed time.',
   ['Change in velocity = '+v+' m/s.','Acceleration = '+v+' / '+t+' = '+rate+' m/s².'],{mode:'acceleration',v,t},{unit:'ms2'});
  const dist=v*t/2+(level===2?v*steady+v*stop/2:0);
  return num(level===1?'A vehicle goes from rest to '+v+' m/s uniformly over '+t+' s. Find the distance travelled, in metres.':
    'A vehicle speeds up uniformly from rest to '+v+' m/s in '+t+' s, continues at that speed for '+steady+' s and slows uniformly to rest in '+stop+' s. Find the total distance in metres.',dist,
   'Distance is the area under the velocity–time graph.',
   ['The first triangle has area ½ x '+t+' x '+v+' = '+v*t/2+' m.',...(level===2?['The constant-speed rectangle has area '+(v*steady)+' m.','The final triangle has area '+v*stop/2+' m.','Add all three areas: '+dist+' m.']:[])],
   {mode:level===1?'triangle':'trapezium',v,t,steady,stop},{unit:'m'});
 }
"""
PARSER=r"""
function polyText(values){
 const out=[];
 for(let i=2;i>=0;i--){
   const v=values[2-i];if(!v)continue;
   const sign=v<0?'-':'+', abs=Math.abs(v);
   out.push((out.length?' '+sign+' ':v<0?'-':'')+(i?(abs===1?'':abs)+'x'+(i===2?'^2':''):abs));
 }
 return out.join('')||'0';
}
function markPoly(q,s){
 s=s.toLowerCase().replace(/²/g,'^2').replace(/\s+/g,'').replace(/(\d)\*x/g,'$1x');
 if(!/^[+-]?(?:\d*x(?:\^2)?|\d+)(?:[+-](?:\d*x(?:\^2)?|\d+))*$/.test(s))return false;
 const total=[0,0,0];
 for(const x of s.match(/[+-]?[^+-]+/g)||[]){
  const k=x.indexOf('x');
  if(k<0){total[2]+=Number(x);continue;}
  const c=x.slice(0,k);
  total[x.endsWith('^2')?0:1]+=(c==='-'?-1:c==='+'||c===''?1:Number(c));
 }
 return q.expected.every((v,i)=>v===total[i]);
}
"""
def add(engine):
 s=engine.decode()
 for a,b in [
  (" {id:'travel',label:'Distance–time problems',source:'2.6'}"," {id:'travel',label:'Distance–time problems',source:'2.6.1'},\n {id:'velocity',label:'Velocity–time problems',source:'2.6.2'},\n {id:'algebra',label:'Expanding algebraic expressions',source:'2.3'},\n {id:'finance',label:'Financial arithmetic',source:'2.7'}"),
  ('sections 2.1, 2.2, 2.4, 2.5 and 2.6.', 'sections 2.1–2.7, selected skills.'),
  ('function mark(q,s){',PARSER+'\nfunction mark(q,s){'),
  (" s=minus(s.trim());\n if(q.kind==='choice')"," s=minus(s.trim());\n if(q.kind==='poly')return markPoly(q,s);\n if(q.unit==='ms2')s=s.replace(/\\s*m\\s*\\/\\s*s(?:\\^?2|²)\\s*$/i,'');\n if(q.kind==='choice')"),
  (' const speed=pick(12,99)',ADDITIONS+'\n const speed=pick(12,99)'),
 ]:
  assert s.count(a)==1,a
  s=s.replace(a,b,1)
 return s.encode()
if __name__=='__main__':
 (P/'engine.js').write_bytes(add((P/'engine-v1.js').read_bytes()))
