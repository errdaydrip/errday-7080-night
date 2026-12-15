'use strict';
// Successful generation responses only. The meter is a daily server estimate,
// not a bill or a prediction of when the next request will be accepted.
const {randomUUID}=require('node:crypto');
const pacific=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
const free=new Set(['openai/gpt-oss-120b','openai/gpt-oss-20b','qwen/qwen3.8-27b']);
const positive=x=>Number.isFinite(+x)&&+x>0?+x:0;
const day=(kind,now)=>kind!=='gemini'?new Date(now).toISOString().slice(0,10):pacific.format(now);
const empty=()=>({requests:0,tokens:0,neurons:0,errors:0,rate429:0,unknown:0});
function create(env,getGroqModels){
 const url=String(env.UPSTASH_REDIS_REST_URL||'').replace(/\/+$/,''),token=env.UPSTASH_REDIS_REST_TOKEN;
 const remote=Boolean(url&&token&&!env.AIUSAGE_REMOTE_OFF);
 const id=randomUUID(),key='errday:aiusage:v2';
 const local={},prior={};
 let overrides={};
 try{overrides=JSON.parse(env.NPC_DAILY_LIMITS_JSON||'{}')||{};}catch{}
 let ready=!remote,saved=remote,timer,writing=false,dirty=false,groqLimits=null;
 async function cmd(args){
  const res=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(3500)});
  const j=await res.json();if(res.status!==200||j.error)throw Error('usage store');
  return j.result;
 }
 function merge(k,row){
  if(!row||row.day!==day(k.split(':')[0],Date.now()))return;
  const dest=prior[k]??={...empty(),day:row.day};
  for(const field of Object.keys(empty()))dest[field]+=positive(row[field]);
  if(row.limit&&(!dest.at||row.at>=dest.at)){dest.limit=row.limit;dest.at=row.at;dest.remaining=row.remaining;}
  if(row.legacy)dest.legacy=true;
 }
 // Each process overwrites only its own subtotal. Repeated saves are idempotent.
 async function restore(){
  try{
   const [legacy,all]=await Promise.all([cmd(['GET','errday:aiusage']),cmd(['HGETALL',key])]);
   let old={};try{if(legacy)old=JSON.parse(legacy)||{};}catch{}
   const stale=[];
   for(let i=0;i<all.length;i+=2){
    if(all[i]===id)continue;
    let data;try{data=JSON.parse(all[i+1]);}catch{continue;}
    if(!data?.rows)continue;
    if(data.at<Date.now()-3*86400000){stale.push(all[i]);continue;}
    for(const [k,row] of Object.entries(data.rows))merge(k,row);
   }
   if(stale.length)cmd(['HDEL',key,...stale]).catch(()=>{});
   for(const [kind,p] of [['groq','g'],['gemini','m']]){
    const today=day(kind,Date.now());
    const calls=old[p+'Day']===today?old[p]||{}:{};
    const tokens=old[p+'tDay']===today?old[p+'t']||{}:{};
    for(const model of new Set([...Object.keys(calls),...Object.keys(tokens)])){
     merge(kind+':'+model,{day:today,requests:calls[model],tokens:tokens[model],legacy:true,limit:p==='g'?old.groqLim?.[model]:0,at:1});
    }
   }
   ready=true;
  }catch{for(const k of Object.keys(prior))delete prior[k];setTimeout(restore,30000).unref?.();}
 }
 if(remote)restore();
 function schedule(ms=1000){
  if(!remote)return;
  dirty=true;if(timer||writing)return;
  timer=setTimeout(async()=>{
   timer=null;dirty=false;writing=true;
   try{await cmd(['HSET',key,id,JSON.stringify({at:Date.now(),rows:local})]);saved=true;}
   catch{dirty=true;saved=false;}
   finally{writing=false;if(dirty)schedule(saved?1000:15000);}
  },ms);timer.unref?.();
 }
 function record(kind,model,status,j,hdr){
  const now=Date.now(),today=day(kind,now),k=kind+':'+model;
  if(local[k]?.day!==today)local[k]={...empty(),day:today};
  const row=local[k];
  if(kind==='groq'&&hdr?.get){
   const get=name=>hdr.get('x-ratelimit-'+name);
   const limit=positive(get('limit-requests'));
   if(limit){
    row.limit=limit;row.at=now;
    const left=get('remaining-requests');
    row.remaining=left!=null&&/^\d+$/.test(left)&&+left<=limit?+left:null;
   }
   groqLimits={at:new Date(now).toISOString(),model,limitRequestsDay:get('limit-requests'),remainingRequestsDay:get('remaining-requests'),limitTokensMin:get('limit-tokens'),remainingTokensMin:get('remaining-tokens')};
  }
  if(status>=200&&status<300){
   row.requests++;
   const u=j?.usage;
   const total=kind!=='gemini'?(positive(u?.total_tokens)||positive(u?.prompt_tokens)+positive(u?.completion_tokens)):positive(j?.usageMetadata?.totalTokenCount);
   const cached=kind==='groq'?positive(u?.prompt_tokens_details?.cached_tokens):0;
   if(kind==='cloudflare'){
    const [inRate,outRate]=model==='@cf/qwen/qwen3-30b-a3b-fp8'?[4625,30475]:[9091,27273];
    const output=positive(u?.completion_tokens),input=positive(u?.prompt_tokens)||Math.max(0,total-output);
    row.neurons+=(inRate*input+outRate*output)/1e6;
   }
   if(!total)row.unknown++;
   row.tokens+=Math.max(0,total-cached);
  }else{row.errors++;if(status===429)row.rate429++;}
  schedule();
 }
 function snapshot(){
  const now=Date.now(),days={cloudflare:day('cloudflare',now),groq:day('groq',now),gemini:day('gemini',now)};
  const active=new Set(env.GROQ_API_KEY?getGroqModels().map(m=>'groq:'+m):[]);
  const keys=new Set(active);
  for(const k of [...Object.keys(prior),...Object.keys(local),...Object.keys(overrides)]){
   const kind=k.split(':')[0];
   if(kind==='cloudflare'?!(env.CLOUDFLARE_ACCOUNT_ID&&env.CLOUDFLARE_API_TOKEN):kind==='groq'?!env.GROQ_API_KEY:kind!=='gemini'||!env.GEMINI_API_KEY)continue;
   if(overrides[k]||[local[k],prior[k]].some(r=>r?.day===days[kind]&&(r.requests||r.errors)))keys.add(k);
  }
  const rows=[],calls={},tokens={},rate429={};
  let rq=0,rl=0,tk=0,tl=0;
  for(const k of keys){
   const [kind,model]=k.split(':'),g=kind==='groq',cfg=overrides[k]||{};
   const r={...empty(),kind,model,day:days[kind]};
   for(const part of [prior[k],local[k]]){
    if(!part||part.day!==r.day)continue;
    for(const f of Object.keys(empty()))r[f]+=part[f];
    if(part.limit){r.header=part.limit;r.remaining=part.remaining;r.at=part.at;}
    if(part.legacy)r.legacy=true;
   }
   // Workers AI meters Neurons separately. Never add these tokens to Gemini quotas.
   if(kind==='cloudflare'){
    r.rpd=r.tpd=0;
    rows.push(r);calls[k]=r.requests;tokens[k]=r.tokens;if(r.rate429)rate429[k]=r.rate429;
    continue;
   }
   const knownRpd=positive(r.header)||positive(cfg.rpd)||positive(g?env.GROQ_DAILY_REQUESTS:env.GEMINI_DAILY_LIMIT);
   const defaults=g&&free.has(model)&&(!knownRpd||knownRpd===100);
   r.rpd=knownRpd||(defaults?100:0);
   r.tpd=positive(cfg.tpd)||positive(g?env.GROQ_DAILY_TOKENS:env.GEMINI_DAILY_TOKENS)||(defaults?200000:0);
   if(!r.requests&&!overrides[k]&&!active.has(k)){r.rpd=0;r.tpd=0;}
   r.fallback=defaults&&((!r.header&&!positive(cfg.rpd)&&!positive(env.GROQ_DAILY_REQUESTS))||(!positive(cfg.tpd)&&!positive(env.GROQ_DAILY_TOKENS)));
   rows.push(r);calls[k]=r.requests;tokens[k]=r.tokens;if(r.rate429)rate429[k]=r.rate429;
   if(r.rpd){rq+=r.requests;rl+=r.rpd;}
   if(r.tpd){tk+=r.tokens;tl+=r.tpd;}
  }
  // Approximate pooled capacity in equivalent short exchanges (1000 in, 50 out).
  // Weight each known daily budget by how many such turns it supports.
  let spent=0,capacity=0;
  for(const r of rows){
   if(!r.rpd&&!r.tpd)continue;
   const weight=Math.min(r.rpd||Infinity,r.tpd?r.tpd/1050:Infinity);
   const fraction=Math.max(r.rpd?r.requests/r.rpd:0,r.tpd?r.tokens/r.tpd:0);
   capacity+=weight;spent+=weight*Math.min(1,fraction);
  }
  if(env.NPC_CF_OFF!=='1'&&env.CLOUDFLARE_API_TOKEN?.trim()&&/^[a-f0-9]{32}$/i.test(env.CLOUDFLARE_ACCOUNT_ID?.trim()||'')){
   const neurons=rows.filter(r=>r.kind==='cloudflare').reduce((sum,r)=>sum+r.neurons,0);
   const limit=positive(env.CLOUDFLARE_DAILY_NEURONS)||10000;
   const cfRows=rows.filter(r=>r.kind==='cloudflare'&&r.requests);
   const perTurn=cfRows.length?cfRows.reduce((s,r)=>s+r.requests*(r.model==='@cf/qwen/qwen3-30b-a3b-fp8'?6.14875:10.45465),0)/cfRows.reduce((s,r)=>s+r.requests,0):6.14875;
   capacity+=limit/perTurn;spent+=Math.min(neurons,limit)/perTurn;
  }
  const ratio=capacity?spent/capacity:0;
  const pct=!ready||!capacity||(!spent&&rows.some(r=>r.requests))?null:Math.min(ratio<1?99.9:100,Math.round(ratio*1000)/10);
  return {pct:{pct,tiny:ratio>0&&pct===0,blocked:false},days,rows,calls,tokens,rate429,groqLimits,ready,stored:remote&&saved,
   totals:{requests:rq,rpd:rl,tokens:tk,tpd:tl},partial:rows.some(r=>r.unknown||r.legacy||(r.requests&&!r.rpd&&!r.tpd&&!r.neurons))};
 }
 return {record,snapshot};
}
module.exports={create};
