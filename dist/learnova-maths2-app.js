(() => {
'use strict';
const $ = id => document.getElementById('ln-' + id);
const E = globalThis.LNForm2, P = globalThis.LNPdf;
if (!E || !P) { $('error').textContent = 'Practice did not load. Refresh the page and try again.'; $('error').hidden = false; return; }
const levels = ['Easy','Medium','Hard'], key = 'learnova.maths2.progress.v1';
const topics = new Map(E.topics.map(t => [t.id,t]));
const byTopic = id => topics.get(id)?.label || 'Mixed topics';
const settings = () => ({topic:$('topic').value, mode:$('mode').value,num:Number($('size').value),timed:$('timed').value === 'yes'});
const empty = () => ({correct:0,attempted:0});
let saved = read(), s, interval, original;
const query = new URLSearchParams(location.search);
for (const [id,t] of topics) $('topic').append(new Option(t.label,id));
if(topics.has(query.get('topic'))) $('topic').value = query.get('topic');
if (['5','10','20','50'].includes(query.get('count'))) $('size').value = query.get('count');
if (levels.map((_,i)=>String(i)).concat('adaptive').includes(query.get('difficulty'))) $('mode').value = query.get('difficulty');
function read(){
  const result = {topics:{},last:null};
  try {
    const x = JSON.parse(localStorage.getItem(key) || '{}');
    for(const t of E.topics) {
      const a = x.topics?.[t.id];
      if(a && Number.isSafeInteger(a.attempted) && Number.isSafeInteger(a.correct) && a.correct>=0 && a.attempted>=a.correct) result.topics[t.id]=a;
    }
    if(x.last && Number.isInteger(x.last.score) && Number.isInteger(x.last.total) && x.last.score>=0 && x.last.total>=x.last.score && x.last.total<=50) result.last=x.last;
  } catch {}
  return result;
}
function save(){try {localStorage.setItem(key, JSON.stringify(saved));} catch {} updateSaved();}
function updateSaved(){
  $('saved').hidden=!saved.last;
  if(saved.last) $('saved').textContent='Last practice on this device: '+saved.last.score+' / '+saved.last.total+'.';
}
function ref(){
  const bytes = new Uint8Array(8);
  if(globalThis.crypto?.getRandomValues) crypto.getRandomValues(bytes);
  else for(let i=0;i<bytes.length;i++) bytes[i]=Math.floor(Math.random()*256);
  return 'LN-F2-'+Date.now().toString(36).toUpperCase()+'-'+Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function shuffle(items){
  const arr=[...items];
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  return arr;
}
function make(i){
  const id=s.order[i],level=s.adapt.level;
  let q;
  for(let attempt=0;attempt<300;attempt++){
    q=E.make(id,level);
    if(!s.seen.has(q.prompt))break;
  }
  s.seen.add(q.prompt);
  return {...q,topic:id,topicLabel:byTopic(id),level};
}
function start(config, retry=null){
  clearInterval(interval);
  if(!retry) original={...config};
  const t0=Date.now(), num=retry ? retry.length : config.num;
  let order=[];
  if(config.topic==='mixed') while(order.length<num) order.push(...shuffle([...topics.keys()]));
  else order=Array(num).fill(config.topic);
  s={config,num,retry:!!retry,order,questions:retry ? [...retry] : [],seen:new Set(),results:[],at:0,
     adapt:{level:config.mode==='adaptive'?0:Number(config.mode),correctStreak:0,wrongStreak:0},
     score:0,t0,limit:config.timed?num*90:0,ref:ref(),ended:false};
  if(!retry && config.mode!=='adaptive')for(let i=0;i<num;i++)s.questions.push(make(i));
  $('result').hidden=true; $('setup').hidden=true; $('downloads').hidden=false; $('session').hidden=false;
  $('export-status').hidden=true; $('export-menu').open=false;
  render();
  if(s.limit){tick();interval=setInterval(tick,250);}
}
function tick(){
  if(!s || s.ended || !s.limit)return;
  const remaining=Math.max(0,Math.ceil((s.t0+s.limit*1000-Date.now())/1000));
  $('clock').textContent=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
  if(remaining===0)finish(true);
}
function live(){
  $('score').textContent='Score: '+s.score+' / '+s.num;
  $('progress').value=s.results.filter(Boolean).length;
}
function format(q){
  if(q.format)return q.format;
  if(q.kind==='set')return 'Use commas between elements. Braces are optional.';
  if(q.kind==='matrix')return 'Enter rows separated by semicolons, for example [1, 2; 3, 4].';
  if(q.kind==='linear')return 'Enter an expression, for example 2x + 3.';
  if(q.diagram?.type==='angle')return 'Enter the angle in degrees.';
  if(q.diagram?.type==='bar')return 'Enter a number.';
  return 'Use the form requested in the question, for example 3/4 or 0.75.';
}
function render(){
  const i=s.at;
  if(!s.questions[i])s.questions[i]=make(i);
  const q=s.questions[i];
  $('counter').textContent='Question '+(i+1)+' of '+s.num;
  $('meta').textContent=byTopic(q.topic)+' · '+levels[q.level];
  $('question').textContent=q.prompt; $('format').textContent=format(q);
  $('progress').max=s.num; $('clock').hidden=!s.limit;
  $('hint-text').hidden=true; $('hint-text').textContent=q.hint;
  $('feedback').hidden=true;
  $('solution-box').hidden=true;
  $('hint').setAttribute('aria-expanded','false'); $('solution').setAttribute('aria-expanded','false');
  $('solution').textContent='Show solution'; $('hint').textContent='Show hint';
  $('next').hidden=true; $('next').textContent=i+1===s.num?'See results':'Next question';
  $('skip').hidden=false; $('check').disabled=false; $('answer').disabled=false; $('answer').value=''; $('answer').setCustomValidity('');
  $('figure').removeAttribute('data-large');
  $('enlarge').textContent='Enlarge diagram';$('enlarge').setAttribute('aria-expanded','false');
  draw(q.diagram); live(); exportsReady(); $('question').focus();
}
function record(status,input='',announce=true){
  if(!s || s.ended || s.results[s.at])return;
  const q=s.questions[s.at];
  s.results[s.at]={status,input};
  if(status==='correct')s.score++;
  if(status!=='unanswered'){
    const a=saved.topics[q.topic] ||= empty();
    a.attempted++; if(status==='correct')a.correct++;
    save();
    if(s.config.mode==='adaptive'&&!s.retry)s.adapt=E.adaptive(s.adapt,status==='correct');
  } else if(s.config.mode==='adaptive'&&!s.retry) {
    // An unanswered item is not a correct/incorrect answer and breaks a consecutive streak.
    s.adapt={...s.adapt,correctStreak:0,wrongStreak:0};
  }
  $('answer').disabled=true; $('check').disabled=true; $('skip').hidden=true; $('next').hidden=false;
  $('feedback').textContent=status==='correct'?'Correct.':status==='incorrect'?'Not quite. See the worked solution below.':'Not scored.';
  $('feedback').dataset.kind=status; $('feedback').hidden=false; live();
  if(announce && status==='incorrect')solution(q,true);
}
function solution(q,open){
  $('solution-box').hidden=!open;
  $('solution').textContent=open?'Hide solution':'Show solution';
  $('solution').setAttribute('aria-expanded',String(open));
  $('steps').replaceChildren(...q.steps.map(x=>{const el=document.createElement('li');el.textContent=x;return el;}));
  $('correct-answer').textContent='Answer: '+q.answer;
}
function finish(expired=false){
  if(!s || s.ended)return;
  clearInterval(interval); s.ended=true;
  s.elapsed=Math.min(s.limit||Infinity,Math.max(0,Math.round((Date.now()-s.t0)/1000)));
  const incorrect=s.results.filter(r=>r?.status==='incorrect').length;
  const unanswered=s.num-s.score-incorrect;
  // Capture the complete paper once, including unanswered questions after timeout.
  for(let i=0;i<s.num;i++){if(!s.questions[i])s.questions[i]=make(i);s.results[i] ||= {status:'unanswered'};}
  saved.last={score:s.score,total:s.num};save();
  $('result-score').textContent=Math.round(100*s.score/s.num)+'%';
  const formatted=Math.floor(s.elapsed/60)+' min '+s.elapsed%60+' sec';
  $('result-summary').textContent=(expired?'Time is up. ':'')+s.score+' correct · '+incorrect+' incorrect · '+unanswered+' unanswered · '+formatted;
  $('retry').disabled=s.score===s.num;
  const map=new Map();
  s.results.forEach((r,i)=>{
    const id=s.questions[i].topic,a=map.get(id)||{n:0,c:0};a.n++;if(r.status==='correct')a.c++;map.set(id,a);
  });
  $('recommendations').replaceChildren();
  const observed=[...map].sort((a,b)=>a[1].c/a[1].n-b[1].c/b[1].n);
  const weaker=observed.filter(([,r])=>r.c<r.n).slice(0,3);
  const historical=Object.entries(saved.topics).filter(([,r])=>r.attempted>=2&&r.correct<r.attempted)
    .sort((a,b)=>a[1].correct/a[1].attempted-b[1].correct/b[1].attempted);
  const recommendations=[...new Set([...weaker.map(([id])=>id),...historical.map(([id])=>id)])].slice(0,3);
  if(observed.length>1){
    const last=observed.at(-1);
    const stat=document.createElement('p');
    stat.textContent='Best this session: '+byTopic(last[0])+' ('+last[1].c+'/'+last[1].n+').';
    $('recommendations').append(stat);
  }
  if(recommendations.length){
    const h=document.createElement('h3');h.textContent='What to revise';$('recommendations').append(h);
    for(const id of recommendations){
      const line=document.createElement('p'), tryLink=document.createElement('a'), notes=document.createElement('a');
      tryLink.href='?topic='+encodeURIComponent(id)+'&count=5&difficulty=0';
      tryLink.textContent='Try 5: '+byTopic(id);
      const slug={coordinate:'straight-lines',functions:'functions',polygons:'polygons',equations:'simultaneous-equations',travel:'distance-time',velocity:'velocity-time',algebra:'algebra',finance:'compound-interest'}[id];
      notes.textContent='Read notes';notes.href='form-2-maths-'+slug+'-notes.html';
      line.append(tryLink,notes);$('recommendations').append(line);
    }
  }
  $('review').replaceChildren(...s.questions.map((q,i)=>{
    const r=s.results[i], item=document.createElement('li'), title=document.createElement('strong'), detail=document.createElement('p');
    title.textContent=q.prompt;
    detail.textContent=(r.status==='correct'?'Correct':r.status==='incorrect'?'Incorrect':'Unanswered')+
      (r.input?' · Your answer: '+r.input:'')+' · Correct answer: '+q.answer;
    item.append(title,detail);
    const d=document.createElement('details'), summary=document.createElement('summary'), steps=document.createElement('ol');
    summary.textContent='Worked solution';
    steps.replaceChildren(...q.steps.map(st=>{const l=document.createElement('li');l.textContent=st;return l;}));
    d.append(summary,steps);item.append(d);
    return item;
  }));
  $('session').hidden=true;$('result').hidden=false;exportsReady();$('result-heading').focus();
}
function exportsReady(){
  const ready=s.questions.length===s.num;
  document.querySelectorAll('[data-export]').forEach(b=>b.disabled=!ready||(b.dataset.export==='report'&&!s.ended));
  $('export-note').textContent=!ready?'Finish this adaptive set to download the questions and matching answers.':'Paper reference: '+s.ref+(s.ended?'':'. Performance report unlocks at the end.');
}
function download(kind){
  if(!s || s.questions.length!==s.num || (kind==='report'&&!s.ended))return;
  const title='Form 2 Mathematics I | '+byTopic(s.config.topic)+(s.retry?' | Mistakes review':'');
  try{
    const content=P.build(kind,{ref:s.ref,title,questions:s.questions,results:s.results,elapsed:s.elapsed||0,score:s.score});
    const url=URL.createObjectURL(new Blob([content],{type:'application/pdf'}));
    const a=document.createElement('a');a.href=url;a.download='Learnova-'+s.ref+'-'+kind+'.pdf';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
    $('export-status').textContent='Download prepared.';
  }catch{ $('export-status').textContent='The PDF could not be prepared. Try again.'; }
  $('export-status').hidden=false;
}
$('setup').addEventListener('submit',e=>{e.preventDefault();start(settings());});
$('answer-form').addEventListener('submit',e=>{
  e.preventDefault();if(s?.limit)tick(); if(!s||s.ended||s.results[s.at])return;
  const input=$('answer').value.trim();
  if(!input){$('answer').setCustomValidity('Enter an answer first.');$('answer').reportValidity();return;}
  record(E.mark(s.questions[s.at],input)?'correct':'incorrect',input);
});
$('answer').addEventListener('input',()=> $('answer').setCustomValidity(''));
$('skip').addEventListener('click',()=>{if(s?.limit)tick();if(!s.ended){record('unanswered');$('next').click();}});
$('hint').addEventListener('click',()=>{
  const show=$('hint-text').hidden;$('hint-text').hidden=!show;
  $('hint').textContent=show?'Hide hint':'Show hint';$('hint').setAttribute('aria-expanded',String(show));
});
$('solution').addEventListener('click',()=>{
  if(s?.limit)tick();if(!s||s.ended)return;
  const was=$('solution-box').hidden;
  if(!s.results[s.at])record('unanswered','',false);
  solution(s.questions[s.at],was);
});
$('next').addEventListener('click',()=>{
  if(s?.limit)tick(); if(!s||s.ended||!s.results[s.at])return;
  if(s.at+1>=s.num){finish();return;} s.at++;render();
});
$('again').addEventListener('click',()=>start({...original}));
$('retry').addEventListener('click',()=>{
  const qs=s.questions.filter((q,i)=>s.results[i].status!=='correct');if(qs.length)start({...s.config,timed:false},qs);
});
$('restart').addEventListener('click',()=>{
  if(!s)return;
  if(!s.ended&&s.results.filter(Boolean).length&&!confirm('End this set and choose new practice settings?'))return;
  clearInterval(interval);s=null;
  $('session').hidden=true;$('result').hidden=true;$('downloads').hidden=true;$('setup').hidden=false;$('topic').focus();
});
document.querySelectorAll('[data-export]').forEach(b=>b.addEventListener('click',()=>download(b.dataset.export)));
$('enlarge').addEventListener('click',()=>{
  const expanded=$('figure').toggleAttribute('data-large');
  $('enlarge').textContent=expanded?'Reduce diagram':'Enlarge diagram';$('enlarge').setAttribute('aria-expanded',String(expanded));
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&s?.limit)tick();});
updateSaved();

function draw(d){
  const dest=$('diagram');dest.replaceChildren();$('figure').hidden=!d;
  if(!d)return;
  const ns='http://www.w3.org/2000/svg';
  const create=(tag,attrs,txt)=>{
    const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
    if(txt!=null)n.textContent=txt;return n;
  };
  const ink='#173e34',mint='#bde2cc',accent='#dca833';
  const layout=d.type==='bar'?'0 0 360 190':d.type==='numberline'?'0 0 360 92':d.type==='fraction'?'0 0 360 88':'0 0 360 148';
  const svg=create('svg',{viewBox:layout,role:'img','aria-labelledby':'ln-diagram-title'});
  const label={numberline:'Number line with a marked starting value',fraction:'Bar model with equal parts',venn:'Venn diagram showing sets A and B',angle:'The labelled angle and its adjacent angle',triangle:'Right triangle with labelled legs',bar:'Bar chart showing the data'}[d.type]||'Question diagram';
  svg.append(create('title',{id:'ln-diagram-title'},label));
  const add=(tag,a,txt)=>svg.append(create(tag,a,txt));
  const line=(x1,y1,x2,y2,colour=ink,w=2)=>add('line',{x1,y1,x2,y2,stroke:colour,'stroke-width':w,'stroke-linecap':'round'});
  const labelAt=(x,y,t,size=14)=>add('text',{x,y,'font-size':size,'font-weight':650,'text-anchor':'middle',fill:ink},t);
  if(d.type==='numberline'){
    const {min,max,start}=d,project=n=>28+(n-min)*304/(max-min);
    line(17,42,343,42);line(17,42,25,36);line(17,42,25,48);line(343,42,335,36);line(343,42,335,48);
    const stride=Math.max(1,Math.ceil((max-min)/11));
    for(let n=min;n<=max;n+=stride){const x=project(n);line(x,38,x,46);labelAt(x,64,n,12);}
    const x=project(start);add('circle',{cx:x,cy:42,r:6,fill:accent,stroke:ink});labelAt(Math.max(26,Math.min(334,x)),25,'Start: '+start,12);
  }else if(d.type==='fraction'){
    const count=d.denominator, w=294/count;
    for(let i=0;i<count;i++)add('rect',{x:33+i*w,y:23,width:w,height:37,fill:i<d.shaded?mint:'white',stroke:ink,'stroke-width':1});
    labelAt(180,80,count+' equal parts',12);
  }else if(d.type==='venn'){
    add('ellipse',{cx:131,cy:77,rx:93,ry:55,fill:'#d4ecdb',stroke:ink,'fill-opacity':.68});
    add('ellipse',{cx:229,cy:77,rx:93,ry:55,fill:'#f7dfa0',stroke:ink,'fill-opacity':.54});
    labelAt(105,28,'A');labelAt(255,28,'B');
    for(const [x,a] of [[88,d.left],[180,d.both],[271,d.right]]){
      if(Array.isArray(a)){for(let i=0;i<a.length;i+=3)labelAt(x,68+Math.floor(i/3)*17,a.slice(i,i+3).join(', '),12);}
      else labelAt(x,82,a??'–',13);
    }
  }else if(d.type==='angle'){
    const deg=d.degrees, a=deg*Math.PI/180, dx=Math.cos(a),dy=Math.sin(a);
    line(36,119,324,119);line(180,119,180+95*dx,119-95*dy);
    add('path',{d:'M 215 119 A 35 35 0 0 0 '+(180+35*dx)+' '+(119-35*dy),stroke:'#2c865e','stroke-width':2,fill:'none'});
    labelAt(180+61*Math.cos(a/2),119-61*Math.sin(a/2),deg+'°');
    labelAt(119,91,'?');labelAt(180,139,'Not to scale',10);
  }else if(d.type==='triangle'){
    const h=74,w=Math.max(70,Math.min(171,h*d.a/d.b));
    const x=(360-w)/2,y=104;
    add('path',{d:'M '+x+' '+y+' h '+w+' l '+(-w)+' '+(-h)+' Z',fill:'#e2f0e6',stroke:ink,'stroke-width':2});
    add('path',{d:'M '+x+' '+(y-12)+' h 12 v 12',fill:'none',stroke:ink});
    labelAt(x+w/2,y+21,d.a);labelAt(x-22,y-h/2,d.b);labelAt(x+w/2+15,y-h/2-12,'?');
  }else if(d.type==='bar'){
    const vals=d.values, labels=d.labels, max=Math.max(...vals,1), dx=286/vals.length;
    line(43,14,43,151);line(43,151,337,151);
    for(let i=0;i<=4;i++) {const v=Math.round(i*max/4), y=151-118*v/max;if(i&&v===Math.round((i-1)*max/4))continue;line(40,y,333,y,'#cbdad0',1);labelAt(24,y+4,v,11);}
    vals.forEach((v,i)=>{
      const h=118*v/max,x=49+i*dx;
      const r=create('rect',{x,y:151-h,width:dx*.64,height:h,fill:mint,stroke:ink});
      r.append(create('title',{},labels[i]+': '+v));svg.append(r);
      labelAt(x+dx*.32,170,labels[i],11);
    });
  }
  dest.append(svg);
}
})();
