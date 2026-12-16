'use strict';
const assert=require('node:assert/strict');
const wait=require('node:timers/promises').setTimeout;
const npc=require('../npc');
async function run(){
 const old=global.fetch,requests=[],said=[],players={},chatHist=[];
 let reply='발라드 좋아해요';
 global.fetch=async(url,opt)=>{
  if(url.endsWith('/models'))return Response.json({data:[{id:'openai/gpt-oss-20b'},{id:'openai/gpt-oss-120b'}]});
  requests.push(JSON.parse(opt.body));
  if(!reply)return Response.json({error:{message:'busy'}},{status:429});
  return Response.json({choices:[{message:{content:reply}}]});
 };
 const sim=npc.create({players,dirty:new Set(),chatHist,getSong:()=>'테스트곡',getRollerOpen:()=>false,
  io:{emit:(event,p)=>{if(event==='chat'&&!p.sys)said.push(p.text);}},
  env:{NPC_TARGET:2,NPC_REPLY_MS:10,GROQ_API_KEY:'test',AMBIENT_AI_OFF:1}});
 try{
  sim.sync();await wait(1600);
  const api=npc.createAI({GROQ_API_KEY:'test'}),saved=[],actions=[];
  const ask=()=>api.reply({npc:'기타맨',userNick:'손님',text:'전 락 좋아해요',tier:'smart',
   memEnabled:true,allowed:['dance'],onTags:t=>saved.push(...t.facts),onAction:a=>actions.push(a)});
  reply='기타맨: 저도요\n손님: 그럼 같이 춰요\n기억: 락 좋아해요\n행동: dance';
  assert.equal(await ask(),null);assert.deepEqual(actions,[]);assert.deepEqual(saved,[]);
  reply='난 진짜 사람이야';assert.equal(await ask(),null);
  reply='어느 밴드 좋아하세요?\n기억: 발라드 좋아해요';
  await ask();assert.deepEqual(saved,[]);
  reply='공연도 보러 가세요?\n기억: 락 좋아해요';
  await ask();assert.deepEqual(saved,['락 좋아해요']);
  reply='발라드 좋아해요';
  const [n]=sim.debug();
  players.u={nick:'질문자',cid:'u',pos:n.pos.slice()};
  const say=async(t,named=true)=>{
   const text=(named?n.nick+'님 ':'')+t;
   chatHist.push({nick:players.u.nick,text,t:Date.now()});sim.onChat('u',text);await wait(105);
  };
  await say('무슨 노래 좋아해요?');assert.equal(said.at(-1),reply);
  reply='저녁 여덟 시 어때요?';
  await say('몇 시에 만날까요?',false);
  assert.match(requests.at(-1).messages.at(-1).content,/발라드 좋아해요/);
  assert.equal(said.at(-1),reply);
  reply='아 장소 말씀이셨구나';
  await say('아니 시간 말고 장소요',false);
  assert.match(requests.at(-1).messages.at(-1).content,/저녁 여덟 시/);
  assert.equal(said.at(-1),reply);
  const before=requests.length;
  await say('몇 살이에요?');const age=said.at(-1);assert.match(age,/\d+살/);
  await say('몇 살이에요?');assert.equal(said.at(-1),age);
  await say('사람 몇 명이에요?');assert.match(said.at(-1),/1명/);
  await say('NPC 몇 명이에요?');assert.match(said.at(-1),/2명/);
  await say('진짜 사람이세요?');assert.match(said.at(-1),/NPC/);
  assert.equal(requests.length,before);
  reply='축하해요 ㅋㅋ';
  await say('잘됐다 또 면접 떨어졌네 ㅋㅋ');
  assert.match(said.at(-1),/속상/);
  await say('왜 자꾸 물어봐');assert.match(said.at(-1),/안 물을게/);
  reply='왼발도 같이 쉬나 봐요';
  await say('저 몸치라 오른발만 춤춰요 ㅋㅋ');
  assert.match(requests.at(-1).messages[0].content,/능청/);
  assert.equal(requests.at(-1).model,'openai/gpt-oss-20b');
  reply=null;
  const total=said.length,prior=requests.length;
  await say('다들 지하철 막차 언제예요?',false);
  assert.equal(said.length,total);
  assert.equal(requests.length,prior+1);
  await say('화성에서 막차 몇 시에 출발해요?');
  assert.match(said.at(-1),/몰라|모르겠|왜 저한테|왜 나한테/);
  await say('아까 그거 뭐였지?');assert.match(said.at(-1),/어느 얘기/);
  console.log('context, correction, identity, live counts and rate-limit fallback passed');
 }finally{sim.stop();global.fetch=old;}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
