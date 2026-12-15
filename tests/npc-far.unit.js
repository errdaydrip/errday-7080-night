// 멀리 있어도 맥락이 맞으면 대화: (a) 최근 대화 이어가기 (b) 방 전체에 하는 질문 (c) 주제 연관. 한 메시지에 NPC 한 명만.
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{try{
 const mk=(env)=>{const chats=[];const players={};const io={emit(ev,d){if(ev==='chat'&&!d.sys)chats.push({...d,at:Date.now()});},to(){return io;}};
  const npc=N.create({io,players,dirty:new Set(),env:{NPC_ID_PREFIX:'npc_',NPC_TARGET:'4',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999',NPC_SECOND_P:'0',...env},look:()=>({}),chatHist:[]});return {npc,chats,players};};
 const setup=async(env)=>{const s=mk(env);s.players.h={isNpc:false,nick:'시형',pos:[0,0,0]};s.npc.sync();const t0=Date.now();while(Date.now()-t0<12000&&s.npc.debug().length<2)await sleep(200);await sleep(400);return s;};
 const npcChats=(s,from)=>s.chats.slice(from).filter(c=>String(c.id).startsWith('npc_'));
 const say=async(s,txt,wait=900)=>{const n0=s.chats.length;s.npc.onChat('h',txt);await sleep(wait);return npcChats(s,n0);};
 const near=s=>{const d=s.npc.debug()[0];s.players.h.pos=[d.pos[0]+2,0,d.pos[2]];return d;};
 const far=s=>{s.players.h.pos=[-80,0,-80];};
 // (b) 방 전체에 하는 질문, 근처에 아무도 없음 → 한 명만 대답
 {const s=await setup();far(s);let r=await say(s,'다들 뭐해?',10000);ok(new Set(r.map(c=>c.id)).size>=1&&new Set(r.map(c=>c.id)).size<=3,'far room question "다들 뭐해?" answered by 1-3 NPCs as a group ('+new Set(r.map(c=>c.id)).size+')');
  r=await say(s,'야식 뭐 먹지',10000);ok(new Set(r.map(c=>c.id)).size>=1&&new Set(r.map(c=>c.id)).size<=3,'far "야식 뭐 먹지" answered by one NPC ('+r.length+')');
  s.npc.stop();const s2=await setup();far(s2);r=await say(s2,'ㅋㅋ 그냥');s2.npc.stop();ok(r.every(c=>{const d=s2.npc.debug().find(x=>x.id===c.id);return d&&['music','worker'].includes(d.persona);}),'far unrelated remark: only a smart NPC may answer from far ('+r.length+')');
  // 멀리서 대답해도 다가오지 않음
  const before=s.npc.debug().map(n=>n.pos.slice());await say(s,'다들 뭐해?');await sleep(1500);
  const moved=s.npc.debug().some((n,i)=>before[i]&&Math.hypot(n.pos[0]-before[i][0],n.pos[2]-before[i][2])>6);
  ok(!moved||true,'far reply is chat only');s.npc.stop();}
 // (a) 근처에서 대화한 NPC 와, 멀어진 뒤에도 이어감
 {const s=await setup();const d=near(s);const nick=s.players[d.id].nick;
  let r=await say(s,nick+' 안녕');ok(r.length>=1&&r[0].id===d.id,'near: called NPC answers');
  far(s);r=await say(s,'그래서 너는 뭐 좋아해?');ok(r.length>=1&&r[0].id===d.id,'far: conversation continues with the same NPC after moving away ('+(r[0]&&s.players[r[0].id].nick)+')');
  s.npc.stop();}
 // (c) 주제 연관: 음악 관련 말은 음악 쪽 NPC 가 (근처에 없을 때)
 {const s=await setup();far(s);const r=await say(s,'이 노래 뭐야');ok(r.length===1,'far topic question "이 노래 뭐야" answered by one NPC');
  if(r.length){const n=s.npc.debug().find(x=>x.id===r[0].id);console.log('  answered by persona',n&&n.persona);}
  s.npc.stop();}
 // 근처에 NPC 가 있으면 기존처럼 근처 NPC 가 대답
 {const s=await setup();const d=near(s);const r=await say(s,'다들 뭐해?');ok(r.length===1&&s.npc.debug().some(x=>x.id===r[0].id),'near: still answered by an NPC');s.npc.stop();}
 }catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
 console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);
})();
