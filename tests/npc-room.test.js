'use strict';
const assert=require('node:assert/strict');
const wait=require('node:timers/promises').setTimeout;
const npc=require('../npc');
async function run(){
 const players={},chatHist=[],said=[],requests=[];
 const original=global.fetch;
 let response='디스코드 얘기였어요',delay=0;
 global.fetch=async(url,opt)=>{
  if(url.endsWith('/models'))return Response.json({data:[{id:'openai/gpt-oss-20b'},{id:'openai/gpt-oss-120b'}]});
  const input=JSON.parse(opt.body);requests.push(input);
  const content=response;
  if(delay)await wait(delay);
  return Response.json({choices:[{message:{content}}],usage:{total_tokens:40}});
 };
 const sim=npc.create({players,chatHist,dirty:new Set(),getRollerOpen:()=>false,getClubOpen:()=>false,
  io:{emit:(e,p)=>{if(e==='chat'&&!p.sys)said.push(p.text);}},
  env:{NPC_TARGET:2,NPC_REPLY_MS:10,GROQ_API_KEY:'test',AMBIENT_AI_OFF:1}});
 try{
  sim.sync();await wait(230);
  const [n]=sim.debug();
  for(const [id,nick] of [['a','손님A'],['b','롤라장 DJ'],['c','손님C']])players[id]={nick,cid:id,pos:n.pos.slice()};
  const say=(id,text)=>{chatHist.push({nick:players[id].nick,text,t:Date.now()});sim.onChat(id,text);};
  for(const [id,text] of [['a','npc 5명이 있네요'],['b','컥'],['a','저기요..'],['b','봇 채팅 끄기 기능 있으면 좋겠어요'],['a','디제이님 디스코드 내일 들어오시나요?'],['c','전 지금도 좋아요'],['a','🤦'],['b','내일은 쉬어요'],['b','모레 다시 올게요']]){
   say(id,text);await wait(40);
  }
  assert.deepEqual(said,[]);assert.equal(requests.length,0);
  say('a',n.nick+'님 아까 DJ가 무슨 얘기 했어요?');await wait(100);
  assert.deepEqual(said,[response]);assert.equal(requests.length,1);
  assert.match(requests[0].messages.at(-1).content,/롤라장 DJ: 내일은 쉬어요/);
  assert.match(requests[0].messages.at(-1).content,/손님A: 디제이님 디스코드/);
  assert.match(requests[0].model,/120b/);
  say('a','DJ님 오늘 또 오세요?');await wait(80);
  assert.equal(requests.length,1);
  response='오늘은 음악 듣고 있어요\n조금 있다 춰요';
  say('a',n.nick+'님 지금 뭐 해요?');await wait(35);
  say('c','손님A님 어디세요?');await wait(120);
  assert.deepEqual(said.slice(-2),response.split('\n'));
  assert.match(requests.at(-1).model,/120b/);
  response='아까 말한 춤이요';
  say('a','조금 있다 뭐 한다고요?');await wait(100);
  assert.match(requests.at(-1).messages.at(-1).content,/조금 있다 춰요/);
  assert.equal(said.at(-1),response);
  const before=requests.length;
  delay=80;response='이건 늦은 답이에요';
  say('a','아시는 분 혹시 계세요?');await wait(20);
  assert.equal(requests.length,before+1);
  say('b','제가 알아요');await wait(150);
  assert(!said.includes(response));
  await wait(750);
  const second=sim.debug()[1];
  assert(second);
  assert.equal(sim.status().tiers.smart,2);
  delay=0;response='저는 팝송 좋아해요';
  say('a',second.nick+'님 무슨 노래 좋아해요?');await wait(120);
  assert.equal(said.at(-1),response);
  assert.match(requests.at(-1).model,/120b/);
  assert.doesNotMatch(requests.at(-1).messages.at(-1).content,/둘이 나눈 대화/);
  console.log('human turns, DJ aliases, room context, direct replies and stale cancellation passed');
 }finally{sim.stop();global.fetch=original;}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
