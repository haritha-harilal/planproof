import {readFileSync,appendFileSync,existsSync,mkdirSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
const cases=JSON.parse(readFileSync('evaluation/cases.json'));
const file='test-results/gemini-run.jsonl';
const recheck=process.argv.includes('--recheck');
if(!process.argv.includes('--live') || existsSync(file)!==recheck) throw Error('Needs --live and a fresh results file, or --live --recheck for existing results');
mkdirSync('test-results',{recursive:true});
const prior=recheck?readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line)):[];
if(recheck && (prior.some(r=>r.stage==='daily') || prior.filter(r=>r.n===1).length!==30)) throw Error('Batch incomplete or daily limit reached');
function grade(c,plans){
 const issues=[], values=[], facts=[];
 if(plans.length!==(c.expected?1:0)) issues.push('event count '+plans.length);
 for(const fields of plans) for(const f of fields){
   values.push(f.field+'='+ (f.current?.value??'-')+(f.pending?'?':''));
   if(f.pending && f.field!==c.pending?.[0]) issues.push('unexpected pending '+f.field);
   for(const h of f.history){
     if(c.text.slice(h.start,h.end)!==h.quote || !h.quote.includes(h.value))issues.push('source mismatch');
     facts.push([h.field,h.value,h.kind,h.source,h.start,h.end]);
   }
 }
 const fields=plans[0]??[];
 for(const [name,v] of Object.entries(c.expected??{})){
   const f=fields.find(x=>x.field===name);
   if(!f?.current?.value.toLowerCase().includes(v.toLowerCase()))issues.push(name);
 }
 if(c.old&&!facts.some(x=>x[1].includes(c.old)))issues.push('missing prior');
 if(c.pending&&!fields.some(f=>f.field===c.pending[0]&&f.pending&&f.history.some(h=>h.kind!=='confirmed'&&h.value.includes(c.pending[1])))) issues.push('missing uncertainty');
 if(!!c.cancel!==fields.some(f=>f.field==='Cancellation'&&f.current))issues.push('cancellation');
 return {issues,values,facts};
}
const order=[cases[10],...cases.filter(c=>c.id!=='U1')];
for(const c of order){
 if(recheck){
   const previous=prior.filter(r=>r.id===c.id).at(-1);
   if(previous?.n!==2 || !/^provider-5|^transport$/.test(previous.stage)) continue;
   await wait(30000);
 }
 for(let n=recheck?3:1;n<=(recheck?3:2);n++){
   let result;
   try{
     const res=await fetch('http://127.0.0.1:3150/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:c.text,consent:true}),signal:AbortSignal.timeout(40000)});
     const body=await res.json();
     result=res.ok?grade(c,body.plans):{stage:body.stage||'http-'+res.status,delay:body.delay};
   }catch{result={stage:'transport'}}
   appendFileSync(file,JSON.stringify({id:c.id,n,...result})+'\n');
   console.log(c.id,n,result.stage||result.issues.join(',')||'pass');
   if(result.stage==='daily'||(result.stage==='rate'&&(n===2||result.delay>120))||/^(provider-4|http-)/.test(result.stage)) process.exit(2);
   if(!result.stage||n>=2)break;
   await wait(Math.max(10,result.delay||0)*1000+1000);
 }
 await wait(6500);
}
