// 얼봇 즉시 응답 회귀 테스트: 운영 환경(NPC_REPLY_MS 없음)에서
// - 사람 타이핑 최소 간격(waitForRoom)에 걸려 얼봇 답이 버려지던 버그
// - 긴 헤드라인(41자 초과)이 tidySmart에서 통째로 버려져 뉴스 무응답이던 버그
// - 사람이 여럿 말하는 중(crowd) 정보 질문이 막히던 버그
// - "얼봇 뉴스", "얼봇 환율" 키워드형 호출
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
global.fetch=async(url)=>{url=String(url);
 if(url.includes('/models'))return {status:200,json:async()=>({data:[{id:'openai/gpt-oss-120b'},{id:'openai/gpt-oss-20b'}]})};
 if(/yna|news\.google/.test(url)){const feed=(a,b)=>'<?xml?><rss><channel><item><title><![CDATA['+a+']]></title></item><item><title><![CDATA['+b+']]></title></item></channel></rss>';
  // 실제 헤드라인처럼 긴 제목 (예전엔 41자 제한에 걸려 답 전체가 버려졌음)
  const t=url.includes('sports')?['이강인 시즌 3호 골 폭발로 팀 승리를 이끌었다는 소식','두번째 스포츠 헤드라인 소식입니다']:['가수 A가 3년 만에 컴백을 확정하고 새 앨범 발표 일정을 공개했다는 소식','두번째 헤드라인 소식입니다'];
  return {status:200,text:async()=>feed(t[0],t[1]),json:async()=>({})}; }
 if(url.includes('er-api'))return {status:200,json:async()=>({result:'success',rates:{KRW:1478.5,JPY:155.2,EUR:0.92},time_last_update_unix:1797379351})};
 if(url.includes(':generateContent'))return {status:200,json:async()=>({candidates:[{content:{parts:[{text:'SKIP'}]},finishReason:'STOP'}]})};
 return {status:200,json:async()=>({choices:[{message:{content:'SKIP'},finish_reason:'stop'}]})};};
(async()=>{try{
 const chats=[];const players={};
 const io={emit(ev,d){if(ev==='chat'&&!d.sys)chats.push({...d,at:Date.now()});},to(){return io;}};
 // NPC_REPLY_MS 를 일부러 넣지 않음 = 운영 환경과 동일
 const npc=N.create({io,players,dirty:new Set(),env:{NPC_ID_PREFIX:'npc_',GROQ_API_KEY:'k',NPC_TARGET:'8',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999',NPC_ROBOT_STAY_MS:'99999999'},look:()=>({}),chatHist:[],getSong:()=>'터보 - White Love'});
 players.h={isNpc:false,nick:'시형',pos:[0,0,4]};npc.sync();
 const t0=Date.now();while(Date.now()-t0<12000&&!Object.values(players).some(p=>p.nick==='얼봇'))await sleep(200);
 ok(Object.values(players).some(p=>p.nick==='얼봇'),'얼봇 스폰됨');
 const ask=async(q,uid='h',ms=5000)=>{const t=Date.now();npc.onChat(uid,q);await sleep(ms);
  return chats.filter(c=>c.at>=t&&players[c.id]?.isNpc).map(c=>({...c,nick:players[c.id].nick,delay:c.at-t}));};
 const bot=r=>r.filter(c=>c.nick==='얼봇');
 let r=await ask('얼봇 재밌는 뉴스 없어?');
 console.log(r.map(c=>c.nick+': '+c.text+' (+'+c.delay+'ms)').join(' | ')||'(무응답)');
 ok(bot(r).length===1,'긴 헤드라인도 얼봇이 한 메시지로 답함(두 줄 분리 없음)');
 ok(bot(r).some(c=>c.text.length>41&&/가수 A/.test(c.text)),'긴 헤드라인이 잘리지 않고 길게 나감');
 ok(bot(r).some(c=>c.delay<6000),'얼봇 응답이 즉시(6초 이내) 옴');
 r=await ask('뉴스 알려줘');
 console.log(r.map(c=>c.nick+': '+c.text).join(' | ')||'(무응답)');
 ok(bot(r).length>=1,'"뉴스 알려줘"에 얼봇이 답함');
 r=await ask('얼봇 뉴스');
 ok(bot(r).length>=1,'키워드형 "얼봇 뉴스"에 답함');
 r=await ask('뉴스알려줘');
 ok(bot(r).length>=1,'"뉴스알려줘"(붙여쓰기)에 답함');
 r=await ask('얼봇 환율');
 console.log(r.map(c=>c.nick+': '+c.text).join(' | ')||'(무응답)');
 ok(bot(r).some(c=>/달러/.test(c.text)&&/1,479원/.test(c.text)),'키워드형 "얼봇 환율"에 실제 환율로 답함');
 r=await ask('얼봇 시간');
 ok(bot(r).some(c=>/시/.test(c.text)),'키워드형 "얼봇 시간"에 답함');
 r=await ask('얼봇 안녕');
 ok(bot(r).length>=1,'얼봇 인사에 답함');
 r=await ask('지금 몇 시야?');
 ok(bot(r).some(c=>/시/.test(c.text)),'시간 질문은 얼봇이 답함');
 // 군중 상황: 다른 사람이 말한 직후에도 정보 질문은 얼봇이 받음
 players.h2={isNpc:false,nick:'둘째',pos:[1,0,4]};
 await ask('안녕하세요 다들','h2',3000);
 r=await ask('뉴스 알려줘');
 console.log(r.map(c=>c.nick+': '+c.text).join(' | ')||'(무응답)');
 ok(bot(r).length>=1,'사람이 여럿 말하는 중에도 "뉴스 알려줘"에 얼봇이 답함');
 npc.stop();
}catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);})();
