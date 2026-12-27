'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const Coast=require('../public/coast'),ARCADE=require('../public/arcade');
const read=f=>fs.readFileSync(require.resolve('../'+f),'utf8');
const server=read('server.js'),client=read('public/app.js');
const players={u:{pos:[200,0,27]}},handlers={};
vm.runInNewContext(server.slice(server.indexOf("s.on('arcadeTravel'"),server.indexOf("s.on('rollerEquip'")),{
 s:{id:'u',on:(n,f)=>handlers[n]=f},players,Coast,ARCADE,io:{emit(){}},pub:()=>players,dirty:new Set()
});
function travel(direction){let answer;handlers.arcadeTravel(direction,r=>answer=r);return answer.ok;}
assert(!travel('beachEnter'));
const beach=ARCADE.beach;
for(const m of beach.machines){
 const {x,z}=m.spot;
 assert(beach.inside(x,z)&&!ARCADE.inside(x,z));
 assert(!Coast.arcadeBlocked(beach,x,z)&&!Coast.blocked(x,z),m.id);
 assert.equal(ARCADE.machines.find(v=>v.id===m.id).game,m.game);
}
assert(beach.ENTRY.z>beach.DOOR.z&&beach.ARRIVE.z<beach.DOOR.z);
for(let z=41;z>beach.ARRIVE.z;z-=.1)assert(!Coast.arcadeBlocked(beach,beach.DOOR.x,z)&&!Coast.blocked(beach.DOOR.x,z));
assert(Coast.arcadeBlocked(beach,beach.DOOR.x+3,beach.DOOR.z));
assert(Math.max(...Coast.tables.map(t=>t.z))<33);
for(let x=183;x<205;x+=.2)assert(!Coast.blocked(x,36));
assert.equal(Coast.tables.length,6);
assert(!Coast.blocked(200,27));assert(!Coast.blocked(176,39));
for(const seat of Coast.seats)assert(!Coast.blocked(...seat.stand),seat.id);
assert.equal(new Set(Coast.seats.map(s=>s.id)).size,Coast.seats.length);
const noop=()=>{},pos={x:6.6,z:24.1,set(x,y,z){Object.assign(this,{x,y,z})}};
const env={SEATS:Coast.seats,seatTaken:()=>false,myCarry:null,rig:{object3D:{position:pos}},mySeat:'TAXI-2',Coast,ARCADE,Gwangalli:{unlock:noop},window:{},myYaw:0,camYaw:0,camPitch:0,stand(){env.mySeat=null},resetRollerMovement:noop,saveState:noop,refreshAct:noop,updateWhere:noop,socket:{emit:noop},goHome:noop,near:(a,r)=>Math.hypot(a.x-pos.x,a.z-pos.z)<r,nearestSeat:()=>null};
vm.runInNewContext(client.slice(client.indexOf('function taxiTrip'),client.indexOf('let jumpV='))+client.slice(client.indexOf('function actions()'),client.indexOf("let actKey=")),env);
let buttons=env.actions();assert(buttons[0][0].includes('바다로'));assert(buttons[1][0].endsWith('집으로'));buttons[0][1]();
assert(Coast.inside(pos.x));env.mySeat='CAB-0';buttons=env.actions();assert(buttons[0][0].includes('나이트클럽으로'));buttons[0][1]();assert(!Coast.inside(pos.x));
for(const [i,r] of Coast.rides.entries()){pos.set(r.x,0,r.gate);assert(env.actions().some(a=>a[2]==='ride'+i));}
for(let i=0;i<1000;i++){
 const t=1800000000+i*.05;
 assert(Math.abs(Coast.phase(0,t).angle)<=.92);
 assert(Coast.phase(1,t).lift>.8);
 Coast.step(Coast.cars,Coast.cars.map((_,k)=>({x:Math.sin(i/17+k),z:Math.cos(i/17+k)})),.05);
 for(const q of Coast.cars)assert(q.x>=126&&q.x<=150&&q.z>=15&&q.z<=31&&Number.isFinite(q.yaw));
}
const pair=[{x:130,z:21,vx:6,vz:0},{x:132,z:21,vx:0,vz:0}];
Coast.step(pair,[],.05);
assert(pair[1].vx>pair[0].vx);
console.log('PASS taxis, beach arcade, ride gates, safe exits, car bounds and impact');

assert.equal(beach.DOOR.z,34);
assert.equal(Coast.seats.filter(q=>q.ride===1).length,12);
assert(Coast.onDisc(176,27.3)&&!Coast.onDisc(176,27.6));
assert(!Coast.blocked(176,27)&&!Coast.blocked(185,25));
assert(Coast.booths.every(([x,z])=>Coast.blocked(x,z)));
assert.equal(Coast.phase(0,Math.PI/5.4).raise,1);
assert.equal(Coast.phase(0,Math.PI*3/5.4).raise,0);
const car={x:130,z:20,yaw:0,vx:0,vz:0};
Coast.step([car],[{x:0,z:-1,reverse:true}],.05);
assert(car.z<20&&Math.abs(car.yaw)<.01);
const jp={x:176,y:1,z:26.6,clone(){return {...this}},copy(q){Object.assign(this,q)}};
const jumpContext={window:{},rig:{object3D:{position:jp}},joined:true,rollerSelectOpen:false,mySeat:'FUN1-0',
 $:()=>({classList:{contains:()=>true}}),stand(){jumpContext.mySeat=null;jp.y=0;}};
vm.runInNewContext(client.slice(client.indexOf('let jumpV='),client.indexOf('window.jump=jump;'))+'jump();this.velocity=jumpV;',jumpContext);
assert.equal(jumpContext.mySeat,null);assert.equal(jp.y,1);assert(jumpContext.velocity>6);
console.log('PASS ride geometry, seats, jump release, arm phase and reverse');

assert.equal(Coast.booths.length,1);
assert(Coast.taxiDoor(Coast.taxi.x,Coast.taxi.z-1.5)&&Coast.taxiDoor(Coast.taxi.x-.6,Coast.taxi.z+1.5));
assert(!Coast.taxiDoor(Coast.taxi.x+4,Coast.taxi.z)&&!Coast.taxiDoor(Coast.taxi.x,Coast.taxi.z+1.9));
assert(Coast.blocked(210,31)&&!Coast.blocked(210,35));
const vSeats=[{ride:0,x:163.5,z:23,y:.9},{ride:0,x:164.5,z:23,y:.9}];
const airborne={x:164.4,z:25.3,y:1.1};
assert.equal(Coast.vikingSeat(airborne,2,vSeats,()=>false),vSeats[1]);
assert.equal(Coast.vikingSeat(airborne,2,vSeats,q=>q===vSeats[1]),vSeats[0]);
assert(!Coast.vikingSeat(airborne,null,vSeats,()=>false));
assert(!Coast.vikingSeat(airborne,2,vSeats,()=>true));
assert(!Coast.vikingSeat(airborne,2,[{...vSeats[1],y:4}],()=>false));
env.ITEM_SHORT=Object.fromEntries(Object.keys(Coast.pickups).map(k=>[k,k]));
pos.set(170,0,35.6);assert(env.actions().some(a=>a[2]==='donate'));
env.window.BEACH_ALBA={x:192,z:27.35};
pos.set(192,0,27.35);assert(env.actions().some(a=>a[2]==='donate'));
const shopper={pos:[0,0,0]},events=[];
vm.runInNewContext(server.slice(server.indexOf("s.on('pickup'"),server.indexOf("s.on('place'")),{
 s:{id:'u',on:(n,f)=>handlers[n]=f},players:{u:shopper},Coast,PICK:{},io:{emit:(n,e)=>events.push(e.kind)}
});
for(const [k,src] of Object.entries(Coast.pickups)){
 pos.set(src.x,0,src.z+1.15);
 assert(!Coast.blocked(pos.x,pos.z));
 assert(env.actions().some(a=>a[2]==='p-'+k),k);
 shopper.lastAct=0;shopper.pos=[pos.x,0,pos.z];handlers.pickup(k);assert.equal(events.pop(),k);
 shopper.lastAct=0;shopper.pos=[160,0,42];handlers.pickup(k);assert.equal(events.length,0);
}
const timers={},guests={human:{pos:[176,0,39]}};
for(let i=0;i<3;i++)guests['seaNpc'+i]={isNpc:true,pos:[[176,0,42],[182.2,0,35.7],[164,0,31.4]][i]};
const visitors={players:guests,Coast,ARCADE,npcTable:{canOrder:()=>false,kinds:()=>[]},seaNpc:{isNpc:id=>id.startsWith('seaNpc')},npc:{settings:()=>({enabled:true,target:10})},setInterval:(fn,ms)=>{timers[ms]=fn;return {unref:noop}},dirty:new Set(),bcOnline:noop,broadcastNpcIds:noop,look:o=>o,io:{emit:noop}};
vm.runInNewContext(server.slice(server.indexOf('const coastPaths='),server.indexOf('const bumperCars='))+'this.guests=coastGuests;',visitors);
timers[1000]();assert.equal(visitors.guests.length,3);
for(const {path} of visitors.guests)path.forEach(([x,z],i)=>{
 const [u,v]=path[(i+1)%path.length];
 for(let j=0;j<=100;j++){
  const a=x+(u-x)*j/100,b=z+(v-z)*j/100;
  assert(!Coast.blocked(a,b)&&!beach.inside(a,b)&&!Coast.arcadeBlocked(beach,a,b),[a,b].join(','));
 }
});
for(let i=0;i<1000;i++)timers[100]();
for(let i=0;i<3;i++)delete guests['seaNpc'+i];timers[1000]();assert.equal(visitors.guests.length,0);
console.log('PASS taxi door, Viking jump, donations, food pickup, alley, guest paths and cleanup');
assert.equal(Coast.seats.filter(s=>s.ride===0).length,8);
for(const row of Coast.vikingRows)for(let a=-.92;a<.93;a+=.01){
 const bottom=6.5+row.x*Math.sin(a)+row.y*Math.cos(a)-.54*Math.abs(Math.sin(a))-.3*Math.cos(a);
 assert(bottom>.16,'hull crosses deck');
}
const jumper={...jumpContext,mySeat:'FUN0-7',Coast,performance:{now:()=>time},keys:{},joyX:0,joyY:0,socket:{emit:noop}};
let time=0;
vm.runInNewContext(client.slice(client.indexOf('let boatAction='),client.indexOf('window.jump=jump;')),jumper);
jumper.jump();time=270;assert(jumper.myBoatPose().airborne);
time=540;assert(!jumper.myBoatPose().airborne);
time=1539;assert(jumper.myBoatPose());time=1540;assert.equal(jumper.myBoatPose(),null);
jumper.jump();time=2200;jumper.keys.KeyW=true;jumper.myBoatPose();jumper.keys.KeyW=false;
time=3199;assert(jumper.myBoatPose());time=3200;assert(!jumper.myBoatPose());
assert.equal(jumper.mySeat,'FUN0-7');
const rosterPlayers={a:{pos:[1],nick:'a'},b:{pos:[181],nick:'b'},c:{pos:[188],nick:'c',isNpc:true},d:{pos:[1],nick:'d',gone:true}};
const seen={},listeners=new Map(['a','b'].map(id=>[id,{data:{},emit:(event,count,rows)=>{seen[id]=[count,...rows.map(([k])=>k)]}}]));
const roster={players:rosterPlayers,io:{sockets:{sockets:listeners}},Coast};
vm.runInNewContext(server.slice(server.indexOf('function bcOnline'),server.indexOf('setInterval(()=>bcOnline'))+server.slice(server.indexOf('function chatSectionOf'),server.indexOf('function deliverChat')),roster);
roster.bcOnline();assert.deepEqual(seen.a,[1,'a']);assert.deepEqual(seen.b,[2,'b','c']);
rosterPlayers.a.pos=[169];roster.bcOnline();assert.deepEqual(seen.b,[3,'a','b','c']);
const testCar={x:134,z:19,yaw:0,vx:0,vz:0};
for(let i=0;i<4;i++)Coast.step([testCar],[{x:0,z:1}],.05);
assert(testCar.vz>5.8&&testCar.vz<8.4);
for(let i=0;i<3;i++)Coast.step([testCar],[{x:0,z:-1,reverse:true}],.05);
assert(testCar.vz<0);
const hornPulses=[];
const ctx={currentTime:0,state:'running',createOscillator:()=>({frequency:{setValueAtTime:noop,setTargetAtTime:noop},connect:()=>({connect:noop}),start:t=>hornPulses.push(t),stop:noop}),createGain:()=>({gain:{setValueAtTime:noop,linearRampToValueAtTime:noop}})};
vm.runInNewContext(client.slice(client.indexOf('function hornSound'),client.indexOf('function horn()'))+'hornSound()', {muted:false,hornCtx:ctx});
assert.deepEqual(hornPulses,[0,.178]);
console.log('PASS 8 benches, standing jump, chat rosters, steering and double horn');
const jobs=[],log=[];
const mealEnv={...visitors,process:{env:{}},ROLLER:{tables:[]},io:{emit:(event,data)=>log.push([event,data])},setTimeout(fn,ms){jobs.push({fn,ms});return {unref:noop}}};
function part(a,b){const start=server.indexOf(a);return server.slice(start,server.indexOf(b,start));}
vm.runInNewContext(part('const TABLES=',"const {refill:")+part('const ALBA_HOME=',"if(!process.env.WAITER_OFF)")+part('const npcTable=',"npc=require('./npc')")+part('const coastPaths=','const bumperCars=')+'this.guests=coastGuests;',mealEnv);
guests.seaNpc0={pos:[182,0,36],isNpc:true,nick:'test'};
timers[1000]();const diner=mealEnv.guests[0];diner.mealNext=true;diner.cool=0;
for(let i=0;i<350&&!jobs.length;i++)timers[100]();
assert(log.some(([e])=>e==='beachAlbaJob'));assert(!log.some(([e])=>e==='drink'));
jobs.sort((a,b)=>a.ms-b.ms).forEach(job=>job.fn());
for(let i=0;i<270&&diner.meal;i++)timers[100]();
assert.equal(log.filter(([e])=>e==='drink').length,2);
assert(!guests.seaNpc0.seat);
console.log('PASS NPC walks to table, orders, waits for service, drinks and vacates seat');
