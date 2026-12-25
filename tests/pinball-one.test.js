'use strict';
const assert=require('node:assert/strict'),N=require('../public/arcade-new');
function fresh(){const s={kind:'pinball',t:0,score:0,event:0,random:()=>0};N.init(s);return s}
const s=fresh();
assert.equal(s.ballsLeft,1);
function bump(i){
 const q=N.PBUMP[i];
 Object.assign(s.balls[0],{x:q.x,y:q.y-(q.r+N.PR-.001)/N.PA,vx:0,vy:.2,live:true,inLane:false,tubeOut:true});
 N.update(s,1/480);assert.equal(s.balls.length,1);
}
bump(0);bump(0);assert.equal(s.lit.size,1);
bump(1);bump(2);assert.equal(s.jackpots,1);assert.equal(s.rush,6);
const before=s.score;bump(1);assert.equal(s.score-before,400);
for(let i=0;i<30;i++)bump(i%3);
assert.equal(s.balls.length,1);assert.equal(s.mult,8);
s.balls[0].live=false;for(let i=0;i<370;i++)N.update(s,1/60);
assert.equal(s.rush,0);assert.equal(s.mult,1);
s.balls[0].y=1.08;N.update(s,1/60);assert(s.over);assert.equal(s.ballsLeft,0);assert.equal(s.balls.length,0);
for(let i=0;i<10;i++)N.update(s,1/60,{down:true});assert.equal(s.balls.length,0);
for(const hold of [1,10,30,60,90]){
 const game=fresh();for(let i=0;i<hold;i++)N.update(game,1/60,{down:true});
 N.update(game,1/60);assert(game.balls[0].live);
 for(let i=0;i<60*90&&!game.over;i++)N.update(game,1/60);
 assert(game.over&&game.balls.length===0,'single drain '+hold);
}
console.log('PASS pinball');
