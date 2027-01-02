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
 assert(!(await s.call('race:bike')).ok);assert(!(await s.call('race:cafe','coffee')).ok);
 const rent=await s.call('race:rent',{model:2,color:'#dddddd'});
 assert(rent.ok);assert.equal(rent.car.nick,s.id);
 for(const l of C.lots.filter(l=>l.top)){
  approach(l,'deck');p.pos=approach(l,'cafe');
  now+=3000;assert((await s.call('race:cafe','coffee')).ok);
  assert(!(await s.call('race:cafe','ramen')).ok);
  now+=3000;assert((await s.call('race:cafe','ramen')).ok);
  assert.equal(sent.at(-1).event,'race:snack');
  p.pos=approach(l,'bike');assert((await s.call('race:bike')).ok);
  assert((await s.call('race:stopBike')).ok);assert(!server.driver.has(s.id));
  p.pos=approach(l,'bike');const b=await s.call('race:bike');assert(b.ok&&b.car.bike);
  assert.equal(b.car.trail,l.course);let jumps=0,air=false;
  for(let i=0;i<3200&&server.driver.has(s.id);i++){
   now+=33;await s.call('race:input',{gas:1,steer:0});tick();
   const v=server.publicState().cars.find(v=>v.id===s.id);
   if(v){if(v.air&&!air)jumps++;air=v.air;assert(Number.isFinite(v.y))}
  }
  assert.equal(jumps,2);assert(!server.driver.has(s.id));
  assert.equal(sent.filter(v=>v.event==='race:landed').at(-1).data.complete,true);
  assert.equal(C.lotAt(p.pos[0]-C.OFFSET,p.pos[2]),C.lots[l.course*2]);
  assert.equal(server.publicState().traffic.length,4);
 }
 console.log('PASS: NPC profiles, nickname, traffic, summit access, café cooldown, both downhill runs and jumps');
}finally{Date.now=originalNow}})().catch(e=>{console.error(e);process.exitCode=1});
