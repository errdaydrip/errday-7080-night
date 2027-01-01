/* ERRDAY mountain racing: shared, original fictional closed routes.
   Vehicle and future bicycle physics use the same sampled course surfaces. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RaceCore=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const OFFSET=1600,WIDTH=11.6,HALF=WIDTH/2,MAX_SPEED=36;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const models=[
  {name:'T3 투어링',kind:'round',color:'#f8c72c',l:4.45,w:1.94,h:1.27,wing:1,lights:'round',power:1.13,grip:1.12},
  {name:'S9 쿠페',kind:'super',color:'#333843',l:4.64,w:1.98,h:1.14,wing:0,lights:'slant',power:1.18,grip:1.1},
  {name:'E9 세단',kind:'sedan',color:'#24262d',l:4.5,w:1.82,h:1.45,wing:1,lights:'rect',scoop:1,power:1.07,grip:1.15},
  {name:'A86 클래식',kind:'hatch',color:'#f3eee4',l:4.16,w:1.66,h:1.37,wing:0,lights:'pop',twoTone:1,power:.91,grip:1.04},
  {name:'F7 트윈터보',kind:'rotary',color:'#f5c626',l:4.29,w:1.82,h:1.22,wing:1,lights:'double',power:1.1,grip:1.03},
  {name:'C7 터보',kind:'wedge',color:'#f2eee8',l:4.33,w:1.73,h:1.27,wing:.4,lights:'pop',power:1.02,grip:1.03},
  {name:'G32 클래식',kind:'coupe',color:'#292d35',l:4.52,w:1.79,h:1.38,wing:.65,lights:'rect',tail:'round',power:1.06,grip:1.1},
  {name:'WX 랠리',kind:'rally',color:'#245cbd',l:4.39,w:1.77,h:1.42,wing:1,lights:'round',scoop:1,gold:1,power:1.06,grip:1.17},
  {name:'G34 투어링',kind:'coupe',color:'#2861bf',l:4.6,w:1.85,h:1.38,wing:1,lights:'rect',tail:'round',power:1.1,grip:1.13},
  {name:'NX 미드십',kind:'mid',color:'#df3336',l:4.42,w:1.83,h:1.16,wing:.28,lights:'double',power:1.15,grip:1.1},
  {name:'P93 클래식',kind:'round',color:'#cf383b',l:4.25,w:1.78,h:1.30,wing:0,lights:'round',power:1.03,grip:1.08},
  {name:'F7 클래식',kind:'rotary',color:'#f4c331',l:4.29,w:1.77,h:1.22,wing:.7,lights:'pop',power:1.05,grip:1.06},
  {name:'B1 미니트럭',kind:'truck',color:'#276bbf',l:3.65,w:1.52,h:1.83,wing:0,lights:'round',power:.65,grip:.94}
 ];
 const colors=['#f6c527','#e83b3b','#276bce','#f1eee9','#292d36','#8c939e','#37a56c','#b365d0','#e98a46','#c7b199'];
 // Original switchbacks. The five roads share endpoints at four parking plazas.
 const defs=[
 {id:0,name:'남산',subtitle:'NAMSAN PASS',landmark:'남산타워',points:[
 [-225,188],[-225,113],[-271,55],[-339,39],[-365,6],[-348,-23],[-268,-28],[-175,-3],[-127,-14],[-110,-45],[-132,-73],[-237,-94],[-322,-96],[-352,-126],[-334,-158],[-239,-165],[-141,-143],[-97,-162],[-91,-199],[-120,-222],[-205,-229],[-291,-230],[-351,-258],[-367,-301],[-340,-330],[-260,-320],[-192,-285],[-133,-283],[-105,-311],[-118,-350],[-203,-379],[-280,-380],[-313,-413],[-300,-446],[-236,-465],[-184,-450],[-131,-458],[-109,-498],[-134,-536],[-198,-546],[-219,-588],[-219,-632]]},
 {id:1,name:'북악스카이웨이',subtitle:'BUGAK RIDGE',landmark:'북악팔각정',points:[
 [220,188],[220,123],[180,73],[123,64],[94,35],[110,-1],[164,-10],[255,30],[337,33],[372,-6],[353,-44],[290,-57],[209,-47],[173,-70],[185,-107],[256,-128],[335,-108],[371,-133],[366,-173],[337,-192],[244,-190],[165,-160],[105,-176],[82,-218],[100,-254],[162,-272],[230,-248],[307,-243],[352,-274],[332,-311],[265,-322],[183,-316],[145,-344],[164,-384],[234,-397],[307,-371],[365,-390],[378,-434],[348,-468],[272,-468],[204,-443],[132,-444],[105,-479],[126,-516],[184,-537],[219,-579],[211,-632]]},
 {id:2,name:'전망 능선길',subtitle:'RIDGE LINK',points:[[-195,-646],[-140,-646],[-92,-706],[-39,-733],[2,-710],[21,-670],[62,-656],[98,-677],[144,-660],[187,-646]]},
 {id:3,name:'서울 수변로',subtitle:'SEOUL LAKE',points:[[-201,205],[-128,205],[-81,243],[-33,268],[21,254],[77,194],[128,178],[196,205]]},
 {id:4,name:'서울 도심 순환로',subtitle:'CITY LOOP',points:[[220,222],[220,300],[274,338],[305,389],[277,451],[208,470],[140,443],[95,403],[37,409],[-28,475],[-114,505],[-202,486],[-279,423],[-296,360],[-257,310],[-225,266],[-225,222]]}
 ];
 const pads=[[-205,-229],[244,-190]];
 function cat(a,b,c,d,t){return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}
 function build(def){
  const points=def.points.map(([x,z])=>[x,z,4]),rough=[];
  for(let i=0;i<points.length-1;i++){
   const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
   const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/2);
   for(let j=0;j<count;j++)rough.push({x:cat(a[0],b[0],c[0],d[0],j/count),z:cat(a[1],b[1],c[1],d[1],j/count),y:cat(a[2],b[2],c[2],d[2],j/count)});
  }
  const end=points.at(-1);rough.push({x:end[0],z:end[1],y:end[2]});
  let len=0;rough.forEach((p,i)=>{if(i)len+=Math.hypot(p.x-rough[i-1].x,p.z-rough[i-1].z);p.s=len;const a=rough[Math.max(0,i-1)],b=rough[Math.min(rough.length-1,i+1)];p.yaw=Math.atan2(b.x-a.x,b.z-a.z);});
  const base=rough[0],top=rough.at(-1);
  const grade=(s)=>{const t=clamp((s-32)/(len-64),0,1);return def.id<2?4+(def.id?172:165)*t+2.6*Math.sin(t*Math.PI*8):def.id===2?169+7*t+8*Math.sin(Math.PI*t)**2:4;};
  for(const p of rough)p.y=grade(p.s);
  const rest=def.id<2&&rough.find(p=>p.x===pads[def.id][0]&&p.z===pads[def.id][1]);
  if(rest)for(const p of rough){const f=clamp((Math.abs(p.s-rest.s)-24)/35,0,1);p.y=lerp(grade(rest.s),p.y,f*f*(3-2*f))}
  const lots=[{x:base.x,z:base.z+17,y:base.y,w:61,h:44,course:def.id,top:false},{x:top.x,z:top.z-14,y:top.y,w:64,h:47,course:def.id,top:true}];
  // Retail and vehicle lanes share the parking surface, not the mountain road.
  for(const lot of lots){lot.shop={x:lot.x+(def.id===0?-20:20),z:lot.z+(lot.top?-12:12),y:lot.y};lot.spawn={x:lot.shop.x,z:lot.shop.z+(lot.top?6:-6),y:lot.y};}
  return {...def,samples:rough,len,lots};
 }

 const courses=defs.map(build),lots=courses.slice(0,2).flatMap(c=>c.lots);
 courses[2].lots=[lots[1],lots[3]];courses[3].lots=[lots[0],lots[2]];courses[4].lots=[lots[2],lots[0]];
 const stops=pads.map(([x,z],i)=>({x,z:z-9,w:36,h:19,y:courses[i].samples.find(p=>p.x===x&&p.z===z).y,course:i,stop:true}));
 // One timed loop combines both city arcs and crosses the two open plazas.
 const loop={id:5,name:'서울 순환',subtitle:'SEOUL CIRCUIT',samples:[],lots:[lots[0],lots[0]],len:0};
 for(const p of [...courses[3].samples,...courses[4].samples,courses[3].samples[0]]){
  const prev=loop.samples.at(-1);
  if(prev)loop.len+=Math.hypot(p.x-prev.x,p.z-prev.z);
  loop.samples.push({...p,s:loop.len});
 }
 const taxiSeats=lots.flatMap((l,i)=>{
  const t=l.taxi={x:OFFSET+l.x+(l.course?-19:19),z:l.z+(l.top?-14:14),y:l.y+.09,table:'PASSCAB'+i};
  return [[.35,.38],[-.6,-.38],[-.6,.38]].map(([dx,dz],j)=>({id:t.table+'-'+(j+1),x:t.x+dx,z:t.z+dz,y:t.y+.22,yaw:Math.PI/2,stand:[t.x+dx,t.z+(l.top?1:-1)*1.8],table:t.table}));
 });
 const inside=(worldX)=>worldX>1150&&worldX<2050,courseBy=id=>+id===5?loop:courses[+id]||courses[0];
 const lotAt=(x,z,pad=0)=>lots.find(k=>Math.abs(x-k.x)<=k.w/2-pad&&Math.abs(z-k.z)<=k.h/2-pad);
 const stopAt=(x,z,pad=0)=>stops.find(k=>Math.abs(x-k.x)<=k.w/2-pad&&Math.abs(z-k.z)<=k.h/2-pad);
 const grid=new Map(),key=(x,z)=>Math.floor(x/32)*10000+Math.floor(z/32);
 for(const c of courses)for(let i=1;i<c.samples.length;i++){
  const p=c.samples[i],q=c.samples[i-1],dx=p.x-q.x,dz=p.z-q.z;
  const seg={p,q,dx,dz,inv:1/(dx*dx+dz*dz),course:c.id,i,yaw:Math.atan2(dx,dz)};
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const k=key(p.x,p.z)+a*10000+b;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(seg)}
 }
 function nearby(x,z){
  let best=null,d=Infinity,t=0;
  for(const e of grid.get(key(x,z))||[]){const a=x-e.q.x,b=z-e.q.z,u=clamp((a*e.dx+b*e.dz)*e.inv,0,1),dd=(a-u*e.dx)**2+(b-u*e.dz)**2;if(dd<d){best=e;d=dd;t=u}}
  if(!best)return null;const {p,q,dx,dz,course,i,yaw}=best;
  return {x:q.x+t*dx,z:q.z+t*dz,y:lerp(q.y,p.y,t),s:lerp(q.s,p.s,t),yaw,course,i,d:Math.sqrt(d)};
 }
 function nearCourse(x,z,c){
  let best=null,dist=Infinity;const a=c.samples;
  for(let i=1;i<a.length;i++){
   const p=a[i-1],q=a[i],dx=q.x-p.x,dz=q.z-p.z,d2=dx*dx+dz*dz,t=clamp(((x-p.x)*dx+(z-p.z)*dz)/(d2||1),0,1),xx=p.x+t*dx,zz=p.z+t*dz,dd=(x-xx)**2+(z-zz)**2;
   if(dd<dist){dist=dd;best={x:xx,z:zz,y:lerp(p.y,q.y,t),s:lerp(p.s,q.s,t),yaw:Math.atan2(dx,dz),course:c.id,i};}
  }
  best.d=Math.sqrt(dist);return best;
 }
 function nearest(x,z){return nearby(x,z)||courses.map(c=>nearCourse(x,z,c)).sort((a,b)=>a.d-b.d)[0]}
 function point(c,s){s=clamp(s,0,c.len);let l=0,r=c.samples.length-1;while(l+1<r){const m=(l+r)>>1;if(c.samples[m].s<s)l=m;else r=m}
  const a=c.samples[l],b=c.samples[r],f=(s-a.s)/(b.s-a.s||1);return {x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f),y:lerp(a.y,b.y,f),yaw:a.yaw+angle(b.yaw,a.yaw)*f,s};
 }
 function surface(x,z,pad=0){
  const lot=lotAt(x,z,pad),stop=stopAt(x,z,pad);
  if(lot){const t=lot.taxi;return {y:lot.y,lot,valid:!(Math.abs(x-lot.shop.x)<5.75+pad&&Math.abs(z-lot.shop.z-(lot.top?-5:5))<3.7+pad)&&!(Math.abs(x+OFFSET-t.x)<2.1+pad&&Math.abs(z-t.z)<.83+pad)}}
  if(stop)return {y:stop.y,stop,valid:true};
  const p=nearby(x,z);return p?{...p,valid:p.d<=HALF-pad}:{valid:false,y:0};
 }
 function terrainHeight(x,z){
  const n=nearby(x,z);
  let h=z>150?2:4+clamp((188-z)/840,0,1)*170+Math.sin(x*.032+z*.026)*8+Math.cos(z*.061)*5+Math.sin(x*.16+z*.13)*1.8;
  if(n&&n.d<53){const f=clamp((n.d-10)/43,0,1);h=lerp(n.y-.64,h,f*f*(3-2*f))}
  for(const l of [...lots,...stops]){
   const dx=Math.max(0,Math.abs(x-l.x)-l.w/2),dz=Math.max(0,Math.abs(z-l.z)-l.h/2),d=Math.hypot(dx,dz);
   if(d<9)h=lerp(l.y-.58,h,clamp((d-3)/6,0,1));
  }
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
  const turn=-steer*Math.sign(forward||1)*Math.min(1,Math.abs(forward)/3)*(brake?2.1:1.48)*(1-.34*Math.min(1,Math.abs(forward)/36))*dt;
  v.yaw+=turn;v.yaw=Math.atan2(Math.sin(v.yaw),Math.cos(v.yaw));
  side-=turn*forward;side*=Math.exp(-dt*(brake?1.5:7.1*m.grip));side=clamp(side,-15,15);
  fx=Math.sin(v.yaw);fz=Math.cos(v.yaw);rx=fz;rz=-fx;
  v.vx=fx*forward+rx*side;v.vz=fz*forward+rz*side;
  const nx=v.x+v.vx*dt,nz=v.z+v.vz*dt,next=surface(nx,nz,1.07);
  v.impact=0;v.scrape=0;
  if(next.valid){v.x=nx;v.z=nz;v.y=next.y;}
  else if(next.d>HALF-1.07 && next.s>.05 && next.s<courses[next.course].len-.05){
   // Split momentum into the road tangent and outward normal at contact.
   const ax=(nx-next.x)/next.d,az=(nz-next.z)/next.d;
   const hit=Math.max(0,v.vx*ax+v.vz*az),speed=Math.hypot(v.vx,v.vz);
   const along=(v.vz*ax-v.vx*az)*Math.exp(-dt*.58)*(1-.22*hit/Math.max(1,speed));
   const bounce=Math.min(4.8,hit*.20),edge=HALF-1.085;
   v.vx=-az*along-ax*bounce;v.vz=ax*along-az*bounce;
   const x=next.x+edge*ax,z=next.z+edge*az,f=surface(x,z,1.07);
   if(f.valid){v.x=x;v.z=z;v.y=f.y}
   if(Math.abs(along)>1){
    const sign=Math.sign(along)*(forward<0?-1:1);
    v.yaw+=angle(Math.atan2(-az*sign,ax*sign),v.yaw)*(1-Math.exp(-dt*10));
   }
   v.impact=hit;v.scrape=Math.abs(along);
  }
  else {v.vx*=.44;v.vz*=.44;const a=surface(nx,v.z,1.07),b=surface(v.x,nz,1.07);if(a.valid){v.x=nx;v.y=a.y}else if(b.valid){v.z=nz;v.y=b.y}}
  v.speed=Math.hypot(v.vx,v.vz);v.slip=Math.abs(side);return v;
 }
 function directed(c,s,reverse){const p=point(c,reverse?c.len-s:s);if(reverse)p.yaw+=Math.PI;return p;}
 function raceProgress(v,c,reverse,previous){const p=nearCourse(v.x,v.z,c),d=reverse?c.len-p.s:p.s;
  if(c===loop&&previous>c.len-20&&p.s<6&&p.d<6)return c.len;
  if(p.d>HALF+1||d>previous+20)return previous;return Math.max(previous,d);}
 return {OFFSET,WIDTH,HALF,MAX_SPEED,models,colors,courses,lots,stops,stopAt,taxiSeats,nearby,inside,courseBy,nearCourse,nearest,point,lotAt,shopNear,surface,terrainHeight,spawn,parking,validColor,vehicle,step,angle,clamp,directed,raceProgress};
});
