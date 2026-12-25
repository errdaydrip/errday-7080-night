'use strict';
const assert=require('node:assert/strict'),N=require('../public/arcade-new');
function fresh(){let seed=11;const s={kind:'snake',t:0,score:0,event:0,random:()=>((seed=1664525*seed+1013904223>>>0)/4294967296)};N.init(s);return s;}
// timer starts at 90 and counts down
const s=fresh();assert.equal(N.SNAKE_SECONDS,90);assert.equal(s.seconds,90);
for(let i=0;i<60;i++)N.update(s,1/60,{});
assert(Math.abs(s.seconds-89)<1e-6,'1s elapsed: '+s.seconds);assert(s.score>=40,'score accumulates');
// wall crash: not over, score kept, length reset, shield, respawn centre
const w=fresh();for(let i=0;i<120;i++)N.update(w,1/60,{});
const before=w.score;w.me.mass=60;w.me.x=N.SN-5;N.update(w,.02,{});
assert(!w.over,'wall crash does not end');assert.equal(w.score,before);assert.equal(w.crashes,1);
assert.equal(w.me.mass,16);assert(w.me.shield>2);assert(Math.min(w.me.x,w.me.y,N.SN-w.me.x,N.SN-w.me.y)>100,'respawn away from border');
assert.equal(w.worms[0],w.me);assert.equal(w.body,w.me.body);
// shield protects right after respawn
for(let i=0;i<30;i++)N.update(w,1/60,{});assert(!w.over&&w.crashes===1);
// enemy body crash
const g=fresh();g.me.shield=0;const b=g.worms[1];b.shield=0;b.think=1;g.me.x=b.body[10].x;g.me.y=b.body[10].y;
const sc=g.score;N.update(g,.001,{});assert(!g.over);assert.equal(g.crashes,1);assert(g.score>=sc);assert(/충돌! 다시 출발/.test(g.crashText));
// continue playing and scoring after crash until time ends
let guard=0;while(!g.over&&guard++<20000)N.update(g,1/60,{heading:g.t*0.7});
assert(g.over);assert.equal(g.seconds,0);assert.equal(g.reason,'시간 종료!');
console.log('end score',g.score,'crashes',g.crashes,'frames',guard);
assert(guard>5300&&guard<5500,'ends near 90s');
const frozen=g.score;for(let i=0;i<60;i++)N.update(g,1/60,{});assert.equal(g.score,frozen);
// restart resets timer, score, crashes
const r=fresh();assert.equal(r.seconds,90);assert.equal(r.score,0);assert.equal(r.crashes,0);assert(!r.over);
console.log('PASS snake timer');
