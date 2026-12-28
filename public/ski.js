// Snowfield: local X is measured from the piste centre, Z increases downhill.
window.SkiResort=(()=>{
 const X=-500,top=48,base=248,grade=.30,rail=10,inside=x=>x<-400;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ground=z=>grade*clamp(base-z,0,base-top);
 const gates=Array.from({length:11},(_,i)=>({z:64+17*i,x:Math.sin(i*1.55)*5.6}));
 let shadow,root,sky,flakes,hud,fog,active=false,phase='base',gear='',speed=0,turn=0,air=0,vy=0,time=0,score=0,next=0,clock=0,ride=0;
 let oldPitch,oldDist,result='',panel=false,tab='',previous='';
 const T=THREE, kits=new Map(),movingChairs=[];
 const palette={navy:0x142d51,red:0xe44139,sky:0x009bbb,ice:0xc3e4fa,snow:0xf7fcff,wood:0x9b5543,gold:0xffbd42};
 const {navy,red,ice,snow,wood,gold}=palette;
 function build(){
  root=new T.Group();root.position.x=X;scene.object3D.add(root);
  const hemi=new T.HemisphereLight(0xfffaff,0xbad6ff,0.52),sun=new T.DirectionalLight(0xffedd4,.62);
  sun.position.set(-5,10,5);root.add(hemi,sun,sun.target);
  // Batch the static scenery by shape. No per-tree tick or material allocation.
  const shapes={box:new T.BoxGeometry(),cone:new T.ConeGeometry(1,1,8),pole:new T.CylinderGeometry(1,1,1,10),ball:new T.SphereGeometry(1,12,8)};
  const groups={},tmp=new T.Object3D();
  function put(type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
   (groups[type]??=[]).push([tmp.matrix.clone(),new T.Color(color)]);
  }
  const box=(...a)=>put('box',...a),post=(c,x,y,z,r,h)=>put('pole',c,x,y,z,r,h,r);
  let seed=702;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function sign(title,x,y,z,w,h,bg='#153965',yaw=0){
   const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w);
   const a=c.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,c.width,c.height);a.strokeStyle='#ffffffa6';a.lineWidth=4;a.strokeRect(9,9,c.width-18,c.height-18);
   a.fillStyle='white';a.font='900 '+Math.round(c.height*.58)+'px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(title,384,c.height*.53,710);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));m.position.set(x,y,z);m.rotation.y=yaw;root.add(m);
  }
  const slope=Math.atan(grade);
  box(0xcce7fb,0,29.51,148,140,1,200*Math.hypot(1,grade),slope);
  box(0xcce7fb,0,-.5,298,140,1,100);
  box(0xcce7fb,0,59.5,-2,140,1,100);
  for(let i=0;i<650;i++){
   const z=50+rand()*196;
   box(i%3?0xbdd9ee:0xd9f0ff,(rand()-.5)*23,ground(z)+.04,z,.04+rand()*.16,.01,.6+rand()*2,slope);
  }
  for(let i=0;i<140;i++)box(0xbdd9ee,rand()*40-20,.006,249+rand()*20,.25+rand(),.01,.13);
  // Groomed lanes, slalom flags and safety nets.
  for(const s of [-1,1]){
   box(0x649ac2,s*9,30,148,.13,.022,208.8,slope);
   for(let i=0;i<40;i++){
    const z=50.5+5*i,y=ground(z);
    box(i%2?red:0xf58962,s*12,y+.58,z,.08,.65,5.23,slope);
    post(navy,s*12,y-.2,z-2.5,.063,2.74);
   }
   for(let i=0;i<10;i++){
    const z=58+20*i,y=ground(z);
    post(navy,s*13,y+3,z,.095,6.7);
    box(navy,s*13,y+6.42,z,1.5,.52,.32);box(0xfff4bd,s*13,y+6.42,z+.17,1.36,.4,.05);
   }
  }
  for(const [i,g] of gates.entries()){
   const y=ground(g.z),color=i%2?0x087de3:red;
   for(const s of [-1,1]){
    const x=g.x+s*2.8;post(color,x,y+.88,g.z,.052,1.82);box(color,x+s*.55,y+1.43,g.z,1.12,.66,.05);
    box(snow,x+s*.55,y+1.43,g.z-.035,.66,.094,.025);
   }
   box(0x588db8,g.x,y+.016,g.z,5.5,.015,.18,slope);
  }
  for(const x of [-16,16])for(let i=0;i<105;i++){
   const z=rand()*283+10,c=x+Math.sign(x)*rand()*36,h=3+rand()*8,y=ground(z);
   if(z>245&&Math.abs(c)<24)continue;
   post(wood,c,y+.4,z,.11*h/5,2.5);
   for(let j=0;j<3;j++){
    const r=h*(.24-j*.044),cy=y+h*(.34+j*.216);
    put('cone',j===0?0x145259:0x177175,c,cy,z,r,h*.52,r);
    put('cone',snow,c,cy+h*.064,z,r*.91,h*.45,r*.91);
   }
  }
  for(let i=0;i<54;i++){
   const a=i*2.4,x=Math.sin(a)*(70+rand()*36),z=147+Math.cos(a)*190;
   const h=46+rand()*70,y=ground(z)-14;
   put('cone',i%2?0x58769c:0x455b84,x,y,z,47,h*1.7,47,0,a);
   put('cone',ice,x,y+h*.542,z,17.8,h*.64,17.8,0,a);
  }
  function lodge(x,z,w,color,label){
   box(wood,x,1.94,z,w,3.9,5);
   for(const s of [-1,1]){
    box(color,x+s*w*.254,4.75,z,w*.62,.33,5.9,0,0,-s*.42);
    box(snow,x+s*w*.254,4.99,z,w*.62,.27,5.95,0,0,-s*.42);
    box(navy,x+s*w*.31,1.53,z+2.51,w*.25,1.85,.1);
    for(const j of [-1,1])box(0xffcd73,x+s*w*.31+j*w*.055,1.53,z+2.58,w*.098,1.56,.04);
    box(0x5d3441,x+s*(w*.5-.16),1.95,z+.04,.31,3.94,5.2);
   }
   box(navy,x,1.22,z+2.56,1.55,2.44,.15);box(0xffd690,x,1.7,z+2.65,1.2,1.12,.06);
   box(color,x,2.83,z+2.86,w+.5,.19,1.2,.13);
   box(snow,x,2.96,z+2.86,w+.55,.13,1.25,.13);
   box(navy,x+w*.3,5.3,z-.9,.71,2.15,.73);
   sign(label,x,3.82,z+2.66,w*.8,1.14,color===red?'#c63c32':'#164765');
  }
  lodge(-6,248,8,red,'SHOP');lodge(17,249,7,navy,'LODGE');
  for(let i=0;i<6;i++)box([red,gold,navy][i%3],-9+i*.29,1.04,251.4,.21,2.18,.11,0,0,-.12);
  // Lower terminal and taxi.
  for(const z of [48,248]){
   const y=ground(z);
   for(const s of [-1,1])post(navy,rail+s*2.1,y+4.34,z,.18,8.7);
   box(red,rail,y+9.3,z,5.24,1.32,4.5);box(snow,rail,y+10.06,z,5.38,.29,4.6);
   if(z===248)sign('LIFT ↑',rail+2.1,2.5,z+.2,1.84,.78,'#cf372c');
   sign(z===248?'LIFT  ↑':'SUMMIT',rail,y+9.32,z+2.27,4.85,1.24,'#cf372c');
  }
  const taxiX=9,taxiZ=263;
  box(gold,taxiX,.78,taxiZ,4.55,.88,1.96);
  box(0x253e57,taxiX,1.5,taxiZ,2.79,.86,1.8);box(gold,taxiX,1.96,taxiZ,2.81,.14,1.85);
  box(gold,taxiX,1.43,taxiZ,.13,1.04,1.85);
  for(const s of [-1,1]){
   for(const r of [-1,1])put('pole',navy,taxiX+s*1.42,.49,taxiZ+r*.95,.48,.21,.48,Math.PI/2);
   sign('TAXI',taxiX,2.31,taxiZ+s*.16,1.52,.56,'#c68000',s<0?Math.PI:0);
  }
  for(const s of [-1,1]){post(navy,s*5,2.36,242,.095,4.9);box(red,s*5,.72,242,.52,1.65,.52)}
  sign('FINISH',0,5,242,10.25,1.45,'#126e94',Math.PI);
  sign('ERRDAY   /   SNOW',0,5,242,10.25,1.45,'#126e94');
  // Cable and return chairs.
  for(let z=68;z<248;z+=36){
   post(navy,11.7,ground(z)+3.9,z,.15,8);box(navy,11.7,ground(z)+7.88,z,4.8,.24,.22);
  }
  for(const x of [10,13.4])box(navy,x,37.87,148,.055,.06,209,slope);
  for(let i=0;i<11;i++){
   const m=chair();root.add(m);movingChairs.push(m);
  }
  for(const [type,items] of Object.entries(groups)){
   const mesh=new T.InstancedMesh(shapes[type],new T.MeshLambertMaterial(),items.length);
   items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)});root.add(mesh);
  }
  // A pale winter sky and warm sun behind the ridges.
  sky=new T.Mesh(new T.SphereGeometry(285,40,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 dir;void main(){
    vec3 d=normalize(dir);float r=distance(d,normalize(vec3(-.42,.26,1.)));
    vec3 c=mix(vec3(.97,.81,.69),vec3(.26,.66,.94),smoothstep(-.12,.37,d.y));
    c=mix(c,vec3(.035,.23,.68),smoothstep(.32,1.,d.y));
    gl_FragColor=vec4(mix(c,vec3(1.,.96,.78),1.-smoothstep(.055,.066,r)),1.);
    #include <colorspace_fragment>
   }`
  }));sky.renderOrder=-101;root.add(sky);
  const particles=new T.BufferGeometry(),pos=new Float32Array(3*(IS_MOBILE?380:800));
  for(let i=0;i<pos.length;i++)pos[i]=(rand()-.5)*36;
  particles.setAttribute('position',new T.BufferAttribute(pos,3));
  flakes=new T.Points(particles,new T.PointsMaterial({color:0xffffff,size:.06,transparent:true,opacity:.8,depthWrite:false}));root.add(flakes);
  shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x244877,transparent:true,opacity:.22,depthWrite:false}));
  shadow.scale.set(.36,.54,1);root.add(shadow);
  hud=document.createElement('div');hud.id='skiHud';$('hud').appendChild(hud);
 }
 function part(parent,color,x,y,z,w,h,d,rx=0){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}));
  m.position.set(x,y,z);m.rotation.x=rx;parent.add(m);return m;
 }
 function chair(){
  const g=new T.Group();
  part(g,navy,0,.38,0,1.9,.13,.83);
  part(g,red,0,.76,-.39,1.9,.75,.13);
  for(const s of [-1,1])part(g,navy,s*.89,1.23,-.06,.06,1.85,.06);
  part(g,navy,0,2.13,-.06,1.85,.08,.08);
  part(g,navy,0,2.54,0,.09,.83,.1);
  part(g,navy,0,.8,.45,1.9,.048,.05);
  return g;
 }
 const models=new Map();
 function mount(c,type){
  if(c.snowType===type)return;
  if(c.snowGear){c.root.remove(c.snowGear);c.snowGear=null}
  c.head.rotation.y=0;c.hips.rotation.y=0;c.snowType=type;c.root.rotation.set(0,0,0);
  if(!type)return;
  if(!models.has(type)){
   const g=new T.Group(),lift=type.endsWith('Lift'),board=type.startsWith('board');
   if(lift)g.add(chair());
   const deck=new T.Group();g.add(deck);
   if(lift){deck.position.set(0,.16,.72);deck.rotation.x=.3}
   for(const x of board?[0]:[-.112,.112]){
    const width=board?.365:.126,color=board?0xff4b39:0x0066c5;
    part(deck,color,x,.022,0,width,.054,1.43);
    for(const s of [-1,1]){
     part(deck,color,x,.062,.79*s,width,.056,.19,-s*.43);
     part(deck,gold,x,.055,.58*s,width,.014,.081);
     part(deck,navy,x,.065,.115*s,width*.91,.053,.055);
    }
    if(!board&&!lift){
     const sx=x*3.14;
     part(deck,navy,sx,.32,-.24,.022,.91,.022,.72);
     part(deck,red,sx,.053,-.48,.123,.022,.11);
    }
   }
   // Keep equipment geometry alive when a player changes their outfit.
   g.traverse(m=>{if(m.isMesh){m.geometry.userData.shared=true;m.material.userData.shared=true}});
   models.set(type,g);
  }
  c.snowGear=models.get(type).clone();c.root.add(c.snowGear);
 }
 function pose(el,c,id){
  const p=el.object3D.position,local=el===myAv;
  const type=active&&(local||inside(p.x))?(local?gear+(phase==='lift'?'Lift':''):kits.get(id)||''):'';
  if(!type&&!c.snowType)return;
  mount(c,type);if(!type)return;
  if(type.endsWith('Lift')){c.hips.position.y=.5;return}
  const down=local?phase==='run':p.z>top&&p.z<base;
  c.root.rotation.x=down?Math.atan(grade)*Math.cos(el.object3D.rotation.y):0;
  c.root.rotation.z=down?(local?turn*.14:0):0;
  c.hips.rotation.y=type==='board'?1.28:0;
  c.hips.position.y=.49;c.torso.rotation.x=down?.22:.05;
  if(type==='board'){c.head.rotation.y=-1.15;c.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*.61)}
  else c.arms.forEach(a=>a.rotation.x=-.48);
 }
 function connect(sock){
  sock.on('skiKit',(id,k)=>kits.set(id,k));sock.on('leave',id=>kits.delete(id));
  sock.on('connect',()=>{if(active){phase='base';gear='';panel=false;document.body.classList.remove('skiLift');rig.object3D.position.set(X,0,259);camYaw=0;camPitch=.23;air=vy=0;refreshAct(true)}});
 }
 function sendKit(){socket.emit('skiKit',gear+(phase==='lift'?'Lift':''))}
 function enter(){
  if(!mySeat?.match(/^(TAXI|CAB)-/))return;
  stand();transfer([X,0,259],0);
 }
 function transfer(pos,yaw){
  resetRollerMovement();camGoal=null;myDance=0;myYaw=yaw+Math.PI;camYaw=yaw;
  rig.object3D.position.set(...pos);socket.emit('move',{pos,rot:myYaw,dance:0});
  updateWhere();saveState(true);refreshAct(true);
 }
 function leave(sea){
  if(sea)Gwangalli.unlock();
  transfer(sea?[Coast.taxiArrive[0],0,Coast.taxiArrive[1]]:[6.6,0,22.2],sea?Math.PI:0);
 }
 function focus(p,dt){
  if(!root)build();active=true;phase='base';gear='';panel=false;result='';previous='';
  oldPitch=camPitch;oldDist=camDist;camPitch=.23;camYaw=0;camDist=5.5;camGoal=null;myYaw=Math.PI;
  root.visible=true;hud.hidden=false;fog=scene.object3D.fog;
  scene.object3D.fog=new T.FogExp2(0xbad8f5,.0085);
  $('world').object3D.visible=false;document.body.classList.add('skiView');
  p.set(X,0,259);air=vy=0;resetRollerMovement();sendKit();cullOthers();updateWhere();
 }
 function clear(){
  root.visible=false;active=false;hud.hidden=true;gear='';phase='base';panel=false;
  document.body.classList.remove('skiView','skiLift');
  scene.object3D.fog=fog;$('world').object3D.visible=true;
  camDist=oldDist;camPitch=oldPitch;camYaw=Coast.inside(rig.object3D.position.x)?Math.PI:-1.57;camGoal=null;
  if(myAv._h)mount(myAv._h.chibi,'');
  cullOthers();updateWhere();
 }
 function phaseTo(v){
  phase=v;resetRollerMovement();air=vy=0;turn=speed=0;
  document.body.classList.toggle('skiLift',v==='lift');
  sendKit();refreshAct(true);
 }
 function rent(kind){
  gear=kind;panel=false;result='';sendKit();refreshAct(true);
 }
 function rideUp(){
  if(!gear||phase!=='base')return;
  ride=0;result='';phaseTo('lift');camYaw=-.24;camPitch=.12;camDist=6;myYaw=0;
 }
 function summit(p){
  p.set(X,ground(top)+.05,top);camYaw=Math.PI;camPitch=.49;camDist=5;myYaw=0;
  time=score=next=0;phaseTo('ready');
 }
 function start(){
  if(phase!=='ready')return;
  camYaw=Math.PI;camPitch=.49;myYaw=0;phaseTo('run');speed=6;
 }
 function finish(p){
  const key='snowBest:'+gear;let raw=0;try{raw=Number(localStorage.getItem(key))||0}catch{}
  const total=+(time+(gates.length-score)*2).toFixed(2);
  try{if(!raw||total<raw)localStorage.setItem(key,String(total))}catch{}
  result='완주 '+total.toFixed(2)+'초 · 깃발 '+score+'/'+gates.length+' · 최고 '+Math.min(raw||total,total).toFixed(2)+'초';
  p.set(X,0,257);phaseTo('base');camYaw=0;camPitch=.23;myYaw=Math.PI;
 }
 function actions(p){
  if(!active)return [];
  const button=(label,fn,id)=>[label,fn,'ski-'+id];
  if(phase==='lift')return [button('정상 바로 도착',()=>summit(p),'skip')];
  if(phase==='ready')return [button('활강 시작',start,'start')];
  if(phase==='run')return [];
  if(panel)return [button('스키',()=>rent('ski'),'ski'),button('스노보드',()=>rent('board'),'board'),button('닫기',()=>{panel=false;refreshAct(true)},'close')];
  const x=p.x-X,z=p.z,shop=Math.hypot(x+6,z-252),lift=Math.hypot(x-10,z-252),taxi=Math.hypot(x-9,z-261);
  if(taxi<4.6)return [button('나이트클럽으로',()=>leave(false),'night'),button('바다로',()=>leave(true),'sea')];
  const a=[];
  if(shop<5||!gear)a.push(button(shop<5?'SHOP · 장비 선택':'SHOP으로',()=>{
   if(shop>=5){p.set(X-6,0,253.8);camYaw=0;camPitch=.06}
   panel=true;refreshAct(true);
  },'shop'));
  if(gear)a.push(button(lift<5?'리프트 탑승':'리프트로',()=>{
   if(lift<5)rideUp();else{p.set(X+10,0,253.5);camYaw=0;camPitch=.14;refreshAct(true)}
  },'lift'));
  if(gear&&shop>=5)a.push(button('장비 변경',()=>{p.set(X-6,0,253.8);panel=true;refreshAct(true)},'swap'));
  a.push(button('택시로',()=>{p.set(X+9,0,260);camYaw=Math.PI;refreshAct(true)},'taxi'));
  return a;
 }
 function jump(){if(phase!=='lift'&&phase!=='ready'&&air===0&&!panel)vy=phase==='run'?6.3:5}
 function tick(p,dt){
  if(!inside(p.x)){if(active)clear();return false}
  if(!active)focus(p,dt);
  clock+=dt;
  const can=joined&&$('entry').classList.contains('hidden')&&!panel&&!typing();
  const f=can?clamp(-joyY+Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown)),-1,1):0;
  const r=can?clamp(joyX+Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),-1,1):0;
  const fast=can&&(window.RUN_HOLD||keys.ShiftLeft||keys.ShiftRight);
  moving=false;myDance=0;idleT=0;
  if(phase==='base'){
   const factor=dt*(fast?7.2:4)/Math.max(1,Math.hypot(r,f));
   const x=clamp(p.x+(r*Math.cos(camYaw)-f*Math.sin(camYaw))*factor,X-12,X+13);
   const z=clamp(p.z+(-f*Math.cos(camYaw)-r*Math.sin(camYaw))*factor,251.95,268);
   if(!(Math.abs(x-X-9)<2.6&&Math.abs(z-263)<1.38)){
    moving=Math.hypot(x-p.x,z-p.z)>.001;
    if(moving)myYaw=Math.atan2(x-p.x,z-p.z);
    p.x=x;p.z=z;
   }
  }else if(phase==='lift'){
   ride=Math.min(1,ride+dt/20);
   const z=base-(base-top)*ride;
   p.set(X+rail,ground(z)+4.95,z);myYaw=0;
   if(ride===1)summit(p);
  }else if(phase==='run'){
   time+=dt;
   const board=gear==='board';
   turn+=(r-turn)*(1-Math.exp(-dt*(board?4.5:8)));
   speed=clamp(speed+dt*(3.15+f*4.3+(fast?3:0)-Math.abs(turn)*1.9-speed*.21),3,board?18:21);
   myYaw=-turn*(board?.84:.68);
   p.x=clamp(p.x+Math.sin(myYaw)*dt*speed,X-8.65,X+8.65);
   p.z+=Math.cos(myYaw)*speed*dt;
   const g=gates[next];
   if(g&&p.z>=g.z){next++;if(Math.abs(p.x-X-g.x)<=2.8)score++}
   if(p.z>=242)finish(p);
  }
  if(phase!=='lift'){
   if(air||vy){vy-=14*dt;air=Math.max(0,air+dt*vy);if(!air)vy=0}
   p.y=ground(p.z)+air+.012;
  }
  shadow.visible=phase!=='lift';shadow.position.set(p.x-X,ground(p.z)+.059,p.z);
  shadow.rotation.x=-Math.PI/2+(phase==='run'?Math.atan(grade):0);
  sky.position.set(p.x-X,p.y,p.z);flakes.position.copy(sky.position);
  const a=flakes.geometry.attributes.position;
  for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*1.6;a.setY(i,y< -18?18:y)}a.needsUpdate=true;
  movingChairs.forEach((m,i)=>{
   const u=(i/11+clock/20)%1,z=top+200*u;
   m.position.set(13.4,ground(z)+4.95,z);
  });
  const title=phase==='lift'?'LIFT  ·  '+Math.floor(ride*100)+'%':phase==='ready'?'정상  ·  200 m':phase==='run'?Math.round(speed*3.6)+' km/h  ·  '+score+'/'+gates.length+'  ·  '+time.toFixed(1)+' s':panel?'SHOP   /   장비 무료 대여':result||(!gear?'SHOP에서 장비를 선택하세요':(gear==='board'?'스노보드':'스키')+'  ·  리프트 탑승 가능');
  const help=phase==='run'?'좌우 회전  ·  뒤로 감속  ·  깃발을 놓치면 +2초':phase==='ready'?'깃발 사이를 지나 결승선까지':phase==='lift'?'정상으로 이동 중':panel?'스키는 빠른 회전  ·  보드는 넓은 회전':'SHOP  ←    베이스 광장    →  LIFT';
  if(previous!==title){hud.innerHTML='<small>❄ &nbsp; ERRDAY &nbsp; / &nbsp; SNOW PARK</small><strong>'+title+'</strong><span>'+help+'</span>';previous=title}
  return true;
 }
 function section(p){
  const name=inside(p.x)?'❄ 스키장 채팅':Coast.inside(p.x)?'🌊 바다 채팅':'💬 나이트 채팅';
  if(tab!==name){$('tabNight').textContent=name;tab=name}
 }
 return {get inSession(){return active&&phase!=='base'},inside,connect,enter,tick,pose,actions,section,jump,sitting:id=>id===myId?phase==='lift':kits.get(id)?.endsWith('Lift')};
})();
