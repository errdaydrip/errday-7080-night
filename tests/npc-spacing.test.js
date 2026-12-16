'use strict';
const assert=require('node:assert/strict'),{mock}=require('node:test'),npc=require('../npc');
mock.timers.enable({apis:['Date','setTimeout'],now:Date.parse('2026-12-16T10:00:00Z')});
async function advance(ms){
 for(let i=0;i<ms;i+=25){mock.timers.tick(Math.min(25,ms-i));await new Promise(r=>setImmediate(r));}
}
async function run(){
 const players={},said=[];
 const sim=npc.create({players,chatHist:[],dirty:new Set(),getClubOpen:()=>false,getRollerOpen:()=>false,
 io:{emit:(evt,p)=>{if(evt==='chat'&&!p.sys)said.push(p);}},
 env:{RENDER_SERVICE_ID:'test',NPC_TARGET:1,NPC_REPLY_MS:10,NPC_LINE_GAP_MS:10,AMBIENT_AI_OFF:1}});
 try{
  sim.sync();await advance(1000);
  const [n]=sim.debug();
  for(const id of ['가나','다라'])players[id]={nick:id,cid:id,pos:n.pos.slice()};
  const start=Date.now();
  sim.onChat('가나',n.nick+'님 오늘 날짜랑 시간 알려주세요');
  await advance(5000);
  assert.equal(said.length,0);
  const interrupt=Date.now();
  sim.onChat('다라','가나님 오셨어요?');
  await advance(10475);assert.equal(said.length,0);await advance(525);
  assert.equal(said.length,1);
  const first=said[0];
  assert.ok(first.t-interrupt>=5000+first.text.length*500);
  await advance(12000);
  assert.equal(said.length,2);
  assert.ok(said[1].t-first.t>=4500+said[1].text.length*350);
 }finally{sim.stop();mock.timers.reset();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
