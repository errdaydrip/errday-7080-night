'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(require.resolve('../'+f),'utf8');
const server=read('server.js'),app=read('public/app.js'),beach=read('public/gwangalli.js');
const players={user:{pos:[1,0,3],rot:1},npc:{pos:[2,0,4],rot:0,dance:3},gone:{gone:true}};
let tick;
const sent=[],env={players,io:{volatile:{emit(...args){sent.push(args);}}},setInterval(fn,ms){
 assert.equal(ms,100);tick=fn;return {unref(){}};
}};
vm.runInNewContext(server.slice(server.indexOf('const dirty=new Set()'),server.indexOf('const bans='))+'this.changed=dirty;',env);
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
