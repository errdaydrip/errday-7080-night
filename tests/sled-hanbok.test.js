'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const LOOKS=require('../public/looks');
const source=file=>fs.readFileSync(require.resolve('../public/'+file),'utf8');
const app=source('app.js'),sw={swTop:{},swBot:{}},me={};
for(const row of Object.values(sw))Object.assign(row,{dataset:{},closest:()=>({style:{}})});
const ui={LOOKS,me,$:k=>sw[k]};
vm.runInNewContext(app.slice(app.indexOf('function renderPalette()'),app.indexOf("$('accs').innerHTML")),ui);
for(const gender of ['m','f']){
 me.gender=gender;
 for(const style of ['basic','hanbok','aerobic','hanbok','suit']){
  me.style=style;ui.renderPalette();
  for(const {innerHTML:html} of Object.values(sw)){
   if(style==='hanbok'){
    for(const c of LOOKS.DEF.m.hanbok)assert(html.includes(c));
    assert(html.includes('갈색')&&!html.includes('주황'));
   }else assert(html.includes('주황')&&!html.includes('갈색'));
  }
 }
}
assert(!/body\.skiSled[^{}]*#runBtn/.test(source('style.css')));
const p={x:-551,z:49.5,y:60,set(x,y,z){Object.assign(this,{x,y,z})},toArray(){return [this.x,this.y,this.z]}};
const ctx={window:{SkiPark:require('../public/ski-park')},document:{readyState:'loading',addEventListener(){},body:{classList:{toggle(){}}}},
 THREE:{Vector3:class{},Quaternion:class{}},myId:'player',mySeat:null,myYaw:0,rig:{object3D:{position:p}},camYaw:0,camPitch:0,camDist:5,
 resetRollerMovement(){},refreshAct(){},socket:{emit(){}},p};
vm.runInNewContext(source('ski.js').replace('return {get descending()',`
 window.go=()=>{phase='base';air=vy=0;startSled(p);rideSled(p,.01,1,0,false)};
 window.glide=dt=>{plaza(p,dt,0,0,false);syncSledGlide();return sledGliding()};
 window.step=(dt,f,r,fast)=>{rideSled(p,dt,f,r,fast);return {air,svz,phase,myYaw}};
 return {get descending()`),ctx);
const {go,step,SkiResort}=ctx.window;
for(const fps of [30,60,120]){
 for(const [f,boost,target] of [[0,false,11],[1,false,17],[.5,false,14],[0,true,17],[1,true,17],[-1,false,6]]){
  go();let hops=0,last=0,state;
  for(let i=0;i<45*fps;i++){
   state=step(1/fps,f,0,boost);
   if(i===4*fps)assert(Math.abs(state.svz-target)<.1);
   if(state.air>0&&!last)hops++;
   last=state.air;
   if(state.phase==='base')break;
  }
  assert.equal(hops,target>12.5?8:0);assert.equal(state.phase,'base');
  let frames=0;
  while(SkiResort.sitting('player')){
   const z=p.z;
   ctx.window.glide(1/fps);
   assert(p.z>=z);
   assert(++frames<1.7*fps);
  }
  assert(frames>fps*.8&&p.z>249.5);
 }
}
go();
for(let i=0;i<45;i++)step(1/60,0,0,false);
const x=p.x;SkiResort.jump();
let prev=0;
for(let i=0;i<25;i++){
 const state=step(1/60,0,1,false);
 assert(state.air>0&&Math.abs(state.myYaw-prev)<=3.2/60+1e-6);
 prev=state.myYaw;
}
assert(p.x<x-1);
for(let i=0;i<60;i++)step(1/60,0,-1,false);
assert(p.x>x);
console.log('PASS hanbok swatches, boost, braking, low-speed contact and boosted hops, steering and yaw');

assert.equal(LOOKS.HAIR.m.find(([key])=>key==='m8')[1],'호일펌');
for(const side of [-1,1]){
 go();let yaw=0;
 for(let i=0;i<240;i++){
  const next=step(1/60,0,side,false).myYaw;
  assert((next-yaw)*side<0);
  yaw=next;
 }
 assert(Math.abs(yaw)>10.6);
}
console.log('PASS continuous turns, seated glide to a stop and saved perm selection');

const {sledHop}=ctx.window.SkiPark;
assert.equal(sledHop(88.9,89.1,12.5,.016,0,0)[0],0);
assert(sledHop(88.9,89.1,17,.016,0,0)[0]>0);
assert(sledHop(89.1,89.2,6,.016,.25,1)[0]>.25);
