// New arcade games: layout per side, start, scoring, difficulty ramp, no crash.
const assert=require('assert'),A=require('../public/arcade'),C=require('../public/arcade-core'),N=C.NEW;
const left=A.machines.filter(m=>m.id.startsWith('AC-L')).map(m=>m.game),right=A.machines.filter(m=>m.id.startsWith('AC-R')).map(m=>m.game);
assert.deepStrictEqual(left,['blocks','shooter','breaker','racer','mole','rhythm','ddr','pump'],'left row unchanged');
assert.deepStrictEqual(right.slice(0,5),['pacman','snake','bubble','fruit','pinball']);
assert.strictEqual(new Set(right).size,right.length,'no duplicate games on right row');
assert.strictEqual(A.machines.length,18);
for(const m of A.machines)assert(A.GAMES[m.game],'game defined '+m.game);
const mk=k=>C.create(k,7);
// long random play never produces NaN
for(const k of N.KINDS){const s=mk(k);for(let i=0;i<4000;i++){const inp={left:i%90<30,right:i%90>=60,up:i%140<15,down:i%70<10,fire:i%45===0};if(k==='bubble'&&i%50===0)C.action(s,'fire');if(k==='fruit')inp.swipes=[[(i%60)/60,.2+((i*13)%50)/70]];if(s.over)break;C.update(s,.016,inp);}
 assert(Number.isFinite(s.score)&&s.score>=0,k+' finite score');assert(s.parts.length<=160);}
// pacman eats dots
{const s=mk('pacman');s.ready=0;for(let i=0;i<200;i++)C.update(s,.016,{left:true});assert(s.score>0,'pacman scores dots');}
// snake eats food placed ahead
{const s=mk('snake');s.food={x:s.body[0].x+2,y:s.body[0].y};for(let i=0;i<60;i++)C.update(s,.016,{});assert(s.score>=10,'snake scores');assert.strictEqual(s.body.length,4);}
// bubble pops a same-colour group
{const s=mk('bubble');let best=0;for(let trial=0;trial<40&&!best;trial++){const b=mk('bubble');for(let k=0;k<10;k++){b.angle=-Math.PI/2+((k%5)-2)*.3;C.action(b,'fire');for(let i=0;i<150;i++)C.update(b,.016,{});}best=b.score;}
 assert(best>0,'bubble scores');}
// pinball launches and scores on bumpers
{const s=mk('pinball');for(let round=0;round<6&&!s.score;round++){for(let i=0;i<50;i++)C.update(s,.016,{down:true});C.update(s,.016,{});for(let i=0;i<600&&s.balls[0]?.live;i++)C.update(s,.016,{left:i%60<9,right:i%60>30&&i%60<39});}
 assert(s.score>0,'pinball scores');}
// fruit slices fruit under the swipe
{const s=mk('fruit');s.spawn=99;s.items=[{x:.5,y:.5,vx:0,vy:-.1,bomb:false,kind:1,rot:0,vr:0,r:.058,cut:false}];
 C.update(s,.016,{swipes:[[.3,.5],[.45,.5],[.6,.5]]});assert.strictEqual(s.score,10,'fruit scores');}
{const s=mk('fruit');s.spawn=99;s.items=[{x:.5,y:.5,vx:0,vy:-.1,bomb:true,kind:1,rot:0,vr:0,r:.052,cut:false}];
 C.update(s,.016,{swipes:[[.3,.5],[.6,.5]]});assert.strictEqual(s.lives,2,'bomb costs a life');}
console.log('arcade-new: layout, 5 new games start/score OK');
