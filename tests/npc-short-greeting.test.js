'use strict';
const assert=require('node:assert/strict'),npc=require('../npc');
const wait=require('node:timers/promises').setTimeout;
async function run(){
 const players={},said=[],chatHist=[];
 const sim=npc.create({players,chatHist,dirty:new Set(),getClubOpen:()=>false,getRollerOpen:()=>false,
 io:{emit:(evt,p)=>{if(evt==='chat'&&!p.sys)said.push(p);}},
 env:{NPC_TARGET:2,NPC_REPLY_MS:10,AMBIENT_AI_OFF:1}});
 try{
  sim.sync();await wait(1550);
  const [n,other]=sim.debug();
  players[other.id].nick='검은안경';
  players[n.id].nick='은빛안경';
  players.a={nick:'안일릭',cid:'a',pos:n.pos.slice()};
  players.b={nick:'다른손님',cid:'b',pos:n.pos.slice()};
  sim.onChat('a','안경 하이');await wait(120);
  assert.equal(said.length,0);
  sim.onChat('a','은빛안경 하이');await wait(120);
  assert.equal(said.at(-1).nick,'은빛안경');
  for(const text of ['안경 하이','안경님 ㅎㅇ','은빛 안녕하세요 ㅎㅎ','하이 안경','@은빛안경님 하이요']){
   const i=said.length;
   chatHist.push({nick:'안일릭',text,t:Date.now()});
   sim.onChat('a',text);await wait(120);
   assert.equal(said.length,i+1,JSON.stringify({text,said}));
   assert.equal(said.at(-1).nick,'은빛안경');
   assert.match(said.at(-1).text,/안녕|반가|반갑|하이|어서|왔어|오셨/);
  }
  for(const [text,re] of [['안경 몇 살이에요?',/살/],['은빛 직업이 뭐예요?',/일|해요|이에요|예요|중|있어요/],['안경님',/네|저요|부르|응|왜/]]){
   const i=said.length;sim.onChat('a',text);await wait(120);assert.equal(said.length,i+1,text);assert.match(said.at(-1).text,re);
  }
  console.log('short nickname greeting passed');
 }finally{sim.stop();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
