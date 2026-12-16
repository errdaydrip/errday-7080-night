'use strict';
const assert=require('node:assert/strict'),npc=require('../npc'),fs=require('node:fs'),vm=require('node:vm');
const {mock}=require('node:test');
mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:Date.parse('2026-12-16T10:00:00Z')});
const players={},dirty=new Set(),flying=new Map(),landed=[];
let music=true;
const orig=Math.random;let seed=73;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const sim=npc.create({players,dirty,chatHist:[],getClubOpen:()=>true,getMusicPlaying:()=>music,getRollerOpen:()=>false,
 io:{emit:e=>assert.notEqual(e,'floorJump')},env:{NPC_TARGET:10,AMBIENT_AI_OFF:1}});
function advance(ms){
 for(let i=0;i<ms;i+=50){
  dirty.clear();mock.timers.tick(50);
  for(const [id,p] of Object.entries(players)){
   const [x,y,z]=p.pos;
   const a=flying.get(id);
   if(!a&&!y)continue;
   assert(dirty.has(id));assert(Math.abs(x)<=2.95&&Math.abs(z+3.5)<=2.95);
   assert(y>=0&&y<=.9);
   if(!a){assert(music&&p.dance);flying.set(id,{x,z,y,rot:p.rot,turn:0,length:0,maxY:y,first:[x,z]});continue;}
   const d=Math.hypot(x-a.x,z-a.z);
   assert(d<=.361);
   a.length+=d;a.maxY=Math.max(a.maxY,y);a.turn+=Math.abs(p.rot-a.rot);
   Object.assign(a,{x,y,z,rot:p.rot});
   if(y===0){
    flying.delete(id);
    if(music&&p.dance){
     assert(a.length>1);assert(a.maxY>.8);
     landed.push(a);
    }
   }
  }
 }
}
try{
 sim.sync();advance(130000);
 assert(landed.some(a=>a.turn>2.5&&a.length>2));
 const server=fs.readFileSync(require.resolve('../server'),'utf8');
 const notes=[],ctx={npc:sim,isAdmin:t=>t==='test',s:{data:{},once(){},emit:(k,m)=>notes.push(m.text)},setTimeout,clearTimeout};
 vm.runInNewContext(server.slice(server.indexOf(' let demo=null;'),server.indexOf(" s.on('move',m=>")),ctx);
 const pts=Array.from({length:8},(_,i)=>[Math.sin(i*.6)*.75,i===7?0:.5*i-.07*i*i,-3.5+.75*Math.cos(i*.6)]);
 function demo(){ctx.danceCommand('/춤기록');for(let i=1;i<pts.length;i++)ctx.sampleDance(pts[i-1],pts[i]);}
 demo();assert.match(notes.at(-1),/관리자/);
 ctx.s.data.adminToken='test';demo();assert.match(notes.at(-1),/1\/5/);
 assert(!sim.rememberDance(pts.map(()=>[0,0,-3])));
 assert(!sim.rememberDance(pts.map(([x,y,z])=>[x+10,y,z])));
 advance(2000);landed.length=0;advance(90000);
 const length=7*1.5*Math.sin(.3);
 assert(landed.some(a=>Math.abs(a.length-length*13/14)<.03));
 ctx.danceCommand('/춤초기화');
 music=false;advance(10000);assert.equal(flying.size,0);
 console.log('moving jump turns, bounds, admin opt-in and relative replay passed');
}finally{sim.stop();Math.random=orig;mock.timers.reset();}
