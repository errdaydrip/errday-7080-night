// "다들 어디살아?" 같은 단체 질문에 가까운 NPC 여러 명이 각자 다르게 답함
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let aiCalls=0;
global.fetch=async(url,opt={})=>{url=String(url);
 if(url.includes('/models'))return {status:200,json:async()=>({data:[{id:'openai/gpt-oss-120b'},{id:'openai/gpt-oss-20b'}]})};
 aiCalls++;const txt='그냥 그래요';
 if(url.includes(':generateContent'))return {status:200,json:async()=>({candidates:[{content:{parts:[{text:txt}]},finishReason:'STOP'}]})};
 return {status:200,json:async()=>({choices:[{message:{content:txt},finish_reason:'stop'}]})};};
(async()=>{try{
 const chats=[];const players={};
 const io={emit(ev,d){if(ev==='chat'&&!d.sys){chats.push({...d,at:Date.now()});}},to(){return io;}};
 const npc=N.create({io,players,dirty:new Set(),env:{NPC_ID_PREFIX:'npc_',GROQ_API_KEY:'k',NPC_TARGET:'8',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999'},look:()=>({}),chatHist:[]});
 players.h={isNpc:false,nick:'시형',pos:[0,0,0]};npc.sync();
 const t0=Date.now();while(Date.now()-t0<12000&&npc.debug().length<5)await sleep(200);await sleep(500);
 const ask=async(q,ms)=>{const t=Date.now();const c0=aiCalls;npc.onChat('h',q);await sleep(ms);return {r:chats.filter(c=>c.at>=t&&players[c.id]&&players[c.id].isNpc),ai:aiCalls-c0};};
 let x=await ask('다들 어디살아?',16000);
 console.log(x.r.map(c=>players[c.id].nick+': '+c.text+' @'+(c.at-0)).join(' | '));
 ok(x.r.length>=3&&x.r.length<=4,'다들 어디살아 → 3~4 NPCs answer: '+x.r.length);
 ok(new Set(x.r.map(c=>c.id)).size===x.r.length,'each answer from a different NPC');
 ok(new Set(x.r.map(c=>c.text)).size===x.r.length,'answers differ');
 ok(x.ai===0,'hometown answered without AI: '+x.ai);
 for(let i=1;i<x.r.length;i++)ok(x.r[i].at-x.r[i-1].at>=3900,'gap >=4s between reply '+i+' and '+(i+1)+': '+(x.r[i].at-x.r[i-1].at)+'ms');
 await sleep(3000);
 x=await ask('다들 밥먹었나요?',16000);
 console.log(x.r.map(c=>players[c.id].nick+': '+c.text).join(' | '));
 ok(x.r.length>=3&&new Set(x.r.map(c=>c.text)).size===x.r.length&&x.ai===0,'다들 밥먹었나요 → multiple different answers, no AI: '+x.r.length);
 npc.stop();
}catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);})();
