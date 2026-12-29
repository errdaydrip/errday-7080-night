'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const source=require('node:fs').readFileSync(require.resolve('../public/ski.js'),'utf8');
const events=[];
const ctx={
 window:{SkiPark:require('../public/ski-park')},document:{readyState:'loading',addEventListener(){}},
 THREE:{Vector3:class{},Quaternion:class{}},
 mySeat:null,myYaw:0,rig:{object3D:{position:{z:70}}},
 socket:{emit(...args){events.push(args)}}
};
// Use the public input functions with a controlled start to each flight.
vm.runInNewContext(source.replace('return {get descending()',`
 window.start=(kit,ramp)=>{
  phase='run';gear=kit;speed=10;air=ramp?1:0;vy=ramp?3:0;
  flipT=-1;trick=jumpCount=pendingTricks=0;lastTrick=lastTurn=0;
 };
 window.stride=walkPose;
 window.finish=()=>{flipT=-1;trick=0;air=.5;vy=-4;chainStep()};
 window.pass=(x,z,flag,alt=0)=>{
  course=flag?longCourse:upper;speed=14;air=alt;vy=turn=slide=hop=0;
  leap=null;merge=kickAir=pipeAir=false;
  const p={x:X+x,z:z-.7,y:height(x,z-.7)};
  downhill(p,.06,0,0,false);
  return {x:p.x-X,vy,speed,kickAir};
 };
 window.slope={top2,BIG,height,JUMPS,exit(x,v){
  speed=v;
  startLeap({z:BIG.lip,y:height(x,BIG.lip)},x);
  return leap;
 }};
 return {get descending()`),ctx);
const {start,SkiResort:{jump,flip}}=ctx.window;
for(const kit of ['ski','board'])for(const ramp of [false,true]){
 for(const [rotate,ids] of [[false,kit==='ski'?[1,8,9]:[2,10,11]],[true,[5,3,4,6,7]]]){
  ids.forEach((id,i)=>{
   vm.runInNewContext('Math.random=()=>'+(i+.5)/ids.length,ctx);
   start(kit,ramp);
   events.length=0;
   if(rotate)flip();
   else{
    jump();
    assert.equal(events.length,0,'first press must not trigger a trick');
    jump();jump();
   }
   assert.equal(events.length,1);
   assert.deepEqual(events[0].slice(0,3),['skiFlip','trick',id]);
   assert.ok(events[0][3]>0&&events[0][3]<=.72);
  });
 }
}
// The first complete pair during a flip, another queued pair, then a pair
// straddling the animation boundary all trigger separate equipment tricks.
for(const kit of ['ski','board']){
 start(kit,false);
 events.length=0;
 flip();
 jump();jump();jump();jump();jump();
 assert.equal(events.length,1);
 ctx.window.finish();
 ctx.window.finish();
 jump();
 ctx.window.finish();
 ctx.window.finish();
 assert.equal(events.length,4);
 for(const [,kind,id] of events.slice(1)){
  assert.equal(kind,'trick');
  assert.ok((kit==='ski'?[1,8,9]:[2,10,11]).includes(id));
 }
}
const {top2,BIG,height,JUMPS}=ctx.window.slope;
assert.ok(BIG.lip-top2>280);
for(const j of JUMPS)assert.ok(height(j.x,j.lip)>height(j.x+6,j.lip)+.5);
for(const x of [-24,-7,7])assert.equal(height(x,32.3),60);
for(const x of [22,36])assert.equal(height(x,top2-15.7),120);

// The choice remains open up to the lip, and the jump clears the lodge.
for(const v of [16,18,20])for(const x of [-16,-14]){
 const flight=ctx.window.slope.exit(x,v);
 assert.equal(flight.next,x<BIG.split?-26:0);
 const t=flight.T*(25-flight.z0)/(flight.z1-flight.z0);
 assert.ok(flight.y0+flight.v0*t-.5*flight.gg*t*t>74);
}

const server=require('node:fs').readFileSync(require.resolve('../server.js'),'utf8');
const npcMoves=[];
const sandbox={skiRnd:()=>35,skiPick:arr=>arr[0],emitVenue:(section,vol,event,args)=>npcMoves.push(args[3])};
vm.runInNewContext(server.slice(server.indexOf('function skiNpcTrick('),server.indexOf('setInterval(',server.indexOf('function skiNpcTrick('))),sandbox);
for(const gear of ['ski','board']){
 const guest={gear,course:0,rotateNext:true};
 npcMoves.length=0;
 for(let z=55;z<250;z++){
  const p={pos:[-500,0,z]};
  sandbox.skiNpcTrick(guest,p);
  assert.ok(p.pos[1]>=0&&p.pos[1]<=1.51);
  if(z===66)assert.ok(p.pos[1]>1);
  if(z>=241)assert.equal(p.pos[1],0);
 }
 assert.deepEqual(npcMoves.slice(0,2),[3,gear==='ski'?1:2]);
}

const park=ctx.window.SkiPark;
const lanes=[0,0,0];
for(const j of park.free)lanes[j.x<-15?0:j.x<0?1:2]++;
assert.deepEqual(lanes,[6,6,6]);
for(const flag of [false,true]){
 const ramps=flag?park.flags:park.free,blocks=flag?park.flagBlocks:park.freeBlocks;
 for(const j of ramps){
  const pass=ctx.window.pass(j.x,j.lip,flag);
  assert.ok(pass.kickAir&&pass.vy>4);
  assert.ok(!ctx.window.pass(j.x+6,j.lip,flag).kickAir);
 }
 for(const b of blocks){
  const hit=ctx.window.pass(b.x,b.z,flag);
  assert.ok(hit.speed<12&&Math.abs(hit.x-b.x)>b.half);
  assert.ok(ctx.window.pass(b.x,b.z,flag,1.5).speed>13);
  for(const j of ramps)assert.ok(b.z-j.lip>17||b.z-j.lip< -8||Math.abs(b.x-j.x)>j.half+b.half+2);
 }
}

// The model stores right limbs at index 0. Switching stance must also reset
// any offsets left by the pushing foot in the previous animation frame.
const joint=()=>({position:{},rotation:{set(x,y,z){Object.assign(this,{x,y,z})}}});
const avatar={snowGear:{userData:{amp:1}},hips:joint(),head:joint(),torso:joint(),arms:[joint(),joint()],legs:[joint(),joint()]};
Object.assign(ctx,{moving:true,performance:{now:()=>100}});
start('board',false);
for(const sign of [1,-1,1]){
 ctx.window.stride(null,avatar,null,true,'board',false,0,0,0,sign);
 const front=avatar.legs[sign===1?0:1],rear=avatar.legs[sign===1?1:0];
 assert.equal(front.position.y,0);
 assert.equal(front.position.z,0);
 assert.equal(front.rotation.x,0);
 assert.ok(rear.rotation.x<-.6&&rear.position.y<0);
 assert.equal(avatar.hips.rotation.y,sign*Math.PI/2);
}
