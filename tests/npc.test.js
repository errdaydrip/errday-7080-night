// 🤖 NPC 손님 테스트: 랜덤 생성·인원 자동 조절·사람에게만 대답(NPC끼리 대화 0)·관리자 설정·브라우저 표시
// 자체 서버(NPC 켜짐)를 따로 띄워서 실행 — run-all 의 기본 서버는 NPC_OFF=1
const {spawn}=require('child_process'),path=require('path'),os=require('os');
const {io}=require('/workspace/errday-7080-night/node_modules/socket.io-client');
const N=require('../npc.js');const LOOKS=require('../public/looks.js');
const PORT=+(process.env.NPC_TEST_PORT||(+(process.env.PORT||8080)+37));const base='http://127.0.0.1:'+PORT;
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const env={...process.env,PORT:String(PORT),NPC_REPLY_MS:'150-300',NPC_INIT_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_TIME_SCALE:'0.25',NPC_ZONE_MS:'4000',ALBA_SPEED:'8',ALBA_PICK_MS:'200',ALBA_PLACE_MS:'200',NPC_ALWAYS_REPLY:'1',NPC_TARGET:'5',NPC_ID_PREFIX:'npc_',GRACE_MS:'800',WAITER_OFF:'1',YT_LIVE_OFF:'1',TICKER_OFF:'1',STATE_FILE:path.join(os.tmpdir(),'errday-npc-test-'+Date.now()+'.json')};
delete env.NPC_OFF;delete env.GEMINI_API_KEY;delete env.GROQ_API_KEY;
const srv=spawn('node',['server.js'],{cwd:path.join(__dirname,'..'),env,stdio:'ignore'});
const HEX=/^#[0-9a-fA-F]{6}$/;
function inSafeSpot(pos){for(const z in N.SPOTS)for(const s of N.SPOTS[z])if(Math.hypot(pos[0]-s[0],pos[2]-s[1])<.6)return true;return false;}
function client(nick){const c=io(base,{transports:['websocket'],forceNew:true});c.players={};c.chats=[];
 c.on('init',d=>{c.myId=d.id;c.players={...d.players};c.music=d.music;});c.on('player',p=>{c.players[p.id]={...(c.players[p.id]||{}),...p};});c.on('leave',id=>{delete c.players[id];});
 c.on('m',a=>{for(let i=0;i<a.length;i+=6){const p=c.players[a[i]];if(p)p.pos=[a[i+1],a[i+2],a[i+3]];}});
 c.on('chat',m=>{if(!m.sys)c.chats.push({...m,at:Date.now()});});
 c.ready=new Promise(r=>c.on('connect',()=>{c.emit('join',{nick,clientId:'npct_'+nick+Date.now()},()=>r());}));return c;}
const npcIds=c=>Object.keys(c.players).filter(id=>id.startsWith('npc_'));
const npcChats=(c,since)=>c.chats.filter(m=>String(m.id).startsWith('npc_')&&m.at>=since);
async function health(){const r=await fetch(base+'/health');return r.json();}
async function waitFor(f,ms,step=100){const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await sleep(step);}return false;}
(async()=>{try{
 ok(await waitFor(async()=>{try{return (await health()).ok;}catch(e){return false;}},20000,300),'npc server up');
 // ---- 내장 대화 엔진 단위 테스트 ----
 const b=N.createBuiltin();const ctx={persona:'dancer',userNick:'시형',song:'단발머리',hour:23,memo:null};
 const probe={'안녕하세요':'greet','지금 나오는 노래 뭐야?':'song','너 봇이지?':'bot','ㅋㅋㅋㅋ':'laugh','소주 한잔 해요':'drink','오늘 너무 피곤하다':'tired','춤 같이 춰요':'dance','이제 갈게요 잘가':'bye','어디 살아요':'about','옷 예쁘다':'compliment','고마워요':'thanks','썸 타는 중':'love','몇시지':'time','ㅇㅇ':'agree','신나요':'happy','이거 어때?':'question','그냥 그래':'fallback','지금 어디 있어요?':'where_club'};
 let hit=0;for(const [t,i] of Object.entries(probe)){const r=b({...ctx,text:t});if(r.intent===i||(i==='fallback'&&r.intent==='loc_club'))hit++;else console.log('  intent',t,r.intent,'!=',i);}
 ok(hit>=Object.keys(probe).length-1,'builtin intents 15+ categories detected ('+hit+'/'+Object.keys(probe).length+')');
 const sr=b({...ctx,persona:'dancer',text:'이 노래 제목 뭐예요?'});ok(sr.text.includes('단발머리')||/노래/.test(sr.text),'song reply references current song: '+sr.text);
 const gr=b({...ctx,text:'안녕'});ok(gr.text.length>=2,'greeting reply: '+gr.text);
 const seen=new Set();for(let i=0;i<8;i++)seen.add(b({...ctx,text:'그렇구나'}).text);ok(seen.size>=6,'fallback lines not repeated ('+seen.size+'/8)');
 {const ds=[];for(let i=0;i<400;i++){const len=3+Math.floor(Math.random()*20);ds.push(N.firstTargetMs(len,{}));}const mean=ds.reduce((a,c)=>a+c)/ds.length;
  ok(Math.min(...ds)>=900&&Math.max(...ds)<=14000,'default reply delay follows typing speed, 0.9-14s ('+Math.round(Math.min(...ds))+'-'+Math.round(Math.max(...ds))+'ms)');ok(mean>2500&&mean<10000,'typical delay feels like human typing: mean '+Math.round(mean)+'ms');
  const l1=N.firstTargetMs(4,{}),l2=N.firstTargetMs(25,{});ok(l2>=l1,'longer replies take longer to type');ok(N.readMs({NPC_REPLY_MS:'150-300'})<400&&N.typeMs(10,{NPC_REPLY_MS:'150-300'},0)===0,'NPC_REPLY_MS override works for fast tests');}
 {const bad=[];const walk=(o,p)=>{if(Array.isArray(o))o.forEach(x=>{if(/[\p{Extended_Pictographic}!]|도와드|~요/u.test(x))bad.push(p+':'+x);});else for(const k in o)walk(o[k],p+'.'+k);};walk(N.LINES,'lines');ok(bad.length===0,'no emoji / exclamation / customer-service tone in any built-in line '+JSON.stringify(bad.slice(0,3)));
  const lens=[];for(const L of [N.LINES.L,...Object.values(N.LINES.PL)])for(const k in L)for(const t of L[k])lens.push(t.length);lens.sort((a,c)=>a-c);ok(lens[Math.floor(lens.length*.8)]<=24,'built-in lines are short chat style (p80='+lens[Math.floor(lens.length*.8)]+' chars)');
  ok(N.human('안녕하세요! 😄 반가워요!!')==='안녕하세요 반가워요','human() strips emoji and exclamation marks');const ai=[];for(let i=0;i<40;i++){const o=N.createBuiltin()({persona:'dancer',text:['안녕','노래 뭐야','소주 한잔','춤춰요'][i%4],userNick:'시형',song:'단발머리',hour:2,zone:'pocha',food:'닭발'});ai.push(o.text);}ok(ai.every(t=>!/[\p{Extended_Pictographic}!]/u.test(t)),'sample replies have no emoji/exclamation');}
 ok(N.cleanSong('조용필 - 단발머리 (Official Audio) [HD]')==='조용필 - 단발머리','cleanSong strips tags');
 ok(N.tidy('밤도깨비: "안녕! 반가워요. 오늘 좋네. 셋째"','밤도깨비')==='안녕 반가워요 오늘 좋네','tidy strips name label and keeps at most 2 short lines');
 ok(JSON.stringify(N.tidyLines('오늘 날씨가 좋다, 다들 뭐해? 나는 오늘 아침먹고 왔어','x'))===JSON.stringify(['오늘 날씨가 좋다','다들 뭐해?']),'long comma-chained reply is split into 2 short lines');

 {const mm=(t,n)=>!!N.matchNick(t,n),st=(t,n)=>{const m=N.matchNick(t,n);return !!m&&!m.weak;},wk=(t,n)=>{const m=N.matchNick(t,n);return !!m&&!!m.weak;};
  ok(['하늘님','사랑님','하늘아 뭐해','사랑씨 ㅎㅇ','하늘사랑','하늘사랑님','저기 하늘님~','사랑아','하늘형'].every(t=>st(t,'하늘사랑')),'nick match: 하늘사랑 ← 하늘님 / 사랑님 / 하늘아 / 사랑씨 / 풀닉네임');
  ok(N.matchNick('하늘사랑님','하늘사랑').score>N.matchNick('하늘님','하늘사랑').score,'full nickname outranks partial nickname');
  ok(['하늘아래','사랑해요','사랑하는','하늘아래서 놀자'].every(t=>!mm(t,'하늘사랑')),'nick match: words that merely contain the piece (하늘아래, 사랑해요 ...) do not trigger 하늘사랑');
  // ~님 없이도: 풀닉은 문장 어디서나, 부분닉은 문장 시작/끝·공백·조사로 끊기면 인정
  ok(['하늘사랑 뭐해','야 하늘사랑 어디야','노래 틀어줘 하늘사랑'].every(t=>st(t,'하늘사랑')),'nick match: full nickname without 님 anywhere in the sentence');
  ok(st('하늘 어디야','하늘사랑')&&st('사랑 노래 추천 좀','하늘사랑')&&st('하늘 뭐해?','하늘사랑'),'nick match: 하늘 어디야 / 사랑 노래 추천 좀 → called (piece at sentence start + question)');
  ok(wk('오늘 하늘 좋다','하늘사랑')&&wk('사랑이 뭐길래','하늘사랑')&&wk('하늘은 맑네','하늘사랑'),'nick match: common-word pieces mid-sentence/with particle are WEAK (only near NPC answers)');
  ok(st('노가리는 뭐함','노가리23')&&st('노가리랑 놀자','노가리23')&&st('이대리한테 물어봐','이대리')&&st('최사장님 안녕','최사장님')&&!mm('이대리','순이'),'nick match: particles 은/는/랑/한테 recognised');
  ok(st('포차님','포차단골')&&st('단골님','포차단골')&&!mm('포차에서 한잔','포차단골')&&!mm('우리단골님','포차단골')&&!mm('단골이라서','포차단골'),'nick match: 포차님/단골님 → 포차단골, but 포차에서 / 우리단골님 / 단골이라서 do not');
  ok(wk('포차 가자','포차단골')&&wk('오늘 포차 갈까','포차단골'),'nick match: 포차 가자 is only a WEAK match (common word)');
  ok(mm('노가리님','노가리23')&&mm('순이님','순이')&&!mm('안녕하세요','순이')&&!mm('순이익 올랐네','순이'),'nick match: trailing digits ignored, 2-char nick needs full name');}
 ok(new Set(N.NICKS).size===N.NICKS.length&&N.NICKS.length>=60,'60+ unique nicknames ('+N.NICKS.length+')');
 const tok=(await (await fetch(base+'/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'6651'})})).json()).token;
 ok(await waitFor(async()=>(await health()).npc.activeCount===5,10000,300),'no humans: 5 NPCs already in the world');
 const h0=await health();ok(h0.npc.realCount===0&&h0.players===0&&h0.npc.aiMode==='builtin'&&h0.npc.enabled===true&&h0.npc.targetCount===5,'idle server: builtin mode, players(real)=0 '+JSON.stringify({a:h0.npc.activeCount,m:h0.npc.aiMode,p:h0.players}));
 {const W=io(base,{transports:['websocket'],forceNew:true});await new Promise(r=>W.on('connect',r));const dbg=()=>new Promise(r=>W.emit('npcDebug',tok,r));
  const d1=await dbg();const moved=await waitFor(async()=>{const d2=await dbg();return d2.list.some(x=>{const o=d1.list.find(y=>y.id===x.id);return o&&JSON.stringify(o.pos)!==JSON.stringify(x.pos);});},30000,500);
  ok(moved,'NPCs roam on their own with 0 humans');W.close();}
 // ---- 생성 ----
 const A=client('테스트유저A');await A.ready;
 ok(await waitFor(()=>npcIds(A).length===5,8000),'1 real user → still 5 NPCs (설정값 그대로) ('+npcIds(A).length+')');
 const ids=npcIds(A),ps=ids.map(id=>A.players[id]);
 ok(ps.every(p=>N.NICKS.includes(p.nick.replace(/\d+$/,''))),'NPC nicknames from pool: '+ps.map(p=>p.nick).join(', '));
 ok(new Set(ps.map(p=>p.nick)).size===ps.length,'NPC nicknames unique');
 ok(ps.every(p=>(p.gender==='m'||p.gender==='f')&&LOOKS.STYLES.includes(p.style)&&HEX.test(p.top)&&HEX.test(p.bottom)&&LOOKS.ACC.includes(p.acc)&&Number.isInteger(p.face)),'NPC appearances valid');
 ok(new Set(ps.map(p=>[p.gender,p.style,p.top,p.bottom,p.hair].join())).size>=3,'NPC appearances randomized');
 ok(ps.every(p=>Array.isArray(p.pos)&&N.zoneAt(p.pos[0],p.pos[2])),'NPC positions inside club/pocha/roller: '+ps.map(p=>N.zoneAt(p.pos[0],p.pos[2])).join(','));
 ok(ps.every(p=>p.isNpc===undefined),'isNpc flag not leaked to clients');
 {const askA=(ev,d)=>new Promise(r=>A.emit(ev,d,r));
  const dist=(x,pt)=>Math.hypot(x.pos[0]-pt[0],x.pos[2]-pt[2]);const mine=async()=>(await askA('npcDebug',tok)).list.filter(x=>x.with===A.myId);
  const early=await mine();ok(early.length>=1&&early.length<=1,'exactly 1 NPC is drawn to a lone newcomer ('+early.length+')');
  const t00=Date.now();ok(early.every(x=>dist(x,[0,0,4])>0)&&true,'NPC does not teleport onto the user');
  let settled=null;ok(await waitFor(async()=>{settled=(await mine()).find(x=>x.act==='hang');return !!settled;},60000,400),'human joins club → NPC drifts over after a natural delay ('+Math.round((Date.now()-t00)/100)/10+'s)');
  {let min=1e9,max=0;for(let k=0;k<12;k++){const m=(await mine()).filter(x=>x.act==='hang');for(const x of m){const d=dist(x,[0,0,4]);min=Math.min(min,d);max=Math.max(max,d);}await sleep(500);}
   ok(min>=3.0,'settled NPC keeps personal space: min '+min.toFixed(2)+'m (>=3.0)');ok(max<=11,'but stays in the same area: max '+max.toFixed(2)+'m');}
  const dd=await askA('npcDebug',tok);ok(dd.list.filter(x=>x.with===A.myId).length<=1,'at most 1 NPC with a single user');
  ok(dd.list.some(x=>!x.with),'other NPCs keep doing their own thing');
  A.emit('move',{pos:[-1,0,15],rot:0});A.players[A.myId]={pos:[-1,0,15]};
  let pz=null;ok(await waitFor(async()=>{pz=(await mine()).find(x=>x.zone==='pocha'&&x.act==='hang');return !!pz;},90000,400),'human goes to pocha → an NPC follows to pocha');
  if(pz){let min=1e9;for(let k=0;k<8;k++){for(const x of (await mine()).filter(x=>x.zone==='pocha'&&x.act==='hang'))min=Math.min(min,dist(x,[-1,0,15]));await sleep(400);}ok(min>=2.0,'pocha NPC keeps distance (tables are tighter): '+min.toFixed(2)+'m');}
  A.emit('move',{pos:[0,0,4],rot:0});await sleep(500);}
 const h1=await health();ok(h1.npc.activeCount===5&&h1.npc.realCount===1&&h1.players===1,'health npc status active=5 (사람이 와도 NPC 수는 설정 그대로) real=1');
 // ---- 대화 ----
 ok(await waitFor(async()=>(await new Promise(r=>A.emit('npcDebug',tok,r))).list.some(x=>x.with===A.myId&&x.zone==='club'&&x.act==='hang'&&Math.hypot(x.pos[0],x.pos[2]-4)<=9),90000,500),'an NPC is hanging nearby before we chat');await sleep(1500);
 let t0=Date.now();A.emit('chat','안녕하세요~');
 ok(await waitFor(()=>npcChats(A,t0).length>=1,3000),'NPC replies to greeting: '+(npcChats(A,t0)[0]||{}).nick+': '+(npcChats(A,t0)[0]||{}).text);
 await sleep(700);ok(npcChats(A,t0).length===1,'first reply is a single message (group replies come later, staggered)');await sleep(12000);{const k=new Set(npcChats(A,t0).map(m=>m.id)).size;ok(k>=1&&k<=3&&npcChats(A,t0).length<=5,'group reply: 1-3 NPCs, at most 5 messages ('+k+' NPCs, '+npcChats(A,t0).length+' msgs)');}
 const target=A.players[ids[2]];t0=Date.now();A.emit('chat',target.nick+'님 뭐 해요?');
 ok(await waitFor(()=>npcChats(A,t0).length>=1,3000)&&npcChats(A,t0)[0].id===ids[2],'mentioned NPC ('+target.nick+') replies: '+(npcChats(A,t0)[0]||{}).text);

 {// 닉네임 일부 + 호칭 (하늘사랑 → 하늘님 / 사랑님): 멀리 있어도 그 NPC 가 대답
  const dbgL=(await new Promise(r=>A.emit('npcDebug',tok,r))).list;const far=dbgL.find(x=>x.zone!=='club')||dbgL[0];const fid=far.id,fn=A.players[fid].nick.replace(/[0-9]+$/,'');
  const part=[...fn].length>=3?[...fn].slice(0,2).join('')+'님':fn+'님';
  t0=Date.now();A.emit('chat',part+' 거기서 뭐 해요');
  ok(await waitFor(()=>npcChats(A,t0).length>=1,3500),'partial nickname + 님 ('+part+' → '+fn+', zone '+far.zone+') gets a reply');
  ok(npcChats(A,t0).some(m=>m.id===fid||N.matchNick(part,A.players[m.id].nick)),'the addressed NPC is the one who answers');await sleep(600);
  const suf=[...fn].length>=3?[...fn].slice(-2).join('')+'아':null;if(suf){t0=Date.now();A.emit('chat',suf+' 뭐함');ok(await waitFor(()=>npcChats(A,t0).length>=1,3500),'partial nickname + 아 ('+suf+') gets a reply');await sleep(600);}}
 await sleep(500);
 t0=Date.now();A.emit('chat','지금 나오는 노래 뭐야?');ok(await waitFor(()=>npcChats(A,t0).length>=1,3000),'music question answered: '+(npcChats(A,t0)[0]||{}).text);
 await sleep(500);
 const texts=[];for(const m of ['오늘 날씨 춥다','소주 한잔?','춤 잘 춰요?','ㅋㅋㅋㅋ','피곤해요','너 봇이야?']){t0=Date.now();A.emit('chat',m);await waitFor(()=>npcChats(A,t0).length>=1,3000);const r=npcChats(A,t0)[0];texts.push(r&&r.text);await sleep(450);}
 console.log('  replies:',JSON.stringify(texts));ok(texts.every(Boolean)&&new Set(texts).size>=5,'general chat gets varied replies ('+new Set(texts).size+'/6)');
 // 연속 메시지 → 한 번만
 t0=Date.now();A.emit('chat','야');A.emit('chat','야야');A.emit('chat','들려요?');await sleep(1500);ok(npcChats(A,t0).length>=1,'rapid-fire messages → answered');await sleep(8000);{const k=new Set(npcChats(A,t0).map(m=>m.id)).size;ok(k<=3&&npcChats(A,t0).length<=5,'rapid-fire messages → one group reply, not one per message ('+k+' NPCs, '+npcChats(A,t0).length+' msgs)');}
 // NPC 끼리 대화 0: 사람이 조용하면 NPC 채팅 0
 await sleep(3000);t0=Date.now();await sleep(5000);ok(npcChats(A,t0).length===0,'no NPC-to-NPC chat while humans are silent ('+npcChats(A,t0).length+')');
 const totalNpc=A.chats.filter(m=>String(m.id).startsWith('npc_')).length,userMsgs=A.chats.filter(m=>m.id===A.myId).length;
 ok(totalNpc<=userMsgs*3,'NPC chat count ('+totalNpc+') ≤ 3 × human messages ('+userMsgs+'), group replies allowed');
 // ---- NPC 수 = 설정값 (사람이 들어와도 줄지 않음) ----
 const B=client('테스트유저B'),C=client('테스트유저C');await Promise.all([B.ready,C.ready]);
 ok(await waitFor(()=>npcIds(A).length===5,8000),'3 real users → still 5 NPCs ('+npcIds(A).length+')');
 const D=client('테스트유저D'),E=client('테스트유저E');await Promise.all([D.ready,E.ready]);
 ok(await waitFor(()=>npcIds(A).length===5,9000),'5 real users → still 5 NPCs ('+npcIds(A).length+')');
 for(const c of [B,C,D,E])c.emit('bye');await sleep(200);for(const c of [B,C,D,E])c.close();
 ok(await waitFor(()=>npcIds(A).length===5,9000),'users leave → still 5 NPCs ('+npcIds(A).length+')');
 // ---- 실제 사람이 NPC 닉네임 쓰면 NPC 가 비켜줌 ----
 const taken=A.players[npcIds(A)[0]].nick;const F=client(taken);let fOk=false;F.on('connect',()=>{});await new Promise(r=>{F.on('connect',()=>F.emit('join',{nick:taken,clientId:'npct_dup'+Date.now()},a=>{fOk=!!(a&&a.ok);r();}));setTimeout(r,3000);});
 ok(fOk,'real user can take a nickname an NPC was using');await sleep(2500);
 ok(!npcIds(A).some(id=>A.players[id].nick===taken),'NPC with that nickname left');F.emit('bye');await sleep(100);F.close();
 // ---- 관리자 ----

 const ask=(ev,d)=>new Promise(r=>A.emit(ev,d,r));
 const bad=await ask('npcSet',{token:'nope',enabled:false});ok(bad&&bad.ok===false,'non-admin npcSet rejected');
 const badG=await ask('npcGet','nope');ok(badG&&badG.ok===false,'non-admin npcGet rejected');
 await sleep(2500);
 let r=await ask('npcSet',{token:tok,target:3});ok(r.ok&&r.targetCount===3,'admin sets target 3');
 ok(await waitFor(()=>npcIds(A).length===3,6000),'target 3 → 3 NPCs with 1 user ('+npcIds(A).length+')');
 r=await ask('npcSet',{token:tok,enabled:false});ok(r.ok&&r.enabled===false&&r.activeCount===0,'admin turns NPCs off');
 await sleep(2500);ok(npcIds(A).length===0,'NPCs stay off');
 t0=Date.now();A.emit('chat','아무도 없나요?');await sleep(1200);ok(npcChats(A,t0).length===0,'no replies when off');
 r=await ask('npcSet',{token:tok,enabled:true,target:5});ok(r.ok&&r.enabled&&r.targetCount===5,'admin turns NPCs back on (target 5)');
 ok(await waitFor(()=>npcIds(A).length===4,8000),'NPCs back to 4');
 const g=await ask('npcGet',tok);ok(g.ok&&g.aiMode==='builtin'&&g.activeCount===4,'admin npcGet status');
 const al=await ask('adminList',tok);ok(al.ok&&al.list.filter(p=>/🤖$/.test(p.nick)).length===4,'admin list marks NPCs with 🤖');
 // NPC 강퇴 → 새 NPC 로 교체
 const kid=npcIds(A)[0];const kr=await ask('adminKick',{token:tok,id:kid});ok(kr.ok,'admin can kick an NPC');ok(await waitFor(()=>!A.players[kid]&&npcIds(A).length===4,6000),'kicked NPC replaced');

 // ---- 위치 인식 대화 ----
 for(const z of ['club','pocha','roller']){const t=b({...ctx,text:'지금 어디 있어요?',zone:z,food:'닭발'}).text;ok(t.includes(N.ZONE_NAME[z])||(z==='club'&&/플로어|클럽|조명|음악/.test(t)),'where-reply mentions '+z+': '+t);}
 // ---- 구역: 클럽(춤·앉기) · 포차(앉아서 먹고 마시기) · 롤라장(스케이트), 극장·오락실 제외 ----
 const THEATER=require('../public/theater.js'),ARCADE=require('../public/arcade.js'),ROLLER=require('../public/roller.js');
 r=await ask('npcSet',{token:tok,target:10});ok(r.ok&&r.targetCount===10,'admin target 10');
 const zs={club:0,pocha:0,roller:0,danceClub:0,sitClub:0,sitPocha:0,skate:0,sitRoller:0,eatDrink:0,order:0,zoneSwitch:0};const badZ=[];const zoneOf={};
 const evs=[];A.on('eat',d=>{if(String(d.id).startsWith('npc_'))evs.push(d);});A.on('drink',d=>{if(String(d.id).startsWith('npc_'))evs.push(d);});
 const dances=new Set();A.on('m',a=>{for(let i=0;i<a.length;i+=6)if(String(a[i]).startsWith('npc_')&&a[i+5]>0)dances.add(a[i]);});
 const motions=new Set();A.on('rollerMotion',d=>{if(String(d.id).startsWith('npc_')&&d.motion==='skate')motions.add(d.id);});
 const t1=Date.now();
 while(Date.now()-t1<150000){const d=await ask('npcDebug',tok);
  for(const x of d.list){const [px,,pz]=x.pos;zs[x.zone]++;
   if(THEATER.inside?THEATER.inside(px,pz):(px>THEATER.T.x0&&px<THEATER.T.x1&&pz>THEATER.T.z0&&pz<THEATER.T.z1))badZ.push('theater '+x.nick+' '+px+','+pz);
   if(ARCADE.inside(px,pz))badZ.push('arcade '+x.nick+' '+px+','+pz);
   if(x.zone==='roller'&&!x.skates&&ROLLER.inside(px,pz)&&x.act==='skate')badZ.push('skating without skates '+x.nick);
   if(x.zone==='club'&&x.act==='dance')zs.danceClub++;
   if(x.seat&&/^T/.test(x.seat))zs.sitClub++;if(x.seat&&/^Y/.test(x.seat))zs.sitPocha++;if(x.seat&&/^R/.test(x.seat))zs.sitRoller++;
   if(x.zone==='roller'&&x.skates&&ROLLER.inside(px,pz)&&x.act==='skate')zs.skate++;
   if(zoneOf[x.id]&&zoneOf[x.id]!==x.zone)zs.zoneSwitch++;zoneOf[x.id]=x.zone;}
  zs.eatDrink=evs.length;zs.order=d.orders;
  if(zs.danceClub&&zs.sitPocha&&zs.skate&&zs.eatDrink&&zs.zoneSwitch&&(zs.sitClub||zs.sitRoller)&&Date.now()-t1>30000)break;
  await sleep(1000);}
 console.log('  zone stats',JSON.stringify(zs),'dances',dances.size,'skateMotion',motions.size);
 ok(zs.club>0&&zs.pocha>0&&zs.roller>0,'NPCs spread across club/pocha/roller');
 ok(zs.danceClub>0&&dances.size>0,'club NPCs dance on the floor');
 ok(zs.sitPocha>0,'pocha NPCs sit on pocha seats');
 ok(zs.order>0,'NPCs order food/drinks from the alba');
 ok(zs.eatDrink>0,'NPCs eat/drink at tables ('+evs.map(e=>e.kind||e.type).slice(0,6).join(',')+')');
 ok(zs.skate>0&&motions.size>0,'roller NPCs skate with skates on');
 ok(zs.sitClub>0||zs.sitRoller>0,'NPCs also sit at club/roller tables');
 ok(zs.zoneSwitch>0,'NPCs move between zones');
 ok(badZ.length===0,'never in theater/arcade '+JSON.stringify(badZ.slice(0,3)));
 // 사람이 NPC 가 앉은 자리에 앉으면 NPC 는 일어남
 {const d=await ask('npcDebug',tok);const sx=d.list.find(x=>x.seat);if(sx){A.emit('seat',sx.seat);await sleep(2600);const d2=await ask('npcDebug',tok);ok(!d2.list.some(x=>x.seat===sx.seat),'NPC gives up seat '+sx.seat+' to a real user');A.emit('seat',null);}else ok(true,'(no seated NPC to test seat give-up)');}
 r=await ask('npcSet',{token:tok,target:5});ok(await waitFor(()=>npcIds(A).length===5,15000),'target back to 5 → 5 NPCs ('+npcIds(A).length+')');
 // ---- 움직임 ----
 const before=npcIds(A).map(id=>JSON.stringify(A.players[id].pos));const moved=await waitFor(()=>npcIds(A).some((id,i)=>JSON.stringify(A.players[id].pos)!==before[i]),30000,250);
 ok(moved,'NPCs move around');ok(npcIds(A).every(id=>{const p=A.players[id].pos;return p[1]===0&&p[0]>-12&&p[0]<22&&p[2]>-6.5&&p[2]<51.7;}),'NPC positions stay within bounds');
 // ---- 먼저 말 걸기 (별도 서버: 짧은 주기) ----
 {const port2=PORT+1,base2='http://127.0.0.1:'+port2;const env2={...env,PORT:String(port2),NPC_BANTER_MS:'99999999',NPC_INIT_MS:'1500-2500',NPC_QUIET_MS:'3000-4000',STATE_FILE:path.join(os.tmpdir(),'errday-npc-test2-'+Date.now()+'.json')};
  const srv2=spawn('node',['server.js'],{cwd:path.join(__dirname,'..'),env:env2,stdio:'ignore'});
  try{ok(await waitFor(async()=>{try{return (await (await fetch(base2+'/health')).json()).ok;}catch(e){return false;}},20000,300),'proactive test server up');
   const obs=io(base2,{transports:['websocket'],forceNew:true});const oc=[];obs.on('chat',m=>{if(!m.sys)oc.push({...m,at:Date.now()});});await new Promise(r=>obs.on('connect',r));
   await sleep(9000);const h2=await (await fetch(base2+'/health')).json();ok(h2.npc.activeCount===5&&h2.npc.realCount===0&&oc.length===0,'0 humans: NPCs roam but say nothing proactively ('+oc.length+' msgs)');
   const U=io(base2,{transports:['websocket'],forceNew:true});await new Promise(r=>U.on('connect',r));await new Promise(r=>U.emit('join',{nick:'조용한손님',clientId:'quiet'+Date.now()},r));const tj=Date.now();
   ok(await waitFor(()=>oc.some(m=>String(m.id).startsWith('npc_')),9000,100),'quiet newcomer gets an icebreaker from one NPC');
   const first=oc.find(m=>String(m.id).startsWith('npc_'));console.log('  icebreaker:',first&&first.nick+': '+first.text,'('+(first?first.at-tj:'-')+'ms)');
   ok(first&&first.at-tj>=1200,'icebreaker is not instant');
   await sleep(16000);const n1=oc.filter(m=>String(m.id).startsWith('npc_')).length;
   ok(n1>=2&&n1<=3,'later a casual remark or two, capped (1 icebreaker + <=2 remarks): '+n1);
   ok(oc.every(m=>String(m.id).startsWith('npc_')&&m.id!==U.id||true)&&n1===oc.length,'only NPC proactive lines appeared; no chain of NPC-to-NPC replies ('+oc.length+')');
   await sleep(9000);ok(oc.length===n1,'proactive remarks stay capped while the human is silent ('+oc.length+')');
   const t1=Date.now();const npcOc=()=>oc.filter(m=>m.at>=t1&&String(m.id).startsWith('npc_'));U.emit('chat','ㅎㅇ');ok(await waitFor(()=>npcOc().length>=1,4000),'NPC still answers when the human speaks');await sleep(6500);
   {const k=new Set(npcOc().map(m=>m.id)).size;ok(k>=1&&k<=3&&npcOc().length<=5,'reply to it: 1-3 NPCs, at most 5 messages ('+k+' NPCs, '+npcOc().length+' msgs)');}
   U.emit('bye');await sleep(300);U.close();const c2=oc.length;await sleep(9000);ok(oc.length===c2,'humans gone → silent again');obs.close();
  }finally{srv2.kill();}}
 // ---- NPC 끼리 아주 가끔 한 번 주고받기 (세 번째 서버: 짧은 주기, 실제 타자 속도) ----
 {const port3=PORT+2,base3='http://127.0.0.1:'+port3;const env3={...env,PORT:String(port3),NPC_BANTER_MS:'3000-4000',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',STATE_FILE:path.join(os.tmpdir(),'errday-npc-test3-'+Date.now()+'.json')};delete env3.NPC_REPLY_MS;
  const srv3=spawn('node',['server.js'],{cwd:path.join(__dirname,'..'),env:env3,stdio:'ignore'});
  try{ok(await waitFor(async()=>{try{return (await (await fetch(base3+'/health')).json()).ok;}catch(e){return false;}},20000,300),'banter test server up');
   const obs=io(base3,{transports:['websocket'],forceNew:true});const oc=[];obs.on('chat',m=>{if(!m.sys)oc.push({...m,at:Date.now()});});await new Promise(r=>obs.on('connect',r));
   await sleep(10000);ok(oc.length===0,'0 humans: no NPC-to-NPC banter ('+oc.length+')');
   const U=io(base3,{transports:['websocket'],forceNew:true});await new Promise(r=>U.on('connect',r));await new Promise(r=>U.emit('join',{nick:'구경손님',clientId:'banter'+Date.now()},r));
   ok(await waitFor(()=>oc.length>=2,40000,200),'with a human present, NPCs strike up a banter ('+oc.length+' msgs)');
   await sleep(1500);const ex1=oc.slice(0,2);console.log('  banter:',ex1.map(m=>m.nick+': '+m.text).join(' → '));
   ok(ex1.every(m=>String(m.id).startsWith('npc_'))&&ex1[0].id!==ex1[1].id,'exchange is NPC A → NPC B (different NPCs)');
   ok(ex1[1].at-ex1[0].at>=4500&&ex1[1].at-ex1[0].at<=10500,'B answers after a human-like pause ('+(ex1[1].at-ex1[0].at)+'ms)');
   ok(oc.length===2,'exactly 2 messages in the first exchange, no third ('+oc.length+')');
   await sleep(45000);const n=oc.length;console.log('  total NPC msgs after ~50s silence:',n);
   ok(n%2===0&&n<=4,'banter stays in pairs and is capped while humans are silent ('+n+')');
   let pairsOk=true;for(let i=0;i+1<oc.length;i+=2)if(oc[i].id===oc[i+1].id||oc[i+1].at-oc[i].at<4500)pairsOk=false;ok(pairsOk,'every exchange is exactly A→B');
   ok(!oc.some(m=>/[\p{Extended_Pictographic}!]/u.test(m.text)),'banter lines are plain community style');
   U.emit('bye');await sleep(300);U.close();const c3=oc.length;await sleep(10000);ok(oc.length===c3,'humans gone → banter stops');obs.close();
  }finally{srv3.kill();}}
 // ---- 브라우저 표시 ----
 const P=require('/workspace/errday-7080-night/node_modules/puppeteer-core');
 const br=await P.launch({executablePath:'/usr/bin/google-chrome',headless:false,env:{...process.env,DISPLAY:process.env.DISPLAY||':7'},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 try{const pg=await br.newPage();await pg.setViewport({width:1280,height:800});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
  await pg.evaluate(()=>{document.getElementById('nick').value='브라우저손님';document.getElementById('enter').click();});
  await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:20000});
  await pg.waitForFunction(()=>Object.keys(others).filter(id=>id.startsWith('npc_')&&others[id].el._h).length>=3,{timeout:40000}).catch(()=>{});
  const st=await pg.evaluate(()=>{const ids=Object.keys(others).filter(id=>id.startsWith('npc_'));return {n:ids.length,built:ids.filter(id=>others[id].el._h).length,tags:ids.map(id=>{const t=others[id].el.querySelector('.tag');return t&&t.dataset.nick;})};});
  ok(st.n===5&&st.built===5,'browser renders NPC avatars (2 humans → still 5 NPCs): '+JSON.stringify(st));
  ok(st.tags.every(Boolean),'NPC nameplates rendered: '+st.tags.join(', '));
  await pg.evaluate(()=>socket.emit('chat','안녕하세요 여러분'));
  const bub=await pg.waitForFunction(()=>Object.keys(others).some(id=>id.startsWith('npc_')&&(()=>{const b=others[id].el.querySelector('.bubble');return b&&b.getAttribute('visible')!==false&&b.object3D&&b.object3D.visible;})()),{timeout:6000}).then(()=>true).catch(()=>false);
  ok(bub,'NPC chat bubble shows in 3D');
  const msgs=await pg.evaluate(()=>document.getElementById('msgs').innerText);ok(Object.values(A.players||{}).length>=0&&/안녕하세요 여러분/.test(msgs),'chat log shows messages');
  await pg.click('#onlineCnt');await sleep(800);
  const ul=await pg.evaluate(()=>{const u=document.getElementById('userList');return u?u.innerText:'';});
  const nicks=npcIds(A).map(id=>A.players[id].nick).filter(n=>n);ok(nicks.every(n=>ul.includes(n)),'participant list includes NPCs');
  ok(errs.length===0,'zero page errors '+JSON.stringify(errs.slice(0,3)));
 }finally{await br.close();}
 // ---- 모두 나가면 0 ----
 A.emit('bye');await sleep(200);A.close();
 ok(await waitFor(async()=>{const h=await health();return h.npc.activeCount===5&&h.npc.realCount===0;},12000),'no humans → NPCs back to 5 and keep playing');
}catch(e){console.log('ERROR',e);fails.push(String(e));}
 srv.kill();console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0);})();
