/* Race protocol regression with isolated sockets and deterministic server clock. */
const assert=require('node:assert/strict'),C=require('../public/race-core'),attach=require('../race-server');
let now=100000,tick;const originalNow=Date.now,originalInterval=global.setInterval;
Date.now=()=>now;global.setInterval=fn=>{tick=fn;return {unref(){}}};
const sent=[],players={},dirty=new Set(),io={to(id){return {emit(event,data){sent.push({id,event,data})}}}};
const server=attach({io,players,dirty,emitVenue(zone,out,event,data){sent.push({event,data})},notifyTransfer(){}});
global.setInterval=originalInterval;
function socket(id,lot){players[id]={nick:id,pos:[C.OFFSET+lot.shop.x,lot.y,lot.shop.z],seat:null};const h={};const s={id,data:{},on(n,f){h[n]=f},emit(n,d){sent.push({id,event:n,data:d})},async call(n,p){let result;if(p===undefined)h[n](r=>{result=r});else h[n](p,r=>{result=r});return result}};server.connect(s);return s}
function approach(l,kind){
 const start=C.spawn(l.course,true),queue=[start],seen=new Set();
 for(const {x,z} of queue){
  if(C.station(x,z,kind,5)===l)return [C.OFFSET+x,l.y,z];
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const u=x+a,v=z+b,key=u+','+v;
   if(!seen.has(key)&&C.lotAt(u,v,.3)===l&&C.surface(u,v,.3).valid){seen.add(key);queue.push({x:u,z:v})}
  }
 }
 assert.fail('No walkable route to '+kind);
}
(async()=>{try{
 const s=socket('드라이버',C.lots[0]),p=players[s.id];
 players.staff={isNpc:true,style:'suit',gender:'m',hair:'m1'};
 players.special={isNpc:true,style:'special'};
 await s.call('race:sync');
 assert.deepEqual(sent.find(v=>v.event==='race:crew').data,[{style:'suit',gender:'m',hair:'m1'}]);
 assert(!(await s.call('race:lift',1)).ok);assert(!(await s.call('race:skipLift')).ok);assert(!(await s.call('race:cafe','coffee')).ok);
 const rent=await s.call('race:rent',{model:2,color:'#dddddd'});
 assert(rent.ok);assert.equal(rent.car.nick,s.id);
 const base=C.lots[0];assert.equal(base.taxi.slot,3);assert.equal(base.taxi.x-C.OFFSET,C.parking(base,3).x);assert.equal(base.taxi.z,C.parking(base,3).z);assert(C.taxiSeats.filter(v=>v.table===base.taxi.table).every(v=>C.surface(v.stand[0]-C.OFFSET,v.stand[1],.22).valid));
 for(const l of C.lots.filter(l=>l.top)){
  assert(!C.summit(l).deck);p.pos=approach(l,'cafe');
  const spot=C.parking(l,l.taxi.slot);
  assert.equal(l.taxi.x-C.OFFSET,spot.x);assert.equal(l.taxi.z,spot.z);
  assert(!C.reserved(l,l.taxi.slot));assert(!C.surface(spot.x,spot.z,.3).valid);
  assert(C.taxiSeats.filter(v=>v.table===l.taxi.table).every(v=>C.surface(v.stand[0]-C.OFFSET,v.stand[1],.22).valid));
  const tables=C.tables.filter(t=>t.table.startsWith('RIDGE'+l.course));
  assert.equal(tables.length,3);
  for(const t of tables){assert(C.surface(t.x-C.OFFSET,t.z,.22).valid);assert(!C.surface(t.x-C.OFFSET,t.z,1.07).valid);assert(t.z>C.summit(l).ticker.z);}

  now+=3000;assert((await s.call('race:cafe','coffee')).ok);
  assert(!(await s.call('race:cafe','ramen')).ok);
  now+=3000;assert((await s.call('race:cafe','ramen')).ok);
  assert.equal(sent.at(-1).event,'race:snack');
  const chair=C.cafeSeats.find(v=>v.table==='RIDGE'+l.course+'0');
  now+=3000;p.seat=chair.id;p.pos=[chair.x,chair.y,chair.z];assert((await s.call('race:cafe','coffee')).ok);
  p.seat=null;
 }
 // Arrival and skip share one authoritative destination; a user cannot skip someone else's ride.
 let from=C.lots[0];p.pos=[C.OFFSET+from.lift.x,from.y,from.lift.z];
 assert((await s.call('race:lift',1)).ok);assert(server.driver.has(s.id));
 const outsider=socket('walker',from);assert(!(await outsider.call('race:skipLift')).ok);
 for(const lot of C.lots){
  const v=C.surface(lot.lift.x,lot.lift.z,.22);assert(v.valid);assert(Math.abs(v.y-lot.y-.3-C.CABIN_FLOOR)<1e-7);
  assert.equal(C.surface(lot.lift.x,lot.lift.z,1.07).y,lot.y);
  for(let slot=0;slot<16;slot++)for(const u of [-1.1,0,1.1]){const car=C.parking(lot,slot),p=C.parkingRear(car,u);assert((p.z-car.z)*Math.cos(car.yaw)<-3.6);assert(C.lotAt(p.x,p.z)===lot)}
 }
 const before=sent.filter(v=>v.id===s.id&&v.event==='race:arrived').length;
 assert((await s.call('race:skipLift')).ok);assert(!server.driver.has(s.id));
 assert.equal(server.publicState().rides.length,0);assert.equal(C.lotAt(p.pos[0]-C.OFFSET,p.pos[2]),C.lots[1]);
 assert(!(await s.call('race:skipLift')).ok);now+=24000;tick();
 assert.equal(sent.filter(v=>v.id===s.id&&v.event==='race:arrived').length,before+1);
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)for(let k=0;k<=1000;k++){
  const a=C.lots[i],b=C.lots[j],u=k/1000,v=C.cableAt(a,b,u),r=C.cableAt(b,a,1-u);
  assert(Math.hypot(v.x-r.x,v.y-r.y,v.z-r.z)<1e-6);
  assert(v.y>=C.terrainHeight(v.x,v.z));
 }

 for(const to of [1,2,0,2,1,0]){
  p.pos=[C.OFFSET+from.lift.x,from.y,from.lift.z];
  const ride=await s.call('race:lift',to);assert(ride.ok);assert(!(await s.call('race:lift',to)).ok);
  for(let i=0;i<101;i++){
   now+=ride.ride.duration/100;tick();
   if(server.driver.has(s.id)){const v=C.cableRider(from,C.lots[to],C.clamp((now-ride.ride.start)/ride.ride.duration,0,1));assert(Math.abs(p.pos[1]-v.y)<1e-6);}
   assert(p.pos[1]>=C.terrainHeight(p.pos[0]-C.OFFSET,p.pos[2]));
  }
  assert(!server.driver.has(s.id));from=C.lots[to];assert.equal(C.lotAt(p.pos[0]-C.OFFSET,p.pos[2]),from);
 }
 let parked=false,returned=false;
 for(let i=0;i<11500;i++){
  now+=50;tick();if(i%10)continue;
  for(const car of server.publicState().traffic){
   if(car.driving)continue;
   const lot=C.lotAt(car.x,car.z);assert(lot);
   if(lot.top)parked=true;else if(parked)returned=true;
  }
 }
 assert(parked&&returned);
 console.log('PASS: six lift directions, rider floor height, rear parking NPC positions, server-side skip, summit taxi/table seating, NPC parking and return');
}finally{Date.now=originalNow}})().catch(e=>{console.error(e);process.exitCode=1});
