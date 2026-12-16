'use strict';
const assert=require('node:assert/strict'),{mock}=require('node:test'),npc=require('../npc');
mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:Date.parse('2026-12-16T10:00:00Z')});
const old=Math.random;let seed=12;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
function run(total){
 const players={u:{nick:'시험손님',cid:'tester',pos:[0,0,-3]}};
 let club=true,rink=true;
 const sim=npc.create({players,dirty:new Set(),chatHist:[],io:{emit(){}},getClubOpen:()=>club,getRollerOpen:()=>rink,
 env:{NPC_TARGET:total,NPC_SPEED:2,NPC_TRAIN_FIRST_MIN_MS:1e7,NPC_TRAIN_FIRST_MAX_MS:1e7,NPC_CHURN_MS:1e7,NPC_INIT_MS:1e7,NPC_BANTER_MS:1e7,AMBIENT_AI_OFF:1}});
 function advance(sec){for(let i=0;i<sec*20;i++){mock.timers.tick(50);if(i%40===0)sim.sync();}}
 const counts=()=>['club','pocha','roller'].map(z=>sim.debug().filter(n=>n.zone===z).length);
 try{
  sim.sync();advance(55);
  const expected=total===9?[3,3,3]:[4,3,3];
  assert.deepEqual(counts(),expected);
  sim.onChat('u','모이지 마');assert(!sim.debug().some(n=>n.cmd==='come'));
  sim.onChat('u',total===9?'모여라!':'다들 이쪽으로 와 주세요');
  const selected=sim.debug().filter(n=>n.cmd==='come');
  assert.equal(selected.length,Math.round(total*.7));
  const reached=new Set();
  for(let j=0;j<100;j++){
   advance(1);for(const n of sim.debug())if(n.act==='hang'&&n.with==='u'&&n.zone==='club')reached.add(n.id);
  }
  assert.equal(reached.size,selected.length);
  advance(160);assert.deepEqual(counts(),expected);
  club=false;advance(130);assert.equal(counts()[0],0);
  club=true;advance(180);assert.deepEqual(counts(),expected);
 }finally{sim.stop();}
}
try{run(9);run(10);console.log('balanced occupancy and 70% gathering passed');}
finally{Math.random=old;mock.timers.reset();}
