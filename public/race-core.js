/* ERRDAY mountain racing: shared, original fictional closed routes.
   Vehicle and future bicycle physics use the same sampled course surfaces. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RaceCore=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const OFFSET=1600,WIDTH=11.6,HALF=WIDTH/2,MAX_SPEED=36;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const models=[
  {name:'GT3 투어링',kind:'round',color:'#f8c72c',l:4.45,w:1.94,h:1.27,wing:1,lights:'round',power:1.13,grip:1.12},
  {name:'블랙 슈퍼쿠페',kind:'super',color:'#333843',l:4.64,w:1.98,h:1.14,wing:0,lights:'slant',power:1.18,grip:1.1},
  {name:'에볼루션 IX',kind:'sedan',color:'#24262d',l:4.5,w:1.82,h:1.45,wing:1,lights:'rect',scoop:1,power:1.07,grip:1.15},
  {name:'AE86 클래식',kind:'hatch',color:'#f3eee4',l:4.16,w:1.66,h:1.37,wing:0,lights:'pop',twoTone:1,power:.91,grip:1.04},
  {name:'FD 트윈터보',kind:'rotary',color:'#f5c626',l:4.29,w:1.82,h:1.22,wing:1,lights:'double',power:1.1,grip:1.03},
  {name:'FC 터보',kind:'wedge',color:'#f2eee8',l:4.33,w:1.73,h:1.27,wing:.4,lights:'pop',power:1.02,grip:1.03},
  {name:'R32 클래식',kind:'coupe',color:'#292d35',l:4.52,w:1.79,h:1.38,wing:.65,lights:'rect',tail:'round',power:1.06,grip:1.1},
  {name:'WRX 랠리',kind:'rally',color:'#245cbd',l:4.39,w:1.77,h:1.42,wing:1,lights:'round',scoop:1,gold:1,power:1.06,grip:1.17},
  {name:'R34 투어링',kind:'coupe',color:'#2861bf',l:4.6,w:1.85,h:1.38,wing:1,lights:'rect',tail:'round',power:1.1,grip:1.13},
  {name:'NSX 미드십',kind:'mid',color:'#df3336',l:4.42,w:1.83,h:1.16,wing:.28,lights:'double',power:1.15,grip:1.1},
  {name:'993 클래식',kind:'round',color:'#cf383b',l:4.25,w:1.78,h:1.30,wing:0,lights:'round',power:1.03,grip:1.08},
  {name:'FD 클래식',kind:'rotary',color:'#f4c331',l:4.29,w:1.77,h:1.22,wing:.7,lights:'pop',power:1.05,grip:1.06},
  {name:'블루 미니트럭',kind:'truck',color:'#276bbf',l:3.65,w:1.52,h:1.83,wing:0,lights:'round',power:.65,grip:.94}
 ];
 const colors=['#f6c527','#e83b3b','#276bce','#f1eee9','#292d36','#8c939e','#37a56c','#b365d0','#e98a46','#c7b199'];
 const defs=[
  {id:0,name:'남산',subtitle:'NAMSAN PASS',landmark:'남산타워',points:[[-225,188,4],[-228,126,13],[-269,71,24],[-305,5,36],[-284,-57,48],[-230,-72,56],[-177,-43,62],[-138,-82,73],[-156,-146,85],[-223,-180,96],[-278,-162,105],[-310,-222,115],[-270,-284,126],[-219,-332,137]]},
  {id:1,name:'북악스카이웨이',subtitle:'BUGAK RIDGE',landmark:'북악팔각정',points:[[220,188,4],[235,131,14],[285,100,24],[320,39,35],[290,-32,46],[235,-40,57],[185,-9,64],[147,-58,74],[171,-135,84],[236,-149,94],[292,-122,103],[325,-189,114],[281,-260,126],[226,-287,135],[211,-332,143]]}
 ];
 function cat(a,b,c,d,t){return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}
 function build(def){
  const points=def.points,rough=[];
  for(let i=0;i<points.length-1;i++){
   const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
   const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/2);
   for(let j=0;j<count;j++)rough.push({x:cat(a[0],b[0],c[0],d[0],j/count),z:cat(a[1],b[1],c[1],d[1],j/count),y:cat(a[2],b[2],c[2],d[2],j/count)});
  }
  const end=points.at(-1);rough.push({x:end[0],z:end[1],y:end[2]});
  let len=0;rough.forEach((p,i)=>{if(i)len+=Math.hypot(p.x-rough[i-1].x,p.z-rough[i-1].z);p.s=len;const a=rough[Math.max(0,i-1)],b=rough[Math.min(rough.length-1,i+1)];p.yaw=Math.atan2(b.x-a.x,b.z-a.z);});
  const base=rough[0],top=rough.at(-1);
  // Parking entry and exit are level for cars and future bicycles; blend into the grade.
  const startY=base.y,endY=top.y;for(const p of rough){if(p.s<28){const a=clamp((p.s-7)/21,0,1);p.y=lerp(startY,p.y,a*a*(3-2*a));}else if(len-p.s<28){const a=clamp((len-p.s-11)/17,0,1);p.y=lerp(endY,p.y,a*a*(3-2*a));}}
  const lots=[{x:base.x,z:base.z+17,y:base.y,w:61,h:44,course:def.id,top:false},{x:top.x,z:top.z-14,y:top.y,w:64,h:47,course:def.id,top:true}];
  // Retail and vehicle lanes share the parking surface, not the mountain road.
  for(const lot of lots){lot.shop={x:lot.x+(def.id===0?-20:20),z:lot.z+(lot.top?-12:12),y:lot.y};lot.spawn={x:lot.shop.x,z:lot.shop.z+(lot.top?6:-6),y:lot.y};}
  return {...def,samples:rough,len,lots};
 }
 const courses=defs.map(build),lots=courses.flatMap(c=>c.lots);
 const inside=(worldX)=>worldX>1150&&worldX<2050,courseBy=id=>courses[+id]||courses[0];
 const lotAt=(x,z,pad=0)=>lots.find(k=>Math.abs(x-k.x)<=k.w/2-pad&&Math.abs(z-k.z)<=k.h/2-pad);
 const connector={x0:courses[0].lots[0].x,x1:courses[1].lots[0].x,z:220,y:4,w:11.6};
 function nearCourse(x,z,c){
  let best=null,dist=Infinity;const a=c.samples;
  for(let i=1;i<a.length;i++){
   const p=a[i-1],q=a[i],dx=q.x-p.x,dz=q.z-p.z,d2=dx*dx+dz*dz,t=clamp(((x-p.x)*dx+(z-p.z)*dz)/(d2||1),0,1),xx=p.x+t*dx,zz=p.z+t*dz,dd=(x-xx)**2+(z-zz)**2;
   if(dd<dist){dist=dd;best={x:xx,z:zz,y:lerp(p.y,q.y,t),s:lerp(p.s,q.s,t),yaw:Math.atan2(dx,dz),course:c.id,i};}
  }
  best.d=Math.sqrt(dist);return best;
 }
 function nearest(x,z){const a=nearCourse(x,z,courses[0]),b=nearCourse(x,z,courses[1]);return a.d<b.d?a:b}
 function point(c,s){s=clamp(s,0,c.len);let l=0,r=c.samples.length-1;while(l+1<r){const m=(l+r)>>1;if(c.samples[m].s<s)l=m;else r=m}
  const a=c.samples[l],b=c.samples[r],f=(s-a.s)/(b.s-a.s||1);return {x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f),y:lerp(a.y,b.y,f),yaw:a.yaw+angle(b.yaw,a.yaw)*f,s};
 }
 function connectAt(x,z,pad=0){return x>=connector.x0-pad&&x<=connector.x1+pad&&Math.abs(z-connector.z)<=connector.w/2-pad;}
 function surface(x,z,pad=0){const lot=lotAt(x,z,pad);if(lot)return {y:lot.y,lot,valid:true};
  if(connectAt(x,z,pad))return {y:4,valid:true,connector:true};
  const p=nearest(x,z);return {...p,valid:p.d<=HALF-pad};
 }
 function terrainHeight(x,z){
  const g=surface(x,z);if(g.lot||g.connector)return g.y-.28;
  const n=g,base=4+145*Math.exp(-((x+207)**2/23500+(z+180)**2/37000))+148*Math.exp(-((x-219)**2/24500+(z+179)**2/38500)),
   rough=(Math.sin(x*.073)*Math.cos(z*.083)+Math.sin(x*.13+z*.11)*.35)*4.7;
  let h=base+rough;
  if(n.d<29){const mix=clamp((n.d-12)/17,0,1);h=n.y-1.35+(h-n.y+1.35)*mix*mix;}
  for(const lot of lots){const dx=Math.max(0,Math.abs(x-lot.x)-lot.w/2),dz=Math.max(0,Math.abs(z-lot.z)-lot.h/2),d=Math.hypot(dx,dz);if(d<18){const f=d/18,k=clamp((n.d-7)/8,0,1);h=lerp(h,lot.y-.9+(h-lot.y+.9)*f*f,k);}}
  const k=connector,dz=Math.abs(z-k.z)-k.w/2;
  if(x>k.x0-5&&x<k.x1+5&&dz<11){const f=clamp(dz/11,0,1);h=4-.32+(h-4+.32)*f*f;}
  return h;
 }
 function spawn(course=0,top=false){const l=courseBy(course).lots[top?1:0];return {x:l.spawn.x,y:l.y,z:l.spawn.z,yaw:top?0:Math.PI,course:l.course};}
 function parking(l,slot){const col=slot%8,row=Math.floor(slot/8)%2;return {x:l.x+[-25,-19,-13,-7,7,13,19,25][col],z:l.z+(l.top?-1:1)*(row?-9:3),y:l.y,yaw:l.top?0:Math.PI};}
 function shopNear(x,z){return lots.find(l=>Math.hypot(x-l.shop.x,z-l.shop.z)<10)}
 function validColor(v){return typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)}
 function vehicle(model,color,p){return {model:clamp(model|0,0,models.length-1),color:validColor(color)?color:models[model]?.color||colors[0],x:p.x,z:p.z,y:p.y,yaw:p.yaw||0,vx:0,vz:0,speed:0,slip:0}}
 function step(v,input,dt){
  dt=clamp(dt,0,.05);const m=models[v.model]||models[0];const gas=clamp(+input.gas||0,-1,1),steer=clamp(+input.steer||0,-1,1),brake=!!input.brake;
  let fx=Math.sin(v.yaw),fz=Math.cos(v.yaw),rx=fz,rz=-fx;
  let forward=v.vx*fx+v.vz*fz,side=v.vx*rx+v.vz*rz;
  const accel=gas>0?11*m.power:gas<0&&forward>1?-18:gas<0?-7:0;
  forward+=(gas?accel:0)*dt;forward*=Math.exp(-dt*(gas?.18:.85));if(brake)forward*=Math.exp(-dt*1.15);
  forward=clamp(forward,-9,MAX_SPEED*m.power);
  const turn=steer*Math.sign(forward||1)*Math.min(1,Math.abs(forward)/3)*(brake?1.85:1.12)*(1-.34*Math.min(1,Math.abs(forward)/36))*dt;
  v.yaw+=turn;v.yaw=Math.atan2(Math.sin(v.yaw),Math.cos(v.yaw));
  side-=turn*forward;side*=Math.exp(-dt*(brake?1.5:7.1*m.grip));side=clamp(side,-15,15);
  fx=Math.sin(v.yaw);fz=Math.cos(v.yaw);rx=fz;rz=-fx;
  v.vx=fx*forward+rx*side;v.vz=fz*forward+rz*side;
  const nx=v.x+v.vx*dt,nz=v.z+v.vz*dt,next=surface(nx,nz,1.07);
  if(next.valid){v.x=nx;v.z=nz;v.y=next.y;}
  else {v.vx*=.44;v.vz*=.44;const a=surface(nx,v.z,1.07),b=surface(v.x,nz,1.07);if(a.valid){v.x=nx;v.y=a.y}else if(b.valid){v.z=nz;v.y=b.y}}
  v.speed=Math.hypot(v.vx,v.vz);v.slip=Math.abs(side);return v;
 }
 function directed(c,s,reverse){const p=point(c,reverse?c.len-s:s);if(reverse)p.yaw+=Math.PI;return p;}
 function raceProgress(v,c,reverse,previous){const p=nearCourse(v.x,v.z,c),d=reverse?c.len-p.s:p.s;
  if(p.d>HALF+1||d>previous+20)return previous;return Math.max(previous,d);}
 return {OFFSET,WIDTH,HALF,MAX_SPEED,models,colors,courses,lots,connector,inside,courseBy,nearCourse,nearest,point,lotAt,shopNear,surface,terrainHeight,spawn,parking,validColor,vehicle,step,angle,clamp,directed,raceProgress};
});
