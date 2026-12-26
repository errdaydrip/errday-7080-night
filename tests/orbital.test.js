'use strict';
const assert=require('node:assert/strict'),A=require('../public/arcade'),N=require('../public/arcade-new');
const at=id=>A.machines.find(m=>m.id===id).game;
assert.equal(at('AC-R6'),'gems');assert.equal(at('AC-R7'),'orbit');
assert.equal(at('AC-R4'),'pinball');assert.equal(at('AC-L7'),'garden');
let seed=1;
function fresh(){
 const s={kind:'orbit',t:0,score:0,event:0,random:()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)};
 N.init(s);return s;
}
const s=fresh();N.action(s,'down');assert(!s.ready);
N.update(s,.025,{down:true});assert.equal(s.rescue,0);
N.update(s,.025,{left:true,right:true});assert(s.flips.every(v=>v>0));
N.action(s,'down');assert.equal(s.rescue,9);
const b=s.balls[0];b.vy=240;N.action(s,'down');assert.equal(b.vy,240);
Object.assign(b,{x:56,y:436});N.update(s,.01);assert(b.warp);assert.equal(s.energy,2);
for(let i=0;i<52;i++)N.update(s,1/60);
assert(b.x>385&&!b.warp&&b.gateLock>0);
Object.assign(b,{x:424,y:436,gateLock:0});N.update(s,.01);
assert.equal(s.balls.length,1);assert.equal(s.energy,2); // rapid re-entry scores only
for(let i=2;i<N.ORBIT_GOAL;i+=2){assert.equal(s.balls.length,1);s.clock+=1.51;Object.assign(b,{x:56,y:436,warp:0,gateLock:0});N.update(s,.01);}
assert.equal(s.balls.length,3);assert.equal(s.wave,2);assert(s.score>=5000);
s.guard=0;
for(const ball of s.balls.slice(1)){ball.y=945;ball.warp=0;}
N.update(s,.02);assert.equal(s.balls.length,1);assert(s.chargeAt-s.clock>24);
Object.assign(b,{x:56,y:436,warp:0,gateLock:0});N.update(s,.01);assert.equal(s.energy,0);
s.clock+=25.1;Object.assign(b,{x:56,y:436,warp:0,gateLock:0});N.update(s,.01);assert.equal(s.energy,2);
b.y=945;b.warp=0;
N.update(s,.02);assert(s.over);
let multiballs=0;
for(let k=0;k<100;k++){
 const game=fresh();N.action(game,'down');
 for(let i=0;i<60*90&&!game.over;i++)N.update(game,1/60);
 assert(game.over&&game.t>=5&&Number.isSafeInteger(game.score));
 if(game.wave>1)multiballs++;
}
assert(multiballs<5);console.log('PASS 100 orbital launches, warp, multiball, launch shield, gravity, drain');
