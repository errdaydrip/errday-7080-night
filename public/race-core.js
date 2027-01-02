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
 const names=['T3','S9','E9','A86','F7T','C7','G32','WX','G34','NX','P93','F7C','PT'];
 models.forEach((m,i)=>{m.name=names[i];m.power=1+(i%3-1)*.012;m.grip=1+(i%4-1.5)*.009;if([3,4,5,9,11].includes(i))m.lights='pop'});
 const defaultWheel=i=>models[i]?.gold?'#b69a5d':'#c3c4bf';
 const colors=['#f6c527','#e83b3b','#276bce','#f1eee9','#292d36','#8c939e','#37a56c','#b365d0','#e98a46','#c7b199'];
 // Four drivable roads, with separate mountain climbs joined only at the city base.
 const defs=[
 {id:0,name:'남산',subtitle:'NAMSAN PASS',landmark:'N타워',points:[
 [-225,188],[-225,113],[-271,55],[-339,39],[-365,6],[-348,-23],[-268,-28],[-175,-3],[-127,-14],[-110,-45],[-132,-73],[-237,-94],[-322,-96],[-352,-126],[-334,-158],[-239,-165],[-141,-143],[-97,-162],[-91,-199],[-120,-222],[-205,-229],[-291,-230],[-351,-258],[-367,-301],[-340,-330],[-260,-320],[-192,-285],[-133,-283],[-105,-311],[-118,-350],[-203,-379],[-280,-380],[-313,-413],[-300,-446],[-236,-465],[-184,-450],[-131,-458],[-109,-498],[-134,-536],[-198,-546],[-219,-588],[-219,-632]]},
 {id:1,name:'북악스카이웨이',subtitle:'BUGAK RIDGE',landmark:'팔각정',points:[
 [220,188],[220,123],[180,73],[123,64],[94,35],[110,-1],[164,-10],[255,30],[337,33],[372,-6],[353,-44],[290,-57],[209,-47],[173,-70],[185,-107],[256,-128],[335,-108],[371,-133],[366,-173],[337,-192],[244,-190],[165,-160],[105,-176],[82,-218],[100,-254],[162,-272],[230,-248],[307,-243],[352,-274],[332,-311],[265,-322],[183,-316],[145,-344],[164,-384],[234,-397],[307,-371],[365,-390],[378,-434],[348,-468],[272,-468],[204,-443],[132,-444],[105,-479],[126,-516],[184,-537],[219,-579],[211,-632]]},
 {id:3,name:'서울 주택가',subtitle:'SEOUL TOWN',urban:true,points:[[-201,205],[-169,205],[-148,219],[-117,252],[-88,258],[-65,233],[-51,205],[-26,191],[6,196],[25,228],[51,252],[80,250],[100,230],[115,203],[145,193],[174,202],[196,205]]},
 {id:4,name:'서울 도심 테크니컬',subtitle:'SEOUL STREET',urban:true,points:[[220,222],[223,289],[271,329],[306,354],[317,392],[289,420],[252,419],[218,390],[185,367],[158,373],[143,411],[157,465],[139,495],[101,506],[67,485],[49,438],[19,406],[-16,410],[-39,452],[-64,502],[-103,523],[-143,512],[-162,478],[-146,442],[-114,416],[-105,377],[-135,347],[-175,353],[-202,390],[-228,422],[-267,427],[-299,405],[-309,370],[-293,329],[-251,294],[-225,264],[-225,222]]},
 ...[0,1].map(i=>{
   const k=i?1:-1,base=i?220:225,top=i?211:219;
   const a=[[base+26,205],[base+63,205],[358,193],[400,167],[433,135],[475,112]];
   // Separate outer mountainside switchbacks: narrow straights, frequent 150° bends.
   if(!i){
    // Unequal traverses joined by round switchbacks with short braking straights.
    a.push([501,82],[501,62],[482,49],[429,44],[399,31],[394,15],[402,1],[425,-5],
      [484,-12],[503,-25],[506,-42],[493,-56],[410,-71],[392,-86],[391,-102],[405,-117],
      [467,-122],[491,-135],[497,-151],[491,-165],[463,-177],[413,-189],[392,-204],[392,-224],
      [409,-239],[480,-246],[501,-259],[503,-277],[490,-293],[417,-311],[398,-327],[399,-347],
      [418,-362],[479,-369],[502,-386],[503,-405],[485,-418],[401,-433],[389,-451],[397,-470],
      [421,-479],[471,-488],[493,-505],[493,-522],[474,-538],[417,-552],[396,-573],[401,-596],
      [425,-612],[470,-626],[479,-644],[472,-665]);
   }else{
   for(let j=0;j<10;j++){const z=72-j*73,outer=j%2===0;const x=outer?490:410,other=outer?410:490;a.push([x,z+12],[x,z-6],[(x+other)/2,z-26],[other,z-43]);}
   }
   a.push([453,-679],[416,-705],[355,-712],[285,-710],[top+15,-700],[top,-679],[top,-655]);
   return {id:6+i,name:i?'북악 헤어핀':'남산 헤어핀',subtitle:i?'BUGAK SWITCHBACK':'NAMSAN SWITCHBACK',mountain:i,alternate:true,points:a.map(([x,z])=>[k*x,z])};
 })

 ];
 const pads=[[-205,-229],[244,-190]];
 function cat(a,b,c,d,t){return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)}
 function build(def){
  const points=def.points.map(([x,z])=>[x,z,4]),rough=[];
  for(let i=0;i<points.length-1;i++){
   const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
   const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/(def.id===6?1.45:2));
   for(let j=0;j<count;j++)rough.push({x:cat(a[0],b[0],c[0],d[0],j/count),z:cat(a[1],b[1],c[1],d[1],j/count),y:cat(a[2],b[2],c[2],d[2],j/count)});
  }
  const end=points.at(-1);rough.push({x:end[0],z:end[1],y:end[2]});
  let len=0;rough.forEach((p,i)=>{if(i)len+=Math.hypot(p.x-rough[i-1].x,p.z-rough[i-1].z);p.s=len;const a=rough[Math.max(0,i-1)],b=rough[Math.min(rough.length-1,i+1)];p.yaw=Math.atan2(b.x-a.x,b.z-a.z);});
  const base=rough[0],top=rough.at(-1);
  const hill=def.id<2?def.id:def.mountain;const grade=(s)=>{const margin=def.alternate?45:32,t=clamp((s-margin)/(len-margin*2),0,1);return hill!==undefined?4+(hill?172:165)*t+2.6*Math.sin(t*Math.PI*8):4;};
  for(const p of rough)p.y=grade(p.s);
  const rest=def.id<2&&rough.find(p=>p.x===pads[def.id][0]&&p.z===pads[def.id][1]);
  if(rest)for(const p of rough){const f=clamp((Math.abs(p.s-rest.s)-24)/35,0,1);p.y=lerp(grade(rest.s),p.y,f*f*(3-2*f))}
  const lots=[{x:base.x,z:base.z+17,y:base.y,w:61,h:44,course:def.id,top:false},{x:top.x,z:top.z-14,y:top.y,w:64,h:47,course:def.id,top:true}];
  // Retail and vehicle lanes share the parking surface, not the mountain road.
  for(const lot of lots){lot.shop={x:lot.x+(def.id===0?-20:20),z:lot.z+(lot.top?-12:12),y:lot.y};lot.spawn={x:lot.shop.x,z:lot.shop.z+(lot.top?6:-6),y:lot.y};}
  return {...def,samples:rough,len,lots};
 }

 const courses=defs.map(build),byId=new Map(courses.map(c=>[c.id,c])),lots=courses.slice(0,2).flatMap(c=>c.lots);
 const town=byId.get(3),city=byId.get(4);
 town.lots=[lots[0],lots[2]];city.lots=[lots[2],lots[0]];byId.get(6).lots=[lots[0],lots[1]];byId.get(7).lots=[lots[2],lots[3]];
 const stops=pads.map(([x,z],i)=>({x,z:z-9,w:36,h:19,y:courses[i].samples.find(p=>p.x===x&&p.z===z).y,course:i,stop:true}));
 // Compose races from physically drivable road samples. Connectors are only
 // through the two lower parking plazas, never across the mountaintops.
 function composite(id,name,subtitle,segments,ends){
  const samples=[];let len=0;
  function add(p){const prev=samples.at(-1);if(prev){const d=Math.hypot(p.x-prev.x,p.z-prev.z);if(d<.0001)return;len+=d}samples.push({...p,s:len})}
  for(const segment of segments){if(!segment.length)continue;
   const a=samples.at(-1),b=segment[0];
   if(a){const count=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/1.8);for(let j=1;j<count;j++)add({x:lerp(a.x,b.x,j/count),z:lerp(a.z,b.z,j/count),y:lerp(a.y,b.y,j/count)})}
   segment.forEach(add);
  }
  for(let i=0;i<samples.length;i++){const a=samples[Math.max(0,i-1)],b=samples[Math.min(samples.length-1,i+1)];samples[i].yaw=Math.atan2(b.x-a.x,b.z-a.z)}
  return {id,name,subtitle,samples,lots:ends,len}
 }
 const center=lot=>({x:lot.x,z:lot.z,y:lot.y});
 const cross=composite(2,'남산 · 북악 종단','TWO MOUNTAINS',[
  [...courses[0].samples].reverse(),[center(lots[0])],town.samples,[center(lots[2])],courses[1].samples
 ],[lots[1],lots[3]]);
 const crossB=composite(8,'남산 · 북악 헤어핀','SWITCHBACK TOUR',[
  [...byId.get(6).samples].reverse(),[center(lots[0])],[...city.samples].reverse(),[center(lots[2])],byId.get(7).samples
 ],[lots[1],lots[3]]);
 byId.set(2,cross);byId.set(8,crossB);
 // A point-to-point urban route; never force a lap back to the same car park.
 const cityA=composite(5,'서울 주택가 배틀','TOWN BATTLE',[town.samples],[lots[0],lots[2]]);
 byId.set(5,cityA);
 function battleModes(lot){
  if(!lot)return [];
  if(lot.top)return [{id:lot.course,reverse:true},{id:6+lot.course,reverse:true},{id:2,reverse:lot.course===1},{id:8,reverse:lot.course===1}];
  return [{id:lot.course,reverse:false},{id:6+lot.course,reverse:false},{id:5,reverse:lot.course===1},{id:4,reverse:lot.course===0}];
 }
 function meetup(l){return {x:l.x+(l.course===0?12:-12),z:l.z+(l.top?13:-13),y:l.y};}
 function meetNear(x,z){return lots.find(l=>{const m=meetup(l);return lotAt(x,z)===l&&Math.hypot(m.x-x,m.z-z)<42})}
 const taxiSeats=lots.flatMap((l,i)=>{
  const t=l.taxi={x:OFFSET+l.x+(l.course?-19:19),z:l.z+(l.top?-14:14),y:l.y+.09,table:'PASSCAB'+i};
  return [[.35,.38],[-.6,-.38],[-.6,.38]].map(([dx,dz],j)=>({id:t.table+'-'+(j+1),x:t.x+dx,z:t.z+dz,y:t.y+.22,yaw:Math.PI/2,stand:[t.x+dx,t.z+(l.top?1:-1)*1.8],table:t.table}));
 });
 const inside=(worldX)=>worldX>1070&&worldX<2130,courseBy=id=>byId.get(+id)||courses[0];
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
  if(lot){const t=lot.taxi;
   if(lot.top){const {cafe,bike}=summit(lot);if([cafe,bike].some(q=>Math.abs(x-q.x)<3.55+pad&&Math.abs(z-q.z)<1.65+pad))return {valid:false,y:lot.y,lot}}
   if(pad>0&&Math.abs(z-lot.z-(lot.top?-3:3))<2.22+pad&&[1,2,3,4,5,6].some(i=>reserved(lot,i)&&Math.abs(parking(lot,i).x-x)<1.05+pad))return {valid:false,y:lot.y,lot};
return {y:lot.y,lot,valid:!(Math.abs(x-lot.shop.x)<5.75+pad&&Math.abs(z-lot.shop.z-(lot.top?-5:5))<3.7+pad)&&!(Math.abs(x+OFFSET-t.x)<2.1+pad&&Math.abs(z-t.z)<.83+pad)}}
  if(stop)return {y:stop.y,stop,valid:true};
  const p=nearby(x,z);return p?{...p,valid:p.d<=HALF-pad}:{valid:false,y:0};
 }
 // RIDGE FIELD: long-wavelength ridges, shoulders and eroded gullies with
 // predictable road/lot clearance. Physics still uses the original route samples.
 const trailGrid=new Map(),cell=(x,z)=>Math.floor(x/24)*4096+Math.floor(z/24);
 function terrainHeight(x,z){
  const n=nearby(x,z),u=clamp((188-z)/840,0,1),f=u*u*(3-2*u);
  const ridgeA=Math.exp(-Math.pow((x+224+32*Math.sin(z*.006))/205,2));
  const ridgeB=Math.exp(-Math.pow((x-218-26*Math.cos(z*.0058))/190,2));
  const swell=34*ridgeA+42*ridgeB-12*Math.exp(-Math.pow(x/118,2));
  const fold=7*Math.sin(x*.018+z*.010)+5.5*Math.cos(x*.027-z*.019)+3.3*Math.sin(z*.071+x*.025);
  const detail=1.9*Math.cos(x*.12+z*.091)+1.15*Math.sin(z*.17-x*.08);
  const mass=Math.pow(Math.max(ridgeA,ridgeB),.87);
  let h=2+f*151*mass+Math.sin(Math.PI*u)*swell+Math.min(1,u*4)*(fold+detail);
  if(z>150)h=2+1.2*Math.sin(x*.015)*Math.cos(z*.023);
  if(n&&n.d<75){const t=clamp((n.d-9)/66,0,1);h=lerp(n.y-.72,h,t*t*(3-2*t))}
  const ridge=trailGrid.get(cell(x,z));
  if(ridge&&(!n||n.d>10)){
   let d=24,base=h;
   for(const p of ridge){const r=Math.hypot(x-p.x,z-p.z);if(r<d){d=r;base=p.y-.28}}
   const t=clamp((24-d)/20,0,1);
   h=lerp(h,base,t*t*(3-2*t)*(n?clamp((n.d-10)/16,0,1):1));
  }
  for(const l of [...lots,...stops]){
   const dx=Math.max(0,Math.abs(x-l.x)-l.w/2),dz=Math.max(0,Math.abs(z-l.z)-l.h/2),d=Math.hypot(dx,dz);
   if(d<15){const t=clamp((d-3)/12,0,1);h=lerp(l.y-.62,h,t*t*(3-2*t))}
  }
  return h;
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
  else if(next.d>HALF-1.07 && next.s>.05 && next.s<courseBy(next.course).len-.05){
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
  else {v.impact=Math.hypot(v.vx,v.vz)*.56;v.vx*=.44;v.vz*=.44;const a=surface(nx,v.z,1.07),b=surface(v.x,nz,1.07);if(a.valid){v.x=nx;v.y=a.y}else if(b.valid){v.z=nz;v.y=b.y}}
  v.speed=Math.hypot(v.vx,v.vz);v.slip=Math.abs(side);return v;
 }
 function directed(c,s,reverse){const p=point(c,reverse?c.len-s:s);if(reverse)p.yaw+=Math.PI;return p;}
 function raceProgress(v,c,reverse,previous){const p=nearCourse(v.x,v.z,c),d=reverse?c.len-p.s:p.s;
  if(p.d>HALF+1||d>previous+20)return previous;return Math.max(previous,d);}
 // Summit facilities and signed downhill trails share the server's coordinates.
 function summit(l){const k=l.course?-1:1;return {cafe:{x:l.x+10*k,z:l.z-17},bike:{x:l.x-10*k,z:l.z+18},deck:{x:l.x+28*k,z:l.z+12}}}
 function station(x,z,kind,range=5){return lots.find(l=>{if(!l.top)return false;const q=summit(l)[kind];return Math.hypot(x-q.x,z-q.z)<range})}
 const reserved=(l,i)=>l.course?[1,2,3].includes(i):[4,5,6].includes(i);
 function trail(l){
  const k=l.course?-1:1,b=summit(l).bike,finish=lots[l.course*2];
  const way=[[b.x+5*k,b.z],[b.x,-615],[l.x+15*k,-586],[l.x+45*k,-555],[l.x+62*k,-532],...(l.course?[[144,-504],[113,-459],[61,-452]]:[[-103*k,-512]]),[-57*k,l.course?-442:-483],[-38*k,-445],[-73*k,-394],[-43*k,-335],[-64*k,-299],[-28*k,-245],[-53*k,-178],[-27*k,-128],[-71*k,-64],[-37*k,3],[-63*k,64],[-117*k,97],[-146*k,133],[finish.x+12*k,179],[finish.x+12*k,finish.z-15]];
  const c=build({id:20+l.course,points:way}),a=c.samples;
  for(const p of a){
   const n=nearby(p.x,p.z),t=p.s/c.len;
   p.y=Math.max(terrainHeight(p.x,p.z)+.25,l.y*(1-t)+4*t, n&&n.d<9?n.y+.14:0);
  }
  // Limit sudden elevation changes and match the trailhead and finish to the plazas.
  for(let i=a.length-2;i>=0;i--)a[i].y=Math.max(a[i].y,a[i+1].y-.45*(a[i+1].s-a[i].s));
  for(let i=1;i<a.length;i++)a[i].y=Math.max(a[i].y,a[i-1].y-.48*(a[i].s-a[i-1].s));
  const jumps=[];let crossing=false;
  for(const p of a){const n=nearby(p.x,p.z),on=!!(n&&n.d<7&&!lotAt(p.x,p.z));
   if(on&&!crossing&&p.s>24&&p.s<c.len-20&&(!jumps.length||p.s-jumps.at(-1)>36))jumps.push(p.s);
   crossing=on;
  }
  c.jumps=jumps;return c;
 }
 const trails=[trail(lots[1]),trail(lots[3])];
 for(const t of trails)for(const p of t.samples)for(const dx of [-24,0,24])for(const dz of [-24,0,24]){
  const id=cell(p.x+dx,p.z+dz);if(!trailGrid.has(id))trailGrid.set(id,[]);trailGrid.get(id).push(p);
 }
 function bikePoint(c,s,lane=0){
  const p=point(c,s);p.x+=Math.cos(p.yaw)*lane;p.z-=Math.sin(p.yaw)*lane;
  p.lift=0;p.air=false;
  for(const j of c.jumps){const d=s-j;if(d>=-10&&d< -3)p.lift=1.45*(d+10)/7;
   if(d>=-3&&d<22){const t=(d+3)/25;p.lift=1.45*(1-t)+4*3.25*t*(1-t);p.air=true}}
  p.y+=p.lift;return p;
 }
 function bikeStep(v,i,dt){
  const c=trails[v.trail];dt=clamp(dt,0,.05);
  const slow=i.gas<0||i.brake;
  v.speed=clamp(v.speed+dt*(slow?-14:(i.gas>0?7:3.8)-v.speed*.28),0,21);
  const steer=clamp(+i.steer||0,-1,1);
  v.lane=clamp(v.lane+dt*(-steer*4.8-v.lane*.38),-1.38,1.38);
  if(Math.abs(v.lane)>1.32)v.speed*=Math.exp(-dt*1.6);
  v.s=Math.min(c.len,v.s+dt*v.speed);const p=bikePoint(c,v.s,v.lane);
  const q=bikePoint(c,v.s+1,v.lane);
  Object.assign(v,p,{pitch:-Math.atan2(q.y-p.y,1),yaw:p.yaw-steer*.15,roll:steer*.19,vx:Math.sin(p.yaw)*v.speed,vz:Math.cos(p.yaw)*v.speed});
  return v.s>=c.len;
 }
 return {summit,station,reserved,trails,bikePoint,bikeStep,OFFSET,WIDTH,HALF,MAX_SPEED,models,colors,defaultWheel,battleModes,meetup,meetNear,courses,lots,stops,stopAt,taxiSeats,nearby,inside,courseBy,nearCourse,nearest,point,lotAt,shopNear,surface,terrainHeight,spawn,parking,validColor,vehicle,step,angle,clamp,directed,raceProgress};
});
