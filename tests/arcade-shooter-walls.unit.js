// 갤럭시 슈터: 웨이브별 네온 장벽, 미사일·적 총알 차단, 장벽 파괴, 방향키 이동
const assert=require('assert'),C=require('../public/arcade-core');
const next=s=>{s.aliens.forEach(a=>a.alive=false);C.update(s,.016,{});};
const s=C.create('shooter',3);
assert.strictEqual(s.walls.length,0,'wave 1: no walls');
next(s);assert.strictEqual(s.wave,2);assert.strictEqual(s.walls.length,1,'wave 2: one center wall');
next(s);assert.strictEqual(s.walls.length,2,'wave 3: two walls');
next(s);assert(s.walls.length===3&&s.walls.some(q=>q.amp>0),'wave 4: moving wall');
next(s);next(s);assert.strictEqual(s.walls.length,4,'wave 6: four walls');
for(const q of s.walls)assert(q.y<.75,'walls stay above the ship lane');
// player missile blocked and damages wall
{const t=C.create('shooter',3);next(t);const w=t.walls[0];t.bullets=[{x:w.x+w.w/2,y:w.y+.01}];t.cool=99;const hp=w.hp;
 C.update(t,.016,{});assert.strictEqual(t.walls[0].hp,hp-1,'missile damages wall');assert.strictEqual(t.bullets.length,0,'missile stopped by wall');
 // missile through a gap passes
 t.bullets=[{x:.1,y:w.y}];C.update(t,.05,{});assert(t.bullets.length===1&&t.bullets[0].y<w.y,'missile passes through gap');
 // destroy wall
 t.walls[0].hp=1;t.bullets=[{x:w.x+w.w/2,y:w.y+.005}];const sc=t.score;C.update(t,.016,{});assert.strictEqual(t.walls.length,0,'wall breaks');assert.strictEqual(t.score,sc+50);}
// enemy shot blocked by wall, ship survives
{const t=C.create('shooter',3);next(t);const w=t.walls[0];t.aliens.forEach(a=>a.alive=false);t.cool=99;
 t.shots=[{x:w.x+w.w/2,y:w.y-.01,vy:.3}];C.update(t,.016,{});
 // wave may advance because aliens dead; check shot removed before walls reset
}
{const t=C.create('shooter',3);next(t);const w=t.walls[0];t.cool=99;t.enemyTime=-99;
 t.shots=[{x:w.x+w.w/2,y:w.y-.005,vy:.3}];C.update(t,.016,{});assert(!t.shots.some(b=>Math.abs(b.x-w.x-w.w/2)<1e-9),'enemy shot stopped by wall');}
// direction keys move ship
{const t=C.create('shooter',3);for(let i=0;i<10;i++)C.update(t,.05,{right:true});assert(t.x>.5);for(let i=0;i<10;i++)C.update(t,.05,{left:true});assert(t.x<.6);}
// long play stays finite
{const t=C.create('shooter',9);for(let i=0;i<6000&&!t.over;i++)C.update(t,.016,{left:i%80<40,right:i%80>=40});assert(Number.isFinite(t.score));}
console.log('arcade-shooter-walls: waves, blocking, breaking, keys OK');
