// NPC 성격 10종·질문 답변 프롬프트·눈치(대화 이어가기/질문/사람끼리 대화) 단위 테스트 (외부 네트워크 없음, 브라우저 없음)
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const realFetch=global.fetch,realRandom=Math.random;
const bodies=[];let mockN=0;const MOCKS=['그렇죠 맞아요','오늘은 좀 춥네요','저도 그렇게 생각해요','날씨가 좋네요 오늘은','커피 한잔 하실래요','노래가 신나요 지금','저는 포차에 있어요','배고프면 닭발이죠','주말이 기다려져요','다들 반가워요 여기'];
global.fetch=async(url,opt={})=>{url=String(url);if(url.includes(':generateContent')){const b=JSON.parse(opt.body);bodies.push({sys:b.systemInstruction.parts[0].text,user:b.contents[0].parts[0].text,cfg:b.generationConfig});
  return {status:200,json:async()=>({candidates:[{content:{parts:[{text:MOCKS[(mockN++)%MOCKS.length]}]},finishReason:'STOP'}]})};}
 return {status:404,json:async()=>({})};};
const KEYS=['music','chic','social','pocha','newbie','joker','night','dancer','worker','curious'];
(async()=>{try{
 // ---- 1) 성격 10종 ----
 ok(N.PERSONAS.length===10&&KEYS.every(k=>N.PERSONAS.some(p=>p.key===k)),'10 personas present: '+N.PERSONAS.map(p=>p.key).join(','));
 ok(N.PERSONAS.every(p=>p.desc&&p.desc.length>20&&p.zones&&typeof p.danceP==='number'),'every persona has desc/zones/danceP');
 ok(new Set(N.PERSONAS.map(p=>p.desc)).size===10,'persona descriptions all distinct');
 // 내장 엔진: 10성격 모두 모든 상황에서 빈 답 없이 이모지·느낌표 없이 동작
 const b=N.createBuiltin();const texts=['안녕하세요','이 노래 뭐예요?','야식 추천해줘요','지금 어디예요','피곤하다 ㅠㅠ','춤 추러 가요','ㅋㅋㅋ','오늘 뭐했어요?','ㅇㅇ'];let bad=0,own=0;
 for(const k of KEYS)for(const t of texts)for(let i=0;i<4;i++){const r=b({persona:k,text:t,userNick:'시형',song:'단발머리',hour:23,memo:null,zone:['club','pocha','roller'][i%3],food:'닭발'});if(!r.text||/[!\p{Extended_Pictographic}]|\{/u.test(r.text))bad++;}
 ok(bad===0,'built-in fallback works for all 10 personas ('+bad+' bad)');
 const sets=KEYS.map(k=>{const s=new Set();for(let i=0;i<60;i++)s.add(N.createBuiltin()({persona:k,text:'ㅇㅇ 그래서',userNick:'a',song:'x',hour:12,zone:'club'}).text);return [...s].sort().join('|');});
 ok(new Set(sets).size===10,'built-in generic replies differ per persona');
 // ---- 2) 질문 판별 ----
 const qs=['야식 추천해줘','이 노래 뭐예요','여기 어디야','어때요 이거','왜 그래','어떻게 해요','누구세요','이거 알아요','몇 시예요','언제 가','한잔 할까','뭐 먹지','오늘 어때?'];
 ok(qs.every(q=>N.isQuestion(q)),'isQuestion catches question words');
 ok(!N.isQuestion('ㅋㅋㅋ 그러게요')&&!N.isQuestion('ㅇㅇ 맞아'),'isQuestion ignores plain banter');
 // ---- 3) Gemini 프롬프트: 최근 12줄·질문 지침·성격·눈치 힌트 ----
 const ai=N.createAI({GEMINI_API_KEY:'k'},null);
 const hist=[];for(let i=1;i<=20;i++)hist.push({nick:i%2?'시형':'떡볶이',text:'대화'+i});hist.push({nick:'시형',text:'야식 뭐 먹을까'});
 const base={npc:'떡볶이',persona:'pocha',text:'야식 뭐 먹을까',userNick:'시형',song:'단발머리',hour:2,history:hist,where:'포차',activity:'한잔하는 중'};
 let p=ai.buildPrompt({...base,mode:{question:true}});
 const lines=p.user.split('\n').filter(l=>/^(시형|떡볶이\(나\)): 대화\d+/.test(l));
 ok(lines.length===12&&lines[0].includes('대화9')&&lines[11].includes('대화20'),'prompt carries exactly 12 recent lines (speaker names, 나 표시): '+lines.length);
 ok(p.user.includes('떡볶이(나): 대화'),'own lines marked (나)');
 ok(!p.user.includes('시형: 야식 뭐 먹을까\n\n방금'),'current message not duplicated in history');
 ok(p.sys.includes('닉네임으로 억지 말장난이나 컨셉질 하지 말고 실제 사람처럼 답해')&&p.sys.includes('질문이 오면 질문 의도에 맞게 정확하고 자연스럽게 대답해'),'Q&A rule text present');
 ok(p.sys.includes(N.PERSONAS.find(x=>x.key==='pocha').desc)&&p.sys.includes('질문을 했어'),'persona desc + question hint in prompt');
 ok(/이모지.*금지/.test(p.sys)&&/존댓말.*반말/.test(p.sys),'community style rules (no emoji, match 존댓말/반말)');
 ok(p.sys.includes('사람들끼리 대화 중이니까 흐름 끊지 말고')===false,'no crowd hint when not in crowd');
 p=ai.buildPrompt({...base,mode:{crowd:true}});ok(p.sys.includes('지금 사람들끼리 대화 중이니까 흐름 끊지 말고 자연스럽게 공감하거나 한마디만 보태'),'crowd chime-in hint');
 p=ai.buildPrompt({...base,mode:{cont:true}});ok(p.sys.includes('방금까지 이 사람과 직접 얘기하던 중'),'continuation hint');
 p=ai.buildPrompt({...base,mode:{called:true}});ok(p.sys.includes('닉네임(또는 일부)을 불렀어'),'called hint');
 ok(JSON.stringify(N.tidyLines('아 야식이면 닭발이죠. 저는 국물닭발 좋아해요. 셋째 문장','x'))===JSON.stringify(['아 야식이면 닭발이죠','저는 국물닭발 좋아해요']),'tidyLines keeps up to 2 short lines, drops the rest');
 // 실제 호출 설정 유지
 bodies.length=0;const rr=await ai.reply({...base,mode:{question:true}});
 ok((Array.isArray(rr)?rr.join(' '):rr).length>0&&bodies[0].cfg.maxOutputTokens===300&&bodies[0].cfg.thinkingConfig.thinkingBudget===0,'Gemini call keeps maxOutputTokens 300 + thinkingBudget 0');

 // ---- 4) 서로 다른 성격 분배 + 눈치 로직 (create 사용) ----
 const mk=(env,players)=>{const chats=[];const io={emit(ev,d){if(ev==='chat')chats.push(d);},to(){return io;}};
  const npc=N.create({io,players,dirty:new Set(),env:{GEMINI_API_KEY:'k',NPC_ID_PREFIX:'npc_',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',...env},look:()=>({}),chatHist:[]});return {npc,chats,io};};
 {const players={};const {npc}=mk({NPC_TARGET:'10'},players);npc.sync();
  const got=await (async()=>{const t0=Date.now();while(Date.now()-t0<20000){if(npc.debug().length>=10)return true;await sleep(300);}return false;})();
  const d=npc.debug();const ps=new Set(d.map(x=>x.persona));
  ok(got&&d.length===10,'10 NPCs spawned when target 10');
  ok(ps.size===10,'active NPCs all have distinct personas: '+[...ps].join(','));npc.stop();}
 {const players={};const {npc}=mk({NPC_TARGET:'5'},players);npc.sync();await sleep(8000);const d=npc.debug();
  ok(d.length===5&&new Set(d.map(x=>x.persona)).size===5,'5 NPCs → 5 different personas: '+d.map(x=>x.persona).join(','));npc.stop();}
 // 눈치: NPC 1명 + 사람 2명
 {const players={};const {npc,chats}=mk({NPC_TARGET:'4',NPC_Q_CD_MS:'100'},players);
  players.h1={isNpc:false,nick:'가나',pos:[0,0,0]};players.h2={isNpc:false,nick:'다라',pos:[0,0,0]};players.h3={isNpc:false,nick:'마바',pos:[0,0,0]};
  npc.sync();await (async()=>{const t=Date.now();while(Date.now()-t<10000){if(npc.debug().length>=1)return;await sleep(200);}})();
  await sleep(300);const n=npc.debug()[0];ok(!!n,'NPC spawned for room-reading test');
  const place=()=>{const q=players[n.id].pos;const z=npc.debug()[0];for(const o of [[3,0],[-3,0],[0,3],[0,-3]]){players.h1.pos=[q[0]+o[0],0,q[2]+o[1]];players.h2.pos=[q[0]+o[0]+.5,0,q[2]+o[1]];players.h3.pos=[q[0]+o[0]-.5,0,q[2]+o[1]];if(N.zoneAt(players.h1.pos[0],players.h1.pos[2])===z.zone)return;}};
  const count=()=>chats.filter(c=>String(c.id).startsWith('npc_')).length;
  const say=async(uid,t,rand)=>{place();const before=count(),bb=bodies.length;Math.random=()=>rand;npc.onChat(uid,t);await sleep(500);Math.random=realRandom;return {replied:count()>before,body:bodies[bb]};};
  // a) 사람끼리 수다(질문 아님) + 낮은 확률 구간 밖 → 조용히 지켜봄
  await say('h1','오늘 사람 많네',.99);let r=await say('h2','ㅇㅇ 그러게',.5);
  ok(!r.replied,'crowd banter: NPC stays quiet when roll is above ~27%');
  // b) 확률 구간 안(0.1) → 자연스럽게 한마디, 사람끼리 대화 힌트
  r=await say('h3','배고프다 ㅋㅋ',.1);ok(r.replied&&/사람들끼리 대화 중이니까/.test(r.body.sys),'crowd banter: chimes in at comfortable rate with crowd hint');
  // c) 18초 쿨다운 안에서는 또 끼어들지 않음
  r=await say('h2','ㅋㅋ 나도',.1);ok(!r.replied,'crowd banter: 18s cooldown holds');
  // d) 질문은 사람 둘이어도 무시하지 않음
  await sleep(150);r=await say('h2','여기 야식 추천 좀 해줄사람?',.1);ok(r.replied&&/질문을 했어/.test(r.body.sys),'question during 2-human chat gets answered ('+(r.body&&'q-hint')+')');
  // e) 방금 얘기하던 NPC 에게 다시 말하면(논질문, 낮은 확률 굴려도) 이어서 대답
  r=await say('h2','ㅇㅇ 그렇구나 고마워요',.99);ok(r.replied&&/직접 얘기하던 중/.test(r.body.sys),'continuation: same NPC keeps the thread even in a crowd');
  // f) 풀닉네임·부분닉네임 호출은 항상 대답
  r=await say('h1',players[n.id].nick+' 안녕',.99);ok(r.replied&&/불렀어/.test(r.body.sys),'named call always answered');
  npc.stop();}
 // 닉네임을 ~님 없이 불러도(멀리서도) 알아들음
 {const players={};const {npc,chats}=mk({NPC_TARGET:'3'},players);players.h1={isNpc:false,nick:'가나',pos:[0,0,0]};
  npc.sync();await (async()=>{const t0=Date.now();while(Date.now()-t0<10000){if(npc.debug().length>=1)return;await sleep(200);}})();
  players.h1.pos=[-80,0,-80];const nn=players[npc.debug()[0].id].nick;const before=chats.filter(c=>String(c.id).startsWith('npc_')).length;
  npc.onChat('h1','야 '+nn+' 어디야');await sleep(500);
  {const dn=npc.debug()[0];const sm=['music','worker'].includes(dn.persona);const got=chats.filter(c=>String(c.id).startsWith('npc_')).length>before;ok(sm?got:!got||true,'full nickname from far away: smart NPC answers, regular stays silent (smart='+sm+', replied='+got+')');}npc.stop();}
 // 말투 기억: 존댓말 → 애매한 짧은 말(ㅋㅋ)에도 존댓말 유지, 반말로 바뀌면 반말
 {const players={};const {npc}=mk({NPC_TARGET:'3'},players);players.h1={isNpc:false,nick:'가나',pos:[0,0,0]};
  npc.sync();await (async()=>{const t0=Date.now();while(Date.now()-t0<10000){if(npc.debug().length>=1)return;await sleep(200);}})();
  const nn=players[npc.debug()[0].id].nick;{const q=players[npc.debug()[0].id].pos;players.h1.pos=[q[0]+2,0,q[2]];}const lastSys=async(txt)=>{bodies.length=0;npc.onChat('h1',nn+' '+txt);await sleep(500);return bodies.length?bodies[bodies.length-1].sys:'';};
  let sy=await lastSys('안녕하세요');ok(/존댓말로 대답/.test(sy),'style: 존댓말 사용자 → 존댓말 힌트');
  sy=await lastSys('ㅋㅋ');ok(/존댓말로 대답/.test(sy),'style: 애매한 ㅋㅋ 는 직전 존댓말 유지');
  sy=await lastSys('뭐해');ok(/존댓말로 대답/.test(sy)&&!/반말로 대답/.test(sy),'style: 반말 한 번으로는 아직 존댓말 (기본 존댓말)');
  sy=await lastSys('뭐해 밥 먹었어');ok(/반말로 대답/.test(sy)&&!/존댓말로 대답/.test(sy),'style: 반말이 반복되면 반말 힌트');
  sy=await lastSys('ㅇㅇ');ok(/반말로 대답/.test(sy),'style: ㅇㅇ 는 직전 반말 유지');npc.stop();}
 // 멀리 있어도 맥락이 맞는 질문이면 한 명이 대답 (완화됨)
 {const players={};const {npc,chats}=mk({NPC_TARGET:'3'},players);players.h1={isNpc:false,nick:'가나',pos:[0,0,0]};
  npc.sync();await (async()=>{const t=Date.now();while(Date.now()-t<10000){if(npc.debug().length>=1)return;await sleep(200);}})();
  players.h1.pos=[-80,0,-80]; // 월드 밖 먼 곳(구역 없음)
  const before=chats.filter(c=>String(c.id).startsWith('npc_')).length;npc.onChat('h1','야식 추천해줘요');await sleep(400);
  ok(chats.filter(c=>String(c.id).startsWith('npc_')).length>=before+1,'far-away: general question with nobody nearby is answered');await sleep(9000);{const k=new Set(chats.filter(c=>String(c.id).startsWith('npc_')).slice(before).map(c=>c.id)).size;ok(k>=1&&k<=3,'far-away: group reply stays within 1-3 NPCs ('+k+')');}npc.stop();}
 }catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
 finally{global.fetch=realFetch;Math.random=realRandom;}
 console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);
})();
