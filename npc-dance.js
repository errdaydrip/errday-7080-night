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
function recorder(socket,players,isAdmin,npc){
 let demo=null;
 const notify=text=>socket.emit('chat',{sys:true,text});
 function stop(){
  if(demo)clearInterval(demo.timer);
  demo=null;
 }
 function save(){
  const frames=demo.frames;stop();
  const seconds=npc.rememberDance(frames);
  notify(seconds?'기록한 '+seconds+'초 동작을 반영했어요':'나이트 안에서 1초 이상 움직이거나 춤춰 주세요');
 }
 function sample(){
  const p=players[socket.id];
  if(!p||p.gone||!isAdmin(socket.data.adminToken))return stop();
  const [x,y,z]=p.pos;
  demo.frames.push(p.seat||p.rollerSkates?null:{x,y,z,rot:p.rot||0,dance:p.dance});
  if(demo.frames.length>=301)save();
 }
 socket.once('disconnect',stop);
 return text=>{
  const cmd=text.trim();
  if(!['/춤기록','/춤중지','/춤초기화'].includes(cmd))return false;
  if(!isAdmin(socket.data.adminToken)){stop();notify('관리자 로그인 후 사용할 수 있어요');return true;}
  if(cmd==='/춤중지'){if(demo)save();else notify('기록 중인 춤이 없어요');return true;}
  stop();
  if(cmd==='/춤초기화'){npc.resetDance();notify('기본 춤으로 돌아갑니다');return true;}
  demo={frames:[],timer:setInterval(sample,100)};
  sample();notify('30초 동안 나이트 안에서 자유롭게 춤춰 주세요');
  return true;
 };
}
module.exports={clear,segment,capture,place,recorder};
