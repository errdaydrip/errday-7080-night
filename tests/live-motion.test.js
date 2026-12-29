'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(require.resolve('../'+f),'utf8');
const server=read('server.js'),app=read('public/app.js'),beach=read('public/gwangalli.js');
const players={user:{pos:[1,0,3],rot:1},npc:{pos:[2,0,4],rot:0,dance:3},gone:{gone:true}};
let tick;
const sent=[],env={players,io:{emit(...args){sent.push(args)},volatile:{emit(...args){sent.push(args);}}},setInterval(fn,ms){
 assert.equal(ms,100);tick=fn;return {unref(){}};
}};
vm.runInNewContext(server.slice(server.indexOf('const skateTimes='),server.indexOf('const bans='))+'this.changed=dirty;',env);
for(const key of ['user','npc','user','gone'])env.changed.add(key);
tick();tick();
assert.equal(sent.length,1);
assert.equal(sent[0][0],'m');
assert.deepEqual([...sent[0][1]],['user',1,0,3,1,0,'npc',2,0,4,0,3]);
const others={},handlers={};
for(const id of ['user','npc'])others[id]={target:{set(...coords){this.pos=coords}}};
vm.runInNewContext(app.slice(app.indexOf("socket.on('m',"),app.indexOf("socket.on('seatRejected',")),{others,socket:{on(k,fn){handlers[k]=fn}}});
handlers.m(sent[0][1]);
assert.deepEqual(others.user.target.pos,players.user.pos);
assert.deepEqual(others.npc.target.pos,players.npc.pos);
assert.equal(others.npc.dance,3);
others.user.seat='FUN2-0';handlers.m(['user',4,0,2,0,0]);
assert.deepEqual(others.user.target.pos,players.user.pos);
assert.doesNotMatch(app+beach,/ClubMotion|rinkTrack|stageTrack/);
assert.doesNotMatch(read('public/index.html'),/src="motion\.js/);
console.log('PASS shared player and NPC updates, seated rider ownership');

// Run the deployed rendering functions with real server physics and delayed packets.
const C=require('../public/coast');
function renderReplay(fps,gap,mode){
 const fleet=[{x:127,z:22,vx:8.3,vz:0,yaw:Math.PI/2,motor:1}];
 if(mode==='impact')fleet.push({x:140,z:22,vx:0,vz:0,yaw:0});
 const cars=fleet.map(q=>({position:{x:q.x,z:q.z},rotation:{y:q.yaw}}));
 const ctx={C,cars,ready:true};
 vm.runInNewContext(beach.slice(beach.indexOf(' let carOffset='),beach.indexOf(' function sync(list')),ctx);
 const hits=[],contacts=new Set(),packets=[];
 for(let t=0;t<=2400;t+=50){
  if(t)C.step(fleet,[{x:mode==='turn'&&t>1000?-1:1,z:0}],.05,hits,contacts);
  const jitter=[0,28,5,36,12][t/50%5];
  packets.push({t,arrival:t>=1000&&t<1000+gap?1000+gap:t+jitter,list:fleet.map(q=>({...q}))});
 }
 let min=Infinity,max=0,prior=cars[0].position.x;
 for(let i=0;i<2.4*fps;i++){
  const now=i*1000/fps;
  while(packets.length&&packets[0].arrival<=now){
   const ev=packets.shift();
   ctx.carStamp(ev.t+100000,ev.arrival,!ctx.targets);
   ctx.targets=ev.list;
  }
  ctx.renderCars(now,1/fps);
  const p=cars[0].position,v=(p.x-prior)*fps;
  assert(p.x>=126&&p.x<=150&&Math.abs(v)<=18.001);
  if(i>fps*.6){min=Math.min(min,v);max=Math.max(max,v);}
  prior=p.x;
 }
 if(mode==='forward'){
  assert(min>0&&max<=11.001);
  if(gap===0)assert(min>8&&max<8.6);
 }else if(mode==='turn')assert(min< -6);
 else assert(hits.length&&min<0);
 return [min,max].map(v=>v.toFixed(2));
}
for(const fps of [30,60,120]){
 for(const gap of [0,250,400,450,650])console.log(fps,gap,renderReplay(fps,gap,'forward'));
 renderReplay(fps,0,'turn');renderReplay(fps,0,'impact');
}
const probeText=beach.slice(beach.indexOf(' const carProbe='),beach.indexOf(' let nextHit='));
function probe(search){
 const logs=[],ctx={URLSearchParams,location:{search},mySeat:'FUN2-0',ready:true,document:{hidden:false,addEventListener(){}},
  cars:[{position:{x:129,z:21}}],targets:[{vx:3,vz:0,motor:1}],lastDrive:{x:1,z:0},sys(){},
  socket:{connected:true,emit:(k,v)=>logs.push([k,v])}};
 vm.runInNewContext(probeText+'this.probe=carProbe;',ctx);
 if(!ctx.probe)return [];
 for(let i=0;i<4200;i++){
  const now=i*10;
  if(i%5===0)ctx.probe.packet(100000+now,now+(i===40?95:0));
  ctx.probe.frame(now);
 }
 return logs;
}
assert.equal(probe('').length,0);
const checks=probe('?carcheck=1');
assert.equal(checks.length,3);assert.equal(checks[0][0],'carTiming');
assert.deepEqual(Array.from(checks[0][1]),[100,10,0,200,145,1,50,0,1,10000,10000,0,0,0]);
const reports=[],handler={},context={s:{id:'rider',on:(k,f)=>handler[k]=f},players:{rider:{seat:'FUN2-0'}},carIndex:()=>0,console:{log:(k,v)=>reports.push(JSON.parse(v))}};
vm.runInNewContext(server.slice(server.indexOf(' let lastTiming='),server.indexOf(" s.on('beachDrive'")),context);
handler.carTiming(['bad']);handler.carTiming(checks[0][1]);handler.carTiming(checks[0][1]);
assert.equal(reports.length,1);assert.equal(reports[0].jitter,1);

// Driver path: run the real server tick and input handler. Delay downstream
// snapshots, including an exact 463 ms reception gap, while steering locally.
function drivingTest(fps,mode){
 let now=0,step,drive,tick=0,lastArrival=0,largestGap=0;
 const queue=[],drivers={me:{pos:[129,0,18],seat:'FUN2-0'}};
 const emit=(event,list,hits,stamp,ack)=>{
  const at=stamp>800&&stamp<=1250?1263:stamp+([0,30,8,15][(stamp/50)%4]);
  queue.push({list:JSON.parse(JSON.stringify(list)),at,stamp,hits,ack});
 };
 const world={Coast:C,players:drivers,io:{sockets:{sockets:new Map([['me',{emit}]])}},
  Date:{now:()=>now},setInterval(f){step=f;return {unref(){}}},s:{id:'me',on:(k,f)=>drive=f}};
 vm.runInNewContext(server.slice(server.indexOf('const bumperCars='),server.indexOf("io.on('connection'"))+
  server.slice(server.indexOf(" s.on('beachDrive'"),server.indexOf(" s.on('disconnect',()=>driverInput"))+
  'this.list=bumperCars;',world);
 const list=world.list;
 Object.assign(list[0],{x:127,z:22,vx:8.3,yaw:Math.PI/2});
 if(mode==='impact')Object.assign(list[1],{x:142,z:22});
 const cars=list.map(q=>({position:{x:q.x,z:q.z},rotation:{y:q.yaw}}));
 const ctx={C,cars,ready:true,targets:JSON.parse(JSON.stringify(list))};
 vm.runInNewContext(beach.slice(beach.indexOf(' let carOffset='),beach.indexOf(' function sync(list'))+
  'this.command=c=>{localCommand=c};this.driver=()=>localCar;',ctx);
 let min=100,max=-100,prev=127,turned=false,slowed=false,contact=false,kicked=false;
 let lastCmd=-100;
 for(let i=0;i<fps*2.5;i++){
  const frame=1000*i/fps;
  while(tick+50<=frame+.001){now=tick+=50;step();}
  now=frame;
  const cmd={x:frame>=900&&mode==='turn'?-1:frame>=900&&mode==='release'?0:1,z:0};
  if(now-lastCmd>=49.999){drive({...cmd,clock:now});lastCmd=now;}
  ctx.command(cmd);
  while(queue.length&&queue[0].at<=now+.001){
   const e=queue.shift();
   largestGap=Math.max(largestGap,e.at-lastArrival);lastArrival=e.at;
   contact ||= !!e.hits;
   ctx.targets=e.list;ctx.carStamp(e.stamp,e.at,false);ctx.acceptDriver(e.list,e.ack,e.at);
   assert(Number.isFinite(e.ack));
  }
  ctx.renderCars(now,1/fps,0);
  const x=cars[0].position.x,speed=(x-prev)*fps;prev=x;
  if(frame>500){min=Math.min(min,speed);max=Math.max(max,speed);}
  if(frame>1000&&frame<1250){turned ||= speed< -2;slowed ||= speed<5;}
  if(contact&&speed<0)kicked=true;
  assert(x>=126&&x<=150&&Math.abs(speed)<24);
 }
 assert.equal(largestGap,463);
 if(mode==='straight'){console.log('driver 463ms',fps,min,max);assert(min>7.7&&max<8.9);}
 if(mode==='turn')assert(turned);
 if(mode==='release')assert(slowed);
 if(mode==='impact')assert(contact&&kicked);
 ctx.renderCars(2600,1/fps,-1);assert.equal(ctx.driver(),null);
}
for(const fps of [30,60,120])for(const mode of ['straight','turn','release','impact'])drivingTest(fps,mode);

// Time-stamped skating is limited to unseated rink NPCs. Exercise the real
// delivery and playback code with several samples arriving in one frame.
const ROLLER=require('../public/roller');
const bot={pos:[5,0,40],rollerSkates:true,isNpc:true,rot:0,rollerMotion:'skate'};
const peers={bot,person:{...bot,isNpc:false},street:{...bot,pos:[1,0,6]},bench:{...bot,seat:'R1'}};
let serverNow=0,batch,ordinary,timed;
const sim={players:peers,ROLLER,Date:{now:()=>serverNow},io:{
 volatile:{emit:(event,data)=>ordinary=data},emit:(event,data,times)=>timed={data,times}},
 setInterval(fn){batch=fn;return {unref(){}}}};
vm.runInNewContext(server.slice(server.indexOf('const skateTimes='),server.indexOf('const bans='))+'this.changed=dirty;',sim);
for(const id in peers)sim.changed.add(id);
batch();
assert.deepEqual(Array.from(ordinary).filter((v,i)=>i%6===0),['person','street','bench']);
assert.deepEqual(Array.from(timed.times),[0,'skate']);
const queue=[];
for(let t=0;t<=4800;t+=200){
 serverNow=t+100000;bot.pos=[5+t*.0026,0,40];sim.changed.add('bot');serverNow+=60;batch();
 const arrival=t>=2000&&t<=2400?2463:t+[0,35,10,55][(t/200)%4];
 queue.push({...timed,arrival});
}
for(const fps of [30,60,120]){
 let now=0,index=0,position=5,min=Infinity,max=0;
 const target={x:5,y:0,z:40,set(x,y,z){Object.assign(this,{x,y,z});}};
 const botView={target,rot:0},events={};
 vm.runInNewContext(app.slice(app.indexOf("socket.on('m',"),app.indexOf("socket.on('seatRejected',")),
  {others:{bot:botView},ROLLER,performance:{now:()=>now},socket:{on(k,fn){events[k]=fn;}}});
 for(let f=0;f<fps*5;f++){
  const frame=f*1000/fps;
  while(index<queue.length&&queue[index].arrival<=frame){
   const packet=queue[index++];now=packet.arrival;events.m(packet.data,packet.times);
  }
  const pose=botView.skating.sample(frame);
  const v=(pose.x-position)*(1-Math.exp(-35/fps))*fps;
  if(frame>1100){min=Math.min(min,v);max=Math.max(max,v);}
  position+=v/fps;
 }
 console.log('rink NPC speed',fps,min,max);
 assert(min>2.45&&max<2.75);
 events.m(['bot',5,0,10,0,0]);assert.equal(botView.skating,null);
}
const spin=ROLLER.playback();
spin.push(0,0,5,0,40,3.1,'skate');spin.push(200,200,6,1,40,-3.1,'jump');
const mid=spin.sample(780);assert(Math.abs(mid.rot)>3.13);assert.equal(mid.y,.5);
assert.equal(spin.sample(1000).x,6);assert.equal(spin.sample(1600),null);
// Same-rink NPC poses should run once per presented frame, even at the far wall.
const worldSource=read('public/world.js');
for(const fps of [60,120]){
 let updates=0,animate;
 const h={mixer:{update(){updates++}}},avatar={el:{object3D:{visible:true},_h:h},skating:{}};
 const scope={window:{IN_ROLLER:true,HUMANS:new Set([h])},CULL:{farAnim:12,animMs:50},
  AFRAME:{registerComponent(key,impl){animate=impl.tick;}}};
 vm.runInNewContext(app.slice(app.indexOf('function setAvatarVisible('),app.indexOf('function cullOthers('))+
 worldSource.slice(worldSource.indexOf("AFRAME.registerComponent('mixers'"),worldSource.indexOf('window.HUMANS=new Set()')),scope);
 scope.setAvatarVisible(avatar,true,24);
 for(let i=0;i<fps;i++)animate(i*1000/fps,1000/fps);
 assert.equal(updates,fps);
 scope.setAvatarVisible(avatar,false,24);animate(1100,16);assert.equal(updates,fps);
 scope.window.IN_ROLLER=false;scope.setAvatarVisible(avatar,true,24);assert.equal(h.animInterval,50);
}
const bend=ROLLER.playback();
for(const [i,[x,y,z,a]] of [[3,0,34,3],[4,1,34.5,3.1],[4.5,0,35.5,-3.05],[4,0,36,-2.8]].entries())
 bend.push(i*200,i*200,x,y,z,a,'skate');
const points=[];
for(let t=0;t<=600;t++){
 const q=bend.sample(680+t);
 assert(q.y>=0&&q.y<=1&&q.z>=34&&q.z<=36&&q.x<=4.5);
 points.push({...q});
}
for(const t of [200,400])for(const key of ['x','y','z']){
 const accel=points[t+1][key]-2*points[t][key]+points[t-1][key];
 assert(Math.abs(accel)<.0002);
}
console.log('PASS distant rink limb cadence and smooth corner tangents');
