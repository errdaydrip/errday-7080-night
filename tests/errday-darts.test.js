'use strict';
const assert=require('node:assert/strict');
const {project,score,order}=require('../public/dart-rules');
const {newGame,join,throwDart,rank,attach}=require('../dartgame');
const bull={dx:0,dy:.36,ms:240};
assert.deepEqual(project(bull),{x:0,y:0});
assert.equal(project({...bull,dy:-1}),null);
assert.equal(project({...bull,ms:NaN}),null);
assert(project({...bull,ms:100}).y>project({...bull,ms:400}).y);
for(let i=0;i<20;i++){
 const a=i*Math.PI/10;
 for(const [r,m] of [[.3,1],[.58,3],[.86,1],[.98,2]]){
  assert.equal(score(r*Math.sin(a),r*Math.cos(a)).pts,order[i]*m);
 }
}
const g=newGame(3,'301');join(g,'a','A');
for(let i=0;i<6;i++)throwDart(g,'a',0,0);
const bust=throwDart(g,'a',0,0);assert.equal(bust.me.score,1);
assert.equal(throwDart(g,'a',.15,.45).done.count,8);
assert.equal(rank([{mode:'301',score:12},{mode:'301',score:7},{rounds:8,score:500}],'301')[0].score,7);
const h=newGame(3,'hunter'),p=join(h,'a','A');p.target=20;
assert.equal(throwDart(h,'a',0,.59).hit.pts,75);
assert.notEqual(p.target,20);
assert.equal(throwDart(h,'a',0,.59).hit.pts,0);
let latest,saved=0;
const players={},records=[[],[],[]];
const connect=attach({emit:(name,state)=>latest=state},players,records,()=>saved++);
function client(id){
 const events={};players[id]={nick:id};
 connect({id,on:(name,f)=>events[name]=f,emit:()=>{}});
 return (name,d={})=>{
  let result;players[id].dartT=0;events[name]({b:1,...d},r=>result=r);return result;
 };
}
const a=client('A'),b=client('B'),c=client('C');
assert(a('dartNew',{mode:'battle'}).ok);
assert(!a('dart',bull).ok);
assert(b('dartNew',{mode:'battle'}).ok);
assert(!c('dartNew',{mode:'battle'}).ok);
assert(!c('dart',bull).ok);
for(let i=0;i<9;i++)assert(a('dart',bull).ok);
assert(!a('dart',bull).ok);
for(let i=0;i<9;i++)assert(b('dart',{...bull,dx:.1}).ok);
assert.equal(latest.result.winner,'A');assert.equal(saved,1);
assert.equal(records[1].length,2);
a('dartNew',{mode:'battle'});b('dartNew',{mode:'battle'});a('disconnect');
assert.equal(latest.g.players.length,0);
assert(c('dartNew',{mode:'high'}).ok);
for(let i=0;i<9;i++)c('dart',bull);
assert.equal(latest.top.high[0].total,450);
console.log('PASS swipe, sectors, 301, hunter, battle, disconnect, classic and rankings');
// Every cabinet can join the same match without locking the solo modes.
assert(a('dartNew',{mode:'battle',b:0}).ok);
assert(b('dartNew',{mode:'battle',b:2}).ok);
assert.deepEqual(latest.g.players.map(p=>p.station),[0,2]);
assert(c('dartNew',{mode:'high',b:2}).ok);
for(let i=0;i<9;i++){
 assert(a('dart',{...bull,b:0}).ok);
 assert(b('dart',{...bull,b:2}).ok);
}
assert.equal(latest.result.winner,null);
for(let i=0;i<9;i++)assert(c('dart',{...bull,b:2}).ok);
assert.deepEqual(latest.top.high.map(r=>r.total),[450,450]);
const path=Array.from({length:120},(_,i)=>project({...bull,phase:16*i}));
assert(path.some(p=>Math.hypot(p.x,p.y)>.05));
assert(path.every(p=>Math.hypot(p.x,p.y)<.085));
assert.equal(project({...bull,phase:Infinity}),null);
assert(a('dartNew',{mode:'301',b:0}).ok);
const packet={...bull,b:0,phase:348};
assert(a('dart',packet).ok);
assert.equal(latest.hit.x,project(packet).x);
assert.equal(latest.hit.y,project(packet).y);
console.log('PASS shared cabinets, concurrent modes, common scores, bounded sight and matching hits');
