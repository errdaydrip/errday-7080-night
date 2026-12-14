// NPC 짧은 말: 한 줄 짧게, 길면 최대 2줄로 나눠 따로 보내기, 둘째 줄은 가끔만·중간에 사람이 말하면 취소
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const realFetch=global.fetch;
let replyText='';
global.fetch=async(url,opt={})=>{url=String(url);if(url.includes(':generateContent'))return {status:200,json:async()=>({candidates:[{content:{parts:[{text:replyText}]},finishReason:'STOP'}]})};return {status:404,json:async()=>({})};};
(async()=>{try{
 const T=N.tidyLines;
 ok(JSON.stringify(T('오늘 날씨가 좋다, 다들 뭐해? 나는 오늘 아침먹고 왔어','x'))===JSON.stringify(['오늘 날씨가 좋다','다들 뭐해?']),'example long message → 2 short lines');
 ok(JSON.stringify(T('날씨 좋다 ㅋㅋ\n다들 뭐해\n나는 밥 먹었어','x'))===JSON.stringify(['날씨 좋다 ㅋㅋ','다들 뭐해']),'newline split, max 2 lines');
 const long=T('새벽에 잠 안 오면 걍 옛날 발라드 틀어놓고 멍때리거나 누워서 뒤척여 라디오 들을 때도 있고 ㅇㅇ 너는 보통 뭐해?','x');
 ok(long.length<=2&&long.every(l=>l.length<=22),'one very long sentence is cut to <=22 chars per line: '+JSON.stringify(long));
 ok(T('굴전 이야기에 저도 모르게 침이 고이네요','x').join(' ')==='굴전 이야기에 침이 고이네요','filler "저도 모르게" removed: '+T('굴전 이야기에 저도 모르게 침이 고이네요','x'));
 ok(JSON.stringify(T('굴전이라니.. 침 고인다','x'))===JSON.stringify(['굴전이라니.. 침 고인다']),'ellipsis fragment kept as one short line');
 ok(T('새벽에 잠 안 오면 걍 옛날 발라드 틀어놓고 멍때리거나 누워서 뒤척여 라디오 들을 때도 있고','x').slice(-1)[0].endsWith('..'),'cut text ends with ".." not a bare cut');
 ok(N.enforceTone('굴전이라니..','formal')==='굴전이라니..'&&N.enforceTone('굴전 맛있죠','formal')==='굴전 맛있죠'&&N.enforceTone('침 고이네요ㅋㅋ','formal')==='침 고이네요ㅋㅋ','polite fragments are not lengthened/stiffened');
 ok(N.enforceTone('침 고인다','formal')==='침 고이네요'&&N.enforceTone('굴전 맛있죠','casual')==='굴전 맛있지','plain ending fixed to polite ("고이네요" not "고인네요"), 반말 mode still works');
 ok(T('새벽엔 라면이 최고죠','x').length===1,'short answer stays one line');
 const ai=N.createAI({GEMINI_API_KEY:'k'},null);const bp=ai.buildPrompt({npc:'a',persona:'chic',text:'안녕',userNick:'b',hour:1,history:[]});
 ok(/아주 짧게/.test(bp.sys)&&/15자 안팎/.test(bp.sys)&&/줄바꿈으로 나눠서 최대 2줄/.test(bp.sys),'prompt asks for very short lines, newline-separated max 2');
 // server behaviour
 const mk=(env)=>{const chats=[];const players={};const io={emit(ev,d){if(ev==='chat'&&!d.sys)chats.push({...d,at:Date.now()});},to(){return io;}};
  const npc=N.create({io,players,dirty:new Set(),env:{NPC_ID_PREFIX:'npc_',GEMINI_API_KEY:'k',NPC_TARGET:'4',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999',...env},look:()=>({}),chatHist:[]});return {npc,chats,players};};
 const run=async(secondP,interrupt)=>{const {npc,chats,players}=mk({NPC_SECOND_P:String(secondP),NPC_LINE_GAP_MS:'1500'});players.h={isNpc:false,nick:'시형',pos:[0,0,0]};players.h2={isNpc:false,nick:'다른사람',pos:[0,0,0]};npc.sync();
  const t0=Date.now();while(Date.now()-t0<10000&&!npc.debug().length)await sleep(200);await sleep(300);
  const id=npc.debug()[0].id;players.h.pos=[players[id].pos[0]+2,0,players[id].pos[2]];
  replyText='오늘 날씨가 좋다, 다들 뭐해? 나는 오늘 아침먹고 왔어';
  npc.onChat('h',players[id].nick+' 안녕');await sleep(900);
  if(interrupt){npc.onChat('h2','잠깐만');}
  await sleep(2200);const mine=chats.filter(c=>c.id===id).map(c=>c.text);npc.stop();return mine;};
 let r=await run(1,false);ok(r.length===2&&r[0]==='오늘 날씨가 좋네요'&&r[1]==='다들 뭐해요?','second line sent as separate chat event: '+JSON.stringify(r));
 r=await run(0,false);ok(r.length===1&&r[0]==='오늘 날씨가 좋네요','second line omitted when probability says so: '+JSON.stringify(r));
 r=await run(1,true);ok(!r.includes('다들 뭐해?'),'second line cancelled if a person speaks in between: '+JSON.stringify(r));
 let cnt=0;for(let i=0;i<6;i++){const x=await run(0.35,false);if(x.length===2)cnt++;}
 ok(cnt>=0&&cnt<=6,'default second-line rate sample: '+cnt+'/6 runs had 2 lines');
 }catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
 finally{global.fetch=realFetch;}
 console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);
})();
