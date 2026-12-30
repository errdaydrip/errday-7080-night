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
 const q=new T.Quaternion();
 function pose(c,id){
  const it=items.get(id);if(!it)return;
  const arm=c.arms[0],hand=arm.children[0];
  arm.rotation.set(-1.42,0,-.25);
  if(!it.prop){
   const g=it.prop=new T.Group(),wire=it.kind==='wire',rocket=it.kind==='rocket';
   const r=wire?.007:rocket?.012:.046;
   if(wire)it.fuel=part(g,0xd29a52,0,.26,0,.015,.36,.015,cyl);
   part(g,wire?0xbfc7d3:rocket?0xc99954:0xe63762,0,.17,0,r,.55,r,cyl);
   if(!wire)part(g,0xffce61,0,.33,0,r*1.1,.063,r*1.1,cyl);
   if(rocket){
    it.shell=new T.Group();g.add(it.shell);
    part(it.shell,0x34bbd9,0,.41,0,.053,.21,.053,cyl);
    part(it.shell,0xfa365d,0,.56,0,.082,.12,.082,cone);
   }
  }
  if(it.prop.parent!==hand){hand.add(it.prop);it.prop.position.set(0,-.24,0)}
  it.prop.quaternion.copy(hand.getWorldQuaternion(q)).invert();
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
 const cloud=new T.Points(geo,new T.PointsMaterial({size:.115,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 cloud.frustumCulled=false;cloud.visible=false;cloud.renderOrder=20; // 투명한 바닷물보다 나중에 그림
 const palette=colors.map(n=>new T.Color(n)),gold=new T.Color(0xffbd44);
 function spray(pos,n,v,life,color,up=0){
  for(let i=0;i<n&&particles.length<capacity;i++){
   const vel=new T.Vector3().randomDirection().multiplyScalar(v*(.45+.55*Math.random()));vel.y+=up*Math.random();
   particles.push({p:pos.clone(),vel,color,life,ttl:life*(.7+.3*Math.random())});
  }
 }
 function draw(dt){
  const {position,color}=geo.attributes;
  for(let i=particles.length-1;i>=0;i--){
   const s=particles[i];s.ttl-=dt;
   if(s.ttl<=0){particles[i]=particles.at(-1);particles.pop();continue}
   s.vel.y-=6*dt;s.p.addScaledVector(s.vel,dt);
  }
  cloud.visible=!!particles.length;if(!cloud.visible)return;
  particles.forEach(({p,color:c,ttl,life},i)=>{
   const f=Math.min(1,ttl/life*2);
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
   const tip=it.prop.localToWorld(new T.Vector3(0,k==='wire'?.44-.36*age/9.5:.45,0));
   const gain=Math.max(0,1-tip.distanceTo(p)/32);
   if(id===myId&&(k==='fountain'||k==='volley')){
    const remaining=Coast.fireworks[k].ms/1000-age;
    focus={at:tip.clone().add(new T.Vector3(0,k==='fountain'?1.65:2.4,0)),mix:Math.max(0,Math.min(.85,age*2,remaining*2))};
   }
   if(k==='wire'||k==='fountain'){
    const wire=k==='wire';
    if(wire){it.fuel.scale.y=Math.max(.001,.36*(1-age/9.5));it.fuel.position.y=.08+it.fuel.scale.y/2}
    if(gain&&age-it.last>.035){
     it.last=age;spray(tip,wire?7:16,wire?.97:1.35,wire?.23:.89,wire?gold:palette[Math.floor(age*3)%6],wire?.6:8);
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
   const e=1-(1-u)*(1-u),fwd=(rocket?15:9)*e,side=(rocket?0:Math.sin(i*3.7)*1.6)*e,up=(rocket?3.6:2.6)*e+.4*Math.sin(Math.PI*u);
   const sx=Math.sin(yaw),sz=Math.cos(yaw);
   const at=new T.Vector3(origin.x+sx*fwd+sz*side,origin.y+up,origin.z+sz*fwd-sx*side);
   if(!mySeat&&rocket&&myId===id)focus={at,mix:Math.min(1,u*3,Math.max(0,(3.65-(t-t0)/1000)*2))};
   if(u<1){
    light.position.copy(at);
    spray(at,9,.45,.35,gold);continue;
   }
   light.removeFromParent();
   const shot=flights[j];
   if(!shot.burst){
    shot.burst=true;sound('boom',gain*(rocket?.94:.36));
    spray(at,rocket?420:90,rocket?3.8:2.2,rocket?1.6:.86,palette[i]);
    spray(at,rocket?190:32,rocket?2.6:1.4,rocket?1.32:.66,gold);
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
