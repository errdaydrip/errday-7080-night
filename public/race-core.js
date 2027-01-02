/* ERRDAY mountain racing: shared, original fictional closed routes.
   Vehicle and future bicycle physics use the same sampled course surfaces. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RaceCore=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const OFFSET=1600,WIDTH=11.6,HALF=WIDTH/2,MAX_SPEED=160/3.6;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 // Same indicated km/h and acceleration; the simulated scenery scroll is
 // progressively reduced above 20 km/h to 80% at 55 km/h.
 const travelScale=speed=>{const t=clamp((Math.abs(speed)-20/3.6)/(35/3.6),0,1);return 1-.20*t*t*(3-2*t)};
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
 models.push(...[['M3','#edd050',4.36,1.72,1.36],['R8','#acb6be',4.43,1.94,1.24],['GT40','#54bada',4.07,1.94,1.08],['G63','#20252b',4.79,1.96,1.97]].map(([name,color,l,w,h])=>({name,color,l,w,h,kind:'sport',lights:'fixed',wing:0})));
 const busColors=['#287dd2','#d93a37','#28b65d','#efb72d'];
 models.push({name:'BUS',kind:'bus',color:busColors[0],l:5.38,w:2.10,h:2.44,lights:'fixed',wing:0});
 const names=['T3','S9','E9','A86','F7T','C7','G32','WX','G34','NX','P93','F7C','PT','M3','R8','GT40','G63','BUS'];
 // Keep the original sports-car handling balance; only acceleration, speed limit
 // and engine voice differ modestly, with realistic caps for utility vehicles.
 const performance=[
  [195,.99,'medium'],[198,1.04,'medium'],[188,.99,'medium'],
  [179,.96,'small'],[196,1.03,'medium'],[187,.98,'small'],
  [192,1.00,'medium'],[189,1.01,'medium'],[196,1.02,'medium'],
  [198,1.04,'medium'],[191,.99,'small'],[188,.98,'small'],
  [120,.84,'diesel'],[193,1.01,'medium'],[198,1.05,'medium'],
  [198,1.04,'medium'],[169,.93,'large'],[120,.62,'diesel']
 ];
 models.forEach((m,i)=>{const [maxKmh,power,engine]=performance[i];m.name=names[i];m.power=power;m.audioKmh=maxKmh;m.maxKmh=Math.min(maxKmh,160);m.engine=engine;m.grip=1+(i%4-1.5)*.009;if([3,4,5,9,11].includes(i))m.lights='pop'});
 // Cargo variants share the original PT chassis, handling and speed limit.
 models.push({...models[12],name:'PT 배추',variant:'cabbage'},{...models[12],name:'PT 군용',variant:'military',color:'#536349'});
 models.push({name:'TSLC',kind:'electricTruck',color:'#bac2c9',l:5.05,w:2.04,h:1.88,power:.94,grip:1.015,maxKmh:160,engine:'electric'},{name:'TSLR',kind:'electricSport',color:'#d6d9dc',l:4.45,w:1.94,h:1.24,power:1.04,grip:1.02,maxKmh:160,engine:'electric'});
 const rentalGroups=[[0],[1],[2],[3],[4,11,5],[6,8],[7],[9],[10],[12,18,19],[13],[14],[15],[16],[17],[20,21]];
 const npcModels=models.map((m,i)=>i).filter(i=>i<17);
 // All sound classes share the same lightweight Web Audio graph.
 const engineVoices={
  small:{idle:960,range:6200,pitch:1.14,bass:.088,motor:.115,upper:.038,exhaust:.018,filter:1.17},
  medium:{idle:880,range:6400,pitch:1,bass:.135,motor:.11,upper:.029,exhaust:.012,filter:1},
  large:{idle:680,range:3900,pitch:.87,bass:.19,motor:.125,upper:.014,exhaust:.008,filter:.68},
  diesel:{idle:740,range:2900,pitch:1.04,bass:.19,motor:.165,upper:.044,exhaust:.022,filter:.82},
  electric:{idle:140,range:3800,pitch:1.06,bass:.008,motor:.035,upper:.025,exhaust:.001,filter:.70}
 };
 const defaultWheel=i=>models[i]?.variant==='military'?'#424940':[16,20,21].includes(i)?'#181b20':models[i]?.gold?'#b69a5d':'#c3c4bf';
 const colors=['#f6c527','#e83b3b','#276bce','#f1eee9','#292d36','#8c939e','#37a56c','#b365d0','#e98a46','#c7b199'];
 const lots=[[0,205,4,'주차장'],[-219,-646,169,'N타워'],[211,-646,176,'팔각정']].map(([x,z,y,name],id)=>{
  const top=id>0,k=id===2?-1:1;
  return {id,name,x,y,z,top,w:64,h:48,course:id===2?1:0,shop:{x:x-20*k,y,z:z+(top?-12:12)},spawn:{x:x-20*k,y,z:z+(top?-6:6)},lift:{x:x+(top?-12*k:0),z:z+(top?17:-17),y}};
 });
 // Original, deliberately distinct pass layouts. The west ridge has wide flowing
 // sweepers with two isolated tight turns; the east ridge has a mid-course
 // cluster of short switchbacks and a long, open climb into the summit.
 const defs=[
  {id:0,name:lots[1].name,landmark:lots[1].name,lots:[lots[0],lots[1]],rounded:true,radius:27,points:[
   [14,182],[14,140],[65,97],[170,79],[220,24],[282,5],[267,-47],[285,-80],[371,-80],[371,-103],[285,-103],[242,-139],[242,-184],
   [300,-215],[359,-244],[373,-278],[342,-310],[286,-345],[309,-383],[329,-426],[383,-426],[383,-449],[308,-449],[263,-478],
   [246,-518],[258,-553],[285,-570],[245,-592],[219,-607],[219,-623]].map(([x,z])=>[-x,z])},
  {id:1,name:lots[2].name,landmark:lots[2].name,lots:[lots[0],lots[2]],rounded:true,radius:21,points:[
   [14,182],[14,140],[58,115],[119,109],[196,75],[237,17],[248,-45],[286,-85],[352,-100],[388,-130],[376,-168],[315,-180],[271,-214],
   [270,-250],[340,-250],[340,-267],[286,-267],[286,-284],[364,-284],[364,-301],[315,-301],[280,-333],[255,-373],[261,-408],
   [316,-427],[366,-470],[359,-512],[319,-540],[267,-559],[242,-580],[211,-607],[211,-623]]}
 ];
 defs.push({id:2,name:'팔각정',lots:[lots[1],lots[2]],rounded:true,points:[[-188,-643],[-139,-643],[-103,-599],[-156,-549],[-188,-491],[-152,-443],[-85,-450],[-62,-405],[-118,-356],[-124,-298],[-61,-254],[13,-245],[98,-287],[127,-337],[86,-380],[44,-429],[93,-481],[179,-500],[184,-544],[115,-602],[139,-643],[180,-643]]},
 {id:3,name:'시청',urban:true,rounded:true,lots:[lots[0],lots[0]],points:[[-31,202],[-110,202],[-186,245],[-256,238],[-328,268],[-358,325],[-314,372],[-223,351],[-193,389],[-233,465],[-162,504],[-106,456],[-95,421],[63,421],[63,443],[-43,443],[-43,465],[61,465],[92,483],[149,491],[193,448],[161,373],[212,332],[301,362],[365,317],[331,257],[235,245],[172,194],[95,202],[31,202]]});
 // Sample true tangent circular fillets, including the two half-radius
 // corner arcs of each hairpin, and straight connectors between them.
 function rounded(points,radius){
  const out=[];const emit=(x,z)=>{if(!out.length||Math.hypot(x-out.at(-1).x,z-out.at(-1).z)>.0001)out.push({x,z,y:4});};
  function line(x,z){if(!out.length){emit(x,z);return;}const a=out.at(-1),n=Math.max(1,Math.ceil(Math.hypot(x-a.x,z-a.z)/1.05));for(let j=1;j<=n;j++)emit(lerp(a.x,x,j/n),lerp(a.z,z,j/n));}
  line(...points[0]);
  for(let i=1;i<points.length-1;i++){
   const a=points[i-1],b=points[i],c=points[i+1],la=Math.hypot(b[0]-a[0],b[1]-a[1]),lb=Math.hypot(c[0]-b[0],c[1]-b[1]);
   const ux=(b[0]-a[0])/la,uz=(b[1]-a[1])/la,vx=(c[0]-b[0])/lb,vz=(c[1]-b[1])/lb;
   const turn=Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz),ang=Math.abs(turn);
   if(ang<.015||ang>Math.PI-.01){line(...b);continue;}
   const cut=Math.min(radius*Math.tan(ang/2),la*.499,lb*.499),r=cut/Math.tan(ang/2),sg=Math.sign(turn);
   const sx=b[0]-ux*cut,sz=b[1]-uz*cut,ex=b[0]+vx*cut,ez=b[1]+vz*cut,cx=sx-uz*sg*r,cz=sz+ux*sg*r;
   line(sx,sz);const start=Math.atan2(sz-cz,sx-cx),n=Math.max(2,Math.ceil(r*ang/.8));
   for(let j=1;j<n;j++){const t=start+turn*j/n;emit(cx+Math.cos(t)*r,cz+Math.sin(t)*r);}emit(ex,ez);
  }
  line(...points.at(-1));return out;
 }
 function cat(a,b,c,d,t){return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}
 function build(def){
  const points=def.points.map(([x,z])=>[x,z,4]),rough=def.rounded?rounded(def.points,def.radius??(def.urban?16:18)):[];
  if(!def.rounded){
  for(let i=0;i<points.length-1;i++){
   const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
   const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/(1.25));
   for(let j=0;j<count;j++)rough.push({x:cat(a[0],b[0],c[0],d[0],j/count),z:cat(a[1],b[1],c[1],d[1],j/count),y:cat(a[2],b[2],c[2],d[2],j/count)});
  }
  const end=points.at(-1);rough.push({x:end[0],z:end[1],y:end[2]});
  }
  let len=0;rough.forEach((p,i)=>{if(i)len+=Math.hypot(p.x-rough[i-1].x,p.z-rough[i-1].z);p.s=len;const a=rough[Math.max(0,i-1)],b=rough[Math.min(rough.length-1,i+1)];p.yaw=Math.atan2(b.x-a.x,b.z-a.z);});
  for(const p of rough){
   const t=clamp((p.s-42)/(len-84),0,1),a=def.lots[0].y,b=def.lots[1].y;
   p.y=lerp(a,b,t)-(def.id===2?104*Math.sin(Math.PI*t)**2:0);
  }
  return {...def,samples:rough,len,subtitle:def.name};
 }
 const courses=defs.map(build);
 // Keep four battle routes; the new public connector is a free-drive shortcut.
 const upperExit=nearCourse(-20,-250,courses[2]),lowerExit=nearCourse(14,151,courses[1]);
 const shortcut=build({id:4,name:'주차장',landmark:'주차장',shortcut:true,rounded:true,radius:22,mountain:0,
  lots:[{y:upperExit.y},lots[0]],points:[[upperExit.x,upperExit.z],[-24,-212],[-43,-164],[-28,-120],[16,-85],[35,-35],[13,10],[-9,47],[-4,89],[0,120],[0,150],[lowerExit.x,lowerExit.z]]});
 const roads=[...courses,shortcut],byId=new Map(roads.map(c=>[c.id,c])),stops=[];
 const junctions=[{road:2,spur:4,s:upperExit.s,x:upperExit.x,z:upperExit.z,y:upperExit.y},{road:1,spur:4,s:lowerExit.s,x:lowerExit.x,z:lowerExit.z,y:lowerExit.y}];
 function roadHalf(id){return id===3?5.8:4.65}
 // Widen the road mouth into a tangent quarter-circle, shared by mesh and collision.
 const MOUTH_RADIUS=4.6;
 const fillet=d=>{const a=clamp(d,0,MOUTH_RADIUS);return MOUTH_RADIUS-Math.sqrt(Math.max(0,MOUTH_RADIUS*MOUTH_RADIUS-(MOUTH_RADIUS-a)**2))};
 for(const c of roads){
  // Refine only the connection ends, without changing course length or centerline.
  const samples=[];for(let i=1;i<c.samples.length;i++){const a=c.samples[i-1],b=c.samples[i],n=a.s<12||c.len-b.s<12?Math.max(1,Math.ceil((b.s-a.s)/.30)):1;
   for(let j=0;j<n;j++){const u=j/n;samples.push({x:lerp(a.x,b.x,u),z:lerp(a.z,b.z,u),y:lerp(a.y,b.y,u),s:lerp(a.s,b.s,u),yaw:a.yaw+angle(b.yaw,a.yaw)*u});}}
  samples.push({...c.samples.at(-1)});c.samples=samples;
  const ends=[c.samples[0],c.samples.at(-1)],endLots=ends.map(p=>lots.find(l=>Math.abs(p.x-l.x)<=l.w/2+.1&&Math.abs(p.z-l.z)<=l.h/2+.1));
  for(const p of samples){
   let flare=0,join=false;
   for(let i=0;i<2;i++){
    const d=i===0?p.s:c.len-p.s;if(d>15)continue;
    const lot=endLots[i];
    if(lot){const gap=Math.max(Math.abs(p.x-lot.x)-lot.w/2,Math.abs(p.z-lot.z)-lot.h/2,0);flare=Math.max(flare,fillet(gap));join ||= gap<8;}
    if(c.shortcut){const j=junctions[i],parent=byId.get(j.road),q=nearCourse(p.x,p.z,parent),gap=Math.max(0,q.d-roadHalf(j.road)),inside=Math.max(0,roadHalf(j.road)-q.d);flare=Math.max(flare,fillet(gap)*Math.max(0,1-inside/roadHalf(j.road)));join ||= gap<8;}
   }
   if(junctions.some(j=>j.road===c.id&&Math.abs(j.s-p.s)<13))join=true;
   p.flare=flare;p.join=join;
  }
 }
 // Dynamic edge measurement is also used for markings, rails and terrain.
 const roadWidth=(c,p)=>roadHalf(c.id)+(p.flare||0);
 function battleModes(l){return courses.filter(c=>c.lots.includes(l)).map(c=>({id:c.id,reverse:c.lots[0]!==l}))}
 function destination(c,rev){return c.shortcut?(rev?'N타워 · 팔각정':'주차장'):c.urban?'시청':c.lots[rev?0:1].name}
 // A taut cable runs in three straight spans, supported at the two knots.
 const cableKnots=[0,.12,.88,1],CABIN_FLOOR=.225;
 function cableAt(a,b,u){
  u=clamp(u,0,1);
  const rise=(a.top&&b.top?12:28)*Math.min(1,u/.12,(1-u)/.12);
  return {x:lerp(a.lift.x,b.lift.x,u),z:lerp(a.lift.z,b.lift.z,u),y:lerp(a.y,b.y,u)+.3+rise,yaw:Math.atan2(b.lift.x-a.lift.x,b.lift.z-a.lift.z)}
 }
 function cable(a,b,t){return cableAt(a,b,t*t*(3-2*t))}
 function cableRider(a,b,t){const q=cable(a,b,t);return {...q,y:q.y+CABIN_FLOOR}}
 function liftFloor(l,x,z){const dx=Math.abs(x-l.lift.x),dz=Math.abs(z-l.lift.z);return l.y+(dx<1.24&&dz<1.2?.3+CABIN_FLOOR:dx<3.5&&dz<2.5?.23:0)}
 // NPCs stand and patrol only in the pedestrian strip behind each parking bay.
 function parkingRear(p,u=0){return {x:p.x-Math.cos(p.yaw)*u,z:p.z-Math.cos(p.yaw)*3.7,y:p.y+.095,yaw:p.yaw}}
 function meetup(l){return {x:l.x+(l.course===0?12:-12),z:l.z+(l.top?13:-13),y:l.y};}
 function meetNear(x,z){return lots.find(l=>{const m=meetup(l);return lotAt(x,z)===l&&Math.hypot(m.x-x,m.z-z)<42})}
 const taxiSeats=lots.flatMap((l,i)=>{
  const slot=l.course?4:3,p=parking(l,slot);
  const t=l.taxi={x:OFFSET+p.x,z:p.z,y:l.y+.09,table:'PASSCAB'+i,slot,yaw:p.yaw,doorRotation:p.yaw-Math.PI/2};
  const a=t.doorRotation,project=(dx,dz)=>[t.x+dx*Math.cos(a)+dz*Math.sin(a),t.z-dx*Math.sin(a)+dz*Math.cos(a)];
  return [[.35,.38],[-.6,-.38],[-.6,.38]].map(([dx,dz],j)=>{
   const [x,z]=project(dx,dz);return {id:t.table+'-'+(j+1),x,z,dx,dz,y:t.y+.22,yaw:t.yaw,stand:project(dx,(l.top?1:-1)*1.8),table:t.table};
  });
 });
 const tables=lots.filter(l=>l.top).flatMap(l=>[-9,-4,1].map((x,i)=>({x:OFFSET+l.x+(l.course?-1:1)*x,z:l.z-17,y:l.y+.1,table:'RIDGE'+l.course+i})));
 const cafeSeats=tables.flatMap(t=>[-1,1].map((k,i)=>({...t,id:t.table+'-'+i,x:t.x+k*1.02,yaw:-k*Math.PI/2,stand:[t.x+k*1.6,t.z+1]})));
 const inside=(worldX)=>worldX>1070&&worldX<2130,courseBy=id=>byId.get(+id)||courses[0];
 const lotAt=(x,z,pad=0)=>lots.find(k=>Math.abs(x-k.x)<=k.w/2-pad&&Math.abs(z-k.z)<=k.h/2-pad);
 const stopAt=(x,z,pad=0)=>stops.find(k=>Math.abs(x-k.x)<=k.w/2-pad&&Math.abs(z-k.z)<=k.h/2-pad);
 const grid=new Map(),key=(x,z)=>Math.floor(x/32)*10000+Math.floor(z/32);
 for(const c of roads)for(let i=1;i<c.samples.length;i++){
  const p=c.samples[i],q=c.samples[i-1],dx=p.x-q.x,dz=p.z-q.z;
  const seg={p,q,dx,dz,inv:1/(dx*dx+dz*dz),course:c.id,i,yaw:Math.atan2(dx,dz)};
  const x0=Math.floor(Math.min(p.x,q.x)/32),x1=Math.floor(Math.max(p.x,q.x)/32),z0=Math.floor(Math.min(p.z,q.z)/32),z1=Math.floor(Math.max(p.z,q.z)/32);
  for(let a=x0;a<=x1;a++)for(let b=z0;b<=z1;b++){const k=a*10000+b;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(seg)}
 }
 function nearby(x,z,clearance=0,range=37,exclude=-1,walkPad=null){
  let best=null,d=Infinity,t=0,floor=Infinity;
  const x0=Math.floor((x-range)/32),x1=Math.floor((x+range)/32),z0=Math.floor((z-range)/32),z1=Math.floor((z+range)/32),limit=clearance*clearance;
  for(let a=x0;a<=x1;a++)for(let b=z0;b<=z1;b++)for(const e of grid.get(a*10000+b)||[]){
   if(e.course===exclude)continue;const ax=x-e.q.x,bz=z-e.q.z,u=clamp((ax*e.dx+bz*e.dz)*e.inv,0,1),dd=(ax-u*e.dx)**2+(bz-u*e.dz)**2;
   const flare=lerp(e.q.flare||0,e.p.flare||0,u);
   if(walkPad!==null&&dd>(roadHalf(e.course)+flare+(e.course===3&&walkPad<=.8?2.45:0)-walkPad)**2)continue;
   if(clearance&&dd<limit)floor=Math.min(floor,lerp(e.q.y,e.p.y,u));if(dd<d){best=e;d=dd;t=u}
  }
  if(!best)return null;const {p,q,dx,dz,course,i,yaw}=best;
  return {x:q.x+t*dx,z:q.z+t*dz,y:lerp(q.y,p.y,t),s:lerp(q.s,p.s,t),yaw,course,i,d:Math.sqrt(d),floor,flare:lerp(q.flare||0,p.flare||0,t),join:q.join||p.join};
 }
 function nearCourse(x,z,c){
  let best=null,dist=Infinity;const a=c.samples;
  for(let i=1;i<a.length;i++){
   const p=a[i-1],q=a[i],dx=q.x-p.x,dz=q.z-p.z,d2=dx*dx+dz*dz,t=clamp(((x-p.x)*dx+(z-p.z)*dz)/(d2||1),0,1),xx=p.x+t*dx,zz=p.z+t*dz,dd=(x-xx)**2+(z-zz)**2;
   if(dd<dist){dist=dd;best={x:xx,z:zz,y:lerp(p.y,q.y,t),s:lerp(p.s,q.s,t),yaw:Math.atan2(dx,dz),course:c.id,i,flare:lerp(p.flare||0,q.flare||0,t),join:p.join||q.join};}
  }
  best.d=Math.sqrt(dist);return best;
 }
 function nearest(x,z){const n=nearby(x,z);return n&&n.d<=37?n:roads.map(c=>nearCourse(x,z,c)).sort((a,b)=>a.d-b.d)[0]}
 function point(c,s){s=clamp(s,0,c.len);let l=0,r=c.samples.length-1;while(l+1<r){const m=(l+r)>>1;if(c.samples[m].s<s)l=m;else r=m}
  const a=c.samples[l],b=c.samples[r],f=(s-a.s)/(b.s-a.s||1);return {x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f),y:lerp(a.y,b.y,f),yaw:a.yaw+angle(b.yaw,a.yaw)*f,s,flare:lerp(a.flare||0,b.flare||0,f),join:a.join||b.join};
 }
 function surface(x,z,pad=0){
  const lot=lotAt(x,z,pad),stop=stopAt(x,z,pad);
  if(lot){const t=lot.taxi;
   if(lot.top){if(pad>.8&&tables.some(t=>Math.abs(x+OFFSET-t.x)<2+pad&&Math.abs(z-t.z)<1.25+pad))return {valid:false,y:lot.y,lot};const {cafe}=summit(lot);if([cafe].some(q=>Math.abs(x-q.x)<3.55+pad&&Math.abs(z-q.z)<1.65+pad))return {valid:false,y:lot.y,lot}}
   if(pad>0&&Math.abs(z-lot.z-(lot.top?-3:3))<2.22+pad&&[1,2,3,4,5,6].some(i=>reserved(lot,i)&&Math.abs(parking(lot,i).x-x)<1.05+pad))return {valid:false,y:lot.y,lot};
const dx=x+OFFSET-t.x,dz=z-t.z,a=t.doorRotation,tx=dx*Math.cos(a)-dz*Math.sin(a),tz=dx*Math.sin(a)+dz*Math.cos(a);
   return {y:pad<=.8?liftFloor(lot,x,z):lot.y,lot,valid:!(Math.abs(x-lot.shop.x)<5.75+pad&&Math.abs(z-lot.shop.z-(lot.top?-5:5))<3.7+pad)&&!(Math.abs(tx)<2.1+pad&&Math.abs(tz)<.83+pad)}}
  if(stop)return {y:stop.y,stop,valid:true};
  const p=nearby(x,z,0,12,-1,pad);if(p)return {...p,valid:true};
  const nearestRoad=nearby(x,z,0,12);return nearestRoad?{...nearestRoad,valid:false}:{valid:false,y:0};
 }
 // RIDGE FIELD: long-wavelength ridges, shoulders and eroded gullies with
 // predictable road/lot clearance. Physics still uses the original route samples.
 function terrainHeight(x,z){
  const n=nearby(x,z,9.5,75),u=clamp((188-z)/840,0,1),f=u*u*(3-2*u);
  const ridgeA=Math.exp(-Math.pow((x+224+32*Math.sin(z*.006))/205,2));
  const ridgeB=Math.exp(-Math.pow((x-218-26*Math.cos(z*.0058))/190,2));
  const swell=34*ridgeA+42*ridgeB-12*Math.exp(-Math.pow(x/118,2));
  const fold=7*Math.sin(x*.018+z*.010)+5.5*Math.cos(x*.027-z*.019)+3.3*Math.sin(z*.071+x*.025);
  const detail=1.9*Math.cos(x*.12+z*.091)+1.15*Math.sin(z*.17-x*.08);
  const mass=Math.pow(Math.max(ridgeA,ridgeB),.87);
  let h=2+f*151*mass+Math.sin(Math.PI*u)*swell+Math.min(1,u*4)*(fold+detail);
  if(z>150)h=2+1.2*Math.sin(x*.015)*Math.cos(z*.023);
  if(n&&n.d<75){const t=clamp((n.d-9-(n.flare||0))/66,0,1);h=lerp(n.y-.72,h,t*t*(3-2*t));if((n.course<2||n.course===4||n.join)&&Number.isFinite(n.floor))h=Math.min(h,n.floor-.76)}
  for(const l of [...lots,...stops]){
   const dx=Math.max(0,Math.abs(x-l.x)-l.w/2),dz=Math.max(0,Math.abs(z-l.z)-l.h/2),d=Math.hypot(dx,dz);
   if(d<15){const t=clamp((d-3)/12,0,1);h=lerp(l.y-.62,h,t*t*(3-2*t))}
  }
  return h;
 }
 // Simulation heights denote the road center plane. Feet need the actual
 // painted asphalt/sidewalk surface, not that lower reference plane.
 function walkSurface(x,z,pad=.22){
  const p=surface(x,z,pad);if(!p.valid)return p;
  if(p.lot){const lift=liftFloor(p.lot,x,z);return {...p,y:lift===p.lot.y?p.y+.115:lift+.012};}
  if(p.stop)return {...p,y:p.y+.10};
  const road=byId.get(p.course);const edge=roadHalf(p.course)+(p.flare||0);
  const lift=road?.urban&&p.d>edge-.47?(p.d<edge-.29?.25:p.d>edge+.34?.17:.10):road?.shortcut?.135:.105;
  return {...p,y:p.y+lift};
 }
 function parkedCars(l){return [3,7,11].map((model,j)=>({...parking(l,l.course?3-j:4+j),model}));}
 const staticCars=lots.flatMap(parkedCars);
 function carGap(v,x,z){
  const m=models[v.model]||models[0],dx=x-v.x,dz=z-v.z,cs=Math.cos(v.yaw||0),sn=Math.sin(v.yaw||0);
  return Math.max(Math.abs(dx*cs-dz*sn)-m.w/2,Math.abs(dx*sn+dz*cs)-m.l/2);
 }
 function walkCarBlocked(cars,x0,z0,x,z,y,r=.30){
  const n=Math.max(1,Math.ceil(Math.hypot(x-x0,z-z0)/.23));
  for(const v of cars){if(Math.abs((v.y||0)-y)>2.25||Math.hypot(v.x-x0,v.z-z0)>Math.hypot(x-x0,z-z0)+4)continue;
   const a=carGap(v,x0,z0);if(a<r&&carGap(v,x,z)<=a+.0001)return true;
   if(a<r)continue; // a car may have arrived over a player; let them leave.
   for(let i=1;i<=n;i++)if(carGap(v,lerp(x0,x,i/n),lerp(z0,z,i/n))<r)return true;
  }return false;
 }
 function dismount(car,others){
  const m=models[car.model]||models[0],sn=Math.sin(car.yaw),cs=Math.cos(car.yaw);
  for(const extra of [.48,.72,1.05,1.5])for(const [u,v] of [[m.w/2+extra,0],[-m.w/2-extra,0],[m.w/2+extra,-m.l*.30],[-m.w/2-extra,-m.l*.30],[0,-m.l/2-extra],[0,m.l/2+extra]]){
   const x=car.x+cs*u+sn*v,z=car.z-sn*u+cs*v,p=walkSurface(x,z);
   if(p.valid&&[car,...others].every(c=>Math.abs((c.y||0)-p.y)>2.25||carGap(c,x,z)>=.30))return {x,z,y:p.y,yaw:car.yaw};
  }return null;
 }
 // Slab intersection from the player toward a desired third-person camera.
 // Clamp before the obstacle; the building itself remains visible.
 function cameraDistance(origin,target,bounds,margin=.58){
  const d=[target.x-origin.x,target.y-origin.y,target.z-origin.z],o=[origin.x,origin.y,origin.z],len=Math.hypot(...d);
  if(len<.0001)return len;let best=1;
  const minX=Math.min(origin.x,target.x)-margin,maxX=Math.max(origin.x,target.x)+margin,minY=Math.min(origin.y,target.y)-margin,maxY=Math.max(origin.y,target.y)+margin,minZ=Math.min(origin.z,target.z)-margin,maxZ=Math.max(origin.z,target.z)+margin;
  for(const b of bounds){const a=b.min,c=b.max;
   if(a.x>maxX||c.x<minX||a.y>maxY||c.y<minY||a.z>maxZ||c.z<minZ)continue;
   const lo=[a.x,a.y,a.z],hi=[c.x,c.y,c.z];let enter=0,exit=best,hit=true;
   if(o.every((v,i)=>v>lo[i]&&v<hi[i]))continue;
   for(let i=0;i<3;i++){const pad=Math.max(0,Math.min(margin,Math.max(lo[i]-o[i],o[i]-hi[i])||margin));
    const l=lo[i]-pad,h=hi[i]+pad;
    if(Math.abs(d[i])<1e-8){if(o[i]<l||o[i]>h){hit=false;break;}}
    else{let u=(l-o[i])/d[i],v=(h-o[i])/d[i];if(u>v)[u,v]=[v,u];enter=Math.max(enter,u);exit=Math.min(exit,v);if(enter>exit){hit=false;break;}}
   }
   if(hit&&exit>1e-5)best=Math.min(best,Math.max(.015,enter-.025/len));
  }return len*best;
 }
 function spawn(course=0,top=false){const l=courseBy(course).lots[top?1:0];return {x:l.spawn.x,y:l.y,z:l.spawn.z,yaw:top?0:Math.PI,course:l.course};}
 function parking(l,slot){const col=slot%8,row=Math.floor(slot/8)%2;return {x:l.x+[-25,-19,-13,-7,7,13,19,25][col],z:l.z+(l.top?-1:1)*(row?-9:3),y:l.y,yaw:l.top?0:Math.PI};}
 function shopNear(x,z){return lots.find(l=>Math.hypot(x-l.shop.x,z-l.shop.z)<10)}
 function validColor(v){return typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)}
 function vehicle(model,color,p,wheelColor){return {wheelColor:validColor(wheelColor)?wheelColor:defaultWheel(model),model:clamp(model|0,0,models.length-1),color:validColor(color)?color:models[model]?.color||colors[0],x:p.x,z:p.z,y:p.y,yaw:p.yaw||0,vx:0,vz:0,speed:0,slip:0}}
 function step(v,input,dt){
  dt=clamp(dt,0,.05);const m=models[v.model]||models[0];const gas=clamp(+input.gas||0,-1,1),steer=clamp(+input.steer||0,-1,1),brake=!!input.brake;
  let fx=Math.sin(v.yaw),fz=Math.cos(v.yaw),rx=fz,rz=-fx;
  let forward=v.vx*fx+v.vz*fz,side=v.vx*rx+v.vz*rz;
  // A short, smoothly fading launch assist, independent of cornering/drift.
  // Brake to zero before changing direction; reverse has its own low-speed assist.
  const prev=forward,magnitude=Math.abs(prev),launch=1-clamp(magnitude/7.2,0,1),reverseLaunch=1-clamp(magnitude/4.5,0,1);
  if(gas&&prev*gas<0){
   const stopRate=gas<0?22:15;
   forward=Math.sign(prev)*Math.max(0,magnitude-stopRate*Math.abs(gas)*dt);
  }else{
   const boost=brake?0:launch*launch*1.65,reverseBoost=brake?0:reverseLaunch*reverseLaunch*1.12;
   const accel=gas>0?(7.3+2.5*Math.min(1,Math.max(0,prev)/25))*m.power*(1+boost):gas<0?-7*(m.kind==='bus'?.68:.78+.22*m.power)*(1+reverseBoost):0;
   forward+=accel*Math.abs(gas)*dt;
  }
  forward*=Math.exp(-dt*(gas?.135:.85));if(brake)forward*=Math.exp(-dt*.95);
  const cap=m.maxKmh/3.6,reverseCap=m.kind==='bus'?5.5:9;
  forward=clamp(forward,-reverseCap,cap);
  // Original pre-pass12 steering and lateral traction, including drift.
  const turn=-steer*Math.sign(forward||1)*Math.min(1,Math.abs(forward)/2)*(brake?2.78:2.04)*(1-.43*Math.min(1,Math.abs(forward)/36))*dt;
  v.yaw+=turn*travelScale(forward);v.yaw=Math.atan2(Math.sin(v.yaw),Math.cos(v.yaw));
  side-=turn*forward;side*=Math.exp(-dt*(brake?2.1:10.5*m.grip));side=clamp(side,-15,15);
  // Cap total speed as well as straight-line speed, so a drift cannot bypass the bus limit.
  const actual=Math.hypot(forward,side),limit=forward<0?reverseCap:cap;
  if(actual>limit){forward*=limit/actual;side*=limit/actual;}
  fx=Math.sin(v.yaw);fz=Math.cos(v.yaw);rx=fz;rz=-fx;
  v.vx=fx*forward+rx*side;v.vz=fz*forward+rz*side;
  const travel=dt*travelScale(Math.hypot(v.vx,v.vz)),nx=v.x+v.vx*travel,nz=v.z+v.vz*travel,next=surface(nx,nz,1.07);
  v.impact=0;v.scrape=0;
  if(next.valid){v.x=nx;v.z=nz;v.y=next.y;}
  else if(next.join&&!next.lot){
   // A rounded junction mouth is not a barrier. Let the car use the visible
   // apron with a small clearance; at its actual grass edge slide quietly.
   const f=surface(nx,nz,.12);
   if(f.valid){v.x=nx;v.z=nz;v.y=f.y}
   else{
    const a=surface(nx,v.z,.12),b=surface(v.x,nz,.12);
    if(a.valid){v.x=nx;v.y=a.y;v.vz*=.65;}
    else if(b.valid){v.z=nz;v.y=b.y;v.vx*=.65;}
    else {v.vx*=.75;v.vz*=.75;}
   }
  }
  else if(next.d>roadHalf(next.course)+(next.flare||0)-1.07 && next.s>.05 && next.s<courseBy(next.course).len-.05){
   // Split momentum into the road tangent and outward normal at contact.
   const ax=(nx-next.x)/next.d,az=(nz-next.z)/next.d;
   const hit=Math.max(0,v.vx*ax+v.vz*az),speed=Math.hypot(v.vx,v.vz);
   const along=(v.vz*ax-v.vx*az)*Math.exp(-dt*.58)*(1-.22*hit/Math.max(1,speed));
   const bounce=Math.min(4.8,hit*.20),edge=roadHalf(next.course)+(next.flare||0)-1.085;
   v.vx=-az*along-ax*bounce;v.vz=ax*along-az*bounce;
   const x=next.x+edge*ax,z=next.z+edge*az,f=surface(x,z,1.07);
   if(f.valid){v.x=x;v.z=z;v.y=f.y}
   if(Math.abs(along)>1){
    const sign=Math.sign(along)*(forward<0?-1:1);
    v.yaw+=angle(Math.atan2(-az*sign,ax*sign),v.yaw)*(1-Math.exp(-dt*10));
   }
   v.impact=hit;v.scrape=Math.abs(along);
  }
  else {v.impact=Math.hypot(v.vx,v.vz)*.56;v.vx*=.44;v.vz*=.44;const a=surface(nx,v.z,1.07),b=surface(v.x,nz,1.07);if(a.valid){v.x=nx;v.y=a.y}else if(b.valid){v.z=nz;v.y=b.y}}
  v.speed=Math.hypot(v.vx,v.vz);v.slip=Math.abs(side);return v;
 }
 function directed(c,s,reverse){const p=point(c,reverse?c.len-s:s);if(reverse)p.yaw+=Math.PI;return p;}
 function raceProgress(v,c,reverse,previous){const p=nearCourse(v.x,v.z,c),d=reverse?c.len-p.s:p.s;
  if(p.d>HALF+1||d>previous+20)return previous;return Math.max(previous,d);}
 // Summit facilities and signed downhill trails share the server's coordinates.
 function summit(l){const k=l.course?-1:1;return {cafe:{x:l.x+10*k,z:l.z-17},ticker:{x:l.x-4*k,z:l.z-21},}}
 function station(x,z,kind,range=5){return lots.find(l=>{if(!l.top)return false;const q=summit(l)[kind];return q&&Math.hypot(x-q.x,z-q.z)<range})}
 const reserved=(l,i)=>l.course?[1,2,3].includes(i):[4,5,6].includes(i);
 return {walkSurface,staticCars,parkedCars,carGap,walkCarBlocked,dismount,cameraDistance,destination,cable,cableAt,cableRider,cableKnots,CABIN_FLOOR,liftFloor,parkingRear,roads,junctions,roadHalf,roadWidth,cafeSeats,tables,summit,station,reserved,OFFSET,WIDTH,HALF,MAX_SPEED,travelScale,models,rentalGroups,npcModels,colors,busColors,engineVoices,defaultWheel,battleModes,meetup,meetNear,courses,lots,stops,stopAt,taxiSeats,nearby,inside,courseBy,nearCourse,nearest,point,lotAt,shopNear,surface,terrainHeight,spawn,parking,validColor,vehicle,step,angle,clamp,directed,raceProgress};
});
