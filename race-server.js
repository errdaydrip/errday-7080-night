'use strict';
// Authoritative rental ownership, drive inputs, race progress and opponents.
const C=require('./public/race-core.js'), Coast=require('./public/coast.js');
module.exports=function attachRace({io,players,dirty,emitVenue,notifyTransfer}){
 const cars=new Map(),sessions=new Map(),inputs=new Map(),driver=new Set(),invites=new Map(),matches=new Map();let matchSeq=0;
 const inRace=p=>p&&C.inside(p.pos?.[0]),byId=id=>players[id]&&!players[id].gone?players[id]:null;
 const traffic=[];
 function appearance(p){const out={};for(const k of ['gender','style','top','bottom','hair','hairColor','skin','acc','outfit'])if(typeof p[k]==='string')out[k]=p[k];return out}
 const rides=new Map();
 function cruise(dt){
  if(!Object.values(players).some(p=>!p.gone&&!p.isNpc&&inRace(p))){traffic.length=0;return}
  for(let i=0;i<4;i++){
   let v=traffic[i];
   if(!v){
    const model=C.npcModels[Math.floor(Math.random()*C.npcModels.length)],slot=[8,10,13,15][i];
    v=traffic[i]={...C.vehicle(model,C.models[model].color,C.parking(C.lots[0],slot)),slot,id:'cruise:'+i,nick:['여울','태오','윤슬','호진'][i],ai:true,road:C.courses[i%2],reverse:false,phase:'pickup',wait:6+i*4,laps:0};
   }
   v.wait-=dt;
   if(v.phase==='away'){
    if(v.wait>0)continue;
    const model=C.npcModels[Math.floor(Math.random()*C.npcModels.length)];
    Object.assign(v,C.vehicle(model,C.models[model].color,C.parking(C.lots[0],v.slot)),{phase:'pickup',wait:7,laps:0});
   }
   if(v.phase==='pickup'){
    if(v.wait>0)continue;v.phase='park';v.wait=1.5;
   }
   if(v.phase==='park'){
    if(v.wait>0)continue;
    if(!v.reverse&&v.laps>=2){v.phase='away';v.wait=7+i;continue}
    if(!v.reverse)v.road=C.courses[(i+v.laps)%2];
    v.phase='exit';v.driving=true;v.s=0;
   }
   if(v.phase==='road'){
    v.speed=14+2*i;v.s=Math.min(v.road.len,v.s+v.speed*dt*C.travelScale(v.speed));
    const a=C.directed(v.road,v.s,v.reverse);
    Object.assign(v,{x:a.x-1.4*Math.cos(a.yaw),z:a.z+1.4*Math.sin(a.yaw),y:a.y,yaw:a.yaw});
    if(v.s>=v.road.len)v.phase='arrive';
   }else{
    const arriving=v.phase==='arrive',l=v.road.lots[Number(arriving!==v.reverse)],p=arriving?C.parking(l,v.slot):C.directed(v.road,0,v.reverse);
    const x=p.x-v.x,z=p.z-v.z,d=Math.hypot(x,z);v.speed=4;
    if(d<.22){
     if(!arriving){v.phase='road';continue}
     Object.assign(v,p,{speed:0,vx:0,vz:0,phase:'park',driving:false,wait:9+i*2,reverse:!v.reverse});
     if(!l.top)v.laps++;continue;
    }
    v.yaw=Math.atan2(x,z);v.x+=x/d*Math.min(d,4*dt*C.travelScale(4));v.z+=z/d*Math.min(d,4*dt*C.travelScale(4));
   }
   v.vx=v.speed*Math.sin(v.yaw);v.vz=v.speed*Math.cos(v.yaw);
  }
 }
 const pubCar=c=>({approach:c.phase==='pickup'?C.clamp(1-c.wait/6,.001,1):c.phase==='park'?1:undefined,id:c.id,owner:c.owner,nick:c.nick,model:c.model,color:c.color,wheelColor:c.wheelColor,x:c.x,y:c.y,z:c.z,yaw:c.yaw,vx:c.vx,vz:c.vz,speed:c.speed,slip:c.slip,driving:!!c.driving,ai:!!c.ai});
 function publicState(){
  return {rides:[...rides.values()],traffic:traffic.filter(v=>v.phase!=='away').map(pubCar),cars:[...cars.values()].map(pubCar),races:[...sessions.values()].map(r=>({key:r.key,course:r.course,reverse:r.reverse,start:r.start,phase:r.phase,winner:r.winner||null,results:[...r.racers].map(([id,e])=>({id,nick:e.nick,model:e.model,progress:e.progress,finished:e.finished||0,forfeit:!!e.forfeit})).sort((a,b)=>(a.forfeit-b.forfeit)||(!!b.finished-!!a.finished)||(a.finished&&b.finished?a.finished-b.finished:b.progress-a.progress))})),now:Date.now()};
 }
 const publish=()=>emitVenue('race',false,'race:state',[publicState()]);
 const fail=(ack,msg)=>ack({ok:false,msg});
 function place(id,v){const p=players[id];if(!p)return;p.pos=[C.OFFSET+v.x,v.y,v.z];p.rot=v.yaw||0;p.dance=0;dirty.add(id);}
 function arrive(id,r){
  const b=C.lots[r.to];rides.delete(id);driver.delete(id);inputs.delete(id);
  place(id,{...b.lift,z:b.lift.z+(b.top?-3:3)});io.to(id).emit('race:arrived',players[id].pos);publish();
 }
 function sessionOf(id){return [...sessions.values()].find(r=>r.racers.has(id)&&!r.racers.get(id).forfeit&&r.phase!=='done');}
 function forfeit(id){const r=sessionOf(id);if(r){const e=r.racers.get(id);if(!e.finished)e.forfeit=true;}}
 function release(id){rides.delete(id);cancelBattle(id);forfeit(id);cars.delete(id);inputs.delete(id);driver.delete(id);}
 function lotNearCar(c){return C.lotAt(c.x,c.z,1)}
 function gridDistance(idx){return 7+Math.floor(idx/2)*6;}
 function grid(r,idx){
  const c=C.courseBy(r.course),p=C.directed(c,gridDistance(idx),r.reverse),lane=idx%2?2.25:-2.25;
  return {x:p.x+Math.cos(p.yaw)*lane,z:p.z-Math.sin(p.yaw)*lane,y:p.y,yaw:p.yaw};
 }
 function ackFn(ack){return typeof ack==='function'?ack:()=>{}}
 function rentSpot(lot,ignore,model=16){
  for(const i of (lot.course?[6,7,5,4,3,2,1,0]:[1,0,2,3,4,5,6,7]).concat([8,9,10,11,12,13,14,15])){if(C.reserved(lot,i)||lot.taxi.slot===i||[8,10,13,15].includes(i))continue;const pos=C.parking(lot,i);if([...cars.values(),...traffic.filter(v=>v.phase!=='away')].every(c=>c.id===ignore||Math.hypot(c.x-pos.x,c.z-pos.z)>4.7)&&Object.entries(players).every(([id,p])=>p.gone||!inRace(p)||driver.has(id)||Math.abs(p.pos[1]-pos.y)>2.25||C.carGap({...pos,model},p.pos[0]-C.OFFSET,p.pos[2])>=.38))return pos}
  return null;
 }
 function eligible(id){const c=cars.get(id),p=byId(id);return inRace(p)&&!p.seat&&c?.driving&&c.speed<2&&!sessionOf(id)?C.meetNear(c.x,c.z):null}
 function busy(id){return !!sessionOf(id)||[...invites.values()].some(v=>v.from===id||v.to===id)||[...matches.values()].some(v=>v.host===id||v.guest===id)}
 function cancelBattle(id){for(const [token,v] of invites){if(v.from===id||v.to===id){invites.delete(token);io.to(v.from===id?v.to:v.from).emit('race:battleNotice','배틀 신청이 취소되었습니다.')}}for(const [token,v] of matches){if(v.host===id||v.guest===id){matches.delete(token);const other=v.host===id?v.guest:v.host;if(other)io.to(other).emit('race:battleNotice','배틀 준비가 취소되었습니다.');}}}
 function connect(s){
  s.on('race:sync',()=>{if(!inRace(byId(s.id)))return;
   const crew=Object.values(players).filter(p=>p.isNpc&&!p.gone&&!p.robot&&['basic','suit','disco','hanbok','aerobic'].includes(p.style)).slice(0,3);
   s.emit('race:crew',crew.map(appearance));s.emit('race:state',publicState())});
  s.on('race:enter',(q,ack)=>{ack=ackFn(ack);const p=byId(s.id);if(!p)return fail(ack,'먼저 입장해 주세요.');
   // Destination is reached by a taxi or the dedicated racing link, not an arbitrary move packet.
   if(!inRace(p)&&!(/^(TAXI-|CAB-|SNOWCAB-)/.test(p.seat||''))&&!q?.direct)return fail(ack,'택시에서 N타워를 선택해 주세요.');
   if(inRace(p)&&driver.has(s.id))return fail(ack,'차량에서 먼저 내려 주세요.');
   if(inRace(p)&&!C.taxiSeats.some(v=>v.id===p.seat))return fail(ack,'택시를 이용해 주세요.');
   const prior=p.pos.slice();release(s.id);const v=C.spawn(q?.course===1?1:0,false);p.seat=null;p.rollerSkates=false;delete p.skiKit;place(s.id,v);notifyTransfer(s,p,prior);ack({ok:true,pos:p.pos,rot:p.rot});publish();
  });
  s.on('race:exit',(dest,ack)=>{if(typeof dest==='function'){ack=dest;dest='night'}ack=ackFn(ack);const p=byId(s.id);if(!inRace(p))return fail(ack,'N타워가 아닙니다.');
   if(!C.taxiSeats.some(v=>v.id===p.seat))return fail(ack,'택시를 이용해 주세요.');
   const prior=p.pos.slice();release(s.id);p.seat=null;p.pos=dest==='sea'?[Coast.taxiArrive[0],0,Coast.taxiArrive[1]]:dest==='ski'?[-500,0,259]:[6.6,0,22.2];p.rot=dest==='sea'?0:Math.PI;p.dance=0;dirty.add(s.id);notifyTransfer(s,p,prior);ack({ok:true,pos:p.pos,rot:p.rot});publish();
  });
  s.on('race:cafe',(kind,ack)=>{
   ack=ackFn(ack);const p=byId(s.id);
   if(!inRace(p)||driver.has(s.id)||!['coffee','ramen'].includes(kind)||(p.seat?!C.cafeSeats.some(v=>v.id===p.seat&&Math.hypot(v.x-p.pos[0],v.z-p.pos[2])<1):!C.station(p.pos[0]-C.OFFSET,p.pos[2],'cafe',6)))return fail(ack,'정상 카페에 가까이 와 주세요.');
   if(Date.now()-(s.data.cafeAt||0)<2300)return fail(ack,'잠시 후 다시 주문해 주세요.');
   s.data.cafeAt=Date.now();emitVenue('race',false,'race:snack',[{id:s.id,kind}]);ack({ok:true});
  });
  s.on('race:lift',(to,ack)=>{
   ack=ackFn(ack);const p=byId(s.id),from=inRace(p)&&C.lots.find(l=>Math.hypot(l.lift.x+C.OFFSET-p.pos[0],l.lift.z-p.pos[2])<6);
   if(!from||!Number.isInteger(to)||!C.lots[to]||from.id===to||p.seat||driver.has(s.id)||busy(s.id))return fail(ack,'승강장에서 목적지를 골라 주세요.');
   const ride={id:s.id,from:from.id,to,start:Date.now(),duration:from.top&&to?14500:21000};
   rides.set(s.id,ride);driver.add(s.id);place(s.id,C.cableRider(from,C.lots[to],0));ack({ok:true,ride});publish();
  });
  s.on('race:skipLift',ack=>{ack=ackFn(ack);const r=rides.get(s.id);if(!r||!inRace(byId(s.id)))return fail(ack,'케이블카 탑승 중에만 스킵할 수 있어요.');arrive(s.id,r);ack({ok:true});});
  s.on('race:rent',(q,ack)=>{ack=ackFn(ack);const p=byId(s.id);if(!inRace(p)||p.seat||driver.has(s.id))return fail(ack,'매장에 걸어서 방문해 주세요.');
   const lot=C.shopNear(p.pos[0]-C.OFFSET,p.pos[2]);if(!lot)return fail(ack,'렌터카 샵 가까이에서 주문해 주세요.');
   if(!Number.isInteger(q?.model)||!C.models[q.model]||!C.validColor(q.color)||(q.wheelColor!==undefined&&!C.validColor(q.wheelColor)))return fail(ack,'차종과 색상을 선택해 주세요.');
   if(sessionOf(s.id))return fail(ack,'진행 중인 레이스를 종료해 주세요.');
   const pos=rentSpot(lot,s.id,q.model);if(!pos)return fail(ack,'빈 주차 공간이 없습니다.');
   release(s.id);const c={...C.vehicle(q.model,q.color,pos,q.wheelColor),id:s.id,owner:s.id,nick:p.nick,driving:false};cars.set(s.id,c);ack({ok:true,car:pubCar(c)});publish();
  });
  s.on('race:return',ack=>{ack=ackFn(ack);const p=byId(s.id);if(!inRace(p)||driver.has(s.id)||!C.shopNear(p.pos[0]-C.OFFSET,p.pos[2]))return fail(ack,'매장에서 반납할 수 있어요.');release(s.id);ack({ok:true});publish();});
  s.on('race:board',ack=>{ack=ackFn(ack);const p=byId(s.id),c=cars.get(s.id);if(!inRace(p)||p.seat||!c||driver.has(s.id)||Math.hypot(p.pos[0]-C.OFFSET-c.x,p.pos[2]-c.z)>4.7)return fail(ack,'렌트한 차량 가까이 이동해 주세요.');
   driver.add(s.id);c.driving=true;c.vx=c.vz=c.speed=0;place(s.id,c);ack({ok:true,car:pubCar(c)});publish();
  });
  s.on('race:off',ack=>{ack=ackFn(ack);const p=byId(s.id),c=cars.get(s.id);if(!inRace(p)||!c||!driver.has(s.id)||c.speed>1.8)return fail(ack,'차를 멈춘 후 내려 주세요.');
   if(sessionOf(s.id))return fail(ack,'레이스가 끝나거나 기권한 후 하차할 수 있어요.');cancelBattle(s.id);
   const q=C.dismount(c,[...C.staticCars,...cars.values(),...traffic.filter(v=>v.phase!=='away')].filter(v=>v!==c));
   if(!q)return fail(ack,'안전하게 내릴 공간이 없어요. 차를 조금 옮겨 주세요.');
   c.driving=false;c.vx=c.vz=c.speed=0;driver.delete(s.id);inputs.delete(s.id);
   place(s.id,q);ack({ok:true,pos:p.pos,rot:p.rot});publish();
  });
  s.on('race:walk',q=>{const p=byId(s.id);if(!inRace(p)||p.seat||driver.has(s.id)||!q||![q.x,q.z,q.yaw].every(Number.isFinite))return;
   const x=q.x,z=q.z,oldX=p.pos[0]-C.OFFSET,oldZ=p.pos[2],dt=Math.min(1,Math.max(.1,(Date.now()-(s.data.raceWalkAt||Date.now()-100))/1000));s.data.raceWalkAt=Date.now();
   const f=C.walkSurface(x,z);if(!f.valid||Math.hypot(x-oldX,z-oldZ)>dt*9+1.5||C.walkCarBlocked([...C.staticCars,...cars.values(),...traffic.filter(v=>v.phase!=='away')],oldX,oldZ,x,z,f.y)){s.emit('race:position',p.pos,p.rot);return;}
   place(s.id,{x,z,y:f.y,yaw:q.yaw});
  });
  s.on('race:input',q=>{if(!driver.has(s.id)||!q||![q.gas,q.steer].every(Number.isFinite))return;inputs.set(s.id,{gas:C.clamp(q.gas,-1,1),steer:C.clamp(q.steer,-1,1),brake:!!q.brake,t:Date.now()});});
  // Challenges are accepted at the same meet-up; the server owns both participants,
  // the invitation lifetime, and the choices offered for that exact parking lot.
  s.on('race:opponents',ack=>{ack=ackFn(ack);const lot=eligible(s.id);if(!lot)return fail(ack,'주차장 모임에서 정차해 주세요.');
   const playersHere=[...cars.values()].filter(c=>c.id!==s.id&&!c.ai&&eligible(c.id)===lot&&!busy(c.id)).map(c=>({id:c.id,nick:c.nick,model:c.model}));
   ack({ok:true,players:playersHere});});
  s.on('race:challenge',(q,ack)=>{ack=ackFn(ack);const lot=eligible(s.id);if(!lot||busy(s.id))return fail(ack,'주차장 모임에서 정차하고 진행 중인 신청을 확인해 주세요.');
   if(q?.npc===true){const token='m'+(++matchSeq);matches.set(token,{token,host:s.id,guest:null,lot,expires:Date.now()+90000});return ack({ok:true,token,modes:C.battleModes(lot)});}
   const to=q?.target;if(typeof to!=='string'||to===s.id||eligible(to)!==lot||busy(to))return fail(ack,'상대방이 같은 주차장에서 대기 중인지 확인해 주세요.');
   const token='i'+(++matchSeq),v={token,from:s.id,to,lot,expires:Date.now()+30000};invites.set(token,v);
   io.to(to).emit('race:invite',{token,nick:byId(s.id).nick,expires:v.expires});ack({ok:true,waiting:true});});
  s.on('race:respond',(q,ack)=>{ack=ackFn(ack);const v=invites.get(q?.token);if(!v||v.to!==s.id||v.expires<Date.now())return fail(ack,'만료된 배틀 신청입니다.');invites.delete(v.token);
   if(q.accept!==true){io.to(v.from).emit('race:battleNotice','배틀 신청이 거절되었습니다.');return ack({ok:true});}
   if(eligible(v.from)!==v.lot||eligible(v.to)!==v.lot||busy(v.from)||busy(v.to)){io.to(v.from).emit('race:battleNotice','상대방이 모임에서 벗어났습니다.');return fail(ack,'두 차량이 같은 주차장에 정차해야 합니다.');}
   const token='m'+(++matchSeq);matches.set(token,{token,host:v.from,guest:v.to,lot:v.lot,expires:Date.now()+90000});
   io.to(v.from).emit('race:choose',{token,modes:C.battleModes(v.lot),nick:byId(v.to).nick});ack({ok:true,waiting:true});});
  s.on('race:chooseCourse',(q,ack)=>{ack=ackFn(ack);const m=matches.get(q?.token);if(!m||m.host!==s.id||m.expires<Date.now())return fail(ack,'만료된 배틀입니다. 다시 신청해 주세요.');
   const mode=C.battleModes(m.lot).find(x=>x.id===q.course&&x.reverse===q.reverse);
   if(!mode)return fail(ack,'이 주차장에서 출발하는 코스를 선택해 주세요.');
   const participants=[m.host,...(m.guest?[m.guest]:[])];
   if(participants.some(id=>eligible(id)!==m.lot||sessionOf(id))){matches.delete(m.token);return fail(ack,'모든 참가자가 주차장에 정차해야 합니다.');}
   const key=mode.id+'/'+Number(mode.reverse)+'/'+m.token,r={key,course:mode.id,reverse:mode.reverse,start:Date.now()+3300,phase:'countdown',racers:new Map(),created:Date.now(),npc:!m.guest};
   for(const id of participants){const p=byId(id),c=cars.get(id);r.racers.set(id,{id,nick:p.nick,model:c.model,progress:0,finished:0,forfeit:false});}
   matches.delete(m.token);sessions.set(key,r);stage(r);ack({ok:true});publish();});
  s.on('race:cancelBattle',ack=>{ack=ackFn(ack);cancelBattle(s.id);ack({ok:true});});
  s.on('race:forfeit',ack=>{ack=ackFn(ack);forfeit(s.id);ack({ok:true});publish();});
  s.on('disconnect',()=>{release(s.id);publish();});s.on('bye',()=>{release(s.id);publish();});
 }
 function clearRace(r){for(const id of r.racers.keys())if(cars.get(id)?.ai)cars.delete(id);sessions.delete(r.key);}
 function stage(r){
  const humans=r.racers.size;
  for(let i=humans;i<(r.npc?4:humans);i++){const id='ai:'+r.key+':'+i,model=C.npcModels[(i*3+r.course*2+4)%C.npcModels.length],def=C.models[model],v=C.vehicle(model,def.color,grid(r,i));const c={...v,id,owner:null,nick:['','문라이더','밤고개','청풍'][i],ai:true,driving:true};cars.set(id,c);r.racers.set(id,{id,nick:c.nick,model,progress:0,finished:0,forfeit:false});}
  let i=0;for(const [id,e] of r.racers){const c=cars.get(id);if(!c)continue;const row=i++;Object.assign(c,grid(r,row),{vx:0,vz:0,speed:0,slip:0,impact:0});e.progress=gridDistance(row);inputs.delete(id);if(!c.ai)place(id,c);}
 }
 function launch(r,now){
  const humans=[...r.racers].filter(([id,e])=>!cars.get(id)?.ai&&byId(id)&&cars.get(id)?.driving&&!e.forfeit);
  if(!humans.length||(!r.npc&&humans.length<2)){for(const [id] of humans)io.to(id).emit('race:battleNotice','상대가 떠나 레이스가 취소되었습니다.');clearRace(r);publish();return;}
  r.phase='run';r.start=now;r.started=now;publish();
 }
 function announceWinner(r){
  if(r.winner)return;
  const winner=[...r.racers].filter(([,e])=>e.finished&&!e.forfeit).sort((a,b)=>a[1].finished-b[1].finished)[0];
  if(!winner)return;const [id,e]=winner;r.winner={id,nick:e.nick,finished:e.finished};
  for(const [who] of r.racers)if(!cars.get(who)?.ai)io.to(who).emit('race:winner',{key:r.key,...r.winner});
 }
 let last=Date.now(),tickN=0;
 setInterval(()=>{
  const now=Date.now(),dt=Math.min(.06,(now-last)/1000);last=now;cruise(dt);
  for(const [id,r] of rides){
   if(!inRace(byId(id))){release(id);continue}
   const t=C.clamp((now-r.start)/r.duration,0,1),b=C.lots[r.to];
   place(id,C.cableRider(C.lots[r.from],b,t));
   if(t>=1)arrive(id,r)
  }
  for(const [token,v] of invites)if(now>v.expires||eligible(v.from)!==v.lot||eligible(v.to)!==v.lot){invites.delete(token);io.to(v.from).emit('race:battleNotice','배틀 신청이 만료되거나 차량이 이동했습니다.');io.to(v.to).emit('race:battleNotice','배틀 신청이 취소되었습니다.');}
  for(const [token,v] of matches)if(now>v.expires||eligible(v.host)!==v.lot||(v.guest&&eligible(v.guest)!==v.lot)){matches.delete(token);io.to(v.host).emit('race:battleNotice','배틀 준비가 취소되었습니다.');if(v.guest)io.to(v.guest).emit('race:battleNotice','배틀 준비가 취소되었습니다.');}
  for(const r of [...sessions.values()]){
   if(r.phase==='countdown'&&now>=r.start)launch(r,now);
   if(r.phase==='done'&&now-r.doneAt>18000)clearRace(r);
   if(r.phase==='run'&&now-r.start>Math.max(240000,(C.courseBy(r.course).len/12+90)*1000)){for(const e of r.racers.values())if(!e.finished)e.forfeit=true;}
  }
  for(const [id,c] of cars){
   if(!c.driving)continue;
   const r=sessionOf(id),e=r?.racers.get(id);
   if(r?.phase==='countdown'){c.speed=c.vx=c.vz=c.slip=0;if(!c.ai)place(id,c);continue;}
   if(c.ai){if(!r||r.phase!=='run'||e.finished||e.forfeit)continue;
    const course=C.courseBy(r.course),before=C.directed(course,e.progress,r.reverse),ahead=C.directed(course,Math.min(course.len,e.progress+11),r.reverse),curve=Math.abs(C.angle(ahead.yaw,before.yaw));
    const target=C.clamp(21+((c.model+3)%4)*1.7-curve*8,7.5,26),speed=(c.speed||0)+(target-(c.speed||0))*Math.min(1,dt*1.4);
    const progress=Math.min(course.len,e.progress+dt*speed*C.travelScale(speed)),p=C.directed(course,progress,r.reverse),lane=1.65*Math.sin(c.model*1.6);
    Object.assign(c,{x:p.x+Math.cos(p.yaw)*lane,z:p.z-Math.sin(p.yaw)*lane,y:p.y,yaw:p.yaw,vx:Math.sin(p.yaw)*speed,vz:Math.cos(p.yaw)*speed,speed,slip:curve*2.3});
    e.progress=progress;if(progress>=course.len-3){e.finished=now;c.speed=c.vx=c.vz=0;const lot=course.lots[r.reverse?0:1],pos=rentSpot(lot,id)||C.parking(lot,0);Object.assign(c,pos);}
    continue;
   }
   const p=byId(id);if(!inRace(p)){release(id);continue;}
   let input=inputs.get(id);if(!input||now-input.t>350||r?.phase==='countdown')input={gas:0,steer:0,brake:true};
   const oldX=c.x,oldZ=c.z;C.step(c,input,dt);
   for(const other of cars.values())if(other!==c&&!other.ai&&Math.hypot(c.x-other.x,c.z-other.z)<1.65&&Math.hypot(oldX-other.x,oldZ-other.z)>=1.65){
    c.x=oldX;c.z=oldZ;c.impact=Math.max(c.impact||0,c.speed*.65);c.vx*=.35;c.vz*=.35;c.speed*=.35;break;
   }
   if(c.impact>=2&&now-(c.lastImpactAt||0)>350){c.lastImpactAt=now;io.to(id).emit('race:impact',{strength:c.impact});}
   if(r?.phase==='run'&&e&&!e.finished&&!e.forfeit){const course=C.courseBy(r.course);e.progress=C.raceProgress(c,course,r.reverse,e.progress);if(e.progress>=course.len-4)e.finished=now;}
   place(id,c);
  }
  for(const r of sessions.values())if(r.phase==='run')announceWinner(r);
  for(const r of sessions.values())if(r.phase==='run'&&([...r.racers.values()].every(e=>e.finished||e.forfeit)||![...r.racers].some(([id,e])=>!cars.get(id)?.ai&&!e.forfeit&&!e.finished))){r.phase='done';r.doneAt=now;for(const [id] of r.racers)if(cars.get(id)?.ai)cars.delete(id);}
  if(++tickN%3===0&&(rides.size||cars.size||sessions.size||traffic.length))publish();
 },33).unref();
 return {connect,release,publicState,driver};
};
