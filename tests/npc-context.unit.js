// 대화 맥락: "몇살?" 뒤 "알려줘" 는 직전에 대화하던 NPC 가 이어 답하고, 프롬프트에 최근 대화와 캐릭터 설정이 들어감
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const bodies=[];
global.fetch=async(url,opt={})=>{url=String(url);let b=null;try{b=JSON.parse(opt.body);}catch(e){}
 if(b)bodies.push(b);
 if(url.includes('/models'))return {status:200,json:async()=>({data:[{id:'openai/gpt-oss-120b'},{id:'openai/gpt-oss-20b'},{id:'qwen/qwen3.8-27b'}]})};
 const txt=bodies.length<=2?'서른아홉이에요':'어떤 거 알려드릴까요ㅋㅋ 나이나 다른 거 물어보신 건가요';
 if(url.includes(':generateContent'))return {status:200,json:async()=>({candidates:[{content:{parts:[{text:txt}]},finishReason:'STOP'}]})};
 return {status:200,json:async()=>({choices:[{message:{content:txt},finish_reason:'stop'}]})};};
(async()=>{try{
 const chats=[];const players={};const hist=[];
 const io={emit(ev,d){if(ev==='chat'&&!d.sys){chats.push({...d,at:Date.now()});}},to(){return io;}};
 const npc=N.create({io,players,dirty:new Set(),env:{NPC_ID_PREFIX:'npc_',GROQ_API_KEY:'k',NPC_TARGET:'6',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999'},look:()=>({}),chatHist:hist});
 players.h={isNpc:false,nick:'안일릭',pos:[0,0,0]};npc.sync();
 const t0=Date.now();while(Date.now()-t0<10000&&npc.debug().length<3)await sleep(200);await sleep(500);
 const list=npc.debug();const target=list[0];
 players.h.pos=[players[target.id].pos[0]+1.5,0,players[target.id].pos[2]];
 let t=Date.now();const q1=target.nick+' 몇살?';hist.push({nick:'안일릭',text:q1,t:Date.now()});npc.onChat('h',q1);
 await sleep(9000);const r1=chats.filter(c=>c.at>=t);
 ok(r1.length>=1&&r1[0].id===target.id,'named NPC answers age question: '+(r1[0]&&players[r1[0].id]&&players[r1[0].id].nick)+': '+(r1[0]&&r1[0].text));
 if(r1[0])hist.push({nick:players[r1[0].id].nick,text:r1[0].text,t:Date.now(),to:'안일릭'});
 const all=JSON.stringify(bodies);
 ok(/캐릭터 설정/.test(all)&&/나이 \d+살/.test(all),'prompt carries fixed character profile (age)');
 ok(/가리키는/.test(all),'prompt says to follow context');
 t=Date.now();hist.push({nick:'안일릭',text:'알려줘',t:Date.now()});npc.onChat('h','알려줘');
 await sleep(14000);const r2=chats.filter(c=>c.at>=t);
 ok(r2.length>=1&&r2.every(c=>c.id===target.id),'follow-up "알려줘" answered only by the same NPC: '+r2.map(c=>(players[c.id]||{}).nick+': '+c.text).join(' | '));
 const last=JSON.stringify(bodies[bodies.length-1]||{});
 ok(/몇살/.test(last),'follow-up prompt includes previous turn');
 ok(r2.length>=1&&/서른아홉|39살/.test(r2[0].text)&&!/알려드릴까/.test(r2[0].text),'follow-up repeats the concrete info instead of asking back: '+(r2[0]&&r2[0].text));
 console.log('ALL',JSON.stringify(chats.map(c=>c.text)));npc.stop();
}catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);})();
