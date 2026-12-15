'use strict';
const assert=require('node:assert/strict');
const wait=require('node:timers/promises').setTimeout;
const npc=require('../npc');
async function run(){
 const oldFetch=global.fetch,lines=[];let count=0;
 const players={u:{nick:'테스트손님',cid:'test',pos:[0,0,20]}};
 global.fetch=async(url,options)=>{
  count++;
  const user=JSON.parse(options.body).messages.at(-1).content;
  assert(!user.includes('테스트손님'));
  return Response.json({choices:[{message:{content:'매운 거 잘 드세요?|물부터 챙겨야 해요|그럼 순한 맛 어때요?'}}],usage:{total_tokens:150}});
 };
 const sim=npc.create({io:{emit:(event,p)=>{if(event==='chat'&&!p.sys)lines.push(p.text);}},players,dirty:new Set(),
  getRollerOpen:()=>false,getClubOpen:()=>false,
  env:{NPC_TARGET:2,NPC_BANTER_MS:10,NPC_REPLY_MS:10,CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'test'}});
 try{
  sim.sync();await wait(1600);
  assert.equal(sim.debug().length,2);
  for(const n of sim.debug())players[n.id].pos=[1,0,20];
  sim.sync();await wait(35);sim.sync();await wait(70);
  assert.equal(count,1);assert.deepEqual(lines,['매운 거 잘 드세요?']);
  players.u.gone=true;
  await wait(290);
  assert.equal(lines.length,1);
  console.log('nearby dialogue and cancellation passed');
 }finally{sim.stop();global.fetch=oldFetch;}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
