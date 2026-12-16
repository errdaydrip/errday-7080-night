// 얼봇 즉시 응답 회귀 테스트: 운영 환경(NPC_REPLY_MS 없음)에서
// 사람 타이핑 최소 간격(waitForRoom)에 걸려 얼봇 답이 버려지던 버그 방지
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
global.fetch=async(url)=>{url=String(url);
 if(url.includes('/models'))return {status:200,json:async()=>({data:[{id:'openai/gpt-oss-120b'},{id:'openai/gpt-oss-20b'}]})};
 if(/yna|news\.google/.test(url)){const feed=t=>'<?xml?><rss><channel><item><title><![CDATA['+t+']]></title></item></channel></rss>';
  const t=url.includes('sports')?'이강인 시즌 3호 골':'가수 A 컴백 확정 발표';
  return {status:200,text:async()=>feed(t),json:async()=>({})}; }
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
 const ask=async(q,ms=7000)=>{const t=Date.now();npc.onChat('h',q);await sleep(ms);
  return chats.filter(c=>c.at>=t&&players[c.id]?.isNpc).map(c=>({...c,nick:players[c.id].nick,delay:c.at-t}));};
 let r=await ask('얼봇 재밌는 뉴스 없어?');
 console.log(r.map(c=>c.nick+': '+c.text+' (+'+c.delay+'ms)').join(' | ')||'(무응답)');
 ok(r.some(c=>c.nick==='얼봇'),'운영 환경에서 얼봇이 뉴스에 답함');
 ok(r.some(c=>c.nick==='얼봇'&&c.delay<6000),'얼봇 응답이 즉시(6초 이내) 옴');
 r=await ask('얼봇 안녕');
 console.log(r.map(c=>c.nick+': '+c.text+' (+'+c.delay+'ms)').join(' | ')||'(무응답)');
 ok(r.some(c=>c.nick==='얼봇'),'얼봇 인사에 답함');
 r=await ask('지금 몇 시야?');
 console.log(r.map(c=>c.nick+': '+c.text+' (+'+c.delay+'ms)').join(' | ')||'(무응답)');
 ok(r.some(c=>c.nick==='얼봇'&&/시/.test(c.text)),'시간 질문은 얼봇이 답함');
 npc.stop();
}catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);})();
