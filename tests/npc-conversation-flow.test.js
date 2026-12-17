'use strict';
const assert=require('node:assert/strict'),{mock}=require('node:test'),npc=require('../npc');
const when=Date.parse('2026-12-16T10:00:00Z');
mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:when});
let seed=67;const oldRandom=Math.random,oldFetch=global.fetch;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
async function advance(ms){for(let i=0;i<ms;i+=50){mock.timers.tick(Math.min(50,ms-i));await new Promise(r=>setImmediate(r));}}
function make(size,fast){
 const players={},chatHist=[],said=[];
 const sim=npc.create({players,chatHist,dirty:new Set(),getClubOpen:()=>false,getRollerOpen:()=>false,
  io:{emit:(e,p)=>{if(e==='chat'&&!p.sys)said.push({...p,pos:players[p.id]?.pos.slice()});}},
  env:{NPC_TARGET:size,NPC_REPLY_MS:fast?10:undefined,GROQ_API_KEY:'test',AMBIENT_AI_OFF:1,NPC_INIT_MS:1e7,NPC_BANTER_MS:1e7,NPC_CHURN_MS:1e7}});
 const say=(uid,text)=>{chatHist.push({nick:players[uid].nick,text,t:Date.now()});sim.onChat(uid,text);};
 return {sim,players,chatHist,said,say};
}
async function run(){
 for(const [name,line] of [['호떡','호떡 굽는 중이에요'],['카세트테이프','카세트 돌리는 중요'],['삐삐세대','삐삐가 울렸네요'],['군고구마','고구마 굽고 있어요']]){
  assert(npc.nicknameGag(name,line,'오늘 기분 어때요?'),line);
 }
 assert(!npc.nicknameGag('호떡','호떡 굽는 법은 쉬워요','호떡 굽는 법 알려줘'));
 assert(!npc.nicknameGag('카세트테이프','테이프가 뭔지 아세요?','옛날 음악 얘기요'));
 assert(npc.REGULARS.every(x=>!x.detail));
 let reply='1|저는 치킨이 좋아요\n2|전 뜨끈한 국물이요\n3|라면은 간단하죠\n4|떡볶이도 좋겠네요\n5|피자는 어때요?\n6|전 계란말이 추천요\n7|SKIP\n8|SKIP\n9|SKIP\n10|SKIP';
 const requests=[];
 global.fetch=async(url,opt)=>{
  if(url.endsWith('/models'))return Response.json({data:[{id:'openai/gpt-oss-20b'}]});
  requests.push(JSON.parse(opt.body));return Response.json({choices:[{message:{content:reply}}]});
 };
 const {sim,players,chatHist,said,say}=make(10,true);
 try{
  sim.sync();await advance(13000);assert.equal(sim.debug().length,10);
  const near=sim.debug()[0].pos.slice();
  players.a={nick:'손님가',cid:'a',pos:near.slice()};
  say('a','다들 야식 추천해 주세요');await advance(1200);
  assert.equal(requests.length,1);
  assert.equal(new Set(said.map(x=>x.nick)).size,6,JSON.stringify(said));
  assert.match(requests[0].messages.at(-1).content,/9 /); assert(!requests[0].messages.at(-1).content.includes('얼봇'));
  // An observer follows two real users' conversation, with a genuine short laugh.
  await advance(35000);
  players.b={nick:'손님나',cid:'b',pos:near.slice()};
  const prev=said.length;
  reply='1|ㅋㅋㅋㅋ\n2|그 정도면 웃기긴 하네요\n3|SKIP';
  // A public back-and-forth (with distinct speakers) without addressing an NPC.
  chatHist.push({nick:'손님가',text:'어제 친구가 슬리퍼 신고 회사 갔대요',t:Date.now()});
  sim.onChat('a','ㅋㅋ');
  say('b','양쪽도 서로 달랐대요 ㅋㅋㅋ');
  await advance(700);
  assert(said.slice(prev).some(x=>x.text==='ㅋㅋㅋㅋ'),JSON.stringify(said.slice(prev)));
  assert(requests.at(-1).messages.at(-1).content.includes('슬리퍼'));
  assert.match(requests.at(-1).messages[0].content,/최근 발화의 맥락/);
  await advance(35000);
  reply='SKIP';
  const before=said.length;
  say('a','친구가 어제 웃긴 얘기했는데');say('b','나중에 따로 이야기해요');await advance(600);
  assert.equal(said.length,before);
 }finally{sim.stop();}
 // Real timing: a composing NPC does not walk, and immediately resumes its plan afterward.
 const m=make(2,false);
 try{
  m.sim.sync();await advance(7000);
  const n=m.sim.debug().find(x=>x.nick!=='얼봇');assert(n);
  m.players.a={nick:'질문자',cid:'a',pos:n.pos.slice()};
  const snap=m.players[n.id].pos.slice();
  reply='잠깐 쉬고 있어요';
  m.say('a',n.nick+'님 지금 뭐해요?');
  assert(m.sim.debug().find(x=>x.id===n.id).typing);
  await advance(6000);assert.equal(m.said.length,0);assert.deepEqual(m.players[n.id].pos,snap);
  await advance(6500);assert.equal(m.said.length,1,JSON.stringify(m.said));
  assert(!m.sim.debug().find(x=>x.id===n.id).typing);
  const at=m.players[n.id].pos.slice();let moved=false;
  for(let i=0;i<30;i++){await advance(1000);if(JSON.stringify(m.players[n.id].pos)!==JSON.stringify(at)){moved=true;break;}}
  assert(moved,'NPC must resume movement after sending');
  m.say('a',n.nick+'님 무슨 노래 좋아해요?');
  assert(m.sim.debug().find(x=>x.id===n.id).typing);
  m.say('a','혼자 있고 싶어요');assert(!m.sim.debug().find(x=>x.id===n.id).typing);
 }finally{m.sim.stop();}
 console.log('uncapped participants, contextual laughter, nickname guard, typing pause and resumption passed');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{mock.timers.reset();Math.random=oldRandom;global.fetch=oldFetch;});
