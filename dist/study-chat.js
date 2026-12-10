/* Browser-only study replies. Only allowed aggregate labels are sent. */
(() => {
  'use strict';
  const base = 'https://www.exams-council.org.zm/guidlines/';
  const examples = ['What is 15% of K240?', 'How do I add fractions?', 'Where are the exam papers?'];
  function answer(raw) {
    const q = raw.toLowerCase().trim().replace(/[?!.]+$/, '');
    const percent = q.match(/^(?:(?:what is|find|calculate|how do i find)\s+)?(\d{1,4}(?:\.\d{1,4})?)\s*(?:%|percent)\s+of\s*(k|zmw)?\s*(\d{1,7}(?:\.\d{1,4})?)$/);
    const n = x => new Intl.NumberFormat('en-ZM',{maximumFractionDigits:6}).format(x);
    if (percent) {
      const p = Number(percent[1]), a = Number(percent[3]), money = percent[2] ? 'K' : '';
      return [n(p)+'% means '+n(p)+' out of 100.\n1. Divide '+n(p)+' by 100 to get '+n(p/100)+'.\n2. Multiply '+money+n(a)+' by '+n(p/100)+'.\nAnswer: '+money+n(a*p/100)+'.',null,null,'percentages'];
    }
    if (/\b(?:ecz|timetable|exam news|exam updates)\b/.test(q)) return ['Check ECZ’s own notices for timetables, registration and circulars. Our practice papers are not official ECZ papers.','Official ECZ guidance',base,'exam_guidance'];
    if (/\b(?:papers?|download|mock|worksheets?)\b/.test(q)) return ['Open the Grade 6 Maths mock and choose Print or save → Save as PDF. It’s an original practice paper, not an official past paper.','Open the Grade 6 Maths mock','/grade-6-mock.html','practice_papers'];
    if (/\b(?:fractions?|denominators?)\b/.test(q)) return ['For adding fractions, find a common denominator first.\nExample: 1/2 + 1/4. Rewrite 1/2 as 2/4, then add 2/4 + 1/4 = 3/4.\nTry it: what would you rewrite 1/3 as if the denominator were 6?',null,null,'fractions'];
    if (/\b(?:percent|percentage|percentages)\b/.test(q)) return ['To find a percentage of an amount, divide the percentage by 100, then multiply by the amount. Try “What is 15% of K240?” to see the steps with numbers.',null,null,'percentages'];
    if (/\b(?:algebra|equation)\b/.test(q)) return ['To find the unknown, keep both sides of the equation balanced. For 2x + 3 = 11, subtract 3 from both sides, then divide both sides by 2. Try checking the result in the original equation.','Practise in the Form 1 Paper Builder','/paper-builder.html','algebra'];
    return ['I don’t have an answer for that yet. I can help with percentages, adding fractions, basic algebra, or finding practice papers and ECZ guidance. Try one of the examples, or ask your teacher about this question.',null,null,'unanswered'];
  }
  const host = document.createElement('div');
  host.id = 'rz-study-chat';
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = '<style>'
  + ':host{font:16px/1.45 system-ui;color:#18352b}*{box-sizing:border-box}button,input{font:inherit}button{cursor:pointer;min-height:44px}button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid #9b5700;outline-offset:3px}'
  + '.launch{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:80;border:0;border-radius:30px;padding:12px 17px;background:#173e34;color:white;box-shadow:0 5px 18px #102c2850;font-weight:750}'
  + 'dialog{position:fixed;inset:auto max(14px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) auto;margin:0;width:min(390px,calc(100% - 28px));height:min(580px,calc(100dvh - 36px));max-height:calc(100dvh - 36px);border:1px solid #d4e4da;border-radius:20px;background:#f4f9f5;padding:0;color:#18352b;box-shadow:0 12px 48px #0c352954}dialog[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}dialog::backdrop{background:#10271d55}'
  + 'header{display:flex;gap:.75rem;align-items:center;justify-content:space-between;background:#173e34;color:white;padding:12px 14px}header strong{display:block}header small{display:block;color:#d8eee1}header button{background:transparent;border:1px solid #a9cfc0;border-radius:10px;color:white;padding:0 11px}'
  + '.log{overflow:auto;overscroll-behavior:contain;min-height:0;padding:12px}.bubble{white-space:pre-line;overflow-wrap:anywhere;border:1px solid #dce9df;border-radius:13px;margin:0 22px 9px 0;padding:9px 11px;background:white}.bubble.mine{margin:0 0 9px 22px;background:#dcefe3}.bubble a{display:block;margin-top:5px;color:#14563e;font-weight:700}'
  + '.chips{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 10px}.chips button{background:#edf6ee;border:1px solid #b2caba;border-radius:12px;padding:5px 9px;color:#173e34;font-size:.85rem;text-align:left}'
  + 'form{background:white;border-top:1px solid #dce9df;padding:9px 12px 12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}label,form small{grid-column:1/-1}label{font-size:.85rem;font-weight:700}form small{font-size:.78rem}input{width:100%;min-width:0;height:44px;padding:7px 9px;border:1px solid #7f9e8b;border-radius:9px}form button{background:#173e34;color:white;border:0;border-radius:9px;padding:0 12px;font-weight:700}@media(max-width:650px){:host(.rz-nav-ready) .launch{display:none}}@media print{:host{display:none!important}}'
  + '</style><button class="launch" type="button" aria-haspopup="dialog">Ai Chat</button><dialog aria-labelledby="rz-chat-title"><header><div><strong id="rz-chat-title">Ai Chat</strong><small>Built-in help · Live AI off</small></div><button class="close" type="button" autofocus>Close</button></header><div class="log"><div class="bubble">Ask about maths or exam practice.</div><div class="chips" aria-label="Try an example"></div><div role="log" aria-label="Ai Chat messages" aria-live="polite"></div></div><form autocomplete="off"><label for="rz-q">Your study question</label><input id="rz-q" required maxlength="300" placeholder="e.g. What is 15% of K240?" aria-describedby="rz-note"><button type="submit">Send</button><small id="rz-note">Only topic and feedback totals are counted. Don’t enter personal details.</small></form></dialog>';
  document.body.append(host);
  const dialog=root.querySelector('dialog'), launcher=root.querySelector('.launch'), input=root.querySelector('input');
  const messages=root.querySelector('[role=log]'), scroll=root.querySelector('.log');
  function message(t, mine, label, url) {
    const p=document.createElement('div');
    p.className='bubble'+(mine?' mine':'');p.textContent=t;
    if(url){const a=document.createElement('a');a.textContent=label;a.href=url;p.append(a);}
    messages.append(p);
    while(messages.children.length>24) messages.firstElementChild.remove();
    return p;
  }
  function track(code) {
    return fetch('/api/chat-count',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain'},body:code}).then(r=>r.status===204).catch(()=>false);
  }
  function ask(t, count=true) {
    if(!t)return;
    const [reply,label,url,topic]=answer(t);message(t,true);const bubble=message(reply,false,label,url);
    if(count) {
      void track(topic);
      const votes=document.createElement('div');votes.className='chips';votes.setAttribute('aria-label','Was this answer helpful?');
      [['Helpful','helpful'],['Needs improvement','needs_improvement']].forEach(([label,code])=>{
        const b=document.createElement('button');b.type='button';b.textContent=label;
        b.addEventListener('click',async()=>{
          votes.querySelectorAll('button').forEach(button=>button.disabled=true);
          const saved=await track(code);
          const status=document.createElement('small');status.setAttribute('role','status');
          status.textContent=saved?(code==='helpful'?'Thanks! Glad it helped.':'Thanks. Try asking in another way, or try a topic above.'):'Feedback wasn’t saved. You can still ask another question.';
          votes.replaceChildren(status);
        });
        votes.append(b);
      });
      bubble.append(votes);
    }
    scroll.scrollTop=scroll.scrollHeight;
  }
  examples.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.addEventListener('click',()=>ask(t,false));root.querySelector('.chips').append(b);});
  let opener=launcher;
  function openChat(trigger){if(dialog.open)return;opener=trigger;dialog.showModal();}
  launcher.onclick=()=>openChat(launcher);
  document.addEventListener('rz-open-chat',e=>openChat(e.detail));
  root.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>opener.focus());
  root.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const t=input.value.trim();if(t){input.value='';ask(t);}});
})();
/* Shared navigation on the library and practice screens. */
(() => {
  'use strict';
  const routes=[
    ['Home','/','M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z'],
    ['Practice','/#library','M4 5h6a2 2 0 0 1 2 2v14a3 3 0 0 0-3-3H4z M20 5h-6a2 2 0 0 0-2 2v14a3 3 0 0 1 3-3h5z'],
    ['Retakes','/retake.html','M4 11a8 8 0 1 1 2 7 M4 4v7h7'],
    ['ECZ news','/#exam-news','M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h4']
  ];
  const home=location.pathname==='/'||location.pathname==='/index.html';
  const header=document.querySelector('nav[aria-label="Site"]');
  if(home&&header&&!header.querySelector('a[href$="retake.html"]')){
    const a=document.createElement('a');a.href='/retake.html';a.textContent='Retakes';header.append(a);
  }
  const sheet=document.createElement('style');
  sheet.textContent='.rz-bottom,.rz-top{font:700 .88rem/1.2 system-ui;color:#173e34}.rz-top{max-width:1050px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 12px;padding:5px 14px;border-bottom:1px solid #d7e7db}.rz-top a,.rz-bottom a,.rz-bottom button{text-decoration:none;color:inherit;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:4px 8px}.rz-top strong{font-size:1rem}.rz-top nav{display:flex;gap:2px;flex-wrap:wrap}.rz-bottom{border-top:1px solid #d7e7db;background:#fcfffc;display:flex;justify-content:center;gap:14px;padding:5px 8px}.rz-bottom a,.rz-bottom button{gap:6px}.rz-bottom button{font:inherit;background:#e6f2e9;border:0;border-radius:12px;cursor:pointer;display:none}.rz-bottom svg{width:20px;height:20px}.rz-bottom a[aria-current]{background:#dff1e4;border-radius:12px}.rz-top a:focus-visible,.rz-bottom a:focus-visible,.rz-bottom button:focus-visible{outline:3px solid #a05500;outline-offset:-3px}@media(max-width:650px){body{padding-bottom:calc(64px + env(safe-area-inset-bottom,0px))}.rz-bottom{position:fixed;inset:auto 0 0;z-index:75;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;padding:4px 8px max(4px,env(safe-area-inset-bottom,0px));box-shadow:0 -3px 12px #122b2114}.rz-bottom a,.rz-bottom button{flex-direction:column;gap:2px;min-height:48px;font-size:.74rem;padding:3px 1px;white-space:nowrap}.rz-bottom button{display:inline-flex}.rz-top nav{display:none}.rz-top a{padding-inline:6px}}@media print{.rz-top,.rz-bottom{display:none!important}body{padding-bottom:0!important}}';
  if(!home)sheet.textContent+='@media screen{html{scroll-padding-top:76px}.rz-top{position:sticky;top:0;z-index:60;max-width:none;padding-inline:max(14px,calc((100% - 1050px)/2));background:#fcfffc}}@media screen and (max-width:650px){html{scroll-padding-top:56px}}';
  sheet.textContent+='.rz-feedback{width:min(92vw,28rem);max-height:85dvh;padding:1.15rem;border:1px solid #a6bfad;border-radius:16px;background:#fcfffc;color:#173e34}.rz-feedback::backdrop{background:#10271988}.rz-feedback h2{margin-top:0}.rz-feedback-choices{display:grid;gap:6px}.rz-feedback button,.rz-feedback-open{font:inherit;font-weight:700;min-height:44px;border:0;border-radius:10px;padding:.45rem .65rem;background:#e6f2e9;color:#173e34;cursor:pointer}.rz-feedback button:focus-visible,.rz-feedback-open:focus-visible{outline:3px solid #a05500}.rz-bottom .rz-feedback-open{display:inline-flex}.exam-active .rz-feedback-open{display:none!important}@media(max-width:650px){.rz-bottom{grid-template-columns:repeat(6,minmax(0,1fr))}.rz-bottom .rz-feedback-open{font-size:.67rem}.rz-bottom a,.rz-bottom button{min-width:0}}@media print{.rz-feedback,.rz-feedback-open{display:none!important}}';
  document.head.append(sheet);
  const makeLink=([name,url,shape],icon)=>{
    const a=document.createElement(url?'a':'button');if(url)a.href=url;else{a.type='button';a.setAttribute('aria-haspopup','dialog');a.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('rz-open-chat',{detail:a})));}a.textContent=name;
    if(icon){
      const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
      Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'}).forEach(([k,v])=>svg.setAttribute(k,v)); path.setAttribute('d',shape);svg.append(path);a.prepend(svg);
    }
    return a;
  };

  const feedbackDialog=document.createElement('dialog');
  feedbackDialog.className='rz-feedback';
  feedbackDialog.setAttribute('aria-labelledby','rz-feedback-heading');
  feedbackDialog.innerHTML='<h2 id="rz-feedback-heading">Share feedback</h2><p>How was Revise Zambia? Pick one option. No name or sign-up needed.</p><div class="rz-feedback-choices"></div><p role="status"></p><form method="dialog"><button autofocus>Close</button></form>';
  document.body.append(feedbackDialog);
  const feedbackChoices=feedbackDialog.querySelector('.rz-feedback-choices');
  const feedbackStatus=feedbackDialog.querySelector('[role="status"]');
  const feedbackOptions=[['It worked well','site_helpful'],['Hard to find practice','site_find'],['Hard to use on my phone','site_phone'],['Need different practice','site_content'],['Something didn’t work','site_broken']];
  let feedbackTrigger, feedbackToken, feedbackSending=false, feedbackSaved=false;
  function feedbackButton(icon){
    const button=makeLink(['Feedback',null,'M4 4h16v12H9l-5 4z M8 8h8 M8 12h5'],icon);
    const clean=button.cloneNode(true);
    clean.className='rz-feedback-open';
    clean.addEventListener('click',()=>{
      if(document.body.classList.contains('exam-active')||feedbackDialog.open)return;
      feedbackTrigger=clean;feedbackDialog.showModal();
    });
    return clean;
  }
  feedbackDialog.addEventListener('close',()=>feedbackTrigger?.focus());
  feedbackOptions.forEach(([label,category])=>{
    const button=document.createElement('button');button.type='button';button.textContent=label;feedbackChoices.append(button);
    button.addEventListener('click',async()=>{
      if(feedbackSending||feedbackSaved)return;
      feedbackSending=true;
      const all=[...feedbackChoices.querySelectorAll('button')];
      all.forEach(b=>{b.disabled=true;});feedbackStatus.textContent='Sending…';
      try{
        feedbackToken??=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
        const r=await fetch('/api/grade-6-mock/site-feedback',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:feedbackToken,category})});
        if(!r.ok)throw new Error('Unavailable');
        feedbackSaved=true;feedbackStatus.textContent='Thanks for helping us improve.';
      }catch{feedbackStatus.textContent='Feedback could not be sent. Please try again.';}
      finally{feedbackSending=false;if(!feedbackSaved)all.forEach(b=>{b.disabled=false;});}
    });
  });
  if(home&&header)header.append(feedbackButton(false));
  if(!home){
    const top=document.createElement('div');top.className='rz-top';
    const brand=makeLink(['Revise Zambia','/']); const nav=document.createElement('nav');nav.setAttribute('aria-label','Top navigation');
    routes.slice(1).forEach(route=>nav.append(makeLink(route,false)));nav.append(feedbackButton(false));top.append(brand,nav);document.body.prepend(top);
  }
  const bottom=document.createElement('nav');bottom.className='rz-bottom';bottom.setAttribute('aria-label','Bottom navigation');
  const links=routes.map(route=>makeLink(route,true));bottom.append(...links,feedbackButton(true),makeLink(['Ai Chat',null,'M4 4h16v12H9l-5 4z M8 9h8 M8 12h5'],true));document.body.append(bottom);document.body.classList.add('rz-nav-ready');document.querySelector('#rz-study-chat')?.classList.add('rz-nav-ready');
  const sync=()=>{const current=location.pathname==='/retake.html'?2:home?(location.hash==='#exam-news'?3:location.hash==='#library'?1:0):1;links.forEach((link,i)=>{if(i===current)link.setAttribute('aria-current',home&&i!==0?'location':'page');else link.removeAttribute('aria-current');});};
  sync();window.addEventListener('hashchange',sync);
})();
