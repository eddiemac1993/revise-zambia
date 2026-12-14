/* Learnova: compact, dependency-free A4 PDF writer. It never saves a server copy. */
(function(root){
'use strict';
const W=595,H=842,L=46,R=549, TOP=700, BOTTOM=85;
const BRAND='Learnova Zambia | Learn smarter. Practice better. Achieve more.';
const SITE='revisezambia.pythonanywhere.com';
const TITLES={paper:'Question paper',answers:'Blank answer sheet',guide:'Marking guide',worked:'Worked solutions',report:'Performance report'};
const replacements={
 '−':'-','×':' x ','÷':' / ','∕':'/','⁄':'/','∩':' intersection ','∪':' union ','∅':'empty set','≠':' != ',
 '≤':' <= ','≥':' >= ','≈':' approximately ','π':'pi','√':'sqrt','°':' deg','²':'^2','³':'^3',
 '½':'1/2','¼':'1/4','¾':'3/4','⅓':'1/3','⅔':'2/3','⅛':'1/8','∞':'infinity',
 '“':'"','”':'"','’':"'",'‘':"'",'–':'-','—':'-','…':'...','·':' | ','•':'-','→':' -> '
};
const clean=value=>String(value??'').replace(/[−×÷∕⁄∩∪∅≠≤≥≈π√°²³½¼¾⅓⅔⅛∞“”’‘–—…·•→]/g,c=>replacements[c]).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^ -~]/g,' ').replace(/\s+/g,' ').trim();
const esc=s=>clean(s).replace(/[\\()]/g,'\\$&');
const C={ink:'0.09 0.20 0.16',green:'0.10 0.32 0.24',muted:'0.28 0.38 0.33',line:'0.77 0.84 0.80',wash:'0.92 0.96 0.94',gold:'0.87 0.69 0.26'};
function width(s,pt) {
 let sum=0;
 for(const c of s) sum+= "ilI.,:;!'| ".includes(c)?0.28:"mwMW@%&".includes(c)?0.94:/[A-Z]/.test(c)?0.76:0.59;
 return sum*pt;
}
function wrap(value,max,pt){
 const words=clean(value).split(' '),out=[]; let line='';
 const push=()=>{if(line){out.push(line);line=''}};
 for(let word of words){
  if(line&&width(line+' '+word,pt)>max)push();
  while(width(word,pt)>max){
   let end=1;
   while(end<word.length&&width(word.slice(0,end+1),pt)<=max)end++;
   out.push(word.slice(0,end));word=word.slice(end);
  }
  if(word)line+=(line?' ':'')+word;
 }
 push();return out;
}
const fixed=v=>Number(v.toFixed(2));
const line=(x,y,x2,y2,color=C.line,w=.65)=>`q ${color} RG ${w} w ${fixed(x)} ${fixed(y)} m ${fixed(x2)} ${fixed(y2)} l S Q`;
const rect=(x,y,w,h,color)=>`q ${color} rg ${fixed(x)} ${fixed(y)} ${fixed(w)} ${fixed(h)} re f Q`;
const txt=(x,y,s,pt=11,bold=false,color=C.ink,tm=null)=>`q ${color} rg BT /${bold?'F2':'F1'} ${pt} Tf ${tm||'1 0 0 1'} ${fixed(x)} ${fixed(y)} Tm (${esc(s)}) Tj ET Q`;
const circle=(x,y,r)=>{const k=r*.5522848;return `q ${C.green} RG .9 w ${x+r} ${y} m ${x+r} ${y+k} ${x+k} ${y+r} ${x} ${y+r} c ${x-k} ${y+r} ${x-r} ${y+k} ${x-r} ${y} c ${x-r} ${y-k} ${x-k} ${y-r} ${x} ${y-r} c ${x+k} ${y-r} ${x+r} ${y-k} ${x+r} ${y} c S Q`};
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function draw(d,y){
 const ops=[], ax=L+20;
 const t=(x,dy,s)=>ops.push(txt(x,y-dy,s,8,false,C.muted));
 const l=(x,dy,x2,dy2,w=1)=>ops.push(line(x,y-dy,x2,y-dy2,C.green,w));
 if(d.type==='numberline'&&[d.min,d.max,d.start].every(Number.isFinite)&&d.max>d.min){
  const range=d.max-d.min, span=300, pos=v=>ax+(v-d.min)*span/range;
  l(ax,25,ax+span,25);
  const step=Math.max(1,Math.ceil(range/10));
  for(let v=d.min;v<=d.max;v+=step){const x=pos(v);l(x,22,x,28);t(x-4,40,v);}
  ops.push(circle(pos(clamp(d.start,d.min,d.max)),y-25,3));
  t(ax,58,'Marked point: starting value');
 } else if(d.type==='fraction'&&Number.isInteger(d.denominator)&&d.denominator>=1&&d.denominator<=24){
  const part=250/d.denominator;
  for(let i=0;i<d.denominator;i++){
   const x=ax+i*part;ops.push(rect(x,y-46,part-1,30,i<d.shaded?C.green:C.wash));
  }
 } else if(d.type==='venn'&&Array.isArray(d.left)&&Array.isArray(d.both)&&Array.isArray(d.right)){
  ops.push(circle(ax+36,y-31,26),circle(ax+70,y-31,26));
  t(ax+32,12,'A');t(ax+74,12,'B');
  t(ax+125,27,'A only: '+d.left.join(', '));t(ax+125,39,'Shared: '+d.both.join(', '));t(ax+125,51,'B only: '+d.right.join(', '));
 } else if(d.type==='angle'&&Number.isFinite(d.degrees)){
  const theta=clamp(d.degrees,5,175)*Math.PI/180,vx=ax+82,vy=49;
  l(vx-72,vy,vx+72,vy);l(vx,vy,vx+40*Math.cos(theta),vy-40*Math.sin(theta));
  t(vx+79,vy,'Diagram of the straight line');
 } else if(d.type==='triangle'&&[d.a,d.b].every(Number.isFinite)){
  l(ax,53,ax+95,53);l(ax,53,ax,10);l(ax,10,ax+95,53);
  l(ax+8,53,ax+8,45,.6);l(ax+8,45,ax,45,.6);
  t(ax+43,63,d.a);t(ax-15,31,d.b);t(ax+116,46,'Sketch not to scale');
 } else if(d.type==='bar'&&Array.isArray(d.values)&&Array.isArray(d.labels)&&d.values.length<=12){
  const scale=40/Math.max(1,...d.values), gap=25;
  l(ax,48,ax+gap*d.values.length,48);
  d.values.forEach((n,i)=>{
   if(!Number.isFinite(n)||n<0)return;
   const px=ax+5+gap*i;
   ops.push(rect(px,y-48,12,n*scale,C.green));t(px,58,d.labels[i]??i+1);
  });
 } 
 return ops;
}
function toPdf(pages){
 const n=pages.length,pstart=5,sstart=pstart+n;
 const objects=['<< /Type /Catalog /Pages 2 0 R >>',`<< /Type /Pages /Kids [${pages.map((_,i)=>`${pstart+i} 0 R`).join(' ')}] /Count ${n} >>`,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ...pages.map((_,i)=>`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${sstart+i} 0 R >>`),
  ...pages.map(ops=>{const stream=ops.join('\n')+'\n';return `<< /Length ${stream.length} >>\nstream\n${stream}endstream`})];
 let pdf='%PDF-1.4\n'; const offsets=['0000000000 65535 f \n'];
 objects.forEach((body,i)=>{offsets.push(String(pdf.length).padStart(10,'0')+' 00000 n \n');pdf+=`${i+1} 0 obj\n${body}\nendobj\n`;});
 const start=pdf.length;
 pdf+=`xref\n0 ${offsets.length}\n${offsets.join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
 return new TextEncoder().encode(pdf);
}
function build(kind,{ref,title,questions=[],results=[],elapsed=0,score}={}){
 if(!Object.prototype.hasOwnProperty.call(TITLES,kind))throw new Error('Unknown PDF type');
 if(!Array.isArray(questions)||questions.length>50||questions.length===0)throw new Error('A valid practice set is required');
 const reference=clean(ref).slice(0,45);
 if(!reference)throw new Error('A paper reference is required');
 const heading=clean(title||'Form 1 Mathematics I').slice(0,58);
 const pages=[]; let body,y;
 function newPage(){body=[];pages.push(body);y=TOP}
 function reserve(h){if(y-h<BOTTOM)newPage()}
 function write(s,pt=10.5,bold=false,x=L,color=C.ink){
  for(const row of wrap(s,R-x,pt)){
   reserve(pt+4);body.push(txt(x,y,row,pt,bold,color));y-=pt+4;
  }
 }
 function rows(n){
  for(let j=0;j<n;j++){
   reserve(22);body.push(line(L+17,y-12,R,y-12));y-=22;
  }
 }
 function endBlock(){y-=8;}
 const getStatus=r=>{
  if(r?.status==='correct')return 'Correct';
  if(r?.status==='incorrect')return 'Incorrect';
  if(r?.status==='unanswered')return 'Unanswered';
  return r?.correct===true?'Correct':r?.correct===false?'Incorrect':'Unanswered';
 };
 const tally=questions.map((_,i)=>getStatus(results[i])), n=questions.length;
 const correct=tally.filter(x=>x==='Correct').length;
 newPage();
 if(kind==='report'){
  const correctCount=Number.isInteger(score)?clamp(score,0,n):correct;
  const elapsedSec=Number.isFinite(elapsed)?Math.max(0,Math.floor(elapsed)):0;
  write(`Score: ${correctCount} / ${n} (${Math.round(correctCount/n*100)}%)`,13,true);
  write(`Correct: ${correctCount}  |  Incorrect: ${tally.filter(x=>x==='Incorrect').length}  |  Unanswered: ${tally.filter(x=>x==='Unanswered').length}`);
  write(`Time taken: ${Math.floor(elapsedSec/60)} min ${elapsedSec%60} sec`);
  const group=new Map();
  questions.forEach((q,i)=>{
   const label=clean(q.topicLabel||q.topic||'Mathematics'),v=group.get(label)||{correct:0,total:0};
   v.correct+=tally[i]==='Correct'?1:0;v.total++;group.set(label,v);
  });
  if(group.size){
   y-=8;write('Topic breakdown',11,true);
   [...group].sort((a,b)=>a[1].correct/a[1].total-b[1].correct/b[1].total).forEach(([k,v])=>
    write(k+': '+v.correct+' / '+v.total+(v.correct<v.total?' - review and retry':''),10));
  }
  y-=11;
 } else if(kind==='paper'){
  write('Answer every question. Show your working where needed.',10,false,L,C.muted);
  y-=10;
 } else if(kind==='answers'){
  write('Write your answers below. Numbers match the question paper.',10,false,L,C.muted);
  y-=10;
 } else {
  write('Numbers and answers match the question paper with this reference.',10,false,L,C.muted);
  y-=10;
 }
 questions.forEach((q,i)=>{
  const number=i+1;
  const prompt=`${number}. ${q.prompt??q.text??''}`;
  const result=results[i]||{};
  const diagram=kind==='paper'&&q.diagram&&draw(q.diagram,200).length ? q.diagram : null;
  const steps=Array.isArray(q.steps)?q.steps:[];
  const promptRows=wrap(prompt,R-L,10.5).length;
  const mayNeed=kind==='paper'?60+(diagram?69:0):kind==='answers'?35:kind==='worked'?57:40;
  reserve(Math.min(TOP-BOTTOM,promptRows*14.5+mayNeed));
  if(kind==='answers'){
   write(number+'.',10.5,true);rows(1);
  } else{
   write(prompt,10.5,true);
   if(diagram){reserve(68);body.push(...draw(diagram,y));y-=68;}
   if(kind==='paper')rows(2);
   else if(kind==='guide'||kind==='worked'){
    write('Answer: '+q.answer,10,true,L+15,C.green);
    if(kind==='worked')steps.forEach((s,j)=>write(`Step ${j+1}: ${s}`,10,false,L+15));
   } else{
    write(`${tally[i]} | Your answer: ${clean(result.input??result.answer??result.value).slice(0,160)||'-'}`,10,false,L+15);
    write('Expected: '+q.answer,10,false,L+15,C.green);
   }
  }
  endBlock();
 });
 const total=pages.length;
 return toPdf(pages.map((ops,i)=>{
  const pg=`Page ${i+1} of ${total}`;
  return [
   txt(113,314,'LEARNOVA',75,true,'0.89 0.93 0.90','0.788 0.616 -0.616 0.788'),
   rect(L,739,R-L,64,C.wash),rect(L,739,3,64,C.gold),
   txt(L+13,787,'LEARNOVA ZAMBIA  /  INTELLIGENT PRACTICE',8.5,true,C.green),
   txt(L+13,767,TITLES[kind],19,true,C.ink),
   txt(L+13,750,heading,9,false,C.muted),
   txt(L,725,`Reference: ${reference}   |   ${n} questions`,8.5,false,C.muted),
   ...ops,
   line(L,62,R,62),
   txt(L,48,BRAND,8,true,C.green),
   txt(L,33,SITE,8,false,C.green),
   txt(R-width(pg,8),33,pg,8,false,C.green)
  ];
 }));
}
const api={build};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.LNPdf=api;
})(typeof globalThis!=='undefined'?globalThis:this);
