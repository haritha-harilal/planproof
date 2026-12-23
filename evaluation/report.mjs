import {readFileSync,writeFileSync} from "node:fs";
const cases=JSON.parse(readFileSync("evaluation/cases.json"));
const rows=readFileSync("test-results/gemini-run.jsonl","utf8").trim().split("\n").map(line=>JSON.parse(line));
const groups={T:"Time changes",L:"Location changes",U:"Tentative updates",D:"Duplicate or late messages",C:"Cancellations",N:"Unrelated chats"};
for (const row of rows) {
  if(!row.facts) continue;
  const c=cases.find(c=>c.id===row.id);
  const segments=Array.from(new Intl.Segmenter("en",{granularity:"sentence"}).segment(c.text),s=>s.segment.trim()).filter(Boolean);
  for(const [,value,,source,start,end] of row.facts) {
    const quote=c.text.slice(start,end);
    if(segments[source-1]!==quote || !quote.includes(value)) row.issues.push("reference mismatch");
  }
}
const pass=r=>r?.issues?.length===0;
const first=rows.filter(r=>r.n===1);
const last=cases.map(c=>rows.filter(r=>r.id===c.id).at(-1)).filter(Boolean);
const count=list=>list.filter(pass).length;
const describe=r=>!r?"Unrun":r.stage||r.issues.join(", ")||"Pass";
const lines=["# PlanProof live Gemini evaluation","",
  "**"+count(first)+" of "+first.length+" passed on the first attempt.** After "+(rows.length-first.length)+" retries, "+count(last)+" passed, "+(last.length-count(last))+" failed and "+(30-last.length)+" were unrun.",
  "", "The production Next.js route used Gemini 3.5 Flash-Lite and fictional messages only. Results cover one live run, not a general reliability estimate. The API key and raw provider responses are excluded.",
  "", "## Results by scenario","",
  "The baseline is a Friday design workshop at 4 PM in Room 204 with an ID reminder. Each case must preserve unchanged details. A question mark beside a current value flags an unresolved suggestion. The source count includes earlier and tentative claims. Unrelated chats should produce no event.",
  ""];
for(const [prefix,label] of Object.entries(groups)){
  const subset=cases.filter(c=>c.id.startsWith(prefix));
  lines.push("### "+label,"","| Case | Expected | First | Retry | Returned details | Sources |","|---|---|---|---|---|---|");
  for(const c of subset){
  const [a,...retries]=rows.filter(r=>r.id===c.id);
  const r=retries.at(-1)||a;
    const expected=!c.expected?"No event":c.cancel?"Cancelled, retain baseline":c.pending?"Keep "+c.expected.Location+", "+c.expected.Time+" Friday. Flag "+c.pending[1]:c.id==="D1"?"Baseline unchanged":prefix==="L"?c.expected.Location:c.expected.Time;
    const actual=r?.values?.join(", ")|| (r?.facts?"No event":"—");
    lines.push(["",c.id,expected,describe(a),retries.map(describe).join(" then ")||"—",actual,r?.facts?.length??"—",""].join(" | ").trim());
  }
  lines.push("");
}
lines.push("## Workshop investigation","",
"The earlier HTTP 502 did not identify the failing stage. The original handler returned the same error for transport, provider, incomplete response, JSON, schema and evidence failures. The historical response was not retained. This run reproduced upstream 503 errors rather than a quote mismatch. Either could have triggered the historical message. The updated route now reports service outages separately and retains strict evidence checks.",
"",
"U1 repeats the original workshop chat. First attempt here — "+describe(first.find(r=>r.id==="U1"))+". The earlier diagnostic and retry are outside these 30 cases.",
"",
"## Method and limits","",
"Each successful response was checked for event count, expected field text, pending choices, cancellation and exact sentence references. The route rejects unsupported claims. The evaluator rechecks source numbers and offsets. Literal evidence alone cannot prove that an interpretation is correct. The test targets extraction, not browser or calendar behavior.",
"",
"Cases and expected fields are in evaluation/cases.json. The local runner uses explicit consent and one request at a time, with one delayed retry for transient failures. A separate cooldown recheck was allowed only after two consecutive service or transport failures. Daily quota exhaustion halts the run. The runner never retries a graded semantic miss automatically.");
lines.push("", "## What the diagnostics showed", "");
const errors = rows.filter(r => r.stage);
if (!errors.length) lines.push("No request-level errors occurred in this run.");
for (const row of errors) {
  const reason = {
    "provider-503":"Google returned HTTP 503 before source validation.",
    "source-value":"A proposed value was not supported verbatim or violated the length bounds.",
    "source-index":"A claim referenced a nonexistent sentence.",
    "source-quote":"The supplied quote differed from the referenced sentence.",
    "daily":"The daily quota was exhausted.",
    "rate":"Google rate-limited the request."
  }[row.stage] ?? row.stage;
  lines.push("- "+row.id+", attempt "+row.n+" — "+reason);
}
lines.push("", "## Original workshop evidence", "");
const workshop=last.find(r=>r.id==="U1");
const original=cases.find(c=>c.id==="U1").text;
for (const [field,value,kind,source,start,end] of workshop?.facts??[]) {
  lines.push("- "+field+" — "+value+" ("+kind+"), sentence "+source+" — “"+original.slice(start,end)+"”");
}
lines.push("", "## Scenario wording", "", "Each case starts with “"+cases[0].text.split("\n")[0]+"” except the unrelated chats, which stand alone.", "");
for (const c of cases) lines.push("- **"+c.id+"** "+c.text.split("\n").slice(c.expected?1:0).join(" "));
writeFileSync("docs/PlanProof-Gemini-report.md",lines.join("\n")+"\n");
console.log(lines[2],rows.filter(r=>!pass(r)).map(r=>[r.id,describe(r)]));
