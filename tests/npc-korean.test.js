'use strict';
const assert=require('node:assert/strict');
const wait=require('node:timers/promises').setTimeout;
const npc=require('../npc');
// 사람다운 오타·줄임말은 통과, 깨진 문장·번역투·말투 혼용은 거부
for(const t of ['됬어 ㅋㅋ','안녕하세여','할께요','몇일 됐어요','왠만하면 가요','헐 세 시간은 너무한데요','왼발은 쉬는 날임? ㅋㅋ','제목은 저도 못 봤어요','저는 무난한 게 좋아요','LP로도 있어요','그런 인 것 같아요 ㅋㅋ'])
 assert.equal(npc.brokenKorean(t),false,t);
for(const t of ['저는 어제 갔어','나는 어제 갔어요','노래을를 좋아해요','좋ㅏ요','즐거운 시간 되세요','I like this song','저는 닭발을','맛있어 맛있어'])
 assert.equal(npc.brokenKorean(t),true,t);
// 기본 인사말·흔한 표현 띄어쓰기는 교정, 사람다운 오타는 유지
for(const [a,b] of [['ㅎㅇ 어서오세요','ㅎㅇ 어서 오세요'],['안녕히가세요','안녕히 가세요'],['잘가요','잘 가요'],
 ['그시절 생각나네','그 시절 생각나네'],['비오는 날엔','비 오는 날엔'],['적응하는중 ㅋㅋ','적응하는 중 ㅋㅋ'],
 ['몸부터 푸는거죠','몸부터 푸는 거죠'],['그런거예요','그런 거예요'],['있는게 최고죠','있는 게 최고죠'],
 ['첫번째요','첫 번째요'],['안녕하세여','안녕하세여'],['됬어 ㅋㅋ','됬어 ㅋㅋ'],['할께요','할께요'],
 ['몇일 됐어요','몇일 됐어요'],['먹을게요','먹을게요'],['감사합니다','감사합니다'],['한잔 하실래요','한잔 하실래요']])
 assert.equal(npc.human(a),b,a);
assert.deepEqual(npc.tidySmart('어서오세요 잘가요',''),['어서 오세요 잘 가요']);
// 내장 대사는 전부 필터를 통과해야 함 (사람다운 오타 포함)
const all=[...Object.values(npc.LINES.L).flat(),...Object.values(npc.LINES.PL).flatMap(o=>Object.values(o).flat()),
 ...npc.LINES.INIT,...npc.LINES.BANTER_A,...npc.LINES.BANTER_B];
for(const t of all)assert.equal(npc.brokenKorean(t.replace(/\{\w+\}/g,'닭발')),false,t);
async function run(){
 const old=global.fetch,requests=[],said=[],players={},chatHist=[];
 let replies=[];
 global.fetch=async(url,opt)=>{
  if(url.endsWith('/models'))return Response.json({data:[{id:'openai/gpt-oss-20b'},{id:'openai/gpt-oss-120b'}]});
  requests.push(JSON.parse(opt.body));
  return Response.json({choices:[{message:{content:replies.shift()||'그냥 놀아요 ㅋㅋ'}}]});
 };
 const sim=npc.create({players,dirty:new Set(),chatHist,getSong:()=>'테스트곡',getRollerOpen:()=>false,
  io:{emit:(event,p)=>{if(event==='chat'&&!p.sys)said.push(p.text);}},
  env:{NPC_TARGET:2,NPC_REPLY_MS:10,GROQ_API_KEY:'test',AMBIENT_AI_OFF:1}});
 try{
  sim.sync();await wait(1600);
  const n=sim.debug().find(d=>d.nick!=='얼봇')||sim.debug()[0]; // 얼봇은 정보 질문을 내장 답으로 처리하므로 일반 NPC 대상
  players.u={nick:'질문자',cid:'u',pos:n.pos.slice()};
  const say=async t=>{
   const text=n.nick+'님 '+t;
   chatHist.push({nick:players.u.nick,text,t:Date.now()});sim.onChat('u',text);await wait(150);
  };
  // 깨진 답은 버리고 다음 모델 답을 쓴다
  replies=['저는 어제 갔어','발라드 좋아해요'];
  await say('무슨 노래 좋아해요?');
  assert.equal(said.at(-1),'발라드 좋아해요');
  // 직접 질문은 smart 티어(120b), temperature는 0.6
  assert.equal(requests[0].model,'openai/gpt-oss-120b');
  assert.equal(requests[0].temperature,0.6);
  // 가벼운 농담은 light 티어 유지 (한도 절약)
  replies=['왼발도 같이 쉬나 봐요'];
  await say('저 몸치라 오른발만 춤춰요 ㅋㅋ');
  assert.equal(requests.at(-1).model,'openai/gpt-oss-20b');
  console.log('korean broken-line filter and tier checks passed');
 }finally{sim.stop();global.fetch=old;}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
