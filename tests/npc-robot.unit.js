// 얼봇(안내 로봇): 정보 질문 라우팅, 일반 NPC 넘기기, 클럽↔포차 이동, 즉시 응답
const N=require('../npc.js'),NEWS=require('../npc-news.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
global.fetch=async(url)=>{url=String(url);
 if(url.includes('/models'))return {status:200,json:async()=>({data:[{id:'openai/gpt-oss-120b'},{id:'openai/gpt-oss-20b'}]})};
 if(/yna|news\.google/.test(url)){const feed=t=>'<?xml?><rss><channel><item><title><![CDATA['+t+']]></title></item></channel></rss>';
  const t=url.includes('entertainment')?'가수 A 컴백 확정 발표':url.includes('sports')?'이강인 시즌 3호 골':'사회 헤드라인 제목입니다';
  return {status:200,text:async()=>feed(t),json:async()=>({})};}
 const txt='SKIP';
 if(url.includes(':generateContent'))return {status:200,json:async()=>({candidates:[{content:{parts:[{text:txt}]},finishReason:'STOP'}]})};
 return {status:200,json:async()=>({choices:[{message:{content:txt},finish_reason:'stop'}]})};};
(async()=>{try{
 ok(NEWS.kindOf('재밌는 뉴스 없어?')==='chat','재밌는 뉴스 → chat');
 ok(NEWS.kindOf('오늘 뉴스 뭐 있어')==='news','오늘 뉴스 → news');
 const chats=[];const players={};
 const io={emit(ev,d){if(ev==='chat'&&!d.sys)chats.push({...d,at:Date.now()});},to(){return io;}};
 const npc=N.create({io,players,dirty:new Set(),env:{NPC_ID_PREFIX:'npc_',GROQ_API_KEY:'k',NPC_TARGET:'8',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999',NPC_ROBOT_STAY_MS:'0'},look:()=>({}),chatHist:[],getSong:()=>'터보 - White Love'});
 players.h={isNpc:false,nick:'시형',pos:[0,0,0]};npc.sync();
 const t0=Date.now();while(Date.now()-t0<12000&&npc.debug().length<5)await sleep(200);await sleep(500);
 const bot=Object.values(players).find(p=>p.nick==='얼봇');
 // 댄스 플로어(중심 0,-3.5, 6.4×6.4)·무대(z<-7.6) 진입 감시
 let floorHits=0;const floorWatch=setInterval(()=>{if(bot&&bot.pos){const[x,,z]=bot.pos;
  if(z<13&&Math.abs(x)<3.2&&z>-6.7&&z<-0.3)floorHits++;
  if(z<13&&z<-7.6&&Math.abs(x)<5.5)floorHits++;}},150);
 ok(!!bot,'얼봇 스폰됨');
 ok(bot&&bot.robot===true,'얼봇 깡통 로봇 외형 식별자(robot:true) 전송');
 const ask=async(q,ms=6000)=>{const t=Date.now();npc.onChat('h',q);await sleep(ms);return chats.filter(c=>c.at>=t&&players[c.id]?.isNpc);};
 let r=await ask('재밌는 뉴스 없어?');
 console.log(r.map(c=>players[c.id].nick+': '+c.text).join(' | '));
 ok(r.length>=1&&r.every(c=>players[c.id].nick==='얼봇')&&/가수 A|이강인/.test(r.map(c=>c.text).join(' ')),'재밌는 뉴스 → 얼봇이 연예·스포츠로 답함');
 ok(!/사회 헤드라인/.test(r.map(c=>c.text).join(' ')),'재밌는 뉴스에 사회 헤드라인 안 나감');
 r=await ask('무슨 노래 나와요?');
 ok(r.some(c=>players[c.id].nick==='얼봇'&&/White Love|터보/.test(c.text)),'곡 정보 → 얼봇 응답');
 r=await ask('날씨 어때요?');
 ok(r.some(c=>players[c.id].nick==='얼봇'&&/못 봐요/.test(c.text)),'날씨 → 얼봇이 모른다고 답함(지어내기 금지)');
 const gen=Object.values(players).find(p=>p.isNpc&&p.nick!=='얼봇');
 r=await ask(gen.nick+' 재밌는 뉴스 없어?',8000);
 console.log(r.map(c=>players[c.id].nick+': '+c.text).join(' | '));
 ok(r.some(c=>players[c.id].nick===gen.nick&&/얼봇한테 물어봐/.test(c.text)),'일반 NPC는 얼봇에게 넘김');
 ok(r.some(c=>players[c.id].nick==='얼봇'),'넘긴 뒤 얼봇이 답함');
 // 클럽↔포차 이동: z 좌표로 구역 확인 (클럽 z<13, 포차 z>=13)
 const zones=new Set();const mt=Date.now();
 while(Date.now()-mt<75000&&zones.size<2){zones.add(bot.pos[2]>=13?'pocha':'club');await sleep(500);}
 ok(zones.size===2,'얼봇 클럽↔포차 이동: '+[...zones].join(','));
 clearInterval(floorWatch);
 ok(floorHits===0,'얼봇이 댄스 플로어·무대에 올라가지 않음 (감지 '+floorHits+'회)');
 npc.stop();
}catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);})();
