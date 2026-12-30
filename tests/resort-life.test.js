'use strict';
const assert=require('node:assert/strict');
const coast=require('../public/coast');
const events=[],players={},glasses={};
const io={emit:(...args)=>events.push(args)};
const service=require('../resort-service')(io,players,{'BAR-0':-.5,'BAR-1':.9},glasses,()=>glasses,coast);
function visitor(id){
 const handlers={};
 const p=players[id]={pos:[8.9,.52,-.5],seat:null};
 service.connect({id,on:(key,fn)=>handlers[key]=fn,emit:io.emit});
 return {p,handlers};
}
const a=visitor('a'),b=visitor('b');
a.handlers.barOrder('whiskey');
assert(!service.busy('BAR-0'));
a.p.seat='BAR-0';b.p.seat='BAR-1';
a.handlers.barOrder('cola');assert(!service.busy('BAR-0'));
a.handlers.barOrder('whiskey');a.handlers.barOrder('cocktail');
b.handlers.barOrder('cocktail');
assert.equal(events.filter(([k])=>k==='barQueued').length,2);
assert.equal(events.at(-1)[1],'BAR-1');
a.handlers.disconnect();
assert.equal(events.at(-1)[1].id,'b');
assert.deepEqual(glasses,{});
service.cancel('b');b.p.seat=null;
b.handlers.sparkOrder('rocket');assert(!b.p.holdingSpark);
b.p.pos=[coast.cart.x,0,coast.cart.z-2];
b.handlers.sparkOrder('invalid');assert(!b.p.holdingSpark);
for(const kind of ['wire','fountain','volley','rocket']){
 const start=events.length;
 b.handlers.sparkOrder(kind);b.handlers.sparkOrder(kind);
 const realNow=Date.now;let now=100000;
 Date.now=()=>now;
 try{
 b.handlers.ignite(.75);b.handlers.ignite(.75);
 assert.equal(events.length,start+2);
 assert.deepEqual(events.at(-1),['sparkItem',{id:'b',kind,elapsed:0,shots:kind==='volley'?1:0,yaw:.75}]);
 if(kind==='volley'){
  for(let n=2;n<=7;n++){
   now+=400;b.handlers.ignite(-.5);
   assert.equal(events.length,start+1+Math.min(6,n));
   assert.equal(events.at(-1)[1].shots,Math.min(6,n));
   assert.equal(events.at(-1)[1].yaw,-.5);
  }
 }
 }finally{Date.now=realNow}
 service.cancel('b');assert(!b.p.holdingSpark);
}
assert(coast.blocked(coast.cart.x,coast.cart.z,0));
console.log('PASS bar queue, cancellation, distance, all four items and duplicate prevention');
