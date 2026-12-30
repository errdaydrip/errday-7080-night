// Gwangalli, built only on the first visit. Coordinates are shared with the server.
window.Gwangalli=(()=>{
 const C=Coast,T=THREE,pi=Math.PI,tau=2*pi;
 let smokePose;
 let extras,root,active=false,boat,disc,cars=[],water,seaAudio,previousFog,clock=0;
 const mounts=new Map(),seats=C.seats.map(s=>({...s}));
 SEATS.push(...seats);
 C.tables.forEach(({x,z},i)=>POCHA_TABLES['B'+(i+1)]=[x,z,.71,1.7]);
 const ride=id=>active&&id&&mounts.get(id)?.seat;
 function board(prefix){
  const available=seats.filter(q=>q.id.startsWith(prefix)&&!seatTaken(q));
  if(prefix==='FUN0-')available.sort((a,b)=>Math.abs(Number(a.id.slice(5))-3.5)-Math.abs(Number(b.id.slice(5))-3.5));
  const s=available[0];
  if(!s){sys('지금은 만석이에요');return;}
  sit(s);
  if(s.ride!==undefined){camGoal=null;camYaw=0;camPitch=.3;}
 }
 // User-supplied surf, on its own output gain (including iOS).
 function unlock(){
  try{
   if(!seaAudio){
    const el=new Audio('/sea.mp3');el.loop=true;el.preload='auto';el.volume=0;
    seaAudio={el,level:0};
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(AudioCtx){
     const ctx=new AudioCtx(),gain=ctx.createGain();gain.gain.value=0;
     ctx.createMediaElementSource(el).connect(gain);gain.connect(ctx.destination);el.volume=1;
     Object.assign(seaAudio,{ctx,gain});
    }
   }
   if(seaAudio.ctx?.state==='suspended')seaAudio.ctx.resume().catch(()=>{});
   if(seaAudio.el.paused)seaAudio.el.play().catch(()=>{});
  }catch{}
 }
 addEventListener('pointerdown',()=>{if(active)unlock();},{passive:true});
 function volume(v){
  if(!seaAudio||seaAudio.level===v)return;
  seaAudio.level=v;
  if(seaAudio.gain)seaAudio.gain.gain.setTargetAtTime(v,seaAudio.ctx.currentTime,.23);
  else seaAudio.el.volume=v;
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){volume(0);stopEngines();}});
 let lastDrive=null;
 let targets=C.cars,delay=0,lastExit='',driveTime=0,ready=false;
 // Opt-in only. Count timing gaps without sending positions or input data.
 const carProbe=new URLSearchParams(location.search).get('carcheck')==='1'?makeCarProbe():null;
 function makeCarProbe(){
  let w=null,reports=0;
  function packet(sent,arrival){
   if(!w||!Number.isFinite(sent))return;
   if(w.rx){
    const rx=arrival-w.rx,tick=sent-w.sent;
    w.rxMax=Math.max(w.rxMax,rx);w.tickMax=Math.max(w.tickMax,tick);
    if(rx>120)w.late++;
    if(tick>100)w.slow++;
    if(rx-tick>65)w.jitter++;
   }
   w.rx=arrival;w.sent=sent;w.packets++;
  }
  function frame(now){
   if(reports>=3)return;
   if(document.hidden||!mySeat?.startsWith('FUN2-')||!ready||!socket.connected){w=null;return;}
   const i=Number(mySeat.slice(5)),p=cars[i].position,q=targets[i];
   if(!w||w.i!==i){
    w={i,start:now,prev:now,x:p.x,z:p.z,frames:0,long:0,frameMax:0,rxMax:0,tickMax:0,
     packets:0,late:0,slow:0,jitter:0,driving:0,stall:0,coasting:0,recoil:0,reverseStep:0};
    return;
   }
   const dt=now-w.prev,dx=p.x-w.x,dz=p.z-w.z;
   w.frames++;w.frameMax=Math.max(w.frameMax,dt);if(dt>50)w.long++;
   if(q.recoil>0)w.recoil+=dt;
   else if(lastDrive&&Math.hypot(lastDrive.x,lastDrive.z)>.35){
    w.driving+=dt;
    if(!q.motor)w.coasting+=dt;
    if(Math.hypot(q.vx,q.vz)>2){
     if(Math.hypot(dx,dz)*1000<dt*.5)w.stall+=dt;
     if(dx*q.vx+dz*q.vz<-.001)w.reverseStep++;
    }
   }
   w.x=p.x;w.z=p.z;w.prev=now;
   const span=now-w.start;
   if(span<10000)return;
   const values=[w.frames*1000/span,w.frameMax,w.long,w.packets,w.rxMax,w.late,w.tickMax,
    w.slow,w.jitter,w.driving,w.stall,w.coasting,w.recoil,w.reverseStep].map(Math.round);
   socket.emit('carTiming',values);
   sys('범퍼카 측정 '+(++reports)+'/3 · '+values[0]+' FPS · 최장 간격  화면 '+values[1]+' / 수신 '+values[4]+' / 서버 '+values[6]+' ms');
   w=null;
  }
  return {packet,frame,reset(){w=null;}};
 }
 if(carProbe)document.addEventListener('visibilitychange',carProbe.reset);
 let nextHit=0,nextNearby=0;
 function impact(hits){
  if(document.hidden||!active||!hits?.length)return;
  const now=performance.now(),p=rig.object3D.position;
  let own=0,near=0;
  for(const [i,j,x,z,speed] of hits){
   const strength=C.clamp(speed/13,0,1);
   if(mySeat==='FUN2-'+i||mySeat==='FUN2-'+j)own=Math.max(own,strength);
   else near=Math.max(near,(.32+.68*strength)*C.audibility(Math.hypot(x-p.x,z-p.z),19));
  }
  if(own){
   if(now<nextHit)return;
   nextHit=now+175;nextNearby=now+140;
   if(IS_MOBILE)try{navigator.vibrate?.(Math.round(24+56*own));}catch{}
  }else{
   if(!near||now<nextNearby)return;
   nextNearby=now+120;
  }
  const ctx=seaAudio?.ctx||engine.ctx;
  if(muted||!ctx||ctx.state!=='running')return;
  const t=ctx.currentTime,level=own ? .32+.68*own : .43*near;
  // Low rubber thud plus a short higher knock for phone speakers.
  for(const [type,start,end,amp,duration] of [['sine',177,56,.48,.23],['triangle',465,148,.23,.095]]){
   const src=ctx.createOscillator(),gain=ctx.createGain();
   src.type=type;src.frequency.setValueAtTime(start,t);
   src.frequency.exponentialRampToValueAtTime(end,t+duration*.58);
   gain.gain.setValueAtTime(0,t);
   gain.gain.linearRampToValueAtTime(amp*level,t+.005);
   gain.gain.exponentialRampToValueAtTime(.00001,t+duration);
   src.connect(gain);gain.connect(ctx.destination);
   src.start(t);src.stop(t+duration+.01);
  }
 }
 // Keep the car clock separate from avatar delivery. Late packets should
 // advance along the same timeline instead of resetting the car to age zero.
 let carOffset=0,carTime=0;
 function carStamp(sent,arrival,reset){
  if(!Number.isFinite(sent))sent=arrival;
  const offset=arrival-sent;
  if(reset||sent<carTime||sent-carTime>1500)carOffset=offset;
  else carOffset+=C.clamp(offset-carOffset,-4,.025);
  carTime=sent;
 }
 // The driver runs the same throttle, steering, wall and recoil physics
 // every frame. Only the server resolves contact with another car.
 let localCar=null,localCommand=null;
 function localStep(sim,command,dt){
  sim.controls[0]=command;
  C.step(sim.fleet,sim.controls,dt);
 }
 function driverFrame(i,g,state,now,dt){
  if(!localCar||localCar.i!==i){
   localCar={i,fleet:[{...state}],controls:[],history:[],received:now};
  }
  const sim=localCar,p=g.position,h=sim.history;
  const command=now-sim.received<1000?localCommand:null;
  if(sim.pending){
   const {q,ack}=sim.pending;
   sim.pending=null;
   // Restore the authoritative result at the acknowledged input, then
   // replay only the controls that happened later. Never rewind the mesh.
   sim.fleet[0]={...q};
   if(Number.isFinite(ack)){
    for(const f of h){
     const seconds=Math.min(f.dt,(f.end-ack)*.001);
     if(seconds>0)localStep(sim,f.cmd,seconds);
    }
   }
  }
  const v=sim.fleet[0],x=v.x,z=v.z;
  localStep(sim,command,dt);
  h.push({end:now,dt,cmd:command});
  while(h.length>160||h[0].end<now-1200)h.shift();
  const dx=v.x-x,dz=v.z-z;
  // Advance from player input first. Limit the extra correction to prevent
  // delayed echoes from jerking the camera backwards.
  const ex=v.x-(p.x+dx),ez=v.z-(p.z+dz),impact=v.recoil>0;
  const gain=Math.min(1-Math.exp(-dt*(impact?20:7)),dt*(impact?8:2.6)/Math.max(.0001,Math.hypot(ex,ez)));
  p.x=C.clamp(p.x+dx+ex*gain,126,150);
  p.z=C.clamp(p.z+dz+ez*gain,15,31);
  const a=v.yaw-g.rotation.y;
  g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*32));
 }
 function acceptDriver(list,ack,arrival){
  if(!localCar)return;
  const sim=localCar,q=list[sim.i];
  sim.received=arrival;
  if(!q)return;
  if(Number.isFinite(ack)){
   if(ack<arrival-1200||ack>arrival+100)return;
   // One command may span several physics ticks. Smooth its clock mapping
   // so a 30 Hz client against a 20 Hz server doesn't alternate replay lengths.
   const offset=ack-carTime;
   if(!sim.hasAck||Math.abs(offset-sim.offset)>750)sim.offset=offset;
   else sim.offset+=C.clamp((offset-sim.offset)*.06,-1,1);
   ack=carTime+sim.offset;
   sim.hasAck=true;
  }else if(!q.recoil&&(!sim.hasAck||arrival-sim.lastAck<450))return;
  if(Number.isFinite(ack))sim.lastAck=arrival;
  sim.pending={q,ack};
 }
 function renderCars(now,dt,driver=-1){
  if(!ready)return;
  if(driver<0)localCar=null;
  const age=Math.max(0,now-carOffset-carTime)*.001;
  // Glide to a stop on longer outages, never reverse back to an old packet.
  const coast=Math.min(age,.12)+.16*(1-Math.exp(-Math.max(0,age-.12)/.16));
  const powered=Math.min(age,.32)+.26*(1-Math.exp(-Math.max(0,age-.32)/.26));
  const blend=1-Math.exp(-32*dt);
  for(let i=0;i<cars.length;i++){
   const g=cars[i],q=targets[i],p=g.position;
   if(i===driver){driverFrame(i,g,q,now,dt);continue;}
   const lead=q.motor&&!q.recoil?powered:coast;
   const x=C.clamp(q.x+q.vx*lead,126,150),z=C.clamp(q.z+q.vz*lead,15,31);
   const dx=x-p.x,dz=z-p.z;
   // Bound catch-up speed even when a burst contains several physics ticks.
   const speed=q.recoil>0?18:11;
   const gain=Math.min(blend,speed*dt/Math.max(.0001,Math.hypot(dx,dz)));
   p.x+=dx*gain;p.z+=dz*gain;
   const a=q.yaw-g.rotation.y;
   g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*blend;
  }
 }
 function sync(list,hits,stamp,ack){
  if(!Array.isArray(list)||list.length!==C.cars.length)return;
  targets=list;lastSample=performance.now();
  carProbe?.packet(stamp,lastSample);
  carStamp(stamp,lastSample,!ready);
  acceptDriver(list,ack,lastSample);
  if(!ready)cars.forEach((g,i)=>{g.position.set(list[i].x,0,list[i].z);g.rotation.y=list[i].yaw;});
  ready=true;
  impact(hits);
 }
 let deck,deltaAngle=0,hands=0,lastSample=0,nextMix=0;
 const motors=new Map();
 function stopEngines(){
  for(const [slot,m] of motors)if(m.running)engine(0,0,slot);
 }
 function mixCars(p){
  const now=performance.now();
  if(now<nextMix)return;
  nextMix=now+70;
  const fresh=ready&&now-lastSample<500;
  targets.forEach((car,i)=>{
   const level=fresh&&mySeat!=='FUN2-'+i&&car.motor?
    .37*C.audibility(Math.hypot(car.x-p.x,car.z-p.z),25):0;
   if(level||motors.get(i)?.running)engine(level?car.motor:0,Math.hypot(car.vx,car.vz),i,level);
  });
 }
 function engine(throttle,velocity,slot=-1,mix=1){
  let motor=motors.get(slot);
  if(!throttle&&!motor?.running)return;
  let ctx=seaAudio?.ctx;
  if(!ctx){
   try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=engine.ctx||(engine.ctx=new AC());}catch(e){return;}
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const level=muted||document.hidden?0:mix*Math.min(1,Math.abs(throttle));
  if(!level&&!motor)return;
  if(!motor){
   const tone=ctx.createOscillator(),harm=ctx.createOscillator(),beep=ctx.createOscillator(),gain=ctx.createGain(),reverse=ctx.createGain();
   tone.type='sawtooth';harm.type='square';beep.type='square';beep.frequency.value=780;
   gain.gain.value=reverse.gain.value=0;
   const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;
   tone.connect(lp);harm.connect(lp);lp.connect(gain).connect(ctx.destination);beep.connect(reverse).connect(ctx.destination);
   tone.start();harm.start();beep.start();motor={tone,harm,gain,reverse};motors.set(slot,motor);
  }
  motor.running=level>0;const t=ctx.currentTime;
  const base=(throttle<0?150:210)+velocity*28;
  motor.tone.frequency.setTargetAtTime(base,t,.12);
  if(motor.harm)motor.harm.frequency.setTargetAtTime(base*2,t,.12);
  motor.gain.gain.setTargetAtTime(.105*level,t,.055);
  motor.reverse.gain.setTargetAtTime(throttle<0&&t%.5<.28?.075*level:0,t,.014);
 }
 function deckHeight(x,z){
  if(!active||!deck||!C.onDisc(x,z))return null;
  return deck.lift+.12/Math.cos(deck.tilt)-(z-23)*Math.tan(deck.tilt);
 }
 function deckBlocked(p,x,z){
  const top=deckHeight(x,z);
  return top!==null&&!C.onDisc(p.x,p.z)&&p.y<top-.12;
 }
 function spin(p){
  if(deckHeight(p.x,p.z)==null)return;
  const x=p.x-176,z=p.z-23,a=deltaAngle;
  p.x=176+x*Math.cos(a)+z*Math.sin(a);
  p.z=23+z*Math.cos(a)-x*Math.sin(a);
 }
 function drive(dt,now){
  driveTime-=dt;
  const f=-joyY||Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown));
  const r=joyX||Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft));
  const cmd={reverse:f<-.12,x:-Math.sin(camYaw)*f+Math.cos(camYaw)*r,z:-Math.cos(camYaw)*f-Math.sin(camYaw)*r};
  localCommand=cmd;
  const changed=!lastDrive||cmd.reverse!==lastDrive.reverse||
   Math.hypot(cmd.x-lastDrive.x,cmd.z-lastDrive.z)>.12||(!f&&!r&&(lastDrive.x||lastDrive.z));
  if(!changed&&driveTime>.0001)return;
  driveTime=changed ? .05 : Math.max(.001,.05+driveTime);
  const car=targets[Number(mySeat.split('-')[1])];
  engine(f||Math.abs(r),Math.hypot(car.vx,car.vz));
  if(socket.connected){
   // Preserve changes even when a movement packet is already in flight.
   (changed?socket:socket.volatile).emit('beachDrive',{...cmd,clock:now});
   lastDrive=cmd;
  }
 }

 function leave(id){

  if(id.startsWith('FUN1-')){delay=performance.now()+950;return;}
  if(id.startsWith('FUN2-')){engine(0,0);lastDrive=null;localCar=null;localCommand=null;}
  if(!id.startsWith('BED-')&&!id.startsWith('FUN2-'))return;
  delay=performance.now()+1300;lastExit=id;
  if(id.startsWith('FUN2-')){
   const s=ride(id);
   if(s){
    const spots=Array.from({length:16},(_,i)=>[s.x+1.8*Math.cos(i*Math.PI/8),s.z+1.8*Math.sin(i*Math.PI/8)]);
    s.stand=spots.find(([x,z])=>x>125.5&&x<150.5&&z>14.5&&z<31.5&&targets.every(c=>Math.hypot(c.x-x,c.z-z)>1.5))||[153,23];
   }
  }
 }
 function auto(p){
  if(performance.now()<delay)return;
  const boatSeat=C.vikingSeat(p,jumpV,seats,seatTaken);
  if(boatSeat){
   socket.emit('move',{pos:[p.x,p.y,p.z],rot:myYaw});sit(boatSeat);
   jumpV=null;camYaw=0;camPitch=.3;camGoal=null;return;
  }
  let best,dist=Infinity;
  if(deckHeight(p.x,p.z)!=null&&jumpV===null){
   for(const {seat:s} of mounts.values())if(s.ride===1&&!seatTaken(s)){
    const d=Math.hypot(s.x-p.x,s.z-p.z);
    if(d<.87&&d<dist){best=s;dist=d;}
   }
  }
  for(const s of seats){
   if(s.id.startsWith('BED-'))continue; /* 선베드: 의자처럼 그 위에 멈춰 있을 때만 눕기 */
   if(!(ready&&s.ride===2&&p.x<151&&p.z<32))continue;
   const d=Math.hypot(s.x-p.x,s.z-p.z);
   if(s.id===lastExit){if(d<1.52&&performance.now()<delay+1000)continue;lastExit='';}
   if(d<1.36&&d<dist&&!seatTaken(s)){best=s;dist=d;}
  }
  if(best){
   socket.emit('move',{pos:[p.x,p.y,p.z],rot:myYaw});
   sit(best);camGoal=null;
   if(best.ride===1){camPitch=.45;return;}
   if(best.ride===2){camPitch=.53;driveTime=0;}
  }
 }
 function rest(h,id){
  h.raiseHands=id?.startsWith('FUN0-')?hands:0;
  const bed=id?.startsWith('BED-');
  if(bed){h.root.rotation.x=-1.34;h.root.position.z=.69;h.root.position.y=.02;h.reclined=true;}
  else if(h.reclined){h.root.rotation.x=0;h.root.position.z=0;h.root.position.y=0;h.reclined=false;}
 }
 const canopy={left:182.8,right:197.2,back:18,front:26.4};
 function camera(x,y,z,dir,d){
  for(let t=.5;t<d;t+=.15){
   const a=x+dir.x*t,b=z+dir.z*t,h=y+dir.y*t;
   if(a>215.5&&a<224.5&&b>26.4&&b<38.4)return t;
   if(ARCADE.beach.inside(x,z)){
    const wall=ARCADE.beach.T;
    if(a<wall.x0+.45||a>wall.x1-.45||b<wall.z0+.25||h>5.95||(b>wall.z1-.2&&Math.abs(a-ARCADE.beach.DOOR.x)>1.7))return t;
   }else if((ARCADE.beach.inside(a,b)&&(Math.abs(a-ARCADE.beach.DOOR.x)>1.7||b<ARCADE.beach.DOOR.z-2))||(a>canopy.left&&a<canopy.right&&b>canopy.back&&b<canopy.front&&h>2.8&&h<3.7))return t;
  }
  return d;
 }
 function build(){
  root=new T.Group();root.name='광안리';scene.object3D.add(root);
  extras=E('a-entity',{id:'beachExtras'},scene);
  NightProps.taxi(extras,C.taxi);
  for(const s of seats)if(s.table==='CAB')s.el=NightProps.taxiHit(extras,s);
  const shops=E('a-entity',{position:'207.75 0 30',rotation:'0 -90 0'},extras);
  for(const [z,kind,name,color] of [[20.5,'chicken','통닭','#ff5533'],[15,'hoe','횟집','#33aaff']]){
   openStreetShop(-15.1,z,5,4.6,3,90,'#5e5048',name,color,kind,shops);
   const fish=kind==='hoe';
   E('a-box',{position:'-12.7 .5 '+z,width:.6,height:1,depth:2.4,color:fish?'#e0e4e8':'#c8a070'},shops);
   shopGuy(z,name+' 아저씨',fish?'#2a4a7a':'#ececec',fish?'#2a6ab0':'#f2f2ea',fish?'#d02020':'#ffffff',kind,shops);
  }
  foodCart(C.cook.x,C.cook.z,extras);
  createCook(C.cook,extras);
  drinkFridge(C.fridge.x,C.fridge.z,extras);
  createAlba({home:[192,27.35],beach:true,parent:extras});
  // A separate physical room with shared cabinet geometry and live scoreboard textures.
  const arcade=$('arcadeWorld').object3D.clone(true);
  arcade.rotation.y=pi;arcade.position.set(ARCADE.beach.DOOR.x+ARCADE.DOOR.x,0,ARCADE.beach.DOOR.z+ARCADE.DOOR.z);
  root.add(arcade);
  const sky=$('nightStreet').object3D;
  for(const obj of sky.children)if(obj.isSprite||obj.isPoints||obj.renderOrder===-100){
   const copy=obj.clone();copy.position.x+=180;copy.position.z+=20;
   // Share the nightclub sky geometry and material unchanged.
   root.add(copy);
   if(obj.renderOrder===-100)NightStreet.domeTime(copy);
  }
  const fill=new T.HemisphereLight(0xffeaff,0x8f7594,.78);root.add(fill);
  const key=new T.DirectionalLight(0xffdeb0,.63);key.position.set(4,9,4);root.add(key);
  const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,24),orb=new T.SphereGeometry(.5,10,7);
  const batches=new Map(),temp=new T.Object3D();
  const pink='#ff4f90',gold='#ffcd61',blue='#55e7ff',cream='#fff0c2',ink='#172034',red='#db392c';
  let bridgeDay=null;
  function shape(geo,x,y,z,w,h,d,color,parent=root,lit=false,rot=0){
   const key=geo.uuid+lit;
   const obj=parent===root?temp:new T.Mesh(geo,lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,0,rot);obj.updateMatrix();
   if(parent!==root){parent.add(obj);return obj;}
   if(!batches.has(key))batches.set(key,{geo,lit,list:[]});
   batches.get(key).list.push([obj.matrix.clone(),new T.Color(color),bridgeDay]);
  }
  const B=(...a)=>shape(box,...a),D=(x,y,z,w,h,c,g,l)=>shape(round,x,y,z,w,h,w,c,g,l);
  const bulb=(x,y,z,r,c)=>shape(orb,x,y,z,r,r,r,c,root,true);
  function bar(x,y,x2,y2,z,w,c,g=root,l=true){
   shape(box,(x+x2)/2,(y+y2)/2,z,Math.hypot(x-x2,y-y2),w,w,c,g,l,Math.atan2(y2-y,x2-x));
  }
  function sign(label,x,y,z,w,h,color,reverse=false){
   const cv=document.createElement('canvas');cv.width=768;cv.height=Math.round(768*h/w);
   const q=cv.getContext('2d');q.fillStyle='#170e29';q.fillRect(0,0,768,cv.height);
   q.strokeStyle=color;q.lineWidth=6;q.shadowColor=color;q.shadowBlur=16;q.strokeRect(7,7,754,cv.height-14);
   q.textAlign='center';q.textBaseline='middle';q.fillStyle='#fff6dd';q.font='900 '+Math.round(cv.height*.62)+'px sans-serif';
   for(let i=0;i<2;i++)q.fillText(label,384,cv.height*.52,710);
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
   m.position.set(x,y,z);if(reverse)m.rotation.y=pi;root.add(m);
  }
  // Water, shoreline and reflections.
  const street=TEX.asphalt();street.repeat.set(22,7);
  const paving=new T.Mesh(new T.PlaneGeometry(110,30),new T.MeshStandardMaterial({map:street,roughness:1}));
  paving.rotation.x=-pi/2;paving.position.set(175,-.014,24);root.add(paving);
  // Continuous land under both ends of the city, ending at the promenade.
  B(180,-.33,-48,344,.60,174,'#282833');
  B(180,-.22,49,264,.42,20.1,'#956e52');
  for(let i=0;i<550;i++)B(154+Math.random()*53,0,39+Math.random()*11,.02+Math.random()*.08,.008,.03,i%2?'#e9bc84':'#966d52');
  // Give the bridge breathing room out across the bay.
  const bridgeZ=128;
  water=new T.ShaderMaterial({uniforms:{t:{value:0},period:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:'varying vec2 p;void main(){vec4 v=modelMatrix*vec4(position,1.);p=v.xz;gl_Position=projectionMatrix*viewMatrix*v;}',
   fragmentShader:`varying vec2 p;uniform float t,period;
   void main(){
    float x=p.x-180.,z=p.y-50.,w=sin(x*.6+t*.9)+.45*sin(x*1.7-t*.7);
    // Curve the bay outside the walkable beach. Sand continues under the surf.
    z-=6.5*smoothstep(56.,86.,abs(x));
    float edge=z+.32*w+.69*sin(t*1.12+x*.14);
    if(edge<0.)discard;
    float wave=sin(z*5.+1.7*t+w)+.48*sin(z*13.+x*2.+t*2.)+.26*sin(z*29.-t*3.+x*3.);
    vec3 sea=mix(vec3(.03,.33,.39),vec3(.015,.05,.16),smoothstep(0.,12.,z));
    sea+=vec3(.04,.16,.19)*smoothstep(.7,1.65,wave);
    float stripe=pow(max(0.,cos(.61*x+wave*.66)),9.)+.36*pow(max(0.,sin(1.9*x+wave)),6.);
    sea+=mix(vec3(.1,.74,.95),vec3(1.,.26,.53),.5+.5*sin(x*.25))*stripe*smoothstep(-.7,1.,wave)*smoothstep(0.,14.,z)
      *(1.-smoothstep(${bridgeZ-2}.0,${bridgeZ+3}.0,p.y));
    float tower=1.-smoothstep(.0,2.6,abs(abs(x+wave*.8)-18.));
    sea+=vec3(.22,.36,.45)*tower*smoothstep(12.,54.,z)*smoothstep(-.1,1.2,wave)*(1.-smoothstep(${bridgeZ-1}.0,${bridgeZ}.0,p.y));
    float coastLight=smoothstep(20.,47.,abs(x))*(1.-smoothstep(64.,100.,abs(x)));
    float ripples=pow(max(0.,sin(x*.47+wave*.37)),12.)*smoothstep(-.15,1.4,wave);
    sea+=mix(vec3(.17,.32,.52),vec3(.56,.36,.16),.5+.5*sin(x*.23))*coastLight*ripples*smoothstep(5.,62.,z);
    sea=mix(sea,vec3(.032,.04,.05),smoothstep(62.,101.,z));
    if(period>.5){
     float glint=exp(-abs(x+z*.085+wave*1.4)*.19)*smoothstep(.0,9.,z);
     vec3 noon=mix(vec3(.09,.72,.76),vec3(.06,.36,.62),smoothstep(0.,62.,z));
     vec3 eve=mix(vec3(.21,.21,.36),vec3(.88,.37,.25),smoothstep(0.,80.,z));
     sea=mix(noon,eve,step(1.5,period))+wave*.012+vec3(1.,.68,.28)*glint*(period<1.5?.045:.23)*(1.+ripples);
    }
    float foam=1.-smoothstep(.02,.25,abs(edge-.18-.07*wave));
    foam+=.62*(1.-smoothstep(.03,.26,abs(mod(edge+t*.34+.15*w,3.1)-1.55)))*(1.-smoothstep(1.,6.,edge));
    gl_FragColor=vec4(mix(sea,vec3(.79,.98,1.),foam),smoothstep(0.,.23,edge)*.97);
   }`});
  NightStreet.observe(v=>{
   const day=v==='day',night=v==='night';
   water.uniforms.period.value=day?1:night?0:2;
  });
  const ocean=new T.Mesh(new T.PlaneGeometry(420,170),water);ocean.position.set(180,.015,133);ocean.rotation.x=-pi/2;root.add(ocean);
  // Far shore. The open channel stays between the two bridge towers.
  const bankZ=bridgeZ+10;
  const moonWhite='#ddf5ff',ice='#87cfff',amber='#ffcb88';
  // Continuous 360-degree hills. Cylinder theta=0 looks out across the bridge.
  const haze=document.createElement('canvas');haze.width=4096;haze.height=512;
  const skyPen=haze.getContext('2d');
  const ridge=(angle,j)=>{
   // Cylinder +X appears on the left from the beach. The waterline is at pixel 484.
   const a=Math.abs(angle),fade=(lo,hi)=>{
    const t=Math.max(0,Math.min(1,(a-lo)/(hi-lo)));return t*t*(3-2*t);
   };
   const inland=fade(1.5,2.15);
   const peaks=.77+.14*Math.cos(7*angle+j)+.09*Math.sin(15*angle+2*j)
    +.045*Math.cos(32*angle)+.023*Math.sin(75*angle+j)+.012*Math.cos(177*angle);
   const headland=angle<0?fade(.62,.81)*(55+12*Math.cos(14*a+j)+5*Math.sin(29*a)):0;
   // East shore profile, from the outer apartments back toward the city.
   const peak=(at,w)=>Math.exp(-(((a-at)/w)**2));
   const east=angle>0?fade(.72,.82)*(86+43*peak(.925,.032)+66*peak(1.045,.048)+20*peak(.824,.021)
    +123*peak(1.245+j*.048,.144)+67*peak(1.48,.102)
    +7*Math.sin(61*a+j)+3*Math.cos(131*a+2*j)):0;
   const coast=489-(1-j*.23)*(headland+east);
   return coast+(477-(1-j*.23)*(241+67*Math.sin(angle)**2)*peaks-coast)*inland;
  };
  let seed=7080;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const hillLights=[];
  for(let i=0;i<3400;i++){
   const u=rand()*2-1;if(Math.abs(u)<.065)continue;
   const y=478-110*rand()**2;if(y<ridge(u*pi,2)+6)continue;
   hillLights.push([(1+u)*2048,y,rand()<.62?'#edba83':'#82a7d6']);
  }
  const hazeMap=new T.CanvasTexture(haze);hazeMap.colorSpace=T.SRGBColorSpace;hazeMap.wrapS=T.RepeatWrapping;
  let hillPeriod;
  NightStreet.observe(v=>{
   if(hillPeriod===v)return;hillPeriod=v;
   skyPen.clearRect(0,0,4096,512);
   const colors=v==='day'?['#9daeb8','#879ba6','#778c95']:v==='sunset'?['#7e7179','#6e626f','#5c5666']:['#171717','#101010','#090909'];
   // 주간: 먼 산(layer 0)은 옅고 푸른 초록, 가까운 산(layer 2)은 진한 초록, 산마다 위아래로 부드럽게
   const greens=[['#a9d3bf','#7fb79f'],['#6fb287','#468f63'],['#4a9a5e','#26693c']];
   for(let layer=0;layer<3;layer++){
    skyPen.beginPath();skyPen.moveTo(0,512);
    let top=512;
    for(let px=0;px<=4096;px+=2){const ry=ridge((px/2048-1)*pi,layer);skyPen.lineTo(px,ry);if(ry<top)top=ry;}
    skyPen.lineTo(4096,512);skyPen.closePath();
    if(v==='day'){const g=skyPen.createLinearGradient(0,top,0,512);g.addColorStop(0,greens[layer][0]);g.addColorStop(1,greens[layer][1]);skyPen.fillStyle=g;}
    else skyPen.fillStyle=colors[layer];
    skyPen.fill();
   }
   if(v!=='day'){
    skyPen.globalAlpha=v==='sunset'?.38:1;
    for(const [x,y,c] of hillLights){skyPen.fillStyle=c;skyPen.fillRect(x,y,1.35,1.25)}
    skyPen.globalAlpha=1;
   }
   hazeMap.needsUpdate=true;
  });
  const hills=new T.Mesh(new T.CylinderGeometry(162,162,72,160,1,true,-pi,2*pi),new T.MeshBasicMaterial({
   map:hazeMap,side:T.BackSide,alphaTest:.4,fog:false,toneMapped:false
  }));
  hills.position.set(180,32,40);root.add(hills);
  // A single facade atlas for all four sides of every distant apartment.
  const atlas=document.createElement('canvas');atlas.width=atlas.height=1024;
  const paint=atlas.getContext('2d');
  const windows=new Float32Array(64*64);
  for(let col=0;col<64;col++)for(let row=0;row<64;row++)windows[col*64+row]=rand();
  const facadeMap=new T.CanvasTexture(atlas);facadeMap.colorSpace=T.SRGBColorSpace;
  let facadePeriod;
  NightStreet.observe(v=>{
   if(facadePeriod===v)return;facadePeriod=v;
   const day=v==='day',night=v==='night';
   paint.fillStyle=day?'#cfc3b2':night?'#112039':'#626571';paint.fillRect(0,0,1024,1024);
   for(let col=0;col<64;col++){
    paint.fillStyle=day?(col%5?'#e0d6c6':'#b3a89a'):(col%5?'#1e3350':'#35506b');paint.fillRect(16*col,0,1.5,1024);
    for(let row=0;row<64;row++){
     const lit=windows[col*64+row];
     paint.fillStyle=day?(lit<.56?'#6f9cc4':lit<.8?'#8fb6d6':'#b9d6ea'):lit<.56?'#213754':lit<.72?'#ffc88c':lit<.89?'#85cffa':'#fff1d3';
     paint.fillRect(col*16+3,row*16+4,10,8);
     if(lit>.8){paint.fillStyle=day?'#e8eef2':'#51718e';paint.fillRect(col*16+7,row*16+4,1.4,8);}
    }
   }
   facadeMap.needsUpdate=true;
  });
  const verts=[],uvs=[],faces=[];
  function facade(x,z,x2,z2,y,h){
   const n=verts.length/3,u=rand()*.65,v=rand()*.25;
   const du=Math.max(3,Math.round(Math.hypot(x2-x,z2-z)*1.8))/64,dv=Math.round(h*1.35)/64;
   verts.push(x,y,z,x2,y,z2,x2,y+h,z2,x,y+h,z);
   uvs.push(u,v,u+du,v,u+du,v+dv,u,v+dv);
   faces.push(n,n+1,n+2,n,n+2,n+3);
  }
  function highrise(x,z,w,h,style,visible=true){
   // Keep the seeded facade choices of the remaining (and inland) buildings stable.
   if(!visible){for(let i=0;i<8;i++)rand();return;}
   const l=x-w/2,r=x+w/2,f=z-w*.43,b=z+w*.43,base=1.15;
   facade(l,f,r,f,base,h);facade(r,f,r,b,base,h);
   facade(r,b,l,b,base,h);facade(l,b,l,f,base,h);
   const top=base+h,tint=[ice,amber,moonWhite,'#dcafff'][style%4];
   B(x,top,z,w+.06,.22,w*.88,'#1d304c');
   B(x,top+.15,z,w+.1,.076,w*.9,tint,root,true);
   if(h>16){
    for(const d of [-1,1])B(x+d*w*.47,top-h*.5,f-.025,.055,h,.055,tint,root,true);
    const cap=h*.067;
    B(x,top+cap/2,z,w*.71,cap,w*.65,'#273f60');
    B(x,top+cap,z,w*.73,.11,w*.67,tint,root,true);
    if(style%2===0){
     B(x,top+cap+.66,z,.09,1.36,.09,moonWhite,root,true);
     bulb(x,top+cap+1.38,z,.21,'#ff716b');
    }
   }
  }
  for(const dir of [-1,1]){
   // Narrow landings only at the ends of the curved approaches.
   const inner=77,width=112-inner,center=180+dir*(inner+width/2);
   B(center,.25,bankZ+12,width,1.8,24,'#14243b');
   B(center,.68,bankZ,width,1.28,.4,'#31445b');
   B(center,1.18,bankZ+3,width,.06,5.4,'#283551');
  }
  // A compact skyline at screen left, well outside the central suspension span.
  for(const [i,d,z,h] of [[0,94,12,15],[1,101,11,20],[2,108,10,17]])
   highrise(180+d,bankZ+z,5.8,h,i);
  // Two staggered rows on the east bank, leaving the promenade clear.
  for(const [i,d,z,h] of [
   [0,119,82,11],[1,119,90,12],[2,117,98,14],[3,116,105,14],
   [0,115,112,12],[1,114,119,10],[2,113,126,8],[3,115,133,7],
   [1,102,102,7],[2,102,110,7.5],[3,102,117,6],[0,102,124,6.5],
   [1,102,130.25,13],[2,108,135,16],[3,102,135.5,17.5]
  ])highrise(180+d,z,5.4,h,i);
  // Keep the existing side streets and inland city stable when editing the bridge.
  seed=844803960;
  // Wrap the distant banks around both sides. Each tier sits on dry ground
  // all the way from the ends of the sand to the opposite boulevard.
  for(const dir of [-1,1]){
   const coastline=dir>0?[84,90,96,93,93]:[86,92,99,95,95];
   for(let strip=0;strip<coastline.length;strip++){
    const front=39+strip*19.75,depth=strip===4?bankZ-front:19.75;
    const edge=coastline[strip];
    const wall=180+dir*edge,mid=front+depth/2;
    B(180+dir*(edge+128)/2,.25,mid,128-edge,1.8,depth,'#162941');
    B(wall,.65,mid,.42,1.34,depth,'#304359');
    B(wall,1.34,mid,.46,.065,depth,amber,root,true);
    B(wall+dir*2.65,1.17,mid,4.9,.04,depth,'#263650');
    if(strip){
     const prev=coastline[strip-1];
     if(prev!==edge)B(180+dir*(prev+edge)/2,1.34,front,Math.abs(prev-edge),.065,.43,amber,root,true);
    }
    for(let k=0;k<7;k++){
     const z=front+(k+.5)*depth/7;
     B(wall+dir*.6,1.94,z,.075,1.58,.075,'#556882');
     bulb(wall+dir*.6,2.76,z,.19,k%3?amber:ice);
    }
    // Extend the seafront walkway to the recessed bridge without adding a row of towers.
    if(strip===4){
     B(wall+dir*12,1.18,mid,12,.06,depth-1,'#35504a');
     continue;
    }
    for(let k=0;k<4;k++){
     const z=front+2.5+k*4.9;
     highrise(wall+dir*(7.7+rand()),z,3.85,2.6+rand()*3.5,k+strip,strip<2||(strip===2&&k%2===0));
    }
    for(let row=0;row<2;row++)for(let k=0;k<3;k++){
     const z=front+3.25+6.55*k;
     const h=6+rand()*6+row*3+4*Math.sin((strip*3+k)*.83+dir);
     const visible=strip<2||(row===0&&strip===2&&k!==1);
     const height=strip<2?h:Math.min(h,10);
     highrise(wall+dir*(15+row*7+rand()),z,4.45+rand()*.95,height,k+3*row+strip,visible);
    }
   }
  }
  // Extend the same time-of-day facade atlas inland. Closed roofs are visible on high jumps.
  for(let row=0;row<3;row++)for(let i=0;i<24;i++){
   if((i+row*2)%6===3)continue;
   const x=68+i*9.5+row*2,z=-21-row*17-rand()*5;
   const w=5.6+rand()*2.6,h=4+row*3.5+rand()*(5+row*3);
   const l=x-w/2,r=x+w/2,f=z+3.5,b=z-3.5;
   facade(l,f,r,f,-.04,h);facade(r,f,r,b,-.04,h);
   facade(r,b,l,b,-.04,h);facade(l,b,l,f,-.04,h);
   B(x,h-.04,z,w+.12,.16,7.12,'#384356');
   if(i%3)B(x-.8,h+.5,z,2.8,1,2.2,'#445064');
  }
  const blocks=new T.BufferGeometry();
  blocks.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  blocks.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));blocks.setIndex(faces);
  root.add(new T.Mesh(blocks,new T.MeshBasicMaterial({map:facadeMap,side:T.DoubleSide})));
  // Diamond Bridge. Curved approaches descend to both boulevards.
  bridgeDay=new T.Color("#9cb3c5");
  function deckPoint(dir,i){
   const a=i*pi/32;
   return [180+dir*(60+20*Math.sin(a)),4-2.77*(1-Math.cos(a)),bridgeZ+14*(1-Math.cos(a))];
  }
  function span(a,b,width,height,color,lit){
   const start=new T.Vector3(...a),end=new T.Vector3(...b);
   const diff=end.clone().sub(start),length=diff.length();
   temp.position.copy(start).lerp(end,.5);
   temp.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),diff.normalize());
   temp.scale.set(length+.10,height,width);temp.updateMatrix();
   const key=box.uuid+lit;
   if(!batches.has(key))batches.set(key,{geo:box,lit,list:[]});
   batches.get(key).list.push([temp.matrix.clone(),new T.Color(color),bridgeDay]);
  }
  for(const dir of [-1,1]){
   for(let i=0;i<16;i++){
    const a=deckPoint(dir,i),b=deckPoint(dir,i+1);
    span([a[0],a[1]-.32,a[2]],[b[0],b[1]-.32,b[2]],2.1,.64,'#455b78',false);
    span(a,b,2.19,.075,cream,true);
    span([a[0],a[1]-.61,a[2]],[b[0],b[1]-.61,b[2]],2.17,.065,ice,true);
    if(i%2===0){
     B(a[0],(a[1]-.6)/2,a[2],.58,a[1]-.3,1.22,'#8196ae');
     B(a[0],a[1]+.4,a[2],.065,.8,.065,'#849ab2');
     bulb(a[0],a[1]+.83,a[2],.18,amber);
    }
   }
   const end=deckPoint(dir,16);
   B(end[0],1.19,end[2]+9,2.1,.08,18,'#43516a');
   for(const side of [-1,1])B(end[0]+side,1.24,end[2]+9,.055,.06,18,amber,root,true);
   // A flared concrete cable anchorage at each end of the suspension span.
   const x=180+dir*44;
   for(let j=0;j<9;j++){
    B(x,.2+j*.44,bridgeZ,3.2-j*.19,.46,3.45,'#667e9a');
    B(x,.36+j*.44,bridgeZ-1.74,3.14-j*.19,.055,.06,j%2?ice:moonWhite,root,true);
   }
  }

  for(const y of [3.02,3.87]){
   B(180,y,bridgeZ,120,.25,2,'#41567b');B(180,y,bridgeZ-1.04,120,.085,.08,y>3.5?moonWhite:pink,root,true);
  }
  for(let i=0;i<120;i++){
   const x=120+i;
   bar(x,i%2?3.84:3.06,x+1,i%2?3.06:3.84,bridgeZ-1.07,.078,i%4<2?cream:'#ffb8cc');
   if(i%3===0){
    B(x,4.39,bridgeZ-.95,.046,.84,.046,'#bfc4db');
    bulb(x,4.84,bridgeZ-.95,.15,amber);
   }
  }
  for(let i=-10;i<10;i++){
   const x=180+i*6;
   if(Math.abs(i)>3&&Math.abs(i)!==7&&i!==-10)B(x,1.4,bridgeZ,.68,3.5,1.1,'#8d8fad');
   for(let k=0;k<6;k++)bulb(x+k,4.19,bridgeZ-1,.12,cream);
  }
  bridgeDay=new T.Color("#c1d5e3");
  for(const x of [162,198]){
   B(x,.15,bridgeZ,3.35,.74,4.15,'#576b87');
   B(x,.56,bridgeZ,2.42,.14,3.48,moonWhite,root,true);
   for(const z of [bridgeZ-1,bridgeZ+1]){
    B(x,7.15,z,1,14.5,.8,'#b6dcff',root,true);B(x,7.15,z-.44,.19,14.6,.1,blue,root,true);
   }
   for(const y of [5,10,13.7])B(x,y,bridgeZ,1.2,.48,3,cream,root,true);
   bulb(x,14.55,bridgeZ-1,.4,pink);
  }
  bridgeDay=new T.Color("#627f98");
  const cable=x=>x<18?6.1+8*(x/18)**2:4.15+10*Math.max(0,(44-x)/26)**2;
  for(let i=-44;i<44;i++){
   const y=cable(Math.abs(i));bar(180+i,y,181+i,cable(Math.abs(i+1)),bridgeZ-1,.105,cream);
   if(i%2===0)B(180+i,(y+4)/2,bridgeZ-1,.045,y-4,.045,i%4?pink:blue,root,true);
   bulb(180+i,y,bridgeZ-1,.2,i%2?cream:gold);
  }
  bridgeDay=null;
  // Facing the sea, east (+X) is on the left. Keep the central horizon clear.
  // Layer the waterfront: low street frontage, then three recessed rows of towers.
  for(let i=0;i<4;i++){
   const z=10+i*4.6,h=3.6+(i*7%5)*.62,x=221+(i%3);
   B(x,h/2-.025,z,5,h+.05,4.5,i%2?'#443745':'#293749');
   B(x-2.55,2.45,z,.28,.22,4.45,[gold,blue,pink][i%3],root,true);
   B(x-2.55,h,z,.15,.11,4.45,cream,root,true);
   for(let y=1.1;y<h-.35;y+=1.65)for(const d of [-1.35,0,1.35])
    B(x-2.52,y,z+d,.05,y<2?1.7:.66,1.13,y<2?'#ffce89':d?'#88b8da':'#354055',root,true);
   B(215,1.55,z,.09,3.1,.09,ink);bulb(215,3.15,z,.38,cream);
  }
  for(let i=0;i<24;i++){
   const row=Math.floor(i/8),far=row>0,z=-3+i%8*5.45+row*.3,x=245+row*12+Math.sin(i*2.7)*2;
   const h=(far?13:6)+(i*7%11),w=4.4+(i%3)*.35;
   B(x,h/2-.025,z,5,h+.05,w,['#172439','#263245','#202741'][i%3]);
   B(x,h+.52,z,2,1,2,'#1a2132');
   for(let y=1;y<h-.45;y+=1.25)for(const dx of [-1.48,-.52,.52,1.48]){
    const light=Math.random()<.26?gold:Math.random()<.38?'#91b8da':'#263552';
    B(x-2.53,y,z+dx,.06,.48,.63,light,root,true);
    if(!far)B(x+dx,y,z-w/2-.03,.63,.48,.06,light,root,true);
   }
   B(x,h,z,5.06,.08,w+.08,i%3?blue:cream,root,true);
   if(i%3===0)bulb(x,h+1.1,z,.15,red);
  }
  // Moonlight Motel. Both facades are outside the playable arcade and alley.
  const mx=220,mz=31.5,front=mz+4.8,side=mx-4;
  B(mx,.075,mz,8.7,.21,10.25,'#57404d');
  B(mx,5.7,mz,8,11.1,9.6,'#342334');
  B(mx,5.55,mz,8.08,10.95,9.66,'#433043');
  B(mx,11.23,mz,8.4,.34,9.94,'#281d31');
  B(mx,11.43,mz,8.42,.07,9.96,'#ff88aa',root,true);
  B(mx+1.9,11.98,mz-1.8,2.4,1.13,3,'#382f48');
  for(const y of [4.35,6.55,8.75]){
   for(const x of [-2.4,0,2.4]){
    B(mx+x,y,front+.06,1.74,1.47,.10,ink);
    B(mx+x,y,front+.13,1.53,1.24,.06,x===0&&y!==6.55?'#343758':'#ffcc90',root,true);
    B(mx+x,y,front+.18,.07,1.26,.05,'#675061');
    B(mx+x,y-.74,front+.2,1.87,.1,.4,'#967677');
   }
   for(const z of [-3.45,-1.25,.95]){
    B(side-.07,y,mz+z,.12,1.47,1.68,ink);
    B(side-.15,y,mz+z,.055,1.22,1.45,z<0&&y===4.35?'#414058':'#ffcc96',root,true);
    B(side-.2,y,mz+z,.05,1.22,.065,'#654355');
   }
  }
  for(const x of [-3.65,3.65])B(mx+x,5.75,front+.09,.075,10.6,.09,pink,root,true);
  for(const z of [mz-4.5,mz+4.55])B(side-.11,5.77,z,.09,10.6,.075,gold,root,true);
  B(mx,1.52,front+.07,4.6,2.86,.16,ink);
  for(const d of [-1,1]){
   B(mx+d*.9,1.5,front+.18,1.71,2.64,.07,'#6a4860');
   B(mx+d*.12,1.46,front+.26,.055,.66,.06,cream,root,true);
   B(mx+d*2.72,1.73,front+.13,.2,1.18,.2,gold,root,true);
  }
  B(mx,3,front+.92,6.55,.27,1.86,'#892e50');
  B(mx,3,front+1.86,6.56,.076,.06,cream,root,true);
  for(let j=-3;j<=3;j++)bulb(mx+j*.88,2.83,front+1.64,.13,cream);
  sign('달빛모텔',mx,10.52,front+.22,6.57,1.18,pink);
  sign('MOONLIGHT  MOTEL',mx,3.12,front+1.91,4.85,.55,gold);
  // Vertical marquee faces the arcade, with a cut-out crescent above the lettering.
  const moonPanel=document.createElement('canvas');moonPanel.width=256;moonPanel.height=1280;
  const pen=moonPanel.getContext('2d');
  pen.fillStyle='#24152c';pen.fillRect(0,0,256,1280);
  pen.strokeStyle=pink;pen.lineWidth=7;pen.shadowColor=pink;pen.shadowBlur=16;
  pen.strokeRect(10,10,236,1260);
  pen.fillStyle=cream;pen.shadowColor=gold;pen.beginPath();pen.arc(128,148,78,0,tau);pen.fill();
  pen.shadowBlur=0;pen.fillStyle='#24152c';pen.beginPath();pen.arc(159,119,70,0,tau);pen.fill();
  pen.font='900 172px sans-serif';pen.textAlign='center';pen.textBaseline='middle';
  pen.shadowBlur=19;
  [...'달빛모텔'].forEach((ch,i)=>{
   pen.shadowColor=i<2?gold:pink;pen.fillStyle=i<2?cream:'#ffb5d3';pen.fillText(ch,128,393+237*i,205);
  });
  const moonMap=new T.CanvasTexture(moonPanel);moonMap.colorSpace=T.SRGBColorSpace;
  const marquee=new T.Mesh(new T.PlaneGeometry(1.73,8.65),new T.MeshBasicMaterial({map:moonMap}));
  B(side-.18,6.3,mz+3.1,.3,8.8,1.88,ink);
  marquee.position.set(side-.35,6.3,mz+3.1);marquee.rotation.y=-pi/2;root.add(marquee);
  // Inland boulevard behind the fence at z=13. Keep the arcade and alley clear.
  B(155,.02,10.75,86,.10,4.4,'#696876');
  B(155,.06,8.57,86,.18,.18,'#b3a99f');
  B(165,0,4.65,106,.06,7.6,'#343647');
  B(165,.02,-.43,106,.10,2.5,'#77747a');
  for(const z of [1.22,7.65])B(165,.037,z,106,.01,.08,'#e2d5bd');
  for(let x=113;x<218;x+=3.6)B(x,.04,4.65,1.8,.01,.095,'#e1b362');
  for(const x of [131,161,188,214])for(let k=0;k<10;k++)
   B(x,.05,1.58+k*.68,2.55,.012,.33,'#dbd6cb');
  for(let i=0;i<12;i++){
   const x=118+i*7;
   B(x,.22,10,4.6,.32,1.54,'#646270');
   B(x,.49,10,4.38,.34,1.35,'#305648');
   const h=2.45+(i*7%5)*.18;
   D(x,h/2,10,.21,h,'#60493d');
   for(const d of [-1,0,1])shape(orb,x+d*.87,h+.56-.53*Math.abs(d),10+d*.28,
    2.24,2.16,2.1,['#316856','#45795e','#27584f'][(i+d+1)%3]);
   if(i%2===0){
    D(x+2.63,1.85,9.1,.095,3.62,ink);
    B(x+2.63,3.65,8.64,.13,.12,1.06,ink);
    B(x+2.63,3.55,8.27,.4,.12,.75,cream,root,true);
   }
  }
  // Low storefronts with side streets, awnings and recessed rooftop equipment.
  for(let i=0;i<20;i++){
   if(i%5===3)continue;
   const x=106+i*6.1,z=-5.6-(i*7%3)*.68,h=3.5+(i*3%5)*.83;
   B(x,h/2-.025,z,5.68,h+.05,6,['#655568','#48546b','#77574e','#555665'][i%4]);
   B(x,h,z,5.82,.19,6.15,'#353748');
   B(x+.84,h+.38,z-.5,1.94,.66,1.65,'#484757');
   B(x,2.23,z+3.27,5.35,.23,.81,['#bc6757','#568787','#c99556'][i%3]);
   for(const d of [-1.72,0,1.72]){
    B(x+d,1.03,z+3.025,1.5,1.84,.06,(i%3?cream:'#ffcb95'),root,true);
    for(let y=3.18;y<h-.4;y+=1.56)
     B(x+d,y,z+3.025,1.18,.73,.06,(i+Math.round(y)+Math.round(d))%4?'#344259':'#ffda98',root,true);
   }
  }
  for(const x of [154,208])for(let z=40;z<48;z+=2){
   shape(orb,x,0,z,3+Math.random(),1.2+Math.random(),3,'#2b3649');
   bulb(x,1.2,z,.18,blue);
  }
  for(const x of [161,166,199,203]){
   D(x,1.12,44,.07,2.24,cream);
   const shade=new T.Mesh(new T.ConeGeometry(1.62,.73,12),new T.MeshLambertMaterial({color:x%2?red:blue,side:T.DoubleSide}));
   shade.position.set(x,2.25,44);root.add(shade);
   for(let i=0;i<12;i++)bulb(x+1.57*Math.sin(i*pi/6),1.89,44+1.57*Math.cos(i*pi/6),.084,gold);
   for(const d of [-1,1]){
    const cx=x+d*.9;
    for(const dx of [-.4,.4])for(const dz of [-.79,.79])B(cx+dx,.18,44.7+dz,.07,.36,.07,'#694332');
    B(cx,.31,44.7,.96,.12,2.1,'#b07a50');
    for(let k=0;k<7;k++)B(cx-.39+k*.13,.4,44.7,.13,.09,2,k%2?cream:d<0?'#c65144':'#32748b');
    B(cx,.51,44.05,.81,.14,.42,cream);
   }
  }
  // Beach Land outdoor speaker stands (streetlamp style).
  for(const [x,z,ry] of [[127.2,16.2,Math.PI/2],[127.2,29.8,Math.PI/2],[179.6,17,Math.PI/2],[179.6,29.5,Math.PI/2],[158,14.6,0],[170,31.2,Math.PI]]){
   D(x,.12,z,.5,.24,ink);D(x,1.9,z,.13,3.5,ink);
   B(x,3.75,z,.62,.5,.46,'#2a2f3d');
   const fx=x+Math.sin(ry)*.25,fz=z+Math.cos(ry)*.25;
   shape(round,fx,3.77,fz,.34,.04,.34,'#11151f',root,false);
   bulb(x,4.12,z,.16,gold);
  }
  // West end: barrier across the promenade and beach, with a night city backdrop beyond.
  for(let z=33.2;z<=49.4;z+=1.6){B(126.3,1.05,z,.16,2.1,.16,ink);bulb(126.3,2.2,z,.15,z%3<1.6?gold:blue);}
  for(const y of [.45,1.55])B(126.3,y,41.3,.1,.09,16.4,gold,root,true);
  for(let i=0;i<7;i++){
   const z=10+i*4.2,shop=i%2===0,h=shop?4.2:9+(i*5%4)*2.2,x=116-(i%3)*1.2;
   B(x,h/2-.025,z,7,h+.05,3.9,shop?(i%4?'#3a2f3c':'#2e3444'):['#26304a','#2b2940','#1f2a3d'][i%3]);
   for(let y=shop?2.6:1.2;y<h-.5;y+=1.3)for(const dz of [-1.2,0,1.2])B(x+3.53,y,z+dz,.06,.62,.7,Math.random()<.45?cream:Math.random()<.5?'#91b8da':'#3a3f5c',root,true);
   if(shop){B(x+3.56,1.3,z,.08,1.9,3.2,['#c8453a','#2f6fb0','#d39a2c'][i%3]);B(x+3.62,2.45,z,.06,.42,3.4,i%2?pink:blue,root,true);}
   else B(x,h+.2,z,7.1,.3,4,i%2?blue:pink,root,true);
  }
  for(let i=0;i<6;i++){
   const z=11+i*4.8,h=13+(i*7%5)*2.1,x=91-(i%2)*3;
   B(x,h/2-.025,z,8,h+.05,4.4,['#1c2438','#232a40','#1a2233'][i%3]);
   for(let y=1.5;y<h-1;y+=1.6)for(const dz of [-1.3,0,1.3])if((i+Math.round(y)+dz)%3)B(x+4.03,y,z+dz,.06,.7,.8,Math.random()<.35?cream:'#2c3550',root,true);
  }
  // Promenade.
  for(let x=157;x<=205;x+=6){
   if(x===169||x===175||x===205)continue;
   B(x,1.55,39,.09,3.1,.09,ink);bulb(x,3.2,39,.45,cream);
   if(x!==163)for(let j=1;j<6&&x<199;j++)bulb(x+j,3.1-.48*Math.sin(j*pi/6),39,.13,j%2?gold:pink);
  }
  // Keep the original outdoor tables clear of the roof and its camera limits.
  const {left,right,front:lip,back}=canopy;
  const middle=(back+lip)/2;
  for(let i=0;i<24;i++){
   const x=left+.3+i*.6;
   B(x,3.22,middle,.61,.12,lip-back,i%2?'#c73e16':'#de501c');
   B(x,3.03,lip,.6,.33,.08,i%2?'#ad2d15':'#d03c12');
   bulb(x,2.78+.12*Math.cos(i*.8),lip+.08,.18,cream);
  }
  for(const x of [left,right])for(const z of [back,middle,lip])B(x,1.6,z,.08,3.2,.08,'#99918a');
  sign('광안리   달빛포차',190,3.54,lip+.07,6,1.04,gold);
  sign('닭발 · 꼼장어 · 생선구이 · 어묵탕',186,2.73,lip+.09,4.5,.65,gold);
  sign('통닭 · 모듬회   |   소주 · 맥주',194,2.73,lip+.09,4.5,.65,gold);
  // Leave the outdoor seating unobstructed by string-light posts or cables.
  for(const {x,z,covered} of C.tables){
   NightProps.table(extras,x,z);
   if(covered)bulb(x,2.85,z,.24,cream);
  }
  for(const s of seats)if(/^B[0-9]-/.test(s.id)){
   s.el=NightProps.stool(extras,s.x,s.z,s.id);
  }
  // Smaller board, attached to the back wall between the Viking and Disco Pang Pang.
  B(169.25,3.64,12.87,6.02,7.28,.25,'#1c2030');
  window.makeRankBoard({id:'beachRanking',position:'169.25 4.36 13.19',
   scale:'1.6 1.6 1',visible:window.BOARDS?.rank!==false},extras);
  // Beach Land. Each mount follows the ride's transform on every client.
  const group=(x,y,z,parent=root)=>{
   const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  function mount(id,g,x,y,z,yaw){
   const a=group(x,y,z,g);a.rotation.y=yaw;
   mounts.set(id,{a,seat:seats.find(s=>s.id===id)});
  }
  for(const [l,r,a,b] of C.fence){
   const n=Math.ceil((r-l+b-a)/1.6);
   for(let i=0;i<=n;i++){
    const x=l+(r-l)*i/n,z=a+(b-a)*i/n;
    B(x,1,z,.13,2,.13,ink);bulb(x,2.04,z,.17,i%2?gold:blue);
   }
   for(const y of [.36,1.55])B((l+r)/2,y,(a+b)/2,r-l+.12,.09,b-a+.12,gold,root,true);
  }
  for(const x of [159.6,168.4]){
   B(x,3,33,.86,6,.85,ink);
   for(const d of [-1,1])B(x+d*.32,3,33.46,.075,6,.07,blue,root,true);
   bulb(x,6.36,33,.77,gold);
  }
  for(const d of [-1,1]){
   sign('비 치 랜 드',164,5.9,33+d*.5,9.9,2.1,pink,d<0);
   sign('B E A C H   L A N D',164,4.3,33+d*.5,8.9,.99,blue,d<0);
  }
  for(let i=0;i<27;i++)bulb(159.45+i*.35,7.1+.52*Math.sin(i*pi/26),33,.2,i%2?cream:gold);
  // Keep the alley closed behind a low railing, with two locals outside it.
  for(const x of [209.44,211.9,214.36,216.82,219.28]){
   B(x,.61,33.9,.15,1.22,.15,ink);bulb(x,1.25,33.9,.18,cream);
  }
  for(const y of [.3,.65,1.03])B(214.36,y,33.9,9.84,.065,.08,y===1.03?gold:'#49526b');
  // Brushed steel pedestal, recessed bowl and three slots.
  const {x:ax,z:az}=C.ashtray;
  D(ax,.045,az,.45,.09,ink);
  D(ax,.48,az,.33,.84,'#8794a4');
  D(ax,.14,az,.346,.055,'#344156');
  D(ax,.84,az,.345,.075,'#344156');
  D(ax,.894,az,.35,.022,gold);
  D(ax,.93,az,.41,.056,'#ced4db');
  D(ax,.962,az,.32,.012,'#272633');
  for(let n=0;n<3;n++){
   const a=n*tau/3;
   D(ax+.166*Math.cos(a),.962,az+.166*Math.sin(a),.055,.016,ink);
  }
  smokePose=h=>{
    // Preserve both original sleeves, cuffs and round hands.
    const joint=h.chibi.arms[1],arm=joint.children[0];
    const stick=new T.Group();arm.add(stick);
    stick.position.set(0,-.24,0);
    B(0,0,-.105,.022,.022,.055,'#ac7546',stick);
    B(0,0,-.003,.021,.021,.155,cream,stick);
    const ember=B(0,0,.082,.022,.022,.02,'#ff652c',stick,true);
    const cigTip=new T.Vector3(),vTmp=new T.Vector3(),axis=new T.Vector3(0,0,1);
    const aim=new T.Vector3(),tip=new T.Vector3(),hand=new T.Vector3();
    const wrist=new T.Quaternion();
    const wisps=Array.from({length:5},()=>{
     const wisp=new T.Mesh(orb,new T.MeshBasicMaterial({color:'#dce4f0',transparent:true,depthWrite:false}));
     h.root.add(wisp);return wisp;
    });
    const puffs=Array.from({length:6},()=>{
     const wisp=new T.Mesh(orb,new T.MeshBasicMaterial({color:'#e7eef8',transparent:true,depthWrite:false}));
     h.root.add(wisp);return wisp;
    });
    const home=joint.position.clone(),headYaw=h.chibi.head.rotation.y;
    const hide=()=>{stick.visible=false;for(const w of [...wisps,...puffs])w.visible=false;
     joint.position.copy(home);h.chibi.head.rotation.y=headYaw;};
    return {hide,draw(phase,c){
     stick.visible=true;
     // 0-1.1 raise, 1.1-2.5 puff at mouth, 2.5-3.6 lower, then lowered and exhale.
     let draw=0;
     if(phase<1.1)draw=phase/1.1;
     else if(phase<2.5)draw=1;
     else if(phase<3.6)draw=1-(phase-2.5)/1.1;
     draw=draw*draw*(3-2*draw);
     // Mirror the relaxed pose, then lift the shoulder and turn the head slightly.
     c.head.rotation.x=.22*draw;c.head.rotation.y=.29*draw;
     joint.position.set(.2,.43+.108*draw,.086*draw);
     const rest=c.arms[0].rotation;
     joint.rotation.set(rest.x*(1-draw)-1.99*draw,0,-rest.z*(1-draw)-.50*draw);
     c.head.localToWorld(tip.set(0,.15,.295));
     arm.localToWorld(hand.set(0,-.24,0));
     aim.copy(hand).sub(tip).normalize();
     vTmp.set(.38,-.42,.82).transformDirection(c.torso.matrixWorld);
     aim.lerp(vTmp,1-draw).normalize();
     arm.getWorldQuaternion(wrist);
     stick.quaternion.setFromUnitVectors(axis,aim).premultiply(wrist.invert());
     ember.scale.set(.022,.022,.018+.009*draw);
     ember.getWorldPosition(cigTip);h.root.worldToLocal(cigTip);
     wisps.forEach((w,i)=>{
      const a=(phase-1.3-i*.16)/1.4;
      w.visible=draw>.6&&a>=0&&a<1;if(!w.visible)return;
      w.position.set(cigTip.x+.03*Math.sin(8*a+i),cigTip.y+.05+a*.28,cigTip.z);
      w.scale.setScalar(.04+.16*a);w.material.opacity=.22*(1-a);
     });
     // Exhale from the mouth, drifting out in front of the face along the head's forward axis.
     puffs.forEach((w,i)=>{
      const a=(phase-3.7-i*.18)/1.6;
      w.visible=phase>3.7&&draw<.35&&a>=0&&a<1;if(!w.visible)return;
      const wp=c.head.localToWorld(vTmp.set(0,.145,.34+.16*a));
      h.root.worldToLocal(wp);
      w.position.set(wp.x+.02*Math.sin(7*a+i),wp.y+.05*a+.10*a*a,wp.z);
      w.scale.setScalar(.06+.20*a);w.material.opacity=.55*(1-a*.85);
     });

    }};
  };
  for(const side of [-1,1]){
   const holder=E('a-entity',{position:(210.27+side*.62)+' 0 34.88',rotation:'0 '+(-side*55)+' 0'},extras);
   makeHuman(holder,{gender:'m',style:side<0?'suit':'basic',skin:'#e6b08b',outfit:side<0?'#423947':'#345473',face:2}).then(h=>{
    HUMANS.add(h);h.play('Idle_Loop');
    const pose=smokePose(h);
    h.after=(t,c)=>pose.draw((t+side*1.8+8)%7.2,c);
   });
  }
  // Open ticket windows with live attendants.
  C.booths.forEach(([x,z],i)=>{
   const trim=[blue,gold,pink][i];
   B(x,.38,z,1.66,.76,1.28,ink);
   B(x,.76,z+.58,1.82,.09,.52,cream);
   B(x,1.35,z-.62,1.68,1.2,.08,'#24415b');
   for(const side of [-1,1]){
    B(x+side*.8,1.36,z+.57,.08,1.24,.08,trim,root,true);
    B(x+side*.8,1.36,z-.56,.08,1.24,.08,cream);
   }
   B(x,2.04,z,1.98,.25,1.74,ink);
   B(x,2.18,z,2,.05,1.78,trim,root,true);
   sign('매표소',x,2.05,z+.89,1.47,.39,trim);
   for(let j=-3;j<=3;j++)bulb(x+j*.21,.58,z+.66,.072,gold);
   B(x+.5,.92,z+.58,.33,.21,.21,ink);
   B(x+.5,.94,z+.7,.26,.09,.02,blue,root,true);
   const holder=E('a-entity',{position:x+' .1 '+z},extras);
   makeHuman(holder,{gender:'m',skin:'#efbc92',style:'suit',outfit:['#216597','#983a25','#584288'][i]}).then(h=>{
    HUMANS.add(h);h.play('Idle_Loop');
   });
  });
  function ring(parent,r,y,thick,color,lit=false){
   const m=new T.Mesh(new T.TorusGeometry(r,thick,7,48),lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,metalness:.42,roughness:.44}));
   m.rotation.x=pi/2;m.position.y=y;parent.add(m);
  }
  const boatX=C.rides[0].x;
  B(boatX,.08,23,12.3,.16,4.3,'#193547');
  for(const z of [21.65,24.35]){
   for(const d of [-1,1]){
    bar(boatX,6.5,boatX+d*4,0,z,.43,'#92321e',root,false);
    for(let k=0;k<9;k++)bulb(boatX+d*.44*k,6.5-.72*k,z+.24,.14,k%2?gold:cream);
   }
   bar(boatX-1.1,4.76,boatX+1.1,4.76,z,.18,gold);
  }
  B(boatX,6.5,23,.48,.48,3.4,'#555c74');
  for(const z of [21.65,24.35])for(const d of [-1,1]){
   bar(boatX,6.5,boatX+d*3.9,0,z,.24,blue);
   bulb(boatX,6.5,z,.65,gold);
  }
  // Raised ends keep all benches clear of the platform throughout the swing.
  boat=group(boatX,6.5,23);
  const rows=C.vikingRows;
  for(const z of [-.88,.88])for(const d of [-1,1]){
   bar(0,0,d*3.7,-4.17,z,.13,gold,boat);
   bar(0,0,d*1.35,-5.35,z,.085,'#825336',boat,false);
   bar(d*3.98,-4.05,d*4.47,-3.05,z,.28,red,boat,false);
   shape(orb,d*4.47,-3.04,z,.41,.45,.25,gold,boat,true);
  }
  rows.forEach(({x,y},i)=>{
   const deck=group(x,y,0,boat);
   B(0,-.15,0,1.08,.3,1.83,'#693525',deck);
   B(0,.25,0,.9,.18,1.26,'#ffa637',deck);
   B(Math.sign(x)*.42,.53,0,.13,.77,1.26,'#713125',deck);
   for(const side of [-1,1]){
    B(0,.06,side*.91,1.08,.68,.12,red,deck);
    B(0,.4,side*.91,1.08,.066,.15,gold,deck,true);
    B(0,.53,side*.87,.05,.4,.05,cream,deck);
    shape(orb,0,.06,side*.99,.4,.4,.09,gold,deck,true);
    shape(orb,0,.06,side*1.04,.29,.29,.06,'#153d60',deck);
    if(i){
     const prev=rows[i-1];
     bar(prev.x,prev.y+.72,x,y+.72,side*.87,.055,cream,boat);
     bar(prev.x,prev.y-.18,x,y-.18,side*.96,.095,gold,boat);
     if(Math.abs(y-prev.y)>.08)B(-.525,(prev.y-y)/2,side*.875,.1,.67+Math.abs(y-prev.y),.1,red,deck);
    }
   }
   mount('FUN0-'+i,deck,0,0,0,x<0?pi/2:-pi/2);
  });
  disc=group(176,1,23);
  D(176,.16,23,8.85,.32,'#172537');
  D(0,0,0,8.64,.24,'#273552',disc);
  D(0,.116,0,6.15,.012,'#365e80',disc);
  ring(disc,4.26,.04,.073,blue,true);ring(disc,3.04,.127,.025,gold,true);
  ring(disc,1.54,.126,.026,cream,true);ring(disc,.95,.128,.03,pink,true);
  for(let i=0;i<12;i++){
   const a=i*tau/12,g=group(3.66*Math.sin(a),.12,3.66*Math.cos(a),disc);g.rotation.y=a;
   const c=i%2?'#bd374d':'#137fa4';
   B(0,.58,.36,1.96,1.07,.24,c,g);
   B(0,.28,0,1.78,.25,.7,c,g);
   B(0,1.02,.16,2.01,.063,.07,cream,g);
   B(0,.58,.5,2.04,.1,.05,i%2?blue:gold,g,true);
   B(0,.1,-.36,1.75,.13,.06,ink,g);
   B(0,.012,-1.43,.06,.012,1.3,cream,g,true);
   mount('FUN1-'+i,g,0,-.04,0,pi);
  }
  B(138,.012,23,26,.024,18,'#152537');
  for(let i=126;i<151;i+=2)B(i,.031,23,.02,.008,18,'#315370');
  for(let i=15;i<32;i+=2)B(138,.031,i,26,.008,.02,'#315370');
  for(const [l,r,a,b] of C.rails){
   B((l+r)/2,.32,(a+b)/2,r-l+.28,.64,b-a+.28,ink);
   B((l+r)/2,.67,(a+b)/2,r-l+.21,.07,b-a+.21,a===b?pink:blue,root,true);
  }
  for(const z of [14,32])for(let x=125;x<=151;x+=6.5){
   B(x,2.1,z,.13,4.2,.13,'#758091');
   B(x,3.88,z,.19,.13,.19,cream,root,true);
  }
  for(const z of [14,32])B(138,4.1,z,26,.1,.14,blue,root,true);
  for(let x=125;x<=151;x+=3.25)B(x,4.12,23,.035,.04,18,'#65768b');
  for(let i=0;i<C.cars.length;i++){
   const g=group(targets[i].x,0,targets[i].z);cars.push(g);
   D(0,.27,0,1.84,.32,ink,g);D(0,.53,0,1.6,.35,[red,blue,gold,pink,cream,0x47d79b,0x9976ff,0xff9522][i],g);
   ring(g,.805,.25,.155,'#101620');ring(g,.775,.45,.025,cream,true);
   B(0,.91,-.51,.82,.67,.18,ink,g);
   B(0,.69,.55,.99,.18,.47,'#243145',g);
   B(0,.68,-.11,.75,.1,.6,ink,g);
   for(const d of [-1,1]){
    B(.54*d,.7,0,.16,.2,.88,ink,g);
    B(.33*d,.59,-.706,.23,.105,.09,red,g,true);
    B(.33*d,.61,.755,.21,.115,.065,cream,g,true);
   }
   B(0,.56,.805,.38,.11,.04,ink,g);
   B(.49,2.48,-.46,.023,3.22,.023,'#adb6c4',g);
   B(.49,4.08,-.46,.48,.046,.08,cream,g);
   const wheel=new T.Mesh(new T.TorusGeometry(.19,.032,6,16),new T.MeshBasicMaterial({color:ink}));
   wheel.position.set(0,1.02,.46);wheel.rotation.x=-.65;g.add(wheel);
   B(0,.81,.53,.07,.39,.07,ink,g);
   for(const d of [-1,1])B(.34*d,.58,.68,.22,.1,.1,cream,g,true);
   B(.49,1.25,-.46,.04,1.6,.04,cream,g);D(.49,2.1,-.46,.16,.2,pink,g,true);
   mount('FUN2-'+i,g,0,.34,0,0);
  }
  for(const {geo,lit,list} of batches.values()){
   const mesh=new T.InstancedMesh(geo,lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),list.length);
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
   mesh.frustumCulled=false;root.add(mesh);
   const accents=[];
   list.forEach(([,night,day],i)=>{if(day)accents.push([i,night,day]);});
   if(accents.length){
    let lastDay=false;
    NightStreet.observe(mode=>{
     const day=mode==='day';
     if(day===lastDay)return;
     lastDay=day;
     for(const [index,base,daylight] of accents)mesh.setColorAt(index,day?daylight:base);
     mesh.instanceColor.needsUpdate=true;
    });
   }
   if(lit)NightStreet.observe(v=>mesh.material.color.set(v==='day'?0xf2f2f2:0xffffff));
  }
 }
 const vec=new T.Vector3(),facing=new T.Vector3();
 function tick(p,dt){
  const here=C.inside(p.x);
  if(active!==here){
   if(!here)stopEngines();
   if(here&&!root)build();
   active=here;root.visible=here;extras.object3D.visible=here;
   document.body.classList.toggle('coastView',here);
   localCar=null;lastDrive=null;
   if(here){ready=false;socket.emit('beachSync');}
   else{seaAudio?.el.pause();}$('world').object3D.visible=!here;
   if(here){previousFog=scene.object3D.fog;scene.object3D.fog=new T.Fog(0x101010,62,169);unlock();}
   else{scene.object3D.fog=previousFog;volume(0);}
   cullOthers();
  }
  if(!here)return;
  const t=((Date.now()+(window.SERVER_OFFSET||0))/1000);
  clock=(clock+dt)%600;water.uniforms.t.value=clock;
  const inBL=p.x>124&&p.x<181&&p.z>13&&p.z<33;
  volume(muted||document.hidden?0:Math.round(100*(ARCADE.beach.inside(p.x,p.z)?0:.18+.48*C.clamp((p.z-24)/25,0,1))*(inBL?.22:1))/100);
  const viking=C.phase(0,t);boat.rotation.z=viking.angle;hands=viking.raise;
  if(motors.get(-1)?.running&&!mySeat?.startsWith('FUN2-'))engine(0,0);
  mixCars(p);
  const d=C.phase(1,t);deltaAngle=deck&&Math.abs(d.angle-deck.angle)<.2?d.angle-deck.angle:0;deck=d;disc.rotation.set(d.tilt,d.angle%tau,0);disc.position.y=d.lift;
  const now=performance.now(),driver=mySeat?.startsWith('FUN2-')?Number(mySeat.slice(5)):-1;
  if(driver>=0)drive(dt,now);
  renderCars(now,dt,driver);
  carProbe?.frame(performance.now());
  for(const {a,seat} of mounts.values()){
   a.getWorldPosition(vec);a.getWorldDirection(facing);
   seat.x=vec.x;seat.y=vec.y;seat.z=vec.z;seat.yaw=Math.atan2(facing.x,facing.z);
  }
 }
 function smoke(el,position){
  const h=el?._h;
  if(!active||!smokePose||!h?.chibi||h.smoking)return;
  const prev=h.after,pose=h.smokePose??=smokePose(h);
  const start=performance.now(),origin=position.clone();
  h.smoking=true;
  h.stopSmoke=()=>{
   pose.hide();h.smoking=false;h.after=prev;h.stopSmoke=null;
  };
  h.after=(t,c)=>{
   const phase=(performance.now()-start)/1000;
   if(!active||origin.distanceTo(position)>.02){
    h.stopSmoke();
   }else if(h.dT>=0)pose.hide();
   else pose.draw(phase%7.2,c);
   prev?.(t,c);
  };
 }
 return {smoke,audioContext:()=>seaAudio?.ctx,deckBlocked,deckHeight,spin,tick,board,ride,unlock,camera,sync,auto,leave,rest};
})();
