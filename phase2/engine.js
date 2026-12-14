/* Learnova Zambia — Form 1 Mathematics I. Original practice, not ECZ papers.
   Ministry of Education/CDC syllabus, printed pp. 2–7 (PDF pp. 16–21):
   https://www.edu.gov.zm/wp-content/uploads/2025/04/MATHEMATICS-O-LEVEL-FORMS-1-4.pdf
   Fractions/decimals and percentages are supporting real-number practice,
   not named Form 1 strands. No cross-placement of Maths II or later topics. */
(function () {
  "use strict";
  const topics = [
    ['numbers','Real-number operations','1.1.2'],
    ['integers','Integers','1.2.1'],
    ['fractions','Fractions and decimals','1.1.2 · supporting practice'],
    ['percentages','Percentages','1.1.2 · supporting practice'],
    ['approximation','Approximation and estimation','1.3.1–1.3.2'],
    ['sets','Sets','1.4.1'],
    ['algebra','Algebraic expressions','1.5.1'],
    ['matrices','Matrices','1.6.1'],
    ['angles','Geometry: angles','1.7.1'],
    ['pythagoras','Geometry: Pythagoras','1.8.1'],
    ['statistics','Statistics','1.9.1']
  ].map(([id,label,source])=>({id,label,source}));
  const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
  function frac(n,d) {
    if(!n) return '0';
    const g=gcd(n,d);
    return d===g ? String(n/g) : (n/g)+'/'+(d/g);
  }
  const term=(a,b)=>a+(b<0?' - '+(-b):' + '+b);
  const variable=n=>n===1?'x':n===-1?'-x':n===0?'0':n+'x';
  const expression=(a,b)=>!a?String(b):b?term(variable(a),b):variable(a);
  const setString=a=>'{'+a.join(', ')+'}';
  const gridString=a=>'['+a.map(row=>'['+row.join(', ')+']').join(', ')+']';
  const rationalPattern=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d*)?|\.\d+))?$/;
  const normalize=s=>String(s).replace(/[−–]/g,'-').trim();
  function rational(s) {
    if (!rationalPattern.test(s)) return NaN;
    const v=s.split('/').map(Number);
    return v.length===1?v[0]:v[1]!==0?v[0]/v[1]:NaN;
  }
  function numberAnswer(s, unit) {
    let t=normalize(s);
    if(unit==='K')t=t.replace(/^[Kk]\s*/,'');
    if(unit==='%')t=t.replace(/\s*%$/,'');
    if(unit==='m')t=t.replace(/\s*(?:m|metres?)$/i,'');
    if(unit==='deg')t=t.replace(/\s*(?:°|deg(?:rees?)?)$/i,'');
    if(/^[-+]?\d{1,3}(?:,\d{3})+(?:\.\d*)?$/.test(t)) t=t.replace(/,/g,'');
    t=t.replace(/\s*\/\s*/g,'/');
    const m=t.match(/^([+-]?\d+)\s+(\d+)\/(\d+)$/);
    if(m) return +m[3] ? (m[1][0]==='-'?-1:1)*(Math.abs(+m[1])+m[2]/m[3]):NaN;
    return rational(t);
  }
  function parseLinear(s) {
    const t=normalize(s).toLowerCase().replace(/\s*([+-])\s*/g,'$1').replace(/(\d)\s*\*\s*x/g,'$1x');
    if(!t || !/^[+-]?(?:\d*x|\d+)(?:[+-](?:\d*x|\d+))*$/.test(t)) return null;
    return (t.match(/[+-]?[^+-]+/g)||[]).reduce(([a,b],v)=>v.endsWith('x')
      ?[a+Number(({x:1,'+x':1,'-x':-1})[v]??v.slice(0,-1)),b]
      :[a,b+Number(v)],[0,0]);
  }
  function parseSet(s) {
    let t=normalize(s);
    if(t==='∅'||t==='{}'||t.toLowerCase()==='empty set')return [];
    if(/^\{.*\}$/.test(t)) t=t.slice(1,-1).trim();
    if(!/^-?\d+(?:\s*[,;]\s*-?\d+)*$/.test(t))return null;
    return [...new Set(t.split(/[,;]/).map(Number))].sort((a,b)=>a-b);
  }
  function parseMatrix(s, rows, cols) {
    let t=normalize(s);
    if(!/^[\[\]()\d\s,;+-]+$/.test(t)) return null;
    t=t.replace(/\]\s*,?\s*\[/g,';').replace(/[\[\]()]/g,'');
    const sides=t.split(/[;\n]+/).map(x=>x.trim()).filter(Boolean);
    if(sides.length===1&&rows>1) {
      const flat=sides[0].split(/\s*,\s*|\s+/);
      if(flat.length!==rows*cols||flat.some(x=>!/^[-+]?\d+$/.test(x)))return null;
      return flat.map(Number);
    }
    if(sides.length!==rows)return null;
    const vals=sides.map(x=>x.split(/\s*,\s*|\s+/));
    return vals.every(row=>row.length===cols&&row.every(x=>/^[-+]?\d+$/.test(x)))?vals.flat().map(Number):null;
  }
  const compareArray=(a,b)=>a!==null&&a.length===b.length&&a.every((v,i)=>v===b[i]);
  const make=(topic,level,rng=Math.random)=>{
    if(!topics.some(t=>t.id===topic)||![0,1,2].includes(level))throw new RangeError('Unknown topic or difficulty');
    const pick=(lo,hi)=>lo+Math.min(hi-lo,Math.max(0,Math.floor(rng()*(hi-lo+1))));
    const from=a=>a[pick(0,a.length-1)];
    const out=(prompt,hint,steps,answer,spec,opt={})=>({
      topic,level,prompt,hint,steps,answer:String(answer),spec,kind:'number',...opt});
    if(topic==='numbers'){
      const a=pick(3,40+20*level),b=pick(2,35+15*level),c=pick(2,level===0?9:18),d=pick(2,25),e=pick(2,10);
      const mode=level===0?'sumproduct':level===1?'brackets':'productdivision';
      const v=mode==='sumproduct'?a+b*c:mode==='brackets'?(a+b)*c:(a+b)*c-d;
      return out('Calculate '+(mode==='sumproduct'?a+' + '+b+' x '+c:mode==='brackets'?'('+a+' + '+b+') x '+c:'('+a+' + '+b+') x '+c+' - ('+d*e+' / '+e+')')+'.',
       'Use brackets first, then multiplication and division, then addition and subtraction.',
       mode==='sumproduct'?[b+' x '+c+' = '+b*c,a+' + '+b*c+' = '+v]:['Work out the bracket: '+a+' + '+b+' = '+(a+b),'Then multiply: '+(a+b)+' x '+c+' = '+(a+b)*c,...(level===2?[d*e+' / '+e+' = '+d,'Subtract: '+(a+b)*c+' - '+d+' = '+v]:[])],v,{mode,a,b,c,d,e});
    }
    if(topic==='integers'){
      const start=pick(-12,-1),delta=pick(1,12),a=pick(2,25+level*12),b=pick(2,20+level*10),c=pick(2,18);
      if(level===0)return out('The temperature is '+start+' degrees C. It rises by '+delta+' degrees C. What is the new temperature in degrees C?',
       'A rise means move right on a number line.', ['Start at '+start+'.','Move '+delta+' units right: '+term(start,delta)+' = '+(start+delta)+'.'],start+delta,{mode:'temperature',start,delta},{diagram:{type:'numberline',min:Math.min(start-2,-4),max:Math.max(4,start+delta+2),start,delta}});
      if(level===1&&pick(0,1)===1){
        const mode=from(['subtract','divide']);
        return mode==='subtract'
          ?out('Calculate (-'+a+') - (-'+b+').','Subtracting a negative is the same as adding its positive counterpart.',
            ['Change the subtraction of -'+b+' to addition of '+b+'.','Then calculate '+term(-a,b)+' = '+(-a+b)+'.'],-a+b,{mode,a,b})
          :out('Calculate (-'+a*b+') / '+b+'.','A negative divided by a positive is negative.',
            [a*b+' / '+b+' = '+a+'.','Apply the negative sign: -'+a+'.'],-a,{mode,a,b});
      }
      const s=level===1?-a*b:-a*b+c;
      return out('Calculate (-'+a+') x '+b+(level===2?' + '+c:'')+'.','Multiplying a negative and a positive gives a negative product.',
       [a+' x '+b+' = '+a*b,'Apply the sign: -'+a*b+'.',...(level===2?[term(-a*b,c)+' = '+s]:[])],s,{mode:'product',a,b,c,level});
    }
    if(topic==='fractions'){
      const d=level===0?pick(3,14):from([4,5,8,10,20,25]), n=pick(1,d-1),a=pick(11,299),b=pick(11,199);
      if(level===0)return out('A strip is divided into '+d+' equal parts; '+n+' parts are shaded. What fraction is shaded?',
        'The numerator counts shaded parts. The denominator counts all parts.',[n+' of '+d+' parts are shaded.','The fraction is '+frac(n,d)+'.'],frac(n,d),{mode:'strip',n,d},{diagram:{type:'fraction',denominator:d,shaded:n}});
      const sub=level===1?0:b;
      return out('Calculate '+n+'/'+d+' + '+(a/100).toFixed(2)+(sub?' - '+(sub/100).toFixed(2):'')+'.','Write the decimals as fractions over 100, then use a common denominator.',
        [(a/100).toFixed(2)+' = '+a+'/100.'+(sub?' '+(sub/100).toFixed(2)+' = '+sub+'/100.':''),'Use denominator '+(100*d)+': '+(n*100)+' + '+(a*d)+(sub?' - '+(sub*d):'')+' gives numerator '+(n*100+(a-sub)*d)+'.','This reduces to '+frac(n*100+(a-sub)*d,100*d)+'.'],
        frac(n*100+(a-sub)*d,100*d),{mode:'combine',n,d,a,sub});
    }
    if(topic==='percentages'){
      const a=pick(10,240)*10,b=pick(5,45),c=pick(5,35);
      const n=level===0?a*b*100:level===1?a*(100-b)*100:a*(100-b)*(100+c);
      const mode=level===0?'share':level===1?'discount':'twochanges',money=(Math.floor((n+50)/100)/100).toFixed(2);
      return out((level===0?'What is '+b+'% of K'+a+'?':'A K'+a+' item is discounted by '+b+'%'+(level===2?', then its new price increases by '+c+'%':'')+'. What is the final price?')+' Give the value in kwacha, rounded to the nearest ngwee.',
        'Convert a percentage to a multiplier by dividing by 100. Use the current price for each change.',
        level===0?[b+'% = '+b+'/100.','K'+a+' x '+b+'/100 = K'+money+'.']:['After the discount, multiply K'+a+' by '+(100-b)+'/100 to get K'+(a*(100-b)/100).toFixed(2)+'.',...(level===2?['Multiply that discounted price by '+(100+c)+'/100.']:[]),'Rounded to the nearest ngwee, the final price is K'+money+'.'],
        money,{mode,a,b,c},{unit:'K'});
    }
    if(topic==='approximation'){
      const mode=level===0?'nearest':level===1?'estimate':'error';
      if(level===2){
        const actual=10*pick(12,80),error=pick(1,16)*5,estimate=actual+from([-1,1])*error;
        const exact=frac(error*100,actual);
        return out('A distance was estimated as '+estimate+' m. The actual distance is '+actual+' m. Find the absolute percentage error. Give the percentage value (fraction allowed).',
         'Divide the absolute difference by the actual value, then multiply by 100.',
         ['Absolute error = |'+estimate+' - '+actual+'| = '+error+' m.','Percentage error = '+error+'/'+actual+' x 100 = '+exact+'%.'],exact,
         {mode,actual,estimate},{unit:'%'});
      }
      if(level===0&&pick(0,1)===1){
        const digits=pick(4,6),sf=pick(1,3),raw=pick(10**(digits-1),10**digits-1),unit=10**(digits-sf),ans=Math.round(raw/unit)*unit;
        return out('Round '+raw+' to '+sf+' significant figure'+(sf===1?'':'s')+'.',
          'Count from the leftmost non-zero digit. The next digit tells you whether to round up.',
          ['Keep the first '+sf+' digit'+(sf===1?'':'s')+'. The next digit is '+String(raw)[sf]+'.',
           'Round at place value '+unit+' and use zeros to hold the remaining places: '+ans+'.'],
          ans,{mode:'significant',raw,sf});
      }
      const a=pick(104,7496),b=pick(104,895);
      const ra=Math.round(a/100)*100,rb=Math.round(b/100)*100;
      return out(level===0?'Round '+a+' to the nearest hundred.':'Estimate '+a+' + '+b+' by rounding both numbers to the nearest hundred first.',
       'The tens digit tells you whether to round down (0 to 4) or up (5 to 9).',
       [a+' rounds to '+ra+'.',...(level===1?[b+' rounds to '+rb+'.','Add: '+ra+' + '+rb+' = '+(ra+rb)+'.']:[])],level===0?ra:ra+rb,{mode,a,b});
    }
    if(topic==='sets'){
      const base=pick(1,80),gaps=Array.from({length:7},()=>pick(1,6)),v=[base];
      gaps.forEach(x=>v.push(v.at(-1)+x));
      const left=[v[0],v[2]],both=[v[1],v[4]],right=[v[3],v[5]],other=[v[6],v[7]];
      const a=[...left,...both].sort((a,b)=>a-b),b=[...both,...right].sort((a,b)=>a-b),all=v;
      const mode=level===0?'intersection':level===1?from(['union','difference']):'complement';
      const val=mode==='intersection'?both:mode==='difference'?left:mode==='complement'?other:[...left,...both,...right].sort((a,b)=>a-b);
      const names={intersection:'A intersect B (elements in both sets)',difference:'A minus B (elements in A but not in B)',union:'A union B (elements in either set or both)',complement:'the complement of A union B (elements in U in neither set)'};
      return out('A = '+setString(a)+' and B = '+setString(b)+'.'+(level===2?' Universal set U = '+setString(all)+'.':'')+' List '+names[mode]+'.',
       'An element must satisfy the membership rule named in the question.',
       ['List A: '+setString(a)+'. List B: '+setString(b)+'.','Apply the rule for '+names[mode]+'.','The result is '+setString(val)+'.'],setString(val),{mode,a,b,all},
       {kind:'set',expected:val,diagram:{type:'venn',left,both,right}});
    }
    if(topic==='algebra'){
      const a=pick(2,80),b=pick(2,45),c=pick(2,25),d=pick(1,35),x=pick(-9,9);
      if(level===0){
       return out('Evaluate '+expression(a,b)+' when x = '+x+'.','Replace x with its given value, then multiply before adding.',
         ['Substitute: '+a+' x ('+x+') + '+b+'.',a+' x ('+x+') = '+a*x+'.',term(a*x,b)+' = '+(a*x+b)+'.'],a*x+b,{mode:'evaluate',a,b,x});
      }
      const k=level===1?a+c:a*b-d,j=level===1?b+d:a*c-d;
      return out('Simplify '+(level===1?'('+expression(a,b)+') + ('+expression(c,d)+')':a+'('+expression(b,c)+') - ('+expression(d,d)+')')+'.',
       level===1?'Collect x terms and constant terms separately.':'Distribute the factor into the first bracket. The minus sign affects both terms in the second bracket.',
       level===1?['x terms: '+a+'x + '+c+'x = '+variable(k)+'.','Constants: '+b+' + '+d+' = '+j+'.','Combine: '+expression(k,j)+'.']:
       ['Expand the first bracket: '+expression(a*b,a*c)+'.','Subtract both terms from the second bracket.','x coefficient: '+(a*b)+' - '+d+' = '+k+'. Constant: '+(a*c)+' - '+d+' = '+j+'.','Combine: '+expression(k,j)+'.'],
       expression(k,j),{mode:'simplify',a,b,c,d,level},{kind:'linear',expected:[k,j]});
    }
    if(topic==='matrices'){
      const m=()=>Array.from({length:2},()=>Array.from({length:2},()=>pick(level===0?0:-9,12)));
      const a=m(),b=m(),mode=level===0?'transpose':level===1?'add':'multiply';
      const r=a.map((row,i)=>row.map((v,j)=>mode==='transpose'?a[j][i]:mode==='add'?v+b[i][j]:row[0]*b[0][j]+row[1]*b[1][j]));
      const prompt=(mode==='transpose'?'Transpose A = '+gridString(a)+'.':'Find '+(mode==='add'?'A + B':'A x B')+' for A = '+gridString(a)+' and B = '+gridString(b)+'.')+' Enter the rows separated by a semicolon.';
      const steps= mode==='transpose'?['Swap rows and columns.','The first row becomes the first column and the second row becomes the second column.']:
        mode==='add'?['Add corresponding entries.',...r.map((row,i)=>'Row '+(i+1)+': '+a[i][0]+' + ('+b[i][0]+') = '+row[0]+', and '+a[i][1]+' + ('+b[i][1]+') = '+row[1]+'.')]:
        ['Multiply each row of A by each column of B and add the two products.',...r.flatMap((row,i)=>row.map((v,j)=>'Row '+(i+1)+', column '+(j+1)+': ('+a[i][0]+' x '+b[0][j]+') + ('+a[i][1]+' x '+b[1][j]+') = '+v+'.'))];
      return out(prompt,steps[0],[...steps,'Matrix = '+gridString(r)+'.'],gridString(r),{mode,a,b},{kind:'matrix',expected:r});
    }
    if(topic==='angles'){
      const a=pick(21,154),b=pick(12,76),c=pick(11,83);
      const mode=level===0?'straight':level===1?'opposite':'three';
      if(mode==='opposite')return out('Two lines cross. One angle is '+a+' degrees. What is the angle vertically opposite it, in degrees?',
         'Opposite angles formed by two crossing lines are equal.',['Locate the angle across the intersection.','Vertically opposite angles are equal, so it measures '+a+' degrees.'],a,{mode,a},{unit:'deg'});
      const k=level===0?180-a:180-b-c;
      return out(level===0?'Two adjacent angles form a straight line. One is '+a+' degrees. Find the other angle, in degrees.':
        'Three adjacent angles form a straight line. Two measure '+b+' and '+c+' degrees. Find the third angle, in degrees.',
        'Adjacent angles on one side of a straight line add to 180 degrees.',
        level===0?['The two angles total 180 degrees.','Subtract the given angle: 180 - '+a+' = '+k+' degrees.']:
        ['Add the given angles: '+b+' + '+c+' = '+(b+c)+' degrees.','Subtract from 180: 180 - '+(b+c)+' = '+k+' degrees.'],
        k,{mode,a,b,c},{unit:'deg',...(level===0?{diagram:{type:'angle',degrees:a}}:{})});
    }
    if(topic==='pythagoras'){
      const u=pick(2,level===0?15:25),v=pick(1,u-1),scale=pick(1,level===0?3:7);
      const a=(u*u-v*v)*scale,b=2*u*v*scale,c=(u*u+v*v)*scale;
      const miss=level===0?'c':level===1?'b':from(['a','b','c']);
      const prompt=miss==='c'?'A right triangle has perpendicular sides '+a+' m and '+b+' m. Find the hypotenuse in metres.':
       'A right triangle has a '+c+' m hypotenuse and one shorter side of '+(miss==='b'?a:b)+' m. Find the other shorter side in metres.';
      const known=miss==='b'?a:b,ans=miss==='c'?c:miss==='b'?b:a;
      return out(prompt,'The hypotenuse squared equals the sum of the squares of the two shorter sides.',
        miss==='c'?['Square the shorter sides: '+a*a+' and '+b*b+'.','Add the squares: '+(a*a+b*b)+'.','Take the positive square root: '+c+' m.']:
        ['Square the hypotenuse and the known leg: '+c*c+' and '+known*known+'.','Subtract: '+c*c+' - '+known*known+' = '+ans*ans+'.','Take the positive square root: '+ans+' m.'],
        ans,{miss,a,b,c},{unit:'m',...(miss==='c'?{diagram:{type:'triangle',a,b}}:{})});
    }
    if(topic==='statistics'){
      const b=pick(3,30),step=pick(1,4),labels=[b,b+step,b+step*2,b+step*3];
      const values=Array.from({length:4},()=>pick(1,16)),index=pick(0,3);
      if(level===0){
       const mode=from(['frequency','total']);
       const ans=mode==='frequency'?values[index]:values.reduce((a,b)=>a+b,0);
       return out('A frequency table shows score:count as '+labels.map((x,i)=>x+':'+values[i]).join(', ')+'. '+(mode==='frequency'?'How many learners scored '+labels[index]+'?':'How many learners took the quiz in total?'),
        mode==='frequency'?'Read the count beside the requested score.':'Add the frequencies for all scores.',
        mode==='frequency'?['Find the score '+labels[index]+'.','Its frequency is '+ans+'.']:[values.join(' + ')+' = '+ans+' learners.'],
        ans,{mode,labels,values,index},{diagram:{type:'bar',labels,values}});
      }
      if(level===1){
        const mode=from(['median','mean']);
        const n=values.reduce((a,b)=>a+b,0);
        const total=labels.reduce((a,x,i)=>a+x*values[i],0);
        const expanded=labels.flatMap((x,i)=>Array(values[i]).fill(x));
        const m1=Math.floor((n-1)/2),m2=Math.floor(n/2);
        const answer=mode==='median'?frac(expanded[m1]+expanded[m2],2):frac(total,n);
        return out('Scores and their frequencies (score:count): '+labels.map((x,i)=>x+':'+values[i]).join(', ')+'. Find the '+mode+' score. Give an exact value (fraction allowed).',
          mode==='median'?'Use cumulative frequency to locate the centre of the ordered list.':'Multiply each score by its frequency, add, then divide by the total frequency.',
          mode==='median'?['There are '+n+' scores.','Read positions '+(m1+1)+' and '+(m2+1)+' in order: '+expanded[m1]+' and '+expanded[m2]+'.','The median is '+answer+'.']:
          ['The total frequency is '+n+'.','The total of score x frequency is '+total+'.','Mean = '+total+'/'+n+' = '+answer+'.'],
          answer,{mode,labels,values},{diagram:{type:'bar',labels,values}});
      }
      const first=pick(0,50),width=2*pick(2,10);
      const ranges=values.map((_,i)=>[first+width*i,first+width*(i+1)]), mid=ranges.map(([lo,hi])=>(lo+hi)/2);
      const n=values.reduce((a,b)=>a+b,0),total=mid.reduce((a,x,i)=>a+x*values[i],0);
      const answer=frac(total,n);
      return out('Times in minutes are grouped in intervals (low to under high): '+ranges.map(([lo,hi],i)=>lo+' to under '+hi+': '+values[i]).join('; ')+'. Estimate the mean using class midpoints. Give an exact value for this estimate (fraction allowed).',
        'The midpoint is halfway between class boundaries. Weight each midpoint by its frequency.',
        ['Class midpoints: '+mid.join(', ')+'.','The sum of midpoint x frequency is '+total+'.','Total frequency is '+n+'. Estimated mean = '+total+'/'+n+' = '+answer+'.'],
        answer,{mode:'grouped',ranges,values});
    }
  };
  function mark(question,input) {
    if(typeof input!=='string'||input.length>180||!input.trim())return false;
    if(question.kind==='set')return compareArray(parseSet(input),question.expected);
    if(question.kind==='linear')return compareArray(parseLinear(input),question.expected);
    if(question.kind==='matrix')return compareArray(parseMatrix(input,question.expected.length,question.expected[0].length),question.expected.flat());
    const target=numberAnswer(question.answer,question.unit), received=numberAnswer(input,question.unit);
    return Number.isFinite(received)&&Number.isFinite(target)&&Math.abs(received-target)<=1e-9*Math.max(1,Math.abs(target));
  }
  function adaptive(state,correct) {
    let {level,correctStreak=0,wrongStreak=0}=state;
    if(correct) {
      wrongStreak=0;correctStreak++;
      if(correctStreak===3){level=Math.min(2,level+1);correctStreak=0;}
    } else {
      correctStreak=0;wrongStreak++;
      if(wrongStreak===2){level=Math.max(0,level-1);wrongStreak=0;}
    }
    return {level,correctStreak,wrongStreak};
  }
  const api={topics,make,mark,adaptive};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else globalThis.LNEngine=api;
}());
