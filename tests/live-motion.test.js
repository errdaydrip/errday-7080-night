'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const motion=require('../public/motion');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
function exercise(fps,driver){
 const track=motion.track(!driver),dt=1000/fps,delay=driver?0:105;
 const frames=[];
 for(let i=0;i<60;i++){
  if(i===27)continue;
  const sent=i*50;
  frames.push({sent,arrival:sent+[0,23,6,34,1,12][i%6]});
 }
 let p=0,previous=0,oldPrevious=0,old=0,s=0,oldMotion=0,target=0,age=0,spread=0,oldSpread=0,n=0;
 for(let i=0;i<2.8*fps;i++){
  const now=i*dt;
  while(frames.length&&frames[0].arrival<=now){
   const {sent,arrival}=frames.shift();
   target=sent*.006;age=0;
   track.push(100000+sent,arrival,target,0,23,0,driver?6:0,0);
  }
  const sample=track.sample(now,delay,driver?155:0);
  p+=(sample.x-p)*motion.blend(dt,driver?26:32);
  age=Math.min(85,age+dt);
  old+=((driver?target+age*.006:target)-old)*(driver?motion.blend(dt,32):.15);
  if(now>500){
   s=(p-previous)*fps;oldMotion=(old-oldPrevious)*fps;
   spread+=(s-6)**2;oldSpread+=(oldMotion-6)**2;n++;
   assert(s>0&&s<10);
  }
  previous=p;oldPrevious=old;
 }
 assert(spread<oldSpread*.3);
 console.log(driver?'driver':'skater',fps,'speed RMS error',Math.sqrt(oldSpread/n).toFixed(3),'->',Math.sqrt(spread/n).toFixed(3));
}
for(const fps of [30,60,120])for(const driver of [true,false])exercise(fps,driver);
const track=motion.track();
track.push(0,0,0,0,0,3.13,7,0);
track.push(50,50,.35,1,0,-3.13,7,0);
assert(Math.abs(track.sample(50,25).yaw)>3);
assert.equal(track.sample(50,25).y,.5);
assert(track.sample(1000,0,155).x<1.5);
track.push(1050,1050,100,0,0,0);
assert.equal(track.sample(1050,105).x,100);
const server=read('server.js'),env={players:{skater:{rollerSkates:true},club:{}},dirty:new Set(['skater','club']),io:{sockets:{}},chatSectionOf(){},
 setInterval(fn,ms){assert.equal(ms,50);env.tick=fn;return {unref(){}};},flushMotion(_,set){env.batch=[...set];set.clear();}};
vm.runInNewContext(server.slice(server.indexOf('setInterval(',server.indexOf('function ejectClubPlayer')),server.indexOf('const bans=')),env);
env.tick();assert.deepEqual(env.batch,['skater','club']);
const app=read('public/app.js');
const scene={ROLLER:require('../public/roller'),ClubMotion:motion};
vm.runInNewContext(app.slice(app.indexOf('function receiveMotion('),app.indexOf("socket.on('m',")),scene);
const o={target:{set(){}}};
scene.receiveMotion(o,12,0,40,0,1000,0);
scene.receiveMotion(o,12.4,0,40,0,1050,50);
assert.equal(o.rinkTrack.sample(130,105).x,12.2);
scene.receiveMotion(o,10,0,12,0,1100,100);
assert.equal(o.rinkTrack,null);
// Slow updates must not turn into a stop on every other rendered frame.
const slow=motion.track(true);
let lastX=0;
for(let t=0;t<=4000;t+=10){
 if(t%200===0&&t!==3400)slow.push(t,t,t*.002,0,0,0);
 const x=slow.sample(t,105).x;
 if(t>2900)assert(x>lastX&&x-lastX<.025);
 lastX=x;
}
// Replay a quarter-second network stall, including a burst of queued samples.
const Coast=require('../public/coast');
for(const fps of [30,60,120]){
 const predict=motion.driver(Coast.step),rink=motion.track(true);
 let car,prev,arrival=0,render=0,next=0;
 const speeds=[[],[]];
 for(let i=0;i<fps*2.5;i++){
  const now=i*1000/fps;
  while(next<=now&&(next<1200||now>=1450)){
   car={x:127+next*.0083,z:22,vx:8.3,vz:0,yaw:Math.PI/2};
   arrival=Math.max(next,next>=1200?1450:0);
   rink.push(next,arrival,next*.006,0,42,0);next+=50;
  }
  const local=predict(car,{x:1,z:0},1/fps,now-arrival);
  const prior=render;
  render+=(rink.sample(now,165,145).x-render)*motion.blend(1000/fps,32);
  if(now>600){
   speeds[0].push((local.x-prev)*fps);
   speeds[1].push((render-prior)*fps);
  }
  prev=local.x;
 }
 for(const [j,s] of speeds.entries()){
  console.log('stall',fps,j?'rink':'drive',Math.min(...s),Math.max(...s));
  const expected=j?6:8.3;
  assert(s.every(v=>Math.abs(v-expected)<.3));
 }
}
const predict=motion.driver(Coast.step);
const parked={x:135,z:22,vx:0,vz:0,yaw:0};
assert(predict(parked,{x:1,z:0},.016,0).x>135);
assert(predict({...parked,vx:-5,recoil:.18},{x:1,z:0},.016,0).vx<0);
assert.equal(predict(parked,{x:1,z:0},.016,500).x,135);
const feed=require('../delivery').motionFeed(),players={a:{pos:[12,0,42],rot:0,rollerSkates:true}};
const packets=[],sock={data:{motionZone:'night'},emit:(...args)=>packets.push(args)};
for(const [at,x] of [[0,12],[55,12.3],[110,12.3]]){
 players.a.pos=Object.assign([x,0,42],{skateAt:at});
 feed(players,new Set(['a']),new Map([['a',sock]]),()=>'night',1000+at);
}
assert.deepEqual(packets.map(packet=>packet[3].a),[0,55,110]);
// Club floor: walking NPCs (200ms), recorded dances (100ms), freestyle (50ms).
// Mix zone transitions and regular moves in the same tick on a busy socket.
for(const period of [50,100,200])for(const fps of [30,60,120]){
 const flush=require('../delivery').motionFeed(),peer={target:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}},rot:0};
 const actors={viewer:{pos:[0,0,0],rot:0},dancer:{pos:[0,0,0],rot:0},visitor:{pos:[0,0,3],rot:0}};
 const events=[],socket={data:{motionZone:'night'},emit:(event,data,time,times)=>{
  const i=data.indexOf('dancer');assert(i>=0);
  events.push({at:time+[0,16,7,28][time/period%4],values:data.slice(i+1,i+5),stamp:times.dancer});
 }};
 for(let t=0;t<4000;t+=period){
  actors.dancer.pos=[t*.002,0,1];const marked=new Set(t===period*2?['visitor','dancer']:['dancer']);
  marked.at=new Map([['dancer',t]]);
  flush(actors,marked,new Map([['viewer',socket]]),()=>'night',t);
 }
 let pos=0,min=Infinity,max=0;
 for(let f=0;f<fps*4;f++){
  const now=f*1000/fps;
  while(events.length&&events[0].at<=now){
   const e=events.shift();scene.receiveMotion(peer,...e.values,e.stamp,e.at);
  }
  const before=pos;
  pos+=(peer.stageTrack.sample(now,265).x-pos)*motion.blend(1000/fps,32);
  if(now>800){const v=(pos-before)*fps;min=Math.min(min,v);max=Math.max(max,v);}
 }
 assert(min>1.95&&max<2.05);
 scene.receiveMotion(peer,12,0,40,0,5000,5000);
 assert.equal(peer.stageTrack,null);
}
console.log('PASS club stage delivery and walking/dance continuity at 30/60/120fps');
