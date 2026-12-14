// 날짜·요일·시간(KST), 말투 정책(기본 존댓말), 단체 대화, 사람 같은 타이밍 단위 테스트
const N=require('../npc.js');
const humanFirst=t=>2300+String(t).replace(/\s/g,"").length*420;
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{try{
 // ---- 날짜/시간: 서버 시간대와 무관하게 KST ----
 const oldTZ=process.env.TZ;
 for(const tz of ['UTC','America/New_York','Asia/Seoul']){process.env.TZ=tz;
  let k=N.kstInfo(Date.UTC(2026,11,14,14,59));ok(k.da===14&&k.dowName==='월요일'&&k.h===23&&k.mi===59,tz+': 14:59 UTC = 12/14(월) 23:59 KST');
  k=N.kstInfo(Date.UTC(2026,11,14,15,0));ok(k.da===15&&k.dowName==='화요일'&&k.h===0&&k.mo===12,tz+': 15:00 UTC rolls over to 12/15(화) 00:00 KST');
  k=N.kstInfo(Date.UTC(2026,11,31,15,30));ok(k.y===2027&&k.mo===1&&k.da===1,tz+': year rollover 12/31 15:30 UTC → 2027/1/1 KST');}
 process.env.TZ=oldTZ;
 const kk=N.kstInfo(Date.UTC(2026,11,18,12,0));ok(kk.dowName==='금요일'&&kk.friSatNight,'Friday 21:00 KST is friSatNight');
 ok(!N.kstInfo(Date.UTC(2026,11,15,12,0)).friSatNight,'Tuesday night is not friSatNight');
 const parts=[[2,'새벽'],[8,'아침'],[12,'점심'],[16,'오후'],[19,'저녁'],[22,'밤']].map(([h,p])=>N.kstInfo(Date.UTC(2026,11,15,h-9+24,0)).part===p||N.kstInfo(Date.UTC(2026,11,14,(h-9+24)%24,0)).part===p);
 ok(N.kstInfo(Date.UTC(2026,11,14,17,0)).part==='새벽'&&N.kstInfo(Date.UTC(2026,11,15,3,0)).part==='점심'&&N.kstInfo(Date.UTC(2026,11,15,10,0)).part==='저녁','time-of-day parts 새벽/점심/저녁');
 // ---- 질문 판별 & 폴백 답 ----
 const tue=Date.UTC(2026,11,15,1,5); // KST 12/15(화) 10:05
 ok(N.dateQuestion('오늘 며칠이야')==='date'&&N.dateQuestion('무슨 요일이야')==='dow'&&N.dateQuestion('지금 몇 시야')==='clock'&&N.dateQuestion('주말이야?')==='weekend?'&&N.dateQuestion('내일 무슨 요일')==='tomorrow','dateQuestion detects date/dow/clock/weekend/tomorrow');
 ok(!N.dateQuestion('다들 뭐해')&&!N.dateQuestion('오늘 뭐했어'),'dateQuestion ignores unrelated');
 const b=N.createBuiltin();const ans=(q,style)=>b({persona:'chic',text:q,userNick:'a',hour:10,now:tue,style}).text;
 ok(ans('오늘 며칠이에요?','formal')==='오늘은 12월 15일이에요','fallback date: '+ans('오늘 며칠이에요?','formal'));
 ok(ans('무슨 요일이야','casual')==='오늘은 화요일이야','fallback weekday casual: '+ans('무슨 요일이야','casual'));
 ok(ans('지금 몇 시예요?','formal')==='지금 오전 10시 5분이에요','fallback clock: '+ans('지금 몇 시예요?','formal'));
 ok(/평일이에요$/.test(ans('주말이에요?','formal')),'fallback weekend question: '+ans('주말이에요?','formal'));
 ok(ans('내일 무슨 요일이에요?','formal')==='내일은 수요일이에요','fallback tomorrow: '+ans('내일 무슨 요일이에요?','formal'));
 const sat=Date.UTC(2026,11,19,5,0);ok(/주말이야$/.test(b({persona:'chic',text:'주말이야?',userNick:'a',hour:14,now:sat,style:'casual'}).text),'fallback weekend on Saturday');
 // ---- 프롬프트에 날짜·시간 ----
 const ai=N.createAI({GEMINI_API_KEY:'k'},null);const pu=ai.buildPrompt({npc:'a',persona:'chic',text:'오늘 며칠이야',userNick:'b',hour:10,history:[],now:tue}).user;
 ok(/2026년 12월 15일 화요일 오전 10시 5분 \(아침\)/.test(pu)&&/내일은 수요일/.test(pu),'prompt contains KST date, weekday, time, part: '+pu.split('\n')[0]);
 ok(/존댓말로 대답/.test(ai.buildPrompt({npc:'a',persona:'chic',text:'안녕',userNick:'b',hour:1,history:[],mode:{style:'formal'}}).sys),'prompt default polite hint');
 // ---- 시간대에 맞는 혼잣말 ----
 const bb=N.createBuiltin();const seen=(now)=>{const s=new Set();for(let i=0;i<300;i++)s.add(bb.proactive({kind:'quiet',zone:'club',hour:2,now}));return [...s];};
 ok(!seen(Date.UTC(2026,11,14,17,0)).some(x=>/좋은 아침|아침부터/.test(x)),'no 좋은 아침 at 2am');
 ok(seen(Date.UTC(2026,11,15,0,0)).some(x=>/좋은 아침/.test(x)),'좋은 아침 allowed in the morning');
 ok(!seen(Date.UTC(2026,11,15,12,0)).some(x=>/불금|금요일|주말/.test(x)),'no Friday/weekend vibe on Tuesday night');
 ok(seen(Date.UTC(2026,11,18,12,0)).some(x=>/불금|금요일/.test(x)),'Friday night vibe on Friday night');
 ok(!seen(Date.UTC(2026,11,19,13,0)).some(x=>/불금|금요일/.test(x)),'no 불금 on Saturday night');

 // ---- 타이밍 함수 ----
 const sg=[...Array(200)].map(()=>N.secondGapMs?N.secondGapMs(10,{}):null);
 {const smp=n=>[...Array(300)].map(()=>N.secondGapMs(n,{}));const a=smp(2),b=smp(15),c=smp(25);const avg=x=>Math.round(x.reduce((p,q)=>p+q)/x.length);
  ok(Math.min(...a)>=1800&&avg(a)<=3800,'second line 2 chars about 2-3.5s (avg '+avg(a)+')');
  ok(avg(b)>avg(a)+1500&&avg(c)>avg(b)+1200,'second line grows with length (avg 2자 '+avg(a)+', 15자 '+avg(b)+', 25자 '+avg(c)+')');}
 const gg=N.groupGapMs?[...Array(300)].map(()=>N.groupGapMs(10,{})):[];if(gg.length){const g2=[...Array(300)].map(()=>N.groupGapMs(2,{})),g25=[...Array(300)].map(()=>N.groupGapMs(25,{}));const avg=x=>Math.round(x.reduce((p,q)=>p+q)/x.length);ok(Math.min(...gg,...g2)>=900,'group gap >= 0.9s');ok(avg(g25)>avg(g2)+1500,'group gap grows with own line length (avg 2자 '+avg(g2)+', 25자 '+avg(g25)+')');}{const ft=[...Array(300)].map(()=>N.firstTargetMs(12,{}));const avg=x=>Math.round(x.reduce((p,q)=>p+q)/x.length);const f2=[...Array(300)].map(()=>N.firstTargetMs(2,{})),f15=[...Array(300)].map(()=>N.firstTargetMs(15,{})),f25=[...Array(300)].map(()=>N.firstTargetMs(25,{}));
  ok(avg(f2)>=2700&&avg(f2)<=3700,'typing: 2 chars (ㅋㅋ) about 3s (avg '+avg(f2)+', '+Math.min(...f2)+'-'+Math.max(...f2)+')');
  ok(avg(f15)>=7800&&avg(f15)<=9500,'typing: 15 chars about 8-9s (avg '+avg(f15)+')');
  ok(avg(f25)>=11000&&avg(f25)<=14500,'typing: 25 chars about 12-13s (avg '+avg(f25)+')');}

 // ---- 말투 정책 (내장) ----
 // ---- 단체 대화 & 말투 (서버 로직) ----
 const mk=(env)=>{const chats=[];const players={};const io={emit(ev,d){if(ev==='chat'&&!d.sys)chats.push({...d,at:Date.now()});},to(){return io;}};
  const npc=N.create({io,players,dirty:new Set(),env:{NPC_ID_PREFIX:'npc_',NPC_TARGET:'5',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999',...env},look:()=>({}),chatHist:[]});return {npc,chats,players};};
 const setup=async(env,humans=1)=>{const s=mk(env);s.players.h={isNpc:false,nick:'시형',pos:[0,0,4]};if(humans>1)s.players.h2={isNpc:false,nick:'다른사람',pos:[1,0,4]};s.npc.sync();const t0=Date.now();while(Date.now()-t0<12000&&s.npc.debug().length<4)await sleep(200);await sleep(400);return s;};
 const say=async(s,uid,txt,wait)=>{const n0=s.chats.length;const tq=Date.now();s.npc.onChat(uid,txt);await sleep(wait);return s.chats.slice(n0).filter(c=>String(c.id).startsWith('npc_')).map(c=>({...c,dt:c.at-tq}));};
 {const s=await setup();
  let r=await say(s,'h','다들 식사하셨나요?',11000);
  const ids=new Set(r.map(c=>c.id));const pers=new Set(r.map(c=>s.npc.debug().find(d=>d.id===c.id)).filter(Boolean).map(d=>d.persona));
  console.log('  다들 식사하셨나요? =>',r.map(c=>s.players[c.id].nick+': '+c.text+' +'+c.dt+'ms').join(' | '));
  ok(ids.size>=2&&ids.size<=3,'"다들 식사하셨나요?" gets 2-3 different NPCs ('+ids.size+')');
  ok(r.length<=5,'total NPC messages capped ('+r.length+')');
  ok(r.every(c=>c.text.length<=26),'each reply short');
  ok(r.some(c=>/먹|식사/.test(c.text)),'meal question gets meal-related answers');
  const gaps=r.slice(1).map((c,i)=>c.dt-r[i].dt);ok(gaps.every(g=>g>=800),'NPC messages are staggered >= 0.8s apart: '+gaps.join(','));
  // 사용자가 다시 말하면 멈춤
  const n0=s.chats.length;s.npc.onChat('h','다들 밥 먹었어요?');let seen=0;for(let w=0;w<6000&&seen<2;w+=100){await sleep(100);seen=s.chats.slice(n0).filter(c=>String(c.id).startsWith('npc_')).length;}
  const ti=Date.now();s.npc.onChat('h','아 잠깐만요');await sleep(9500);
  const after=s.chats.slice(n0).filter(c=>String(c.id).startsWith('npc_')&&c.at>ti);
  console.log('  interrupt after',seen,'replies =>',after.map(c=>s.players[c.id].nick+': '+c.text).join(' | ')||'(none)');
  const oldTopic=after.filter(c=>/먹|배고|식사/.test(c.text));
  ok(seen>=1&&oldTopic.length===0,'previous group stops when user speaks again (old-topic msgs after interrupt: '+oldTopic.length+')');
  s.npc.stop();}
 // 명령은 한 명만
 {const s=await setup();const id=s.npc.debug()[0].id;const r=await say(s,'h',s.players[id].nick+' 이리와',9000);
  ok(new Set(r.map(c=>c.id)).size===1,'command goes to only the addressed NPC ('+new Set(r.map(c=>c.id)).size+')');s.npc.stop();}
 // 사람끼리 대화 중이면 기존처럼 절제 (드물게, 한 명)
 {const s=await setup({},2);s.npc.onChat('h','오늘 사람 많네');await sleep(200);const r=await say(s,'h2','ㅇㅇ 그러게',9000);
  ok(new Set(r.map(c=>c.id)).size<=1,'human-to-human chat: at most one NPC chimes in ('+r.length+')');s.npc.stop();}
 // 이름 부르면 그 NPC가 먼저
 {const s=await setup();const id=s.npc.debug()[1].id;const r=await say(s,'h',s.players[id].nick+' 뭐해?',9000);
  ok(r.length>=1&&r[0].id===id,'named NPC answers first');s.npc.stop();}

 // ---- 말투 정책: 프롬프트 힌트 ----
 {const bodies=[];const rf=global.fetch;global.fetch=async(url,opt={})=>{url=String(url);if(url.includes(':generateContent')){const b=JSON.parse(opt.body);bodies.push(b.systemInstruction.parts[0].text);return {status:200,json:async()=>({candidates:[{content:{parts:[{text:'네 그래요'}]},finishReason:'STOP'}]})};}return {status:404,json:async()=>({})};};
  const s=await setup({GEMINI_API_KEY:'k'});const id=s.npc.debug()[0].id;const nn=s.players[id].nick;
  const hint=async(uid,txt)=>{bodies.length=0;s.npc.onChat(uid,nn+' '+txt);await sleep(700);return bodies.join('\n');};
  let h=await hint('h','안녕하세요');ok(/존댓말로 대답/.test(h),'tone: default is 존댓말');
  h=await hint('h','뭐해');ok(/존댓말로 대답/.test(h)&&!/반말로 대답/.test(h),'tone: one 반말 message still gets 존댓말');
  h=await hint('h','밥 먹었어');ok(/반말로 대답/.test(h),'tone: repeated 반말 gets 반말');
  h=await hint('h','안녕하세요');h=await hint('h','오늘 뭐 하세요');ok(/존댓말로 대답/.test(h),'tone: back to 존댓말 after consistent 존댓말');
  s.players.h3={isNpc:false,nick:'무례',pos:[0,0,4]};h=await hint('h3','야 닥쳐 바보냐');ok(/반말로 대답/.test(h),'tone: rude message gets 반말');
  s.npc.stop();global.fetch=rf;}
 // ---- 실제 타이밍(테스트 단축 없음): 첫 대답은 사람처럼 늦게 ----
 {const s=await setup({NPC_REPLY_MS:undefined});
  const r=await say(s,'h','다들 식사하셨나요?',24000);
  console.log('  real timing =>',r.map(c=>s.players[c.id].nick+': '+c.text+' +'+c.dt+'ms').join(' | '));
  const gaps=r.slice(1).map((c,i)=>c.dt-r[i].dt);
  ok(r.length>=2&&r[0].dt>=Math.max(900,humanFirst(r[0].text)-1500)&&r[0].dt<=humanFirst(r[0].text)+1500,'real timing: first NPC reply follows typing speed for '+r[0].text.length+' chars ('+(r[0]&&r[0].dt)+'ms), replies '+r.length);
  ok(gaps.every(g=>g>=3800),'real timing: 2nd NPC at least ~4s after the previous message: '+gaps.join(','));
  ok(new Set(r.map(c=>c.id)).size>=2,'real timing: 2-3 NPCs reply to "다들 식사하셨나요?" ('+new Set(r.map(c=>c.id)).size+')');
  ok(r.length>=2&&r[r.length-1].dt<=24000,'real timing: replies land within about 24s (last at '+(r[r.length-1]&&r[r.length-1].dt)+'ms)');
  s.npc.stop();}
 }catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
 console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);
})();
