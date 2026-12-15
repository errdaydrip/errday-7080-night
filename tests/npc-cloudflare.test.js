'use strict';
const assert=require('node:assert/strict'),npc=require('../npc');
async function main(){
 const env={CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'mock-secret',GEMINI_DAILY_LIMIT:300};
 assert.equal(npc.aiMode({...env,CLOUDFLARE_ACCOUNT_ID:'bad'}),'builtin');
 const seen=[],logs=[];
 let status=200;
 global.fetch=async(url,opts)=>{
  const cf=url.startsWith('https://api.cloudflare.com/');
  if(url.endsWith('/models'))return Response.json({data:[{id:'openai/gpt-oss-20b'}]});
  seen.push(cf?'cf':'groq');
  if(cf){
   assert.equal(opts.headers.Authorization,'Bearer mock-secret');
   assert(!opts.body.includes('mock-secret'));
   assert.equal(JSON.parse(opts.body).model,'@cf/google/gemma-4-26b-a4b-it');
   if(status!==200)return Response.json({error:'mock-secret'},{status});
  }
  return Response.json({choices:[{message:{content:'반가워요 ㅋㅋ'},finish_reason:'stop'}],usage:{total_tokens:123}});
 };
 const a=npc.createAI(env,x=>logs.push(x));
 assert.deepEqual(await a.reply({tier:'light',npc:'통기타',text:'안녕하세요',userNick:'손님'}),['반가워요 ㅋㅋ']);
 assert.equal(a.status().cfStatus,'ok');
 const row=a.usage().rows.find(x=>x.kind==='cloudflare');
 assert.equal(row.tokens,123);assert.equal(row.rpd,0);
 for(status of [401,403,429,500]){
  seen.length=0;
  const b=npc.createAI({...env,GROQ_API_KEY:'fake'},x=>logs.push(x));
  for(let i=0;i<2;i++)assert(await b.llm('test','안녕',undefined,'light'));
  assert.deepEqual(seen,['cf','groq','groq']);
 }
 assert(!logs.join('').includes('mock-secret'));
 console.log('Cloudflare mock checks passed');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
