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
vm.runInNewContext(server.slice(server.indexOf('let rinkOnly='),server.indexOf('const bans=')),env);
env.tick();assert.deepEqual(env.batch,['skater']);env.tick();assert.deepEqual(env.batch,['club']);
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
