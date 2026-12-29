'use strict';
const assert=require('node:assert/strict'),npc=require('../npc');
const {mock}=require('node:test');
mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:Date.parse('2026-12-29T03:00:00Z')});
const advance=ms=>{for(let i=0;i<ms;i+=500)mock.timers.tick(Math.min(500,ms-i));};
function mk(section,target){
 const players={};const exits=[];
 const pos=section==='ski'?[-500,0,200]:section==='sea'?[150,0,0]:[0,0,20];
 const sim=npc.create({section,players,dirty:new Set(),chatHist:[],getClubOpen:()=>true,getRollerOpen:()=>true,
  io:{emit:(e,p)=>{if(e==='leave')exits.push(p);}},env:{NPC_TARGET:target,AMBIENT_AI_OFF:1,NPC_CROWD_DELAY_MS:10000,NPC_CHURN_MS:1e9}});
 sim.restore({enabled:true,target,v8:true});
 return {players,sim,exits,pos,setPeople(n,gone){for(const k of Object.keys(players))if(!players[k].isNpc)delete players[k];for(let i=0;i<n;i++)players['u'+i]={nick:'사람'+i,cid:'u'+i,pos:pos.slice(),gone:gone&&i===n-1?Date.now():undefined};}};
}
try{
 for(const sec of [undefined,'sea','ski']){
  const m=mk(sec,8);m.sim.sync();advance(15000);
  const base=m.sim.status().activeCount;console.log(sec||'night','base',base);
  assert.equal(base,8);
  m.setPeople(3);advance(30000);assert.equal(m.sim.status().activeCount,8,sec+' 3명 유지');
  m.setPeople(4);advance(4000);assert.equal(m.sim.status().activeCount,8,sec+' 지연 중 유지');
  advance(20000);console.log(sec||'night','4명',m.sim.status().activeCount);assert.equal(m.sim.status().activeCount,7);
  m.setPeople(6);advance(24000);console.log(sec||'night','6명',m.sim.status().activeCount);assert.equal(m.sim.status().activeCount,5);
  // 잠깐 끊김: 인원이 잠깐 줄었다 돌아오면 변화 없음
  m.setPeople(3);advance(4000);m.setPeople(6);advance(24000);assert.equal(m.sim.status().activeCount,5,sec+' 잠깐 변화 무시');
  m.setPeople(0);advance(24000);console.log(sec||'night','0명',m.sim.status().activeCount);assert.equal(m.sim.status().activeCount,8);
  // 재접속 유예 중인 사람도 셈
  m.setPeople(4,true);advance(24000);assert.equal(m.sim.status().activeCount,7,sec+' 유예 중 포함');
  m.sim.setConfig({enabled:false});assert.equal(m.sim.status().activeCount,0);
  m.sim.stop();
 }
 // 저장값 보정
 const r=(s,sec)=>{const sim=npc.create({section:sec,players:{},dirty:new Set(),chatHist:[],io:{emit(){}},env:{AMBIENT_AI_OFF:1}});sim.restore(s);const t=sim.settings();sim.stop();return t;};
 console.log('restore 10 ->',r({enabled:true,target:10,v8:true}).target,' 5 ->',r({enabled:true,target:5,v8:true}).target,' 0 ->',r({enabled:true,target:0,v8:true}).target,' 10 v68 ->',r({enabled:true,target:10,v8:true,v68:true}).target,' ski6 ->',r({enabled:true,target:6,v8:true},'ski').target);
 assert.equal(r({enabled:true,target:10,v8:true}).target,7);assert.equal(r({enabled:true,target:5,v8:true}).target,7);assert.equal(r({enabled:true,target:0,v8:true}).target,0);assert.equal(r({enabled:true,target:10,v8:true,v68:true}).target,10);
 console.log('crowd check passed');
}finally{mock.timers.reset();}
