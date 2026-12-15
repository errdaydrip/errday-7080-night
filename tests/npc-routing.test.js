'use strict';
const assert=require('node:assert/strict');
const npc=require('../npc');
async function run(){
 const original=global.fetch;
 const env={GROQ_API_KEY:'mock',GEMINI_API_KEY:'mock',CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'mock'};
 const calls=[],models=['openai/gpt-oss-120b','openai/gpt-oss-20b'];
 let mode='overload',unblock;
 const ok=()=>Response.json({choices:[{message:{content:'어서 오세요'}}]});
 global.fetch=async(url,opt)=>{
  if(url.endsWith('/models'))return Response.json({data:models.map(id=>({id}))});
  const name=url.includes('groq.com')?'groq':url.includes('cloudflare.com')?'cf':'gemini';
  if(url.includes('?pageSize='))return Response.json({models:[{name:'models/gemini-test-flash'}]});
  const model=JSON.parse(opt.body).model||url.split('/models/')[1].split(':')[0];
  calls.push({name,model});
  if(mode==='context'||mode==='wrong'){
   assert.equal(name,'cf');
   assert.match(opt.body,/포차에서 만나요/);assert.match(opt.body,/롤라장에서 봐요/);
   return Response.json({choices:[{message:{content:mode==='context'?'롤라장이요':'포차요'}}]});
  }
  if(mode==='race'){
   await new Promise(r=>setTimeout(r,name==='groq'?50:name==='gemini'?20:1));
   const text=name==='cf'?'포차예요':'롤라장이에요';
   return name==='gemini'?Response.json({candidates:[{content:{parts:[{text}]}}]}):Response.json({choices:[{message:{content:text}}]});
  }
  if(mode==='hold'&&name==='groq')await new Promise(resolve=>unblock=resolve);
  if(mode==='gone'&&name==='cf'&&model.includes('gemma'))return Response.json({},{status:404});
  if(mode==='discover'&&model!=='gemini-test-flash')return Response.json({},{status:404});
  if(mode==='overload'&&name!=='cf')return Response.json({},{status:429,headers:{'retry-after':new Date(Date.now()+60000).toUTCString()}});
  if(mode==='offline'&&name==='groq')throw Error('mock');
  return name==='gemini'?Response.json({candidates:[{content:{parts:[{text:'어서 오세요'}]}}]}):ok();
 };
 const ask=(a,pair)=>a.llm('테스트','안녕하세요',undefined,'smart',pair);
 try{
  const a=npc.createAI(env);
  assert(await ask(a,'a'));assert.deepEqual(calls.map(x=>x.name),['groq','gemini','cf']);
  calls.length=0;assert(await ask(a,'a'));assert.deepEqual(calls.map(x=>x.name),['cf']);
  calls.length=0;mode='gone';
  const b=npc.createAI({...env,GROQ_API_KEY:'',GEMINI_API_KEY:''});
  assert(await ask(b));assert(await ask(b));assert.match(calls[1].model,/qwen/);
  calls.length=0;mode='discover';
  const c=npc.createAI({GEMINI_API_KEY:'mock'});
  assert(await ask(c));assert(await ask(c));assert.equal(calls.length,4);assert.equal(calls.at(-1).model,'gemini-test-flash');
  calls.length=0;mode='offline';
  const d=npc.createAI(env);
  assert(await ask(d));assert(await ask(d));assert.deepEqual(calls.map(x=>x.name),['groq','gemini','gemini']);
  calls.length=0;mode='hold';
  const e=npc.createAI(env);
  const first=ask(e);assert(await ask(e));unblock();assert(await first);
  assert.deepEqual(calls.map(x=>x.name),['groq','gemini']);
  calls.length=0;mode='context';
  assert.equal(await e.checkCloudflareContext(),true);
  mode='wrong';assert.equal(await e.checkCloudflareContext(),false);
  assert.deepEqual(calls.map(x=>x.name),['cf','cf']);
  mode='context';
  assert(await e.checkContext('cloudflare','@cf/qwen/qwen3.8-27b'));
  assert.match(calls.at(-1).model,/qwen/);
  mode='race';const f=npc.createAI(env);
  await Promise.all(['cloudflare','gemini','groq'].map(name=>f.checkContext(name)));
  calls.length=0;assert(await f.llm('test','안녕',undefined,'light'));
  assert.deepEqual(calls,[{name:'gemini',model:'gemini-flash-lite-latest'}]);
  console.log('provider load balancing, model discovery, rate limits and recovery passed');
 }finally{global.fetch=original;}
}
run().catch(err=>{console.error(err);process.exitCode=1;});
