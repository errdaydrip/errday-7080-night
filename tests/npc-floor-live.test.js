'use strict';
const assert=require('node:assert/strict'),npc=require('../npc'),fs=require('node:fs'),vm=require('node:vm');
const {mock}=require('node:test');
const app=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const obj={position:{y:0},rotation:{y:.3}};
const actor={el:{object3D:obj},dance:1};
const context={others:{a:actor},performance:{now:()=>0},socket:{on:(name,fn)=>{if(name==='floorJump')context.handle=fn;}}};
vm.runInNewContext(app.slice(app.indexOf('function applyFloorJump('),app.indexOf("AFRAME.registerComponent('others-lerp'")),context);
for(const direction of [-1,1]){
 context.handle({id:'a',duration:720,direction});
 let last=0;
 for(let ms=0;ms<=720;ms+=12){
  context.removeFloorOffset(actor);context.applyFloorJump(actor,ms);
  if(ms===360){assert(Math.abs(obj.position.y-.9072)<.001);assert(Math.abs(actor.twist-direction*Math.PI)<.001);}
  if(ms<720){assert(direction*actor.twist>=last);last=direction*actor.twist;}
 }
 assert(last>6.26);assert.equal(obj.position.y,0);assert(Math.abs(obj.rotation.y-.3)<1e-8);
}
mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:Date.parse('2026-12-16T10:00:00Z')});
function advance(ms){for(let i=0;i<ms;i+=100)mock.timers.tick(Math.min(100,ms-i));}
const players={},jumps=[],chat=[];
let music=true;
const orig=Math.random;let seed=73;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const sim=npc.create({players,dirty:new Set(),chatHist:[],getClubOpen:()=>true,getMusicPlaying:()=>music,getRollerOpen:()=>false,
 io:{emit:(e,p)=>{if(e==='floorJump'){
  const a=players[p.id];assert(a.dance);assert(music);
  assert(npc.SPOTS.club.some(([x,z,k])=>k==='d'&&Math.hypot(a.pos[0]-x,a.pos[2]-z)<.65));jumps.push(p);
 }}},env:{NPC_TARGET:10,AMBIENT_AI_OFF:1}});
try{
 sim.sync();advance(160000);assert(jumps.length>0);
 music=false;advance(60000);
 console.log('floor-only jump and full airborne spin, landing and music stop passed');
}finally{sim.stop();Math.random=orig;mock.timers.reset();}
