'use strict';
const assert=require('node:assert/strict'),npc=require('../npc');
const wait=require('node:timers/promises').setTimeout;
async function run(){
 const players={},said=[],chatHist=[];
 let live=false;
 const sim=npc.create({players,chatHist,dirty:new Set(),getLive:()=>live,getClubOpen:()=>false,getRollerOpen:()=>false,
 io:{emit:(evt,p)=>{if(evt==='chat'&&!p.sys)said.push(p.text);}},
 env:{NPC_TARGET:1,NPC_REPLY_MS:10,AMBIENT_AI_OFF:1}});
 try{
  sim.sync();await wait(300);
  const [n]=sim.debug();
  players.a={nick:'가나',cid:'a',pos:n.pos.slice()};
  const ask=async(text,expect)=>{
   const i=said.length;
   chatHist.push({nick:'가나',text,t:Date.now()});
   sim.onChat('a',text);await wait(120);
   assert.equal(said.length,i+1,JSON.stringify({text,said}));
   assert.match(said.at(-1),expect);
  };
  await ask('얼님 오늘 라이브 해요?',/보통|평소|대개/);
  assert.match(said[0],/9시쯤/);
  await ask('오늘 확실해요?',/모르/);
  players.b={nick:'얼데이',cid:'b',pos:n.pos.slice()};
  await ask('얼데이님이 누구예요?',/주인장/);
  await ask('얼데이 방송 보통 몇 시에 해요?',/9시쯤/);
  await ask('지금은?',/안 떠/);
  live=true;
  await ask('얼님 오늘 라이브 해요?',/지금 라이브 중/);
  await ask('내일은?',/모르/);
  const prompt=history=>npc.createAI({}).buildPrompt({npc:n.nick,text:'그분이요?',userNick:'가나',history,direct:[{role:'user',text:'안녕하세요'}]});
  const x=prompt([{nick:'나나',text:'얼님이 어제 그러셨잖아'}]);
  assert.match(x.sys,/주인장 얼데이/);
  assert.match(x.user,/얼님이 어제/);
  assert.doesNotMatch(prompt([{nick:'얼데이',text:'안녕하세요'}]).sys,/주인장 얼데이/);
  console.log('owner references and live schedule passed');
 }finally{sim.stop();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
