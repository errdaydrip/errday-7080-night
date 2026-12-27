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
    if(!gap)return;
    // A few skaters (notably autonomous riders) publish at a slower cadence.
    if(adaptive&&gap>0&&gap<=260)cadence+=(gap-cadence)*.38;
   }
   if(adaptive&&last&&gap>=20&&gap<=260&&frames.length){
    const dx=x-last.x,dz=z-last.z;
    const scale=Math.min(1000/gap,15/Math.max(.001,Math.hypot(dx,dz)));
    vx=dx*scale;vz=dz*scale;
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
    // Only bridge short gaps. Never extrapolate height or continue indefinitely.
    const dt=Math.min(lead,Math.max(0,t-a.t))*.001;
    out.x=a.x+a.vx*dt;out.y=a.y;out.z=a.z+a.vz*dt;out.yaw=a.yaw;
   }
   return out;
  }
  return {push,sample};
 }
 // Integrate local controls every frame. Only the server decides collisions.
 function driver(step){
  let car,lastHit=null;
  const fleet=[],controls=[];
  return function predict(state,cmd,dt,age){
   if(!car||age>420||Math.hypot(car.x-state.x,car.z-state.z)>4){
    car={...state};fleet[0]=car;
    if(age>420)return car;
   }
   if(state.recoil>0&&lastHit!==state){
    lastHit=state;
    Object.assign(car,{vx:state.vx,vz:state.vz,recoil:state.recoil});
   }
   controls[0]=cmd;
   step(fleet,controls,dt);
   // Softly converge without pulling back against a new turn or a late packet.
   const lead=Math.min(300,age)*.001;
   const dx=state.x+lead*state.vx-car.x,dz=state.z+lead*state.vz-car.z;
   const hit=state.recoil>0;
   const gain=Math.min(1-Math.exp(-dt*(hit?18:4)),dt*(hit?12:3)/Math.max(.001,Math.hypot(dx,dz)));
   car.x=Math.max(126,Math.min(150,car.x+dx*gain));
   car.z=Math.max(15,Math.min(31,car.z+dz*gain));
   if(!cmd||Math.hypot(cmd.x,cmd.z)<.01)car.yaw+=turn(state.yaw-car.yaw)*gain;
   return car;
  };
 }
 const api={driver,track,turn,blend:(ms,rate)=>1-Math.exp(-Math.min(100,ms)*.001*rate)};
 if(typeof module!=='undefined')module.exports=api;else root.ClubMotion=api;
})(globalThis);
