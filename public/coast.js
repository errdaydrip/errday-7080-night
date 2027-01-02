(function(root){
 const inside=x=>x>100,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const vikingRows=Array.from({length:8},(_,i)=>{
  const x=(i-3.5)*1.04;
  return {x,y:-Math.sqrt(5.59**2-x*x)};
 });
 const rides=[{name:'바이킹',x:162.5,z:23,gate:27,seats:vikingRows.length},{name:'디스코팡팡',x:176,z:23,gate:28,seats:12}];
 const columns=[185,190,195];
 const tables=columns.flatMap(x=>[29,32.5].map(z=>({x,z})));
 // Append covered seating to preserve the outdoor table IDs.
 tables.push(...columns.map(x=>({x,z:21.7,covered:true})));
 const taxi={x:157.5,z:35.9},arena={l:125,r:151,a:14,b:32};
 const fence=[[124,160,33,33],[168,181,33,33],[181,181,13,33],[124,124,13,33],[124,181,13,13]];
 const rails=[[125,151,14,14],[125,151,32,32],[125,125,14,32],[151,151,14,21],[151,151,25,32]];
 const booths=[[170,34.35]];
 const fridge={x:195.7,z:25.3,r:1.8},cook={x:189.6,z:25.1,r:2.35};
 const pickups={soju:fridge,beer:fridge,dakbal:cook,kkom:cook,fish:cook,squid:cook,
  chicken:{x:187.25,z:18.35,r:2.1},hoe:{x:192.75,z:18.35,r:2.1}};
 const taxiDoor=(x,z)=>Math.abs(x-taxi.x)<1.22&&Math.abs(z-taxi.z)<1.78&&Math.abs(z-taxi.z)>.9;
 const taxiArrive=[taxi.x+4,taxi.z+1.2];
 function vikingSeat(p,vy,seats,taken){
  if(vy==null||p.y<.55||Math.abs(p.z-23)>2.68)return;
  let best,d=Infinity;
  for(const s of seats){
   if(s.ride!==0||taken(s)||s.y>p.y+.48||s.y<p.y-1.3)continue;
   const distance=Math.hypot(s.x-p.x,s.z-p.z);
   if(distance<2.94&&distance<d){d=distance;best=s;}
  }
  return best;
 }
 const ashtray={x:210.26,z:35.48};
 const nearAshtray=(x,y,z)=>Math.abs(y)<.12&&z>=ashtray.z&&Math.hypot(x-ashtray.x,z-ashtray.z)<1.65;
 const inAlley=(x,z)=>x>=209.4&&z<34.12;
 const onDisc=(x,z)=>Math.hypot(x-176,z-23)<=4.32;
 const walls=[...fence,...rails,[rides[0].x-6.15,rides[0].x+6.15,21,25],...booths.map(([x,z])=>[x-.86,x+.86,z-.7,z+.7]),[taxi.x-2.2,taxi.x+2.2,taxi.z-1,taxi.z+1],[188.2,191,24.45,25.75],[195,196.4,24.95,25.65],[184.65,195.35,13.25,17.8],[125.9,126.7,33.1,49.6]];
 const railHit=(x,z)=>rails.some(([l,r,a,b])=>x>l-.27&&x<r+.27&&z>a-.27&&z<b+.27);
 const RAIL_TOP=.72;
 const cart={x:176,z:43};
 const atCart=(x,z)=>Math.hypot(x-cart.x,z-cart.z)<3.6;
 const fireworks={
  wire:{name:'손불꽃',ms:9500},fountain:{name:'분수폭죽',ms:5400},
  volley:{name:'연발폭죽',ms:5200},rocket:{name:'피리빵',ms:3900}
 };
 function blocked(x,z,y,ignoreTaxi=false){
  const solid=w=>!(ignoreTaxi&&w[0]===taxi.x-2.2&&w[2]===taxi.z-1);
  if(Math.abs(x-cart.x)<1.42&&Math.abs(z-cart.z)<.8||Math.hypot(x-cart.x-1.56,z-cart.z)<.43)return true;
  if(Math.hypot(x-ashtray.x,z-ashtray.z)<.4)return true;
  if(y>RAIL_TOP&&railHit(x,z)){
   const rest=walls.filter(w=>!rails.includes(w));
   return inAlley(x,z)||rest.filter(solid).some(([l,r,a,b])=>x>l-.27&&x<r+.27&&z>a-.27&&z<b+.27)||tables.some(p=>Math.hypot(p.x-x,p.z-z)<.69);
  }
  return inAlley(x,z)||walls.filter(solid).some(([l,r,a,b])=>x>l-.27&&x<r+.27&&z>a-.27&&z<b+.27)||
    tables.some(p=>Math.hypot(p.x-x,p.z-z)<.69);
 }
 function phase(i,t){
  if(i===0)return {angle:.92*Math.sin(t*1.35),raise:clamp(.5+3*Math.sin(2.7*t),0,1)};
  return {angle:t*.82+.22*Math.sin(2*t),tilt:.105*Math.sin(3*t),lift:.88+.32*Math.pow(Math.sin(t*2.9),8)};
 }
 const seats=[];
 function seat(id,x,z,y,yaw,stand,ride){
  seats.push({id,x,z,y,yaw,stand,ride,table:id.split('-')[0],coast:true});
 }
 [[.35,.38],[-.6,-.38],[-.6,.38]].forEach(([dx,dz],i)=>seat('CAB-'+i,taxi.x+dx,taxi.z+dz,.22,Math.PI/2,[taxi.x+dx,taxi.z+1.9]));
 tables.forEach(({x,z},j)=>{for(let i=0;i<4;i++){
  const a=i*Math.PI/2,s=Math.sin(a),c=Math.cos(a);
  seat('B'+(j+1)+'-'+i,x+s,z+c,0,a+Math.PI,[x+1.45*s,z+1.45*c]);
 }});
 rides.forEach((r,j)=>{for(let i=0;i<r.seats;i++)seat('FUN'+j+'-'+i,r.x,r.z,0,0,[r.x,r.gate+.7],j)});
 let bedId=47; // Stable IDs from the six-table layout.
 for(const x of [161,166,199,203])for(const d of [-1,1])seat('BED-'+bedId++,x+d*.9,44.7,.44,0,[x+d*1.7,45.6]);
 const cars=Array.from({length:8},(_,i)=>({x:129+i%4*6,z:i<4?18:28,yaw:i<4?0:Math.PI,vx:0,vz:0}));
 cars.forEach(({x,z,yaw},i)=>seat('FUN2-'+i,x,z,.34,yaw,[153,23],2));
 const audibility=(d,range)=>Math.max(0,1-d/range)**1.5;
 function step(list,controls,dt,hits,contacts){
  list.forEach((q,i)=>{
   const cmd=controls[i],power=cmd?Math.hypot(cmd.x,cmd.z):0;
   q.recoil=Math.max(0,(q.recoil||0)-dt);
   if(q.recoil>0){
    const drag=Math.exp(-dt*1.4);q.vx*=drag;q.vz*=drag;
   }else if(power>.01){
    // Reach cruising speed quickly without increasing top speed on faster devices.
    const response=1-Math.exp(-6.4*dt),speed=8.3/Math.max(1,power);
    q.vx+=(cmd.x*speed-q.vx)*response;
    q.vz+=(cmd.z*speed-q.vz)*response;
    const d=Math.atan2(cmd.x,cmd.z)+(cmd.reverse?Math.PI:0)-q.yaw;
    q.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-13*dt));
   }else{
    const drag=Math.exp(-dt*2.6);q.vx*=drag;q.vz*=drag;
   }
   q.x+=q.vx*dt;q.z+=q.vz*dt;
  });
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i],b=list[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
   const pair=i*list.length+j;
   if(d>=1.9){
    if(d>2.05)contacts?.delete(pair);
    continue;
   }
   const x=d?dx/d:1,z=d?dz/d:0,p=(1.9-d)/2;
   a.x-=p*x;a.z-=p*z;b.x+=p*x;b.z+=p*z;
   const closing=Math.max(0,(a.vx-b.vx)*x+(a.vz-b.vz)*z);
   // A spring bumper kicks both cars apart. Ignore resting contact and repeated wall pinches.
   const hit=closing>1.45&&!a.recoil&&!b.recoil;
   const impulse=hit?closing+Math.min(2.8,.45*closing):.91*closing;
   if(hit){
    a.recoil=b.recoil=.18;
    if(hits&&!contacts.has(pair)){
     contacts.add(pair);
     hits.push([i,j,(a.x+b.x)/2,(a.z+b.z)/2,closing]);
    }
   }
   a.vx-=x*impulse;a.vz-=z*impulse;b.vx+=x*impulse;b.vz+=z*impulse;
  }
  for(const q of list)for(const [k,min,max] of [['x',126,150],['z',15,31]]){
   const v='v'+k;
   if(q[k]<min||q[k]>max){q[k]=clamp(q[k],min,max);q[v]=(q[k]===min?1:-1)*Math.abs(q[v])*.8;}
  }
 }
 function arcadeBlocked(room,x,z){
  if((x>211||z<13.5)&&!room.inside(x,z))return true;
  return room.obstacles.some(b=>x>b.x0-.22&&x<b.x1+.22&&z>b.z0-.22&&z<b.z1+.22);
 }
 // A standing rider stays attached to the moving seat, including during the jump.
 function boatPose(action,now){
  if(!action||now>=action.sitAt)return null;
  const t=clamp((now-action.start)/540,0,1);
  return {lift:.43+3.12*t*(1-t),airborne:t<1};
 }
 // Nearest whole group for small crowds where no integer falls in the range.
 function responseCount(n){
  const lo=Math.ceil(n*.6),hi=Math.floor(n*.7);
  return lo>hi?Math.round(n*.65):lo+Math.floor(Math.random()*(hi-lo+1));
 }
 const api={atCart,cart,fireworks,responseCount,ashtray,nearAshtray,audibility,vikingRows,boatPose,vikingSeat,taxiDoor,taxiArrive,RAIL_TOP,pickups,cook,fridge,inAlley,onDisc,booths,arcadeBlocked,inside,rides,taxi,arena,tables,seats,blocked,phase,clamp,cars,step,fence,rails};
 if(typeof module==='object')module.exports=api;else root.Coast=api;
})(globalThis);
