'use strict';
const assert=require('node:assert/strict'),N=require('../public/arcade-new');
function fresh(){let seed=11;const s={kind:'snake',t:0,score:0,event:0,random:()=>((seed=1664525*seed+1013904223>>>0)/4294967296)};N.init(s);return s;}
// timer starts at 90 and counts down
const s=fresh();assert.equal(N.SNAKE_SECONDS,90);assert.equal(s.seconds,90);
for(let i=0;i<60;i++)N.update(s,1/60,{});
assert(Math.abs(s.seconds-89)<1e-6,'1s elapsed: '+s.seconds);assert(s.score>=40,'score accumulates');
// wall crash: game ends immediately, score kept as final score
const w=fresh();for(let i=0;i<120;i++)N.update(w,1/60,{});
const before=w.score;w.me.x=N.SN-5;N.update(w,.02,{});
assert(w.over,'wall crash ends game');assert.equal(w.reason,'경계선 충돌!');assert.equal(w.score,before);assert(w.seconds>80);
const frozenW=w.score;for(let i=0;i<60;i++)N.update(w,1/60,{});assert.equal(w.score,frozenW);
// enemy body crash ends game immediately
const g=fresh();g.me.shield=0;const b=g.worms[1];b.shield=0;b.think=1;g.me.x=b.body[10].x;g.me.y=b.body[10].y;
const sc=g.score;N.update(g,.001,{});assert(g.over,'enemy crash ends game');assert(/와 충돌!$/.test(g.reason),g.reason);assert(g.score>=sc);
// survive without crashing until time ends (steer away from borders)
const e=fresh();let guard=0;
while(!e.over&&guard++<20000){const m=e.me;const near=Math.min(m.x,m.y,N.SN-m.x,N.SN-m.y)<260;N.update(e,1/60,near?{heading:Math.atan2(900-m.y,900-m.x)}:{});}
console.log('end score',e.score,'reason',e.reason,'frames',guard,'seconds',e.seconds);
if(e.reason==='시간 종료!'){assert.equal(e.seconds,0);assert(guard>5300&&guard<5500,'ends near 90s');}
const frozen=e.score;for(let i=0;i<60;i++)N.update(e,1/60,{});assert.equal(e.score,frozen);
// forced time end
const q=fresh();q.seconds=.01;N.update(q,.02,{});assert(q.over);assert.equal(q.seconds,0);assert.equal(q.reason,'시간 종료!');
// restart resets timer and score
const r=fresh();assert.equal(r.seconds,90);assert.equal(r.score,0);assert(!r.over);assert.equal(r.reason,'');
console.log('PASS snake timer');
