'use strict';
const assert=require('node:assert/strict');
const npc=require('../npc');
for(const t of ['여기 분위기 괜찮네','여기 분위기가 좋네요 ㅎㅎ','오늘 여기 분위기 괜찮음 ㅋㅋ'])assert(npc.stockLine(t),t);
for(const t of ['분위기 좋은 노래 추천해요','오늘은 괜찮아요','저번에 온 곳이 더 좋아요'])assert(!npc.stockLine(t));
for(const zone of ['club','pocha','roller']){
 const b=npc.createBuiltin(),seen=new Set(),now=Date.now();
 for(let i=0;i<60;i++){
  const line=b.proactive({kind:i<30?'init':'quiet',zone,userNick:'손님',now:now+i*1000});
  if(!line)continue;
  assert(!seen.has(line),line);seen.add(line);
  assert(!npc.stockLine(line)&&line.length<=20&&!/[.,]/.test(line));
 }
 assert(seen.size>=8);
 assert(b.proactive({kind:'init',zone,userNick:'손님',now:now+31*60000}));
}
for(const f of [npc.firstTargetMs,npc.secondGapMs,npc.groupGapMs]){
 for(let i=0;i<100;i++)assert(f(3,{})<f(15,{}));
}
const cf=require('../npc-usage').create({CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'test'},()=>[]);
assert.equal(cf.snapshot().pct.pct,0);
cf.record('cloudflare','@cf/google/gemma-4-26b-a4b-it',200,{usage:{prompt_tokens:100000,completion_tokens:5000,total_tokens:105000}});
assert.equal(cf.snapshot().pct.pct,10.5);
console.log('chat variety, pacing and usage checks passed');
const fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const box={};let tick,pct=23.45;
const ctx={document:{getElementById:()=>box,addEventListener(){}},adminToken:'admin',socket:{emit:(k,t,cb)=>{
 assert.equal(k,'npcDebug');cb({ok:true,aiUsage:{ready:true,pct:{pct}}});
}},setInterval(f){tick=f;},setTimeout:f=>f()};
vm.runInNewContext(js.slice(js.lastIndexOf('(function(){')),ctx);
assert.equal(box.textContent,'AI 일일 사용량 약 23%');
pct=.1;tick();assert.equal(box.textContent,'AI 일일 사용량 1% 미만');
pct=null;tick();assert.equal(box.textContent,'AI 일일 사용량 집계 불가');
ctx.adminToken='';tick();assert.equal(box.textContent,'');
for(const t of npc.threads){
 assert(npc.validScene(t));
 if(t.next)assert(npc.validScene({...t,lines:t.next}));
}
async function scenes(){
 const a={zone:'club',act:'dance',identity:npc.REGULARS[0]},b={...a,act:'sit',identity:npc.REGULARS[1]};
 let count=0;
 const now=Date.now();
 const w=npc.createSceneWriter({GROQ_API_KEY:'test'},{llm:async(sys,user,signal,tier,pair,limit)=>{
  count++;assert.equal(limit,1);assert.equal(tier,'light');assert.match(user,/춤추는 중/);assert.match(user,/앉아/);
  return count===1?'춤추니까 좀 덥네요|전 앉아서 쉬는 중이에요':'여기 분위기 좋네요|그러게요';
 }});
 const run=at=>w.write(a,b,{count:0},'거짓말',at);
 assert.equal((await run(now)).lines.length,2);
 assert.equal(await run(now),null);assert.equal(count,1);
 assert.equal(await run(now+7200000),null);assert.equal(count,2);
 console.log('usage label and NPC scene checks passed');
}
scenes().catch(e=>{console.error(e);process.exitCode=1;});
const example='그거 랩 파트 중독성 장난 아니죠';
for(const pace of [.91,1,1.09]){
 for(let i=0;i<100;i++){
  const len=example.length;
  const ms=npc.firstTargetMs(len,{},pace);assert(ms>=14000&&ms<=15700);
  assert.equal(npc.replyWait(len,15000,{},pace),2280);
  const gap=npc.secondGapMs(len,{},pace);assert(gap>=10800&&gap<=13500);
  const group=npc.groupGapMs(len,{},pace);assert(group>=10800&&group<=13500);
 }
}

for(const fn of [npc.firstTargetMs,npc.secondGapMs,npc.groupGapMs]){
 for(const len of [1,2,5,10,15,20]){
  for(const pace of [.91,1,1.09])assert(fn(len,{},pace)>=4500+350*len);
 }
}

for(const pace of [.91,1,1.09]){
 for(const len of [1,5,10,15,20]){
  for(const elapsed of [0,350,1300,4500,9000,16000]){
   assert(elapsed+npc.replyWait(len,elapsed,{},pace)>=5000+500*len);
  }
 }
}
