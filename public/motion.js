// Server samples arrive in bursts. Advance animation on the browser's monotonic
// clock, using the shortest observed transit time rather than each arrival time.
(function(root){
 const turn=r=>Math.atan2(Math.sin(r),Math.cos(r));
 function track(adaptive=false){
  const frames=[],out={};
  let offset=0,cadence=50,lag=0,lastTime=null;
  function push(t,now,x,y,z,yaw,vx=0,vz=0){
   if(!Number.isFinite(t))t=now;
   const last=frames[frames.length-1],gap=last?t-last.t:0;
   if(!last||gap>600||gap<0||Math.hypot(x-last.x,z-last.z)>5){
    frames.length=0;offset=now-t;cadence=50;lastTime=null;
   }else{
    // Slew clock corrections so a late packet cannot rewind the simulation.
    const error=(now-t)-offset;
    offset+=Math.max(-2,Math.min(.015,error));
    if(!gap)frames.pop();
    // A few skaters (notably autonomous riders) publish at a slower cadence.
    if(adaptive&&gap>0&&gap<=260)cadence+=(gap-cadence)*.38;
   }
   frames.push({t,x,y,z,yaw,vx,vz});
   if(frames.length>10)frames.shift();
  }
  function sample(now,delay,lead=0){
   if(!frames.length)return null;
   const desired=adaptive?Math.max(delay,Math.min(450,cadence*2+55*Math.min(1,Math.max(0,(cadence-100)/80)))):delay;
   const limit=lastTime===null?Infinity:Math.max(0,now-lastTime)*.14;
   lag+=Math.max(-limit,Math.min(limit,desired-lag));
   lastTime=now;
   const t=now-offset-lag;
   let i=frames.length-1;
   while(i>0&&frames[i].t>t)i--;
   const a=frames[i],b=frames[i+1];
   if(b){
    const f=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)));
    out.x=a.x+(b.x-a.x)*f;out.y=a.y+(b.y-a.y)*f;out.z=a.z+(b.z-a.z)*f;
    out.yaw=a.yaw+turn(b.yaw-a.yaw)*f;
   }else{
    // Cap velocity prediction on a lost connection. Skaters stop at their last
    // confirmed position, while cars have server-provided velocities.
    const dt=Math.min(lead,Math.max(0,t-a.t))*.001;
    out.x=a.x+a.vx*dt;out.y=a.y;out.z=a.z+a.vz*dt;out.yaw=a.yaw;
   }
   return out;
  }
  return {push,sample};
 }
 const api={track,turn,blend:(ms,rate)=>1-Math.exp(-Math.min(100,ms)*.001*rate)};
 if(typeof module!=='undefined')module.exports=api;else root.ClubMotion=api;
})(globalThis);
