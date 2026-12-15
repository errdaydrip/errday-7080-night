// 클럽 정보 질문은 AI 없이 실제 상태로 답하고, AI 가 사람 말을 따라 하면 걸러냄
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let aiCalls=0;let mode='echo';
global.fetch=async(url,opt={})=>{url=String(url);
 if(url.includes('/models'))return {status:200,json:async()=>({data:[{id:'openai/gpt-oss-120b'},{id:'openai/gpt-oss-20b'},{id:'qwen/qwen3.8-27b'}]})};
 aiCalls++;
 const txt=mode==='echo'?'네, 오늘 떡볶이 먹었어요':'오 그거 재밌겠네요 ㅋㅋ 저는 떡볶이 좋아함';
 if(url.includes(':generateContent'))return {status:200,json:async()=>({candidates:[{content:{parts:[{text:txt}]},finishReason:'STOP'}]})};
 return {status:200,json:async()=>({choices:[{message:{content:txt},finish_reason:'stop'}]})};};
(async()=>{try{
 const chats=[];const players={};const hist=[];let live=false;
 const io={emit(ev,d){if(ev==='chat'&&!d.sys){chats.push({...d,at:Date.now()});}},to(){return io;}};
 const npc=N.create({io,players,dirty:new Set(),getLive:()=>live,getRollerOpen:()=>true,getSong:()=>'테스트곡',env:{NPC_ID_PREFIX:'npc_',GROQ_API_KEY:'k',NPC_TARGET:'6',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999'},look:()=>({}),chatHist:hist});
 players.h={isNpc:false,nick:'안일릭',pos:[0,0,0]};npc.sync();
 const t0=Date.now();while(Date.now()-t0<10000&&npc.debug().length<3)await sleep(200);await sleep(500);
 const target=npc.debug()[0];players.h.pos=[players[target.id].pos[0]+1.5,0,players[target.id].pos[2]];
 const ask=async(q,ms)=>{const t=Date.now();const c0=aiCalls;hist.push({nick:'안일릭',text:q,t});npc.onChat('h',q);await sleep(ms||6000);const r=chats.filter(c=>c.at>=t);for(const c of r)hist.push({nick:(players[c.id]||{}).nick,text:c.text,t:Date.now()});return {r,ai:aiCalls-c0};};
 ok(N.echoLike('네, 오늘 라이브 방송요','오늘 라이브 방송 하나요'),'echoLike detects "네, 오늘 라이브 방송요"');
 ok(!N.echoLike('지금은 라이브 안 켜져 있어요','오늘 라이브 방송 하나요'),'echoLike keeps a real answer');
 let x=await ask('오늘 라이브 방송 하나요');
 ok(x.ai===0,'live question (off) uses no AI call: '+x.ai);
 ok(x.r.length>=1&&/안 켜|안 하|없어요|없네|없다/.test(x.r[0].text)&&!/라이브 방송요/.test(x.r[0].text),'live off answered from real state: '+x.r.map(c=>c.text).join(' | '));
 live=true;x=await ask('지금 라이브 방송 중이에요?');
 ok(x.ai===0&&x.r.length>=1&&/라이브/.test(x.r[0].text)&&!/안 켜|없어요|안 하/.test(x.r[0].text),'live on answered from real state: '+x.r.map(c=>c.text).join(' | '));
 live=false;x=await ask('지금 무슨 노래 나와요?');
 ok(x.ai===0&&x.r.length>=1&&/테스트곡/.test(x.r[0].text),'current song answered: '+x.r.map(c=>c.text).join(' | '));
 x=await ask('여기 몇 명 있어요?');
 ok(x.ai===0&&x.r.length>=1&&/\d+명/.test(x.r[0].text),'people count answered: '+x.r.map(c=>c.text).join(' | '));
 x=await ask('지금 몇 시야?');
 ok(x.ai===0&&x.r.length>=1&&/시/.test(x.r[0].text),'time answered: '+x.r.map(c=>c.text).join(' | '));
 x=await ask('롤라장 열었어요?');
 ok(x.ai===0&&x.r.length>=1&&/롤라/.test(x.r[0].text),'rink state answered: '+x.r.map(c=>c.text).join(' | '));
 // echo filter: AI 가 따라 하기만 하면 다시 묻고, 그래도 따라 하면 그 답을 안 보냄
 x=await ask('오늘 떡볶이 먹었어요?',12000);
 ok(x.ai<=2,'echo retried at most once: '+x.ai+' calls');
 ok(!x.r.some(c=>/^네, 오늘 떡볶이 먹었어요$/.test(c.text)),'echo reply never shown: '+x.r.map(c=>c.text).join(' | '));
 npc.stop();
}catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);})();
