// 얼봇 라우팅 회귀 테스트:
// - 일반 질문(취향·일상·개인)은 사람 NPC가 답하고 얼봇은 가로채지 않음
// - 얼봇이 한 번 답한 뒤에도 후속 일반 질문은 사람 NPC로 돌아감 (대화 연속 가로채기 방지)
// - 얼봇 명시 호출·뉴스·환율·지식 질문은 얼봇이 답함
// - 시간대 대사: 아침에 저녁 식사 묻기 금지, 끼니 이름 시간대별
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// 시간대 단위 검증
ok(N.mealName(9)==='아침'&&N.mealName(12)==='점심'&&N.mealName(19)==='저녁'&&N.mealName(23)==='야식','끼니 이름이 시간대별로 맞음');
ok(!N.timeLineOk('오늘 저녁 뭐 드셨어요?',9),'아침에 저녁 식사 묻는 대사 차단');
ok(N.timeLineOk('아침 뭐 드셨어요?',9)&&N.timeLineOk('오늘 저녁 뭐 드셨어요?',19),'시간대에 맞는 식사 질문은 허용');
ok(!N.timeLineOk('굿밤요',10)&&!N.timeLineOk('좋은 아침이에요',20),'아침 굿밤·저녁 아침인사 차단');
ok(!N.timeLineOk('야식은 국물 있는 게 최고죠',13)&&!N.timeLineOk('밤새 놀았네요',9),'낮 야식·아침 밤새 차단');
ok(!N.timeLineOk('내일 출근이라 걱정임',21,5)&&N.timeLineOk('내일 출근이라 걱정임',21,0),'금요일 내일 출근 차단, 일요일은 허용');
ok(!N.timeLineOk('주말이 빨리 왔으면 좋겠다',14,6),'토요일에 주말 기다리기 차단');
ok(!N.timeLineOkFor('오늘 저녁 뭐 드셨어요?',9,'안녕하세요')&&N.timeLineOkFor('저녁은 김밥이요',9,'저녁 뭐 드셨어요?'),'AI 대사 시간 필터: 상대가 먼저 꺼낸 주제는 허용');
{
 const b=N.createBuiltin();let bad=0;
 for(let i=0;i<30;i++){const line=b.proactive({kind:'quiet',zone:'pocha',now:Date.UTC(2026,11,17,0,30)+i*61e3}); // KST 09:30~
  if(/저녁|야식/.test(line))bad++;}
 ok(bad===0,'아침 포차 선제 대사에 저녁·야식 없음');
}
// 지식 질문 판별
ok(N.knowledgeQuestion('양자역학이 뭐예요?')&&N.knowledgeQuestion('프랑스 수도가 뭐야'),'지식 질문 판별');
ok(!N.knowledgeQuestion('뭐 좋아해요?')&&!N.knowledgeQuestion('어디 살아요?')&&!N.knowledgeQuestion('노래 추천해줘'),'취향·개인 질문은 지식 아님');

global.fetch=async(url)=>{url=String(url);
 if(url.includes('/models'))return {status:200,json:async()=>({data:[{id:'openai/gpt-oss-120b'},{id:'openai/gpt-oss-20b'}]})};
 if(/yna|news\.google/.test(url))return {status:200,text:async()=>'<?xml?><rss><channel><item><title><![CDATA[테스트 헤드라인 소식입니다]]></title></item></channel></rss>',json:async()=>({})};
 if(url.includes('er-api'))return {status:200,json:async()=>({result:'success',rates:{KRW:1478.5,JPY:155.2,EUR:0.92}})};
 if(url.includes(':generateContent'))return {status:200,json:async()=>({candidates:[{content:{parts:[{text:'SKIP'}]},finishReason:'STOP'}]})};
 return {status:200,json:async()=>({choices:[{message:{content:'SKIP'},finish_reason:'stop'}]})};};
(async()=>{try{
 const chats=[];const players={};
 const io={emit(ev,d){if(ev==='chat'&&!d.sys)chats.push({...d,at:Date.now()});},to(){return io;}};
 const npc=N.create({io,players,dirty:new Set(),env:{NPC_ID_PREFIX:'npc_',GROQ_API_KEY:'k',NPC_TARGET:'8',NPC_REPLY_MS:'1',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999',NPC_ROBOT_STAY_MS:'99999999'},look:()=>({}),chatHist:[],getSong:()=>'터보 - White Love'});
 players.h={isNpc:false,nick:'시형',pos:[0,0,4]};npc.sync();
 const t0=Date.now();while(Date.now()-t0<12000&&!Object.values(players).some(p=>p.nick==='얼봇'))await sleep(200);
 ok(Object.values(players).some(p=>p.nick==='얼봇'),'얼봇 스폰됨');
 const ask=async(q,ms=3500)=>{const t=Date.now();npc.onChat('h',q);await sleep(ms);
  return chats.filter(c=>c.at>=t&&players[c.id]?.isNpc).map(c=>({...c,nick:players[c.id].nick}));};
 const bot=r=>r.filter(c=>c.nick==='얼봇'),human=r=>r.filter(c=>c.nick!=='얼봇');

 let r=await ask('얼봇 뉴스');
 console.log(r.map(c=>c.nick+': '+c.text).join(' | ')||'(무응답)');
 ok(bot(r).length>=1,'얼봇 명시 호출 뉴스에 얼봇이 답함');

 r=await ask('뭐 좋아해요?');
 console.log(r.map(c=>c.nick+': '+c.text).join(' | ')||'(무응답)');
 ok(bot(r).length===0&&human(r).length>=1,'얼봇 답 뒤 취향 질문은 사람 NPC가 답함(가로채기 없음)');

 r=await ask('어디 살아요?');
 console.log(r.map(c=>c.nick+': '+c.text).join(' | ')||'(무응답)');
 ok(bot(r).length===0&&human(r).length>=1,'개인 질문은 사람 NPC가 답함');

 r=await ask('양자역학이 뭐예요?');
 console.log(r.map(c=>c.nick+': '+c.text).join(' | ')||'(무응답)');
 ok(bot(r).length>=1,'지식 질문은 얼봇이 답함');

 r=await ask('얼봇 환율');
 ok(bot(r).some(c=>/달러/.test(c.text)),'얼봇 환율에 얼봇이 답함');

 r=await ask('오늘 기분 어때요?');
 console.log(r.map(c=>c.nick+': '+c.text).join(' | ')||'(무응답)');
 ok(bot(r).length===0&&human(r).length>=1,'감정 질문은 사람 NPC가 답함');
 npc.stop();
}catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);})();
