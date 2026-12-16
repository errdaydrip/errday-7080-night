'use strict';
const assert=require('node:assert/strict'),{mock}=require('node:test'),npc=require('../npc');
const old=Math.random;let seed=174;Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:Date.parse('2026-12-16T10:00:00Z')});
const players={u:{nick:'시험손님',cid:'u',pos:[10,0,41],rot:0,rollerSkates:true}};
const sim=npc.create({players,dirty:new Set(),chatHist:[],io:{emit(){}},env:{NPC_TARGET:5,NPC_TRAIN_FIRST_MIN_MS:1e7,NPC_TRAIN_FIRST_MAX_MS:1e7,NPC_CHURN_MS:1e7,NPC_INIT_MS:1e7,NPC_BANTER_MS:1e7,AMBIENT_AI_OFF:1}});
function advance(s){for(let i=0;i<s*20;i++)mock.timers.tick(50);}
try{
 for(const text of ['모두 해산','이제 끝','각자 할거해','다들 각자 할 일 하세요','기차 그만','이제 각자 알아서 놀아요'])assert(npc.isTrainDismissal(text),text);
 for(const text of ['해산하지 마','기차놀이 끝내지 마','모두 해산하면 다시 모이자','끝나면 뭐 해요'])assert(!npc.isTrainDismissal(text),text);
 sim.sync();advance(20);assert(sim.debug().length>=3);
 for(const phrase of ['모두 해산','이제 끝','각자 할거해']){
  players.u.pos=[10,0,41];sim.onChat('u','뒤로 붙어');assert(sim.isUserTrainLeader('u'));
  advance(65);assert(sim.isUserTrainLeader('u'));
  assert(sim.debug().some(n=>n.act==='train'));
  if(phrase==='모두 해산'){
   // More than the old 3-minute inactivity timeout, including repeated moving jumps.
   for(let i=0;i<30;i++){players.u.pos=[10+Math.sin(i/3),i%2?.8:0,41];advance(.2);}
   players.u.pos=[10,0,41];advance(200);assert(sim.isUserTrainLeader('u'),'leader inactivity must not dismiss the group');
  }
  sim.onChat('u',phrase);assert(!sim.isUserTrainLeader('u'),phrase);
  advance(3);assert(!sim.debug().some(n=>n.act==='train'),phrase);
 }
 sim.onChat('u','뒤로 붙어');assert(sim.isUserTrainLeader('u'));
 assert.equal(sim.stopUserTrain('stranger'),false);assert(sim.stopUserTrain('u'));assert(!sim.isUserTrainLeader('u'));
 console.log('NPC leader persistence, three Korean dismissals, button release and ownership passed');
}finally{sim.stop();mock.timers.reset();Math.random=old;}
