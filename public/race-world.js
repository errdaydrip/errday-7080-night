/* Original ERRDAY mountain zone. Lazy scene construction; shared player avatar,
   taxi, joystick, action and order controls. */
(function(){
 'use strict';
 const C=window.RaceCore,T=window.THREE,V=window.RaceVisuals;
 if(!C||!T||!V)return;
 let root=null,active=false,sock=null,old=null,own=null,serverCars=new Map(),visuals=new Map(),races=[],serverClock=0,driving=false,menu=false,chosen=0,paint=C.models[0].color,touch={gas:false,reverse:false,brake:false},cameraReady=false,sendAt=0,hudAt=0,lastSnap=0,driveCameraYaw=0,selecting=false,viewCourse=0;
 let HUD=null,Pedals=null,map=null,mapCtx=null,orderOld=null,mapBase=null,sun=null,fx=null;
 const compact=()=>matchMedia("(pointer:coarse)").matches||innerWidth<820;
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
  const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.FrontSide}),x,y,z,parent);o.rotation.y=ry;const back=mesh(o.geometry,o.material,x-Math.sin(ry)*.012,y,z-Math.cos(ry)*.012,parent);back.rotation.y=ry+Math.PI;return o;
 }
 const asphalt=()=>{const t=texCanvas(256,256,(g,w,h)=>{g.fillStyle='#92978d';g.fillRect(0,0,w,h);const r=seeded(42);for(let i=0;i<12000;i++){const a=95+r()*80;g.fillStyle='rgba('+a+','+(a+2)+','+(a+1)+',.14)';g.fillRect(r()*w,r()*h,1+r()*2,1+r()*1.5)}for(let x of [35,73,183,221]){
  const a=g.createLinearGradient(x-13,0,x+13,0);a.addColorStop(0,'#121a2200');a.addColorStop(.5,'#343d3920');a.addColorStop(1,'#121a2200');g.fillStyle=a;g.fillRect(x-13,0,26,256)}
 for(let k=0;k<8;k++){g.strokeStyle='rgba(46,52,49,.12)';g.lineWidth=.7;let x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=(r()-.5)*58;y+=r()*35;g.lineTo(x,y)}g.stroke()}});
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return new T.MeshStandardMaterial({map:t,roughness:.99,color:'#dedbd0'});};
 let roadMat=null;
 function strip(samples,left,right,lift,mat,parent=root){
  const pos=[],uv=[],ix=[],tint=[];
  for(let i=0;i<samples.length;i++){const p=samples[i],cx=Math.cos(p.yaw),cz=-Math.sin(p.yaw);
   for(const o of [left,right]){pos.push(p.x+cx*o,p.y+lift,p.z+cz*o);uv.push(.5+o/12,p.s/12);
    const v=.5+.5*Math.sin(p.x*.31+p.z*.29+o*.23)*Math.cos(p.z*.77-p.x*.45);
    const a=.85+.15*v;tint.push(a,a+.006,a+.008)}
   if(i){const k=i*2;ix.push(k-2,k,k-1,k-1,k,k+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  // correct the orientation even when track curves back on itself.
  const m=mat;if(mat===roadMat){g.setAttribute('color',new T.Float32BufferAttribute(tint,3));m.vertexColors=true}
  m.side=T.DoubleSide;const o=mesh(g,m,0,0,0,parent);o.receiveShadow=true;return o;
 }
 const heightAt=C.terrainHeight;
 function terrain(){
  // The continuous terrain follows the race surfaces, not vice versa.
  const nx=268,nz=365,x0=-536,z0=-840,sz=4,p=[],col=[],uv=[],ind=[],r=seeded(1211);
  const meadow=new T.Color('#9aaa69'),forest=new T.Color('#597b58'),rock=new T.Color('#b3a88a'),deep=new T.Color('#456951'),color=new T.Color();
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const x=x0+i*sz,z=z0+j*sz,h=heightAt(x,z);
   p.push(x,h,z);uv.push(x/44,z/44);
   const moisture=.5+.24*Math.sin(x*.028+z*.021)+.18*Math.cos(z*.048-x*.015)+.08*(r()-.5);
   color.copy(meadow).lerp(forest,C.clamp(moisture,0,1)).lerp(deep,C.clamp((h-120)/110,0,.35));
   col.push(color.r,color.g,color.b);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;ind.push(a,c,b,b,c,d)}
  // Exposed granite appears along steep cut banks rather than random green noise.
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();
  const normal=g.attributes.normal,colors=g.attributes.color;
  for(let i=0;i<normal.count;i++){const slope=C.clamp((.94-normal.getY(i))*1.85,0,.88);color.fromBufferAttribute(colors,i).lerp(rock,slope);colors.setXYZ(i,color.r,color.g,color.b)}
  const ground=mesh(g,new T.MeshStandardMaterial({map:grass(),vertexColors:true,roughness:.98,side:T.DoubleSide}));ground.receiveShadow=true;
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
   if(c.id>=3){const sidewalk=material('#b7b4a7'),curb=material('#d0cabc');strip(s,-C.HALF-2.7,-C.HALF-.35,.15,sidewalk);strip(s,C.HALF+.35,C.HALF+2.7,.15,sidewalk);strip(s,-C.HALF-.48,-C.HALF-.30,.23,curb);strip(s,C.HALF+.30,C.HALF+.48,.23,curb)}
   const rails=[],posts=[],lamps=[],blocks=[],brick=material('#777c6d');
   for(let d=15;d<c.len-15;d+=3.8){const p=C.point(c,d),q=C.point(c,Math.min(c.len,d+3.8)),side=c.id===0?-1:1;
    for(const sign of [-1,1]){
     const x=p.x+Math.cos(p.yaw)*sign*(C.HALF+.45),z=p.z-Math.sin(p.yaw)*sign*(C.HALF+.45);
     if(C.lotAt(x,z)||C.stopAt(x,z)||c.id>=3)continue;
     if(sign===side){
      const a={x,y:p.y+.5,z},b={x:q.x+Math.cos(q.yaw)*sign*(C.HALF+.45),y:q.y+.5,z:q.z-Math.sin(q.yaw)*sign*(C.HALF+.45)};
      rails.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,yaw:Math.atan2(b.x-a.x,b.z-a.z),rx:-Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z)),sx:.13,sy:.18,sz:Math.hypot(b.x-a.x,b.z-a.z)+.09});posts.push({x,y:p.y+.32,z,sx:.11,sy:.72,sz:.11});
     }else{
      blocks.push({x,y:p.y+.35,z,yaw:p.yaw,sx:.45,sy:.7,sz:3.85,color:Math.floor(d/4)%2?'#8a8b7e':'#777d72'});
     }
    }
    if(Math.round(d/3.8)%10===4){const sign=side,x=p.x+Math.cos(p.yaw)*sign*(c.id>=3?8.2:7.1),z=p.z-Math.sin(p.yaw)*sign*(c.id>=3?8.2:7.1);lamps.push({x,y:p.y+2.55,z,yaw:p.yaw,side});}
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
  // Seoul residential blocks: brick villas, low-rise walk-ups, flat and
  // pitched rooftops and narrow alleys. No lake or summit-to-summit road.
  const low=[],upper=[],flat=[],gable=[],parapet=[],tanks=[],yards=[],poles=[],r2=seeded(7301),roofColors=['#7b6d62','#879a91','#b26d58','#546b68','#9c866c'],wallColors=['#d2c0a9','#b88672','#c8b99e','#d7d4c1','#a9b5b1','#b4a18a'];
  const homeFree=(x,z,margin)=> (C.nearby(x,z)?.d??999)>margin&&!C.lots.some(l=>Math.abs(x-l.x)<l.w/2+margin&&Math.abs(z-l.z)<l.h/2+margin);
  for(let x=-470;x<=470;x+=22)for(let z=154;z<585;z+=23){
   const X=x+r2()*5,Z=z+r2()*5;if(!homeFree(X,Z,25)||r2()<.085)continue;
   const y=heightAt(X,Z),w=10+r2()*6,d=9+r2()*7,h=4.6+Math.floor(r2()*4)*2.4,angle=r2()<.17?Math.PI/2:0;
   const wall=wallColors[Math.floor(r2()*wallColors.length)],roof=roofColors[Math.floor(r2()*roofColors.length)];
   yards.push({x:X,y:y+.065,z:Z,sx:19,sy:.13,sz:20,color:'#c9c2a8'});
   low.push({x:X,y:y+h/2,z:Z,sx:w,sy:h,sz:d,color:wall,yaw:angle});
   if(r2()<.58){
    flat.push({x:X,y:y+h+.18,z:Z,sx:w+.35,sy:.36,sz:d+.35,color:roof,yaw:angle});
    parapet.push({x:X,y:y+h+.47,z:Z-d*.48,sx:w+.2,sy:.55,sz:.24,color:roof},{x:X,y:y+h+.47,z:Z+d*.48,sx:w+.2,sy:.55,sz:.24,color:roof});
    if(r2()<.48)tanks.push({x:X+w*.25,y:y+h+.85,z:Z-d*.20,sx:1.1,sy:1.25,sz:1.1,yaw:angle,color:'#76918d'});
    if(r2()<.44)upper.push({x:X-w*.20,y:y+h+.90,z:Z+d*.19,sx:2.5,sy:1.8,sz:2.6,color:wall});
   }else gable.push({x:X,y:y+h,z:Z,sx:w+1,sy:2.0+r2()*.75,sz:d+.7,color:roof,yaw:angle});
   if(r2()<.25)poles.push({x:X-9,y:y+2.8,z:Z-9,sx:.16,sy:5.6,sz:.16,color:'#78766b'});
  }
  // The actual connecting road is lined by villas and row houses; the
  // more distant grid above fills the blocks behind these street fronts.
  const fronts=[];
  for(const c of C.courses.filter(c=>c.id>=3))for(let d=20;d<c.len-17;d+=18){
   const p=C.point(c,d);
   for(const side of [-1,1]){
    const offset=15.0+r2()*2.8,X=p.x+Math.cos(p.yaw)*side*offset,Z=p.z-Math.sin(p.yaw)*side*offset;
    if(!homeFree(X,Z,12)||fronts.some(a=>Math.hypot(a.x-X,a.z-Z)<13)||r2()<.07)continue;
    const y=heightAt(X,Z),w=10.2+r2()*3.0,depth=10.3+r2()*3.4,h=4.8+Math.floor(r2()*3)*2.5,angle=p.yaw+Math.PI/2,wall=wallColors[Math.floor(r2()*wallColors.length)],roof=roofColors[Math.floor(r2()*roofColors.length)];
    fronts.push({x:X,z:Z});yards.push({x:X,y:y+.07,z:Z,sx:w+2.2,sy:.14,sz:depth+2.5,yaw:angle,color:'#a9aa98'});
    low.push({x:X,y:y+h/2,z:Z,sx:w,sy:h,sz:depth,color:wall,yaw:angle});
    if(r2()<.67){flat.push({x:X,y:y+h+.20,z:Z,sx:w+.38,sy:.38,sz:depth+.38,color:roof,yaw:angle});if(r2()<.55)tanks.push({x:X,y:y+h+.77,z:Z,sx:.9,sy:1.1,sz:.9,color:'#7e9283'})}
    else gable.push({x:X,y:y+h,z:Z,sx:w+.9,sy:1.6+r2()*.8,sz:depth+.8,color:roof,yaw:angle});
    // Low boundary wall, on the property instead of a metal hill guardrail.
    const qx=p.x+Math.cos(p.yaw)*side*10.25,qz=p.z-Math.sin(p.yaw)*side*10.25;
    parapet.push({x:qx,y:heightAt(qx,qz)+.45,z:qz,sx:.24,sy:.9,sz:8.2,color:'#a49a85',yaw:p.yaw});
   }
  }
  // Narrow inner-city walk-up facade with brick bands and small windows.
  const facade=texCanvas(128,128,(g,w,h)=>{g.fillStyle='#e6dfcf';g.fillRect(0,0,w,h);for(let y=4;y<h;y+=26){g.fillStyle='#a8a29170';g.fillRect(0,y+20,w,2);for(let x=9;x<w;x+=37){g.fillStyle='#f1eadb';g.fillRect(x-2,y-1,24,19);g.fillStyle='#71878a';g.fillRect(x,y,20,16);g.fillStyle='#d2dbcf';g.fillRect(x+9,y,2,16);g.fillRect(x,y+14,20,2);g.fillStyle='#9f9a86';g.fillRect(x-3,y+17,26,2)}}});
  const facadeMat=new T.MeshStandardMaterial({map:facade,roughness:.96,vertexColors:false});
  const colorMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.93});
  const roofGeo=new T.BufferGeometry(),v=[-.5,0,-.5,.5,0,-.5,0,1,-.5,-.5,0,.5,.5,0,.5,0,1,.5];
  roofGeo.setAttribute('position',new T.Float32BufferAttribute(v,3));roofGeo.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3]);roofGeo.computeVertexNormals();
  instanced(unit,colorMat,yards);instanced(unit,facadeMat,low);instanced(unit,facadeMat,upper);instanced(unit,colorMat,flat);instanced(unit,colorMat,parapet);instanced(roofGeo,colorMat,gable);instanced(new T.CylinderGeometry(.5,.5,1,10),colorMat,tanks);instanced(unit,colorMat,poles);
  // Taller apartment silhouettes only beyond the residential district.
  const far=[];
  for(let x=-510;x<510;x+=34)for(let z=610;z<780;z+=36){if(r2()<.22)continue;const X=x+r2()*8,Z=z+r2()*8,h=18+r2()*46;far.push({x:X,y:heightAt(X,Z)+h/2,z:Z,sx:13+r2()*13,sy:h,sz:12+r2()*9,color:wallColors[Math.floor(r2()*wallColors.length)]})}
  instanced(unit,facadeMat,far);
  for(const l of C.lots){
   const dx=l.course?-1:1;
   if(l.top){textSign(l.course?'남산 방면  ·  하산 후 시내 경유':'북악 방면  ·  하산 후 시내 경유',l.x,l.y+2.9,l.z+17,15,1.0,Math.PI,'#f4e6cc','#385e4c')}else{textSign(l.course?'남산 주택가 연결로':'북악 주택가 연결로',l.x+(l.course?1:-1)*20,l.y+2.75,l.z+15,10,.95,0,'#f4e6cc','#385e4c')}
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
  const trunks=[],broad=[],pine=[],canopy=[],birch=[],rocks=[],r=seeded(237),mobile=compact(),density=mobile?4500:6900;
  const greens=['#527d53','#64894f','#87a05c','#3c765d','#789b62','#3f6a4d'];
  const fall=['#d6a34e','#b86f45','#dfb259','#a75c42'];
  const free=(x,z)=>{const n=C.nearby(x,z);return (!n||n.d>9.7)&&!C.lots.some(l=>Math.abs(x-l.x)<l.w/2+7&&Math.abs(z-l.z)<l.h/2+10)&&!C.stopAt(x,z,-5)&&!C.lots.some(l=>l.top&&Math.hypot(x-l.x-(l.course?47:-47),z-l.z+7)<20)};
  for(let i=0;i<density;i++){
   const x=-505+r()*1010,z=-820+r()*1010;if(!free(x,z))continue;
   const densityField=.55+.23*Math.sin(x*.019+z*.018)+.17*Math.cos(z*.039-x*.022);if(r()>densityField+.19)continue;
   const y=heightAt(x,z),alt=C.clamp(y/190,0,1),h=3.8+Math.pow(r(),.8)*8.4,sz=1.15+r()*1.55,a=r()*Math.PI*2,kind=r(),lean=(r()-.5)*.18;
   const color=r()<.105?fall[Math.floor(r()*fall.length)]:greens[Math.floor(r()*greens.length)];
   const trunk={x,y:y+h*.27,z,sx:.19+sz*.075,sy:h*.57,sz:.19+sz*.075,yaw:a,rz:lean};
   trunks.push(trunk);
   if(kind<.34+alt*.19){
    // Korean red-pine inspired: irregular umbrella crowns and exposed branching trunk.
    const cx=x+Math.sin(a)*sz*.40,cz=z+Math.cos(a)*sz*.40;
    pine.push({x:cx,y:y+h*.73,z:cz,sx:sz*1.42,sy:h*.29,sz:sz*1.32,yaw:a,color:'#486e4b'});
    pine.push({x:cx-Math.sin(a)*sz*.54,y:y+h*.88,z:cz+Math.cos(a)*sz*.36,sx:sz*.98,sy:h*.22,sz:sz*.94,yaw:a+.7,color:greens[2]});
    if(!mobile&&r()<.65)pine.push({x:x-sz*.62,y:y+h*.67,z:z+sz*.22,sx:sz*.90,sy:h*.19,sz:sz*.92,yaw:a,color:greens[0]});
   }else if(kind<.70){
    // Mixed broadleaf canopy with two asymmetrical lobes.
    broad.push({x:x+sz*.16,y:y+h*.70,z,sx:sz*1.28,sy:h*.50,sz:sz*1.25,color,yaw:a});
    broad.push({x:x-sz*.46,y:y+h*.83,z:z+sz*.22,sx:sz*.84,sy:h*.31,sz:sz*.90,color,yaw:a+1.2});
   }else{
    // Slender birch and conifers separate the wider forest silhouettes.
    if(kind>.93){birch.push({...trunk,sx:.15,sz:.15});canopy.push({x,y:y+h*.71,z,sx:sz*.78,sy:h*.58,sz:sz*.77,color:'#a7b86b',yaw:a})}
    else for(let j=0;j<3;j++)canopy.push({x,y:y+h*(.40+j*.20),z,sx:sz*(1.17-j*.22),sy:h*.50,sz:sz*(1.17-j*.22),color:greens[(j+3)%greens.length],yaw:a+j*.6})
   }
  }
  const leaf=new T.MeshStandardMaterial({color:'#ffffff',roughness:.96,flatShading:true}),bark=material('#785f43');
  instanced(new T.CylinderGeometry(.41,.68,1,6),bark,trunks);
  instanced(new T.IcosahedronGeometry(.93,1),leaf,broad);
  instanced(new T.DodecahedronGeometry(1,0),leaf,pine);
  instanced(new T.ConeGeometry(1,1,8),leaf,canopy);
  instanced(new T.CylinderGeometry(.6,1,1,6),material('#d4c9ad'),birch);
  for(let i=0;i<410;i++){const c=C.courses[i%2],p=C.point(c,25+r()*(c.len-50)),side=i%4<2?1:-1,d=9.5+r()*15,x=p.x+Math.cos(p.yaw)*side*d,z=p.z-Math.sin(p.yaw)*side*d;
   if(!free(x,z))continue;rocks.push({x,y:heightAt(x,z)+.36,z,sx:1+r()*1.7,sy:.45+r()*1.3,sz:1+r()*1.4,yaw:r()*6,color:r()>.5?'#9c9a88':'#b5a68a'});}
  instanced(new T.DodecahedronGeometry(1,0),leaf,rocks);
  // Distant ridgelines soften the horizon behind the Seoul-inspired skyline.
  for(let i=0;i<3;i++){
   const pts=[],ind=[],cols=[],z0=-850-i*115,base=115-i*22,shadeColor=new T.Color(['#9aae9d','#b2c2b3','#c3cfc0'][i]);
   for(let j=0;j<=72;j++){const x=-1120+j*31,h=base+42*Math.sin(j*.19+i*1.2)+27*Math.cos(j*.41-i)+18*Math.sin(j*.08+i);pts.push(x,1,z0,x,h,z0-16*Math.sin(j*.2));for(let k=0;k<2;k++)cols.push(shadeColor.r,shadeColor.g,shadeColor.b);if(j){const a=j*2;ind.push(a-2,a-1,a,a,a-1,a+1)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(ind);g.computeVertexNormals();mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  }
  // Soft distant skyline (fictional scenery).
  const cities=[],r2=seeded(14);
  const cityTex=texCanvas(64,128,(g,w,h)=>{g.fillStyle='#a6b5b5';g.fillRect(0,0,w,h);for(let y=6;y<h;y+=12)for(let x=4;x<w;x+=12){g.fillStyle=(x+y)%4?'#748d95':'#d1d5c4';g.fillRect(x,y,7,7);}});
  cityTex.wrapS=cityTex.wrapT=T.RepeatWrapping;
  for(let i=0;i<175;i++){const x=-680+r2()*1360,z=700+r2()*200,h=10+r2()*65,w=8+r2()*18,d=7+r2()*23;cities.push({x,y:h/2-5,z,sx:w,sy:h,sz:d,color:'#dbe0df'})}
  instanced(boxGeo(1,1,1),new T.MeshStandardMaterial({map:cityTex,color:'#cad7d2',roughness:.95}),cities);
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
  root.add(new T.HemisphereLight('#f8f4e6','#a1b49a',1.78));
  sun=new T.DirectionalLight('#fff1d5',1.85);sun.position.set(-80,110,65);root.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(compact()?1024:2048,compact()?1024:2048);
  const sc=sun.shadow.camera;sc.left=sc.bottom=-49;sc.right=sc.top=49;sc.near=8;sc.far=205;sc.updateProjectionMatrix();sun.shadow.bias=-.00035;sun.shadow.normalBias=.16;sun.shadow.radius=3;
  terrain();roads();parkingAndShop();mountains();grove();landmarks();details();batchScenery();
  root.traverse(o=>{if(o.isMesh){o.receiveShadow=true;if(o.isInstancedMesh&&['IcosahedronGeometry','DodecahedronGeometry','ConeGeometry','CylinderGeometry'].includes(o.geometry.type))o.castShadow=true}});
  fx=V.createEffects(root,{mobile:compact()});root.visible=true;
 }
 function carModel(c){const H=V.createCar(c,{tag:true});root.add(H);return H}
 function disposeCar(obj){V.disposeCar(obj)}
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
   if(C.stopAt(x,z,-3)||C.lotAt(x,z,-6)||C.nearest(x,z).d<7.2||c.id>=3)continue;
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
   const r=seeded(67);g.fillStyle='#dce2c7';g.fillRect(0,0,w,h);
   for(let i=0;i<10500;i++){
    g.fillStyle=['#9ca77422','#f3e6b720','#a2ab7b1c','#526b5116'][i%4];
    const a=i<600?22:2;g.fillRect(r()*w,r()*h,1+r()*a,2+r()*a*1.8)
   }
  });t.wrapS=t.wrapT=T.RepeatWrapping;return t
 }
 function showCars(dt){
  for(const [id,m] of visuals)if(!serverCars.has(id)){disposeCar(m);visuals.delete(id);}
  const fxCars=new Map();
  for(const [id,state] of serverCars){
   let m=visuals.get(id);if(!m||m.userData.model!==state.model||m.userData.color!==state.color){if(m)disposeCar(m);m=carModel(state);visuals.set(id,m);m.position.set(state.x,state.y+.078,state.z);m.rotation.y=state.yaw;}
   const local=id===sock?.id&&own&&driving,c=local?own:state,k=local?1:Math.min(1,dt*11);
   m.position.x+=(c.x-m.position.x)*k;m.position.z+=(c.z-m.position.z)*k;m.position.y+=(c.y+.078-m.position.y)*k;m.rotation.order='YXZ';m.rotation.y+=C.angle(c.yaw,m.rotation.y)*k;
   const front=C.surface(c.x+Math.sin(c.yaw)*1.35,c.z+Math.cos(c.yaw)*1.35),back=C.surface(c.x-Math.sin(c.yaw)*1.35,c.z-Math.cos(c.yaw)*1.35);
   const grade=front.valid&&back.valid?-Math.atan2(front.y-back.y,2.7):0;m.rotation.x+=(grade-m.rotation.x)*Math.min(1,dt*9);
   const steer=local?lastInput.steer:C.clamp(C.angle(c.yaw,m.userData.lastYaw??c.yaw)/Math.max(dt,.016)*-.65,-1,1);m.userData.lastYaw=c.yaw;
   V.animateCar(m,c,dt,steer,local?lastInput.brake||lastInput.gas<0:Math.abs(c.slip||0)>2);
   if(m.userData.tag)m.userData.tag.visible=!local&&!state.ai&&Math.hypot(c.x-rig.object3D.position.x+C.OFFSET,c.z-rig.object3D.position.z)<40;
   fxCars.set(id,c);
  }
  const p=rig.object3D.position;fx?.update(dt,fxCars,{x:p.x-C.OFFSET,z:p.z});
  if(sun){sun.target.position.set(p.x-C.OFFSET,p.y,p.z);sun.position.copy(sun.target.position).add(new T.Vector3(-75,108,58))}
 }
 function buildHUD(){
  if(HUD)return;
  HUD=document.createElement('div');HUD.id='raceHUD';HUD.hidden=true;
  HUD.innerHTML='<section class="race-info" aria-label="레이스 정보"><div class="race-brand"><span class="race-dot"></span> ERRDAY / PASS</div><div class="race-track" id="raceTrack">남산</div><div class="race-sub" id="raceSub">자유 주행</div><div class="race-progress"><i id="raceFill"></i></div><div class="race-session"><span id="raceDistance">0 m</span><span id="raceTime">--:--</span></div></section><section class="race-speed-card" aria-label="차량 상태"><div class="race-speedline"><strong id="raceSpeed">0</strong><span>KM/H <b id="raceGear">N</b></span></div><div class="race-tacho"><i id="raceTacho"></i></div><div class="race-drive-state" id="raceDriveState">GRIP</div></section><div class="race-rank" id="raceRank"></div><div class="race-map"><div class="race-map-top"><span>ROUTE</span><span>N ↑</span></div><canvas id="raceMap" width="220" height="176" aria-label="현재 위치 및 도로 지도"></canvas><span id="raceMapLabel"></span></div><div class="race-keys"><span>W / S 가속·후진</span><span>A / D 조향</span><span>SPACE 드리프트</span></div><div class="race-notice" id="raceNotice" role="status"></div>';
  document.body.appendChild(HUD);map=HUD.querySelector('canvas');mapCtx=map.getContext('2d');
  Pedals=document.createElement('div');Pedals.id='racePedals';Pedals.hidden=true;
  Pedals.innerHTML='<button type="button" data-pedal="brake" aria-label="사이드 브레이크"><span>↯</span><small>DRIFT</small></button><button type="button" data-pedal="reverse" aria-label="브레이크 및 후진"><span>▼</span><small>BRAKE / R</small></button><button type="button" data-pedal="gas" aria-label="전진 가속"><span>▲</span><small>ACCEL</small></button>';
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
  old={shadow:scene.renderer?.shadowMap.enabled,shadowType:scene.renderer?.shadowMap.type,fog:scene.object3D.fog,bg:scene.object3D.background,world:document.getElementById('world').object3D.visible,chat:document.getElementById('tabNight').textContent,dist:camDist,pitch:camPitch,far:scene.camera.far,near:scene.camera.near};
  document.getElementById('world').object3D.visible=false;scene.object3D.background=new T.Color('#c7d9d2');scene.object3D.fog=new T.FogExp2('#c7d9d2',.0016);if(scene.renderer?.shadowMap){scene.renderer.shadowMap.enabled=true;scene.renderer.shadowMap.type=T.PCFSoftShadowMap;}scene.camera.far=1550;scene.camera.near=.1;scene.camera.updateProjectionMatrix();document.body.classList.add('raceView');HUD.hidden=false;
  cameraReady=false;driveCameraYaw=camYaw;window.IN_ARCADE=window.IN_ROLLER=window.IN_THEATER=false;window.OUTSIDE=true;window.RACE_ACTIVE=true;document.getElementById('tabNight').textContent='🏁 레이싱 채팅';applyVolume();updateWhere();cullOthers();sock.emit('race:sync');
 }
 function clear(){
  if(!active)return;window.removeEventListener('pointerdown',unlockMotor,true);window.removeEventListener('keydown',unlockMotor,true);window.removeEventListener('blur',silenceMotor);releaseMotor();if(cabs)cabs.object3D.visible=false;air=jumpSpeed=0;walkTarget=null;closeRent();resetInput();active=false;driving=false;own=null;serverCars.clear();races=[];root.visible=false;fx?.clear();cameraReady=false;
  if(scene.renderer?.shadowMap){scene.renderer.shadowMap.enabled=old.shadow;scene.renderer.shadowMap.type=old.shadowType;}scene.object3D.background=old.bg;scene.object3D.fog=old.fog;scene.camera.near=old.near;scene.camera.far=old.far;scene.camera.updateProjectionMatrix();document.getElementById('world').object3D.visible=old.world;camDist=old.dist;camPitch=old.pitch;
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
  if(own&&C.models[own.model]){chosen=own.model;paint=C.validColor(own.color)?own.color:C.models[chosen].color}else{chosen=3;paint=C.models[chosen].color}
  head.firstChild.textContent='렌터카 · 차종 및 색상 ';close.onclick=e=>{e.stopPropagation();closeRent()};el.classList.add('raceRental');el.classList.remove('hidden');
  list.innerHTML='<div class="race-garage"><div class="race-garage-preview"><img class="race-preview-img" alt="선택 차량 외관"><div class="race-preview-text"><span class="race-preview-count"></span><strong class="race-selected"></strong><div class="race-vehicle-spec"><span>POWER <i id="racePower"></i></span><span>GRIP <i id="raceGrip"></i></span></div></div></div><div class="race-catalog"></div><div class="race-color"><div class="race-paint-label">차체 색상</div><div class="race-swatches"></div><label>직접 색상 선택 <input type="color" id="raceColor"></label><div class="race-rent-actions"><button type="button" id="raceRent">이 차량 렌트</button><button type="button" id="raceReturn">기존 차량 반납</button></div></div></div>';
  const card=list.querySelector('.race-catalog');C.models.forEach((d,i)=>{const b=document.createElement('button');b.type='button';b.dataset.model=i;b.innerHTML='<img src="'+asset(i)+'" alt=""><span>'+d.name+'</span>';b.onclick=()=>{chosen=i;paint=d.color;updateRent()};card.appendChild(b)});
  const sw=list.querySelector('.race-swatches');for(const color of C.colors){const b=document.createElement('button');b.type='button';b.style.background=color;b.setAttribute('aria-label',color);b.dataset.paint=color;b.onclick=()=>{paint=color;updateRent()};sw.appendChild(b);}
  list.querySelector('#raceColor').oninput=e=>{paint=e.target.value;updateRent()};
  list.querySelector('#raceRent').onclick=()=>{ask('race:rent',{model:chosen,color:paint},r=>{own={...r.car};closeRent();msg('렌트 완료! 주차장에 배정된 차량을 타세요.');refreshAct(true)})};
  list.querySelector('#raceReturn').onclick=()=>{ask('race:return',undefined,()=>{own=null;closeRent();msg('차량 반납 완료');refreshAct(true)})};updateRent();
 }
 function updateRent(){
  const el=document.getElementById('orderMenu');for(const b of el.querySelectorAll('[data-model]'))b.setAttribute('aria-pressed',String(+b.dataset.model===chosen));for(const b of el.querySelectorAll('[data-paint]'))b.setAttribute('aria-pressed',String(b.dataset.paint.toLowerCase()===paint.toLowerCase()));el.querySelector('#raceColor').value=paint;const d=C.models[chosen];el.querySelector('.race-selected').textContent=d.name;el.querySelector('.race-preview-img').src=asset(chosen);el.querySelector('.race-preview-count').textContent=String(chosen+1).padStart(2,'0')+' / '+C.models.length;el.querySelector('#racePower').style.width=(d.power/1.2*100)+'%';el.querySelector('#raceGrip').style.width=(d.grip/1.2*100)+'%';el.querySelector('#raceReturn').hidden=!own;
 }
 function board(){ask('race:board',undefined,r=>{own={...r.car};driving=true;cameraReady=false;closeRent();refreshAct(true)})}
 function off(){ask('race:off',undefined,r=>{driving=false;if(own)own.driving=false;rig.object3D.position.set(...r.pos);myYaw=r.rot;myAv.object3D.visible=true;cameraReady=false;refreshAct(true);saveState(true)})}
 function currentRace(){return races.filter(r=>r.results.some(e=>e.id===sock?.id&&!e.forfeit)).sort((a,b)=>Number(a.phase==='done')-Number(b.phase==='done')||b.start-a.start)[0]||null;}
 function actions(p){
  const x=p.x-C.OFFSET,z=p.z,A=[],r=currentRace(),lot=C.lotAt(x,z);
  if(driving){
   if(lot&&own?.speed<2&&(!r||r.phase==='done'))A.push(['🏁 '+(lot.top?'내리막':'오르막')+' 레이스 참가',()=>ask('race:start',undefined,()=>msg('접수 완료 · 최대 4명 / 빈 자리 AI')),'race-start']);
   if(lot&&own?.speed<2&&(!r||r.phase==='done')&&(lot.top||lot.course===0))A.push([lot.top?(lot.course===0?'남산 → 북악 종단':'북악 → 남산 종단'):'서울 순환 한 바퀴',()=>ask('race:start',lot.top?'cross':'city',()=>msg('레이스 접수 완료')),'race-link']);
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
   const fx=Math.sin(driveCameraYaw),fz=Math.cos(driveCameraYaw),speed=own.speed||0,dist=12.5+speed*.19,up=12.7+speed*.22;
   const tx=p.x+fx*(3.0+speed*.13),tz=p.z+fz*(3.0+speed*.13),ty=p.y+1;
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
  put('raceTrack',c.name+'  ·  '+(r?(r.course===5?'CIRCUIT':r.course===2?'TWO MOUNTAINS':r.reverse?'DOWNHILL':'UPHILL'):'FREE DRIVE'));put('raceSub',r?r.phase==='countdown'?'출발 대기':r.phase==='done'?'레이스 종료':'레이스 진행 중':driving?C.models[own.model].name:C.stopAt(p.x-C.OFFSET,p.z)?'중간 쉼터':own?'내 차까지 '+Math.round(Math.hypot(own.x-p.x+C.OFFSET,own.z-p.z))+' m':'렌터카 샵에서 차량을 선택하세요');
  const speed=driving?Math.round((own?.speed||0)*3.6):0,drift=driving&&(own?.slip||0)>1.6,forward=own?own.vx*Math.sin(own.yaw)+own.vz*Math.cos(own.yaw):0;
  put('raceSpeed',speed);put('raceGear',forward<-.7?'R':speed<1?'N':'D');put('raceDriveState',drift?'DRIFT':driving&&lastInput.brake?'BRAKE':'GRIP');HUD.classList.toggle('isDrifting',!!drift);document.getElementById('raceTacho').style.width=(C.clamp(speed/(C.MAX_SPEED*3.6*(C.models[own?.model]?.power||1)),0,1)*100)+'%';
  const elapsed=r?.phase==='run'||r?.phase==='done'?Math.max(0,(entry?.finished||Date.now()+serverClock)-r.start):0;
  put('raceTime',r&&elapsed?String(Math.floor(elapsed/60000)).padStart(2,'0')+':'+String(Math.floor(elapsed/1000)%60).padStart(2,'0')+'.'+String(Math.floor(elapsed%1000/100)).padStart(1,'0'):'--:--');
  const progress=r?entry?.progress||0:n.s;document.getElementById('raceFill').style.width=(100*C.clamp(progress/c.len,0,1))+'%';put('raceDistance', (Math.max(0,c.len-progress)/1000).toFixed(2)+' km 남음');
  put('raceMapLabel',Math.round(100*C.clamp(progress/c.len,0,1))+'%  ·  '+(r?.reverse?'하산':'코스'));
  const rank=HUD.querySelector('#raceRank');rank.replaceChildren();
  if(r){r.results.forEach((e,i)=>{const row=document.createElement('div');row.className='race-rank-row'+(e.id===sock.id?' own':'');const num=document.createElement('b');num.textContent=i+1;const im=document.createElement('img');im.src=asset(e.model);im.alt='';const nm=document.createElement('span');nm.textContent=e.nick+(e.finished?' ✓':e.forfeit?' · 기권':'');row.append(num,im,nm);rank.appendChild(row);});}
  if(r?.phase==='countdown')put('raceSub','출발 '+Math.max(0,Math.ceil((r.start-Date.now()-serverClock)/1000))+'초 전');
  if(r?.phase==='done'&&entry?.finished)put('raceSub','FINISH  ·  '+(r.results.findIndex(e=>e.id===sock.id)+1)+'위');
  const g=mapCtx,w=map.width,h=map.height,x=p.x-C.OFFSET,z=p.z,scale=.66;
  const proj=(a,b)=>[w/2+(a-x)*scale,h/2+(b-z)*scale];
  g.clearRect(0,0,w,h);g.lineJoin='round';g.lineCap='round';
  for(const road of C.courses){
   g.beginPath();for(let i=0;i<road.samples.length;i+=3){const a=road.samples[i];g.lineTo(...proj(a.x,a.z))}
   g.strokeStyle='#0f1c1b';g.lineWidth=7;g.stroke();g.strokeStyle=road===c||c.id===5&&road.id>=3||c.id===2&&[0,1,3].includes(road.id)?'#e8a85e':'#8e9e93';g.lineWidth=3.4;g.stroke();
  }
  for(const a of [...C.lots,...C.stops]){const [u,v]=proj(a.x,a.z);g.fillStyle='#697f72';g.fillRect(u-6,v-6,12,12);g.fillStyle='white';g.font='bold 11px Arial';g.fillText('P',u-4,v+4)}
  for(const car of serverCars.values()){const [u,v]=proj(car.x,car.z);g.fillStyle=car.id===sock.id?'#ffb12a':car.color;g.beginPath();g.arc(u,v,4,0,Math.PI*2);g.fill()}
  g.save();g.translate(w/2,h/2);g.rotate(Math.PI-myYaw);g.beginPath();g.moveTo(0,-8);g.lineTo(6,6);g.lineTo(0,3);g.lineTo(-6,6);g.closePath();g.lineWidth=2;g.strokeStyle='#1b2b2c';g.stroke();g.fillStyle='#f6f0d5';g.fill();g.restore();
 }
 function tick(p,dt){
  if(!C.inside(p.x)){if(active)clear();return false;}
  if(!active)focus();if(!cabs)buildCabs();const now=performance.now(),ready=joined&&document.getElementById('entry').classList.contains('hidden')&&!typing()&&!menu;
  if(menu&&document.getElementById('orderMenu').classList.contains('hidden'))closeRent();
  document.body.classList.toggle('raceDriving',driving);Pedals.hidden=!driving||!compact();myAv.object3D.visible=!driving;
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
