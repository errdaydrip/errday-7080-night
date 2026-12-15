'use strict';
const assert=require('node:assert/strict'),npc=require('../npc');
async function main(){
 const env={CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'mock',GROQ_API_KEY:'mock',GEMINI_API_KEY:'mock',NPC_AI_TIMEOUT_MS:900};
 const logs=[],events=[];
 let mode='timeout';
 const original=global.fetch;
 global.fetch=async(url,options)=>{
  if(url.endsWith('/models'))return Response.json({data:['openai/gpt-oss-120b','openai/gpt-oss-20b','qwen/qwen3.8-27b'].map(id=>({id}))});
  const provider=url.includes('cloudflare.com')?'cf':url.includes('groq.com')?'groq':'gemini';
  events.push([provider,options.body]);
  if(mode==='timeout'&&provider==='cf')return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('timeout','AbortError')),{once:true}));
  if(mode==='timeout'&&provider==='groq')return Response.json({error:{message:'do not log this'}},{status:429});
  const content=mode==='mixed'&&provider!=='gemini'?'오늘도 こんにちは':mode==='bad'?'漢字 들어감':'어서 오세요';
  return Response.json(provider==='gemini'?{candidates:[{content:{parts:[{text:content}]}}]}:{choices:[{message:{content},finish_reason:'stop'}]});
 };
 try{
  const init=()=>npc.createAI(env,x=>logs.push(x));
  const ask=api=>api.llm('메일 test@example.invalid','연락처 010-0000-0000',undefined,'light');
  for(mode of ['timeout','mixed','bad']){
   events.length=0;
   assert.equal(await ask(init()),mode==='bad'?null:'어서 오세요');
   assert.deepEqual(events.map(e=>e[0]),['cf','groq','gemini']);
   for(const [,body] of events)assert.doesNotMatch(body,/example\.invalid|010-0000/);
  }
  mode='ok';events.length=0;
  const api=init();
  assert.equal(await ask(api),'어서 오세요');assert.equal(events.length,1);
  for(const name of ['cloudflare','groq','gemini'])assert(await api.checkProvider(name));
  assert(await api.checkProvider('groq','smart'));
  assert.equal(logs.filter(x=>x.includes('npc-ai check')&&x.includes(' ok ')).length,4);
  assert.doesNotMatch(logs.join(' '),/어서 오세요|do not log this|mock/);
  console.log('provider chain, Korean validation, redaction and health probes passed');
 }finally{global.fetch=original;}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
