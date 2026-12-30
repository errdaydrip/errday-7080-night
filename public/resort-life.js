window.ResortLife=(()=>{
 const T=THREE,items=new Map();
 const drinks={whiskey:{name:'위스키'},cocktail:{name:'칵테일'}};
 const colors=[0xff5266,0xffcb58,0x56e9e1,0xab87ff,0xff86c8,0x62bdff];
 let pending,job,bar,stall,worker,mode,ac;
 // 포차 주문 메뉴(#orderMenu)와 같은 디자인으로 표시
 const menu=document.getElementById('orderMenu');
 function closeMenu(){if(mode){mode=null;menu.classList.add('hidden');}}
 function order(atBar){
  mode=atBar?mySeat:'cart';
  menu.querySelector('.ohead').firstChild.textContent=atBar?'🍸 BAR 음료 주문 ':'🎆 폭죽/불꽃놀이 ';
  const L=menu.querySelector('.olist');L.replaceChildren();
  const choices=atBar?drinks:Coast.fireworks;
  for(const k of Object.keys(choices)){
   const b=document.createElement('button');b.type='button';b.textContent=choices[k].name;
   b.onclick=e=>{e.stopPropagation();closeMenu();socket.emit(atBar?'barOrder':'sparkOrder',k)};
   L.append(b);
  }
  menu.classList.remove('hidden');
 }
 menu.querySelector('#orderClose').addEventListener('click',()=>{mode=null});
 socket.on('barQueued',seat=>{pending=seat;refreshAct(true)});
 socket.on('barJob',data=>{
  job=data&&{...data,z:-.5+1.4*Number(data.seat.slice(4)),start:performance.now(),from:bar?.position.z??2.3};
 });
 function clear(id){
  const old=items.get(id);
  if(old?.prop)old.prop.removeFromParent();
  items.delete(id);
 }
 socket.on('disconnect',()=>{pending=null;job=null;for(const id of items.keys())clear(id);closeMenu()});
 socket.on('sparkItem',({id,kind,elapsed,shots,yaw})=>{
  if(!kind)clear(id);
  else {
   const it=items.get(id)||{kind};
   it.start=elapsed==null?null:performance.now()-elapsed;
   if(it.kind!==kind){it.kind=kind;it.shown=0;}
   if(kind==='volley')it.shots=shots||0;else it.shots=0;
   if(Number.isFinite(yaw)){it.yaw=yaw;if(kind==='volley'&&shots)(it.yaws??=[])[shots-1]=yaw;}
   it.last=-1;items.set(id,it);
  }
  if(id===myId)refreshAct(true);
 });
 function actions(){
  if(isBarSeat()&&!GLASSES[mySeat])return pending===mySeat?[['음료 준비 중',null,'lbl']]:[['🛎 주문',()=>order(true),'bar-order']];
  const p=rig.object3D.position;
  if(mySeat||myCarry||!Coast.inside(p.x))return;
  const it=items.get(myId);
  if(!it)return Coast.atCart(p.x,p.z)?[['🛎 주문',()=>order(false),'fire-order']]:null;
  const volley=it.kind==='volley',left=6-(it.shots||0);
  const label=Coast.fireworks[it.kind].name+(volley?' '+left+'발':'');
  return [[label,(it.start===null||(volley&&left>0))?()=>{
   try{ac=Gwangalli.audioContext()||ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
   socket.emit('ignite',myAv?.object3D?.rotation.y??myYaw);
  }:null,'fire-use']];
 }
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,16),mats=new Map();
 function part(parent,color,x,y,z,w,h,d,geo=cube){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color}));
  geo.userData.shared=mats.get(color).userData.shared=true;
  const m=new T.Mesh(geo,mats.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 function human(g,x,z,style,outfit,yaw){
  const holder=new T.Group();holder.position.set(x,0,z);holder.rotation.y=yaw;g.add(holder);
  return makeHuman({object3D:holder},{gender:'m',skin:'#dfaa82',style,outfit,beard:style==='suit'?0:1}).then(h=>{
   h.play('Idle_Loop');HUMANS.add(h);return h;
  });
 }
 let seller;
 function build(){
  bar=new T.Group();bar.position.set(10.91,0,2.3);scene.object3D.add(bar);
  human(bar,0,0,'suit','#191931',-Math.PI/2).then(h=>worker=h);
  stall=new T.Group();stall.position.set(Coast.cart.x,0,Coast.cart.z);scene.object3D.add(stall);
  human(stall,1.56,0,'disco','#dc5039',Math.PI).then(h=>seller=h);
  const box=(...args)=>part(stall,...args);
  box(0x192445,0,.61,0,2.12,.59,.84);
  box(0xffc46c,0,.94,0,2.28,.1,.97);
  for(const s of [-1,1]){
   box(0xffc46c,s,1.59,0,.05,1.36,.05);
   for(const x of [-.78,.78]){
    box(0x20213d,x,.24,s*.4,.24,.12,.24,cyl).rotation.x=Math.PI/2;
    box(0xe79a4a,x,.24,s*.47,.09,.02,.09,cyl).rotation.x=Math.PI/2;
   }
  }
  for(let i=-5;i<=5;i++)box(i%2?0xfff1ca:0xef4255,i*.21,2.26,0,.211,.15,1.21);
  for(let i=0;i<14;i++)box(colors[i%6],(i-6.5)*.135,1.13,0,.054,.31+.17*(i%3),.054,cyl);
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#222448';ctx.fillRect(0,0,768,144);
  ctx.strokeStyle='#ffbd59';ctx.lineWidth=8;ctx.strokeRect(7,7,754,130);
  ctx.fillStyle='#ffe6ac';ctx.textAlign='center';ctx.font='900 91px sans-serif';ctx.fillText('폭죽/불꽃놀이',384,104,705);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  for(const s of [-1,1]){
   const m=new T.Mesh(new T.PlaneGeometry(2.24,.42),new T.MeshBasicMaterial({map}));
   m.position.set(0,1.97,s*.52);m.rotation.y=s<0?Math.PI:0;stall.add(m);
  }
 }
 const q=new T.Quaternion(),tilt=new T.Quaternion(),upAxis=new T.Vector3(0,1,0),aim=new T.Vector3();
 const lean=Math.tan(Math.PI/10);
 function pose(c,id){
  const it=items.get(id);if(!it)return;
  const arm=c.arms[0],hand=arm.children[0];
  arm.rotation.set(-1.42,0,-.25);
  if(!it.prop){
   const g=it.prop=new T.Group(),wire=it.kind==='wire',rocket=it.kind==='rocket';
   const r=wire?.007:rocket?.012:.048;
   const paint=it.kind==='fountain'?0x097c94:0xb12755;
   part(g,0x253052,0,-.021,0,wire?.017:.031,.162,wire?.017:.031,cyl);
   if(wire)it.fuel=part(g,0xd29a52,0,.26,0,.015,.36,.015,cyl);
   part(g,wire?0xbfc7d3:rocket?0xc99954:paint,0,.17,0,r,.55,r,cyl);
   if(!wire&&!rocket){
    for(const y of [.092,.116,.38,.426])part(g,0xffd370,0,y,0,.051,.014,.051,cyl);
    part(g,0x252640,0,.445,0,.041,.009,.041,cyl);
    for(let i=0;i<6;i++){
     const a=i*Math.PI/3;
     part(g,0xffedac,.048*Math.sin(a),.25,.048*Math.cos(a),.024,.044,.009).rotation.set(0,a,.76,'YXZ');
    }
    if(it.kind==='fountain')part(g,0xffb646,0,.391,0,.072,.105,.072,cone);
   }
   if(rocket){
    it.shell=new T.Group();g.add(it.shell);
    part(it.shell,0x34bbd9,0,.41,0,.053,.21,.053,cyl);
    for(const y of [.33,.48])part(it.shell,0xffd36c,0,y,0,.055,.023,.055,cyl);
    part(it.shell,0xfa365d,0,.56,0,.082,.12,.082,cone);
   }
  }
  if(it.prop.parent!==hand){hand.add(it.prop);it.prop.position.set(0,-.24,0)}
  // Keep the tilt aligned with travel-facing yaw, independent of wrist animation.
  aim.set(0,0,1).applyQuaternion(c.root.getWorldQuaternion(q));aim.y=0;
  aim.normalize().multiplyScalar(lean);aim.y=1;aim.normalize();
  tilt.setFromUnitVectors(upAxis,aim);
  it.prop.quaternion.copy(hand.getWorldQuaternion(q)).invert().multiply(tilt);
 }
 const cone=new T.ConeGeometry(1,1,12);
 function sound(kind,gain){
  const a=ac||Gwangalli.audioContext();if(!a||muted||gain<.001)return;
  const t=a.currentTime,whistle=kind==='whistle',boom=kind==='boom',len=whistle?2.1:boom?.82:kind==='pop'?.18:.045;
  const env=a.createGain();env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(gain*.8,t+.006);
  env.gain.exponentialRampToValueAtTime(.0001,t+len);env.connect(a.destination);
  let src;
  if(whistle){
   src=a.createOscillator();src.frequency.setValueAtTime(1150,t);src.frequency.exponentialRampToValueAtTime(3200,t+len);
   env.gain.setValueAtTime(gain*.8,t+1.92);src.connect(env);
  }else{
   const b=a.createBuffer(1,Math.ceil(a.sampleRate*len),a.sampleRate),d=b.getChannelData(0);
   for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   src=a.createBufferSource();src.buffer=b;
   const filter=a.createBiquadFilter();filter.frequency.value=boom?680:kind==='pop'?1700:7400;
   src.connect(filter);filter.connect(env);
  }
  src.start(t);src.stop(t+len);
 }
 const particles=[],capacity=3200,geo=new T.BufferGeometry();
 for(const key of ['position','color'])geo.setAttribute(key,new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage));
 const sprite=document.createElement('canvas');sprite.width=sprite.height=64;
 const brush=sprite.getContext('2d'),halo=brush.createRadialGradient(32,32,0,32,32,32);
 for(const [r,a] of [[0,1],[.22,1],[.42,.52],[.68,.14],[1,0]])halo.addColorStop(r,'rgba(255,255,255,'+a+')');
 brush.fillStyle=halo;brush.fillRect(0,0,64,64);
 const cloud=new T.Points(geo,new T.PointsMaterial({map:new T.CanvasTexture(sprite),size:.32,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 cloud.frustumCulled=false;cloud.visible=false;cloud.renderOrder=20; // 투명한 바닷물보다 나중에 그림
 const palette=colors.map(n=>new T.Color(n)),gold=new T.Color(0xffbd44);
 const ivory=new T.Color(0xfff3ce);
 function spark(pos,vel,life,color,gravity=6){
  if(particles.length<capacity)particles.push({p:pos.clone(),vel,color,life,ttl:life,gravity});
 }
 function spray(pos,n,v,life,color){
  for(let i=0;i<n&&particles.length<capacity;i++){
   const vel=new T.Vector3().randomDirection().multiplyScalar(v*(.45+.55*Math.random()));
   spark(pos,vel,life*(.65+.35*Math.random()),color);
  }
 }
 function bloom(at,rocket,i){
  // A spherical shell with tapered rays and a gold core.
  const count=rocket?78:34,steps=rocket?7:4;
  for(let j=0;j<count&&particles.length<capacity;j++){
   const y=1-2*(j+.5)/count,r=Math.sqrt(1-y*y),a=j*2.39996+i;
   const dir=new T.Vector3(r*Math.cos(a),y,r*Math.sin(a));
   const speed=(rocket?4.85:2.75)*(.87+.13*Math.random()),life=(rocket?1.58:.92)*(.82+.18*Math.random());
   for(let n=0;n<steps;n++){
    const k=n/steps;
    spark(at,dir.clone().multiplyScalar(speed*(1-k*.46)),life*(1-k*.44),n===0?ivory:palette[rocket?(j%2?3:2):i%6],3.7);
   }
  }
  spray(at,rocket?100:34,rocket?2.5:1.5,rocket?1.15:.68,gold);
 }
 function draw(dt){
  const {position,color}=geo.attributes;
  for(let i=particles.length-1;i>=0;i--){
   const s=particles[i];s.ttl-=dt;
   if(s.ttl<=0){particles[i]=particles.at(-1);particles.pop();continue}
   s.vel.y-=s.gravity*dt;s.p.addScaledVector(s.vel,dt);
  }
  cloud.visible=!!particles.length;if(!cloud.visible)return;
  particles.forEach(({p,color:c,ttl,life},i)=>{
   const f=1.38*Math.min(1,ttl/life*2.2)*(ttl<.32?.72+.28*Math.sin(ttl*49+i):1);
   position.setXYZ(i,p.x,p.y,p.z);color.setXYZ(i,c.r*f,c.g*f,c.b*f);
  });
  geo.setDrawRange(0,particles.length);position.needsUpdate=color.needsUpdate=true;
 }
 const flights=[];
 const flare=new T.Mesh(new T.SphereGeometry(.108,10,8),new T.MeshBasicMaterial({color:0xffed9d}));
 flare.visible=false;
 const shotCloud=new T.Group();
 let focus=null;
 function effects(p,t,dt){
  focus=null;
  for(const [id,it] of items){
   if(it.start===null||!it.prop)continue;
   const age=(t-it.start)/1000,k=it.kind;
   const tip=it.prop.localToWorld(new T.Vector3(0,k==='wire'?Math.max(.08,.44-.36*age/9.5):k==='rocket'?.51:.45,0));
   const gain=Math.max(0,1-tip.distanceTo(p)/32);
   if(id===myId&&k==='fountain'){
    const remaining=Coast.fireworks[k].ms/1000-age;
    focus={at:tip.clone().add(new T.Vector3(0,1.3,0)),mix:Math.max(0,Math.min(.85,age*2,remaining*2))};
   }
   if(k==='wire'||k==='fountain'){
    const wire=k==='wire';
    if(wire){it.fuel.scale.y=Math.max(.001,.36*(1-age/9.5));it.fuel.position.y=.08+it.fuel.scale.y/2}
    if(gain&&age-it.last>.035){
     it.last=age;
     if(wire){
      spray(tip,5,1.25,.24,gold);spray(tip,3,.36,.12,ivory);
      if(Math.random()<.22)spray(tip,4,1.8,.33,ivory);
     }else{
      const axis=new T.Vector3(0,1,0).applyQuaternion(it.prop.getWorldQuaternion(q));
      const hue=palette[Math.floor(age*1.5)%6];
      for(let n=0;n<18;n++){
       const vel=new T.Vector3().randomDirection().multiplyScalar(.45+Math.random()*1.23);
       vel.addScaledVector(axis,3.4+Math.random()*3.7);
       spark(tip,vel,.78+Math.random()*.46,n%4===0?ivory:n%2?gold:hue,9.6);
      }
     }
     sound('crackle',gain*(wire?.045:.103));
    }
   }else{
    const rocket=k==='rocket';
    if(k==='volley'){
     // 누를 때마다 서버가 올린 shots 만큼만 한 발씩 발사
     it.shown=it.shown||0;
     while(it.shown<(it.shots||0)){
      const i=it.shown++;
      if(!gain)continue;
      sound('pop',gain*.47);
      const light=flare.clone();light.visible=true;shotCloud.add(light);
      flights.push({origin:tip.clone(),id,t0:t,rocket:false,i,gain,light,yaw:it.yaws?.[i]??it.yaw??0});
     }
    } else
    while(it.shots<(rocket?1:6)&&age>=it.shots*.65){
     const i=it.shots++,delay=age-i*.65;
     if(rocket)it.shell.visible=false;
     if(id===myId)refreshAct(true);
     if(delay>(rocket?2.1:.72)||!gain)continue;
     sound(rocket?'whistle':'pop',gain*(rocket?.065:.47));
     const light=flare.clone();light.visible=true;shotCloud.add(light);
     flights.push({origin:tip.clone(),id,t0:t-delay*1000,rocket,i,gain,light,yaw:it.yaw??0});
    }
   }
  }
  for(let j=flights.length-1;j>=0;j--){
   const {origin,id,t0,rocket,i,gain,light,yaw}=flights[j],u=Math.min(1,(t-t0)/(rocket?2100:720));
   // 바라보는 방향으로 비스듬히 앞·위로 날아가 화면 안에서 터짐
   const e=u*(2-u),fwd=(rocket?8:6)*u*(.45+.55*u),side=(rocket?0:Math.sin(i*3.7)*1.6)*u*u;
   const up=(rocket?9:4.6)*e;
   const sx=Math.sin(yaw),sz=Math.cos(yaw);
   const at=new T.Vector3(origin.x+sx*fwd+sz*side,origin.y+up,origin.z+sz*fwd-sx*side);
   if(!mySeat&&myId===id&&rocket){
    const mix=Math.min(1,u*3,Math.max(0,(3.65-(t-t0)/1000)*2));
    if(mix>0)focus={at,mix:mix*.88};
   }
   if(u<1){
    light.position.copy(at);
    const flight=flights[j],prev=flight.prev||origin;
    const dots=Math.min(18,Math.ceil(prev.distanceTo(at)/.055));
    for(let n=0;n<dots;n++)spray(prev.clone().lerp(at,(n+1)/dots),2,.29,.36,n%3?gold:ivory);
    flight.prev=at;continue;
   }
   light.removeFromParent();
   const shot=flights[j];
   if(!shot.burst){
    shot.burst=true;sound('boom',gain*(rocket?.94:.36));
    bloom(at,rocket,i);
   }
   if(!rocket||t-t0>3650)flights.splice(j,1);
  }
  draw(dt);
 }
 function track(camera){
  if(!focus||mySeat)return;
  const original=camera.quaternion.clone();
  camera.lookAt(focus.at);camera.quaternion.slerp(original,1-focus.mix);
 }
 function tick(p,dt){
  if(!bar){build();scene.object3D.add(cloud,shotCloud)}
  const sea=Coast.inside(p.x),t=performance.now();
  if(mode&&(mode==='cart'?(mySeat||myCarry||!Coast.atCart(p.x,p.z)):mode!==mySeat||GLASSES[mode]))closeMenu();
  if(mySeat!==pending||GLASSES[pending])pending=null;
  bar.visible=p.x>-400&&!sea;stall.visible=sea;
  if(seller)seller.culled=!sea;
  if(worker){
   worker.culled=!bar.visible;
   const u=job?Math.min(1,(t-job.start)/job.walk):1;
   if(job)bar.position.z=job.from+(job.z-job.from)*u;
   bar.position.y=window.heightAt?window.heightAt(bar.position.x,bar.position.z):(window.BAR_PLAT?.h??.6); // 단상(0.6m) 위에 서 있고, 끝 계단에서는 계단 높이
   const anim=u<1?'Walk_Loop':'Idle_Loop';
   if(worker.cur!==anim)worker.play(anim);
   bar.rotation.y=u<1?(job.z>job.from?Math.PI/2:-Math.PI/2):0;
   if(job&&u===1&&!job.poured){job.poured=true;worker.drink('pour')}
  }
  if(sea)effects(p,t,dt);
  else{focus=null;cloud.visible=false;if(flights.length)shotCloud.clear();particles.length=flights.length=0}
 }
 return {actions,pose,tick,track,menuOpen:()=>mode};
})();
