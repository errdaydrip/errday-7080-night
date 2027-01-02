/* Original ERRDAY mountain zone. Lazy scene construction; shared player avatar,
   taxi, joystick, action and order controls. */
(function(){
 'use strict';
 const C=window.RaceCore,T=window.THREE,V=window.RaceVisuals;
 if(!C||!T||!V)return;
 let root=null,active=false,sock=null,old=null,own=null,serverCars=new Map(),visuals=new Map(),races=[],serverClock=0,driving=false,menu=false,chosen=0,paint=C.models[0].color,wheelPaint=C.defaultWheel(0),touch={gas:false,reverse:false,brake:false},cameraReady=false,sendAt=0,hudAt=0,lastSnap=0,driveCameraYaw=0,selecting=false,viewCourse=0;
 let HUD=null,Pedals=null,CameraButton=null,map=null,mapCtx=null,orderOld=null,mapBase=null,sun=null,fx=null,hemi=null,night=false,timeMode='',beams=[],courseGuide=null,guideKey='',driveControl=null,preview=null,invite=null,battleWaiting=false,menuKind='',meetCars=[],litMats=[],landmarkLights=[];
 let mapMode=0,mirror=null,mirrorAt=-Infinity;
 let sharedSky=null,hanBackdrop=null,skyFog=null,camMode=1,autoDrift=false,driftUntil=0,lastGasTap=-Infinity,gasPointer=null,lastImpact=-Infinity,rankKey='',correction=null;
 const camPresets=[
  {name:'기본 하이뷰',x:12.5,xs:.19,y:12.7,ys:.22,look:3,ls:.13,clear:5,fov:null},
  {name:'일반 후방',x:11,xs:.10,y:5.3,ys:.085,look:2.8,ls:.07,clear:2,fov:55},
  {name:'낮은 후방',x:7.4,xs:.075,y:2.55,ys:.035,look:2.1,ls:.055,clear:1.5,fov:64}
 ];
 camPresets.forEach(q=>q.pitch=Math.atan2(q.y,q.x));
 let defaultCam=1;
 try{const v=JSON.parse(localStorage.getItem('errday.race.defaultView')||'null');if(Number.isInteger(v)&&camPresets[v])defaultCam=v}catch{}
 camMode=defaultCam;

 const camTarget=new T.Vector3(),cameraRay=new T.Ray(),occlusionPoint=new T.Vector3(),occlusionAim=new T.Vector3(),occlusionGroups=[],cameraBounds=[],trafficLights=[];
 const foliageRegions=[],foliageBatches=new Map(),shadeSeeds=[],rideClocks=new Map();let worldBudgetAt=-Infinity,drivingRide=false;
 let orbitAt=0,lastOrbitYaw=0,lastOrbitPitch=0,orbitMoving=false,winnerKey='',winnerAt=0;
 const compact=()=>matchMedia("(max-width:700px),(pointer:coarse)").matches;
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
  const tex=texCanvas(1024,Math.round(1024*h/w),(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle='#d3c591';g.lineWidth=7;g.lineWidth=3;g.strokeRect(5,5,w-10,h-10);g.fillStyle=color;g.font='900 '+Math.round(h*.62)+'px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2,w-44)});
  const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.FrontSide}),x,y,z,parent);o.rotation.y=ry;const back=mesh(o.geometry,o.material,x-Math.sin(ry)*.012,y,z-Math.cos(ry)*.012,parent);back.rotation.y=ry+Math.PI;return o;
 }
 function groundMark(label,x,y,z,yaw=0,w=9,h=3,color='#f1e5c8',arrow=true){
  const tex=texCanvas(512,256,(g,W,H)=>{g.clearRect(0,0,W,H);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='bold 59px sans-serif';g.fillText(label,W/2,arrow?173:128,W-22);if(arrow){g.beginPath();g.moveTo(W/2,20);g.lineTo(W/2-39,84);g.lineTo(W/2-14,84);g.lineTo(W/2-14,124);g.lineTo(W/2+14,124);g.lineTo(W/2+14,84);g.lineTo(W/2+39,84);g.closePath();g.fill()}});
  const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),x,y+.135,z);o.rotation.order='YXZ';o.rotation.set(-Math.PI/2,yaw+Math.PI,0);return o;
 }
 const lampMaterials=new Map();
 function lampMat(color='#ffdfad',emissive='#ffb764',power=2){const key=[color,emissive,power].join('/');if(lampMaterials.has(key))return lampMaterials.get(key);const m=new T.MeshStandardMaterial({color,emissive,emissiveIntensity:.02,roughness:.45});litMats.push({m,power});lampMaterials.set(key,m);return m}
 const asphalt=()=>{const t=texCanvas(256,256,(g,w,h)=>{g.fillStyle='#92978d';g.fillRect(0,0,w,h);const r=seeded(42);for(let i=0;i<12000;i++){const a=95+r()*80;g.fillStyle='rgba('+a+','+(a+2)+','+(a+1)+',.14)';g.fillRect(r()*w,r()*h,1+r()*2,1+r()*1.5)}for(let x of [35,73,183,221]){
  const a=g.createLinearGradient(x-13,0,x+13,0);a.addColorStop(0,'#121a2200');a.addColorStop(.5,'#343d3920');a.addColorStop(1,'#121a2200');g.fillStyle=a;g.fillRect(x-13,0,26,256)}
 for(let k=0;k<8;k++){g.strokeStyle='rgba(46,52,49,.12)';g.lineWidth=.7;let x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=(r()-.5)*58;y+=r()*35;g.lineTo(x,y)}g.stroke()}});
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return new T.MeshStandardMaterial({map:t,roughness:.99,color:'#dedbd0'});};
 let roadMat=null;
 function strip(samples,left,right,lift,mat,parent=root){
  const pos=[],uv=[],ix=[],tint=[];
  for(let i=0;i<samples.length;i++){const p=samples[i],cx=Math.cos(p.yaw),cz=-Math.sin(p.yaw);
   for(const o of [typeof left==='function'?left(p):left,typeof right==='function'?right(p):right]){pos.push(p.x+cx*o,p.y+lift,p.z+cz*o);uv.push(.5+o/12,p.s/12);
    const v=.5+.5*Math.sin(p.x*.31+p.z*.29+o*.23)*Math.cos(p.z*.77-p.x*.45);
    const a=.85+.15*v;tint.push(a,a+.006,a+.008)}
   if(i){const k=i*2;ix.push(k-2,k,k-1,k-1,k,k+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  // correct the orientation even when track curves back on itself.
  const m=mat;if(mat===roadMat){g.setAttribute('color',new T.Float32BufferAttribute(tint,3));m.vertexColors=true}
  m.side=T.DoubleSide;const o=mesh(g,m,0,0,0,parent);o.receiveShadow=true;if(parent===root)o.userData.roadStrip=true;return o;
 }
 const heightAt=C.terrainHeight;
 function terrain(){
  // The continuous terrain follows the race surfaces, not vice versa.
  const nx=268,nz=365,x0=-536,z0=-840,sz=4,p=[],col=[],uv=[],ind=[],r=seeded(1211);
  const meadow=new T.Color('#829b63'),forest=new T.Color('#426b46'),rock=new T.Color('#9e9a7f'),deep=new T.Color('#355940'),color=new T.Color();
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const x=x0+i*sz,z=z0+j*sz,h=heightAt(x,z);
   p.push(x,h,z);uv.push(x/44,z/44);
   const moisture=.5+.24*Math.sin(x*.028+z*.021)+.18*Math.cos(z*.048-x*.015)+.08*(r()-.5);
   color.copy(meadow).lerp(forest,C.clamp(moisture,0,1)).lerp(deep,C.clamp((h-120)/110,0,.35));
   col.push(color.r,color.g,color.b);
  }
  // Cheap baked contact shading beneath the actual forest, without a shadow
  // framebuffer or dynamic distance-dependent shadow casters.
  const shade=new Float32Array((nx+1)*(nz+1));
  for(const v of shadeSeeds){
   const r=v.r,i0=Math.max(0,Math.floor((v.x-r-x0)/sz)),i1=Math.min(nx,Math.ceil((v.x+r-x0)/sz)),j0=Math.max(0,Math.floor((v.z-r-z0)/sz)),j1=Math.min(nz,Math.ceil((v.z+r-z0)/sz));
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const d2=((x0+i*sz-v.x)**2+(z0+j*sz-v.z)**2)/(r*r);if(d2>=1)continue;
    const at=j*(nx+1)+i,soft=(1-d2)**2*v.strength;shade[at]=Math.max(shade[at],soft);
   }
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;ind.push(a,c,b,b,c,d)}
  // Exposed granite appears along steep cut banks rather than random green noise.
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();
  const normal=g.attributes.normal,colors=g.attributes.color;
  for(let i=0;i<normal.count;i++){const slope=C.clamp((.94-normal.getY(i))*1.85,0,.88);color.fromBufferAttribute(colors,i).lerp(rock,slope).multiplyScalar(1-shade[i]);colors.setXYZ(i,color.r,color.g,color.b)}
  // Preserve the global normals at tile boundaries but cull off-screen terrain
  // in 128m squares instead of drawing almost 200k triangles on every frame.
  const mat=new T.MeshStandardMaterial({map:grass(),vertexColors:true,roughness:.98,side:T.FrontSide});
  const tile=40,attrs=g.attributes;
  for(let j0=0;j0<nz;j0+=tile)for(let i0=0;i0<nx;i0+=tile){
   const w=Math.min(tile,nx-i0),h=Math.min(tile,nz-j0),data={position:[],color:[],normal:[],uv:[]},ix=[];
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const at=(j0+j)*(nx+1)+i0+i;
    for(const name of Object.keys(data)){const a=attrs[name],off=at*a.itemSize;for(let k=0;k<a.itemSize;k++)data[name].push(a.array[off+k]);}
    if(i&&j){const d=j*(w+1)+i,c=d-1,b=d-w-1,a=b-1;ix.push(a,c,b,b,c,d);}
   }
   const geo=new T.BufferGeometry();for(const [name,arr] of Object.entries(data))geo.setAttribute(name,new T.Float32BufferAttribute(arr,attrs[name].itemSize));
   geo.setIndex(ix);geo.computeBoundingSphere();const part=mesh(geo,mat);part.receiveShadow=true;part.userData.terrainTile=true;
  }
  g.dispose();
 }
 function instanced(geom,mat,objects,parent=root,chunk=false,foliage=false){
  if(!objects.length)return;

  if(!chunk&&(foliage||objects.length>180)){
   const buckets=new Map();
   const cell=foliage?200:160;
   for(const v of objects){const key=Math.floor(v.x/cell)*100+Math.floor(v.z/cell);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(v)}
   for(const group of buckets.values()){const m=instanced(geom,mat,group,parent,true,foliage);m.computeBoundingSphere?.();if(foliage){m.userData.foliage=true;foliageRegions.push(m)}}
   return;
  }
  const m=new T.InstancedMesh(geom,mat,objects.length),o=new T.Object3D();objects.forEach((v,i)=>{o.position.set(v.x,v.y,v.z);o.rotation.set(v.rx||0,v.yaw||0,v.rz||0,"YXZ");o.scale.set(v.sx??1,v.sy??1,v.sz??1);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(v.color)m.setColorAt(i,new T.Color(v.color));});m.instanceMatrix.needsUpdate=true;parent.add(m);return m}
 const foliageGeo={},foliageMats={};
 function vegetationMat(key,color){return foliageMats[key]||(foliageMats[key]=new T.MeshLambertMaterial({color,flatShading:true}));}
 function flora(kind,mat,objects,scale=1){
  if(!objects.length)return;
  const key=kind+mat.uuid;let batch=foliageBatches.get(key);
  if(!batch){
   const g=foliageGeo[kind]||(foliageGeo[kind]=kind==='ico'?new T.IcosahedronGeometry(1,0):kind==='dodeca'?new T.DodecahedronGeometry(1,0):kind==='pine'?new T.ConeGeometry(1,1,8):kind==='trunk'?new T.CylinderGeometry(.41,.68,1,6):kind==='birch'?new T.CylinderGeometry(.6,1,1,6):boxGeo(1,1,1));
   foliageBatches.set(key,batch={g,mat,objects:[]});
  }
  for(const v of objects)batch.objects.push(scale===1?v:{...v,sx:v.sx*scale,sy:v.sy*scale,sz:v.sz*scale});
 }
 function flushFoliage(){for(const b of foliageBatches.values())instanced(b.g,b.mat,b.objects,root,false,true);foliageBatches.clear();}
 function addForestShade(v,r,strength=.23){shadeSeeds.push({x:v.x,z:v.z,r,strength});}
 function roadSkirt(samples,offset,mat,c){
  const pos=[],ix=[];
  for(let i=0;i<samples.length;i++){
   const p=samples[i],o=typeof offset==='function'?offset(p):offset,x=p.x+Math.cos(p.yaw)*o,z=p.z-Math.sin(p.yaw)*o;
   pos.push(x,p.y+.024,z,x,Math.min(p.y-.1,heightAt(x,z)-.65),z);
   if(i){const j=i*2,a=samples[i-1],ao=typeof offset==='function'?offset(a):offset,prev={x:a.x+Math.cos(a.yaw)*ao,z:a.z-Math.sin(a.yaw)*ao};if(!(C.lotAt(x,z)&&C.lotAt(prev.x,prev.z))&&!(branchJunction({x,z},c,0)&&branchJunction(prev,c,0)))ix.push(j-2,j-1,j,j,j-1,j+1);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const m=mesh(g,mat);m.receiveShadow=true;
 }
 const branchJunction=C.branchJunction;
 function cityJunction(p,c,margin=2){
  if(branchJunction(p,c,margin))return true;
  if(!c.urban)return false;
  const q=C.nearby(p.x,p.z,0,12,c.id);
  return !!q&&q.course>=3&&q.d<C.roadHalf(q.course)+margin;
 }
 function clearStrip(samples,c,offset,left,right,lift,mat){
  let run=[];const flush=()=>{if(run.length>1)strip(run,left,right,lift,mat);run=[]};
  for(const p of samples){const o=typeof offset==='function'?offset(p):offset,q={x:p.x+Math.cos(p.yaw)*o,z:p.z-Math.sin(p.yaw)*o};if(C.lotAt(q.x,q.z)||cityJunction(q,c,1.2))flush();else run.push(p)}flush();
 }
 function roads(){
  roadMat=asphalt();const paving=roadMat.clone(),streetLamp=lampMat('#f4e3b7','#ffc67a',2.4);
  const shoulder=material('#85877a'),white=material('#e3e1d7'),yellow=material('#d7a434'),steel=material('#89908d',.5),dark=material('#5e6867');
  for(const c of C.roads){
   const half=C.roadHalf(c.id),s=c.samples,lift=c.shortcut?.10:c.local?.073+(c.id-4)*.0001:.072;
   const edge=(side,offset=0)=>p=>side*(C.roadWidth(c,p)+offset);
   if(!c.urban){strip(s,edge(-1,.55),edge(1,.55),.025,shoulder);const face=material('#9c9a87');face.side=T.DoubleSide;roadSkirt(s,edge(-1,.55),face,c);roadSkirt(s,edge(1,.55),face,c);}
   strip(s,edge(-1),edge(1),lift,roadMat);
   clearStrip(s,c,edge(-1),edge(-1,-.2),edge(-1,-.33),lift+.015,white);clearStrip(s,c,edge(1),edge(1,-.33),edge(1,-.2),lift+.015,white);
   if(c.urban){const sidewalk=material('#b7b4a7'),curb=material('#d0cabc'),w=c.local?1.4:2.7;for(const side of [-1,1]){const a=edge(side,.35),b=edge(side,w);clearStrip(s.slice(4,-4),c,edge(side,w*.5),side<0?b:a,side<0?a:b,.15,sidewalk);clearStrip(s.slice(4,-4),c,edge(side),edge(side,-side*.15),edge(side,side*.15),.23,curb)}}
   const rails=C.guardrails(c),posts=rails.map(r=>({...r.post,sx:.11,sy:.72,sz:.11})),lamps=[];
   for(let d=15;d<c.len-15;d+=3.8){const p=C.point(c,d),side=(c.mountain??c.id)===0?-1:1;
    if(Math.round(d/3.8)%10===4&&!cityJunction(p,c,3)&&(!c.local||Math.round(d/3.8)%20===4)){const sign=side,x=p.x+Math.cos(p.yaw)*sign*(c.urban?8.2:7.1),z=p.z-Math.sin(p.yaw)*sign*(c.urban?8.2:7.1);lamps.push({x,y:p.y+2.55,z,yaw:p.yaw,side});}
   }
   const unit=boxGeo(1,1,1);instanced(unit,steel,rails);instanced(unit,dark,posts);
   instanced(unit,new T.MeshBasicMaterial({color:'#ffab31'}),posts.filter((_,i)=>i%2===0).map(b=>({...b,y:b.y+.43,sx:.19,sy:.13,sz:.19})));
   for(const p of lamps){glowPool(p.x-Math.cos(p.yaw)*p.side*3.8,p.y-2.55,p.z+Math.sin(p.yaw)*p.side*3.8,p.yaw);cyl(.07,.11,5.4,p.x,p.y,p.z,dark);const arm=box(2.2,.09,.12,p.x-Math.cos(p.yaw)*p.side*.95,p.y+2.56,p.z+Math.sin(p.yaw)*p.side*.95,steel);arm.rotation.y=p.yaw;box(.46,.12,.25,p.x-Math.cos(p.yaw)*p.side*2,p.y+2.52,p.z+Math.sin(p.yaw)*p.side*2,streetLamp)}
   for(const reverse of c.local||c.shortcut?[]:[false,true]){
    const p=C.directed(c,24,reverse),label=C.destination(c,reverse);
    groundMark(label==='주차장'?'':label,p.x,p.y,p.z,p.yaw,6,4);
   }

  }
   roadMat=paving;
   branchSigns();
 }
 // Korean-style blue direction signs, separate faces oriented toward each approaching driver.
 function branchSigns(){
  const j=C.junctions[0],c=C.courseBy(j.road),steel=material('#818b8b',.7);
  for(const reverse of [false,true]){
   const p=C.point(c,j.s+(reverse?22:-22)),heading=p.yaw+(reverse?Math.PI:0);
   const x=p.x-Math.cos(heading)*7.4,z=p.z+Math.sin(heading)*7.4,y=heightAt(x,z);
   const g=new T.Group();g.position.set(x,y,z);g.rotation.y=heading+Math.PI;root.add(g);
   cyl(.075,.10,3.2,0,1.6,-.14,steel,g);
   box(3.3,1.65,.105,0,3.52,0,steel,g);
   const t=texCanvas(512,256,(a,W,H)=>{
    a.fillStyle='#135da7';a.fillRect(0,0,W,H);a.strokeStyle='#fff';a.lineWidth=6;a.strokeRect(8,8,W-16,H-16);
    a.fillStyle='#fff';a.textBaseline='middle';a.textAlign='center';a.font='bold 57px Arial,sans-serif';a.fillText('주차장',222,92);a.font='bold 29px Arial,sans-serif';a.fillText('Parking',222,153);
    a.strokeStyle='#fff';a.lineWidth=4;a.strokeRect(36,77,54,60);a.font='bold 42px Arial,sans-serif';a.fillText('P',63,109);
    const d=reverse?-1:1,xx=420;a.beginPath();a.moveTo(xx-d*30,126);a.lineTo(xx+d*28,126);a.lineTo(xx+d*28,165);a.lineTo(xx+d*73,109);a.lineTo(xx+d*28,53);a.lineTo(xx+d*28,92);a.lineTo(xx-d*30,92);a.closePath();a.fill();
   });
   mesh(new T.PlaneGeometry(3.25,1.60),new T.MeshBasicMaterial({map:t}),0,3.52,.058,g);
  }
 }
 function details(){
  const unit=boxGeo(1,1,1),dashes=[],r=seeded(129);
  for(const l of C.stops){
   box(l.w,.22,l.h,l.x,l.y-.035,l.z,roadMat);
   for(let j=-3;j<=3;j++)box(.12,.025,5.4,l.x+j*4,l.y+.09,l.z-4,material('#efe5c9'));
   box(34,.6,.32,l.x,l.y+.3,l.z-9,material('#d4d1bf'));
   groundMark('P · 쉼터',l.x,l.y,l.z+4,Math.PI,10,4,'#efe5c9',false);
  }
  for(const c of C.roads){
   for(let d=4;d<c.len-4;d+=6){
    const p=C.point(c,d),q=C.point(c,d+3),curve=C.angle(q.yaw,p.yaw);
    if(C.lotAt(p.x,p.z)||p.flare>0.05||cityJunction(p,c,3))continue;
    if(c.local)continue;
    dashes.push({x:(p.x+q.x)/2,y:(p.y+q.y)/2+(c.shortcut?.14:.11),z:(p.z+q.z)/2,yaw:Math.atan2(q.x-p.x,q.z-p.z),rx:-Math.atan2(q.y-p.y,3),sx:.16,sy:.025,sz:3});
   }
  }
  instanced(unit,material('#edb83e'),dashes);
  // Only real city roads receive crossing marks; deleted village roads leave no phantom markings.
  for(const c of C.courses.filter(c=>c.urban)){
   for(let d=58;d<c.len-35;d+=118){const p=C.point(c,d);groundMark('서행',p.x,p.y,p.z,p.yaw,5,3,'#e3dfd1',false)}
   for(let d=110;d<c.len-75;d+=204){const p=C.point(c,d),q=C.point(c,d+2.8);if(C.lotAt(p.x,p.z)||Math.abs(C.angle(q.yaw,p.yaw))>.05)continue;
    for(let i=-4;i<=4;i++){const m=box(.62,.018,3.0,p.x+Math.cos(p.yaw)*i*1.03,p.y+.137,p.z-Math.sin(p.yaw)*i*1.03,material('#e2e2d8'));m.rotation.y=p.yaw}
    trafficSignal(p,d);
   }
  }
  // Seoul residential blocks: brick villas, low-rise walk-ups, flat and
  // pitched rooftops and narrow alleys. No lake or summit-to-summit road.
  const low=[],upper=[],flat=[],gable=[],parapet=[],tanks=[],yards=[],poles=[],r2=seeded(7301),roofColors=['#7b6d62','#879a91','#b26d58','#546b68','#9c866c'],wallColors=['#d2c0a9','#b88672','#c8b99e','#d7d4c1','#a9b5b1','#b4a18a'];
  const commercial=cityShopSites(),hanokSites=[];
  for(const x of [-108,-91,90,108])for(const z of [343,359,400,494]){
   if(!C.lotAt(x,z,-10)&&commercial.every(a=>Math.hypot(a.x-x,a.z-z)>19)&&[-7.4,0,7.4].every(u=>[-7.4,0,7.4].every(v=>(C.nearby(x+u,z+v)?.d??99)>9.1)))hanokSites.push({x,z});
  }
  const homeFree=(x,z,margin)=>hanokSites.every(a=>Math.hypot(a.x-x,a.z-z)>16)&&commercial.every(a=>Math.hypot(a.x-x,a.z-z)>16)&& !(Math.abs(x)<60&&Math.abs(z-374)<58)&&(C.nearby(x,z)?.d??999)>margin&&!C.lots.some(l=>Math.abs(x-l.x)<l.w/2+margin&&Math.abs(z-l.z)<l.h/2+margin);
  const apt=[],aptCenters=[[-404,305],[-391,395],[-402,492],[384,292],[408,367],[408,460],[-249,563],[-80,571],[125,576],[273,560]];
  for(let i=0;i<aptCenters.length;i++){const [X,Z]=aptCenters[i];if(!homeFree(X,Z,28))continue;
   const w=22,d=13,h=25+(i%4)*7,y=heightAt(X,Z),yaw=i%3===0?Math.PI/2:0;
   apt.push({x:X,z:Z,y,w,d,h,yaw,num:101+i});}
  const aptFree=(x,z,r)=>apt.every(a=>Math.hypot(a.x-x,a.z-z)>r+22);
  for(let x=-470;x<=470;x+=22)for(let z=154;z<585;z+=23){
   const X=x+r2()*5,Z=z+r2()*5;if(!homeFree(X,Z,25)||!aptFree(X,Z,10)||r2()<.085)continue;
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
  const fronts=[],doors=[],brickDetails=[],balconies=[],rooftop=[];
  for(const c of C.roads.filter(c=>c.urban))for(let d=20;d<c.len-17;d+=18){
   const p=C.point(c,d);
   for(const side of [-1,1]){
    const offset=15.0+r2()*2.8,X=p.x+Math.cos(p.yaw)*side*offset,Z=p.z-Math.sin(p.yaw)*side*offset;
    if(!homeFree(X,Z,12)||!aptFree(X,Z,8)||fronts.some(a=>Math.hypot(a.x-X,a.z-Z)<17)||low.some(a=>Math.abs(a.x-X)<(a.sx+15)/2+1&&Math.abs(a.z-Z)<(a.sz+15)/2+1)||r2()<.07)continue;
    const y=heightAt(X,Z),w=10.2+r2()*3.0,depth=10.3+r2()*3.4,h=4.8+Math.floor(r2()*3)*2.5,angle=p.yaw+Math.PI/2,wall=wallColors[Math.floor(r2()*wallColors.length)],roof=roofColors[Math.floor(r2()*roofColors.length)];if(![-w/2-1.1,0,w/2+1.1].every(a=>[-depth/2-1.25,0,depth/2+1.25].every(b=>(C.nearby(X+Math.cos(angle)*a+Math.sin(angle)*b,Z-Math.sin(angle)*a+Math.cos(angle)*b)?.d??99)>8.7)))continue;
    fronts.push({x:X,z:Z});yards.push({x:X,y:y+.07,z:Z,sx:w+2.2,sy:.14,sz:depth+2.5,yaw:angle,color:'#a9aa98'});
    low.push({x:X,y:y+h/2,z:Z,sx:w,sy:h,sz:depth,color:wall,yaw:angle});
    if(r2()<.67){flat.push({x:X,y:y+h+.20,z:Z,sx:w+.38,sy:.38,sz:depth+.38,color:roof,yaw:angle});if(r2()<.55)tanks.push({x:X,y:y+h+.77,z:Z,sx:.9,sy:1.1,sz:.9,color:'#7e9283'})}
    else gable.push({x:X,y:y+h,z:Z,sx:w+.9,sy:1.6+r2()*.8,sz:depth+.8,color:roof,yaw:angle});
    const fx=X-Math.cos(p.yaw)*side*(depth*.48),fz=Z+Math.sin(p.yaw)*side*(depth*.48);
    doors.push({x:fx,y:y+1.25,z:fz,yaw:angle,sx:1.55,sy:2.5,sz:.13,color:'#4b5857'});
    for(let j=1;j<Math.floor(h/2.5);j++){const yy=y+j*2.45+.1;balconies.push({x:fx,y:yy,z:fz,yaw:angle,sx:w*.58,sy:.15,sz:.55,color:'#bdbeb3'});brickDetails.push({x:fx-Math.cos(p.yaw)*side*.29,y:yy+.44,z:fz+Math.sin(p.yaw)*side*.29,yaw:angle,sx:w*.56,sy:.62,sz:.055,color:'#8b9896'})}
    if(r2()<.5)rooftop.push({x:X+w*.32,y:y+h+.4,z:Z-depth*.28,sx:1.5,sy:.6,sz:1.2,color:'#707b76'});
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
  for(const v of [...low,...upper])registerBuilding(v.x,v.y-v.sy*.5,v.z,v.sx,v.sy+2.6,v.sz,v.yaw||0);
  instanced(unit,colorMat,yards);instanced(unit,facadeMat,low);instanced(unit,facadeMat,upper);instanced(unit,colorMat,flat);instanced(unit,colorMat,parapet);instanced(roofGeo,colorMat,gable);instanced(new T.CylinderGeometry(.5,.5,1,10),colorMat,tanks);instanced(unit,colorMat,poles);instanced(unit,colorMat,doors);instanced(unit,colorMat,balconies);instanced(unit,colorMat,brickDetails);instanced(unit,colorMat,rooftop);
  // Korean apartment slabs: stacked balconies, side cores, striped concrete and rooftop equipment.
  const aptTex=texCanvas(256,512,(g,w,h)=>{g.fillStyle='#d7d5ca';g.fillRect(0,0,w,h);g.fillStyle='#a0a59e';g.fillRect(0,0,13,h);g.fillRect(w-13,0,13,h);for(let j=0;j<15;j++){const y=12+j*32;for(let k=0;k<4;k++){const x=17+k*59;g.fillStyle='#c4c4b9';g.fillRect(x-2,y-3,53,29);g.fillStyle='#536b75';g.fillRect(x+3,y,45,18);g.fillStyle='#9caeb0';g.fillRect(x+22,y,2,18);g.fillStyle='#e1dbca';g.fillRect(x,y+17,50,5);g.fillStyle='#7e8989';g.fillRect(x,y+14,50,2)}}});
  const aptMat=new T.MeshStandardMaterial({map:aptTex,roughness:.9,color:'#fff'}),aptWall=material('#d1cfc3'),aptShade=material('#879899'),entryGlass=material('#50717a',.35),apartmentLights=lampMat('#d2c8a5','#ffcb87',.75);
  for(const a of apt){registerBuilding(a.x,a.y,a.z,a.w+.6,a.h+3,a.d+.6,a.yaw);const g=new T.Group();g.position.set(a.x,a.y,a.z);g.rotation.y=a.yaw;root.add(g);
   box(a.w,a.h,a.d,0,a.h/2,0,aptMat,g);box(5,a.h+.7,a.d+.24,-a.w*.22,a.h/2,0,aptWall,g);
   for(const side of [-1,1]){box(.48,a.h,.15,side*(a.w*.5-.6),a.h/2,a.d*.51,aptShade,g);box(4,2.8,.18,side*a.w*.24,1.45,a.d*.51,entryGlass,g)}
   box(a.w+.4,.55,a.d+.4,0,a.h+.25,0,aptWall,g);box(5,2.1,4,-a.w*.22,a.h+1.3,1,aptShade,g);box(2,1.4,3,a.w*.25,a.h+.9,-2,aptWall,g);
   for(let j=3;j<a.h-2;j+=5.8)box(1.75,.68,.035,a.w*.23,j,a.d*.506,apartmentLights,g);
   const numTex=texCanvas(256,256,(ctx,w,h)=>{ctx.clearRect(0,0,w,h);ctx.fillStyle='#566e70';ctx.textAlign='center';ctx.font='bold 80px sans-serif';ctx.fillText(String(a.num),128,100);ctx.font='bold 29px sans-serif';ctx.fillText('아파트',128,145)});
   mesh(new T.PlaneGeometry(4.2,4.2),new T.MeshBasicMaterial({map:numTex,transparent:true,depthWrite:false}),-a.w*.22,a.h* .75,a.d*.5+.16,g);
   for(const side of [-1,1])box(3.2,1.05,1.4,side*a.w*.34,.57,a.d*.56,material('#9ba38f'),g);
   groundMark(String(a.num),a.x+Math.sin(a.yaw)*a.d*.84,a.y,a.z+Math.cos(a.yaw)*a.d*.84,a.yaw,4,2,'#ffffff',false);flattenStatic(g);
  }
  const windows=[],roofUnits=[],lightWindows=lampMat('#d9b990','#ffbc75',.84);
  for(let j=0;j<16;j++){
   const x=-406+j*54,z=561+Math.sin(j*2.3)*18,y=heightAt(x,z),h=22+(j%5)*4.5;
   box(24,h,14,x,y+h/2,z,j%2?'#b4b3aa':'#d3c6ac');
   roofUnits.push({x,y:y+h+1.4,z,sx:7,sy:2.8,sz:6});
   for(let f=1;f<h/3;f++)for(let b=-3;b<=3;b++)windows.push({x:x+b*3,y:y+f*3-1,z:z-7.05,sx:1.9,sy:1.3,sz:.1,color:(j+f*3+b)%4?'#4c6976':'#ffd899'});
  }
  instanced(unit,material('#a09b94'),roofUnits);instanced(unit,material('#ffffff'),windows.filter(v=>v.color==='#4c6976'));instanced(unit,lightWindows,windows.filter(v=>v.color!=='#4c6976'));
  // Taller apartment silhouettes only beyond the residential district.
  const far=[];
  for(let x=-510;x<510;x+=34)for(let z=610;z<780;z+=36){if(r2()<.22)continue;const X=x+r2()*8,Z=z+r2()*8,h=18+r2()*46;far.push({x:X,y:heightAt(X,Z)+h/2,z:Z,sx:13+r2()*13,sy:h,sz:12+r2()*9,color:wallColors[Math.floor(r2()*wallColors.length)]})}
  instanced(unit,facadeMat,far);
  commercial.forEach(buildCityShop);hanokSites.forEach((v,i)=>buildHanok(v,i));
  for(const l of C.lots){const dx=l.course?-1:1;

   groundMark('TAXI',l.taxi.x-C.OFFSET,l.y,l.taxi.z+(l.top?4:-4),l.top?0:Math.PI,5,2,'#e1bc54',false);
   if(l.top)box(31,65,32,l.x-dx*47,l.y-32.55,l.z-7,material('#647068'));
  }
 }
 // Storefronts occupy actual roadside lots instead of painting more
 // apartment textures. Reserve their footprints before filling housing blocks.
 function cityShopSites(){
  const c=C.courseBy(3),sites=[];
  for(let d=63;d<c.len-55;d+=88){
   let p=C.point(c,d),q=C.point(c,d+8);
   if(Math.abs(C.angle(q.yaw,p.yaw))>.10)continue;
   for(const side of [sites.length%2?1:-1,sites.length%2?-1:1]){
    const nx=Math.cos(p.yaw)*side,nz=-Math.sin(p.yaw)*side,x=p.x+nx*17,z=p.z+nz*17,yaw=Math.atan2(-nx,-nz);
    if(Math.abs(x)<59&&Math.abs(z-374)<61||C.lotAt(x,z,-16)||sites.some(t=>Math.hypot(t.x-x,t.z-z)<30))continue;
    const free=[-5.8,0,5.8].every(u=>[-4.2,0,4.2].every(v=>{const a=x+Math.cos(yaw)*u+Math.sin(yaw)*v,b=z-Math.sin(yaw)*u+Math.cos(yaw)*v;return (C.nearby(a,b)?.d??99)>9.5}));
    if(!free)continue;
    sites.push({x,z,y:p.y,yaw,p,nx,nz,d});break;
   }
  }
  return sites;
 }
 const citySigns=[
  ['우리편의점','#176c72','#e4f1e5','#f6b74d'],
  ['명동분식','#a84531','#eed0a1','#f7eee0'],
  ['초록약국','#30724e','#e3e9d8','#e9fbdf'],
  ['동네빵집','#875c40','#e5c7a2','#dca166'],
  ['서울문구','#354c82','#d3dded','#ffe897'],
  ['오후커피','#42475a','#d6d2cd','#f8edda'],
  ['꽃이야기','#a65473','#e8c2cb','#fee4eb'],
  ['새봄세탁','#42758d','#d9e7e8','#acede5'],
  ['동네서점','#69513b','#d0c0a4','#f1d69a'],
  ['한강부동산','#805e2e','#dfd4b9','#ffebb3'],
  ['골목식당','#80504b','#e1c6b1','#f1bc85'],
  ['오늘과일','#c07138','#f1d9ab','#f8f1b2']
 ];
 function buildCityShop(site,i){
  const {x,y,z,yaw,p,nx,nz}=site,[name,accent,facade,signText]=citySigns[i%citySigns.length],g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);
  const trim=material('#32464a'),glass=material('#648e9c',.23),lit=lampMat('#f9dca1','#ffbf73',1.3),w=10.5+(i%3)*.55,h=i%4===2?6.7:3.85,d=8;
  box(w,h,d,0,h/2,0,facade,g);box(w+.35,.28,d+.35,0,h+.14,0,accent,g);
  // Recessed commercial ground-floor glazing, mullions, doors and display shelves.
  box(w-.9,2.38,.10,0,1.33,d/2+.07,glass,g);
  for(const u of [-w/2+.44,-2.5,-.82,.82,2.5,w/2-.44])box(.13,2.62,.19,u,1.35,d/2+.16,trim,g);
  box(1.62,2.56,.12,0,1.34,d/2+.19,'#41555e',g);box(.14,.43,.10,.46,1.27,d/2+.29,'#e2dac6',g);
  for(const sign of [-1,1]){
   box(w*.28,.07,.16,sign*w*.28,2.36,d/2+.16,lit,g);
   for(let j=0;j<4;j++){const u=sign*(1.4+j*.72);box(.42,.65,.025,u,.79+(j%2)*.23,d/2+.14,j%3===0?'#e6b257':j%3===1?'#9dc6b7':'#d18f86',g)}
   if(h>5){box(w*.37,1.55,.12,sign*w*.24,4.88,d/2+.12,glass,g);box(w*.37,.14,.42,sign*w*.24,4.09,d/2+.25,trim,g);box(.10,1.5,.15,sign*w*.24,4.88,d/2+.20,facade,g)}
  }
  box(w-.2,.83,.2,0,3.12,d/2+.15,accent,g);textSign(name,0,3.12,d/2+.27,w-.7,.75,0,signText,accent,g);
  if(i%3!==2){for(let j=0;j<12;j++){const u=-w/2+(j+.5)*w/12,cloth=j%2?accent:'#f3e9d6';box(w/12+.012,.10,1.45,u,2.7,d/2+.74,cloth,g).rotation.x=.18;box(w/12,.22,.06,u,2.48,d/2+1.4,cloth,g);}}
  else{box(w,.18,1.45,0,2.66,d/2+.72,accent,g);box(w,.07,.09,0,2.57,d/2+1.42,lit,g);}
  // Side-window variants and outdoor displays; no parking obstructions on the roadway.
  if(i%3===0){for(let j=0;j<3;j++)box(.10,1.25,1.36,-w/2-.03,1.85,-2.6+j*2.1,glass,g);}
  if(i%3===1){box(1.05,.68,.75,-w*.37,.40,d/2+.85,'#b4936b',g);for(let j=0;j<3;j++)box(.25,.24,.25,-w*.37+(j-1)*.28,.86,d/2+.85,'#dbad57',g);}
  if(i%3===2){for(const u of [-w*.41,w*.41]){box(.62,.52,.62,u,.28,d/2+.74,'#b9aea0',g);mesh(new T.DodecahedronGeometry(.42,0),material('#59845d'),u,.79,d/2+.74,g);}}
  // Paved connection to the existing city's sidewalk.
  const apron=box(w+.6,.10,5.6,x-nx*6.7,y+.10,z-nz*6.7,material('#b2afa6'));apron.rotation.y=yaw;
  glowPool(x-nx*5.5,y,z-nz*5.5,yaw);
  const bounds=new T.Box3(new T.Vector3(-w/2-.45,0,-d/2-.4),new T.Vector3(w/2+.45,h+.5,d/2+1.7));g.updateMatrix();bounds.applyMatrix4(g.matrix);occlusionGroups.push({group:g,bounds});cameraBounds.push(bounds);flattenStatic(g,true);
  // A subset of the shops have a stationary regular avatar on the sidewalk.
  if(i%2===0||i<3){const looks=[{gender:'m',hair:'m3',style:'basic',top:'#526a82',bottom:'#262f37'},{gender:'f',hair:'f9',style:'basic',top:'#b66f73',bottom:'#3e4951'},{gender:'m',hair:'m1',style:'suit',top:'#777d6a',bottom:'#34353a'}],o=looks[i%3];
   resident(p.x+nx*7.5+Math.sin(p.yaw)*2,p.y+.15,p.z+nz*7.5+Math.cos(p.yaw)*2,yaw,typeof humanOpts==='function'?humanOpts(o):o);
  }
 }
 function trafficSignal(p,seed){
  const off=['#53282b','#594724','#284c36'],on=['#ff433a','#ffc447','#55e78d'];
  for(const side of [-1,1]){
   const nx=Math.cos(p.yaw)*side,nz=-Math.sin(p.yaw)*side,x=p.x+nx*7.0+Math.sin(p.yaw)*side*2.5,z=p.z+nz*7.0+Math.cos(p.yaw)*side*2.5,g=new T.Group();g.position.set(x,p.y,z);g.rotation.y=p.yaw+(side>0?Math.PI:0);root.add(g);
   cyl(.085,.115,4.8,0,2.4,0,'#69777a',g);box(.48,1.30,.36,0,4.35,0,'#26343a',g);
   const mats=[];for(let j=0;j<3;j++){const m=new T.MeshBasicMaterial({color:off[j]});mats.push(m);mesh(new T.SphereGeometry(.135,10,8),m,0,4.76-j*.40,.20,g);box(.37,.07,.20,0,4.94-j*.40,.22,'#29373d',g)}
   trafficLights.push({mats,off,on,offset:seed*.037+side*9});flattenStatic(g);
  }
 }
 function updateSignals(){
  const seconds=(Date.now()+serverClock)/1000;
  for(const l of trafficLights){const t=((seconds+l.offset)%24+24)%24,lit=t<10?2:t<12?1:0;if(l.active===lit)continue;l.active=lit;l.mats.forEach((m,i)=>m.color.set(i===lit?l.on[i]:l.off[i]));}
 }
 function cityGardens(){
  const pavement=material('#b7b7ac'),frame=material('#34585d'),roof=material('#436770'),glass=new T.MeshStandardMaterial({color:'#8ab1bd',transparent:true,opacity:.38,depthWrite:false,roughness:.24}),flower=material('#bd787d'),green=material('#6b9366'),stone=material('#acada1');
  for(const [x,z,side] of [[-15,432,1],[23,454,-1],[-228,332,1],[226,337,-1]]){
   if((C.nearby(x,z)?.d??0)<10.4)continue;
   const g=new T.Group();g.position.set(x,4,z);g.rotation.y=side>0?0:Math.PI;root.add(g);g.name='villageBusStop';
   box(5.5,.20,2.3,0,.03,0,pavement,g);box(5.25,.17,2.0,0,2.45,0,roof,g);
   for(const dx of [-2.36,2.36]){box(.10,2.4,.10,dx,1.25,-.86,frame,g);box(.10,2.4,.10,dx,1.25,.85,frame,g);box(.05,1.81,1.7,dx,1.15,0,glass,g)}
   box(4.72,1.82,.06,0,1.16,-.87,glass,g);box(4.65,.1,.51,0,.64,-.39,frame,g);
   for(const dx of [-1.9,1.9])box(.12,.57,.35,dx,.34,-.39,frame,g);
   textSign('시청 · 버스정류장',0,2.35,.98,4.9,.42,0,'#fff4da','#35656c',g);
   box(.10,2.8,.10,3.0,1.45,.63,frame,g);textSign('BUS',3,2.52,.67,.76,.44,0,'#fff','#315c74',g);
   cameraBounds.push(new T.Box3(new T.Vector3(x-2.7,4,z-1.1),new T.Vector3(x+2.7,6.6,z+1.1)));flattenStatic(g,true);
  }
  for(const z of [432,454])for(const x of [-37,-28,-19,-10,-1,8,17,26,35,44,53]){
   if((C.nearby(x,z)?.d??0)<10.3||z===432&&Math.abs(x+15)<6||z===454&&Math.abs(x-23)<6)continue;
   box(5.1,.48,3.8,x,3.92,z,stone);box(4.82,.20,3.51,x,4.22,z,green);
   cyl(.13,.17,2.5,x,5.39,z,'#785c42',root,8);
   mesh(new T.IcosahedronGeometry(1.48,0),material('#6c935e'),x,6.76,z).scale.y=.85;
   for(const dx of [-1.7,1.7])for(const dz of [-1.05,1.05])mesh(new T.IcosahedronGeometry(.38,0),flower,x+dx,4.45,z+dz).scale.y=.52;
   if((C.nearby(x+4.4,z)?.d??0)>10.1){box(2.7,.22,2.5,x+4.4,4.05,z,stone);for(const dx of [-.8,0,.8])mesh(new T.IcosahedronGeometry(.47,0),green,x+4.4+dx,4.41,z).scale.y=.68}

  }
 }
 function cityHall(){
  const hallFrom=root.children.length;
  const z=374,stone=material('#ded6c2'),frame=material('#34616c'),glass=lampMat('#56899e','#72bfda',.28),lit=lampMat('#ffe1a0','#ffbc70',1.1);
  box(70,3,61,0,2.5,z,'#b4b5ac');
  // Sweeping glazed civic hall above an older stone portico.
  for(let i=-9;i<=9;i++){
   const x=i*2.9,f=i/9,h=23+6*Math.cos(f*2.7),d=z-8+4*f*f;
   box(2.92,h,14,x,4+h/2,d,glass);
   box(3,.62,15.6,x,4.2+h,d+.5,stone);
   for(const side of [-1,1]){
    box(.13,h,.32,x,4+h/2,d+side*7.13,frame);
    for(let j=3;j<h;j+=3)box(2.92,.13,.22,x,4+j,d+side*7.06,frame);
   }
  }
  box(42,10,14,0,9,z+6,stone);box(43,.8,15,0,14.1,z+6,'#47565b');
  for(let i=-8;i<=8;i++)for(const h of [6.4,10.8])box(1.28,2.68,.18,i*2.35,h,z+13,Math.abs(i)%3?frame:lit);
  for(let i=-2;i<=2;i++)cyl(.43,.55,8,i*3,8,z+15,stone);
  box(15,2.1,4,0,13,z+15,frame);textSign('시청',0,13,z+17.1,7,1.8,0,'#fff1cd','#214458');
  for(let i=0;i<4;i++)box(16,.19,1.2,0,4.52-i*.16,z+16+i,stone);
  for(const side of [-1,1])for(const i of [0,1,2]){
   const x=side*(14+6*i);box(4,.52,6,x,4.2,z+22,stone);
   cyl(.22,.28,2.8,x,5.5,z+22,'#695341');mesh(new T.DodecahedronGeometry(2.35),material('#528459'),x,7.8,z+22);
   glowPool(x,4,z+24);
  }
  addOccluder(hallFrom,new T.Box3(new T.Vector3(-30,4,z-18),new T.Vector3(30,35,z+17)));
 }
 function plazaPaint(l){
  const unit=28,W=l.w*unit,H=l.h*unit;
  const map=texCanvas(W,H,g=>{
   g.translate(W/2,H/2);g.scale(unit,unit);g.fillStyle='#64676a';g.fillRect(-l.w/2,-l.h/2,l.w,l.h);
   const r=seeded(535);
   for(let i=0;i<27000;i++){g.fillStyle=i%2?'#c9c7b719':'#181d2620';g.fillRect(r()*l.w-l.w/2,r()*l.h-l.h/2,.04+r()*.16,.04+r()*.12)}
   for(let i=0;i<34;i++){g.beginPath();g.strokeStyle='#1a202925';g.lineWidth=.19;g.arc(r()*56-28,r()*36-18,3+r()*10,r()*3,3+r()*3);g.stroke()}
   if(l.top)g.scale(1,-1);
   for(const side of [-1,1])for(const z of [3,-9]){
    const start=side<0?-26.5:5.5;
    g.strokeStyle='#f5f4ed';g.lineWidth=.105;g.beginPath();
    for(let i=0;i<=7;i++){g.moveTo(start+i*3,z-2.75);g.lineTo(start+i*3,z+2.75)}
    g.moveTo(start,z+2.75);g.lineTo(start+21,z+2.75);g.stroke();
    for(let i=0;i<7;i++){const x=start+1.5+i*3;
     g.fillStyle='#36393b';g.fillRect(x-.84,z+2.05,1.68,.22);
     g.fillStyle='#efc85a';for(const dx of [-.63,.35])g.fillRect(x+dx,z+2.06,.28,.19);
    }
   }
   for(const x of [-27,-12,12,27])for(const z of [-14,-.5,7]){
    g.fillStyle='#303337';g.fillRect(x-.44,z-.26,.88,.52);
    g.fillStyle='#898984';for(let i=-3;i<=3;i++)g.fillRect(x+i*.11,z-.23,.04,.46)
   }
   for(const x of [-20,-8,8,20])for(const z of [-3,9]){
    g.save();g.translate(x,z);if(z>0)g.rotate(Math.PI);
    g.fillStyle='#f7f5e8';g.fillRect(-1.7,-.19,2.2,.38);g.beginPath();g.moveTo(.18,-.78);g.lineTo(1.88,0);g.lineTo(.18,.78);g.closePath();g.fill();g.restore();
   }
   // Parking bays and directional arrows only; no pedestrian crossing paint.
  });
  map.anisotropy=4;
  mesh(new T.PlaneGeometry(l.w,l.h),new T.MeshStandardMaterial({map,roughness:.93}),l.x,l.y+.091,l.z).rotation.x=-Math.PI/2;
 }
 function garageSign(sp,y,z,f){
  const map=texCanvas(1536,240,(g,w,h)=>{
   g.fillStyle='#0b1a2a';g.fillRect(0,0,w,h);
   g.fillStyle='#f9522a';g.fillRect(0,0,280,h);
   g.save();g.transform(1,0,-.32,1,0,0);g.fillStyle='#fff3dd';
   for(let j=0;j<3;j++)g.fillRect(94+j*59,51,39,138);g.restore();
   g.fillStyle='#fff5df';g.font='italic 900 141px Arial,sans-serif';g.fillText('ERRDAY',336,168);
   g.fillStyle='#54f6e0';g.font='bold 98px Arial,sans-serif';g.fillText('RENTAL',1022,155,455);
   g.fillRect(1022,179,450,6);
  });
  mesh(new T.PlaneGeometry(10.88,1.7),new T.MeshBasicMaterial({map}),sp.x,y+4.04,z+f*1.22).rotation.y=f>0?0:Math.PI;
  const aqua=lampMat('#abfff1','#28ffdb',1.9),red=lampMat('#ff632e','#fe4317',1.6);
  box(11.22,1.87,.45,sp.x,y+4.05,z+f*.96,'#101e2e');
  for(const side of [-1,1]){
   box(11.24,.075,7.9,sp.x,y+4.05+side*.91,z-f*2.7,side>0?aqua:red);
   box(.16,3.1,.16,sp.x+5.4*side,y+1.64,z+f*.3,aqua);
   box(.45,3,.26,sp.x+side*5.08,y+1.56,z+f*.17,'#ef502f');
   glowPool(sp.x+side*3,y,z+f*2);
  }
 }
 function parkingAndShop(){
  const white=material('#e1dcc7'),dark=material('#454c48'),warm=material('#d4c6a0'),windowMat=new T.MeshStandardMaterial({color:'#416777',metalness:.2,roughness:.28}),roof=material('#37464a');
  for(const l of C.lots){
   box(l.w,.22,l.h,l.x,l.y-.035,l.z,roadMat);plazaPaint(l);
   const tx=l.taxi.x-C.OFFSET,tz=l.taxi.z;
   for(const sign of [-1,1])box(.13,.02,5.45,tx+sign*1.5,l.y+.11,tz,warm);
   const garageFrom=root.children.length;
   // Compact Korean motorsport garage: dark steel, glass, timber strip, service window.
   const sp=l.shop,sz=sp.z+(l.top?-5:5),f=l.top?1:-1,front=sz+f*3.43;
   const shell=material('#27383c'),trim=material('#c49d67'),glass=new T.MeshStandardMaterial({color:'#74999d',metalness:.12,roughness:.24}),lit=lampMat('#e6d2a1','#ffd287',1.5);
   box(11,3.7,6.8,sp.x,l.y+1.85,sz,shell);box(11.5,.28,7.35,sp.x,l.y+3.84,sz,roof);
   box(10.7,.10,6.6,sp.x,l.y+3.99,sz,trim);
   box(8.1,2.55,.13,sp.x-1.1,l.y+1.48,front,glass);
   for(const j of [-4.9,-2.9,-.9,1.1,3.1])box(.12,2.8,.17,sp.x+j,l.y+1.48,front+f*.09,dark);
   box(2.05,2.62,.12,sp.x+4.0,l.y+1.48,front+f*.09,material('#4b6263',.3));box(.09,.38,.07,sp.x+3.4,l.y+1.37,front+f*.16,trim);
   box(10.7,.34,1.14,sp.x,l.y+3.14,front+f*.45,trim);box(10.2,.09,.18,sp.x,l.y+2.94,front+f*.80,lit);
   for(let j=0;j<7;j++)box(.10,2.85,.17,sp.x-5.15+j*.11,l.y+1.45,front+f*.085,trim);
   garageSign(sp,l.y,front,f);
   for(let i=0;i<4;i++){
    const xx=sp.x-3.9+i*2;
    box(1.8,.065,.12,xx,l.y+2.42,front+f*.17,lit);
    for(let j=0;j<3;j++){
     const o=box(.055,1.45,.04,xx-.45+j*.24,l.y+1.54,front+f*.12,'#89aaaf');o.rotation.z=-.45;
    }
   }
   textSign('OPEN',sp.x+4,l.y+1.93,front+f*.205,1.38,.55,l.top?0:Math.PI,'#adfff4','#142933');
   box(8.8,.07,1.1,sp.x,l.y+.075,front+f*.6,material('#a0a39a'));
   for(let j=0;j<3;j++){const x=sp.x-4+j*.66;const o=mesh(new T.TorusGeometry(.28,.11,7,14),material('#222c30'),x,l.y+.39,front+f*.8);o.rotation.y=Math.PI/2;}
   groundMark('RENT',sp.x,l.y,front+f*2.8,l.top?Math.PI:0,6,3,'#e3c689',false);
   // Scalloped canvas canopy, illuminated trim and painted stall numbers.
   for(let i=0;i<18;i++){const x=sp.x-5.1+i*.60,cloth=i%2?'#f25630':'#122e3e';box(.601,.09,1.9,x,l.y+2.82,front+f*1.14,cloth).rotation.x=f*.19;box(.60,.23,.06,x,l.y+2.54,front+f*2.05,cloth)}
   addOccluder(garageFrom,new T.Box3(new T.Vector3(sp.x-5.85,l.y-.05,sz-3.8),new T.Vector3(sp.x+5.85,l.y+5.1,sz+3.8)));
   registerBuilding(sp.x,l.y+2.4,front+f*.95,11.3,2.55,2.4,0);
   for(let i=0;i<8;i++){const v=C.parking(l,i);groundMark('P '+String(i+1).padStart(2,'0'),v.x,l.y,v.z+Math.cos(v.yaw)*3.5,v.yaw,2,.85,'#f8e2b0',false)}
   makeMeetup(l);if(l.top)buildSummit(l);
   // low curb at perimeter leaves the approach lane open.
   for(const side of [-1,1])for(const end of [-1,1])box(.42,.29,10,l.x+side*l.w/2,l.y+.13,l.z+end*16,material('#a6a693'))
   for(const zz of [l.z-17,l.z+17]){const x=l.x+(l.course===0?1:-1)*27;cyl(.08,.13,5,x,l.y+2.5,zz,dark);box(.7,.13,.32,x,l.y+4.9,zz,lit);glowPool(x,l.y,zz)}
  }
 }
 const locals=[],pools=[],rankBoards=[];


 let crew=[];
 function dress(item,look){
  const key=JSON.stringify(look);if(item.key===key)return;item.key=key;
  window.makeHuman({object3D:item.g},look).then(h=>{
   if(item.key!==key){h.dispose();return}
   if(item.h){window.HUMANS.delete(item.h);item.h.dispose()}
   item.h=h;h.animInterval=70;h.culled=!active||!item.g.visible;window.HUMANS.add(h);
  });
 }
 function resident(x,y,z,yaw,look,slot,parking=null){
  if(!window.makeHuman)return;
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);
  const item={g,h:null,slot,x,z,yaw,parking};locals.push(item);
  dress(item,crew[slot]||look);
 }
 function makeMeetup(l){
  const k=l.course?-1:1;
  groundMark('BATTLE',l.x+k*14,l.y,l.z+(l.top?6:-6),l.top?0:Math.PI,8,2,'#efd19b',false);
  const looks=[{gender:'m',hair:'m3',style:'basic',top:'#40577c',bottom:'#252c3b'},{gender:'f',hair:'f9',style:'basic',top:'#ca603a',bottom:'#423338'},{gender:'m',hair:'m1',style:'suit',top:'#4f6250',bottom:'#262f30'}];
  for(let j=0;j<3;j++){
   const p=C.parking(l,l.course?3-j:4+j),model=[3,7,11][j],c={...C.vehicle(model,C.models[model].color,p),driving:false};
   const car=V.createCar(c);car.position.set(p.x,p.y+.09,p.z);car.rotation.y=p.yaw;root.add(car);meetCars.push({car,c});
   const look=looks[j],rear=C.parkingRear(p);resident(rear.x,rear.y,rear.z,-k*1.3,typeof humanOpts==='function'?humanOpts(look):look,j,p);
   box(2.3,.16,.23,p.x,p.y+.16,p.z-Math.cos(p.yaw)*2.55,'#d6ba78');
  }
 }
 function glowPool(x,y,z,yaw=0){
  if(!glowPool.mat){
   const t=texCanvas(128,128,(g,w,h)=>{const a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'rgba(255,212,136,.66)');a.addColorStop(.42,'rgba(255,204,117,.30)');a.addColorStop(1,'rgba(255,184,82,0)');g.fillStyle=a;g.fillRect(0,0,w,h)});
   glowPool.mat=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.37,polygonOffset:true,polygonOffsetFactor:-2});
   glowPool.geo=new T.PlaneGeometry(8,13);
  }
  const m=mesh(glowPool.geo,glowPool.mat,x,y+.13,z);m.rotation.order='YXZ';m.rotation.set(-Math.PI/2,yaw,0);
  const front=C.surface(x+Math.sin(yaw)*3,z+Math.cos(yaw)*3),back=C.surface(x-Math.sin(yaw)*3,z-Math.cos(yaw)*3);
  if(front.valid&&back.valid)m.rotation.x-=Math.atan2(front.y-back.y,6);
  pools.push(m);
 }























 function buildSummit(l){
  const k=l.course?-1:1,y=l.y,{cafe,ticker}=C.summit(l),timber=material('#a36d4a'),oak=material('#d3aa79'),dark=material('#213b3b'),milk=material('#f7ecd0'),lit=lampMat('#ffe6a7','#ffc073',1.25);
  for(const [q,f,name] of [[cafe,1,'별다방   ·   COFFEE']]){
   const x=q.x,z=q.z;
   box(7.4,.22,4.5,x,y+.055,z,timber);box(7,2.75,.23,x,y+1.46,z-f*1.53,dark);
   for(const a of [-1,1]){box(.16,2.85,3.4,x+a*3.42,y+1.48,z,timber);box(.13,2.84,.13,x+a*3.32,y+1.49,z+f*1.64,oak)}
   box(7.8,.22,4.5,x,y+3,z,dark);box(7.6,.09,.12,x,y+2.83,z+f*2,lit);
   for(let i=0;i<13;i++){const o=box(.57,.1,1.42,x-3.42+i*.57,y+2.60,z+f*2,i%2?milk:q===cafe?'#996044':'#366958');o.rotation.x=f*.23}
   textSign(name,x,y+3.36,z+f*1.35,6.7,.82,f>0?0:Math.PI,'#ffefd0','#193c3b');
   glowPool(x,y,z+f*3);
  }
  const x=cafe.x,z=cafe.z;registerBuilding(x,y,z,7.7,3.8,4.5,0);
  box(6.65,.83,.6,x,y+.54,z+1.36,timber);box(6.87,.12,.78,x,y+.99,z+1.36,oak);
  for(let j=0;j<19;j++)box(.055,.75,.06,x-3.14+j*.35,y+.56,z+1.68,oak);
  for(let j=0;j<6;j++){const xx=x-2.8+j*.26;cyl(.085,.062,.22,xx,y+1.16,z+1.3,milk);cyl(.09,.09,.035,xx,y+1.28,z+1.3,dark)}
  textSign('커피   /   컵라면',x+2.04,y+1.92,z-1.35,2.3,.85,0,'#ffdda4','#353933');
  const brass=material('#b0773e'),cream=lampMat('#f6d18a','#ffb250',.55);
  for(const dx of [-2.55,0,2.55]){
   cyl(.016,.016,.47,x+dx,y+2.67,z+.68,brass);
   cyl(.09,.24,.18,x+dx,y+2.41,z+.68,brass);
   cyl(.19,.15,.09,x+dx,y+2.29,z+.68,lit);
  }
  for(const h of [1.25,1.82]){
   box(2.28,.07,.5,x-1.95,y+h,z-1.1,oak);
   for(let i=0;i<6;i++){
    const u=x-2.85+i*.36;
    cyl(.13,.13,.3,u,y+h+.19,z-1.09,i%2?cream:timber);
    cyl(.14,.14,.04,u,y+h+.36,z-1.09,brass);
   }
  }
  box(.76,.48,.42,x+2.55,y+1.28,z+1.22,dark);
  box(.65,.32,.025,x+2.55,y+1.32,z+1.44,cream);
  resident(x+2.25,y+.11,z+2.65,-.5,window.ALBA_LOOK);
  const sx=ticker.x,sz=ticker.z;
  // The existing shared donation ranking (not the LED ticker) is relocated here.
  for(const side of [-1,1]){box(.2,3.1,.24,sx+side*2.05,y+1.55,sz-.16,dark);box(.65,.15,.8,sx+side*2.05,y+.14,sz-.16,dark)}
  box(4.8,.16,.95,sx,y+.16,sz,timber);
  if(window.makeRankBoard&&cabs){const board=window.makeRankBoard({id:'raceRankBoard'+l.id,position:[C.OFFSET+sx,y+2.68,sz].join(' '),scale:'1.3 1.3 1'},cabs);rankBoards.push(board);if(window.BOARDS?.rank===false)board.setAttribute('visible',false)}
  glowPool(sx,y,sz+4);

 }
























 function mountains(){
  const trunks=[],broad=[],pine=[],canopy=[],birch=[],rocks=[],r=seeded(237),mobile=compact(),density=mobile?4100:5600;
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
  const leaf=vegetationMat('leaf','#ffffff'),bark=vegetationMat('bark','#785f43');
  flora('trunk',bark,trunks);
  flora('ico',leaf,broad,.93);
  flora('dodeca',leaf,pine);
  flora('pine',leaf,canopy);
  flora('birch',vegetationMat('birch','#d4c9ad'),birch);
  for(const v of trunks)addForestShade(v,Math.max(3,v.sy*.70),.22);
  for(let i=0;i<410;i++){const c=C.courses[i%2],p=C.point(c,25+r()*(c.len-50)),side=i%4<2?1:-1,d=9.5+r()*15,x=p.x+Math.cos(p.yaw)*side*d,z=p.z-Math.sin(p.yaw)*side*d;
   if(!free(x,z))continue;rocks.push({x,y:heightAt(x,z)+.36,z,sx:1+r()*1.7,sy:.45+r()*1.3,sz:1+r()*1.4,yaw:r()*6,color:r()>.5?'#9c9a88':'#b5a68a'});}
  flora('dodeca',leaf,rocks);
  // The playable ridge/trees remain three-dimensional. The skyline beyond
  // the map is a single, original drawn matte texture instead of 3D city meshes.
 }
 function buildHanBackdrop(){
  const path='/race-han-river.webp?v=270102pass11';
  const image=new Image();
  image.onload=()=>{
   const tex=texCanvas(image.naturalWidth,image.naturalHeight,(g,w,h)=>{
    g.drawImage(image,0,0,w,h);g.globalCompositeOperation='destination-in';
    const a=g.createLinearGradient(0,0,0,h*.19);a.addColorStop(0,'rgba(255,255,255,0)');a.addColorStop(1,'#fff');g.fillStyle=a;g.fillRect(0,0,w,h);
   });
   tex.wrapS=T.MirroredRepeatWrapping;tex.repeat.x=2;tex.anisotropy=1;
   // A fixed-direction, camera-centered far matte. The dome never spins with
   // the camera; it moves only to eliminate parallax at infinite distance.
   const mat=new T.MeshBasicMaterial({map:tex,side:T.BackSide,transparent:true,depthWrite:false,fog:false,toneMapped:false});
   const geometry=new T.SphereGeometry(1240,64,22,0,Math.PI*2,1.36,Math.PI-1.36),uv=geometry.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setY(i,Math.max(0,1-(1-uv.getY(i))*(Math.PI-1.36)/.98));
   hanBackdrop=mesh(geometry,mat);hanBackdrop.name='hanRiverMatte';
   hanBackdrop.renderOrder=-80;hanBackdrop.frustumCulled=false;
   const eye=typeof cam!=='undefined'?cam.object3D.position:scene.camera.position;hanBackdrop.position.set(eye.x-C.OFFSET,eye.y,eye.z);
   tintHanBackdrop();
  };image.src=path;
 }
 function tintHanBackdrop(){if(hanBackdrop)hanBackdrop.material.color.set(timeMode==='night'?'#354965':timeMode==='sunset'?'#dcb3a0':'#ffffff');}
 function flattenStatic(g,keep=false){
  g.updateMatrix();for(const o of g.children.slice()){o.updateMatrix();o.matrix.premultiply(g.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);root.add(o);}
  if(!keep)root.remove(g);
 }
 function buildHanok(site,i){
  const {x,z}=site,y=4,w=10,d=7.4,h=2.4,stone=material('#b2a79a'),wood=material('#735040'),cream=material('#e3d1ad'),tile=material('#414c53'),jade=material('#708779');
  const a=i%3===0?Math.PI/2:0,g=new T.Group();g.position.set(x,y,z);g.rotation.y=a;root.add(g);registerBuilding(x,y,z,w+1,4.9,d+1,a);
  // A small walled hanok garden with gravel court, stepping-stone path and flowering trees.
  const earth=material('#c8b99b'),wall=material('#b4a58c'),low=material('#839174'),pink=material('#dca8a6');
  const ground=Math.min(...[-7,0,7].flatMap(u=>[-7,0,7].map(v=>heightAt(x+u,z+v))));const foundation=Math.max(.82,y+.03-ground+.18);
  box(14.4,foundation,14.1,0,.03-foundation/2,0,earth,g);
  for(const side of [-1,1]){box(.30,.68,13.2,side*6.9,.34,0,wall,g);box(.39,.12,13.2,side*6.9,.76,0,tile,g);box(5.15,.68,.30,side*4.25,.34,6.7,wall,g);box(5.15,.12,.39,side*4.25,.76,6.7,tile,g);}
  box(13.8,.68,.30,0,.34,-6.65,wall,g);box(13.9,.12,.40,0,.76,-6.65,tile,g);
  for(const v of [4.6,5.35,6.1])box(1.65,.08,.54,0,.09,v,stone,g);
  for(const side of [-1,1]){
   box(3.4,.14,2.5,side*4.55,.07,5.25,low,g);
   if(i%3===0||side>0){cyl(.10,.14,1.75,side*4.75,.9,5.2,wood,g,7);mesh(new T.IcosahedronGeometry(1.18,0),i%2?pink:material('#759a65'),side*4.75,2.20,5.2,g);}
  }
  box(w+1,.27,d+.8,0,.11,0,stone,g);box(w,h,d,0,h*.5+.24,0,cream,g);
  for(const side of [-1,1])for(const u of [-4,-2,0,2,4]){box(.17,h,.17,u,h*.5+.24,side*d*.5,wood,g);if(u!==4){box(1.42,1.32,.045,u+1,h*.51+.3,side*(d*.5+.025),jade,g);box(.06,1.3,.06,u+1,h*.51+.3,side*(d*.5+.065),wood,g);}}
  for(const side of [-1,1]){box(w,.14,.20,0,2.66,side*d*.50,wood,g);box(.17,2.55,.17,side*w*.5,1.5,0,wood,g);}
  const v=[],ix=[],nu=22,nv=8;for(const side of [-1,1]){
   const off=v.length/3;for(let a=0;a<=nu;a++)for(let b=0;b<=nv;b++){
    const u=a/nu,t=b/nv;v.push((u-.5)*(w+1.6),2.58+1.79*(1-t)**1.7+.32*Math.abs(2*u-1)**5*t*t+(a%2?.034:0),side*t*(d*.5+.75));
    if(a&&b){const n=off+a*(nv+1)+b;ix.push(n-nv-2,n-nv-1,n,n-nv-2,n,n-1);}
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();const m=tile.clone();m.side=T.DoubleSide;mesh(geo,m,0,0,0,g);
  box(w+1,.14,.20,0,4.39,0,tile,g);
  for(const side of [-1,1])for(let j=0;j<8;j++){const u=-4.6+j*1.3;box(.15,.22,.46,u,2.55,side*(d*.5+.73),wood,g)}
  for(const u of [-4,4]){const plantX=x+Math.cos(a)*u+Math.sin(a)*-4.7,plantZ=z-Math.sin(a)*u+Math.cos(a)*-4.7;box(.7,.25,.7,u,.12,-4.65,stone,g);mesh(new T.IcosahedronGeometry(.68,0),material(i%2?'#cd99a1':'#6f9462'),u,.75,-4.65,g);}
  for(const t of [-1,1])box(2.2,.12,.8,0,.12,d*.5+t*.40,stone,g);
  flattenStatic(g);
 }
 function landmarks(){
  // Namsan summit: tapered white/green shaft, cylindrical observation decks and red/white antenna.
  const l=C.courses[0].lots[1],x=l.x-47,z=l.z-6,y=l.y;
  const base=material('#d1cec0'),green=lampMat('#80a98d','#6ddcb0',1.9),dark=material('#344e54'),cream=material('#eae6d5'),red=material('#b13b38');
  box(23,4,15,x,y+2,z,base);box(19,2,13,x,y+5,z,material('#5e7778'));cyl(2.8,3.3,46,x,y+29,z,cream,root,32);
  cyl(3.2,3.25,11,x,y+38,z,green,root,32);cyl(9,5.7,5,x,y+53,z,dark,root,36);
  cyl(9.1,9.1,9,x,y+58,z,material('#293e42'),root,40);for(let i=0;i<4;i++)cyl(9.35,9.35,.6,x,y+54.8+i*2.35,z,[cream,dark,cream,green][i],root,40);
  for(let i=0;i<36;i++){const a=i/36*Math.PI*2;const o=box(.16,4.8,.11,x+Math.cos(a)*9.12,y+58,z+Math.sin(a)*9.12,material('#96b1b5'));o.rotation.y=-a;}
  cyl(6.5,7.8,4,x,y+64,z,base,root,24);cyl(1.25,2.2,28,x,y+80,z,red,root,12);
  for(let i=0;i<7;i++)cyl(1.45-i*.12,1.5-i*.12,2.1,x,y+70+i*3.55,z,i%2?red:cream,root,10);
  cyl(.13,.4,9,x,y+98,z,red,root,8);const beacon=lampMat('#ff493b','#ff473b',3);mesh(new T.SphereGeometry(.5,10,6),beacon,x,y+102,z);
  const towerWindow=lampMat('#bac9bd','#addbd8',2.6);cyl(9.22,9.22,.7,x,y+60,z,towerWindow,root,40);cyl(9.28,9.28,.45,x,y+55.1,z,towerWindow,root,40);cyl(3.35,3.35,.40,x,y+45,z,green,root,32);
  // Bukak: octagonal two-level traditional pavilion with layered dark tile roofs.
  const b=C.courses[1].lots[1],bx=b.x+47,bz=b.z-7,by=b.y;
  const pillar=material('#85443b'),jade=material('#5c8d76'),tile=material('#465459'),plaster=material('#d8d2b4'),glass=material('#738e8d'),stone=material('#aaa48f');
  cyl(12,13,.85,bx,by+.4,bz,stone,root,8);cyl(8.5,8.5,3.5,bx,by+2.25,bz,pillar,root,8);cyl(10.2,10.2,.45,bx,by+4.2,bz,jade,root,8);
  cyl(7.5,7.5,3.5,bx,by+6.15,bz,glass,root,8);
  for(let i=0;i<8;i++){let a=(i+.5)/8*2*Math.PI,cx=bx+Math.sin(a)*8.3,cz=bz+Math.cos(a)*8.3;cyl(.28,.3,7.5,cx,by+4,cz,pillar,root,8);cyl(.41,.41,.4,cx,by+7.35,cz,jade,root,8);
   const a2=a+Math.PI/4,ax=bx+Math.sin(a)*10,az=bz+Math.cos(a)*10,dx=bx+Math.sin(a2)*10,dz=bz+Math.cos(a2)*10;lineBox({x:ax,y:by+5.05,z:az},{x:dx,y:by+5.05,z:dz},.18,.22,pillar);for(let j=0;j<9;j++){box(.12,.9,.12,ax+(dx-ax)*j/9,by+4.7,az+(dz-az)*j/9,jade)}}
  // Eight curved tile fields with upswept corners, ridge caps and painted soffits.
  const verts=[],ix=[],colors=[];
  for(let side=0;side<8;side++){
   const a=(side+.5)*Math.PI/4,b=a+Math.PI/4;
   for(let i=0;i<=48;i++)for(let j=0;j<=12;j++){
    const u=i/48,t=j/12,r=.42+11.7*t,edge=Math.abs(2*u-1)**3;
    const X=bx+r*C.clamp(Math.sin(a)*(1-u)+Math.sin(b)*u,-1,1),Z=bz+r*(Math.cos(a)*(1-u)+Math.cos(b)*u);
    const Y=by+8.35+4.95*(1-t)**2.4+1.1*edge*t*t+(i%2?.016:.095)+(i===0||i===48?.23:0);
    const n=verts.length/3;verts.push(X,Y,Z);colors.push(...new T.Color(i%2?'#313648':'#69738a').toArray());
    if(i&&j)ix.push(n-14,n-13,n,n-14,n,n-1);
    if(j===12&&i%2===0)box(.17,.34,.17,X,Y-.19,Z,i%4?jade:pillar);
   }
  }
  const roofGeo=new T.BufferGeometry();roofGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));roofGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));roofGeo.setIndex(ix);roofGeo.computeVertexNormals();
  mesh(roofGeo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.67}));
  cyl(10.8,9,.58,bx,by+8,bz,jade,root,8);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,dx=Math.sin(a),dz=Math.cos(a);
   for(const [Y,D] of [[2.36,8.22],[6.2,7.65]]){
    const part=(u,v,w,h,m)=>{const o=box(w,h,.15,bx+D*dx+u*dz,by+Y+v,bz+D*dz-u*dx,m);o.rotation.y=a};
    for(const u of [-2,0,2])part(u,.06,1.86,2.68,glass);
    for(const u of [-3,-1,1,3])part(u,0,.16,3.22,pillar);
    for(const v of [-1.44,1.42])part(0,v,6.36,.19,jade);
   }
   for(let k=-3;k<=3;k++){
    const o=box(.25,.26,.94,bx+dx*9.82+k*dz,by+7.99,bz+dz*9.82-k*dx,k%2?pillar:jade);o.rotation.y=a;
   }
  }
  cyl(.09,.68,2.5,bx,by+14,bz,tile);
  for(let i=0;i<3;i++)mesh(new T.SphereGeometry(.67-i*.16,12,8),tile,bx,by+13.1+i*.62,bz);
  for(let i=0;i<26;i++){
   const a=i*.22+.42,X=bx+Math.sin(a)*13,Z=bz+Math.cos(a)*13;
   mesh(new T.IcosahedronGeometry(1.34,0),material(i%5?'#537848':'#a8503b'),X,by+.69,Z);
   if(i%5===1){cyl(.14,.24,4,X,by+2,Z,'#725344');for(let j=0;j<3;j++)mesh(new T.DodecahedronGeometry(2.4-j*.36),material('#265741'),X+j*.38,by+3+j*.87,Z).scale.y=.42}
  }

  const pavilionLamp=lampMat('#f9d39d','#ffc46f',2.7);for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;box(.46,.88,.46,bx+Math.sin(a)*8.7,by+7.45,bz+Math.cos(a)*8.7,pavilionLamp)}
  const eave=lampMat('#ffce87','#ffb761',.85);
  for(let j=0;j<32;j++){const a=j*Math.PI/16;



   const ox=x+Math.sin(a)*9.26,oz=z+Math.cos(a)*9.26;
   box(.13,7.85,.13,ox,y+58,oz,cream);
   if(j%4===0)box(.23,4,.23,x+Math.sin(a)*3.36,y+38,z+Math.cos(a)*3.36,towerWindow);
  }
  for(const h of [27,33,49,63])mesh(new T.TorusGeometry(h===63?8:3.31,.13,6,40),towerWindow,x,y+h,z).rotation.x=Math.PI/2;
  const towerLight=new T.PointLight('#b1e8d5',0,68,1.4),pavilionLight=new T.PointLight('#ffc88a',0,35,1.5);towerLight.position.set(x,y+49,z);pavilionLight.position.set(bx,by+8,bz);root.add(towerLight,pavilionLight);landmarkLights.push([towerLight,26],[pavilionLight,18]);for(let i=0;i<5;i++)box(7,.20,1.3,bx,by+.14+i*.19,bz+10.9-i*.65,stone);
 }
 function addOccluder(from,bounds){
  const group=new T.Group();const parts=root.children.slice(from);root.add(group);for(const part of parts)group.add(part);
  occlusionGroups.push({group,bounds});cameraBounds.push(bounds);return group;
 }
 function registerBuilding(x,y,z,w,h,d,yaw=0){
  const a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw)),rx=(a*w+b*d)*.5,rz=(b*w+a*d)*.5;
  cameraBounds.push(new T.Box3(new T.Vector3(x-rx,y,z-rz),new T.Vector3(x+rx,y+h,z+rz)));
 }
 function cameraOcclusion(p,eye,aimY){
  // Match the nightclub's collision zoom: shorten the boom before the wall.
  // Never change a building's visibility.
  cameraRay.origin.set(p.x-C.OFFSET,aimY,p.z);occlusionAim.set(eye.x-C.OFFSET,eye.y,eye.z);
  const len=cameraRay.origin.distanceTo(occlusionAim),safe=C.cameraDistance(cameraRay.origin,occlusionAim,cameraBounds);
  if(safe<len&&len>1e-6){occlusionPoint.copy(cameraRay.origin).lerp(occlusionAim,safe/len);eye.set(occlusionPoint.x+C.OFFSET,occlusionPoint.y,occlusionPoint.z);}
 }
 function updateOrbit(speed,now,dt,preset){
  if(Math.abs(C.angle(camYaw,lastOrbitYaw))>.002||Math.abs(camPitch-lastOrbitPitch)>.002)orbitAt=now;
  if(speed<1.0){orbitMoving=false;}
  else{
   if(!orbitMoving){orbitAt=now;orbitMoving=true}
   if(now-orbitAt>=2000){const k=1-Math.exp(-dt*7);camYaw+=C.angle(0,camYaw)*k;camPitch+=(preset.pitch-camPitch)*k;
    if(Math.abs(C.angle(camYaw,0))<.003)camYaw=0;if(Math.abs(camPitch-preset.pitch)<.003)camPitch=preset.pitch;}
  }
  lastOrbitYaw=camYaw;lastOrbitPitch=camPitch;
 }
 function batchLampPools(){
  const batches=new Map();for(const o of pools){o.updateMatrix();const cell=Math.floor(o.position.x/150)+':'+Math.floor(o.position.z/150);if(!batches.has(cell))batches.set(cell,[]);batches.get(cell).push(o);}
  pools.length=0;
  for(const a of batches.values()){
   if(a.length===1){pools.push(a[0]);continue;}
   const m=new T.InstancedMesh(glowPool.geo,glowPool.mat,a.length);
   a.forEach((o,i)=>{m.setMatrixAt(i,o.matrix);root.remove(o);});m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();root.add(m);pools.push(m);
  }
 }
 function batchRoadStrips(){
  const groups=new Map(),center=new T.Vector3();
  for(const o of root.children)if(o.userData.roadStrip){
   o.geometry.computeBoundingBox();o.geometry.boundingBox.getCenter(center);
   const k=o.material.uuid+':'+Math.floor(center.x/180)+':'+Math.floor(center.z/180)+':'+Object.keys(o.geometry.attributes).sort();
   if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o);
  }
  for(const a of groups.values())if(a.length>1){
   const names=Object.keys(a[0].geometry.attributes),arrays=Object.fromEntries(names.map(n=>[n,[]])),indices=[];let base=0;
   for(const o of a){const g=o.geometry;for(const n of names)for(const v of g.attributes[n].array)arrays[n].push(v);for(const i of g.index.array)indices.push(i+base);base+=g.attributes.position.count;root.remove(o);g.dispose();}
   const geo=new T.BufferGeometry();for(const n of names)geo.setAttribute(n,new T.Float32BufferAttribute(arrays[n],a[0].geometry.attributes[n].itemSize));geo.setIndex(indices);geo.computeBoundingSphere();const m=mesh(geo,a[0].material);m.userData.roadStrip=true;
  }
 }
 function batchScenery(){
  // Batch static props by shared material in each spatial/occlusion group.
  // Box dimensions are affine scales of one unit cube, so different sized
  // windows, bollards, signs and facades no longer need separate draw calls.
  for(const parent of [root,...occlusionGroups.map(o=>o.group)]){
   const groups=new Map();
   for(const o of parent.children.slice()){
    if(o.isInstancedMesh||!o.isMesh||!['BoxGeometry','CylinderGeometry'].includes(o.geometry.type)||Array.isArray(o.material)||o.material.map||o.material.transparent)continue;
    const p=o.geometry.parameters,box=o.geometry.type==='BoxGeometry';
    if(box&&(p.widthSegments!==1||p.heightSegments!==1||p.depthSegments!==1))continue;
    const shape=box?'box':'cylinder:'+JSON.stringify(p),size=o.position.z>180?230:160,cell=parent===root?Math.floor(o.position.x/size)+':'+Math.floor(o.position.z/size):'local';
    const key=shape+':'+o.material.uuid+':'+cell;
    if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
   }
   const scale=new T.Matrix4();
   for(const a of groups.values()){
    if(a.length<3)continue;
    const isBox=a[0].geometry.type==='BoxGeometry',m=new T.InstancedMesh(isBox?boxGeo(1,1,1):a[0].geometry,a[0].material,a.length);
    a.forEach((o,i)=>{o.updateMatrix();if(isBox){const p=o.geometry.parameters;scale.makeScale(p.width,p.height,p.depth);m.setMatrixAt(i,o.matrix.clone().multiply(scale))}else m.setMatrixAt(i,o.matrix);parent.remove(o)});
    m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere?.();parent.add(m);
   }
  }
 }
 function makeWorld(){
  root=new T.Group();root.name='errdayMountainRace';root.position.x=C.OFFSET;scene.object3D.add(root);
  hemi=new T.HemisphereLight('#f8f4e6','#a1b49a',1.78);root.add(hemi);
  sun=new T.DirectionalLight('#fff1d5',1.85);sun.position.set(-80,110,65);root.add(sun,sun.target);
  sun.castShadow=false;
  roads();parkingAndShop();mountains();grove();flushFoliage();terrain();shadeSeeds.length=0;landmarks();details();cityHall();cityGardens();buildLifts();batchRoadStrips();batchLampPools();batchScenery();
  root.traverse(o=>{if(o.isMesh){o.receiveShadow=false;o.castShadow=false}});
  buildSharedSky();buildHanBackdrop();fx=V.createEffects(root,{mobile:compact()});for(const side of [-1,1]){
   const lamp=new T.SpotLight('#fff2d2',0,24,.285,1,2),target=new T.Object3D();
   root.add(lamp,target);lamp.target=target;beams.push({lamp,target,side});
  }
 }
 // Share the nightclub/beach sky dome, star atlas and lunar texture instead of a second palette.
 function buildSharedSky(){
  const src=document.getElementById('nightStreet')?.object3D;
  if(!src||!window.NightStreet?.domeTime)return;
  const dome=src.children.find(o=>o.renderOrder===-100);
  if(!dome)return;
  sharedSky=new T.Group();sharedSky.name='shared-night-street-sky';sharedSky.scale.setScalar(6.8);
  root.add(sharedSky);
  for(const obj of src.children)if(obj.isSprite||obj.isPoints||obj===dome){
   const copy=obj.clone();copy.position.sub(dome.position);copy.frustumCulled=false;sharedSky.add(copy);
   if(obj===dome)window.NightStreet.domeTime(copy);
  }
 }
 const skyPresets={
  day:{bg:'#b5d1e0',fog:'#b5d1e0',sky:'#eaf4ff',ground:'#a0af91',ambient:1.63,sun:'#fff2d5',intensity:2.1,night:false},
  sunset:{bg:'#c58f7a',fog:'#b89a8d',sky:'#eab7a9',ground:'#787171',ambient:.91,sun:'#ffb779',intensity:1.35,night:true},
  night:{bg:'#182c47',fog:'#28364b',sky:'#879bc6',ground:'#354553',ambient:.72,sun:'#a7b8e6',intensity:.36,night:true}
 };
 function updateTime(force=false){
  const mode=typeof worldTime==='string'&&skyPresets[worldTime]?worldTime:'day';if(!force&&mode===timeMode)return;timeMode=mode;
  const d=skyPresets[mode];night=d.night;if(!root||!active)return;
  // The dome is the same shader and moon as the original venues; common fog colors
  // are applied to a race-specific density so the distant mountains remain legible.
  scene.object3D.background=new T.Color(sharedSky?'#000000':d.bg);
  if(!skyFog)skyFog=new T.FogExp2('#172031',.00115);
  scene.object3D.fog=skyFog;
  if(window.NightStreet?.fogTime){window.NightStreet.setIndoor(false);window.NightStreet.fogTime(skyFog)}
  else skyFog.color.set(d.fog);
  hemi.color.set(d.sky);hemi.groundColor.set(d.ground);hemi.intensity=d.ambient;sun.color.set(d.sun);sun.intensity=d.intensity;sun.position.set(-75,mode==='sunset'?44:108,58);
  tintHanBackdrop();for(const lamp of pools)lamp.visible=night;
  for(const e of litMats)e.m.emissiveIntensity=night?e.power:.025;
  for(const [light,intensity] of landmarkLights)light.intensity=night?intensity:0;
  for(const {car,c} of meetCars)V.animateCar(car,c,1,0,false,night);
 }
 function clearGuide(){if(!courseGuide)return;courseGuide.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});courseGuide.removeFromParent();courseGuide=null;guideKey='';}
 function showGuide(r){
  const key=r&&r.phase!=='done'?r.key:'';if(key===guideKey)return;clearGuide();if(!key)return;guideKey=key;
  const c=C.courseBy(r.course),g=new T.Group();root.add(g);courseGuide=g;
  strip(c.samples,-.23,.23,.135,new T.MeshBasicMaterial({color:'#77f3c5',transparent:true,opacity:.79,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),g);
  const points=[],geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-1.15,0,-.9,0,0,.65,1.15,0,-.9, .60,0,-.9,0,0,-.05,-.60,0,-.9],3));geo.setIndex([0,1,2,3,4,5]);geo.computeVertexNormals();
  for(let s=12;s<c.len-7;s+=24){const p=C.directed(c,s,r.reverse);points.push({x:p.x,y:p.y+.17,z:p.z,yaw:p.yaw,sx:1.1,sy:1,sz:1.8})}
  instanced(geo,new T.MeshBasicMaterial({color:'#9cfde2',side:T.DoubleSide,transparent:true,opacity:.95,depthWrite:false}),points,g);
 }
 function carModel(c){const H=V.createCar(c,{tag:true});root.add(H);return H}
 function disposeCar(obj){

  V.disposeCar(obj)
 }
 // Gesture-unlocked motor and road mix. The music slider leaves driving effects at their own level.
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
    if(type==='engine'){
     // Rounded, uneven combustion pulses: all harmonics follow the same crank pitch.
     src.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0,0,.20,-.10,.04,-.05,.02,0]),new Float32Array([0,1,.42,.23,.16,.085,.052,.025])));
    }else if(type)src.type=type;else{src.buffer=buf;src.loop=true}
    filter.type=type?'lowpass':'bandpass';filter.frequency.value=f;filter.Q.value=q;gain.gain.value=0;
    src.connect(filter).connect(gain).connect(master);src.start();
    return (vol,pitch,tone=f)=>{gain.gain.setTargetAtTime(vol,ctx.currentTime,.045);if(type)src.frequency.setTargetAtTime(pitch,ctx.currentTime,.035);filter.frequency.setTargetAtTime(tone,ctx.currentTime,.04)}
   }
   // Build on the earlier bass/motor/harmonic mix. No unrelated pitched whine:
   // the upper partials remain integer multiples of the engine firing frequency.
   const bass=voice('triangle',310,.55),motor=voice('engine',1100,.56),harmonic=voice('sine',1400,.5),exhaust=voice('sine',1600,.55);
   const wind=voice(null,290,.7),skid=voice(null,1000,1.5),rubber=voice(null,520,1.1),rail=voice(null,940,1.4);
   let gear=0,last=-1,lastTime=0,rpm=900,load=0,clutch=0,lastModel=-1;
   audioBus={ctx,master,update(car,i){
    const now=ctx.currentTime,sp=car.speed||0,dt=C.clamp(now-lastTime,.001,.1);lastTime=now;
    const m=C.models[car.model]||C.models[0],voice=C.engineVoices[m.engine]||C.engineVoices.medium;
    if(lastModel!==car.model){lastModel=car.model;gear=0;rpm=voice.idle;load=0;clutch=0;}
    const diesel=m.engine==='diesel',electric=m.engine==='electric',speedScale=(m.audioKmh||m.maxKmh)/198,gearSpeed=Math.max(.58,speedScale);
    const forward=(car.vx||0)*Math.sin(car.yaw)+(car.vz||0)*Math.cos(car.yaw);
    const throttleInput=i.gas&&forward*i.gas>=-.3?Math.abs(i.gas):0;
    load+=(throttleInput-load)*(1-Math.exp(-dt*8));
    if(electric){gear=0;clutch=0;}else if(i.gas<0&&forward<.3)gear=0;
    else if(sp>(12+gear*8)*gearSpeed&&gear<5){gear++;clutch=.17}else if(gear&&sp<(1+gear*8)*gearSpeed){gear--;clutch=.10}
    clutch=Math.max(0,clutch-dt);
    const target=voice.idle+Math.min(voice.range,sp*(voice.range/6400)*440/Math.max(.55,speedScale)/(1+gear*.69))+load*(diesel?180:330);
    rpm+=(target-rpm)*(1-Math.exp(-dt*(clutch?15:diesel?5.5:7)));
    const hz=rpm*voice.pitch/30,throttle=load*(1-(clutch>0?.4:0));
    const volumeLevel=.83;
    master.gain.setTargetAtTime(document.hidden||typeof muted!=='undefined'&&muted?0:volumeLevel*.66,now,.04);
    bass(voice.bass+throttle*(electric?.008:.045),hz*(diesel?1:.5),310*voice.filter);
    motor(voice.motor+throttle*(electric?.02:.075),hz,Math.min(1550*voice.filter,(490+hz*3.5+throttle*290)*voice.filter));
    harmonic(voice.upper+throttle*voice.upper*.9,hz*2,1400*voice.filter);
    exhaust(voice.exhaust+throttle*voice.exhaust*1.5,hz*(diesel?4:3),1600*voice.filter);
    wind(Math.min(.026,sp*.00065),0,240+sp*4);
    const slip=C.clamp(((car.slip||0)-2)/7+(i.brake?sp*.06:0),0,1);
    skid(slip*.085,0,Math.max(780,1200-sp*5));rubber(slip*.055,0,500+sp*4);
    rail(Math.min(.083,(car.scrape||0)*.0035),0,950);
    if(car.impact>2&&now-last>.26){
     last=now;const src=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();src.buffer=buf;
     f.frequency.setValueAtTime(1350,now);f.frequency.exponentialRampToValueAtTime(190,now+.16);
     g.gain.setValueAtTime(Math.min(.36,car.impact*.036),now);g.gain.exponentialRampToValueAtTime(.001,now+.28);
     src.connect(f).connect(g).connect(master);src.start();src.stop(now+.3)
    }
   }};
   ctx.resume().catch(()=>{});
  }catch(e){console.warn('Race audio unavailable',e)}
 }
 function silenceMotor(){if(audioBus)audioBus.master.gain.setTargetAtTime(0,audioBus.ctx.currentTime,.025)}
 function releaseMotor(){if(audioBus){audioBus.ctx.close().catch(()=>{});audioBus=null}}
 function grove(){
  const shrub=[],crowns=[],trunks=[],thickets=[],r=seeded(907),pal=['#3e704b','#4d804b','#64884c','#567a42','#779253','#a47947'];
  const free=(x,z,d=7.1)=>!C.lotAt(x,z,-3)&&!C.stopAt(x,z,-3)&&(C.nearby(x,z)?.d??100)>d;
  const clumps=new Set(),pick=()=>pal[Math.floor(r()*pal.length)];
  function plant(x,z,scale=1){
   if(!free(x,z))return;const key=Math.round(x/2.2)+':'+Math.round(z/2.2);if(clumps.has(key))return;clumps.add(key);
   const y=heightAt(x,z),b=(.65+r()*.65)*scale,col=pick();
   if(r()<.70){shrub.push({x,y:y+b*.42,z,sx:b*1.35,sy:b*.70,sz:b*1.18,color:col,yaw:r()*6});if(r()<.45)shrub.push({x:x+b*.55,y:y+b*.28,z:z-b*.34,sx:b*.70,sy:b*.53,sz:b*.8,color:pick()})}
   else{const h=(3.4+r()*3.8)*scale,w=(1.2+r())*scale;
    trunks.push({x,y:y+h*.32,z,sx:.16*scale,sy:h*.68,sz:.16*scale});
    crowns.push({x,y:y+h*.74,z,sx:w*1.18,sy:h*.32,sz:w,color:col,yaw:r()*6});
    crowns.push({x:x+w*.35,y:y+h*.88,z:z-w*.23,sx:w*.76,sy:h*.24,sz:w*.74,color:pick(),yaw:r()*6});
   }
  }
  for(const c of C.courses.filter(c=>c.id<2))for(let d=25;d<c.len-25;d+=2.25){
   const p=C.point(c,d),sign=r()<.5?-1:1;
   for(const side of [sign,-sign]){
    const k=side*(7.6+r()*3.4),x=p.x+k*Math.cos(p.yaw),z=p.z-k*Math.sin(p.yaw);
    plant(x,z,1.0+r()*.48);
    // Irregular denser stands set back up the bank; avoid the opposing hairpin.
    if(r()<.65){const k2=side*(13+r()*12);plant(p.x+k2*Math.cos(p.yaw),p.z-k2*Math.sin(p.yaw),1.15+r()*.5)}
   }
  }
  // Cheap clustered canopy masses give distant hills a continuous mixed forest,
  // rather than scattered isolated trees. No separate animated parts/lights.
  for(let i=0;i<(compact()?1900:2600);i++){
   const x=-480+r()*960,z=-800+r()*825,n=C.nearby(x,z),y=heightAt(x,z);
   if((n&&n.d<17)||!free(x,z,17)||C.lots.some(l=>Math.abs(l.x-x)<l.w*.5+12&&Math.abs(l.z-z)<l.h*.5+12))continue;
   if(C.lots.some(l=>l.top&&Math.hypot(x-l.x-(l.course?47:-47),z-l.z+7)<22))continue;
   const field=.65+.27*Math.sin(x*.027+z*.019)*Math.cos(z*.035-x*.014);if(r()>field)continue;
   const w=3.1+r()*3.8,h=2.5+r()*4.6;
   thickets.push({x,y:y+h*.48,z,sx:w,sy:h*.62,sz:w*(.72+r()*.34),color:pick(),yaw:r()*6});
   if(r()<.30)thickets.push({x:x+w*.45,y:y+h*.50,z:z-w*.35,sx:w*.66,sy:h*.54,sz:w*.70,color:pick(),yaw:r()*6});
  }
  // Low, planted summits without a constructed observation deck.
  for(const l of C.lots.filter(l=>l.top))for(let i=0;i<65;i++){
   const a=r()*Math.PI*2,x=l.x+Math.cos(a)*(37+r()*12),z=l.z+Math.sin(a)*(31+r()*13);
   if(Math.hypot(x-l.x-(l.course?47:-47),z-l.z+7)>18)plant(x,z,.85+r()*.5);
  }
  const mat=vegetationMat('leaf','#fff');
  flora('ico',mat,crowns);flora('ico',mat,thickets);flora('dodeca',mat,shrub);flora('box',vegetationMat('groveBark','#684e38'),trunks);
  for(const v of [...crowns,...thickets,...shrub])addForestShade(v,Math.max(2.8,v.sx*1.35),.19);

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
 const guests=new Map();
 function showCars(dt){
  for(const [id,item] of guests)if(!serverCars.get(id)?.approach){item.g.visible=false;if(item.h)item.h.culled=true}
  for(const c of serverCars.values())if(c.approach){
   let item=guests.get(c.id);
   if(!item){
    const g=new T.Group();root.add(g);item={g,h:null};guests.set(c.id,item);
    dress(item,crew[guests.size%3]||window.ALBA_LOOK);
   }
   const u=c.approach,walk=u<1,side=(Number(c.id.slice(-1))%2?1:-1),p=C.parkingRear(c,side*(1-u)*2.0);
   item.g.position.set(p.x,p.y,p.z);item.g.rotation.y=walk?Math.PI/2*side:c.yaw;
   item.g.visible=Math.hypot(rig.object3D.position.x-C.OFFSET-p.x,rig.object3D.position.z-p.z)<105;
   if(item.h){item.h.culled=!item.g.visible;if(item.walk!==walk){item.walk=walk;item.h.play(walk?'Walk_Loop':'Idle_Loop')}}

  }
  for(const [id,m] of visuals)if(!serverCars.has(id)){disposeCar(m);visuals.delete(id);}
  for(const item of locals){
   const {g,h,slot,x,z,parking}=item;if(slot===undefined||!h||!g.visible||!parking)continue;
   const phase=((Date.now()+serverClock)/1000+slot*5+Math.abs(x)%3)%15;
   const u=Math.min(1,phase/4)-C.clamp((phase-8)/4,0,1),walk=phase<4||phase>=8&&phase<12;
   const rear=C.parkingRear(parking,(u-.5)*2.2);
   g.position.set(rear.x,rear.y,rear.z);
   const a=walk?(phase<4?Math.PI*.5:-Math.PI*.5)*-Math.cos(parking.yaw):item.yaw;
   g.rotation.y+=C.angle(a,g.rotation.y)*Math.min(1,dt*9);
   if(item.walk!==walk){item.walk=walk;h.play(walk?'Walk_Loop':'Idle_Loop')}

  }
  const fxCars=new Map();
  for(const [id,state] of serverCars){
   let m=visuals.get(id);const local=id===sock?.id&&own&&driving,c=local?own:state;
   const distance=Math.hypot(c.x-rig.object3D.position.x+C.OFFSET,c.z-rig.object3D.position.z),visible=local||distance<(m?.visible?265:225);
   if(!visible){if(m)m.visible=false;continue}
   if(!m||m.userData.model!==state.model||m.userData.color!==state.color||m.userData.wheelColor!==(state.wheelColor||C.defaultWheel(state.model))){if(m)disposeCar(m);m=carModel(state);visuals.set(id,m);m.position.set(state.x,state.y+.078,state.z);m.rotation.y=state.yaw;}
   const k=local?1:1-Math.exp(-dt*10);if(!m.visible){m.visible=true;m.position.set(c.x,c.y+.078,c.z);m.rotation.y=c.yaw;}
   m.position.x+=(c.x-m.position.x)*k;m.position.z+=(c.z-m.position.z)*k;m.position.y+=(c.y+.078-m.position.y)*k;m.rotation.order='YXZ';m.rotation.y+=C.angle(c.yaw,m.rotation.y)*k;






   const front=C.surface(c.x+Math.sin(c.yaw)*1.35,c.z+Math.cos(c.yaw)*1.35),back=C.surface(c.x-Math.sin(c.yaw)*1.35,c.z-Math.cos(c.yaw)*1.35);
   const grade=front.valid&&back.valid?-Math.atan2(front.y-back.y,2.7):0;m.rotation.x+=(grade-m.rotation.x)*Math.min(1,dt*9);
   const steer=local?lastInput.steer:C.clamp(C.angle(c.yaw,m.userData.lastYaw??c.yaw)/Math.max(dt,.016)*-.65,-1,1);m.userData.lastYaw=c.yaw;
   V.animateCar(m,c,dt,steer,local?lastInput.brake||lastInput.gas<0:Math.abs(c.slip||0)>2,night);
   if(m.userData.tag)m.userData.tag.visible=local||distance<55&&!(id===sock?.id&&!driving&&distance<5.5);
   fxCars.set(id,c);
  }
  const p=rig.object3D.position;fx?.update(dt,fxCars,{x:p.x-C.OFFSET,z:p.z});
  for(const {lamp,target,side} of beams){
   lamp.intensity=night&&driving&&own?3.5:0;
   if(lamp.intensity){
    const x=Math.sin(own.yaw),z=Math.cos(own.yaw),p=C.surface(own.x+x*11,own.z+z*11);
    lamp.position.set(own.x+x*2.18+z*side*.74,own.y+.69,own.z+z*2.18-x*side*.74);
    target.position.set(own.x+x*11,(p.valid?p.y:own.y)-.35,own.z+z*11);
   }
  }
 }
 // Stationary scenery stays visible and is culled only by the camera frustum.
 // A single hysteresis budget is used for animated/expensive entities only.
 function worldBudget(p,now){
  if(now-worldBudgetAt<250)return;worldBudgetAt=now;
  const x=p.x-C.OFFSET,z=p.z;
  for(const item of locals){const d=Math.hypot(item.x-x,item.z-z),vis=d<(item.g.visible?125:100);item.g.visible=vis;
   if(item.h){item.h.culled=!vis;item.h.animInterval=d>35?140:40}}
  for(const {car} of meetCars){const d=Math.hypot(car.position.x-x,car.position.z-z);car.visible=d<(car.visible?210:175)}
 }
 function fixedRaceScale(){
  const R=scene.renderer,cv=scene.canvas,base=old?.pixelRatio;
  if(!R||!cv||!base||!R.getPixelRatio||!R.setPixelRatio||cv.clientWidth<=0||cv.clientHeight<=0)return;
  const ratio=Math.min(base,1); // Set at entry only, never resize mid-race.
  if(Math.abs(R.getPixelRatio()-ratio)>.02){R.setPixelRatio(ratio);R.setSize(cv.clientWidth,cv.clientHeight,false)}
 }
 function syncCameraDock(){
  if(!CameraButton)return;const dock=matchMedia('(min-width:701px) and (pointer:fine)').matches?document.getElementById('topbar'):document.getElementById('hud');
  if(dock&&CameraButton.parentNode!==dock)dock.appendChild(CameraButton);
 }
 function cameraLabel(){
  if(!CameraButton)return;
  CameraButton.textContent='VIEW '+(camMode+1);
  CameraButton.title='카메라: '+camPresets[camMode].name+' · 짧게 누르기: 변경 / 길게 누르기: 기본 설정';
  CameraButton.dataset.default=String(camMode===defaultCam);
  CameraButton.setAttribute('aria-label',CameraButton.title);
  CameraButton.hidden=!driving;
 }
 function setCameraPreset(index){
  camMode=(index+camPresets.length)%camPresets.length;
  camYaw=0;camPitch=camPresets[camMode].pitch;camDist=5.5;lastOrbitYaw=camYaw;lastOrbitPitch=camPitch;orbitAt=performance.now();orbitMoving=false;cameraLabel();
 }
 function changeCamera(){
  if(!driving||!driveControl)return;
  const q=camPresets[camMode],custom=Math.abs(C.angle(camYaw,0))>.035||Math.abs(camDist-5.5)>.08||Math.abs(camPitch-q.pitch)>.025;
  setCameraPreset(custom?camMode:camMode+1);
  msg(camPresets[camMode].name+(custom?' · 복구':''));
 }
 function collisionPulse(strength){
  const now=performance.now();
  if(!active||!driving||document.hidden||strength<2||now-lastImpact<420)return;
  lastImpact=now;
  try{navigator.vibrate?.(strength>8?85:45)}catch(e){}
 }
 function buildHUD(){
  if(HUD)return;HUD=document.createElement('div');HUD.id='raceHUD';HUD.hidden=true;
  HUD.innerHTML='<section class="race-speed-card" aria-label="속도"><strong id="raceSpeed">0</strong><span>km/h</span></section><section class="race-map"><button id="raceMapToggle" class="race-map-toggle" type="button" aria-label="미니맵: 누르면 백미러로 전환"><canvas id="raceMap" width="224" height="224" aria-hidden="true"></canvas><span class="race-mirror-label" hidden>백미러</span><span class="race-map-off" hidden>지도 켜기</span></button><div class="race-map-caption"><strong id="raceTrack"></strong><span id="raceSub"></span><span id="raceDistance"></span><span id="raceTime"></span><div id="raceRank"></div></div></section><div id="raceBattleOverlay" class="race-battle-overlay" hidden role="status"><span id="raceBattleLabel"></span><strong id="raceBattleValue"></strong></div><div class="race-notice" id="raceNotice" role="status"></div>';
  document.body.appendChild(HUD);map=HUD.querySelector('canvas');mapCtx=map.getContext('2d');HUD.querySelector('#raceMapToggle').onclick=()=>setMapMode((mapMode+1)%3);
  const hud=document.getElementById('hud')||document.body,run=document.getElementById('runBtn'),jump=document.getElementById('jumpBtn');
  Pedals=document.createElement('button');Pedals.id='raceReverse';Pedals.type='button';Pedals.hidden=true;Pedals.dataset.input='race-reverse';Pedals.setAttribute('aria-label','브레이크 및 후진');Pedals.innerHTML='▼<small>브레이크 / 후진</small>';hud.appendChild(Pedals);
  CameraButton=document.createElement('button');CameraButton.id='raceCamera';CameraButton.type='button';CameraButton.hidden=true;let viewHold=null,viewHeld=false,viewStart=null;
  const clearViewHold=()=>{clearTimeout(viewHold);viewHold=null;viewStart=null};
  const saveView=()=>{if(!driving)return;viewHeld=true;defaultCam=camMode;try{localStorage.setItem('errday.race.defaultView',JSON.stringify(defaultCam))}catch{}cameraLabel();msg('기본 시점 저장 · '+camPresets[defaultCam].name);navigator.vibrate?.(45)};
  CameraButton.addEventListener('pointerdown',e=>{if(e.button!==0)return;clearViewHold();viewHeld=false;viewStart=[e.clientX,e.clientY];CameraButton.setPointerCapture?.(e.pointerId);viewHold=setTimeout(saveView,600)});
  CameraButton.addEventListener('pointermove',e=>{if(viewStart&&Math.hypot(e.clientX-viewStart[0],e.clientY-viewStart[1])>10)clearViewHold()});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])CameraButton.addEventListener(name,clearViewHold);
  CameraButton.addEventListener('contextmenu',e=>e.preventDefault());window.addEventListener('blur',clearViewHold);
  CameraButton.onclick=e=>{e.stopPropagation();if(viewHeld){viewHeld=false;return}changeCamera()};hud.appendChild(CameraButton);syncCameraDock();cameraLabel();
  const desktop=matchMedia('(min-width:701px) and (pointer:fine)');if(desktop.addEventListener)desktop.addEventListener('change',syncCameraDock);else desktop.addListener(syncCameraDock);
  window.addEventListener('keydown',e=>{if(active&&driving&&!e.repeat&&e.code==='KeyC'&&!typing()){e.preventDefault();changeCamera()}});
  // A short handbrake pulse leaves the throttle held after release.
  if(run){
   run.addEventListener('pointerdown',e=>{if(!driving||e.button>0||gasPointer!==null)return;
    const now=performance.now();autoDrift=now-lastGasTap<=320;driftUntil=now+390;lastGasTap=autoDrift?-Infinity:now;gasPointer=e.pointerId;touch.gas=true;
    if(autoDrift)run.classList.add('raceAutoDrift');
   });
   const endGas=e=>{if(e.pointerId!==gasPointer)return;gasPointer=null;touch.gas=false;autoDrift=false;run.classList.remove('raceAutoDrift');if(e.type!=='pointerup')lastGasTap=-Infinity};
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])run.addEventListener(ev,endGas);
   window.addEventListener('pointerup',endGas,true);window.addEventListener('pointercancel',endGas,true);
  }
  function bindHold(b,id){if(!b)return;const held=new Set(),stop=e=>{if(!held.delete(e.pointerId))return;touch[id]=held.size>0;if(!held.size)b.classList.remove('raceHeld')};window.addEventListener('blur',()=>{held.clear();touch[id]=false;b.classList.remove('raceHeld')});
   b.addEventListener('pointerdown',e=>{if(!driving||e.button>0)return;held.add(e.pointerId);touch[id]=true;b.classList.add('raceHeld');if(b===Pedals){e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch{}}});
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,stop);window.addEventListener('pointerup',stop,true);window.addEventListener('pointercancel',stop,true);
  }
  bindHold(Pedals,'reverse');bindHold(jump,'brake');
  addEventListener('blur',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput()});
 }
 function buttonState(){
  const run=document.getElementById('runBtn'),jump=document.getElementById('jumpBtn');
  if(CameraButton)CameraButton.hidden=!driving;

  for(const [el,label,icon] of [[run,'전진','▲'],[jump,'DRIFT','↯']])if(el){
   if(driving&&(!el.dataset.raceOriginal||el.dataset.raceLabel!==label)){el.dataset.raceLabel=label;el.dataset.raceOriginal ||= el.innerHTML;el.innerHTML=icon+'<br><small>'+label+'</small>'}
   if((!driving)&&el.dataset.raceOriginal){el.innerHTML=el.dataset.raceOriginal;delete el.dataset.raceOriginal}
  }
 }
 function driftActive(now){if(autoDrift&&now>=driftUntil){autoDrift=false;document.getElementById('runBtn')?.classList.remove('raceAutoDrift')}return autoDrift}
 function resetInput(){touch={gas:false,reverse:false,brake:false};autoDrift=false;lastGasTap=-Infinity;gasPointer=null;document.getElementById('runBtn')?.classList.remove('raceAutoDrift');Pedals?.classList.remove('raceHeld');document.getElementById('jumpBtn')?.classList.remove('raceHeld');if(driving)sock?.emit('race:input',{gas:0,steer:0,brake:true})}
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
 let seatIdle=0;
 function walkCars(){const list=[...C.staticCars,...C.raceTaxis,...serverCars.values()];if(own&&!serverCars.has(sock?.id))list.push(own);return list;}
 function jump(){if(!rides.some(r=>r.id===sock?.id)&&!driving&&!mySeat&&!menu&&!air&&joined){const p=rig.object3D.position;jumpSpeed=C.carJumpSpeed(walkCars(),p.x-C.OFFSET,p.z,p.y,4.7,12);air=.001;}}
 function buildCabs(){
  if(cabs||typeof NightProps==='undefined'||!NightProps.taxi)return;
  cabs=document.createElement('a-entity');scene.appendChild(cabs);
  for(const t of C.tables)NightProps.table(cabs,t.x,t.z,t.y);
  for(const v of C.cafeSeats)SEATS.push({...v,groundY:v.y-.1,el:NightProps.stool(cabs,v.x,v.z,v.id,v.y)});
  for(const l of C.lots){
   const t=l.taxi,el=document.createElement('a-entity');el.setAttribute('position',[t.x,t.y,t.z].join(' '));el.setAttribute('rotation','0 '+(t.doorRotation*180/Math.PI)+' 0');cabs.appendChild(el);
   // Keep the shared taxi builder's world-coordinate obstacle registration intact.
   // The inner translated group makes the whole taxi pivot around the bay center.
   const body=document.createElement('a-entity');body.setAttribute('position',[-t.x,0,-t.z].join(' '));el.appendChild(body);
   NightProps.taxi(body,t);
   for(const v of C.taxiSeats.filter(v=>v.table===t.table)){
    const seat={...v,groundY:l.y,el:NightProps.taxiHit(body,{...v,x:t.x+v.dx,z:t.z+v.dz})};SEATS.push(seat);
   }
  }
 }
 function leave(dest='night'){if(dest==='sea')Gwangalli.unlock();ask('race:exit',dest,r=>{clear();transfer(r);if(dest==='sea')camYaw=Math.PI;});}
 function focus(){
  if(active)return;
  window.addEventListener('pointerdown',unlockMotor,true);window.addEventListener('keydown',unlockMotor,true);window.addEventListener('blur',silenceMotor);
  active=true;if(typeof markNight==='function')markNight();buildHUD();buildCabs();if(cabs)cabs.object3D.visible=true;if(!root)makeWorld();root.visible=true;
  old={pixelRatio:scene.renderer?.getPixelRatio?.(),shadow:scene.renderer?.shadowMap.enabled,shadowAuto:scene.renderer?.shadowMap.autoUpdate,shadowType:scene.renderer?.shadowMap.type,fog:scene.object3D.fog,bg:scene.object3D.background,world:document.getElementById('world').object3D.visible,chat:document.getElementById('tabNight').textContent,dist:camDist,pitch:camPitch,fov:scene.camera.fov,far:scene.camera.far,near:scene.camera.near};
  document.getElementById('world').object3D.visible=false;scene.object3D.background=new T.Color('#c7d9d2');scene.object3D.fog=new T.FogExp2('#c7d9d2',.0016);if(scene.renderer?.shadowMap){scene.renderer.shadowMap.enabled=false;scene.renderer.shadowMap.autoUpdate=false;scene.renderer.shadowMap.needsUpdate=false;}scene.camera.far=1550;scene.camera.near=.3;scene.camera.updateProjectionMatrix();document.body.classList.add('raceView');HUD.hidden=false;updateTime(true);
  cameraReady=false;driveCameraYaw=camYaw;worldBudgetAt=-Infinity;fixedRaceScale();lastImpact=-Infinity;correction=null;window.IN_ARCADE=window.IN_ROLLER=window.IN_THEATER=false;window.OUTSIDE=true;window.RACE_ACTIVE=true;document.getElementById('tabNight').textContent='🏁 N타워 채팅';applyVolume();updateWhere();cullOthers();sock.emit('race:sync');
 }
 function clear(){
  if(!active)return;disposeMirror();window.removeEventListener('pointerdown',unlockMotor,true);window.removeEventListener('keydown',unlockMotor,true);window.removeEventListener('blur',silenceMotor);releaseMotor();if(cabs)cabs.object3D.visible=false;air=jumpSpeed=0;walkTarget=null;closeRent();resetInput();active=false;rides=[];rideClocks.clear();drivingRide=false;for(const a of guests.values())if(a.h)a.h.culled=true;driving=false;own=null;serverCars.clear();races=[];invite=null;battleWaiting=false;root.visible=false;for(const {h} of locals)if(h)h.culled=true;for(const m of visuals.values())disposeCar(m);visuals.clear();fx?.clear();clearGuide();cameraReady=false;driveControl=null;correction=null;buttonState();
  if(scene.renderer?.shadowMap){scene.renderer.shadowMap.enabled=old.shadow;scene.renderer.shadowMap.type=old.shadowType;scene.renderer.shadowMap.autoUpdate=old.shadowAuto;scene.renderer.shadowMap.needsUpdate=true;}if(old.pixelRatio&&scene.renderer?.getPixelRatio&&scene.renderer.getPixelRatio()!==old.pixelRatio){const cv=scene.canvas;scene.renderer.setPixelRatio(old.pixelRatio);if(cv)scene.renderer.setSize(cv.clientWidth,cv.clientHeight,false);}scene.object3D.background=old.bg;scene.object3D.fog=old.fog;scene.camera.near=old.near;scene.camera.far=old.far;scene.camera.fov=old.fov;scene.camera.updateProjectionMatrix();document.getElementById('world').object3D.visible=old.world;camDist=old.dist;camPitch=old.pitch;
  myAv.object3D.visible=true;HUD.hidden=Pedals.hidden=true;document.body.classList.remove('raceView','raceDriving','raceLift');window.RACE_ACTIVE=false;document.getElementById('tabNight').textContent=old.chat;applyVolume();updateWhere();cullOthers();
 }
 function connect(s){sock=s;
  s.on('race:arrived',pos=>{rides=rides.filter(r=>r.id!==s.id);document.body.classList.remove('raceLift');rig.object3D.position.set(...pos);cameraReady=false;refreshAct(true)});
  s.on('race:crew',list=>{
   crew=list.map(p=>humanOpts(p));for(const item of locals)if(crew[item.slot])dress(item,crew[item.slot]);
  });
  s.on('race:state',d=>{if(!d||!Array.isArray(d.cars))return;serverClock=(d.now||Date.now())-Date.now();rides=d.rides||[];const was=driving;serverCars=new Map([...d.cars,...(d.traffic||[])].map(c=>[c.id,c]));races=d.races||[];if(races.some(r=>r.phase!=='done'&&r.results.some(e=>e.id===s.id)))battleWaiting=false;const car=serverCars.get(s.id);if(!car){own=null;correction=null;}else if(!own||!driving||races.some(r=>r.phase==='countdown'&&r.results.some(e=>e.id===s.id&&!e.forfeit))||Math.hypot(car.x-own.x,car.z-own.z)>6){own={...car};correction=null;}else{

   correction={x:(car.x-own.x)*.33,z:(car.z-own.z)*.33,yaw:C.angle(car.yaw,own.yaw)*.35};
   Object.assign(own,{y:car.y,vx:car.vx,vz:car.vz,speed:car.speed,slip:car.slip,driving:car.driving});
  }driving=!!own?.driving;if(driving!==was){cameraReady=false;resetInput();refreshAct(true)}lastSnap=performance.now();});
  s.on('race:snack',v=>{if(!active)return;const h=v.id===s.id?myAv._h:others[v.id]?.el?._h;h?.drink(v.kind);if(v.id===s.id&&v.kind==='ramen'&&typeof chew==='function')setTimeout(chew,530)});

  s.on('race:impact',v=>collisionPulse(+v?.strength||0));
  s.on('race:invite',v=>{if(!active||!v?.token)return;invite=v;msg(v.nick+'님이 배틀을 신청했습니다.');refreshAct(true)});
  s.on('race:choose',v=>{if(active&&v?.token){battleWaiting=false;openCourse(v);refreshAct(true)}});
  s.on('race:battleNotice',v=>{invite=null;battleWaiting=false;if(active&&menuKind==='course')closeRent();if(active){msg(String(v));refreshAct(true)}});
  s.on('race:position',(p,rot)=>{if(active&&!driving&&Array.isArray(p)){rig.object3D.position.set(...p);air=jumpSpeed=0;myYaw=rot||0}});
  s.on('disconnect',()=>{own=null;driving=false;serverCars.clear();races=[];invite=null;battleWaiting=false;resetInput();buttonState();});
 }
 function disposePreview(){if(!preview)return;const q=preview;preview=null;if(q.car)V.disposeCar(q.car);q.renderer.dispose();q.renderer.forceContextLoss?.()}
 function closeRent(){
  if(!menu)return;disposePreview();menu=false;menuKind='';const el=document.getElementById('orderMenu');el.classList.add('hidden');el.classList.remove('raceRental');if(orderOld){el.querySelector('.ohead').firstChild.textContent=orderOld.title;el.querySelector('.olist').innerHTML=orderOld.html;const b=el.querySelector('#orderClose');b.onclick=orderOld.close;}orderOld=null;
 }
 function closeTopMenu(){
  const el=document.getElementById('orderMenu');if(!menu||el.classList.contains('hidden'))return false;
  const picker=el.querySelector('.colorDisk');if(picker){picker.remove();return true}
  el.querySelector('#orderClose').click();return true;
 }
 function sharedMenu(title,kind,onClose=closeRent){
  if(menu)closeRent();walkTarget=null;const el=document.getElementById('orderMenu'),head=el.querySelector('.ohead'),list=el.querySelector('.olist'),close=el.querySelector('#orderClose');orderOld={title:head.firstChild.textContent,html:list.innerHTML,close:close.onclick};menu=true;menuKind=kind;
  head.firstChild.textContent=title+' ';close.onclick=e=>{e.stopPropagation();onClose()};el.classList.add('raceRental');el.classList.remove('hidden');list.replaceChildren();return list;
 }
 function previewCar(){
  const canvas=document.getElementById('racePreview');if(!canvas)return;
  if(!preview){try{const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(460,232,false);renderer.setClearColor('#d8ddd1');const sc=new T.Scene(),cam=new T.PerspectiveCamera(30,460/232,.1,30);cam.position.set(4.8,2.65,5.0);cam.lookAt(0,.63,0);sc.add(new T.HemisphereLight('#fff5dc','#8b9da4',2.25));const l=new T.DirectionalLight('#fff3d5',2.4);l.position.set(4,6,-3);sc.add(l);preview={renderer,sc,cam,car:null,model:-1}}catch(e){canvas.hidden=true;document.querySelector('.race-preview-fallback').hidden=false;return}}
  if(preview.model!==chosen){if(preview.car)V.disposeCar(preview.car);preview.car=V.createCar({model:chosen,color:paint,wheelColor:wheelPaint});preview.sc.add(preview.car);preview.model=chosen;const d=C.models[chosen],bus=d.kind==='bus',truck=d.kind==='truck',military=d.variant==='military',suv=chosen===16,cyber=chosen===20;preview.cam.position.set(bus?-7.2:military?5.6:suv?6.6:cyber?7.0:truck?5.6:4.8,bus?3.8:military?3.5:suv?3.6:cyber?3.8:truck?3.5:2.65,bus?7.5:military?5.7:suv?6.8:cyber?7.2:truck?-5.7:5.0);preview.cam.lookAt(0,bus?1.18:military?1.0:suv?1.05:cyber?1.02:truck?1.0:.63,0)}
  preview.car.userData.paintMat.color.set(paint);preview.car.userData.rimMat.color.set(wheelPaint);
  preview.renderer.render(preview.sc,preview.cam);
 }
 let rides=[];
 const cabins=new Map(),spares=[],docked=[];
 function rideProgress(r,now=performance.now()){let clock=rideClocks.get(r.id);if(!clock||clock.start!==r.start){clock={start:r.start,local:now-(Date.now()+serverClock-r.start)};rideClocks.set(r.id,clock)}return C.clamp((now-clock.local)/r.duration,0,1)}
 function liftPose(id,now=performance.now()){const r=rides.find(v=>v.id===id);if(!r)return null;const p=C.cableRider(C.lots[r.from],C.lots[r.to],rideProgress(r,now));return {...p,x:p.x+C.OFFSET}}
 function buildLifts(){
  const red=material('#b52f2d'),cream=material('#ffe5ae'),steel=material('#243842');
  for(const a of C.lots){
   const {x,y,z}=a.lift;
   box(7,.16,5,x,y+.15,z,steel);box(7.4,.36,5.4,x,y+4.1,z,red);
   for(const k of [-1,1]){
    box(.24,4,.24,x+k*3,y+2,z,steel);
    box(7.4,.1,.12,x,y+3.88,z+2.6*k,cream);
   }
   textSign('케이블카',x,y+3.42,z+(a.top?-2.5:2.5),4,.87,a.top?Math.PI:0);
   glowPool(x,y,z);
   const parked=cabin();parked.position.set(x,y+.3,z);parked.rotation.y=a.top?Math.PI:0;setCabinDoor(parked,true);docked.push({l:a,g:parked});
   for(const b of C.lots.slice(a.id+1)){
    const line=new T.CurvePath(),points=C.cableKnots.map(t=>{const p=C.cableAt(a,b,t);return new T.Vector3(p.x,p.y+3.65,p.z)});
    for(let i=1;i<points.length;i++)line.add(new T.LineCurve3(points[i-1],points[i]));
    // One continuous mesh, rather than disconnected short blocks.
    mesh(new T.TubeGeometry(line,160,.14,8,false),steel,0,0,0);
    for(const p of points.slice(1,-1)){
     const q=C.cableAt(a,b,.5),sideX=Math.cos(q.yaw),sideZ=-Math.sin(q.yaw);
     const candidates=[3,-3,7,-7,11,-11].map(o=>({x:p.x+sideX*o,z:p.z+sideZ*o,o}));
     const base=candidates.find(v=>{const n=C.nearby(v.x,v.z);return !n||n.d>C.roadHalf(n.course)+2})||candidates[0];
     const h=p.y-heightAt(base.x,base.z);
     if(h>1){box(.65,h,.65,base.x,p.y-h/2,base.z,steel);lineBox({x:base.x,y:p.y+.13,z:base.z},{x:p.x,y:p.y+.13,z:p.z},.42,.34,steel);}
    }
   }
  }
  const spare=cabin();spare.visible=false;spares.push(spare);
 }
 function cabin(){
  const g=new T.Group();root.add(g);
  const red=material('#c93c2e'),dark=material('#26363e'),cream=material('#fff0cc'),metal=material('#7e9b9e',.4),glass=new T.MeshStandardMaterial({color:'#7bc4dc',transparent:true,opacity:.24,roughness:.17,depthWrite:false,side:T.DoubleSide});
  box(2.48,.15,2.35,0,.08,0,dark,g);box(2.55,.23,2.42,0,2.44,0,cream,g);
  box(2.32,.07,2.22,0,.185,0,metal,g);box(.14,1.2,.14,0,3,0,dark,g);box(.38,.2,.67,0,3.6,0,dark,g);
  for(const k of [-1,1]){
   for(const j of [-1,1])box(.10,2.15,.10,k*1.18,1.25,j*1.11,dark,g);
   box(.13,.62,2.28,k*1.17,.46,0,red,g);box(.055,1.40,2.20,k*1.17,1.47,0,glass,g);
   box(.44,.09,1.75,k*.90,.45,0,cream,g);box(.12,.43,1.75,k*1.09,.23,0,dark,g);
  }
  box(2.35,.62,.13,0,.46,-1.11,red,g);box(2.20,1.40,.055,0,1.47,-1.11,glass,g);
  // A pair of sliding glazed doors at the front, opening to the platform.
  const doors=[];
  for(const side of [-1,1]){
   const d=new T.Group();g.add(d);d.position.set(side*.47,0,1.12);doors.push({d,side});
   box(.93,.64,.085,0,.46,0,red,d);box(.88,1.38,.055,0,1.48,0,glass,d);
   for(const x of [-.44,.44])box(.075,2.03,.09,x,1.25,0,dark,d);
  }
  for(const side of [-1,1])box(.22,2.10,.15,side*1.08,1.25,1.12,dark,g);
  g.userData.doors=doors;return g;
 }
 function setCabinDoor(g,open){for(const {d,side} of g.userData.doors)d.position.x=side*(open?1.58:.47);}
 function animateLifts(p){
  const now=performance.now(),rideIds=new Set(rides.map(r=>r.id));let mine=false;
  for(const [id] of rideClocks)if(!rideIds.has(id))rideClocks.delete(id);
  for(const {l,g} of docked){g.visible=!rides.some(r=>{const t=rideProgress(r,now);return (r.from===l.id&&t<.075)||(r.to===l.id&&t>.925)});}
  for(const [id,g] of cabins)if(!rideIds.has(id)){g.visible=false;spares.push(g);cabins.delete(id)}
  for(const r of rides){
   const t=rideProgress(r,now),q=C.cable(C.lots[r.from],C.lots[r.to],t);
   let g=cabins.get(r.id);if(!g){g=spares.pop()||cabin();cabins.set(r.id,g)}
   g.visible=true;setCabinDoor(g,false);g.position.set(q.x,q.y,q.z);g.rotation.y=q.yaw;
   if(r.id===sock.id){mine=true;p.set(q.x+C.OFFSET,q.y+C.CABIN_FLOOR,q.z);myYaw=q.yaw;myAv.object3D.rotation.y=myYaw}
  }
  return mine;
 }
 function colorDisk(list,id){
  const prior=list.querySelector('.colorDisk');if(prior){const same=prior.dataset.picker===id;prior.remove();if(same)return}
  const panel=document.createElement('div');panel.className='colorDisk';panel.dataset.picker=id;
  panel.style.cssText='display:flex;align-items:center;justify-content:center;gap:14px;padding:6px';
  panel.innerHTML='<canvas width="200" height="200" style="width:min(36vw,142px);height:auto;touch-action:none;border-radius:50%;cursor:crosshair"></canvas><div style="width:40%"><label>밝기<input type="range" min="0" max="100" style="width:100%"></label><output></output><button type="button">완료</button></div>';
  list.querySelector('.race-color-rows').after(panel);
  const cv=panel.querySelector('canvas'),ctx=cv.getContext('2d'),bar=panel.querySelector('input'),out=panel.querySelector('output');
  const initial=id==='raceColor'?paint:wheelPaint,rgb=initial.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const value=Math.max(...rgb),lo=Math.min(...rgb),diff=value-lo;
  let sat=value?diff/value:0,h=diff?((value===rgb[0]?(rgb[1]-rgb[2])/diff:value===rgb[1]?2+(rgb[2]-rgb[0])/diff:4+(rgb[0]-rgb[1])/diff)+6)%6:0;
  bar.value=Math.round(value*100);
  function color(h,s,v){return [5,3,1].map(n=>{const k=(n+h)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1))))})}
  const img=ctx.createImageData(200,200);
  for(let y=-100;y<100;y++)for(let x=-100;x<100;x++){
   const d=Math.hypot(x,y)/100;if(d>1)continue;
   img.data.set([...color((Math.atan2(y,x)*3/Math.PI+6)%6,d,1),255],4*((y+100)*200+x+100));
  }
  function draw(apply){
   ctx.putImageData(img,0,0);ctx.beginPath();ctx.arc(100+96*sat*Math.cos(h*Math.PI/3),100+96*sat*Math.sin(h*Math.PI/3),6,0,7);
   ctx.strokeStyle='#222';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();
   const hex=apply?'#'+color(h,sat,bar.value/100).map(v=>v.toString(16).padStart(2,'0')).join(''):initial;
   out.textContent=hex;if(apply){if(id==='raceColor')paint=hex;else wheelPaint=hex;updateRent()}
  }
  const pick=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*2/r.width-1,y=(e.clientY-r.top)*2/r.height-1;h=(Math.atan2(y,x)*3/Math.PI+6)%6;sat=Math.min(1,Math.hypot(x,y));draw(true)};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pick(e)};cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId))pick(e)};
  bar.oninput=()=>draw(true);panel.querySelector('button').onclick=()=>panel.remove();draw(false);panel.scrollIntoView({block:'nearest'});
 }

 function openRent(){
  if(menu){closeRent();return}const list=sharedMenu('렌터카','rent');
  chosen=own&&C.models[own.model]?own.model:3;paint=own?.color||C.models[chosen].color;wheelPaint=own?.wheelColor||C.defaultWheel(chosen);
  list.innerHTML='<div class="race-garage"><div class="race-garage-preview"><canvas id="racePreview" class="race-preview-img" width="460" height="232" aria-label="선택 차량과 색상 실시간 미리보기"></canvas><div class="race-preview-fallback" hidden><span class="fallback-car"><i></i><i></i></span></div><strong class="race-selected"></strong></div><div class="race-catalog" aria-label="차량 선택"></div><div class="race-catalog-nav"><button type="button" data-page="-1" aria-label="이전 차량">‹</button><span class="race-page-status" aria-live="polite">1 / 2</span><button type="button" data-page="1" aria-label="다음 차량">›</button></div><div class="race-color"><div class="race-color-rows"><div class="race-paint-row"><span class="race-color-label">차체</span><div class="race-swatches"><div id="bodySwatches" class="race-palette"></div><button type="button" id="raceColor" class="race-picker" aria-label="차체 컬러 피커" title="차체 컬러 피커"></button></div></div><div class="race-paint-row"><span class="race-color-label">휠</span><div class="race-swatches"><div id="wheelSwatches" class="race-palette"></div><button type="button" id="raceWheel" class="race-picker" aria-label="휠 컬러 피커" title="휠 컬러 피커"></button></div></div></div><div class="race-rent-actions"><button type="button" id="raceRent">렌트</button><button type="button" id="raceReturn">반납</button></div></div></div>';
  const card=list.querySelector('.race-catalog');
  const pages=[];let activePage=0;
  for(const [i,group] of C.rentalGroups.entries()){
   if(i%10===0){const page=document.createElement('div');page.className='race-catalog-page';pages.push(page);card.appendChild(page)}
   if(group.includes(chosen))activePage=Math.floor(i/10);
   const b=document.createElement('button');b.type='button';b.dataset.group=group[0];
   function show(i){b.dataset.model=i;b.setAttribute('aria-label',C.models[i].name+(group.length>1?' · 다음 모델':''));b.innerHTML='<img src="'+asset(i)+'" alt=""><span>'+(group[0]===12?'PT':C.models[i].name)+(group.length>1?' ↻':'')+'</span>'}
   show(group.includes(chosen)?chosen:group[0]);b.title=group.map(i=>C.models[i].name).join(' / ');
   b.onclick=()=>{if(group.length===1&&chosen===group[0])return;chosen=group.includes(chosen)?group[(group.indexOf(chosen)+1)%group.length]:+b.dataset.model;show(chosen);paint=C.models[chosen].color;wheelPaint=C.defaultWheel(chosen);updateRent()};pages.at(-1).appendChild(b);
  }
  const nav=list.querySelector('.race-catalog-nav'),pageLabel=nav.querySelector('.race-page-status'),prev=nav.querySelector('[data-page="-1"]'),next=nav.querySelector('[data-page="1"]');
  const pageIndex=()=>C.clamp(Math.round(card.scrollLeft/Math.max(1,card.clientWidth)),0,pages.length-1);
  const reflect=()=>{const i=pageIndex();pageLabel.textContent=(i+1)+' / '+pages.length;prev.disabled=!i;next.disabled=i===pages.length-1};
  const goPage=i=>card.scrollTo({left:C.clamp(i,0,pages.length-1)*card.clientWidth,behavior:'smooth'});prev.onclick=()=>goPage(pageIndex()-1);next.onclick=()=>goPage(pageIndex()+1);
  card.addEventListener('scroll',reflect,{passive:true});card.addEventListener('dragstart',e=>e.preventDefault());
  let drag=null,skipClick=false;
  card.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;skipClick=false;drag={x:e.clientX,scroll:card.scrollLeft,moved:false,id:e.pointerId}});
  card.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x;if(!drag.moved&&Math.abs(dx)<6)return;if(!drag.moved){drag.moved=true;card.classList.add('dragging');card.setPointerCapture(e.pointerId)}card.scrollLeft=drag.scroll-dx;e.preventDefault()});
  const finishDrag=e=>{if(!drag||e.pointerId!==drag.id)return;if(drag.moved){skipClick=true;card.classList.remove('dragging');goPage(pageIndex());setTimeout(()=>skipClick=false,100)}drag=null};
  card.addEventListener('pointerup',finishDrag);card.addEventListener('pointercancel',finishDrag);card.addEventListener('lostpointercapture',finishDrag);
  card.addEventListener('click',e=>{if(skipClick){e.preventDefault();e.stopImmediatePropagation();skipClick=false}},true);
  card.scrollLeft=activePage*card.clientWidth;reflect();
  const sw=list.querySelector('#wheelSwatches');sw.setAttribute('aria-label','휠 빠른 색상');
  for(const color of ['#c3c4bf','#22282e','#f0eee9','#b69a5d','#666b73','#d14c40','#4588aa']){const b=document.createElement('button');b.type='button';b.style.background=color;b.setAttribute('aria-label','휠 '+color);b.dataset.wheel=color;b.onclick=()=>{wheelPaint=color;updateRent()};sw.appendChild(b)}
  for(const id of ['raceColor','raceWheel'])list.querySelector('#'+id).onclick=()=>colorDisk(list,id);
  list.querySelector('#raceRent').onclick=()=>{ask('race:rent',{model:chosen,color:paint,wheelColor:wheelPaint},r=>{own={...r.car};closeRent();msg('렌트 완료! 주차장에서 차량을 타세요.');refreshAct(true)})};
  list.querySelector('#raceReturn').onclick=()=>{ask('race:return',undefined,()=>{own=null;closeRent();msg('차량 반납 완료');refreshAct(true)})};updateRent();
 }
 function updateRent(){
  const el=document.getElementById('orderMenu'),sw=el.querySelector('#bodySwatches'),bus=C.models[chosen].kind==='bus',key=bus?'bus':'car';
  if(sw.dataset.palette!==key){sw.dataset.palette=key;sw.replaceChildren();sw.setAttribute('aria-label',bus?'버스 기본 색상 4종':'차체 빠른 색상');
   const colors=bus?C.busColors:C.colors;
   colors.forEach((color,i)=>{const b=document.createElement('button');b.type='button';b.style.background=color;b.dataset.paint=color;b.title=bus?['파랑','빨강','초록','노랑'][i]:'차체 '+color;b.setAttribute('aria-label',b.title);b.onclick=()=>{paint=color;updateRent()};sw.appendChild(b)})
  }
  for(const b of el.querySelectorAll('[data-model]'))b.setAttribute('aria-pressed',String(+b.dataset.model===chosen));for(const b of el.querySelectorAll('[data-paint]'))b.setAttribute('aria-pressed',String(b.dataset.paint.toLowerCase()===paint.toLowerCase()));for(const b of el.querySelectorAll('[data-wheel]'))b.setAttribute('aria-pressed',String(b.dataset.wheel.toLowerCase()===wheelPaint.toLowerCase()));
  el.querySelector('#raceColor').setAttribute('aria-pressed',String(!Array.from(sw.querySelectorAll('[data-paint]')).some(b=>b.dataset.paint.toLowerCase()===paint.toLowerCase())));el.querySelector('#raceWheel').setAttribute('aria-pressed',String(!Array.from(el.querySelectorAll('[data-wheel]')).some(b=>b.dataset.wheel.toLowerCase()===wheelPaint.toLowerCase())));el.querySelector('.race-selected').textContent=C.models[chosen].name;el.querySelector('#raceReturn').hidden=!own;
  const fallback=el.querySelector('.fallback-car');fallback.style.setProperty('--body-color',paint);fallback.style.setProperty('--wheel-color',wheelPaint);if(!el.querySelector('#racePreview').hidden)previewCar();
 }
 function battleButton(list,title,sub,action){const b=document.createElement('button');b.type='button';b.className='race-battle-option';const strong=document.createElement('strong');strong.textContent=title;const small=document.createElement('small');small.textContent=sub;b.append(strong,small);b.onclick=action;list.appendChild(b);return b}
 function openBattle(){ask('race:opponents',undefined,r=>{
  const list=sharedMenu('배틀 상대 선택','opponents');
  battleButton(list,'NPC 배틀','주차장 드라이버 3명과 경쟁',()=>ask('race:challenge',{npc:true},openCourse));
  for(const v of r.players||[])battleButton(list,v.nick,C.models[v.model]?.name||'상대 차량',()=>ask('race:challenge',{target:v.id},()=>{closeRent();battleWaiting=true;msg('배틀 신청을 보냈습니다.');refreshAct(true)}));
  if(!r.players?.length){const p=document.createElement('p');p.className='race-empty';p.textContent='같은 주차장에서 정차 중인 플레이어가 없습니다.';list.appendChild(p)}
 })}
 function openCourse(v){
  const list=sharedMenu(v.nick?v.nick+' · 코스 선택':'코스 선택','course',()=>{ask('race:cancelBattle',undefined,()=>{battleWaiting=false;closeRent();refreshAct(true)})});
  for(const mode of v.modes||[]){const c=C.courseBy(mode.id),dir=mode.reverse?'역방향':'정방향';battleButton(list,C.destination(c,mode.reverse),(c.len/1000).toFixed(2)+' km · '+dir,()=>ask('race:chooseCourse',{token:v.token,course:mode.id,reverse:mode.reverse},()=>{battleWaiting=false;closeRent();msg('잠시 후 출발합니다.');refreshAct(true)}))}
 }
 function respond(accept){const v=invite;if(!v)return;ask('race:respond',{token:v.token,accept},()=>{invite=null;battleWaiting=accept;msg(accept?'상대방이 코스를 선택하고 있습니다.':'배틀 신청을 거절했습니다.');refreshAct(true)})}
 function board(){ask('race:board',undefined,r=>{own={...r.car};driving=true;myAv.object3D.visible=false;cameraReady=false;correction=null;lastImpact=-Infinity;closeRent();refreshAct(true)})}
 function off(){ask('race:off',undefined,r=>{resetInput();correction=null;driving=false;if(own)own.driving=false;rig.object3D.position.set(...r.pos);myYaw=r.rot;myAv.object3D.visible=true;cameraReady=false;refreshAct(true);saveState(true)})}
 function currentRace(){return races.filter(r=>r.results.some(e=>e.id===sock?.id&&!e.forfeit)).sort((a,b)=>Number(a.phase==='done')-Number(b.phase==='done')||b.start-a.start)[0]||null;}
 function cafeMenu(){
  const list=sharedMenu('별다방','cafe');
  for(const [key,title] of [['coffee','☕ 커피'],['ramen','🍜 컵라면']])battleButton(list,title,'주문하고 바로 먹기',()=>ask('race:cafe',key,()=>{closeRent();msg(title+' 나왔어요')}));
 }
 function actions(p){
  const x=p.x-C.OFFSET,z=p.z,A=[],r=currentRace(),lot=C.lotAt(x,z);
  if(driving){

   if(invite){A.push([invite.nick+' 배틀 수락',()=>respond(true),'race-accept'],['거절',()=>respond(false),'race-decline']);}
   if(battleWaiting)A.push(['배틀 신청 취소',()=>ask('race:cancelBattle',undefined,()=>{battleWaiting=false;refreshAct(true)}),'race-cancel']);
   if(C.meetNear(x,z)&&own?.speed<2&&(!r||r.phase==='done')&&!invite&&!battleWaiting)A.push(['🏁 배틀 신청',openBattle,'race-battle']);
   if(r&&r.phase!=='done')A.push(['레이스 기권',()=>ask('race:forfeit',undefined,()=>msg('레이스에서 나왔습니다.')),'race-forfeit']);
   if(own?.speed<1.8&&(!r||r.phase==='done'))A.push(['차량에서 내리기',off,'race-off']);
   return A;
  }
  if(rides.some(r=>r.id===sock?.id))return [['⏩ 스킵',()=>ask('race:skipLift',undefined),'race-skipLift']];
  if(lot&&!mySeat&&Math.hypot(x-lot.lift.x,z-lot.lift.z)<6)for(const b of C.lots)if(b!==lot)A.push(['🚡 '+b.name+'행',()=>ask('race:lift',b.id,r=>{if(!rides.some(v=>v.id===r.ride.id))rides.push(r.ride);walkTarget=null;refreshAct(true)}),'lift'+b.id]);
  if(mySeat?.startsWith('PASSCAB'))return [['🌃 나이트클럽으로',()=>leave('night'),'night'],['🌊 바닷가로',()=>leave('sea'),'sea'],['⛷ 스키장으로',()=>leave('ski'),'ski'],['내리기',stand,'getoff'],['🏠 집으로',goHome,'home']];
  if(lot){const cab=NightSeats.taxi(p,lot.taxi,lot.taxi.table,'taxi');if(cab)A.push(cab)}
  if(mySeat?.startsWith('RIDGE'))return [['주문하기',cafeMenu,'race-cafe'],['일어나기',stand,'getoff']];
  if(!mySeat&&lot?.top){
   const chair=NightSeats.nearest(p,C.cafeSeats,NightSeats.keyRadius);
   if(chair)A.push(['테이블 앉기',()=>sit(chair),'race-sit']);
   if(C.station(x,z,'cafe',6))A.push(['💝 후원하기',()=>window.open('https://toon.at/donate/errdaydrip','_blank','noopener'),'donate']);

   if(C.station(x,z,'deck',6))A.push(['전망 보기',()=>{camYaw=Math.PI;camPitch=-.04;camDist=2.5},'race-view']);

  }
  if(own&&Math.hypot(x-own.x,z-own.z)<4.7)A.push(['🚗 '+C.models[own.model].name+' 탑승',board,'race-board']);
  if(C.shopNear(x,z))A.push(['🚘 렌터카 주문',openRent,'race-rent']);
  return A;
 }
 let lastInput={gas:0,steer:0,brake:false};
 function camera(p,dt){
  if(driving&&own){const yaw=own.yaw;
   if(!driveControl){driveControl={dist:camDist,pitch:camPitch,fov:scene.camera.fov};setCameraPreset(defaultCam);driveCameraYaw=yaw;cameraReady=false;}
   if(!cameraReady)driveCameraYaw=yaw;else driveCameraYaw+=C.angle(yaw,driveCameraYaw)*(1-Math.exp(-dt*(6.8)));
   const q=camPresets[camMode],portrait=innerWidth/innerHeight<.8,desiredFov=q.fov===null?(window.BASE_FOV||driveControl.fov):(portrait?Math.max(68,q.fov+8):q.fov);
   if(Math.abs(scene.camera.fov-desiredFov)>.1){scene.camera.fov=desiredFov;scene.camera.updateProjectionMatrix()}
   const speed=own.speed||0,bus=C.models[own.model]?.kind==='bus',baseX=q.x+speed*q.xs+(bus?1.8:0),baseY=q.y+speed*q.ys+(bus?1.15:0);
   updateOrbit(speed,performance.now(),dt,q);
   const pitch=C.clamp(Math.atan2(baseY,baseX)+camPitch-q.pitch,.055,1.18),dist=Math.hypot(baseX,baseY)*C.clamp(camDist/5.5,.36,1.82);
   const orbit=driveCameraYaw+camYaw,fx=Math.sin(orbit),fz=Math.cos(orbit);
   const cx=p.x-fx*dist*Math.cos(pitch),cz=p.z-fz*dist*Math.cos(pitch),cy=Math.max(p.y+dist*Math.sin(pitch),heightAt(cx-C.OFFSET,cz)+q.clear);
   const tx=p.x+fx*(q.look+speed*q.ls),tz=p.z+fz*(q.look+speed*q.ls),ty=p.y+(bus?1.65:1.0);
   const target=camTarget.set(cx,cy,cz),eye=cam.object3D.position;if(!cameraReady||eye.distanceTo(target)>65)eye.copy(target);else eye.lerp(target,1-Math.exp(-dt*8));
   cameraOcclusion(p,eye,ty);cam.object3D.lookAt(2*eye.x-tx,2*eye.y-ty,2*eye.z-tz);
  }else{
   if(driveControl){camDist=driveControl.dist;camPitch=driveControl.pitch;scene.camera.fov=driveControl.fov;scene.camera.updateProjectionMatrix();camYaw=(own?.yaw??myYaw)+Math.PI;driveControl=null;cameraReady=false;setCameraPresetLabelOnly();}
   const tilt=Math.min(camPitch,0),y=p.y+1.05,d=camDist*Math.cos(Math.max(0,camPitch)),cx=p.x+Math.sin(camYaw)*d,cz=p.z+Math.cos(camYaw)*d,cy=Math.max(y+camDist*Math.sin(camPitch),heightAt(cx-C.OFFSET,cz)+1.5),eye=cam.object3D.position,target=camTarget.set(cx,cy,cz);
   if(drivingRide||!cameraReady||eye.distanceTo(target)>20)eye.copy(target);else eye.lerp(target,1-Math.exp(-dt*10));cameraOcclusion(p,eye,y);cam.object3D.lookAt(2*eye.x-p.x,2*eye.y-y+Math.tan(tilt*2.87)*d,2*eye.z-p.z);
  }
  if(sharedSky)sharedSky.position.set(cam.object3D.position.x-C.OFFSET,cam.object3D.position.y,cam.object3D.position.z);
  if(hanBackdrop)hanBackdrop.position.set(cam.object3D.position.x-C.OFFSET,cam.object3D.position.y,cam.object3D.position.z);cameraReady=true;
 }
 function setCameraPresetLabelOnly(){camMode=defaultCam;cameraLabel()}
 function battleOverlay(r,now){
  const el=HUD?.querySelector('#raceBattleOverlay');if(!el)return;
  let label='',value='',mode='';
  if(r?.winner){
   if(winnerKey!==r.key){winnerKey=r.key;winnerAt=now}
   if(now-winnerAt<5600){label='우승자';value=r.winner.nick;mode='winner'}
  }else if(r?.phase==='countdown'){
   label='출발 대기';value=String(C.clamp(Math.ceil((r.start-Date.now()-serverClock)/1000),1,3));mode='count';
  }else if(r?.phase==='run'&&Date.now()+serverClock-r.start<1250){label='';value='START!';mode='start'}
  el.hidden=!value;
  if(value){el.dataset.mode=mode;const l=el.querySelector('#raceBattleLabel'),v=el.querySelector('#raceBattleValue');if(l.textContent!==label)l.textContent=label;if(v.textContent!==value)v.textContent=value}
 }
 function setMapMode(mode){
  mapMode=mode;const b=HUD.querySelector('#raceMapToggle');
  b.dataset.mode=['map','mirror','off'][mode];b.setAttribute('aria-label',['미니맵 · 다음: 백미러','백미러 · 다음: 끄기','꺼짐 · 다음: 미니맵'][mode]);
  map.hidden=mode===2;map.width=mode===1?160:224;map.height=mode===1?100:224;
  b.querySelector('.race-mirror-label').hidden=mode!==1;b.querySelector('.race-map-off').hidden=mode!==2;
  if(mirror)mirror.plane.visible=false;mirrorAt=-Infinity;hudAt=-Infinity;
 }
 function disposeMirror(){
  if(!mirror)return;mirror.plane.removeFromParent();mirror.plane.geometry.dispose();mirror.plane.material.dispose();mirror.target.dispose();mirror=null;mirrorAt=-Infinity;
 }
 function updateMirror(now){
  if(mapMode!==1||!driving||!own||HUD.hidden||document.hidden||menu||document.body.classList.contains('photoMode')){if(mirror)mirror.plane.visible=false;return;}
  const r=scene.renderer,main=scene.camera,cv=r?.domElement;if(!r?.isWebGLRenderer||!main?.isPerspectiveCamera||!cv)return;
  if(!mirror){
   const target=new T.WebGLRenderTarget(160,100,{depthBuffer:true}),cam=new T.PerspectiveCamera(74,1.6,.15,115),plane=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:target.texture,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide}));
   plane.frustumCulled=false;plane.renderOrder=10000;main.add(plane);mirror={target,cam,plane,viewport:new T.Vector4(),scissor:new T.Vector4()};
  }
  const {target,cam,plane,viewport,scissor}=mirror;
  if(plane.parent!==main)main.add(plane);
  const a=map.getBoundingClientRect(),b=cv.getBoundingClientRect(),depth=1.4,hh=Math.tan(main.fov*Math.PI/360)*depth,hw=hh*main.aspect;
  if(!a.width||!b.width||!b.height){plane.visible=false;return;}
  plane.position.set(((a.left+a.width/2-b.left)/b.width*2-1)*hw,(1-(a.top+a.height/2-b.top)/b.height*2)*hh,-depth);
  plane.scale.set(-a.width/b.width*2*hw,a.height/b.height*2*hh,1);plane.visible=true;
  if(now-mirrorAt<250)return;mirrorAt=now;plane.visible=false;
  const m=C.models[own.model]||C.models[0],sn=Math.sin(own.yaw),cs=Math.cos(own.yaw),dist=m.l/2+.25;
  cam.position.set(C.OFFSET+own.x-sn*dist,own.y+Math.min(m.h,1.65)+.18,own.z-cs*dist);
  cam.lookAt(cam.position.x-sn*20,cam.position.y-.25,cam.position.z-cs*20);
  const previous=r.getRenderTarget(),scissorTest=r.getScissorTest();r.getViewport(viewport);r.getScissor(scissor);
  try{r.setRenderTarget(target);r.setViewport(0,0,160,100);r.setScissorTest(false);r.clear();r.render(scene.object3D,cam)}
  finally{r.setRenderTarget(previous);r.setViewport(viewport);r.setScissor(scissor);r.setScissorTest(scissorTest);plane.visible=true;}
 }
 function ui(p,now){
  if(!HUD||now-hudAt<100)return;hudAt=now;
  updateSignals();
  const r=currentRace();battleOverlay(r,now);showGuide(r);if(invite&&Date.now()+serverClock>invite.expires){invite=null;refreshAct(true)}if(!driving||!own)return;
  const entry=r?.results.find(e=>e.id===sock.id),n=C.nearest(p.x-C.OFFSET,p.z),c=C.courseBy(r?.course??n.course);viewCourse=c.id;
  const put=(id,v)=>{const e=document.getElementById(id);if(e&&e.textContent!==String(v))e.textContent=v};
  put('raceSpeed',Math.round((own.speed||0)*3.6));put('raceTrack',C.destination(c,r?r.reverse:Math.cos(own.yaw-n.yaw)<0));
  const progress=r?entry?.progress||0:0,elapsed=r?.phase==='run'||r?.phase==='done'?Math.max(0,(entry?.finished||Date.now()+serverClock)-r.start):0;
  put('raceSub',r?.phase==='countdown'?'출발 '+Math.max(1,Math.min(3,Math.ceil((r.start-Date.now()-serverClock)/1000)))+'초 전':r?.winner?'우승자 · '+r.winner.nick:r?.phase==='done'?(entry?.finished?'완주 · '+(r.results.findIndex(e=>e.id===sock.id)+1)+'위':'배틀 종료'):r?'배틀 · '+Math.round(100*C.clamp(progress/c.len,0,1))+'%':C.models[own.model].name+' · 자유 주행');
  put('raceDistance',r?(Math.max(0,c.len-progress)/1000).toFixed(2)+' km 남음':'');
  put('raceTime',r&&elapsed?String(Math.floor(elapsed/60000)).padStart(2,'0')+':'+String(Math.floor(elapsed/1000)%60).padStart(2,'0')+'.'+Math.floor(elapsed%1000/100):'');




  const rank=HUD.querySelector('#raceRank'),key=r?r.results.map(e=>[e.id,e.nick,!!e.finished,!!e.forfeit]).flat().join('|'):'';
  if(key!==rankKey){rankKey=key;rank.replaceChildren();if(r){for(const [i,e] of r.results.entries()){const row=document.createElement('div');row.className=e.id===sock.id?'own':'';row.textContent=(i+1)+'  '+e.nick+(e.finished?' ✓':e.forfeit?' · 기권':'');rank.appendChild(row)}}}
  if(mapMode!==0)return;
  const g=mapCtx,w=map.width,h=map.height,x=p.x-C.OFFSET,z=p.z,scale=.85,yaw=own.yaw,sy=Math.sin(yaw),cy=Math.cos(yaw);
  const proj=(a,b)=>{const dx=a-x,dz=b-z;return [w/2+(-dx*cy+dz*sy)*scale,h/2-(dx*sy+dz*cy)*scale]};
  g.clearRect(0,0,w,h);g.lineJoin='round';g.lineCap='round';
  const radius=Math.hypot(w,h)/(2*scale)+12;
  function trace(road,color,width){
   if(!mapBase)mapBase=new Map();let chunks=mapBase.get(road.id);
   if(!chunks){chunks=[];const samples=road.samples;for(let start=0;start<samples.length-1;start+=40){
    const end=Math.min(start+40,samples.length-1),points=[];for(let j=start;j<end;j+=2)points.push(samples[j]);points.push(samples[end]);
    const bounds=[Math.min(...points.map(q=>q.x)),Math.max(...points.map(q=>q.x)),Math.min(...points.map(q=>q.z)),Math.max(...points.map(q=>q.z))];
    const path=typeof Path2D==='undefined'?null:new Path2D();if(path){path.moveTo(points[0].x,points[0].z);for(const q of points.slice(1))path.lineTo(q.x,q.z)}
    chunks.push({bounds,points,path});
   }mapBase.set(road.id,chunks)}
   g.strokeStyle=color;
   for(const {bounds,points,path} of chunks){if(bounds[1]<x-radius||bounds[0]>x+radius||bounds[3]<z-radius||bounds[2]>z+radius)continue;
    if(path){g.save();g.setTransform(-cy*scale,-sy*scale,sy*scale,-cy*scale,w/2+(x*cy-z*sy)*scale,h/2+(x*sy+z*cy)*scale);g.lineWidth=width/scale;g.stroke(path);g.restore();}
    else{g.beginPath();g.moveTo(...proj(points[0].x,points[0].z));for(const q of points.slice(1))g.lineTo(...proj(q.x,q.z));g.lineWidth=width;g.stroke()}
   }
  }
  for(const road of C.roads){trace(road,'#15252a',road.local?5:9);trace(road,'#d1dacb',road.local?2:4)}

  if(r&&r.phase!=='done')trace(c,'#6df4be',5);
  for(const a of C.lots){const [u,v]=proj(a.x,a.z);g.fillStyle='#53646a';g.fillRect(u-6,v-6,12,12);g.fillStyle='white';g.font='bold 11px Arial';g.fillText('P',u-4,v+4)}
  for(const car of serverCars.values())if(car.id!==sock.id){const [u,v]=proj(car.x,car.z);g.fillStyle=car.color;g.beginPath();g.arc(u,v,4,0,Math.PI*2);g.fill();g.strokeStyle='#203238';g.lineWidth=1;g.stroke()}
  g.save();g.translate(w/2,h/2);g.beginPath();g.moveTo(0,-11);g.lineTo(7,7);g.lineTo(0,4);g.lineTo(-7,7);g.closePath();g.lineWidth=3;g.strokeStyle='#182e33';g.stroke();g.fillStyle='#ffe2a0';g.fill();g.restore();
 }
 function tick(p,dt){
  if(!C.inside(p.x)){if(active)clear();return false;}
  if(!active)focus();if(!cabs)buildCabs();const now=performance.now(),ready=joined&&document.getElementById('entry').classList.contains('hidden')&&!typing()&&!menu;
  if(menu&&document.getElementById('orderMenu').classList.contains('hidden')){if(menuKind==='course')sock?.emit('race:cancelBattle',()=>{});closeRent()}
  document.body.classList.toggle('raceDriving',driving);Pedals.hidden=!driving||!compact();buttonState();updateTime();myAv.object3D.visible=!driving;
  const riding=animateLifts(p);drivingRide=riding;worldBudget(p,now);document.body.classList.toggle('raceLift',riding);
  if(riding){silenceMotor();walkTarget=null;myAv._h?.play('Idle_Loop');moving=false}
  else if(driving&&own){
   const steer=ready?(Math.abs(joyX)>.09?joyX:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))):0;
   const gas=ready?((touch.reverse||keys.KeyS||keys.ArrowDown?-1:Number(!!(touch.gas||window.RUN_HOLD||keys.KeyW||keys.ArrowUp)))):0;
   const input={steer,gas,brake:!ready||!!(touch.brake||keys.Space||driftActive(now)&&gas>0)};lastInput=input;
   const r=currentRace();if(r?.phase==='countdown'){input.gas=0;input.steer=0;input.brake=true}
   if(r?.phase==='countdown'){own.speed=own.vx=own.vz=own.slip=0;}
   else if(now-lastSnap<850){
    C.step(own,input,dt);collisionPulse(own.impact||0);
    if(correction){const k=1-Math.exp(-dt*17),dx=correction.x*k,dz=correction.z*k,dy=correction.yaw*k,at=C.driveSurface(own,own.x+dx,own.z+dz,own.yaw+dy);
     if(at.valid){own.x+=dx;own.z+=dz;own.y=at.y;own.yaw+=dy;}else if(C.driveSurface(own,own.x,own.z,own.yaw+dy).valid){own.yaw+=dy;}correction.x-=dx;correction.z-=dz;correction.yaw-=dy;}
   }audioBus?.update(own,input);p.set(C.OFFSET+own.x,own.y,own.z);myYaw=own.yaw;
   if(now-sendAt>65){sendAt=now;sock.emit('race:input',input);}
  }else{
   silenceMotor();const cars=walkCars();let mx=0,mz=0,walk=false;if(ready){const f=Math.abs(joyY)>.08?-joyY:Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown)),r=Math.abs(joyX)>.08?joyX:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft));mx=-Math.sin(camYaw)*f+Math.cos(camYaw)*r;mz=-Math.cos(camYaw)*f-Math.sin(camYaw)*r;}
   if(Math.hypot(mx,mz)>.08){walkTarget=null;if(mySeat)stand()}
   else if(ready&&walkTarget&&!mySeat){const dx=walkTarget.x-p.x,dz=walkTarget.z-p.z,d=Math.hypot(dx,dz);if(d<.24)walkTarget=null;else{mx=dx/d;mz=dz/d}}
   const l=Math.hypot(mx,mz);
   if(l>.08&&!mySeat){
    const step=dt*(keys.ShiftLeft||keys.ShiftRight||window.RUN_HOLD?6:4)/Math.max(1,l),ox=p.x-C.OFFSET,oz=p.z,x=ox+mx*step,z=oz+mz*step;
    const tryMove=(a,b)=>{const f=C.walkSurface(a,b,.22,true);if(!f.valid||C.walkCarBlocked(cars,ox,oz,a,b,Math.max(f.y,p.y)))return false;p.x=a+C.OFFSET;p.z=b;return true;};
    walk=tryMove(x,z)||tryMove(x,oz)||tryMove(ox,z);myYaw+=C.angle(Math.atan2(mx,mz),myYaw)*Math.min(1,dt*12);
   }
   const lot=C.lotAt(p.x-C.OFFSET,p.z);
   const ground=C.walkSurface(p.x-C.OFFSET,p.z,0,true),onCar=ground.valid&&p.y>ground.y+.35;NightSeats.release(p);
   if(lot?.top&&!mySeat&&!menu&&!walk&&!air&&!onCar&&ready&&!walkTarget){
    seatIdle+=dt;
    if(seatIdle>NightSeats.wait){const chair=NightSeats.idle(p,C.cafeSeats);if(chair)sit(chair);seatIdle=0}
   }else seatIdle=0;
   if(lot&&!mySeat&&!menu&&!air&&!onCar&&ready)NightSeats.door(p,lot.taxi,lot.taxi.table);
   if(!mySeat&&ground.valid){const floor=C.walkCarFloor(cars,p.x-C.OFFSET,p.z,p.y,ground.y);
    if(air||jumpSpeed>0||p.y>floor+.24){jumpSpeed-=12*dt;const next=p.y+jumpSpeed*dt;
     if(jumpSpeed<=0&&next<=floor){p.y=floor;air=jumpSpeed=0;}else{p.y=Math.max(ground.y,next);air=Math.max(.001,p.y-floor)}
    }else{p.y=floor;air=jumpSpeed=0;}
   }
   else{air=jumpSpeed=0;walkTarget=null}
   myAv.object3D.rotation.y=myYaw;myAv._h?.play(mySeat?'Sitting_Idle_Loop':walk?'Walk_Loop':'Idle_Loop');moving=walk;myDance=0;
   if(now-sendAt>100&&joined&&!mySeat){sendAt=now;sock.emit('race:walk',{x:p.x-C.OFFSET,z:p.z,y:p.y,yaw:myYaw});}
  }
  showCars(dt);camera(p,dt);ui(p,now);updateMirror(now);return true;
 }
 function isDriver(id){return !!serverCars.get(id)?.driving}
 function tap(x,y){
  if(!active||driving||menu||typing()||!joined||rides.some(r=>r.id===sock?.id))return;
  if(mySeat)stand();
  const r=scene.canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},scene.camera);
  const target=new T.Vector3(),p=rig.object3D.position;
  if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-p.y),target)&&C.surface(target.x-C.OFFSET,target.z,.22).valid)walkTarget=target;
 }
 window.Racing={jump,enter,leave,connect,tick,actions,closeTopMenu,inside:C.inside,isDriver,liftPose,tap,get active(){return active},get driving(){return driving},get menu(){return menu}};
})();
