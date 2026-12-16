'use strict';
const assert=require('node:assert/strict'),npc=require('../npc');
const {mock}=require('node:test');
mock.timers.enable({apis:['Date','setTimeout'],now:Date.parse('2026-12-16T10:00:00Z')});
const advance=ms=>{for(let i=0;i<ms;i+=1000)mock.timers.tick(Math.min(1000,ms-i));};
function rotate(target,count){
 const players={},exits=[],joins=[];
 const sim=npc.create({players,dirty:new Set(),chatHist:[],getClubOpen:()=>false,getRollerOpen:()=>false,
  io:{emit:(e,p)=>{if(e==='leave')exits.push(p);if(e==='player')joins.push(p.nick);}},
  env:{NPC_CHURN_MS:300000,NPC_TARGET:target,AMBIENT_AI_OFF:1}});
 try{
  sim.sync();advance(13000);assert.equal(sim.debug().length,target);
  const old=sim.debug().map(a=>a.nick);
  players.a={nick:'테스트',cid:'a',pos:[0,0,20]};sim.sync();joins.length=0;
  advance(405000);assert.equal(exits.length,count);
  advance(170000);assert.equal(joins.length,count);
  assert(!joins.some(nick=>old.includes(nick)));assert.equal(sim.debug().length,target);
 }finally{sim.stop();}
}
try{rotate(10,4);rotate(5,2);console.log('staggered 40% turnover and unique replacements passed');}finally{mock.timers.reset();}
