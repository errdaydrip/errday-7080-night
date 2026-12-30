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
assert.equal(Coast.tables.length,9);
assert.deepEqual(Coast.tables.slice(0,6),[185,190,195].flatMap(x=>[29,32.5].map(z=>({x,z}))));
assert.deepEqual(Coast.seats.filter(s=>s.table==='BED').map(s=>s.id),Array.from({length:8},(_,i)=>'BED-'+(47+i)));
for(const [i,t] of Coast.tables.entries()){
 const chairs=Coast.seats.filter(s=>s.table==='B'+(i+1));
 assert.equal(chairs.length,4);
 assert.equal(!!t.covered,i>=6);
 for(const s of chairs)assert(!Coast.blocked(s.x,s.z));
 if(t.covered)for(let z=t.z;z<27.35;z+=.05)assert(!Coast.blocked(t.x+(t.x===195?-2:2),z));
}
assert(!Coast.blocked(200,27));assert(!Coast.blocked(176,39));
for(const seat of Coast.seats)assert(!Coast.blocked(...seat.stand),seat.id);
assert.equal(new Set(Coast.seats.map(s=>s.id)).size,Coast.seats.length);
const noop=()=>{},pos={x:6.6,z:24.1,set(x,y,z){Object.assign(this,{x,y,z})}};
const env={SEATS:Coast.seats,seatTaken:()=>false,myCarry:null,rig:{object3D:{position:pos}},mySeat:'TAXI-2',Coast,ARCADE,Gwangalli:{unlock:noop},window:{},myYaw:0,camYaw:0,camPitch:0,stand(){env.mySeat=null},resetRollerMovement:noop,saveState:noop,refreshAct:noop,updateWhere:noop,socket:{emit:noop},goHome:noop,near:(a,r)=>Math.hypot(a.x-pos.x,a.z-pos.z)<r,nearestSeat:()=>null};
vm.runInNewContext(client.slice(client.indexOf('function taxiTrip'),client.indexOf('let jumpV='))+client.slice(client.indexOf('function actions()'),client.indexOf("let actKey=")),env);
let buttons=env.actions();assert(buttons[0][0].includes('바닷가로'));assert(buttons[2][0].endsWith('집으로'));buttons[0][1]();
assert(Coast.inside(pos.x));pos.set(Coast.taxi.x+2.8,0,Coast.taxi.z);assert(env.actions().some(b=>b[2]==='cab'));env.mySeat='CAB-0';buttons=env.actions();assert(buttons[0][0].includes('나이트클럽으로'));buttons[0][1]();assert(!Coast.inside(pos.x));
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
assert(pair[0].vx<0);
Coast.step(pair,[{x:1,z:0}],.05);
assert(pair[0].vx<0);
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
const jumpContext={Coast,window:{},rig:{object3D:{position:jp}},joined:true,rollerSelectOpen:false,mySeat:'FUN1-0',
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
const center=Coast.rides[0].x;
assert(center<164&&Coast.blocked(center-6,23)&&!Coast.blocked(center+6.6,23));
const deckPos={x:center,y:1,z:23,set(x,y,z){Object.assign(this,{x,y,z})}};
let swing=0;
const jumper={...jumpContext,mySeat:'FUN0-3',Coast,keys:{},joyX:0,joyY:0,socket:{emit:noop},
 camYaw:0,marker:{setAttribute:noop},seatTaken:()=>false,updateWhere:noop,
 sit:s=>jumper.mySeat=s.id,Gwangalli:{ride(id){
 const {x,y}=Coast.vikingRows[+id.slice(5)];
 return {id,x:center+x*Math.cos(swing)-y*Math.sin(swing),y:6.5+x*Math.sin(swing)+y*Math.cos(swing),z:23};
 }}};
vm.runInNewContext(client.slice(client.indexOf('let boatAction='),client.indexOf('window.jump=jump;')),jumper);
function frames(n){for(let i=0;i<n;i++)jumper.walkOnBoat(deckPos,1/60);}
jumper.jump();assert.equal(jumper.mySeat,null);
frames(20);assert(deckPos.y>2);
frames(21);assert.equal(jumper.mySeat,null);
jumper.keys.KeyD=true;frames(20);jumper.keys.KeyD=false;assert(deckPos.x>center+.4);
swing=.72;frames(57);assert(deckPos.x>center+3);assert.equal(jumper.mySeat,null);
frames(5);assert.equal(jumper.mySeat,'FUN0-4');
jumper.jump();jumper.keys.KeyW=true;frames(60);
assert.equal(jumper.mySeat,null);assert(deckPos.z<20.32);
assert(!Coast.blocked(deckPos.x,deckPos.z));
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
const freqs=[],peaks=[];
const ctx={currentTime:0,state:'running',createOscillator:()=>({frequency:{},connect:lp=>lp,start(){freqs.push(this.frequency.value)},stop:noop}),createBiquadFilter:()=>({frequency:{},connect:noop}),createGain:()=>({gain:{setValueAtTime:noop,linearRampToValueAtTime:v=>peaks.push(v)},connect:noop})};
vm.runInNewContext(client.slice(client.indexOf('function hornSound'),client.indexOf('function horn()'))+'hornSound();hornSound(.35);',{muted:false,document:{hidden:false},Gwangalli:{audioContext:()=>ctx}});
assert.deepEqual(freqs,[415,494,415,494]);assert(peaks[0]>.35&&peaks[2]<peaks[0]*.36);
assert(Coast.audibility(4,25)>Coast.audibility(21,25));
const sea=read('public/gwangalli.js'),mixes=[];
const mixer={performance:{now:()=>100},nextMix:0,lastSample:50,ready:true,C:Coast,mySeat:'FUN2-0',motors:new Map(),
 targets:[0,3,9,27].map(x=>({x,z:0,vx:1,vz:0,motor:x===3?-1:1})),engine:(...v)=>mixes.push(v)};
vm.runInNewContext(sea.slice(sea.indexOf(' function mixCars'),sea.indexOf(' function engine(')),mixer);
mixer.mixCars({x:0,z:0});
assert.equal(mixes.length,2);assert.equal(mixes[0][0],-1);assert(mixes[0][3]>.29&&mixes[0][3]<.37&&mixes[0][3]>mixes[1][3]);
const seatEnv={seatTaken:()=>false,marker:{setAttribute:noop},rig:{object3D:{position:{set:noop}}},socket:{emit:noop},updateWhere:noop,camYaw:.6,camPitch:.22,camDist:5,camGoal:{}};
vm.runInNewContext(client.slice(client.indexOf('function sit(s)'),client.indexOf('function stand()')),seatEnv);
seatEnv.sit(Coast.seats.find(s=>s.table==='BED'));assert.equal(seatEnv.camGoal,null);
assert.deepEqual([seatEnv.camYaw,seatEnv.camPitch,seatEnv.camDist],[.6,.22,5]);
console.log('PASS walking on moving Viking, dismount, sunbed, remote motors and classic horn');
const jobs=[],log=[];
const mealEnv={...visitors,process:{env:{}},ROLLER:{tables:[]},io:{emit:(event,data)=>log.push([event,data])},setTimeout(fn,ms){jobs.push({fn,ms});return {unref:noop}}};
function part(a,b){const start=server.indexOf(a);return server.slice(start,server.indexOf(b,start));}
vm.runInNewContext(part('const TABLES=',"const {refill:")+part('const ALBA_HOME=',"if(!process.env.WAITER_OFF)")+part('const npcTable=',"npc=require('./npc')")+part('const coastPaths=','const bumperCars=')+'this.guests=coastGuests;',mealEnv);
guests.seaNpc0={pos:[182,0,36],isNpc:true,nick:'test'};
timers[1000]();const diner=mealEnv.guests[0];diner.mealNext=true;diner.cool=0;
for(let i=0;i<350&&!jobs.length;i++)timers[100]();
assert(log.some(([e])=>e==='beachAlbaJob'));assert(!log.some(([e])=>e==='drink'));
const runJobs=()=>{while(jobs.length){jobs.sort((a,b)=>a.ms-b.ms);jobs.shift().fn();}};
runJobs();
for(let i=0;i<3000&&diner.meal;i++){timers[100]();runJobs();}
assert.equal(log.filter(([e])=>e==='eat').length,6);
assert.equal(log.filter(([e])=>e==='drink').length,6);
assert(!guests.seaNpc0.seat);
console.log('PASS NPC walks to table, orders random food and drink, eats and drinks all 6 each, then vacates seat');

const impacts=[],contacts=new Set();
function collide(speed){
 const cars=[{x:130,z:21,vx:speed,vz:0},{x:131.89,z:21,vx:0,vz:0}];
 Coast.step(cars,[],.01,impacts,contacts);
 return cars;
}
collide(.3);assert.equal(impacts.length,0);
collide(7);collide(7);assert.equal(impacts.length,1);
const apart=collide(6);apart[1].x=135;
Coast.step(apart,[],.01,impacts,contacts);
collide(12);assert.equal(impacts.length,2);
const buzz=[],vol=[],param={setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:v=>vol.push(v)};
const hitEnv={C:Coast,active:true,document:{hidden:false},IS_MOBILE:true,navigator:{vibrate:n=>buzz.push(n)},
 rig:{object3D:{position:{x:131,z:21}}},mySeat:'FUN2-1',performance:{now:()=>hitTime},muted:false,
 seaAudio:{ctx:{state:'running',currentTime:0,createOscillator:()=>({frequency:param,start:noop,stop:noop,connect:noop}),createGain:()=>({gain:param,connect:noop})}}};
let hitTime=0;
vm.runInNewContext(sea.slice(sea.indexOf(' let nextHit='),sea.indexOf(' function sync(')),hitEnv);
hitEnv.impact([impacts[0]]);hitEnv.impact(impacts);
assert.equal(buzz.length,1);assert.equal(vol.length,2);
hitTime+=250;hitEnv.impact(impacts);assert(buzz[1]>buzz[0]&&vol[2]>vol[0]);
hitTime+=250;hitEnv.mySeat='FUN2-3';hitEnv.impact(impacts);
assert(vol[4]<vol[0]&&buzz.length===2);
hitTime+=250;hitEnv.mySeat='FUN2-0';hitEnv.navigator={};hitEnv.impact(impacts);
assert.equal(vol.length,8);
hitTime+=250;hitEnv.muted=true;hitEnv.impact(impacts);assert.equal(vol.length,8);
console.log('PASS impact strength, contact reset, local haptics, nearby audio and mute');
for(let i=1;i<3;i++)guests['seaNpc'+i]={pos:[176+i,0,42],isNpc:true};
timers[1000]();
const callRide=msg=>mealEnv.coastRideCommand(guests.human,msg);
assert(!callRide('모여'));assert(!callRide('바이킹 타지마'));assert(!callRide('범퍼카 재밌어요?'));
assert.deepEqual([0,1,2,3,4,5,6,7,8,9].map(Coast.responseCount),[0,1,1,2,3,3,4,5,5,6]);
for(let n=10;n<=70;n++)for(let k=0;k<100;k++){
 const take=Coast.responseCount(n);assert(take>=n*.6-1e-8&&take<=n*.7+1e-8);
}
let waitingParty;
for(const [cmd,prefix] of [['범퍼카타자','FUN2-'],['다들 바이킹으로 집합!',''],['바이킹 타자','FUN0-'],['디스코팡팡 앞에 모여',''],['타자','FUN1-']]){
 if(cmd==='타자')guests.human.pos=[176,0,29];
 const picked=()=>vm.runInNewContext('lastBeachCall.get(players.human).ids',mealEnv);
 assert(callRide(cmd),cmd);
 const selected=mealEnv.guests.filter(g=>picked().has(g.id));
 assert.equal(selected.length,2);
 if(waitingParty)assert.deepEqual(selected,waitingParty);
 waitingParty=prefix?null:selected;
 assert(callRide(cmd),cmd);
 assert.deepEqual(mealEnv.guests.filter(g=>picked().has(g.id)),selected);
 for(let k=0;k<230;k++)timers[100]();
 for(const g of selected){
  const p=guests[g.id];assert(prefix?p.seat?.startsWith(prefix):!p.seat&&g.call==='waiting',cmd+JSON.stringify(p));
 }
 if(prefix)assert.equal(new Set(selected.map(g=>guests[g.id].seat)).size,2);
}
console.log('PASS selected beach guests gather, switch rides and occupy unique seats');

const tray=Coast.ashtray;
assert(Coast.blocked(tray.x,tray.z));
env.$=()=>({_h:{}});
pos.set(tray.x,0,tray.z+1);
assert(!Coast.blocked(pos.x,pos.z));
assert(env.actions().some(a=>a[0]==='담배'));
pos.z-=2;
assert(!env.actions().some(a=>a[0]==='담배'));
const sent=[],smokeUsers={me:{pos:[tray.x,0,tray.z+1]},other:{pos:[172,0,37]},club:{pos:[0,0,0]}};
const sockets=new Map(Object.keys(smokeUsers).map(id=>[id,{emit:(...ev)=>sent.push([id,...ev])}]));
const smokeServer={players:smokeUsers,Coast,io:{sockets:{sockets}},s:{id:'me',data:{},on:(k,f)=>handlers[k]=f}};
vm.runInNewContext(part("function notifySmoke(","s.on('beachHorn'"),smokeServer);
smokeUsers.me.seat='BED-1';handlers.beachSmoke();assert.equal(sent.length,0);
smokeUsers.me.seat=null;handlers.beachSmoke();handlers.beachSmoke();
assert.deepEqual(sent,[['me','beachSmoke','me'],['other','beachSmoke','me']]);
smokeServer.endSmokeIfMoved(smokeUsers.me.pos);assert.equal(sent.length,2);
smokeServer.endSmokeIfMoved([tray.x+.05,0,tray.z+1]);smokeServer.endSmokeIfMoved([0,0,0]);
assert.deepEqual(sent.slice(2),[['me','beachSmokeEnd','me'],['other','beachSmokeEnd','me']]);
let elapsedSmoke=0,hiddenSmoke=0,drawPhase=0;
function point(x){return {x,clone(){return point(this.x)},distanceTo(other){return Math.abs(this.x-other.x)}};}
const avatar=()=>({_h:{chibi:{},after:noop,dT:-1},object3D:{position:point(0)}});
const smoker=avatar(),peer=avatar(),worldPos=point(210),remoteTarget=point(210);
const smokeEnv={active:true,performance:{now:()=>elapsedSmoke},smokePose:()=>({draw:t=>drawPhase=t,hide(){hiddenSmoke++}})};
vm.runInNewContext(sea.slice(sea.indexOf(' function smoke(el,'),sea.indexOf(' return {smoke,audioContext:')),smokeEnv);
const smokeEvents=client.slice(client.indexOf("socket.on('beachSmoke'"),client.indexOf("\n",client.indexOf("socket.on('beachSmokeEnd'")));
vm.runInNewContext(smokeEvents,{myId:'me',myAv:smoker,others:{peer:{el:peer,target:remoteTarget}},rig:{object3D:{position:worldPos}},Gwangalli:smokeEnv,socket:{on:(k,f)=>handlers[k]=f}});
handlers.beachSmoke('me');smoker._h.after();assert(smoker._h.smoking);
elapsedSmoke=73900;smoker._h.after();assert(Math.abs(drawPhase-1.9)<.001);
worldPos.x+=.05;smoker._h.after();assert.equal(smoker.object3D.position.x,0);
assert(!smoker._h.smoking&&smoker._h.after===noop);
handlers.beachSmoke('peer');remoteTarget.x+=.05;peer._h.after();assert(!peer._h.smoking);
handlers.beachSmoke('peer');handlers.beachSmokeEnd('peer');handlers.beachSmokeEnd('peer');
assert(!peer._h.smoking&&hiddenSmoke===3);
console.log('PASS ashtray prompt, nearby action validation, broadcast, movement and pose reset');
{const html=read('public/index.html');
 assert(html.indexOf('id="enter"')<html.indexOf('id="adultNote"'),'enter button should be above adult note');
 assert(!client.includes('orderEntryButton'),'entry order should not be rearranged by script');}
console.log('PASS entry button above adult note');

assert.equal(Coast.cars.length,8);
assert(callRide('모두 해산'));
guests.human.pos=[138,0,23];
for(let i=0;i<7;i++)guests['driver'+i]={seat:'FUN2-'+i,pos:[130,0,23]};
for(const g of mealEnv.guests){
 const p=guests[g.id];p.pos=[153,0,23];p.seat=null;
 Object.assign(g,{ride:null,meal:null,call:null,route:null,cool:5000});
}
assert(callRide('같이 놀자'));
const invited=mealEnv.guests.filter(g=>g.invitedBy===guests.human);
assert.equal(invited.length,2);
const advance=n=>{for(let k=0;k<n;k++)for(const g of invited)mealEnv.coastRideTick(g,guests[g.id]);};
advance(20);
const queued=invited.find(g=>g.call==='queue');
assert(queued);assert(invited.some(g=>guests[g.id].seat==='FUN2-7'));
guests.driver4.seat=null;advance(2);assert.equal(guests[queued.id].seat,'FUN2-4');
advance(610);assert(invited.every(g=>guests[g.id].seat?.startsWith('FUN2-')));
assert(callRide('이제 그만 타자'));assert(invited.every(g=>!guests[g.id].seat));
console.log('PASS eighth car, queue, one-minute minimum and explicit dismount');

const cornerGuest={pos:[171.36644,0,35.24899]},walker={speed:3.7,id:'probe'};
for(let i=0;i<110;i++){
 if(mealEnv.coastWalkTo(walker,cornerGuest,153,23))break;
 assert(!Coast.blocked(cornerGuest.pos[0],cornerGuest.pos[2]));
}
assert(Math.hypot(cornerGuest.pos[0]-153,cornerGuest.pos[2]-23)<.25);

// Check the generated building footprints, including the distant rows on both coasts.
{
 const boxes=[],labels=[],letters=[];
 const paint={fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},fillText(ch){letters.push(ch)}};
 const faces=[];
 const ctx={ice:6,facade:(...v)=>faces.push(v),D(){},shape(){},orb:{},B:(...v)=>boxes.push(v),bulb(){},sign:(...v)=>labels.push(v),root:{add(){}},
  pi:Math.PI,tau:2*Math.PI,ink:0,gold:1,pink:2,blue:3,red:4,cream:5,
  document:{createElement:()=>({getContext:()=>paint})},
  T:{CanvasTexture:class{},PlaneGeometry:class{},MeshBasicMaterial:class{},Mesh:class{rotation={};position={set(){}}}}};
 const part=(a,b)=>{const i=sea.indexOf(a),j=sea.indexOf(b,i);assert(i>=0&&j>i);return sea.slice(i,j)};
 vm.runInNewContext(part('// Continuous land','for(let i=0;i<550')+
  part('function streetApartment','// Diamond Bridge.')+
  part('// Facing the sea','for(const x of [154,208]')+
  part('for(let i=0;i<7;i++){\n   const z=10+i*4.2','const blocks=new T.BufferGeometry'),ctx);
 assert.equal(faces.length,33*4,'both apartment rows use the waterfront atlas');
 for(let i=0;i<faces.length;i+=4){
  const [l,f,r,,base,h]=faces[i],b=faces[i+1][3];
  assert.deepEqual(faces[i+2],[r,b,l,b,base,h]);
  assert.deepEqual(faces[i+3],[l,b,l,f,base,h]);
  boxes.push([(l+r)/2,base+h/2,(f+b)/2,r-l,h,b-f]);
 }
 const [[lx,ly,lz,lw,lh,ld],[,,sz,,,sd],...city]=boxes;
 const shore=sz-sd/2;
 assert(sz+sd/2>50+6.5+.32*1.45+.69+.23);
 assert(sea.includes('smoothstep(56.,86.,abs(x))'));
 assert(lz+ld/2>=shore);
 const blocks=city.filter(([x,y,z,w,h,d])=>w>=2.9&&h>=3&&d>2&&y<h/2);
 assert.equal(blocks.filter(b=>b[0]<120&&b[2]>0).length,13);
 assert(lz-ld/2<=40-162 && lw/2>=162,'inland floor reaches the mountain cylinder');
 // Sweep inland sight lines from the disc rim at jump height to the hill backdrop.
 for(let angle=-90;angle<=90;angle+=2){
  const dx=Math.sin(angle*Math.PI/180),dz=-Math.cos(angle*Math.PI/180);
  for(const tilt of [.04,.12,.35,.7,1.2]){
   const t=(14-ly-lh/2)/tilt,x=176+dx*(4.32+t),z=23+dz*(4.32+t);
   if(Math.hypot(x-180,z-40)<=162)
    assert(Math.abs(x-lx)<=lw/2&&Math.abs(z-lz)<=ld/2,'disc view reaches solid land');
  }
 }
 const shops=blocks.filter(b=>b[2]<0&&b[0]<225);
 assert(shops.length>=12 && shops.every(b=>b[2]+b[5]/2<=-2),'setback behind the road');
 assert(!blocks.some(([x,y,z,w,h,d])=>x>=124&&x<=198&&z+d/2>0),'open strip behind rides and pocha');
 assert.equal(blocks.filter(b=>b[0]>225).length,24);
 for(const [x,y,z,w,h,d] of city){
  assert(z+d/2<shore,'over the beach: '+[x,z]);
  assert(x-w/2>=lx-lw/2&&x+w/2<=lx+lw/2&&z-d/2>=lz-ld/2);
  if(y<h/2&&h>=3&&w>=2.9)assert(y-h/2<=ly+lh/2);
 }
 assert.equal(letters.join(''),'달빛모텔');
 assert(labels.some(([name,x,y,z])=>name==='달빛모텔'&&x>ARCADE.beach.T.x1+5&&z<shore));
 assert(Coast.arcadeBlocked(ARCADE.beach,220,31.5));
 console.log('PASS both shoreline setbacks, building foundations and Moonlight Motel');
}

// Run the far-bank builder without a GPU and verify both landings and every facade.
{
 const calls=[],segments=[],root={add(){}},pi=Math.PI;
 const pen={createLinearGradient:()=>({addColorStop(){}}),clearRect(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 class Vector {
  constructor(x,y,z){Object.assign(this,{x,y,z});}
  clone(){return new Vector(this.x,this.y,this.z);}
  sub(q){return new Vector(this.x-q.x,this.y-q.y,this.z-q.z);}
  length(){return Math.hypot(this.x,this.y,this.z);}
  normalize(){return this;}
 }
 const bridgeZ=Number(sea.match(/const bridgeZ=(\d+);/)[1]),bankZ=bridgeZ+10;
 assert.equal(bridgeZ,128,'bridge shifted out to sea');
 const periodCallbacks=[];const scope={pi,root,bridgeZ,NightStreet:{observe(fn){periodCallbacks.push(fn);fn('night')}},document:{createElement:()=>({getContext:()=>pen})},
  T:{Vector3:Vector,CanvasTexture:class{},PlaneGeometry:class{},CylinderGeometry:class{},MeshBasicMaterial:class{},
   BufferGeometry:class{setAttribute(){}setIndex(){}},Float32BufferAttribute:class{},
   Mesh:class{rotation={};position={set(){}}},Color:class{}},
  red:1,pink:2,cream:3,blue:4,gold:5,B:(...args)=>calls.push(args),bar(){},bulb(){},
  batches:new Map(),box:{uuid:'box'},temp:{position:{copy(a){return {lerp(b){segments.push([a,b]);}}}},
   scale:{set(){}},quaternion:{setFromUnitVectors(){}},updateMatrix(){},matrix:{clone(){}}}};
 vm.runInNewContext(sea.slice(sea.indexOf('// Far shore.'),sea.indexOf('// Facing the sea,'))+
  'this.points=verts;this.triangles=faces;this.ridge=ridge;',scope);
 for(const mode of ['day','sunset','night'])for(const cb of periodCallbacks)cb(mode);
 const shores=calls.filter(([x,y,z,w,h,d])=>z===bankZ+12&&d===24);
 assert.equal(shores.length,2);
 const banks=calls.filter(([x,y,z,w,h,d])=>h===1.8&&(d===19.75||d===bankZ-118));
 assert.equal(banks.length,10);
 assert.equal(scope.points.length/48,66+60);
 assert.equal(scope.points.filter((v,i)=>i%48===1&&v===1.15).length,66);
 const facades=[];
 for(let j=0;j<scope.points.length;j+=48){
  const v=scope.points.slice(j,j+48),xs=v.filter((_,i)=>i%3===0),ys=v.filter((_,i)=>i%3===1),zs=v.filter((_,i)=>i%3===2);
  facades.push({x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,
   nearEdge:Math.min(...xs.map(x=>Math.abs(x-180))),height:Math.max(...ys)-Math.min(...ys)});
 }
 const opposite=facades.filter(b=>b.z>=bankZ);
 assert.equal(opposite.length,3);
 assert(opposite.every(b=>b.x>180&&b.nearEdge>90&&b.height>=15-1e-6),'only the outer left shore has towers');
 assert(shores.every(([x,y,z,w])=>Math.abs(x-180)-w/2>=77),'no seawall behind the main span');
 for(let layer=0;layer<3;layer++){
  for(let a=-.62;a<.72;a+=.01)assert(scope.ridge(a,layer)>484,'clear waterline at bridge');
  for(let a=-1.5;a<-.62;a+=.01)assert(scope.ridge(a,layer)>410,'low right headland');
 }
 assert(scope.ridge(-.85,0)<470,'right ridge still visible');
 assert(scope.ridge(1.245,0)<290 && scope.ridge(.86,0)>360,'east ridge tapers toward the apartments');
 assert.equal(calls.filter(([x,y,z,w,h,d])=>Math.abs(x-180)===18&&Math.abs(z-bridgeZ)===1&&h===14.5).length,4);

 assert(sea.includes('Share the nightclub sky geometry and material unchanged.') && !sea.includes('normalize(ray).y') && !sea.includes('sideCity'));
 for(let layer=0;layer<3;layer++)assert(Math.abs(scope.ridge(-pi,layer)-scope.ridge(pi,layer))<.001);
 for(const dir of [-1,1]){
  const strips=banks.filter(([x])=>Math.sign(x-180)===dir);
  for(let i=0;i<5;i++){
   const [x,y,z,w,h,d]=strips[i];
   assert.equal(z-d/2,39+i*19.75);
   assert(Math.abs(x-180)-w/2>80);
   assert.equal(y+h/2,1.15);
   const local=[];
   for(let j=0;j<scope.points.length;j+=48){
    const {x:px,z:pz}=facades[j/48];
    if(Math.abs(px-x)<=w/2&&Math.abs(pz-z)<=d/2)local.push(px);
   }
   assert.equal(local.length,(dir>0?[10,10,7,5,7]:[10,10,4,0,0])[i]);
   assert.equal(z+d/2,i===4?bankZ:39+(i+1)*19.75,'continuous coastline to the far landing');
  }
  assert(scope.ridge(dir*2.25,0)<350);
 }

 assert.equal(segments.length,96);
 for(const dir of [-1,1]){
  const road=segments.filter(([a],i)=>i%3===1&&Math.sign(a.x-180)===dir);
  assert.equal(road.length,16);
  assert.equal(road[0][0].x,180+dir*60);
  assert.equal(road[0][0].z,bridgeZ);
  for(let i=1;i<road.length;i++)assert.deepEqual(road[i][0],road[i-1][1]);
  const end=road.at(-1)[1];
  assert.equal(end.z,bridgeZ+14);assert(Math.abs(end.y-1.23)<.001);
  assert(calls.some(([x,y,z,w,h,d])=>x===end.x&&z-d/2===end.z&&Math.abs(y+h/2-end.y)<.001));
 }
 assert(scope.points.length>40*48&&scope.points.every(Number.isFinite));
 for(let i=0;i<scope.points.length;i+=3){
  const [x,y,z]=scope.points.slice(i,i+3);
  if(z<0){
   assert(z<-17 && Math.abs(x-180)<172);
   if(i%12===0)assert.equal(y,-.04);
   continue;
  }
  assert([...shores,...banks].some(([cx,cy,cz,w,h,d])=>Math.abs(x-cx)<=w/2&&Math.abs(z-cz)<=d/2&&y>=cy+h/2-.001));
  assert(Math.abs(x-180)>24);
  if(i%12===0)assert.equal(y,1.15);
 }
 assert(scope.triangles.every(i=>i>=0&&i<scope.points.length/3));
 console.log('PASS two bridge approaches, open channel and grounded waterfront towers',scope.points.length/48);
}

{
 const geometry=[],boards=[],bulbs=[],cables=[],extras={},scope={scene:{},ARCADE,C:Coast,seats:Coast.seats,extras,root:{},pi:Math.PI,
  B:(...args)=>geometry.push(args),D(){},bar:(...args)=>cables.push(args),bulb:(...args)=>bulbs.push(args),sign(){},ink:0,cream:1,gold:2,red:3,
  E:()=>({dataset:{},classList:{add(){}}}),window:{BOARDS:{rank:false},makeRankBoard:(a,p)=>boards.push([a,p])}};
 const world=read('public/world.js');
 vm.runInNewContext(world.slice(world.indexOf('const NightProps='),world.indexOf('function buildTables()'))+
  sea.slice(sea.indexOf(' const canopy='),sea.indexOf(' function build()'))+
  sea.slice(sea.indexOf('// Keep the original outdoor'),sea.indexOf('// Beach Land. Each mount')),scope);
 assert.equal(Coast.seats.filter(s=>/^B[0-9]-/.test(s.id)&&s.el?.dataset.seat===s.id).length,36);
 const roof=geometry.filter(b=>b[1]===3.22);
 assert.equal(roof.length,24);
 assert(!geometry.some(b=>b[2]===30.75), 'no string-light posts in outdoor seating');
 assert(!bulbs.some(b=>b[2]===30.75), 'no overhead string bulbs in outdoor seating');
 assert.equal(cables.length,0, 'no overhead cable in outdoor seating');
 assert(!Coast.blocked(183,30.75)&&!Coast.blocked(197,30.75));
 for(const t of Coast.tables){
  const covered=roof.some(([x,y,z,w,h,d])=>Math.abs(t.x-x)<=w/2&&Math.abs(t.z-z)+1.45<d/2);
  assert.equal(covered,!!t.covered);
  assert.equal(scope.camera(t.x,1,t.z,{x:0,y:1,z:0},5)<5,covered);
 }
 assert.equal(boards.length,1);assert.equal(boards[0][1],extras);
 assert.equal(boards[0][0].visible,false);
 console.log('PASS 12 covered seats, 24 open-air seats, roof camera and ranking display');
}
