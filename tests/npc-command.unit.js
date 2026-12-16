// NPC 명령(이리와·따라와·갖고와·앉아·춤춰·그만) + 말투(반말/존댓말) 단위 테스트 — 서버 로직만 (브라우저 없음, 내장 대화 엔진)
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms,step=100)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await sleep(step);}return false;};
(async()=>{try{
 // ---- 말투 감지 / 변환 ----
 const D=N.detectStyle;
 ok(D('뭐해요')==='formal'&&D('안녕하세요')==='formal'&&D('감사합니다')==='formal'&&D('네')==='formal'&&D('좋네요 ㅋㅋ')==='formal','detectStyle: 요/니다/세요 → 존댓말');
 ok(D('뭐해')==='casual'&&D('이리와')==='casual'&&D('밥먹자')==='casual'&&D('어디야')==='casual'&&D('고마워 ㅎㅎ')==='casual'&&D('좋네')==='casual','detectStyle: 해/야/자/와/어 → 반말');
 ok(D('ㅋㅋ')===null&&D('ㅇㅇ')===null&&D('ㅎㅇ')===null&&D('안녕')===null,'detectStyle: ambiguous short talk → null');
 const A=N.adaptStyle;
 ok(A('저 포차에서 한잔중이에요','casual')==='나 포차에서 한잔중이야','adaptStyle casual: '+A('저 포차에서 한잔중이에요','casual'));
 ok(A('넵 갈게요 ㅋㅋ','casual')==='넵 갈게 ㅋㅋ'&&A('그쵸','casual')==='그지','adaptStyle casual endings');
 ok(A('소주 땡기네 ㅋㅋ','formal')==='소주 땡기네요 ㅋㅋ'&&A('어디야','formal')==='어디예요'&&A('ㅇㅇ','formal')==='넵'&&A('나는 닭발 좋아','formal')==='저는 닭발 좋아요','adaptStyle formal endings');
 // 내장 폴백: 주요 응답이 반말/존댓말 두 가지로 나옴
 const b=N.createBuiltin();let polite=0,plain=0,n=0;
 for(let i=0;i<60;i++){const c=b({persona:'social',text:'안녕',userNick:'a',song:'x',hour:12,zone:'club',style:'casual'}).text,f=b({persona:'social',text:'안녕',userNick:'a',song:'x',hour:12,zone:'club',style:'formal'}).text;if(/요$/.test(c.replace(/[ㅋㅎ\s]+$/,'')))polite++;if(/(요|니다)$/.test(f.replace(/[ㅋㅎ\s]+$/,'')))n++;plain++;}
 ok(polite===0,'built-in casual replies never end in 요 ('+polite+'/60)');
 const cmdKinds=['come','follow','fetch','sit','dance','stop','refuse','deliver'];let badc=0,badf=0;
 for(const k of cmdKinds)for(let i=0;i<10;i++){const c=b.command({kind:k,persona:'dancer',style:'casual',item:'맥주'}),f=b.command({kind:k,persona:'dancer',style:'formal',item:'맥주'});if(!c||/\{|요$/.test(c))badc++;if(!f||/\{/.test(f)||!/요/.test(f))badf++;}
 ok(badc===0&&badf===0,'command lines exist in both 반말/존댓말 ('+badc+','+badf+')');
 // ---- 명령 파서 ----
 const P=N.parseCommand,pc=t=>(P(t)||{}).cmd;
 ok(pc('이리와')==='come'&&pc('이리 좀 와봐')==='come'&&pc('여기로 와')==='come'&&pc('와봐')==='come'&&pc('오세요')==='come'&&pc('어서오세요')===undefined,'parse: 이리와/와봐/여기로 와/오세요 → come (어서오세요 제외)');
 ok(pc('따라와')==='follow'&&pc('따라오세요')==='follow'&&pc('같이 가자')==='follow','parse: 따라와/따라오세요/같이 가자 → follow');
 ok(pc('그만')==='stop'&&pc('이제 됐어')==='stop'&&pc('가봐')==='stop'&&pc('저리가')==='stop','parse: 그만/이제 됐어/가봐/저리가 → stop');
 ok(pc('앉아')==='sit'&&pc('춤춰')==='dance'&&pc('저 앉아도 돼요?')===undefined,'parse: 앉아/춤춰');
 ok(P('맥주 갖고와').item.kind==='beer'&&P('소주 사다줘').item.kind==='soju'&&P('닭발 가져와').item.kind==='dakbal'&&P('치킨 사와').item.kind==='chicken','parse: 갖고와/사다줘 + 아이템(맥주·소주·닭발·치킨)');
 const unk=P('떡볶이 사다줘');ok(unk.cmd==='fetch'&&unk.item.kind==='beer'&&unk.item.found===false,'parse: unknown item → default 맥주');
 // ---- 프롬프트 힌트 ----
 const ai=N.createAI({GEMINI_API_KEY:'k'},null);const base={npc:'떡볶이',persona:'chic',text:'x',userNick:'시형',song:'',hour:1,history:[]};
 let sp=ai.buildPrompt({...base,mode:{style:'casual'}}).sys;ok(/반말로 대답/.test(sp)&&!/존댓말로 대답/.test(sp),'prompt: 반말 힌트');
 sp=ai.buildPrompt({...base,mode:{style:'formal'}}).sys;ok(/존댓말로 대답/.test(sp),'prompt: 존댓말 힌트');
 sp=ai.buildPrompt({...base,mode:{command:{cmd:'fetch',accept:true,label:'맥주 '}}}).sys;ok(/부탁을 수락하는 짧은 대답/.test(sp)&&/맥주/.test(sp),'prompt: 명령 수락 힌트');
 sp=ai.buildPrompt({...base,mode:{command:{cmd:'come',accept:false}}}).sys;ok(/가볍게 거절/.test(sp),'prompt: 명령 거절 힌트');

 // ---- 서버 동작 ----
 const chats=[],carries=[];
 const players={};const io={emit(ev,d){if(ev==='chat'&&!d.sys)chats.push({...d,at:Date.now()});if(ev==='carry')carries.push({...d,at:Date.now()});},to(){return io;}};
 const env={NPC_ID_PREFIX:'npc_',NPC_TARGET:'2',NPC_REPLY_MS:'20-40',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_SPEED:'12',NPC_FOLLOW_MS:'9000',NPC_DROP_MS:'1500',NPC_CHURN_MS:'99999999'};
 const npc=N.create({io,players,dirty:new Set(),env,look:()=>({}),chatHist:[]});
 players.h={isNpc:false,nick:'시형',pos:[0,0,0]};npc.sync();
 await until(()=>npc.debug().length>=1,15000);await sleep(300);
 const dbg=()=>npc.debug().find(d=>d.nick!=='얼봇')||npc.debug()[0]; // 얼봇은 명령을 받지 않으므로 일반 NPC 대상
 const me=players.h;
 const dist=()=>Math.hypot(players[dbg().id].pos[0]-me.pos[0],players[dbg().id].pos[2]-me.pos[2]);
 const nick=()=>players[dbg().id].nick;const zone=()=>dbg().zone;
 const spots=()=>N.SPOTS[zone()].map((s,i)=>({i,x:s[0],z:s[1],k:s[2]})).filter(s=>!['door','rdoor','gear'].includes(s.k));
 const farSpot=(minD)=>{const q=players[dbg().id].pos;const c=spots().filter(s=>Math.hypot(s.x-q[0],s.z-q[2])>=minD).sort((a,b)=>Math.hypot(b.x-q[0],b.z-q[2])-Math.hypot(a.x-q[0],a.z-q[2]));return c[0]||spots()[0];};
 const placeFar=()=>{const s=farSpot(7);me.pos=[s.x,0,s.z];};
 const say=async(txt)=>{const before=chats.length;npc.onChat('h',txt);await until(()=>chats.length>before,3000);return chats.slice(before).map(c=>c.text).join(' | ');};
 // 1) 이리와: 사람 옆(개인공간 ~1.8m)으로 와서 머묾
 placeFar();const d0=dist();let r=await say(nick()+' 이리와');
 ok(/갈게|간다|금방|가는/.test(r),'come: accept line (default 존댓말): '+r);
 const near=await until(()=>dist()<=2.4,15000,150);const dn=dist();
 ok(near&&dn>=1.2,'come: NPC walked next to the person (from '+d0.toFixed(1)+'m to '+dn.toFixed(1)+'m, personal space 1.2–2.4)');
 await sleep(1500);ok(dist()<=2.6&&dbg().cmd!==undefined,'come: stays beside the person for a while ('+dist().toFixed(1)+'m)');
 // 2) 따라와: 사람이 움직이면 따라다님, 극장(구역 밖)으로 가면 안 따라감
 r=await say(nick()+' 이리 와주세요');ok(true,'(formal come) '+r);await sleep(300);
 r=await say(nick()+' 따라오세요');ok(/요/.test(r),'follow: formal accept line ends politely: '+r);
 for(const k of [1,2]){const s=farSpot(8);me.pos=[s.x,0,s.z];const f=await until(()=>dist()<=5.2,15000,150);ok(f,'follow: NPC follows the person (leg '+k+', '+dist().toFixed(1)+'m)');}
 ok(dbg().cmd==='follow','follow: command active');
 const zBefore=zone();me.pos=[95,0,95]; // 극장·오락실 같은 구역 밖
 await sleep(3500);const q=players[dbg().id].pos;ok(zone()===zBefore&&Math.hypot(q[0]-95,q[2]-95)>40,'follow: NPC does not follow into non-NPC area (stays near the entrance)');
 await until(()=>!dbg().cmd,12000,200);ok(!dbg().cmd,'follow: ends by itself after a while');
 // 그만
 {const s=farSpot(6);me.pos=[s.x,0,s.z];}r=await say(nick()+' 따라와');await sleep(500);ok(dbg().cmd==='follow','follow again');
 r=await say(nick()+' 그만 이제 됐어');ok(/알았|쉴게|놀러/.test(r),'stop: accept line: '+r);await sleep(600);ok(!dbg().cmd,'stop: follow ended');
 // 3) 갖고와
 {const s=farSpot(6);me.pos=[s.x,0,s.z];}carries.length=0;const c0=chats.length;
 r=await say(nick()+' 소주 갖고와');ok(/소주/.test(r),'fetch: accept mentions 소주: '+r);
 const got=await until(()=>carries.some(c=>c.kind==='soju'),40000,200);ok(got,'fetch: NPC picks up 소주 (carry event)');
 const dl=await until(()=>chats.slice(c0+1).some(c=>/여기/.test(c.text)&&/소주/.test(c.text)),40000,200);ok(dl,'fetch: delivers with "여기요/여기" line: '+(chats.slice(c0+1).map(c=>c.text).join(' | ')));
 ok(dist()<=3.2,'fetch: standing next to the person when handing over ('+dist().toFixed(1)+'m)');
 const dropped=await until(()=>carries.some(c=>c.kind===null&&c.at>carries.find(x=>x.kind==='soju').at),8000,200);ok(dropped,'fetch: item put down afterwards');
 // 아이템 못 알아들으면 맥주
 await say(nick()+' 그만');await sleep(300);{const s=farSpot(6);me.pos=[s.x,0,s.z];}carries.length=0;
 r=await say(nick()+' 떡볶이 사다줘');ok(/맥주/.test(r),'fetch: unknown item → 맥주: '+r);
 ok(await until(()=>carries.some(c=>c.kind==='beer'),40000,200),'fetch: carries 맥주 by default');
 await until(()=>!dbg().cmd||dbg().cmd==='come',2000);await say(nick()+' 그만');await sleep(300);
 // 4) 앉아 / 춤춰 / 거절
 me.pos=[95,0,95];const p0=players[dbg().id].pos.slice();r=await say(nick()+' 이리와');ok(/못 가|좀 그런|어렵|곤란|그렇다|그래요/.test(r),'refuse: unreachable person (non-NPC area): '+r);await sleep(800);
 ok(!dbg().cmd&&Math.hypot(players[dbg().id].pos[0]-95,players[dbg().id].pos[2]-95)>40,'refuse: no command started, NPC did not go to the person');
 {const s=farSpot(6);me.pos=[s.x,0,s.z];}
 if(zone()==='club'||zone()==='pocha'){r=await say(nick()+' 앉아');ok(/앉/.test(r)||/그래|좀/.test(r),'sit: reply: '+r);await sleep(300);}
 npc.stop();
 }catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
 console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);
})();
