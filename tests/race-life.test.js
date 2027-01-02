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
 assert(!(await s.call('race:lift',1)).ok);assert(!(await s.call('race:cafe','coffee')).ok);
 const rent=await s.call('race:rent',{model:2,color:'#dddddd'});
 assert(rent.ok);assert.equal(rent.car.nick,s.id);
 for(const l of C.lots.filter(l=>l.top)){
  approach(l,'deck');p.pos=approach(l,'cafe');
  now+=3000;assert((await s.call('race:cafe','coffee')).ok);
  assert(!(await s.call('race:cafe','ramen')).ok);
  now+=3000;assert((await s.call('race:cafe','ramen')).ok);
  assert.equal(sent.at(-1).event,'race:snack');
  const chair=C.cafeSeats.find(v=>v.table==='RIDGE'+l.course+'0');
  now+=3000;p.seat=chair.id;p.pos=[chair.x,chair.y,chair.z];assert((await s.call('race:cafe','coffee')).ok);
  p.seat=null;
 }
 let from=C.lots[0];
 for(const to of [1,2,0,2,1,0]){
  p.pos=[C.OFFSET+from.lift.x,from.y,from.lift.z];
  const ride=await s.call('race:lift',to);assert(ride.ok);assert(!(await s.call('race:lift',to)).ok);
  for(let i=0;i<101;i++){
   now+=ride.ride.duration/100;tick();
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
 console.log('PASS: six lift directions, seating, NPC parking and return');
}finally{Date.now=originalNow}})().catch(e=>{console.error(e);process.exitCode=1});
