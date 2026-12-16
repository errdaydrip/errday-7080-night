'use strict';
const assert=require('node:assert/strict'),npc=require('../npc');
const wait=require('node:timers/promises').setTimeout;
assert.deepEqual(npc.tidySmart('아 그거요? 기억: 원문',''),['아 그거요?']);
assert.deepEqual(npc.tidySmart('번역결과',''),[]);
assert.deepEqual(npc.tidySmart('1,234.56',''),['1,234.56']);
assert(npc.stockLine('손님님도 한 곡 어때요?'));
assert(npc.similarChat('저도 이 노래 좋아해요 ㅎㅎ','이 노래 좋아해요 ㅋㅋ'));
assert(!npc.similarChat('나는 그 노래 안 좋아해요','그 노래 좋아해요'));
assert.equal(npc.unknownLine('chic','formal'),'왜 저한테 물어보세요?');
assert.equal(npc.unknownLine('worker','casual'),'모르겠음');
assert.equal(npc.unknownLine('worker','formal'),'몰라요');
async function run(){
 const players={},chatHist=[],said=[],old=global.fetch;
 let calls=0,reply='1|전 떡볶이요\n2|튀김도 찍어 먹어야죠\n3|순대 빠지면 섭섭해요\n4|전 국물부터 먹어요';
 global.fetch=async(url,opt)=>{
  if(url.endsWith('/models'))return Response.json({data:[{id:'openai/gpt-oss-20b'}]});
  calls++;
  return Response.json({choices:[{message:{content:reply}}]});
 };
 let live=false;
 const sim=npc.create({players,chatHist,dirty:new Set(),getSong:()=>'Red Velvet - 빨간 맛',getLive:()=>live,
  getClubOpen:()=>false,getRollerOpen:()=>false,
  io:{emit:(e,p)=>{if(e==='chat'&&!p.sys)said.push(p);}},
  env:{NPC_TARGET:10,GROQ_API_KEY:'test',NPC_REPLY_MS:10,AMBIENT_AI_OFF:1}});
 try{
  sim.sync();await wait(11300);const [n]=sim.debug();
  players.a={nick:'테스트손님',cid:'test',pos:n.pos.slice()};
  const say=async(text,ms=120)=>{chatHist.push({nick:players.a.nick,text,t:Date.now()});sim.onChat('a',text);await wait(ms);};
  said.length=0;calls=0;
  await say('무슨곡');
  assert.deepEqual(said.map(p=>p.text),['지금 나오는 건','레드벨벳 - 빨간맛']);
  await say('오늘 달라환율이 어떻게 되지');
  await say('53번?');
  assert.equal(calls,0);
  assert.equal(said.length,4);
  for(const p of said.slice(-2))assert.match(p.text,/몰라|모르겠|왜 저한테|왜 나한테/);
  assert.notEqual(said[2].text,said[3].text);
  await say('다들 야식 뭐 먹고 싶어요?',500);
  assert.equal(calls,1);
  assert.equal(new Set(said.slice(4).map(p=>p.nick)).size,4);
  reply='1|저는 바다요\n2|바람 좋겠어요\n3|또 놀러 가고 싶어요\n4|부산 가요';
  await say('여러분 어디 놀러갈까요?',60);
  live=true;
  await say(n.nick+'님 안녕하세요',550);
  assert.equal(said.length,10,JSON.stringify(said.map(p=>p.text)));
  assert.doesNotMatch(said.at(-1).text,/곡|같이|식사|춤|\?/);
  assert(!said.some(p=>/원문|번역|기억:|53|바람 좋/.test(p.text)));
  console.log('natural conversation and group cancellation passed');
 }finally{sim.stop();global.fetch=old;}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
