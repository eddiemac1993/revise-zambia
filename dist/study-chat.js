/* First release: browser-only maths help. No network calls or saved transcript. */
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
      return [n(p)+'% means '+n(p)+' out of 100.\n1. Divide '+n(p)+' by 100 to get '+n(p/100)+'.\n2. Multiply '+money+n(a)+' by '+n(p/100)+'.\nAnswer: '+money+n(a*p/100)+'.'];
    }
    if (/\b(?:ecz|timetable|exam news|exam updates)\b/.test(q)) return ['Check ECZ’s own notices for timetables, registration and circulars. Our practice papers are not official ECZ papers.','Official ECZ guidance',base];
    if (/\b(?:papers?|download|mock|worksheets?)\b/.test(q)) return ['Open the Grade 6 Maths mock and choose Print or save → Save as PDF. It’s an original practice paper, not an official past paper.','Open the Grade 6 Maths mock','/grade-6-mock.html'];
    if (/\b(?:fractions?|denominators?)\b/.test(q)) return ['For adding fractions, find a common denominator first.\nExample: 1/2 + 1/4. Rewrite 1/2 as 2/4, then add 2/4 + 1/4 = 3/4.\nTry it: what would you rewrite 1/3 as if the denominator were 6?'];
    if (/\b(?:percent|percentage|percentages)\b/.test(q)) return ['To find a percentage of an amount, divide the percentage by 100, then multiply by the amount. Try “What is 15% of K240?” to see the steps with numbers.'];
    if (/\b(?:algebra|equation)\b/.test(q)) return ['To find the unknown, keep both sides of the equation balanced. For 2x + 3 = 11, subtract 3 from both sides, then divide both sides by 2. Try checking the result in the original equation.','Practise in the Form 1 Paper Builder','/paper-builder.html'];
    return ['I don’t have an answer for that yet. I can help with percentages, adding fractions, basic algebra, or finding practice papers and ECZ guidance. Try one of the examples, or ask your teacher about this question.'];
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
  + 'form{background:white;border-top:1px solid #dce9df;padding:9px 12px 12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}label,form small{grid-column:1/-1}label{font-size:.85rem;font-weight:700}form small{font-size:.78rem}input{width:100%;min-width:0;height:44px;padding:7px 9px;border:1px solid #7f9e8b;border-radius:9px}form button{background:#173e34;color:white;border:0;border-radius:9px;padding:0 12px;font-weight:700}@media print{:host{display:none!important}}'
  + '</style><button class="launch" type="button" aria-haspopup="dialog">◌&nbsp; Study chat</button><dialog aria-labelledby="rz-chat-title"><header><div><strong id="rz-chat-title">Study chat</strong><small>Maths hints &amp; study resources</small></div><button class="close" type="button" autofocus>Close</button></header><div class="log"><div class="bubble">Hi! Ask about percentages, fractions, algebra or finding exam practice. This starter chat uses built-in explanations, not live AI.</div><div class="chips" aria-label="Try an example"></div><div role="log" aria-label="Study chat messages" aria-live="polite"></div></div><form autocomplete="off"><label for="rz-q">Your study question</label><input id="rz-q" required maxlength="300" placeholder="e.g. What is 15% of K240?" aria-describedby="rz-note"><button type="submit">Send</button><small id="rz-note">Questions stay in this tab. Don’t enter personal details.</small></form></dialog>';
  document.body.append(host);
  const dialog=root.querySelector('dialog'), launcher=root.querySelector('.launch'), input=root.querySelector('input');
  const messages=root.querySelector('[role=log]'), scroll=root.querySelector('.log');
  function message(t, mine, label, url) {
    const p=document.createElement('div');
    p.className='bubble'+(mine?' mine':'');p.textContent=t;
    if(url){const a=document.createElement('a');a.textContent=label;a.href=url;p.append(a);}
    messages.append(p);
    while(messages.children.length>24) messages.firstElementChild.remove();
  }
  function ask(t) {
    if(!t)return;
    const [reply,label,url]=answer(t);message(t,true);message(reply,false,label,url);
    scroll.scrollTop=scroll.scrollHeight;
  }
  examples.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.addEventListener('click',()=>ask(t));root.querySelector('.chips').append(b);});
  launcher.onclick=()=>dialog.showModal();
  root.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>launcher.focus());
  root.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const t=input.value.trim();if(t){input.value='';ask(t);}});
})();
