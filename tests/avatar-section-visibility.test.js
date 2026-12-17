'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ROLLER=require('../public/roller'),ARCADE=require('../public/arcade'),THEATER=require('../public/theater');
const app=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const world=fs.readFileSync(require.resolve('../public/world.js'),'utf8');
const code=app.slice(app.indexOf('const CULL=IS_MOBILE'),app.indexOf("AFRAME.registerComponent('others-lerp'"));
const pos=(x,z)=>({x,y:0,z});
const make=(x,z)=>({el:{object3D:{visible:true,position:pos(x,z)},_h:{}}});
const groups=[
 {self:pos(-11, -11),far:pos(11,11),zone:'club'},
 {self:pos(-12,13),far:pos(12,28),zone:'outdoor'},
 {self:pos(-1,31),far:pos(21,50),zone:'roller'},
 {self:pos(-12,30),far:pos(-3,55),zone:'arcade'},
 {self:pos(14.5,13),far:pos(24.5,23),zone:'theater'}
];
for(const IS_MOBILE of [true,false]){
 const others={},window={},rig={object3D:{position:pos(0,0)}};
 const ctx={IS_MOBILE,others,window,rig,ROLLER,ARCADE,THEATER,isOut:z=>z>12};
 vm.runInNewContext(code,ctx);
 for(const g of groups){
  for(const k of Object.keys(others))delete others[k];
  rig.object3D.position=g.self;
  assert.equal(ctx.avatarSection(g.self),g.zone);assert.equal(ctx.avatarSection(g.far),g.zone);
  for(let i=0;i<32;i++){
   const k=i/31;others['p'+i]=make(g.self.x+(g.far.x-g.self.x)*k,g.self.z+(g.far.z-g.self.z)*k);
  }
  others.robot=make(g.far.x,g.far.z);
  window.cullOthers();
  assert(Object.values(others).every(o=>o.el.object3D.visible&&!o.el._h.culled),g.zone+' 33 people must all remain visible');
  if(Math.hypot(g.far.x-g.self.x,g.far.z-g.self.z)>window.CULL.farAnim)assert(others.robot.el._h.animInterval>0,'far pose LOD');
 }
 // Crossing into another venue updates the current section while preserving nearby door visibility.
 for(const k of Object.keys(others))delete others[k];
 rig.object3D.position=pos(10,28.7);
 for(let i=0;i<20;i++)others['r'+i]=make(10,31+i*.8);
 others.farClub=make(-10,-10);
 others.nearStreet=make(7,27);
 window.cullOthers();
 assert(!others.farClub.el.object3D.visible&&others.farClub.el._h.culled);
 assert(others.nearStreet.el.object3D.visible);
 assert(Object.values(others).filter(o=>ROLLER.inside(o.el.object3D.position.x,o.el.object3D.position.z)&&o.el.object3D.visible).length<=window.CULL.max);
 rig.object3D.position=pos(10,31.5);window.cullOthers();
 assert(Object.entries(others).filter(([id])=>id.startsWith('r')).every(([,o])=>o.el.object3D.visible));
}
// Verify pose throttling without removing characters or slowing hidden movement updates.
let tick;
const makeHuman=(interval,culled=false)=>({animInterval:interval,culled,calls:[],mixer:{update(dt){this.h.calls.push(dt);}},});
const near=makeHuman(0),far=makeHuman(50),hidden=makeHuman(50,true);
for(const h of [near,far,hidden])h.mixer.h=h;
vm.runInNewContext(world.slice(world.indexOf("AFRAME.registerComponent('mixers'"),world.indexOf('window.HUMANS=new Set()')),{
 AFRAME:{registerComponent(name,x){assert.equal(name,'mixers');tick=x.tick;}},window:{HUMANS:new Set([near,far,hidden])}
});
for(let i=0;i<6;i++)tick(i*17,17);
assert.equal(near.calls.length,6);assert.equal(far.calls.length,2);assert(Math.abs(far.calls.reduce((a,b)=>a+b,0)-.102)<1e-9);assert.equal(hidden.calls.length,0);
hidden.culled=false;tick(102,17);assert.equal(hidden.calls.length,0);
hidden.animInterval=0;tick(119,17);assert.equal(hidden.calls.length,1);assert(Math.abs(hidden.calls[0]-.034)<1e-9);
assert(fs.readFileSync(require.resolve('../public/index.html'),'utf8').includes('app.js?v=20261217section1'));
console.log('PASS mobile/desktop: all avatars in five venues visible without crowd/distance cap; adjacent-room budget, crossing, distant pose updates and cache version.');
