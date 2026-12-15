'use strict';
const assert=require('node:assert/strict');
const {create}=require('../npc'),rink=require('../public/roller');
let now=Date.now(),seed=17,step;
const jobs=[];
const old={interval:global.setInterval,timeout:global.setTimeout,now:Date.now,random:Math.random};
try{
 Date.now=()=>now;
 Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 global.setInterval=(fn,ms)=>{if(ms===200)step=fn;return {};};
 global.setTimeout=(fn,ms)=>{jobs.push({fn,due:now+ms});return {};};
 let open=false;
 const players={},dirty=new Set();
 const sim=create({players,dirty,io:{emit(){}},getClubOpen:()=>false,getRollerOpen:()=>open,
  env:{NPC_TARGET:5,NPC_SPEED:2,NPC_ZONE_MS:1000,AMBIENT_AI_OFF:1,NPC_CMD_ACCEPT_P:1}});
 const prev=new Map();let entries=0,exits=0,geared=0;
 function tick(count){
  for(let i=0;i<count;i++){
   now+=200;
   for(let k=jobs.length-1;k>=0;k--)if(jobs[k].due<=now)jobs.splice(k,1)[0].fn();
   step?.();
   if(i%10===0)sim.sync();
   for(const n of sim.debug()){
    const [x,,z]=n.pos,inside=rink.inside(x,z),last=prev.get(n.id);
    if(last&&inside!==last.inside){
     assert(Math.abs(x-rink.DOOR.x)<.5&&Math.abs(last.x-rink.DOOR.x)<.5);
     assert(Math.abs(z-last.z)<1.2);
     if(inside){assert(open);entries++;}else exits++;
    }
    if(n.skates){assert(inside);geared++;}
    if(Math.abs(z-rink.DOOR.z)<.45)assert(Math.abs(x-rink.DOOR.x)<1.75);
    prev.set(n.id,{x,z,inside});
   }
  }
 }
 sim.sync();tick(32);
 assert.equal(sim.debug().length,5);
 const who=sim.debug().find(n=>!n.seat);
 players[who.id].pos=[3,0,29.55];
 tick(1);assert.deepEqual(players[who.id].pos,[10,0,28.6]);
 tick(15);assert.notEqual(players[who.id].pos[2],28.6);
 players.u={nick:'손님',pos:[10,0,38],rollerSkates:true};
 open=true;
 sim.onChat('u','기차놀이 하자');
 tick(320);
 assert(entries>=2);assert(geared>0);
 delete players.u;tick(3000);
 assert(exits>0);
 console.log('door crossings',entries,exits);
 sim.stop();
}finally{Date.now=old.now;Math.random=old.random;global.setInterval=old.interval;global.setTimeout=old.timeout;}
