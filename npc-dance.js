'use strict';
// Club geometry in public/world.js, including the player's collision radius.
const tables=[[-7,-4],[-7,2],[-7,7.5],[4.5,6],[0,8.5],[-2.5,3.5]];
function clear(x,z){
 return x>=-10.5&&x<=8.95&&z>=-6.6&&z<=10.7&&
  !(x<-5.25&&z<-6)&&!(x>5.25&&z<-6.25)&&
  tables.every(([tx,tz])=>(x-tx)**2+(z-tz)**2>=1.21);
}
function segment(a,b){
 const dx=b.x-a.x,dz=b.z-a.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));
 for(let i=1;i<=n;i++)if(!clear(a.x+i*dx/n,a.z+i*dz/n))return false;
 return true;
}
// 100 ms frames, including the moments where the client sends no move packets.
function capture(frames){
 if(!Array.isArray(frames)||frames.length>301)return null;
 let best=[],part=[];
 function end(){
  while(part.length&&part.at(-1).y>.06)part.pop();
  if(part.length>best.length&&part.some(f=>f.dance||f.y>.12||
   Math.hypot(f.x-part[0].x,f.z-part[0].z)>.12||Math.abs(f.rot-part[0].rot)>.2))best=part;
  part=[];
 }
 for(const f of frames){
  if(!f||![f.x,f.y,f.z,f.rot].every(Number.isFinite)||!clear(f.x,f.z)||f.y<0||f.y>1.05){end();continue;}
  const prev=part.at(-1);
  if(prev&&(Math.hypot(f.x-prev.x,f.z-prev.z)>1.6||!segment(prev,f)))end();
  if(!part.length&&f.y>.06)continue;
  part.push({...f,dance:[1,2,3].includes(f.dance)?f.dance:0});
 }
 end();
 if(best.length<11)return null;
 const first=best[0];
 return best.map(f=>({...f,x:f.x-first.x,z:f.z-first.z}));
}
function place(clip,pos){
 // Rotate the entire path together with the avatar. Never clamp single frames.
 const offset=Math.random()*Math.PI*2;
 for(let i=0;i<24;i++){
  const angle=i===23?0:offset+i*Math.PI/6;
  const c=Math.cos(angle),s=Math.sin(angle),scale=i<12?1:.88;
  const path=[];
  for(const f of clip){
   const x=pos[0]+scale*(f.x*c+f.z*s),z=pos[2]+scale*(f.z*c-f.x*s);
   const frame={x,z,y:f.y,rot:f.rot+angle,dance:f.dance};
   if(!clear(x,z)||(path.length&&!segment(path.at(-1),frame)))break;
   path.push(frame);
  }
  if(path.length===clip.length)return path;
 }
 return null;
}
function recorder(socket,players,isAdmin,npc,store){
 let demo=null;
 const notify=text=>socket.emit('chat',{sys:true,text});
 const state=()=>demo?{kind:demo.kind,remaining:Math.max(0,demo.end-Date.now())}:{kind:'',remaining:0};
 const publish=()=>socket.emit('motionState',state());
 function stop(){
  if(!demo)return;
  clearInterval(demo.timer);
  demo=null;socket.data.motionRec=false;publish();
 }
 function persist(){
  if(!store)return;
  store.save().then(ok=>{
   if(!ok)notify('저장 실패 · 현재 서버에서만 반영될 수 있어요');
   else if(!store.remote)notify('이 서버에만 저장됐어요');
   else notify('재배포 후에도 유지되도록 저장했어요');
  });
 }
 function save(){
  const {frames,kind}=demo;stop();
  const seconds=kind==='춤'?npc.rememberDance(frames):npc.rememberTrain(frames);
  if(!seconds)return notify(kind==='춤'?'나이트 안에서 1초 이상 움직이거나 춤춰 주세요':'롤라장 안에서 스케이트로 1초 이상 움직여 주세요');
  notify('기록한 '+seconds+'초 동작을 반영했어요');persist();
 }
 function sample(){
  const p=players[socket.id];
  if(!p||p.gone||!isAdmin(socket.data.adminToken))return stop();
  const [x,y,z]=p.pos,train=demo.kind==='기차';
  if(p.seat||(train&&!p.rollerSkates)||(!train&&z>=12))return save();
  demo.frames.push(p.seat||!!p.rollerSkates!==train?null:{x,y,z,rot:p.rot||0,dance:p.dance,motion:p.rollerMotion});
  if(demo.frames.length>=(train?601:301))save();
 }
 socket.once('disconnect',stop);
 function command(text){
  const match=/^\/(춤|기차)(기록|중지|초기화)$/.exec(text.trim());
  if(!match)return false;
  if(!isAdmin(socket.data.adminToken)){stop();notify('관리자 로그인 후 사용할 수 있어요');return true;}
  if(store&&!store.ready()){notify('동작 기록 복원 중이에요 잠시 후 다시 시도해 주세요');return true;}
  const [,kind,cmd]=match;
  if(cmd==='중지'){if(demo?.kind===kind)save();else notify('기록 중인 '+kind+' 동작이 없어요');return true;}
  if(cmd==='초기화'){
   if(demo?.kind===kind)stop();
   if(kind==='춤')npc.resetDance();else npc.resetTrain();
   notify('기본 '+kind+' 동작으로 돌아갑니다');persist();return true;
  }
  if(demo){notify('진행 중인 녹화를 먼저 멈춰 주세요');return true;}
  if(kind==='기차'&&!players[socket.id]?.rollerSkates){notify('롤라장에서 스케이트를 신고 시작해 주세요');return true;}
  socket.data.motionRec=true;demo={kind,frames:[],end:Date.now()+(kind==='춤'?30000:60000),timer:setInterval(sample,100)};publish();
  sample();notify(kind==='춤'?'30초 동안 나이트 안에서 자유롭게 춤춰 주세요':'60초 동안 롤라장에서 선두 동작을 보여 주세요');
  return true;
 }
 socket.on?.('motionControl',(data,ack)=>{
  if(!isAdmin(socket.data.adminToken)){stop();if(typeof ack==='function')ack(state());return;}
  const p=players[socket.id],kind=data?.kind,action=data?.action;
  if(p&&!p.gone&&(kind==='춤'||kind==='기차')&&['start','stop','reset'].includes(action)){
   const [x,,z]=p.pos;
   if(action==='start'&&(p.seat||(kind==='춤'?(Math.abs(x)>3.2||Math.abs(z+3.5)>3.2):!p.rollerSkates)))notify('댄스플로어나 롤라장에서 시작해 주세요');
   else command('/'+kind+({start:'기록',stop:'중지',reset:'초기화'})[action]);
  }
  if(typeof ack==='function')ack(state());
 });
 return command;
}
module.exports={clear,segment,capture,place,recorder};
