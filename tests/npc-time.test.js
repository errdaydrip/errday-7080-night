'use strict';
const n=require('../npc'), assert=require('node:assert/strict');
const wait=require('node:timers/promises').setTimeout;
const now=Date.parse('2026-12-31T15:00:00Z');
const k=n.kstInfo(now);
const ans=(t,last)=>n.dateAnswer(n.dateQuestion(t,last),k,'formal');
assert.match(ans('지금이 몇 시인지 알아?'),/오전 12시 0분/);
assert.match(ans('오늘 날짜가 어떻게 돼?'),/2027년 1월 1일/);
assert.match(ans('어제 며칠이었어?'),/2026년 12월 31일/);
assert.match(ans('내일은?','dow'),/토요일/);
assert.match(ans('오늘 며칠 무슨요일'),/1월 1일 금요일/);
assert.match(ans('내일 주말이야?'),/주말/);
assert.match(ans('모레 날짜 좀'),/1월 3일/);
assert.match(ans('오늘 날짜랑 시간'),/금요일\n오전 12시/);
assert.equal(n.kstInfo(now-1).dowName,'목요일');
assert.equal(n.kstInfo(now+43200000).clock,'오후 12시 0분');
for(const q of ['오늘 몇 시에 만날까','몇 시간 걸려','몇년생이야','며칠 전에 갔어','내일 몇 시에 시작해요?','무슨 요일에 쉴까'])assert.equal(n.dateQuestion(q),null,q);
async function run(){
 const players={},chatHist=[],said=[];
 const sim=n.create({players,dirty:new Set(),chatHist,io:{emit:(evt,p)=>{if(evt==='chat'&&!p.sys)said.push(p.text);}},env:{NPC_TARGET:1,NPC_REPLY_MS:10,AMBIENT_AI_OFF:1}});
 try{
  sim.sync();await wait(230);const [npc]=sim.debug();
  for(const id of ['가나','다라'])players[id]={nick:id,cid:id,pos:npc.pos.slice()};
  const say=async(id,t)=>{sim.onChat(id,t);await wait(125);};
  await say('다라','가나님 오셨어요?');
  await say('가나','오늘 무슨 요일?');
  assert.match(said.at(-1),new RegExp(n.kstInfo().dowName));
  await say('가나','그럼 내일은?');
  assert.match(said.at(-1),new RegExp(n.kstInfo().tomorrowName));
  const count=said.length;
  await say('다라',npc.nick+'님 오늘 무슨 요일이에요?');
  assert.equal(said.length,count+1);
  await say('가나',npc.nick+'님 뭐해요?');
  assert.equal(said.length,count+2);
  console.log('KST midnight, calendar follow-ups, repeat questions and direct fallback passed');
 }finally{sim.stop();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
