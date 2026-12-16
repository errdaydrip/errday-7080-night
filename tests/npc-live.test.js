'use strict';
const assert=require('node:assert/strict');
const wait=require('node:timers/promises').setTimeout;
const npc=require('../npc');
async function run(){
 const oldFetch=global.fetch,lines=[];let count=0,live=false;
 const players={u:{nick:'테스트손님',cid:'test',pos:[0,0,20]}};
 global.fetch=async(url,options)=>{
  count++;
  const user=JSON.parse(options.body).messages.at(-1).content;
  assert(!user.includes('테스트손님'));
  return Response.json({choices:[{message:{content:'매운 거 잘 드세요?|물부터 챙겨야 해요|그럼 순한 맛 어때요?'}}],usage:{total_tokens:150}});
 };
 const sim=npc.create({io:{emit:(event,p)=>{if(event==='chat'&&!p.sys)lines.push(p.text);}},players,dirty:new Set(),
  getLive:()=>live,getRollerOpen:()=>false,getClubOpen:()=>false,
  env:{NPC_TARGET:2,NPC_BANTER_MS:400,NPC_INIT_MS:100000,NPC_REPLY_MS:10,CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'test'}});
 try{
  sim.sync();await wait(1600);
  assert.equal(sim.debug().length,2);
  for(const n of sim.debug())players[n.id].pos=[1,0,20];
  live=true;sim.sync();await wait(600);sim.sync();
  assert.equal(count,0);
  await wait(650);sim.sync();await wait(400);
  assert.equal(count,1);
  assert.deepEqual(lines,['매운 거 잘 드세요?','물부터 챙겨야 해요']);
  live=false;sim.sync();await wait(500);sim.sync();await wait(70);
  assert.ok(lines.length>2,JSON.stringify(lines));
  console.log('live banter delay, two-line cap and reset passed');
 }finally{sim.stop();global.fetch=oldFetch;}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
