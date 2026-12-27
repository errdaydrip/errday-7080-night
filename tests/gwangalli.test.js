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
const env={rig:{object3D:{position:pos}},mySeat:'TAXI-2',Coast,ARCADE,Gwangalli:{unlock:noop},window:{},myYaw:0,camYaw:0,camPitch:0,stand(){env.mySeat=null},resetRollerMovement:noop,saveState:noop,refreshAct:noop,updateWhere:noop,socket:{emit:noop},goHome:noop,near:(a,r)=>Math.hypot(a.x-pos.x,a.z-pos.z)<r,nearestSeat:()=>null};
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
