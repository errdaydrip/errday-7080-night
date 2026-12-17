'use strict';
const assert=require('node:assert/strict'),{mock}=require('node:test'),N=require('../npc'),ROLLER=require('../public/roller');
const old=Math.random;let seed=934;Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:Date.parse('2026-12-17T08:00:00Z')});
const players={u:{nick:'테스트손님',cid:'u',pos:[10,0,41],rot:0,rollerSkates:true},h:{nick:'사람손님',cid:'h',pos:[0,0,5]}};
let clubOpen=true;
const sim=N.create({players,dirty:new Set(),io:{emit(){},to(){return this;}},getClubOpen:()=>clubOpen,chatHist:[],env:{NPC_TARGET:10,NPC_SPEED:4,NPC_TRAIN_FIRST_MIN_MS:1e7,NPC_TRAIN_FIRST_MAX_MS:1e7,NPC_CHURN_MS:1e7,NPC_INIT_MS:1e7,NPC_BANTER_MS:1e7,NPC_QUIET_MS:1e7,NPC_ROBOT_STAY_MS:1e7,AMBIENT_AI_OFF:1,NPC_REPLY_MS:1}});
function advance(s){for(let i=0;i<s*20;i++)mock.timers.tick(50);}
const robot=()=>sim.debug().find(n=>n.nick==='얼봇');
const active=()=>sim.debug().filter(n=>n.cmd==='come');
function ask(text){sim.onChat('u',text);}
try{
 for(const [text,zone,kind] of [['포차로 와','pocha',null],['롤라장으로 와라','roller',null],['나이트로 와봐','club',null],['댄스 플로어로 와주세요','club','floor'],['롤라장 입구로 와','roller','entrance'],['와라',null,null],['와봐',null,null],['모두 해산',null,null],['빨리 와',null,null],['여기로 모여라',null,null],['나한테 와',null,null]]){
  if(text==='모두 해산'){assert.equal(N.summonRequest(text),null);continue;}
  assert.deepEqual(N.summonRequest(text),{zone,kind},text);
 }
 for(const text of ['와','와 ㅋㅋ','어서 와','왜 안 와?','포차로 왔어','맥주 가져와','따라와','오지마','포차 와도 돼?','와봐라고 했어','포차에 사람이 있어'])assert.equal(N.summonRequest(text),null,text);
 sim.sync();advance(30);assert.equal(sim.debug().length,10);
 ask('뒤로 붙어');assert(sim.isUserTrainLeader('u'));advance(75);
 assert.equal(robot().zone,'roller',JSON.stringify(robot()));assert(robot().skates);
 clubOpen=false;ask('모두 해산');assert(!sim.isUserTrainLeader('u'));advance(22);
 assert.equal(robot().zone,'pocha','robot should leave rink even with club closed: '+JSON.stringify(robot()));assert(!robot().skates);
 assert(!ROLLER.inside(robot().pos[0],robot().pos[2]));
 clubOpen=true;
 ask('포차로 와라');assert(active().length>=7,'group command should immediately schedule 70%: '+JSON.stringify(active()));advance(17);
 assert(sim.debug().filter(n=>n.zone==='pocha'&&n.cmd==='come').length>=7,'group arrives at named zone despite caller being in rink');
 ask('롤라장으로 와봐');assert(active().length>=7);advance(20);
 assert(sim.debug().filter(n=>n.zone==='roller'&&n.cmd==='come').length>=7,'retarget prior group: '+JSON.stringify(sim.debug()));
 ask('각자 할거해');advance(18);
 assert.equal(robot().zone==='roller',false,'robot must exit when dismissed outside active train');
 const n=sim.debug().find(x=>x.nick!=='얼봇');
 ask(n.nick+' 나이트로 와');assert.equal(sim.debug().find(x=>x.id===n.id).cmd,'come');
 advance(20);assert.equal(sim.debug().find(x=>x.id===n.id).zone,'club');
 ask('모두 해산');advance(1);
 const before=active().length;ask('사람손님 포차로 와');assert.equal(active().length,before,'human-specific call must not send other NPCs');
 players.u.pos=[10,0,41];players.u.rollerSkates=true;
 ask('뒤로 붙어');assert(sim.isUserTrainLeader('u'));advance(1);
 ask('모두 해산');advance(25);
 assert.notEqual(robot().zone,'roller','robot must finish safe doorway transition and exit after early dismissal');
 console.log('PASS summon parsing, 70% group, retarget, explicit destination, single NPC, robot train exit and no fake group reaction for human calls');
}finally{sim.stop();mock.timers.reset();Math.random=old;}
