/* Original ERRDAY mountain zone. Lazy scene construction; shared player avatar,
   taxi, joystick, action and order controls. */
(function(){
 'use strict';
 const C=window.RaceCore,T=window.THREE;
 if(!C||!T)return;
 let root=null,active=false,sock=null,old=null,own=null,serverCars=new Map(),visuals=new Map(),races=[],serverClock=0,driving=false,menu=false,chosen=0,paint=C.models[0].color,touch={gas:false,reverse:false,brake:false},cameraReady=false,sendAt=0,hudAt=0,lastSnap=0,driveCameraYaw=0,selecting=false,viewCourse=0;
 let HUD=null,Pedals=null,map=null,mapCtx=null,orderOld=null,mapBase=null;
 const asset=(i)=>'/race-catalog/'+(i+1)+'.webp';
 const matCache=new Map(),geoCache=new Map();
 function material(color,roughness=.89){const k=color+'/'+roughness;if(!matCache.has(k))matCache.set(k,new T.MeshStandardMaterial({color,roughness,metalness:.02}));return matCache.get(k)}
 const boxGeo=(w,h,d)=>{const k='b'+[w,h,d].join(',');if(!geoCache.has(k))geoCache.set(k,new T.BoxGeometry(w,h,d));return geoCache.get(k)};
 function mesh(g,m,x=0,y=0,z=0,parent=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 function box(w,h,d,x,y,z,m,parent=root){return mesh(boxGeo(w,h,d),typeof m==='string'?material(m):m,x,y,z,parent)}
 function cyl(a,b,h,x,y,z,m,parent=root,n=12){return mesh(new T.CylinderGeometry(a,b,h,n),typeof m==='string'?material(m):m,x,y,z,parent)}
 function lineBox(a,b,width,height,m,parent=root){const dx=b.x-a.x,dz=b.z-a.z,dy=(b.y||0)-(a.y||0),o=box(width,height,Math.hypot(dx,dz,dy),(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,m,parent);o.rotation.y=Math.atan2(dx,dz);o.rotation.x=-Math.atan2(dy,Math.hypot(dx,dz));return o;}
 function seeded(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
 const rnd=seeded(7091);
 function texCanvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
 function textSign(text,x,y,z,w,h,ry=0,color='#eff2e6',bg='#1b352e',parent=root){
  const tex=texCanvas(768,192,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle='#d3c591';g.lineWidth=7;g.strokeRect(12,12,w-24,h-24);g.fillStyle=color;g.font='bold 74px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2,w-44)});
  const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),x,y,z,parent);o.rotation.y=ry;return o;
 }
 const asphalt=()=>{const t=texCanvas(256,256,(g,w,h)=>{g.fillStyle='#454a4a';g.fillRect(0,0,w,h);const r=seeded(42);for(let i=0;i<18000;i++){const a=35+r()*68;g.fillStyle='rgba('+a+','+(a+2)+','+(a+2)+',.35)';g.fillRect(r()*w,r()*h,1+r()*3,1+r()*2)}for(let x of [35,73,183,221]){
  const a=g.createLinearGradient(x-13,0,x+13,0);a.addColorStop(0,'#121a2200');a.addColorStop(.5,'#121a2240');a.addColorStop(1,'#121a2200');g.fillStyle=a;g.fillRect(x-13,0,26,256)}
 for(let k=0;k<8;k++){g.strokeStyle='rgba(26,30,33,.28)';g.lineWidth=.7;let x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=(r()-.5)*58;y+=r()*35;g.lineTo(x,y)}g.stroke()}});
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return new T.MeshStandardMaterial({map:t,roughness:.99,color:'#b8bbb8'});};
 let roadMat=null;
 function strip(samples,left,right,lift,mat,parent=root){
  const pos=[],uv=[],ix=[],tint=[];
  for(let i=0;i<samples.length;i++){const p=samples[i],cx=Math.cos(p.yaw),cz=-Math.sin(p.yaw);
   for(const o of [left,right]){pos.push(p.x+cx*o,p.y+lift,p.z+cz*o);uv.push(.5+o/12,p.s/12);
    const v=.5+.5*Math.sin(p.x*.31+p.z*.29+o*.23)*Math.cos(p.z*.77-p.x*.45);
    const a=.52+.48*v;tint.push(a,a+.015,a+.045)}
   if(i){const k=i*2;ix.push(k-2,k,k-1,k-1,k,k+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  // correct the orientation even when track curves back on itself.
  const m=mat;if(mat===roadMat){g.setAttribute('color',new T.Float32BufferAttribute(tint,3));m.vertexColors=true}
  m.side=T.DoubleSide;return mesh(g,m,0,0,0,parent);
 }
 const heightAt=C.terrainHeight;
 function terrain(){
  // A single continuous elevation mesh bridges both mountain profiles.
  const nx=268,nz=365,x0=-536,z0=-840,sz=4.0,p=[],col=[],uv=[],ind=[],r=seeded(1211);
  const ca=new T.Color('#38543b'),cb=new T.Color('#607b4d'),cc=new T.Color('#31432e');
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+i*sz,z=z0+j*sz,h=heightAt(x,z);p.push(x,h,z);uv.push(x/29,z/29);const t=.5+.28*Math.sin(x*.027+z*.036)+.22*r(),color=ca.clone().lerp(cb,C.clamp(t,0,1)).lerp(cc,C.clamp((h-117)/70,0,.5));col.push(color.r,color.g,color.b);}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;ind.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();mesh(g,new T.MeshStandardMaterial({map:grass(),vertexColors:true,roughness:1,side:T.DoubleSide}));
 }
 function instanced(geom,mat,objects,parent=root,chunk=false){
  if(!chunk&&objects.length>180){
   const buckets=new Map();
   for(const v of objects){const key=Math.floor(v.x/145)*100+Math.floor(v.z/145);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(v)}
   for(const group of buckets.values()){const m=instanced(geom,mat,group,parent,true);m.computeBoundingSphere?.();m.userData.region=m.boundingSphere?.center.clone()}
   return;
  }
  const m=new T.InstancedMesh(geom,mat,objects.length),o=new T.Object3D();objects.forEach((v,i)=>{o.position.set(v.x,v.y,v.z);o.rotation.set(v.rx||0,v.yaw||0,v.rz||0,"YXZ");o.scale.set(v.sx??1,v.sy??1,v.sz??1);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(v.color)m.setColorAt(i,new T.Color(v.color));});m.instanceMatrix.needsUpdate=true;parent.add(m);return m}
 function roads(){
  roadMat=asphalt();const paving=roadMat.clone();
  const shoulder=material('#85877a'),white=material('#e3e1d7'),yellow=material('#d7a434'),steel=material('#89908d',.5),dark=material('#5e6867');
  for(const c of C.courses){
   const s=c.samples;strip(s,-C.HALF-.55,C.HALF+.55,.025,shoulder);strip(s,-C.HALF,C.HALF,.072,roadMat);strip(s,-C.HALF+.2,-C.HALF+.33,.087,white);strip(s,C.HALF-.33,C.HALF-.2,.087,white);
   const rails=[],posts=[],lamps=[],blocks=[],brick=material('#777c6d');
   for(let d=15;d<c.len-15;d+=3.8){const p=C.point(c,d),q=C.point(c,Math.min(c.len,d+3.8)),side=c.id===0?-1:1;
    for(const sign of [-1,1]){
     const x=p.x+Math.cos(p.yaw)*sign*(C.HALF+.45),z=p.z-Math.sin(p.yaw)*sign*(C.HALF+.45);
     if(C.lotAt(x,z)||C.stopAt(x,z))continue;
     if(sign===side){
      const a={x,y:p.y+.5,z},b={x:q.x+Math.cos(q.yaw)*sign*(C.HALF+.45),y:q.y+.5,z:q.z-Math.sin(q.yaw)*sign*(C.HALF+.45)};
      rails.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,yaw:Math.atan2(b.x-a.x,b.z-a.z),rx:-Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z)),sx:.13,sy:.18,sz:Math.hypot(b.x-a.x,b.z-a.z)+.09});posts.push({x,y:p.y+.32,z,sx:.11,sy:.72,sz:.11});
     }else{
      blocks.push({x,y:p.y+.35,z,yaw:p.yaw,sx:.45,sy:.7,sz:3.85,color:Math.floor(d/4)%2?'#8a8b7e':'#777d72'});
     }
    }
    if(Math.round(d/3.8)%10===4){const sign=side,x=p.x+Math.cos(p.yaw)*sign*7.1,z=p.z-Math.sin(p.yaw)*sign*7.1;lamps.push({x,y:p.y+2.55,z,yaw:p.yaw,side});}
   }
   const unit=boxGeo(1,1,1);instanced(unit,steel,rails);instanced(unit,dark,posts);
   instanced(unit,new T.MeshBasicMaterial({color:'#ffab31'}),posts.filter((_,i)=>i%2===0).map(b=>({...b,y:b.y+.43,sx:.19,sy:.13,sz:.19})));instanced(unit,brick,blocks);
   for(const p of lamps){cyl(.07,.11,5.4,p.x,p.y,p.z,dark);const arm=box(2.2,.09,.12,p.x-Math.cos(p.yaw)*p.side*.95,p.y+2.56,p.z+Math.sin(p.yaw)*p.side*.95,steel);arm.rotation.y=p.yaw;box(.46,.12,.25,p.x-Math.cos(p.yaw)*p.side*2,p.y+2.52,p.z+Math.sin(p.yaw)*p.side*2,material('#d7d7b9'))}
   // Direction boards and safety gate at both ends.
   for(const sign of [0,1]){const p=C.point(c,sign?c.len-32:32);const z=p.z,x=p.x;const a=new T.Group();a.position.set(x,p.y,z);a.rotation.y=p.yaw+(sign?0:Math.PI);root.add(a);
    box(.22,4.4,.22,-6.3,2.2,0,steel,a);box(.22,4.4,.22,6.3,2.2,0,steel,a);box(12.9,.55,.3,0,4.25,0,material('#29342f'),a);textSign(c.id>1?c.subtitle:c.subtitle+'  /  '+(sign?'DOWNHILL':'UPHILL'),0,4.28,.18,9.5,.46,0,'#e7dbac','#17251f',a);
   }
   for(let d=90;d<c.len-60;d+=145){const p=C.point(c,d),x=p.x+Math.cos(p.yaw)*7.4,z=p.z-Math.sin(p.yaw)*7.4;box(.12,2.1,.12,x,p.y+1.05,z,steel);textSign('▸ '+Math.round(c.len-d)+' m',x,p.y+2.25,z,3.2,.8,p.yaw,'#eee1ad','#216b50');}
  }
   roadMat=paving;
 }
 function details(){
  const unit=boxGeo(1,1,1),paint=[],dashes=[],chevrons=[],r=seeded(129);
  for(const l of C.stops){
   box(l.w,.22,l.h,l.x,l.y-.035,l.z,roadMat);
   for(let j=-3;j<=3;j++)box(.12,.025,5.4,l.x+j*4,l.y+.09,l.z-4,material('#efe5c9'));
   box(34,.6,.32,l.x,l.y+.3,l.z-9,material('#d4d1bf'));
   textSign('P   |   쉼터',l.x-13,l.y+2.2,l.z-8,4,1);
   cyl(.08,.08,2.4,l.x-13,l.y+1.2,l.z-8,material('#40505a'));
  }
  for(const c of C.courses){
   for(let d=4;d<c.len-4;d+=6){
    const p=C.point(c,d),q=C.point(c,d+3),curve=C.angle(q.yaw,p.yaw);
    if(C.lotAt(p.x,p.z))continue;
    dashes.push({x:(p.x+q.x)/2,y:(p.y+q.y)/2+.11,z:(p.z+q.z)/2,yaw:Math.atan2(q.x-p.x,q.z-p.z),rx:-Math.atan2(q.y-p.y,3),sx:.16,sy:.025,sz:3});
    if(Math.abs(curve)<.066)continue;
    const side=-Math.sign(curve);
    for(let k=0;k<3;k++){const a=C.point(c,d+2*k),x=a.x+Math.cos(a.yaw)*side*5.15,z=a.z-Math.sin(a.yaw)*side*5.15;
     paint.push({x,y:a.y+.105,z,yaw:a.yaw,rx:-Math.atan((q.y-p.y)/3),sx:.75,sy:.04,sz:2.02,color:(d/6+k|0)%2?'#ede5ce':'#bc4836'})}
    if(d%12===4){const x=p.x+Math.cos(p.yaw)*side*6.55,z=p.z-Math.sin(p.yaw)*side*6.55;
     if(C.stopAt(x,z))continue;
     chevrons.push({x,y:p.y+1.4,z,yaw:p.yaw+.55*side+(side>0?Math.PI:0),sx:1.7,sy:1.1,sz:.12});
    }
   }
  }
  instanced(unit,material('#edb83e'),dashes);instanced(unit,new T.MeshStandardMaterial(),paint);
  const sign=texCanvas(128,80,g=>{g.fillStyle='#ffce48';g.fillRect(0,0,128,80);g.fillStyle='#171e23';for(let i=0;i<2;i++){g.beginPath();for(const [x,y] of [[6,4],[34,4],[61,40],[34,76],[6,76],[34,40]])g.lineTo(x+i*60,y);g.fill()}});
  instanced(unit,new T.MeshBasicMaterial({map:sign}),chevrons);
  const blocks=[],roofs=[],frames=[];
  for(let x=-500;x<510;x+=32)for(let z=130;z<760;z+=32){
   const X=x+r()*9,Z=z+r()*9;if((C.nearby(X,Z)?.d??100)<33||C.lots.some(l=>Math.hypot(X-l.x,Z-l.z)<55)||Math.abs(X)<253&&Z<470)continue;
   const h=14+r()**2*84,w=12+r()*12,d=13+r()*9;
   blocks.push({x:X,z:Z,y:h/2,sx:w,sy:h,sz:d,color:['#b3c4ce','#86a7bb','#ded0b6','#b2b9c0'][Math.floor(r()*4)]});
   roofs.push({x:X,z:Z,y:h,sx:w+1,sy:.9,sz:d+1},{x:X,z:Z,y:h+1.6,sx:w*.5,sy:3,sz:d*.48});
   for(const side of [-1,1])frames.push({x:X+w*.42*side,y:h*.5,z:Z,sx:1.5,sy:h,sz:d+.5});
  }
  const facade=texCanvas(128,256,g=>{g.fillStyle='#b8c2c4';g.fillRect(0,0,128,256);for(let y=3;y<256;y+=13)for(let x=3;x<128;x+=13){g.fillStyle=r()<.16?'#ffeac1':r()<.5?'#537386':'#375467';g.fillRect(x,y,10,9);g.fillStyle='#cfe5ed55';g.fillRect(x,y,10,2)}});
  instanced(unit,new T.MeshStandardMaterial({map:facade}),blocks);instanced(unit,material('#adb5ba'),roofs);instanced(unit,material('#dde1dc'),frames);
  const lake=mesh(new T.CircleGeometry(1,96),new T.MeshStandardMaterial({color:'#4a9da8',roughness:.29,metalness:.11}),-55,3.17,340);lake.rotation.x=-Math.PI/2;lake.scale.set(133,62,1);
  const glints=[];for(let j=0;j<240;j++){const a=r()*6.28,b=Math.sqrt(r());glints.push({x:-55+Math.sin(a)*b*130,y:3.19,z:340+Math.cos(a)*b*60,sx:.75+r()*4,sy:.01,sz:.15})}instanced(unit,material('#89c1c4'),glints);
  for(const l of C.lots){
   const dx=l.course?-1:1;
   textSign('TAXI',l.x+dx*19,l.y+3,l.taxi.z,4,.85,l.top?0:Math.PI,'#232622','#ffce50');
   if(l.top)box(31,65,32,l.x-dx*47,l.y-32.55,l.z-7,material('#647068'));
  }
 }
 function parkingAndShop(){
  const white=material('#e1dcc7'),dark=material('#454c48'),warm=material('#d4c6a0'),windowMat=new T.MeshStandardMaterial({color:'#416777',metalness:.2,roughness:.28}),roof=material('#37464a');
  for(const l of C.lots){
   box(l.w,.22,l.h,l.x,l.y-.035,l.z,roadMat);const z=l.z+(l.top?-1:1)*3;
   for(let row=0;row<2;row++){const zz=l.z+(l.top?-1:1)*(row?-9:3);
    for(const side of [-1,1]){for(let i=0;i<=4;i++){const x=l.x+side*(4+i*6);box(.11,.026,5.8,x,l.y+.095,zz,white);}box(24,.026,.11,l.x+side*16,l.y+.095,zz+(l.top?-1:1)*3,white);}
   }
   // shop building is offset from the drive lanes; doorway faces parking.
   const sp=l.shop,sz=sp.z+(l.top?-5:5);
   box(11,3.7,6.8,sp.x,l.y+1.85,sz,warm);box(11.7,.32,7.4,sp.x,l.y+3.85,sz,roof);
   box(7.8,2.65,.12,sp.x,l.y+1.46,sz+(l.top?3.44:-3.44),windowMat);
   for(const j of [-3.8,0,3.8])box(.12,2.8,.17,sp.x+j,l.y+1.45,sz+(l.top?3.55:-3.55),dark);
   box(11,.95,1.65,sp.x,l.y+2.9,sz+(l.top?3.8:-3.8),material('#d89e32'));
   textSign('ERRDAY RENTAL',sp.x,l.y+3.08,sz+(l.top?4.68:-4.68),9.5,.8,l.top?0:Math.PI,'#fcedc8','#263438');
   textSign(l.top?'정상 렌터카 · 전망대':'렌터카 · 출발 주차장',l.x-4,l.y+2.15,l.z+(l.top?-20:20),11,1.2,l.top?0:Math.PI);
   // low curb at perimeter leaves the approach lane open.
   for(const side of [-1,1])for(const end of [-1,1])box(.42,.29,10,l.x+side*l.w/2,l.y+.13,l.z+end*16,material('#a6a693'))
   for(const zz of [l.z-17,l.z+17]){const x=l.x+(l.course===0?1:-1)*27;cyl(.08,.13,5,x,l.y+2.5,zz,dark);box(.7,.13,.32,x,l.y+4.9,zz,material('#e9dc9f'))}
  }
 }
 function mountains(){
  const treePos=[],trunks=[],leaf1=[],leaf2=[],rocks=[],r=seeded(237);
  for(let i=0;i<7900;i++){
   const x=-440+r()*880,z=-802+r()*1010,p=C.nearby(x,z)||{d:999};
   if(p.d<8.6||C.lots.some(l=>Math.abs(x-l.x)<l.w/2+6&&Math.abs(z-l.z)<l.h/2+11)||C.stopAt(x,z,-4)||C.lots.some(l=>l.top&&Math.hypot(x-l.x-(l.course?47:-47),z-l.z+7)<20))continue;
   const h=heightAt(x,z),k=3+r()*7,sz=1.1+r()*1.65;
   trunks.push({x,y:h+k*.24,z,sx:.2+sz*.09,sy:k*.52,sz:.2+sz*.09,yaw:r()*6});
   const green=r()<.095?(r()<.5?"#c87f38":"#a2442e"):['#2b5139','#385d3b','#44673e','#506f45','#33563a','#224b37'][Math.floor(r()*6)];
   leaf1.push({x,y:h+k*.62,z,sx:sz*1.3,sy:k*.55,sz:sz*1.36,color:green,yaw:r()*6});
   leaf2.push({x:x+.35*sz,y:h+k*.86,z:z-.2*sz,sx:sz*.85,sy:k*.38,sz:sz*.9,color:green,yaw:r()*6});
  }
  instanced(new T.CylinderGeometry(.48,.62,1,6),material('#6c5540'),trunks);
  instanced(new T.DodecahedronGeometry(.8,0),new T.MeshStandardMaterial({color:'#ffffff',roughness:1}),leaf1);
  instanced(new T.IcosahedronGeometry(.87,0),new T.MeshStandardMaterial({color:'#ffffff',roughness:1}),leaf2);
  for(let i=0;i<280;i++){const c=C.courses[i%2],p=C.point(c,25+r()*(c.len-50)),side=i%4<2?1:-1,d=9+r()*12,x=p.x+Math.cos(p.yaw)*side*d,z=p.z-Math.sin(p.yaw)*side*d;
   if(C.lotAt(x,z)||C.stopAt(x,z)||(C.nearby(x,z)?.d??99)<9)continue;rocks.push({x,y:heightAt(x,z)+.4,z,sx:1+r()*1.4,sy:.6+r()*1.2,sz:1+r()*1.3,yaw:r()*6,color:r()>.5?'#697368':'#8b8b7a'});}
  instanced(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:'#ffffff',roughness:1}),rocks);
  // Distant Seoul-inspired skyline, not a reconstruction of the actual city.
  const cities=[],r2=seeded(14);
  const cityTex=texCanvas(64,128,(g,w,h)=>{g.fillStyle='#798a8f';g.fillRect(0,0,w,h);for(let y=6;y<h;y+=12)for(let x=4;x<w;x+=12){g.fillStyle=(x+y)%4?'#4d666e':'#b1bcb8';g.fillRect(x,y,7,7);}});
  cityTex.wrapS=cityTex.wrapT=T.RepeatWrapping;
  for(let i=0;i<175;i++){const x=-680+r2()*1360,z=700+r2()*200,h=10+r2()*65,w=8+r2()*18,d=7+r2()*23;cities.push({x,y:h/2-5,z,sx:w,sy:h,sz:d,color:'#dbe0df'})}
  instanced(boxGeo(1,1,1),new T.MeshStandardMaterial({map:cityTex,color:'#b2bec0',roughness:.95}),cities);
 }
 function landmarks(){
  // Namsan summit: tapered white/green shaft, cylindrical observation decks and red/white antenna.
  const l=C.courses[0].lots[1],x=l.x-47,z=l.z-6,y=l.y;
  const base=material('#d1cec0'),green=new T.MeshStandardMaterial({color:'#80a98d',emissive:'#28633f',emissiveIntensity:.25,roughness:.65}),dark=material('#344e54'),cream=material('#eae6d5'),red=material('#b13b38');
  box(23,4,15,x,y+2,z,base);box(19,2,13,x,y+5,z,material('#5e7778'));cyl(2.8,3.3,46,x,y+29,z,cream,root,32);
  cyl(3.2,3.25,11,x,y+38,z,green,root,32);cyl(9,5.7,5,x,y+53,z,dark,root,36);
  cyl(9.1,9.1,9,x,y+58,z,material('#293e42'),root,40);for(let i=0;i<4;i++)cyl(9.35,9.35,.6,x,y+54.8+i*2.35,z,[cream,dark,cream,green][i],root,40);
  for(let i=0;i<36;i++){const a=i/36*Math.PI*2;const o=box(.16,4.8,.11,x+Math.cos(a)*9.12,y+58,z+Math.sin(a)*9.12,material('#96b1b5'));o.rotation.y=-a;}
  cyl(6.5,7.8,4,x,y+64,z,base,root,24);cyl(1.25,2.2,28,x,y+80,z,red,root,12);
  for(let i=0;i<7;i++)cyl(1.45-i*.12,1.5-i*.12,2.1,x,y+70+i*3.55,z,i%2?red:cream,root,10);
  cyl(.13,.4,9,x,y+98,z,red,root,8);const beacon=new T.MeshBasicMaterial({color:'#ff493b'});mesh(new T.SphereGeometry(.5,10,6),beacon,x,y+102,z);
  textSign('남산 전망대',x,y+7.2,z+7.65,13,1.4);
  // Bukak: octagonal two-level traditional pavilion with layered dark tile roofs.
  const b=C.courses[1].lots[1],bx=b.x+47,bz=b.z-7,by=b.y;
  const pillar=material('#85443b'),jade=material('#5c8d76'),tile=material('#465459'),plaster=material('#d8d2b4'),glass=material('#738e8d'),stone=material('#aaa48f');
  cyl(12,13,.85,bx,by+.4,bz,stone,root,8);cyl(8.5,8.5,3.5,bx,by+2.25,bz,pillar,root,8);cyl(10.2,10.2,.45,bx,by+4.2,bz,jade,root,8);
  cyl(7.5,7.5,3.5,bx,by+6.15,bz,glass,root,8);
  for(let i=0;i<8;i++){let a=(i+.5)/8*2*Math.PI,cx=bx+Math.sin(a)*8.3,cz=bz+Math.cos(a)*8.3;cyl(.28,.3,7.5,cx,by+4,cz,pillar,root,8);cyl(.41,.41,.4,cx,by+7.35,cz,jade,root,8);
   const a2=a+Math.PI/4,ax=bx+Math.sin(a)*10,az=bz+Math.cos(a)*10,dx=bx+Math.sin(a2)*10,dz=bz+Math.cos(a2)*10;lineBox({x:ax,y:by+5.05,z:az},{x:dx,y:by+5.05,z:dz},.18,.22,pillar);for(let j=0;j<9;j++){box(.12,.9,.12,ax+(dx-ax)*j/9,by+4.7,az+(dz-az)*j/9,jade)}}
  cyl(11.3,11.3,.35,bx,by+7.9,bz,jade,root,8);cyl(2.1,11.7,4.6,bx,by+10.4,bz,tile,root,8);cyl(.3,2.2,2,bx,by+13.25,bz,tile,root,8);mesh(new T.SphereGeometry(.5,12,8),jade,bx,by+14.6,bz);
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;const o=mesh(new T.ConeGeometry(.6,2.7,5),tile,bx+Math.sin(a)*10.7,by+8.9,bz+Math.cos(a)*10.7);o.rotation.z=Math.PI*.18*Math.sin(a);o.rotation.x=-Math.PI*.18*Math.cos(a);}
  textSign('북악팔각정',bx,by+7.5,bz+7.5,7.5,1.0,0,'#efe6cc','#62362e');for(let i=0;i<5;i++)box(7,.20,1.3,bx,by+.14+i*.19,bz+10.9-i*.65,stone);
 }
 function batchScenery(){
  const groups=new Map();
  for(const o of root.children.slice()){
   if(o.isInstancedMesh||!o.isMesh||!['BoxGeometry','CylinderGeometry'].includes(o.geometry.type)||o.material.map)continue;
   const key=o.geometry.uuid+o.material.uuid;
   if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
  }
  for(const a of groups.values()){if(a.length<3)continue;const m=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);a.forEach((o,i)=>{o.updateMatrix();m.setMatrixAt(i,o.matrix);root.remove(o)});root.add(m)}
 }
 function makeWorld(){
  root=new T.Group();root.name='errdayMountainRace';root.position.x=C.OFFSET;scene.object3D.add(root);
  root.add(new T.HemisphereLight('#cce5ff','#62694e',1.36));const sun=new T.DirectionalLight('#fff0d8',2.4);sun.position.set(-220,260,150);root.add(sun);
  terrain();roads();parkingAndShop();mountains();grove();landmarks();details();batchScenery();root.visible=true;
 }
 // Vehicle profiles have individual hood, roof, fender and glass silhouettes,
 // rather than a recolored common cube. Local +Z is the front.
 const profile={
  round:{nose:.55,hood:.77,roof:.91,rear:.72,shape:.65,cabA:-.26,cabB:.28},
  super:{nose:.40,hood:.61,roof:.86,rear:.64,shape:.8,cabA:-.33,cabB:.21},
  sedan:{nose:.62,hood:.72,roof:.95,rear:.70,shape:.91,cabA:-.27,cabB:.26},
  hatch:{nose:.55,hood:.67,roof:.98,rear:.78,shape:.96,cabA:-.38,cabB:.25},
  rotary:{nose:.40,hood:.65,roof:.92,rear:.64,shape:.70,cabA:-.30,cabB:.22},
  wedge:{nose:.42,hood:.65,roof:.93,rear:.65,shape:.88,cabA:-.33,cabB:.23},
  coupe:{nose:.58,hood:.72,roof:.94,rear:.70,shape:.87,cabA:-.28,cabB:.20},
  rally:{nose:.60,hood:.73,roof:.96,rear:.75,shape:.91,cabA:-.29,cabB:.26},
  mid:{nose:.44,hood:.60,roof:.90,rear:.69,shape:.82,cabA:-.21,cabB:.31},
  truck:{nose:.60,hood:.78,roof:1,rear:.60,shape:1,cabA:.03,cabB:.43}
 };
 function shell(rings,material,parent){
  const verts=[],faces=[],n=8;for(const q of rings){const [z,w,h,bottom]=q;
   // eight-point bevelled cross-section, wide fenders and inset rocker panel.
   for(const [a,b] of [[-.76,0],[-1,.19],[-1,.61],[-.91,1],[.91,1],[1,.61],[1,.19],[.76,0]])verts.push(a*w,bottom+b*(h-bottom),z);
  }
  for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){let a=(k-1)*n+i,b=(k-1)*n+(i+1)%n,c=k*n+i,d=k*n+(i+1)%n;faces.push(a,b,c,b,d,c)}
  for(let i=1;i<n-1;i++){faces.push(0,i+1,i);const k=(rings.length-1)*n;faces.push(k,k+i,k+i+1);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(faces);geo.computeVertexNormals();return mesh(geo,material,0,0,0,parent);
 }
 function quad(points,m,g){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();return mesh(geo,m,0,0,0,g)}
 // Painted light bands and skyline reflected across the curved panels.
 let reflection,contact;
 function finishPaint(m,strength){
  if(!reflection){
   reflection=texCanvas(512,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    for(const [v,c] of [[0,'#406a98'],[.34,'#abd7f4'],[.435,'#ffffff'],[.49,'#435c50'],[.515,'#15232a'],[.55,'#b4b0a6'],[.72,'#424853'],[1,'#131824']])grad.addColorStop(v,c);
    g.fillStyle=grad;g.fillRect(0,0,w,h);let r=seeded(99);
    for(let i=0;i<w;i+=4){g.fillStyle=r()<.55?'#192930':'#293838';g.fillRect(i,125,4,-r()*17)}
    g.fillStyle='white';g.fillRect(25,78,155,9);g.fillRect(320,48,102,19)
   });reflection.mapping=T.EquirectangularReflectionMapping;
  }
  m.envMap=reflection;m.envMapIntensity=strength;
 }
 function aero(H,c,d,l,w,h,tail,trim,paint,glass,rim,head,red){
  const truck=d.kind==='truck',lip=material('#101721'),n=c.model;
  paint.color.multiplyScalar(.79);finishPaint(paint,.57);finishPaint(glass,1.25);
  if(!contact)contact=texCanvas(128,128,g=>{const a=g.createRadialGradient(64,64,12,64,64,64);a.addColorStop(0,'#000');a.addColorStop(.65,'#000b');a.addColorStop(1,'#0000');g.fillStyle=a;g.fillRect(0,0,128,128)});
  const shade=mesh(new T.PlaneGeometry(w*3.4,l*1.45),new T.MeshBasicMaterial({map:contact,transparent:true,opacity:.84,depthWrite:false}),.11,.035,-.11,H);shade.rotation.x=-Math.PI/2;
  const z=-l*.501;
  if(!truck){
   box(w*1.65,.20,.051,0,tail*.82,z,lip,H);
   box(w*1.49,.043,.115,0,tail*.98,z+.03,paint,H);
   box(.38,.033,.045,0,tail*.92,z-.02,red,H);
   if(n===3||n===10||n===9)for(let j=0;j<5;j++){
    const a=box(w*(n===3?1.24:1.04),.027,.049,0,n===3?h*(.64+j*.064):tail+.024+j*.013,n===3?l*(-.38+j*.021):l*(-.45+j*.026),trim,H);a.rotation.x=.12;
   }
  }else{
   for(let j=-1;j<=1;j++)box(.045,.55,.055,j*w*.77,h*.83,l*.078,paint,H);
   box(w*1.6,.045,.05,0,h*.985,l*.078,paint,H);
   for(let j=0;j<3;j++)box(w*1.7,.027,.04,0,.73+j*.12,-l*.486,paint,H)
  }
  for(const s of [-1,1]){
   if(d.wing&&d.wing>.55)box(.045,.16,.4,s*w*.91,tail+.16+d.wing*.38,-l*.38,n===0||n===4?trim:paint,H);
   if(d.tail==='round'||d.kind==='rotary'||n===1||n===9){
    const count=n===1?1:d.kind==='rotary'?3:2;
    for(let j=0;j<count;j++){
     const x=s*w*(.75-.205*j),r=n===1?.118:d.kind==='rotary'?.076:j?.082:.1;
     mesh(new T.TorusGeometry(r,.025,6,18),red,x,tail*.82,z-.052,H);
     cyl(r*.73,r*.73,.045,x,tail*.82,z-.039,n===1?lip:red,H,16).rotation.x=Math.PI/2
    }
   }else{
    box(.39,.106,.065,s*w*.61,truck?.48:tail*.82,z-.029,red,H);
    box(.082,.047,.07,s*w*.47,truck?.48:tail*.81,z-.032,head,H)
   }
   if([0,1,8,10].includes(n))cyl(.058,.058,.16,s*w*.49,.29,z,rim,H).rotation.x=Math.PI/2;
   if([0,1,4,7,8].includes(n))for(let j=0;j<3;j++)box(.147,.026,.044,s*w*.48,h*profile[d.kind].hood*(.758-j*.012)+.02,l*(.33+j*.023),trim,H);
   if(n===3||n===5||n===11){
    box(.33,.18,.23,s*w*.59,h*.49,l*.422,paint,H);
    box(.25,.118,.032,s*w*.59,h*.49,l*.45,head,H)
   }
   box(.052,.087,l*.37,s*w*.99,.31,0,d.twoTone?trim:paint,H);
  }
 }
 // Gesture-unlocked motor and road mix. All voices share the game's volume.
 let audioBus;
 function unlockMotor(){
  if(!active)return;
  if(audioBus){if(audioBus.ctx.state==='suspended')audioBus.ctx.resume().catch(()=>{});return}
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  try{
   const ctx=new Audio(),master=ctx.createGain(),lim=ctx.createDynamicsCompressor();
   master.gain.value=0;master.connect(lim).connect(ctx.destination);
   const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buf.getChannelData(0),r=seeded(321);
   for(let i=0;i<data.length;i++)data[i]=2*r()-1;
   function voice(type,f,q){
    const src=type?ctx.createOscillator():ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
    if(type)src.type=type;else{src.buffer=buf;src.loop=true}
    filter.type=type?'lowpass':'bandpass';filter.frequency.value=f;filter.Q.value=q;gain.gain.value=0;
    src.connect(filter).connect(gain).connect(master);src.start();
    return (vol,pitch,tone=f)=>{gain.gain.setTargetAtTime(vol,ctx.currentTime,.045);if(type)src.frequency.setTargetAtTime(pitch,ctx.currentTime,.035);filter.frequency.setTargetAtTime(tone,ctx.currentTime,.04)}
   }
   const bass=voice('triangle',370,.6),motor=voice('sawtooth',620,.65),whine=voice('sine',2200,.4),wind=voice(null,480,.7),skid=voice(null,1250,5),rail=voice(null,2500,2);
   let gear=0,last=-1;
   audioBus={ctx,master,update(car,i){
    const now=ctx.currentTime,sp=car.speed||0,load=i.gas?1:0;
    if(sp>12+gear*8&&gear<5)gear++;else if(gear&&sp<1+gear*8)gear--;
    const pitch=[1.23,1.16,1,1,1.55,1.44,1.17,.88,1.17,1.32,1.14,1.5,.74][car.model];
    const rpm=880+Math.min(6800,sp*480/(1+gear*.69))+load*310+Math.sin(now*17)*24,hz=rpm*pitch/30;
    const volumeLevel=typeof volume==='number'?volume/100:.65;
    master.gain.setTargetAtTime(document.hidden||typeof muted!=='undefined'&&muted?0:volumeLevel*.64,now,.04);
    bass(.17+load*.1,hz*.5);motor(.065+load*.125,hz,190+hz*(1.35+load*2));whine(sp*.00065,hz*3);
    wind(Math.min(.31,sp*.007),0,300+sp*12);
    const slip=C.clamp(((car.slip||0)-2)/7+(i.brake?sp*.06:0),0,1);
    skid(slip*.35,0,1320+Math.sin(now*31)*120-sp*6);rail(Math.min(.34,(car.scrape||0)*.014),0,1900+Math.sin(now*45)*500);
    if(car.impact>2&&now-last>.26){
     last=now;const src=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();src.buffer=buf;
     f.frequency.setValueAtTime(3400,now);f.frequency.exponentialRampToValueAtTime(110,now+.18);
     g.gain.setValueAtTime(Math.min(.9,car.impact*.075),now);g.gain.exponentialRampToValueAtTime(.001,now+.28);
     src.connect(f).connect(g).connect(master);src.start();src.stop(now+.3)
    }
   }};
   ctx.resume().catch(()=>{});
  }catch(e){console.warn('Race audio unavailable',e)}
 }
 function silenceMotor(){if(audioBus)audioBus.master.gain.setTargetAtTime(0,audioBus.ctx.currentTime,.025)}
 function releaseMotor(){if(audioBus){audioBus.ctx.close().catch(()=>{});audioBus=null}}
 function grove(){
  const shrub=[],pine=[],base=[],r=seeded(907);
  for(const c of C.courses)for(let d=28;d<c.len-28;d+=2.4){
   const p=C.point(c,d),sign=r()<.5?-1:1,k=sign*(7.4+r()*6),x=p.x+k*Math.cos(p.yaw),z=p.z-k*Math.sin(p.yaw);
   if(C.stopAt(x,z,-3)||C.lotAt(x,z,-6)||C.nearest(x,z).d<7.2||z>270&&Math.hypot((x+55)/133,(z-340)/62)<1)continue;
   const y=heightAt(x,z),b=r()+.5;
   shrub.push({x,y:y+.28,z,sx:b*1.55,sy:b,sz:b*1.25,color:r()<.14?'#c26334':r()<.44?'#718337':'#345533'});
   if(Math.abs(k)>9&&r()<.47){
    const h=3+4*r();
    base.push({x,y:y+h*.22,z,sx:.15,sy:h*.57,sz:.15});
    for(let j=0;j<3;j++)pine.push({x,y:y+h*(.42+j*.20),z,sx:h*(.29-j*.052),sy:h*.53,sz:h*(.29-j*.052),color:['#173e32','#235341','#397154'][j]})
   }
  }
  instanced(new T.ConeGeometry(1,1,8),new T.MeshStandardMaterial({flatShading:true}),pine);
  instanced(boxGeo(1,1,1),material('#533a2a'),base);
  instanced(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({flatShading:true}),shrub)
 }
 function grass(){
  const t=texCanvas(512,512,(g,w,h)=>{
   const r=seeded(67);g.fillStyle='#b0bc91';g.fillRect(0,0,w,h);
   for(let i=0;i<18500;i++){
    g.fillStyle=['#5d733c48','#edf1bb65','#69864745','#293c311f'][i%4];
    const a=i<600?22:2;g.fillRect(r()*w,r()*h,1+r()*a,2+r()*a*1.8)
   }
  });t.wrapS=t.wrapT=T.RepeatWrapping;return t
 }
 function combineParts(group){
  const sets=new Map();
  for(const o of group.children){
   if(!o.isMesh||o.material.map||o.material.transparent)continue;
   if(!sets.has(o.material))sets.set(o.material,[]);
   sets.get(o.material).push(o);
  }
  for(const [mat,list] of sets){
   if(list.length<2)continue;
   const pos=[],norm=[],idx=[];
   for(const o of list){
    o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix),offset=pos.length/3;
    pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);
    if(g.index)for(const i of g.index.array)idx.push(i+offset);
    else for(let i=0;i<g.attributes.position.count;i++)idx.push(offset+i);
    group.remove(o);g.dispose()
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setIndex(idx);
   mesh(g,mat,0,0,0,group)
  }
 }
 function carModel(c){
  const def=C.models[c.model],p=profile[def.kind],w=def.w/2,l=def.l,h=def.h,H=new T.Group();
  const paintMat=new T.MeshStandardMaterial({color:c.color,metalness:.46,roughness:.32,side:T.DoubleSide}),trim=material('#21262b',.66),tire=material('#15171b',.95),glass=new T.MeshStandardMaterial({color:'#182535',metalness:.74,roughness:.18,side:T.DoubleSide}),rim=material(def.gold?'#bca260':'#a6afb4',.35);
  const base=.26,belt=h*.56,nose=h*p.nose*.67,tail=h*p.rear*.8;
  const rings=[[-l*.5,w*.80,tail*.9,base],[-l*.45,w*.98,tail,base],[-l*.31,w,Math.max(tail,belt),base],[-l*.07,w*.96,belt,base],[l*.27,w*.98,h*p.hood*.78,base],[l*.44,w*.94,h*p.hood*.72,base],[l*.5,w*.77,nose,base]];
  shell(rings,paintMat,H);
  box(def.w*.91,.12,l*.92,0,.30,0,trim,H);box(def.w*.94,.11,.21,0,.34,l*.445,trim,H);box(def.w*.94,.12,.22,0,.34,-l*.445,trim,H);
  const roadster=def.kind==='super'||def.kind==='mid',cabA=p.cabA*l,cabB=p.cabB*l,roofA=cabA+l*.13,roofB=cabB-l*.13,roofH=h*.96,beltY=belt-.025,cabW=w*.83,roofW=w*(def.kind==='hatch'||def.kind==='truck'?.78:.65);
  if(def.kind==='truck'){
   box(def.w*.92,h*.68,l*.39,0,h*.58,l*.29,paintMat,H);box(def.w*.83,.64,.06,0,h*.75,l*.495,glass,H);box(.06,.65,l*.32,w*.928,h*.76,l*.28,glass,H);box(.06,.65,l*.32,-w*.928,h*.76,l*.28,glass,H);
   box(def.w*.88,.2,l*.54,0,.64,-l*.19,paintMat,H);for(const side of [-1,1])box(.09,.43,l*.54,w*.91*side,.85,-l*.19,paintMat,H);box(def.w*.88,.43,.10,0,.85,-l*.47,paintMat,H);for(let j=0;j<7;j++)box(.035,.035,l*.48,(j-3)*def.w*.105,.77,-l*.19,trim,H);
  }else{
   const cabin=[ [cabA,cabW,beltY+.065,beltY-.03],[roofA,roofW,roofH,beltY-.025],[roofB,roofW,roofH,beltY-.025],[cabB,cabW,beltY+.065,beltY-.03] ];
   shell(cabin,paintMat,H);
   // windshield, rear glass, side windows with B pillar.
   quad([[-cabW*.92,beltY+.085,cabB+.028],[cabW*.92,beltY+.085,cabB+.028],[roofW*.96,roofH-.044,roofB+.091],[-roofW*.96,roofH-.044,roofB+.091]],glass,H);
   quad([[-cabW*.90,beltY+.085,cabA-.029],[-roofW*.96,roofH-.045,roofA-.092],[roofW*.96,roofH-.045,roofA-.092],[cabW*.90,beltY+.085,cabA-.029]],glass,H);
   for(const side of [-1,1]){
    const x=side*1,zz=(roofA+roofB)/2;
    quad([[x*(cabW+.012),beltY+.11,cabB-l*.035],[x*(roofW+.015),roofH-.055,roofB-l*.025],[x*(roofW+.015),roofH-.055,zz+.035],[x*(cabW+.012),beltY+.11,zz+.035]],glass,H);
    quad([[x*(cabW+.012),beltY+.11,zz-.04],[x*(roofW+.015),roofH-.055,zz-.04],[x*(roofW+.015),roofH-.055,roofA+l*.025],[x*(cabW+.012),beltY+.11,cabA+l*.055]],glass,H);
    box(.025,.045,.23,x*w*.98,h*.50,-.14,trim,H);
    const mirror=box(.19,.12,.20,x*(w+.06),h*.70,cabB-.12,paintMat,H);mirror.rotation.y=-side*.22;
    if(roadster)box(.025,.22,.50,x*w*.995,h*.49,-l*.26,trim,H);
   }
  }
  if(def.twoTone){box(def.w*.75,.035,l*.24,0,h*p.hood*.78+.008,l*.29,trim,H);for(const s of [-1,1])box(.035,.18,l*.93,s*w*.997,.46,0,trim,H);}
  if(def.scoop){box(.55,.12,.39,0,h*p.hood*.79+.05,l*.26,trim,H);box(.65,.075,.52,0,h*p.hood*.79+.11,l*.26,paintMat,H);}
  const wheels=[];for(const side of [-1,1])for(const end of [-1,1]){
   const r=def.kind==='truck'?.33:.34,ww=def.kind==='truck'?.19:.235,x=side*(w-.035),z=end*l*.31;
   const pivot=new T.Group();pivot.position.set(x,r,z);H.add(pivot);const roll=new T.Group();pivot.add(roll);
   const wheel=mesh(new T.CylinderGeometry(r,r,ww,28),tire,0,0,0,roll);wheel.rotation.z=Math.PI/2;
   const hub=mesh(new T.CylinderGeometry(r*.74,r*.74,.028,20),trim,side*ww*.53,0,0,roll);hub.rotation.z=Math.PI/2;
   const center=mesh(new T.CylinderGeometry(.075,.075,.035,10),trim,side*(ww*.54+.02),0,0,roll);center.rotation.z=Math.PI/2;
   for(let i=0;i<(def.gold?8:5);i++){const a=i*Math.PI*2/(def.gold?8:5),s=box(.035,.065,r*.63,side*(ww*.55+.014),Math.sin(a)*r*.32,Math.cos(a)*r*.32,rim,roll);s.rotation.x=-a;}
   combineParts(roll);wheels.push({pivot,roll,front:end===1});
  }
  const head=new T.MeshStandardMaterial({color:'#f0ead3',emissive:'#fff6d2',emissiveIntensity:.52,roughness:.24}),tailMat=new T.MeshStandardMaterial({color:'#cf343b',emissive:'#b01326',emissiveIntensity:.45,roughness:.28});
  for(const side of [-1,1]){
   const x=side*w*.63,z=l*.471;
   if(def.lights==='round'||def.lights==='double'){const n=def.lights==='double'?2:1;for(let j=0;j<n;j++){const o=mesh(new T.CylinderGeometry(.115,.115,.045,14),head,x+(j-(n-1)/2)*.22,h*p.nose*.68,z+.01,H);o.rotation.x=Math.PI/2}}
   else{box(.30,.15,.12,x,h*p.nose*.70+(def.lights==='pop'?.04:0),z,head,H);if(def.lights==='pop')box(.33,.07,.33,x,h*p.hood*.76,l*.38,paintMat,H);}

  }
  box(def.w*.6,.13,.06,0,.43,l*.499,trim,H);box(.37,.13,.035,0,.43,-l*.502,material('#dddcd1'),H);
  if(def.wing){const y=tail+.16+def.wing*.38;for(const side of [-1,1])box(.08,y-tail,.12,side*w*.66,(y+tail)/2,-l*.38,trim,H);box(def.w*.92,.08,.34,0,y,-l*.38,def.kind==='round'?trim:paintMat,H);}
  for(const side of [-1,1]){const exhaust=mesh(new T.CylinderGeometry(.065,.065,.20,10),rim,side*w*.65,.29,-l*.49,H);exhaust.rotation.x=Math.PI/2;}
  for(const side of [-1,1]){
   box(.06,.085,l*.55,side*w,.24,0,trim,H);
   for(const end of [-1,1]){const arch=mesh(new T.TorusGeometry(.372,.037,6,22,Math.PI),trim,side*w,.33,end*l*.31,H);arch.rotation.y=Math.PI/2}
   box(.29,.047,.05,side*w*.67,.39,-l*.502,tailMat,H);
   box(.18,.07,.09,side*w*.68,.32,l*.486,head,H);
  }
  box(def.w*.82,.065,.14,0,.21,-l*.47,trim,H);
  for(let j=-3;j<=3;j++)box(.025,.105,.19,j*.145,.23,-l*.48,trim,H);
  const badge=texCanvas(512,96,(g,w,h)=>{g.fillStyle='rgba(17,25,32,.87)';g.fillRect(0,0,w,h);g.fillStyle=c.id===sock?.id?'#ffda71':'#eef6fa';g.textAlign='center';g.font='bold 52px sans-serif';g.fillText(def.name,w/2,68,475)});
  const tag=new T.Sprite(new T.SpriteMaterial({map:badge,transparent:true,depthWrite:false}));tag.position.y=h+1.08;tag.scale.set(3.3,.62,1);H.add(tag);
  aero(H,c,def,l,w,h,tail,trim,paintMat,glass,rim,head,tailMat);
  combineParts(H);tag.scale.set(2.34,.44,1);tag.position.y=h+.88;
  H.userData={tailMat,wheels,paintMat,model:c.model,color:c.color};root.add(H);return H;
 }
 function disposeCar(obj){obj.traverse(o=>{if(o.isSprite)o.material.map?.dispose();if(!o.isSprite&&o.geometry&&!Array.from(geoCache.values()).includes(o.geometry))o.geometry.dispose();if(o.material&&!Array.from(matCache.values()).includes(o.material))o.material.dispose()});root.remove(obj);}
 function showCars(dt){
  for(const [id,m] of visuals)if(!serverCars.has(id)){disposeCar(m);visuals.delete(id);}
  for(const [id,state] of serverCars){
   let m=visuals.get(id);if(!m||m.userData.model!==state.model||m.userData.color!==state.color){if(m)disposeCar(m);m=carModel(state);visuals.set(id,m);m.position.set(state.x,state.y,state.z);m.rotation.y=state.yaw;}
   const c=id===sock?.id&&own&&driving?own:state,k=id===sock?.id?1:Math.min(1,dt*11);
   m.position.x+=(c.x-m.position.x)*k;m.position.z+=(c.z-m.position.z)*k;m.position.y+=(c.y-m.position.y)*k;m.rotation.order='YXZ';m.rotation.y+=C.angle(c.yaw,m.rotation.y)*k;
   const front=C.surface(c.x+Math.sin(c.yaw)*1.35,c.z+Math.cos(c.yaw)*1.35),back=C.surface(c.x-Math.sin(c.yaw)*1.35,c.z-Math.cos(c.yaw)*1.35);
   m.rotation.x=front.valid&&back.valid?-Math.atan2(front.y-back.y,2.7):0;m.position.y+=.075*k;
   m.userData.tailMat.emissiveIntensity=id===sock?.id&&driving&&(lastInput.brake||lastInput.gas<0)?3.4:.78;
   const sp=c.speed||0;for(const wheel of m.userData.wheels){wheel.roll.rotation.x+=sp*dt/0.34;if(wheel.front)wheel.pivot.rotation.y=(id===sock?.id&&driving?-(lastInput.steer||0):0)*.34;}
  }
 }
 function buildHUD(){
  if(HUD)return;
  HUD=document.createElement('div');HUD.id='raceHUD';HUD.hidden=true;
  HUD.innerHTML='<div class="race-info"><div class="race-track" id="raceTrack">남산</div><div class="race-sub" id="raceSub">자유 주행</div><div class="race-stats"><div><small>속도</small><strong id="raceSpeed">0</strong><span> km/h</span></div><div><small>기록</small><strong id="raceTime">--:--</strong></div></div><div class="race-progress"><i id="raceFill"></i></div></div><div class="race-rank" id="raceRank"></div><div class="race-map"><canvas id="raceMap" width="180" height="150"></canvas><span id="raceMapLabel"></span></div><div class="race-notice" id="raceNotice"></div>';
  document.body.appendChild(HUD);map=HUD.querySelector('canvas');mapCtx=map.getContext('2d');
  Pedals=document.createElement('div');Pedals.id='racePedals';Pedals.hidden=true;
  Pedals.innerHTML='<button data-pedal="brake"><span>DRIFT</span><small>사이드</small></button><button data-pedal="reverse"><span>R</span><small>후진 / 브레이크</small></button><button data-pedal="gas"><span>▲</span><small>전진</small></button>';
  document.body.appendChild(Pedals);
  for(const b of Pedals.querySelectorAll('button')){const id=b.dataset.pedal;const end=e=>{touch[id]=false;b.classList.remove('held');};b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();touch[id]=true;b.classList.add('held');try{b.setPointerCapture(e.pointerId)}catch{}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,end);}
  addEventListener('blur',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput()});
 }
 function resetInput(){touch={gas:false,reverse:false,brake:false};if(Pedals)for(const b of Pedals.querySelectorAll('button'))b.classList.remove('held');if(driving)sock?.emit('race:input',{gas:0,steer:0,brake:true})}
 function msg(t){if(typeof sys==='function')sys(t);const e=document.getElementById('raceNotice');if(e){e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),2700)}}
 function ask(event,payload,cb){if(selecting)return;selecting=true;const done=(err,r)=>{selecting=false;if(err||!r?.ok){msg(r?.msg||'서버 연결을 확인해 주세요.');return;}cb?.(r);};
  if(payload===undefined)sock.timeout(5000).emit(event,done);else sock.timeout(5000).emit(event,payload,done);
 }
 function transfer(r){
  walkTarget=null;air=jumpSpeed=0;mySeat=null;goal=goalSeat=null;camGoal=null;route=[];jumpV=null;myDance=0;me.rollerSkates=false;myAv._h?.setSkates?.(false);resetRollerMovement();
  rig.object3D.position.set(...r.pos);myYaw=r.rot||Math.PI;camYaw=0;camPitch=.4;updateWhere();saveState(true);refreshAct(true);
 }
 function enter(course=0,direct=false){ask('race:enter',{course,direct},r=>{transfer(r);});}
 let cabs=null,walkTarget=null,air=0,jumpSpeed=0;
 function jump(){if(!driving&&!mySeat&&!menu&&!air&&joined)jumpSpeed=4.7}
 function buildCabs(){
  if(cabs||typeof NightProps==='undefined'||!NightProps.taxi)return;
  cabs=document.createElement('a-entity');scene.appendChild(cabs);
  for(const l of C.lots){
   const t=l.taxi,el=document.createElement('a-entity');el.setAttribute('position','0 '+t.y+' 0');cabs.appendChild(el);
   NightProps.taxi(el,t);
   for(const v of C.taxiSeats.filter(v=>v.table===t.table)){
    const seat={...v,groundY:l.y,el:NightProps.taxiHit(el,v)};SEATS.push(seat);
   }
  }
 }
 function leave(dest='night'){if(dest==='sea')Gwangalli.unlock();ask('race:exit',dest,r=>{clear();transfer(r);if(dest==='sea')camYaw=Math.PI;});}
 function focus(){
  if(active)return;
  window.addEventListener('pointerdown',unlockMotor,true);window.addEventListener('keydown',unlockMotor,true);window.addEventListener('blur',silenceMotor);
  active=true;buildHUD();buildCabs();if(cabs)cabs.object3D.visible=true;if(!root)makeWorld();root.visible=true;
  old={fog:scene.object3D.fog,bg:scene.object3D.background,world:document.getElementById('world').object3D.visible,chat:document.getElementById('tabNight').textContent,dist:camDist,pitch:camPitch,far:scene.camera.far,near:scene.camera.near};
  document.getElementById('world').object3D.visible=false;scene.object3D.background=new T.Color('#b5d7ec');scene.object3D.fog=new T.FogExp2('#b5d7ec',.0019);scene.camera.far=1550;scene.camera.near=.1;scene.camera.updateProjectionMatrix();document.body.classList.add('raceView');HUD.hidden=false;
  cameraReady=false;driveCameraYaw=camYaw;window.IN_ARCADE=window.IN_ROLLER=window.IN_THEATER=false;window.OUTSIDE=true;window.RACE_ACTIVE=true;document.getElementById('tabNight').textContent='🏁 레이싱 채팅';applyVolume();updateWhere();cullOthers();sock.emit('race:sync');
 }
 function clear(){
  if(!active)return;window.removeEventListener('pointerdown',unlockMotor,true);window.removeEventListener('keydown',unlockMotor,true);window.removeEventListener('blur',silenceMotor);releaseMotor();if(cabs)cabs.object3D.visible=false;air=jumpSpeed=0;walkTarget=null;closeRent();resetInput();active=false;driving=false;own=null;serverCars.clear();races=[];root.visible=false;cameraReady=false;
  scene.object3D.background=old.bg;scene.object3D.fog=old.fog;scene.camera.near=old.near;scene.camera.far=old.far;scene.camera.updateProjectionMatrix();document.getElementById('world').object3D.visible=old.world;camDist=old.dist;camPitch=old.pitch;
  myAv.object3D.visible=true;HUD.hidden=Pedals.hidden=true;document.body.classList.remove('raceView','raceDriving');window.RACE_ACTIVE=false;document.getElementById('tabNight').textContent=old.chat;applyVolume();updateWhere();cullOthers();
 }
 function connect(s){sock=s;
  s.on('race:state',d=>{if(!d||!Array.isArray(d.cars))return;serverClock=(d.now||Date.now())-Date.now();const was=driving;serverCars=new Map(d.cars.map(c=>[c.id,c]));races=d.races||[];const car=serverCars.get(s.id);own=car?(!own||!driving||Math.hypot(car.x-own.x,car.z-own.z)>6?{...car}:Object.assign(own,{x:own.x+(car.x-own.x)*.33,z:own.z+(car.z-own.z)*.33,y:car.y,yaw:own.yaw+C.angle(car.yaw,own.yaw)*.35,vx:car.vx,vz:car.vz,speed:car.speed,slip:car.slip,driving:car.driving})):null;driving=!!own?.driving;if(driving!==was){cameraReady=false;refreshAct(true)}lastSnap=performance.now();});
  s.on('race:position',(p,rot)=>{if(active&&!driving&&Array.isArray(p)){rig.object3D.position.set(...p);myYaw=rot||0}});
  s.on('disconnect',()=>{own=null;driving=false;serverCars.clear();races=[];resetInput();});
 }
 function closeRent(){
  if(!menu)return;menu=false;const el=document.getElementById('orderMenu');el.classList.add('hidden');el.classList.remove('raceRental');if(orderOld){el.querySelector('.ohead').firstChild.textContent=orderOld.title;el.querySelector('.olist').innerHTML=orderOld.html;const b=el.querySelector('#orderClose');b.onclick=orderOld.close;}orderOld=null;
 }
 function openRent(){
  walkTarget=null;if(menu){closeRent();return}const el=document.getElementById('orderMenu'),head=el.querySelector('.ohead'),list=el.querySelector('.olist'),close=el.querySelector('#orderClose');orderOld={title:head.firstChild.textContent,html:list.innerHTML,close:close.onclick};menu=true;
  if(own){chosen=own.model;paint=own.color}else{chosen=3;paint=C.models[chosen].color}
  head.firstChild.textContent='렌터카 · 차종 및 색상 ';close.onclick=e=>{e.stopPropagation();closeRent()};el.classList.add('raceRental');el.classList.remove('hidden');
  list.innerHTML='<div class="race-catalog"></div><div class="race-color"><div class="race-selected"></div><div class="race-swatches"></div><label>직접 색상 선택 <input type="color" id="raceColor"></label><div class="race-rent-actions"><button id="raceRent">이 차량 렌트</button><button id="raceReturn">기존 차량 반납</button></div></div>';
  const card=list.querySelector('.race-catalog');C.models.forEach((d,i)=>{const b=document.createElement('button');b.type='button';b.dataset.model=i;b.innerHTML='<img src="'+asset(i)+'" alt=""><span>'+d.name+'</span>';b.onclick=()=>{chosen=i;paint=d.color;updateRent()};card.appendChild(b)});
  const sw=list.querySelector('.race-swatches');for(const color of C.colors){const b=document.createElement('button');b.type='button';b.style.background=color;b.setAttribute('aria-label',color);b.dataset.paint=color;b.onclick=()=>{paint=color;updateRent()};sw.appendChild(b);}
  list.querySelector('#raceColor').oninput=e=>{paint=e.target.value;updateRent()};
  list.querySelector('#raceRent').onclick=()=>{ask('race:rent',{model:chosen,color:paint},r=>{own={...r.car};closeRent();msg('렌트 완료! 주차장에 배정된 차량을 타세요.');refreshAct(true)})};
  list.querySelector('#raceReturn').onclick=()=>{ask('race:return',undefined,()=>{own=null;closeRent();msg('차량 반납 완료');refreshAct(true)})};updateRent();
 }
 function updateRent(){
  const el=document.getElementById('orderMenu');for(const b of el.querySelectorAll('[data-model]'))b.setAttribute('aria-pressed',String(+b.dataset.model===chosen));for(const b of el.querySelectorAll('[data-paint]'))b.setAttribute('aria-pressed',String(b.dataset.paint.toLowerCase()===paint.toLowerCase()));el.querySelector('#raceColor').value=paint;el.querySelector('.race-selected').textContent=C.models[chosen].name+' · '+paint.toUpperCase();el.querySelector('#raceReturn').hidden=!own;
 }
 function board(){ask('race:board',undefined,r=>{own={...r.car};driving=true;cameraReady=false;closeRent();refreshAct(true)})}
 function off(){ask('race:off',undefined,r=>{driving=false;if(own)own.driving=false;rig.object3D.position.set(...r.pos);myYaw=r.rot;myAv.object3D.visible=true;cameraReady=false;refreshAct(true);saveState(true)})}
 function currentRace(){return races.filter(r=>r.results.some(e=>e.id===sock?.id&&!e.forfeit)).sort((a,b)=>Number(a.phase==='done')-Number(b.phase==='done')||b.start-a.start)[0]||null;}
 function actions(p){
  const x=p.x-C.OFFSET,z=p.z,A=[],r=currentRace(),lot=C.lotAt(x,z);
  if(driving){
   if(lot&&own?.speed<2&&(!r||r.phase==='done'))A.push(['🏁 '+(lot.top?'내리막':'오르막')+' 레이스 참가',()=>ask('race:start',undefined,()=>msg('접수 완료 · 최대 4명 / 빈 자리 AI')),'race-start']);
   if(lot&&own?.speed<2&&(!r||r.phase==='done')&&(lot.top||lot.course===0))A.push([lot.top?'전망 능선길 대결':'서울 순환 한 바퀴',()=>ask('race:start',lot.top?'ridge':'city',()=>msg('레이스 접수 완료')),'race-link']);
   if(r&&r.phase!=='done')A.push(['레이스 기권',()=>ask('race:forfeit',undefined,()=>msg('레이스에서 나왔습니다.')),'race-forfeit']);
   if(own?.speed<1.8&&(!r||r.phase==='done'))A.push(['차량에서 내리기',off,'race-off']);
   A.push(['주차장 복귀',()=>ask('race:recover',undefined,r=>{own={...r.car};cameraReady=false;msg('주차장으로 이동했습니다.')}),'race-recover']);return A;
  }
  if(mySeat?.startsWith('PASSCAB'))return [['🌃 나이트클럽으로',()=>leave('night'),'night'],['🌊 바닷가로',()=>leave('sea'),'sea'],['⛷ 스키장으로',()=>leave('ski'),'ski'],[lot?.course?'남산 입구로':'북악 입구로',()=>enter(lot?.course?0:1),'race-course'],['내리기',stand,'getoff'],['🏠 집으로',goHome,'home']];
  if(lot){const cab=NightSeats.taxi(p,lot.taxi,lot.taxi.table,'taxi');if(cab)A.push(cab)}
  if(own&&Math.hypot(x-own.x,z-own.z)<4.7)A.push(['🚗 '+C.models[own.model].name+' 탑승',board,'race-board']);
  if(C.shopNear(x,z))A.push(['🚘 렌터카 주문',openRent,'race-rent']);
  return A;
 }
 let lastInput={gas:0,steer:0,brake:false};
 function camera(p,dt){
  if(driving&&own){const n=C.nearest(own.x,own.z),yaw=own.yaw;
   if(!cameraReady)driveCameraYaw=yaw;else driveCameraYaw+=C.angle(yaw,driveCameraYaw)*Math.min(1,dt*4.7);
   const fx=Math.sin(driveCameraYaw),fz=Math.cos(driveCameraYaw),speed=own.speed||0,dist=9.2+speed*.24,up=7.2+speed*.235;
   const tx=p.x+fx*(3.6+speed*.15),tz=p.z+fz*(3.6+speed*.15),ty=p.y+1;
   const cx=p.x-fx*dist,cz=p.z-fz*dist,cy=Math.max(p.y+up,heightAt(cx-C.OFFSET,cz)+5);
   const target=new T.Vector3(cx,cy,cz),eye=cam.object3D.position;if(!cameraReady||eye.distanceTo(target)>65)eye.copy(target);else eye.lerp(target,Math.min(1,dt*7));cam.object3D.lookAt(2*eye.x-tx,2*eye.y-ty,2*eye.z-tz);camYaw=Math.atan2(-fx,-fz);
  }else{
   const y=p.y+1.05,d=camDist*Math.cos(camPitch),cx=p.x+Math.sin(camYaw)*d,cz=p.z+Math.cos(camYaw)*d,cy=Math.max(y+camDist*Math.sin(camPitch),heightAt(cx-C.OFFSET,cz)+1.5),eye=cam.object3D.position,target=new T.Vector3(cx,cy,cz);
   if(!cameraReady||eye.distanceTo(target)>20)eye.copy(target);else eye.lerp(target,Math.min(1,dt*10));cam.object3D.lookAt(2*eye.x-p.x,2*eye.y-y,2*eye.z-p.z);
  }
  cameraReady=true;
 }
 function ui(p,now){
  if(!HUD||now-hudAt<110)return;hudAt=now;
  const chat=document.getElementById('chat'),mapBox=HUD.querySelector('.race-map');
  if(chat){const a=chat.getBoundingClientRect(),b=mapBox.getBoundingClientRect();mapBox.style.visibility=a.width&&a.height&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top?'hidden':'visible'}
  for(const obj of root.children)if(obj.userData.region){const v=obj.userData.region;obj.visible=Math.hypot(v.x-p.x+C.OFFSET,v.z-p.z)<(obj.geometry.type==='BoxGeometry'?590:330)}
  const r=currentRace(),entry=r?.results.find(e=>e.id===sock.id),n=C.nearest(p.x-C.OFFSET,p.z),c=C.courseBy(r?.course??n.course);viewCourse=c.id;
  const put=(id,v)=>{const e=document.getElementById(id);if(e&&e.textContent!==String(v))e.textContent=v};
  put('raceTrack',c.name+'  ·  '+(r?(r.course===5?'CIRCUIT':r.course===2?'RIDGE':r.reverse?'DOWNHILL':'UPHILL'):'FREE DRIVE'));put('raceSub',r?r.phase==='countdown'?'출발 대기':r.phase==='done'?'레이스 종료':'레이스 진행 중':driving?C.models[own.model].name:C.stopAt(p.x-C.OFFSET,p.z)?'중간 쉼터':own?'내 차까지 '+Math.round(Math.hypot(own.x-p.x+C.OFFSET,own.z-p.z))+' m':'렌터카 샵에서 차량을 선택하세요');
  put('raceSpeed',driving?Math.round((own?.speed||0)*3.6):0);const elapsed=r?.phase==='run'||r?.phase==='done'?Math.max(0,(entry?.finished||Date.now()+serverClock)-r.start):0;
  put('raceTime',r&&elapsed?String(Math.floor(elapsed/60000)).padStart(2,'0')+':'+String(Math.floor(elapsed/1000)%60).padStart(2,'0')+'.'+String(Math.floor(elapsed%1000/100)).padStart(1,'0'):'--:--');
  const progress=r?entry?.progress||0:n.s;document.getElementById('raceFill').style.width=(100*C.clamp(progress/c.len,0,1))+'%';
  put('raceMapLabel',Math.round(100*progress/c.len)+'%  ·  '+(r?.reverse?'하산':'코스'));
  const rank=HUD.querySelector('#raceRank');rank.replaceChildren();
  if(r){r.results.forEach((e,i)=>{const row=document.createElement('div');row.className='race-rank-row'+(e.id===sock.id?' own':'');const num=document.createElement('b');num.textContent=i+1;const im=document.createElement('img');im.src=asset(e.model);im.alt='';const nm=document.createElement('span');nm.textContent=e.nick+(e.finished?' ✓':e.forfeit?' · 기권':'');row.append(num,im,nm);rank.appendChild(row);});}
  if(r?.phase==='countdown')put('raceSub','출발 '+Math.max(0,Math.ceil((r.start-Date.now()-serverClock)/1000))+'초 전');
  if(r?.phase==='done'&&entry?.finished)put('raceSub','FINISH  ·  '+(r.results.findIndex(e=>e.id===sock.id)+1)+'위');
  const g=mapCtx,w=map.width,h=map.height,x=p.x-C.OFFSET,z=p.z,scale=.53;
  const proj=(a,b)=>[w/2+(a-x)*scale,h/2+(b-z)*scale];
  g.clearRect(0,0,w,h);g.lineJoin='round';g.lineCap='round';
  for(const road of C.courses){
   g.beginPath();for(let i=0;i<road.samples.length;i+=3){const a=road.samples[i];g.lineTo(...proj(a.x,a.z))}
   g.strokeStyle='#101a22';g.lineWidth=6;g.stroke();g.strokeStyle=road===c||c.id===5&&road.id>=3?'#ffcf65':'#d1d9d9';g.lineWidth=3;g.stroke();
  }
  for(const a of [...C.lots,...C.stops]){const [u,v]=proj(a.x,a.z);g.fillStyle='#3474af';g.fillRect(u-6,v-6,12,12);g.fillStyle='white';g.font='bold 11px Arial';g.fillText('P',u-4,v+4)}
  for(const car of serverCars.values()){const [u,v]=proj(car.x,car.z);g.fillStyle=car.id===sock.id?'#ffb12a':car.color;g.beginPath();g.arc(u,v,4,0,Math.PI*2);g.fill()}
  g.save();g.translate(w/2,h/2);g.rotate(Math.PI-myYaw);g.beginPath();g.moveTo(0,-8);g.lineTo(6,6);g.lineTo(0,3);g.lineTo(-6,6);g.closePath();g.lineWidth=2;g.strokeStyle='#05262d';g.stroke();g.fillStyle='#60f5e4';g.fill();g.restore();
 }
 function tick(p,dt){
  if(!C.inside(p.x)){if(active)clear();return false;}
  if(!active)focus();if(!cabs)buildCabs();const now=performance.now(),ready=joined&&document.getElementById('entry').classList.contains('hidden')&&!typing()&&!menu;
  if(menu&&document.getElementById('orderMenu').classList.contains('hidden'))closeRent();
  document.body.classList.toggle('raceDriving',driving);Pedals.hidden=!driving;myAv.object3D.visible=!driving;
  if(driving&&own){
   const steer=ready?(Math.abs(joyX)>.09?joyX:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))):0;
   const gas=ready?(Number(!!(touch.gas||keys.KeyW||keys.ArrowUp))-Number(!!(touch.reverse||keys.KeyS||keys.ArrowDown))):0;
   const input={steer,gas,brake:ready?!!(touch.brake||keys.Space):true};lastInput=input;
   const r=currentRace();if(r?.phase==='countdown'){input.gas=0;input.steer=0;input.brake=true}
   if(now-lastSnap<850)C.step(own,input,dt);audioBus?.update(own,input);p.set(C.OFFSET+own.x,own.y,own.z);myYaw=own.yaw;
   if(now-sendAt>75){sendAt=now;sock.emit('race:input',input);}
  }else{
   silenceMotor();let mx=0,mz=0,walk=false;if(ready){const f=Math.abs(joyY)>.08?-joyY:Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown)),r=Math.abs(joyX)>.08?joyX:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft));mx=-Math.sin(camYaw)*f+Math.cos(camYaw)*r;mz=-Math.cos(camYaw)*f-Math.sin(camYaw)*r;}
   if(Math.hypot(mx,mz)>.08){walkTarget=null;if(mySeat)stand()}
   else if(ready&&walkTarget&&!mySeat){const dx=walkTarget.x-p.x,dz=walkTarget.z-p.z,d=Math.hypot(dx,dz);if(d<.24)walkTarget=null;else{mx=dx/d;mz=dz/d}}
   const l=Math.hypot(mx,mz);if(l>.08&&!mySeat){const step=dt*(keys.ShiftLeft||keys.ShiftRight||window.RUN_HOLD?6:4)/Math.max(1,l),x=p.x-C.OFFSET+mx*step,z=p.z+mz*step,at=C.surface(x,z,.23);
    const blocked=[...serverCars.values()].some(v=>Math.hypot(v.x-x,v.z-z)<1.25&&Math.hypot(v.x-(p.x-C.OFFSET),v.z-p.z)>=1.25);
    if(at.valid&&!blocked){p.set(x+C.OFFSET,at.y,z);walk=true;}myYaw=Math.atan2(mx,mz);
   }
   const lot=C.lotAt(p.x-C.OFFSET,p.z);
   if(lot&&!mySeat&&!menu&&!air&&ready)NightSeats.door(p,lot.taxi,lot.taxi.table);
   if(!mySeat){jumpSpeed-=dt*12;air=Math.max(0,air+jumpSpeed*dt);if(!air)jumpSpeed=0;const floor=C.surface(p.x-C.OFFSET,p.z);if(floor.valid)p.y=floor.y+air;}
   else{air=jumpSpeed=0;walkTarget=null}
   myAv.object3D.rotation.y=myYaw;myAv._h?.play(mySeat?'Sitting_Idle_Loop':walk?'Walk_Loop':'Idle_Loop');moving=walk;myDance=0;
   if(now-sendAt>100&&joined&&!mySeat){sendAt=now;sock.emit('race:walk',{x:p.x-C.OFFSET,z:p.z,yaw:myYaw});}
  }
  showCars(dt);camera(p,dt);ui(p,now);return true;
 }
 function isDriver(id){return !!serverCars.get(id)?.driving}
 function tap(x,y){
  if(!active||driving||menu||typing()||!joined)return;
  if(mySeat)stand();
  const r=scene.canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},scene.camera);
  const target=new T.Vector3(),p=rig.object3D.position;
  if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-p.y),target)&&C.surface(target.x-C.OFFSET,target.z,.22).valid)walkTarget=target;
 }
 window.Racing={jump,enter,leave,connect,tick,actions,inside:C.inside,isDriver,tap,get active(){return active},get driving(){return driving},get menu(){return menu}};
})();
