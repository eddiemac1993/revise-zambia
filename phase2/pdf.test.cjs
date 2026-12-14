'use strict';
// Run: node phase2/pdf.test.cjs [optional-output-directory]
// Desktop-only verification depends on Poppler; no learner dependencies.
const {build}=require('./pdf.js'), assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const userDir=process.argv[2],dir=userDir||fs.mkdtempSync(path.join(os.tmpdir(),'learnova-pdf-'));
fs.mkdirSync(dir,{recursive:true});
const diagrams=[
 {type:'numberline',min:-9,max:9,start:-2,delta:6},
 {type:'fraction',denominator:11,shaded:4},
 {type:'venn',left:[1,5],both:[9],right:[4,8]},
 {type:'angle',degrees:73},
 {type:'triangle',a:12,b:5},
 {type:'bar',values:[5,10,4],labels:['A','B','C']}
];
const q=Array.from({length:50},(_,i)=>({
 prompt:`ProblemQ${i+1} Work out ${(i+1)*3} × 2 − 1 using the order of operations. Write your working and give the exact result, not a rounded number.`,
 answer:`SolutionQ${i+1}: ${(i+1)*6-1}`,
 topic:'Integers',
 steps:[`WorkQ${i+1} Multiply first to get ${(i+1)*6}.`,'Subtract 1 from that product.'],
 diagram:diagrams[i%diagrams.length]
}));
const opts={ref:'LN-F1-Test-91AB',title:'Form 1 Mathematics I',
 questions:q,
 results:q.map((_,i)=>i<20?{status:'correct',input:'My correct answer'}:i<40?{status:'incorrect',input:'My incorrect answer'}:{status:'unanswered'}),
 elapsed:389,score:20};
try{
 for(const count of [5,10,20,50]){
  const data={...opts,questions:q.slice(0,count),score:Math.min(count,20)};
  for(const kind of ['paper','answers','guide','worked','report']){
   const bytes=build(kind,data);
   assert(bytes instanceof Uint8Array);
   assert(bytes.length<130000,'unexpected file size');
   const file=path.join(dir,kind+'-'+count+'.pdf');
   fs.writeFileSync(file,bytes);
   const out=execFileSync('pdftotext',['-raw',file,'-'],{encoding:'utf8'});
   const pages=out.split('\f').filter(p=>p.trim());
   const fromInfo=Number(/^Pages:\s*(\d+)$/m.exec(execFileSync('pdfinfo',[file],{encoding:'utf8'}))[1]);
   assert.equal(pages.length,fromInfo);
   if(count===50)assert(pages.length>1);
   pages.forEach((s,j)=>{
    assert.match(s,/\bLEARNOVA\b/);
    assert.match(s,/Learnova Zambia \| Learn smarter\. Practice better\. Achieve more\./);
    assert.match(s,/revisezambia\.pythonanywhere\.com/);
    assert(s.includes(`Page ${j+1} of ${pages.length}`));
    assert(s.includes(opts.ref));
    assert.match(s,/\bForm 1 Mathematics I\b/);
   });
   let prev=-1;
   for(let i=1;i<=count;i++){
    const at=out.search(kind==='answers'?new RegExp('^'+i+'\\.$','m'):new RegExp('ProblemQ'+i+'\\b'));
    assert(at>prev,`${kind} ${count} missing or misordered question ${i}`);
    prev=at;
    const solved=new RegExp('SolutionQ'+i+': '+(i*6-1)+'\\b');
    assert.equal(solved.test(out),!['answers','paper'].includes(kind));
    assert.equal(new RegExp('WorkQ'+i+'\\b').test(out),kind==='worked');
   }
   if(kind==='report'&&count===50){
    assert.match(out,/Score: 20 \/ 50 \(40%\)/);
    assert.match(out,/Correct: 20 \| Incorrect: 20 \| Unanswered: 10/);
    assert.match(out,/Time taken: 6 min 29 sec/);
   }
   if(count===50)console.log(`${kind}: ${pages.length} pages, ${bytes.length} bytes`);
  }
 }
 // Arbitrarily long printable inputs remain bounded and paginate.
 const long={...opts,questions:[{topic:'x',prompt:'W'.repeat(3000),answer:4,steps:['W '.repeat(1000)]}]};
 const longFile=path.join(dir,'long-layout.pdf');
 fs.writeFileSync(longFile,build('worked',long));
 assert(Number(/^Pages:\s*(\d+)$/m.exec(execFileSync('pdfinfo',[longFile],{encoding:'utf8'}))[1])>=2);
 assert.throws(()=>build('paper',{...opts,ref:''}),/reference/);
 console.log('20 standard exports + long layout test passed');
}finally{
 if(!userDir)fs.rmSync(dir,{recursive:true,force:true});
}
