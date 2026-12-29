'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const source=require('node:fs').readFileSync(require.resolve('../public/ski.js'),'utf8');
const events=[];
const ctx={
 window:{},document:{readyState:'loading',addEventListener(){}},
 THREE:{Vector3:class{},Quaternion:class{}},
 mySeat:null,rig:{object3D:{position:{z:70}}},
 socket:{emit(...args){events.push(args)}}
};
// Use the public input functions with a controlled start to each flight.
vm.runInNewContext(source.replace('return {get descending()',`
 window.start=(kit,ramp)=>{
  phase='run';gear=kit;speed=10;air=ramp?1:0;vy=ramp?3:0;
  flipT=-1;trick=jumpCount=0;lastTrick=lastTurn=0;
 };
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
