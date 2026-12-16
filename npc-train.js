'use strict';
const rink=require('./public/roller');
const motions=['idle','skate','run','jump'];
function valid(f){
 return f&&[f.x,f.y,f.z,f.rot].every(Number.isFinite)&&f.y>=0&&f.y<=1.8&&
  f.x>=-1.48&&f.x<=21.48&&f.z>=30.25&&f.z<=51.15&&
  !rink.obstacles.some(o=>f.x>o.x0-.25&&f.x<o.x1+.25&&f.z>o.z0-.25&&f.z<o.z1+.25&&
   !(o.jumpTop!==undefined&&f.y>=o.jumpTop-.04));
}
function safe(a,b){
 const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.15);
 for(let i=1;i<steps;i++){
  const t=i/steps;
  if(!valid({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,rot:0}))return false;
 }
 return valid(b);
}
function capture(frames){
 if(!Array.isArray(frames)||frames.length>601)return null;
 let best=[],part=[];
 function finish(){
  while(part.length&&part.at(-1).y>.06)part.pop();
  if(part.length>best.length&&part.some(p=>Math.hypot(p.x-part[0].x,p.z-part[0].z)>.4||p.y>.2))best=part;
  part=[];
 }
 for(const f of frames){
  if(!valid(f)){finish();continue;}
  const prev=part.at(-1);
  if(prev&&(Math.hypot(prev.x-f.x,prev.z-f.z)>1.65||!safe(prev,f)))finish();
  if(!part.length&&f.y>.06)continue;
  part.push({x:f.x,y:f.y,z:f.z,rot:f.rot,motion:motions.includes(f.motion)?f.motion:'skate'});
 }
 finish();
 if(best.length<11)return null;
 best[0].y=best.at(-1).y=0;
 return best;
}
// Enter the recorded route on the rink, never warp across the room or a table.
function approach(pos,start){
 const from={x:pos[0],y:0,z:pos[2],rot:0};
 if(safe(from,start))return [start];
 for(const [x,z] of [[10,41],[16,41],[16,47],[4,47],[4,35],[15,33],[17.6,44],[17.6,36],[10,48.7]]){
  const via={x,y:0,z,rot:0};
  if(safe(from,via)&&safe(via,start))return [via,start];
 }
 return null;
}
function playback(clip,actors){
 const riders=actors.map((p,i)=>({p,route:approach(p.pos,clip[0]),delay:i*5}));
 if(!riders.length||riders.some(r=>!r.route))return null;
 let frame=-1,waiting=0;
 return function tick(move){
  if(frame<0){
   if(++waiting>140)return false;
   for(const {p,route} of riders){
    if(!route.length)continue;
    const f=route[0],dx=f.x-p.pos[0],dz=f.z-p.pos[2],d=Math.hypot(dx,dz);
    if(d<=.52){route.shift();move(p,{...f,motion:'idle'});}
    else move(p,{x:p.pos[0]+.52*dx/d,z:p.pos[2]+.52*dz/d,y:0,rot:Math.atan2(dx,dz),motion:'skate'});
   }
   if(riders.every(r=>!r.route.length))frame=0;
   return true;
  }
  for(const {p,delay} of riders){
   const i=frame-delay;
   if(i>=0&&i<clip.length)move(p,clip[i]);
  }
  return ++frame<clip.length+riders.at(-1).delay;
 };
}

// Sample by distance so stopping does not pile every rider on top of the leader.
function followPath(){
 const trail=[];
 let length=0;
 function add(p){
  const [x,y,z]=p.pos,rot=p.rot||0,last=trail.at(-1);
  const d=last?Math.hypot(x-last.x,z-last.z):0;
  if(last&&d<.05)return;
  if(d>4){trail.length=0;length=0;}
  length+=d;
  trail.push({x,y,z,rot,at:length});
  while(trail.length>2&&length-trail[1].at>24)trail.shift();
  return true;
 }
 function behind(index){
  const at=length-(index+1)*1.45;
  for(let i=trail.length-1;i>0;i--){
   const b=trail[i],a=trail[i-1];if(a.at>at)continue;
   const r=(at-a.at)/(b.at-a.at);
   return {x:a.x+(b.x-a.x)*r,y:a.y+(b.y-a.y)*r,z:a.z+(b.z-a.z)*r,rot:b.rot};
  }
  const first=trail[0];if(!first)return;
  let target=first,angle=first.rot+Math.PI;
  for(let d=0;d<first.at-at;d+=.25){
   const step=Math.min(.25,first.at-at-d);
   for(let j=0;j<8;j++){
    const next={x:target.x+Math.sin(angle)*step,z:target.z+Math.cos(angle)*step,y:0,rot:angle-Math.PI};
    if(valid(next)){target=next;break;}
    angle+=Math.PI/4;
   }
  }
  return target;
 }
 return {add,behind};
}
module.exports={capture,playback,followPath,approach,safe,valid};
