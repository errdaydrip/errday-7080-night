// 닉네임 불러 명령: 기차놀이(기다림·뒤에 붙기·출발), 춤추러 가자, 소주 가지고와, 극장·오락실 거절
process.env.NPC_CMD_ACCEPT_P='1';
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms,step=150)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await sleep(step);}return false;};
(async()=>{try{
 const chats=[];const players={};
 const io={emit(ev,d){if(ev==='chat'&&!d.sys)chats.push({...d,at:Date.now()});},to(){return io;}};
 const env={NPC_ID_PREFIX:'npc_',NPC_TARGET:'3',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_SPEED:'14',NPC_DROP_MS:'1500',NPC_CHURN_MS:'99999999',NPC_TRAIN_WAIT_MS:'25000',NPC_CMD_ACCEPT_P:'1'};
 const npc=N.create({io,players,dirty:new Set(),env,look:()=>({}),chatHist:[],getRollerOpen:()=>true,getClubOpen:()=>true,getMusicPlaying:()=>true});
 players.h={isNpc:false,nick:'시형',pos:[0,0,16]};npc.sync();
 await until(()=>npc.debug().length>=2,15000);await sleep(300);
 const D=id=>npc.debug().find(x=>x.id===id);
 const first=npc.debug()[0];const nick=first.nick;
 const say=t=>{chats.push({id:'h',text:t});npc.onChat('h',t);};
 // 기차놀이
 players.h.pos=[10,0,40];players.h.rollerSkates=false;
 say(nick+'야 기차놀이 하자');
 ok(await until(()=>D(first.id).ready,4000),'train: called NPC starts ready mode');
 ok(await until(()=>D(first.id).zone==='roller'&&D(first.id).readyPhase==='wait',40000),'train: NPC goes to rink and waits ('+D(first.id).zone+' '+D(first.id).readyPhase+')');
 await sleep(2500);const p0=D(first.id).pos.slice();await sleep(2500);const p1=D(first.id).pos;
 ok(D(first.id).readyPhase==='wait'&&Math.hypot(p1[0]-p0[0],p1[2]-p0[2])<0.6,'train: waiting NPC does not start moving on its own');
 // 사람이 뒤에서 끌고 가는 상황: NPC 가 사람 앞, 사람이 NPC 뒤에 붙음
 players.h.rollerSkates=true;const np=D(first.id).pos;
 // 사람 위치를 NPC 뒤쪽에 두기 위해 NPC 회전을 모름 → 여러 방향 시도 대신 rot 은 debug 에 없음. 직접 players 에서 읽음
 const rot=players[first.id].rot||0;players[first.id].rot=rot;
 players.h.pos=[np[0]-Math.sin(rot)*1.2,0,np[2]-Math.cos(rot)*1.2];
 ok(await until(()=>D(first.id).readyPhase==='behind',4000),'train: human behind NPC → NPC waits for 출발 ('+D(first.id).readyPhase+')');
 await sleep(1500);ok(D(first.id).readyPhase==='behind','train: still waiting before 출발');
 say('출발');
 ok(await until(()=>D(first.id).readyPhase==='lead',3000),'train: 출발 → NPC leads');
 const q0=D(first.id).pos.slice();await sleep(3000);const q1=D(first.id).pos;
 ok(Math.hypot(q1[0]-q0[0],q1[2]-q0[2])>1,'train: leading NPC moves');
 // 타임아웃
 players.h.pos=[10,0,40];
 const second=npc.debug().find(x=>x.id!==first.id);
 say(second.nick+'야 기차놀이 하자');
 ok(await until(()=>D(second.id).ready,4000),'timeout: second NPC ready');
 ok(await until(()=>!D(second.id).ready,120000),'timeout: gives up after wait');
 // 사람이 앞에서 끌면 뒤에 붙음
 const third=npc.debug().find(x=>x.id!==first.id&&x.id!==second.id)||second;
 if(third!==second){
  say(third.nick+'야 기차놀이 하자');
  await until(()=>D(third.id).readyPhase==='wait',40000);
  const tp=D(third.id).pos;players.h.pos=[tp[0]+1.5,0,tp[2]];players.h.rollerSkates=true;
  const fol=await until(()=>D(third.id).readyPhase==='follow',5000);
  ok(fol,'train: human skating nearby (not behind) → NPC attaches behind human ('+D(third.id).readyPhase+')');
  if(fol){for(let k=0;k<20;k++){players.h.pos=[players.h.pos[0],0,players.h.pos[2]+0.35];await sleep(200);}await sleep(1500);
   const d=Math.hypot(D(third.id).pos[0]-players.h.pos[0],D(third.id).pos[2]-players.h.pos[2]);ok(d<5,'train: NPC follows the human ('+d.toFixed(1)+'m)');}}
 // 춤
 say(nick+'야 춤추러 가자');
 ok(await until(()=>D(first.id).cmd==='dance',5000),'dance: command accepted');
 players.h.pos=[0,0,0];
 ok(await until(()=>D(first.id).zone==='club'&&D(first.id).act==='dance',60000),'dance: NPC goes to club dance floor and dances ('+D(first.id).zone+' '+D(first.id).act+')');
 // 소주
 say(second.nick+'야 소주 가지고와');
 ok(await until(()=>D(second.id).carry==='soju',60000),'fetch: NPC carries 소주 ('+D(second.id).carry+')');
 ok(await until(()=>chats.some(c=>c.id===second.id&&/소주/.test(c.text)&&/여기/.test(c.text)),30000),'fetch: NPC hands over 소주: '+chats.filter(c=>c.id===second.id).map(c=>c.text).join(' | '));
 // 극장
 const before=chats.length;say(nick+'야 극장 가자');await sleep(3000);
 ok(chats.slice(before).some(c=>/거기/.test(c.text)),'theater refused politely: '+chats.slice(before).map(c=>c.text).join(' | '));
 console.log('ALL',JSON.stringify(chats.map(c=>c.text)));
 npc.stop();
}catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);})();
