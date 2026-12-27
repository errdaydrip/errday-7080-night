'use strict';
const assert=require('node:assert/strict');
const {project,score,order}=require('../public/dart-rules');
const {newGame,join,throwDart,rank,attach}=require('../dartgame');
const bull={dx:0,dy:.36,ms:240,phase:0,charge:490};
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
const g=newGame(3,'301');join(g,'a','A').cpu=1000;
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
const messages=[];
const connect=attach({to:id=>({emit:(event,d)=>messages.push({id,event,d})}),emit:(name,state)=>latest=state},players,records,()=>saved++,token=>token==="test-admin");
function client(id){
 const events={};players[id]={nick:id,pos:[10.2,0,-6.1]};
 connect({id,on:(name,f)=>events[name]=f,emit:()=>{}});
 return (name,d={})=>{
  let result;players[id].dartT=0;events[name]({b:1,...d},r=>result=r);return result;
 };
}
const a=client('A'),b=client('B'),c=client('C');
assert(!a('dartNew',{mode:'battle'}).ok);
assert(a('dartChallenge',{to:'B'}).ok);
assert.equal(messages.at(-1).event,'dartInvite');
assert(!a('dart',bull).ok);
assert(!c('dartAnswer',{from:'A',accept:true}).ok);
assert(b('dartAnswer',{from:'A',accept:false}).ok);
assert(!a('dart',bull).ok);
function duel(station=1){
 players.A.challengeAt=0;
 assert(a('dartChallenge',{to:'B',b:station}).ok);
 assert(b('dartAnswer',{from:'A',accept:true}).ok);
 assert.equal(messages.at(-1).event,'dartMatch');
}
duel();
assert(!c('dartNew',{mode:'battle'}).ok);
assert(!c('dart',bull).ok);
for(let i=0;i<9;i++)assert(a('dart',bull).ok);
assert(!a('dart',bull).ok);
for(let i=0;i<9;i++)assert(b('dart',{...bull,dx:.1}).ok);
assert.equal(latest.result.winner,'A');assert.equal(saved,1);
assert.equal(records[1].length,2);
duel();a('disconnect');
assert.equal(latest.g.players.length,0);
assert(c('dartNew',{mode:'high'}).ok);
for(let i=0;i<9;i++)c('dart',bull);
assert.equal(latest.top.high[0].total,450);
console.log('PASS swipe, sectors, 301, hunter, battle, disconnect, classic and rankings');
// Every cabinet can join the same match without locking the solo modes.
players.B.pos[2]=-7.6;duel(0);
assert.deepEqual(latest.g.players.map(p=>p.station),[0,2]);
assert(c('dartNew',{mode:'high',b:2}).ok);
for(let i=0;i<9;i++){
 assert(a('dart',{...bull,b:0}).ok);
 assert(b('dart',{...bull,b:2}).ok);
}
assert.equal(latest.result.winner,null);
for(let i=0;i<9;i++)assert(c('dart',{...bull,b:2}).ok);
assert.deepEqual(latest.top.high.map(r=>r.total),[450]); // 같은 사용자 C는 한 번만
const path=Array.from({length:120},(_,i)=>project({...bull,phase:16*i}));
assert(path.some(p=>Math.hypot(p.x,p.y)>.085));
assert(path.every(p=>Math.hypot(p.x,p.y)<.135));
assert.equal(project({...bull,phase:Infinity}),null);
assert(a('dartNew',{mode:'301',b:0}).ok);
const packet={...bull,b:0,phase:348};
assert(a('dart',packet).ok);
assert.equal(latest.hit.x,project(packet).x);
assert.equal(latest.hit.y,project(packet).y);
console.log('PASS shared cabinets, concurrent modes, common scores, bounded sight and matching hits');

assert(project({...bull,charge:50}).y<-.45);
assert(project({...bull,charge:680}).y>.13);
assert.equal(project({...bull,charge:Infinity}),null);
const cpuGame=newGame(3,'301'),human=join(cpuGame,'q','Q');
human.cpu=20;
const rand=Math.random;
try{
 Math.random=()=>.5;
 const finish=throwDart(cpuGame,'q',0,0);
 assert(finish.done&&finish.me.cpu===0&&finish.me.score===251);
}finally{Math.random=rand;}
console.log('PASS CPU checkout, timed gauge, invitation rejection and acceptance');
const {cycle,power,release}=require('../public/dart-rules');
assert.deepEqual([0,cycle/2,cycle,cycle*1.5].map(power),[0,1,0,0]);
const manual=release(bull,490,()=>assert.fail('unexpected random power'));
assert.equal(manual.charge,490);
const timedOut=release(bull,cycle+300,()=>.25);
assert.equal(timedOut.hold,cycle);
assert.equal(power(timedOut.charge),.25);
const drift=ms=>Math.abs(project({...bull,phase:270,ms}).x);
assert(drift(3000)>drift(1300)&&drift(1300)>drift(350));
assert.equal(drift(3000),drift(30000));
const locked={dx:.04,dy:.39,ms:1650,phase:722};
for(const hold of [0,300,490,680,870,1100,1359]){
 assert.deepEqual(project({...locked,hold}),project(locked));
 assert.equal(project(release(locked,hold)).x,project(locked).x);
}
assert.deepEqual(project(release(locked,490)),project(release(locked,870)));
assert.notEqual(project(release(locked,50)).y,project(locked).y);
assert.equal(project({...bull,hold:NaN}),null);
console.log('PASS one gauge cycle, timeout power, capped drift and fixed aim during gauge');

// Only an authenticated administrator near a cabinet can erase shared records.
const previous=JSON.stringify(records),beforeSave=saved;
assert(!a('dartResetScores',{token:'invalid'}).ok);
assert.equal(JSON.stringify(records),previous);
const oldPos=players.A.pos;players.A.pos=[0,0,0];
assert(!a('dartResetScores',{token:'test-admin'}).ok);
assert.equal(saved,beforeSave);
players.A.pos=oldPos;
assert(!a('dartResetScores',{token:'test-admin',mode:'high'}).ok);
for(const rows of records)rows.push(...['301','hunter','high','battle'].map(mode=>({mode,nick:'test',score:5})));
const keep=records.map(rows=>rows.filter(r=>r.mode!=='301'));
assert(a('dartResetScores',{token:'test-admin',mode:'301'}).ok);
assert.deepEqual(records,keep);assert.equal(latest.top['301'].length,0);
assert(latest.top.high.length&&latest.top.hunter.length&&latest.top.battle.length);
assert.equal(saved,beforeSave+1);
// The 301 game started earlier remains active after resetting the rankings.
assert(a('dart',{...packet,b:0}).ok);
console.log('PASS admin-only shared leaderboard reset, persistence and active game');

for(const [z,mode] of [[-4.6,'high'],[-7.6,'hunter']]){
 players.A.pos=[10.2,0,z];
 assert(a('dartResetScores',{token:'test-admin',mode}).ok);
 assert.equal(latest.top[mode].length,0);assert(latest.top.battle.length);
}
console.log('PASS selective score reset across cabinets');

// 중복 사용자 제거: 닉네임(대소문자·공백 무시) 또는 같은 기기(cid)가 같으면 최고 기록 하나만.
{
 const hi=[{nick:'A',score:100,mode:'high',t:1},{nick:'a ',score:300,mode:'high',t:2},{nick:'B',score:200,mode:'high',t:3},{nick:'C',cid:'x',score:50,mode:'high',t:4},{nick:'D',cid:'x',score:250,mode:'high',t:5}];
 assert.deepEqual(rank(hi,'high').map(r=>r.nick+':'+r.score),['a :300','D:250','B:200']);
 const z=[{nick:'A',score:9,mode:'301',t:1},{nick:'A',score:5,mode:'301',t:2},{nick:'B',score:7,mode:'301',t:3}];
 assert.deepEqual(rank(z,'301').map(r=>r.nick+':'+r.score),['A:5','B:7']);
 const tie=[{nick:'A',score:80,mode:'hunter',t:5},{nick:'A',score:80,mode:'hunter',t:2}];
 assert.equal(rank(tie,'hunter')[0].t,2);
}
console.log('PASS dart duplicate users removed');
// 닉네임 변경이 이어지는 경우도 한 사용자로 묶음.
{
 const chain=[{nick:'X',cid:'1',score:300,mode:'high',t:1},{nick:'Y',cid:'2',score:200,mode:'high',t:2},{nick:'X',cid:'2',score:100,mode:'high',t:3},{nick:'Z',score:150,mode:'high',t:4}];
 assert.deepEqual(rank(chain,'high').map(r=>r.nick),['X','Z']);
 console.log('PASS dart duplicate chain merged');
}
