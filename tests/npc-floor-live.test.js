'use strict';
const assert=require('node:assert/strict'),npc=require('../npc'),dance=require('../npc-dance');
const {mock}=require('node:test');
mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:Date.parse('2026-12-16T10:00:00Z')});
const players={},dirty=new Set(),flying=new Map(),landed=[];
let music=true;
const orig=Math.random;let seed=73;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const sim=npc.create({players,dirty,chatHist:[],getClubOpen:()=>true,getMusicPlaying:()=>music,getRollerOpen:()=>false,
 io:{emit:e=>assert.notEqual(e,'floorJump')},env:{NPC_TARGET:10,AMBIENT_AI_OFF:1}});
let sawDemo=false,outside=false;
function advance(ms){
 for(let i=0;i<ms;i+=25){
  dirty.clear();mock.timers.tick(25);
  for(const [id,p] of Object.entries(players)){
   const [x,y,z]=p.pos;
   const a=flying.get(id);
   if(!a&&!y)continue;
   assert(dance.clear(x,z));assert(y>=0&&y<=.91);
   if(!a){assert(music);flying.set(id,{x,z,rot:p.rot,turn:0,length:0,maxY:y});continue;}
   const d=Math.hypot(x-a.x,z-a.z);
   a.length+=d;a.maxY=Math.max(a.maxY,y);a.turn+=Math.abs(p.rot-a.rot);
   Object.assign(a,{x,z,rot:p.rot});
   if(y===.63){sawDemo=true;if(Math.abs(x)>3.2||z>-.3)outside=true;}
   if(y===0){flying.delete(id);landed.push(a);}
  }
 }
}
try{
 sim.sync();advance(130000);
 assert(landed.some(a=>a.turn>2.5&&a.length>2&&a.maxY>.8));
 const notes=[],admin={pos:[0,0,-3],rot:0,dance:0},s={id:'admin',data:{},once(k,f){this.disconnect=f;},emit:(k,m)=>notes.push(m.text)};
 const cmd=dance.recorder(s,{admin},t=>t==='test',sim);
 assert.equal(cmd('안녕'),false);
 cmd('/춤기록');assert.match(notes.at(-1),/관리자/);
 s.data.adminToken='test';
 cmd('/춤기록');admin.dance=3;advance(30000);
 assert.match(notes.at(-1),/30초/);
 cmd('/춤초기화');
 const frames=[];
 cmd('/춤기록');admin.dance=0;
 for(let i=0;i<=60;i++){
  const x=i<=20?i*.25:i<=40?5:(60-i)*.25;
  const y=i>=20&&i<=26?[0,.36,.63,.84,.63,.36,0][i-20]:0;
  const rot=i*Math.PI/15;
  admin.pos=[x,y,-3];admin.rot=rot;admin.dance=i>28&&i<40?2:0;
  frames.push({x,y,z:-3,rot,dance:admin.dance});advance(100);
 }
 cmd('/춤중지');assert.match(notes.at(-1),/6.1초/);
 const path=dance.place(dance.capture(frames),[0,0,-3]);
 assert(path);assert.equal(path[22].y,.63);assert.equal(path[30].dance,2);
 assert.equal(path[20].x,path[40].x);assert.equal(path[20].z,path[40].z);
 assert(Math.abs(path[30].rot-path[0].rot-Math.PI*2)<1e-6);
 assert.equal(dance.capture(frames.map(f=>({...f,x:20}))),null);
 assert.equal(dance.segment({x:-9,z:2},{x:-5,z:2}),false);
 advance(220000);assert(sawDemo);assert(outside);
 cmd('/춤초기화');music=false;advance(2000);assert.equal(flying.size,0);
 cmd('/춤기록');s.disconnect();const before=notes.length;advance(31000);assert.equal(notes.length,before);
 console.log('full dance recording, pauses, turns, jumps, outside floor, collision and reset passed');
}finally{sim.stop();Math.random=orig;mock.timers.reset();}
