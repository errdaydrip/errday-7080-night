'use strict';
const assert=require('node:assert/strict'),{create,clearPath}=require('../roller-social');
const make=(z)=>({pos:[10,0,z],rot:0,rollerSkates:true});
const players={head:make(36),middle:make(35.1),tail:make(34.2)},dirty=new Set();
const events=[];let npcLeading=false,released=0;
const sim=create({players,dirty,io:{emit:(name,data)=>events.push([name,JSON.parse(JSON.stringify(data))])},
 isNpcTrainLeader:id=>id==='head'&&npcLeading,stopNpcTrain:id=>{if(id==='head'&&npcLeading){npcLeading=false;released++;return true;}return false;}});
function sock(id){const h={},messages=[];sim.attach({id,on:(e,f)=>h[e]=f,emit:(e,d)=>messages.push([e,d])});return {h,messages};}
const head=sock('head'),middle=sock('middle'),tail=sock('tail');
const stillLinked=()=>{assert(sim.isFollowing('middle'),'middle detached');assert(sim.isFollowing('tail'),'tail detached');};
try{
 assert(sim.connect('middle','head'));assert(sim.connect('tail','middle'));
 assert(events.findLast(x=>x[0]==='rollerSocialState')[1].head.leading);
 let jumped=false;
 // Moving jump, sampled path has elevation differences over the previous .3m cutoff.
 for(let i=0;i<40;i++){
  const q=i/39;players.head.pos=[10,1.15*Math.sin(Math.PI*q),36+q*5];
  sim.tick(.05);stillLinked();if(players.middle.pos[1]>.3)jumped=true;
 }
 assert(jumped,'a follower must reproduce the jumping path');
 // A standing jump cannot detach the train either.
 for(let i=0;i<30;i++){players.head.pos=[10,Math.sin(i/29*Math.PI),41];sim.tick(.05);stillLinked();}
 players.head.pos=[10,0,41];
 head.h.rollerBackwards(true,r=>assert(r.ok));middle.h.rollerBackwards(true,r=>assert(r.ok));stillLinked();
 assert(events.findLast(x=>x[0]==='rollerSocialState')[1].head.backwards);
 // A distance spike used to destroy the link. It should catch up instead.
 players.head.pos=[10,0,47.5];sim.tick(.05);stillLinked();
 for(let i=0;i<70;i++)sim.tick(.05);
 stillLinked();assert(Math.abs(players.head.pos[2]-players.middle.pos[2]-.85)<.15);
 assert(Math.abs(players.middle.pos[2]-players.tail.pos[2]-.85)<.15);
 // Temporary obstruction must not dissolve the chain or move someone through it.
 const previous=players.middle.pos.slice();
 players.head.pos=[19.2,0,38];sim.tick(.05);stillLinked();assert(clearPath(previous,players.middle.pos));
 // Explicit button by head also dismisses the NPC train and all downstream links.
 npcLeading=true;head.h.rollerTrainLeave(r=>assert(r.ok));assert.equal(released,1);
 assert(!sim.isFollowing('middle'));assert(!sim.isFollowing('tail'));
 // Legitimate seat/leave/disconnect still unlinks so an abandoned train cannot keep control.
 players.head=make(36);players.middle=make(35.1);players.tail=make(34.2);
 assert(sim.connect('middle','head'));assert(sim.connect('tail','middle'));
 head.h.disconnect();assert(!sim.isFollowing('middle'));assert(!sim.isFollowing('tail'));
 console.log('persistent human train, jumps, reverse skating, catch-up, safe obstacle path, explicit disband passed');
}finally{sim.close();}
