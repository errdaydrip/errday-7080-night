'use strict';
const N=require('../public/arcade-new'),assert=require('node:assert/strict'),A=require('../public/arcade');
assert(!A.machines.some(m=>m.game==='pump'));
assert.equal(A.machines.find(m=>m.id==='AC-L7').game,'garden');
function fresh(seed=1){
 const s={kind:'garden',score:0,random:()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)};
 N.init(s);return s;
}
const advance=(s,n)=>{for(let i=0;i<n&&!s.over;i++)N.update(s,1/60)};
const game=fresh();N.gardenAim(game,-200);assert.equal(game.aim,40);
N.action(game,'fire');N.action(game,'fire');assert.equal(game.pile.length,1);
advance(game,70);assert(!game.over);game.held=0;N.action(game,'fire');advance(game,80);
assert.equal(game.pile.length,1);assert.equal(game.pile[0].kind,1);assert.equal(game.score,10);
function fruit(kind,x,y){return {kind,x,y,vx:0,vy:0,r:N.fruitSize[kind],age:1,angle:0,contact:true};}
for(let k=0;k<10;k++){
 const s=fresh(),r=N.fruitSize[k];
 s.pile=[fruit(k,240-r+1,480),fruit(k,240+r-1,480)];advance(s,1);
 if(k===9){assert.equal(s.pile.length,0);assert(s.score>=2000);}
 else {assert.equal(s.pile[0].kind,k+1);if(k===8)assert.equal(s.watermelons,1);}
}
const chain=fresh();chain.pile=[fruit(0,190,400),fruit(0,221,400),fruit(1,246,400)];
advance(chain,1);assert.equal(chain.combo,2);assert.equal(chain.pile.length,1);
const fall=fresh();N.action(fall,'fire');advance(fall,10);assert.equal(fall.danger,0);
let drops=0;
for(let i=1;i<=8;i++){
 const s=fresh(i);
 for(let k=0;k<300&&!s.over;k++){
  N.gardenAim(s,30+s.random()*420);N.action(s,'fire');advance(s,28);drops++;
  assert(s.pile.every(f=>Number.isFinite(f.y)&&f.y<=N.gardenFloor-f.r+.01&&f.x>=24+f.r-.01&&f.x<=456-f.r+.01));
 }
 assert(s.over&&s.danger>=2&&s.score>0);
}
console.log('PASS garden',drops,'turns, 8 rounds, harvest, chain, overflow');
// Rolling resistance should be independent of display rate, with a natural stop.
for(const fps of [30,60,120]){
 const roll=fresh(),f=fruit(3,150,N.gardenFloor-N.fruitSize[3]);
 f.vx=120;roll.pile=[f];
 let angle=0;
 for(let i=0;i<fps*4;i++){
  N.update(roll,1/fps);angle=Math.max(angle,Math.abs(f.angle));
 }
 assert(f.x>177&&f.x<183&&angle>.45&&Math.abs(f.vx)<.1);
 let previous=Infinity;
 for(let k=0;k<N.fruitSize.length;k++){
  const trial=fresh(),ball=fruit(k,150,N.gardenFloor-N.fruitSize[k]);
  ball.vx=120;trial.pile=[ball];
  for(let i=0;i<fps*2;i++)N.update(trial,1/fps);
  assert(ball.x<previous&&ball.x>150&&Math.abs(ball.vx)<.1);
  previous=ball.x;
 }
 const stack=fresh(),top=fruit(2,220,89);
 stack.pile=[fruit(6,220,N.gardenFloor-N.fruitSize[6]),top];
 for(let i=0;i<fps*4;i++)N.update(stack,1/fps);
 assert(top.y>N.gardenFloor-top.r-1&&Math.abs(top.x-220)>70);
}
console.log('PASS rolling, settling and centered impacts at 30/60/120 fps');

const impact=fresh(),light=fruit(0,110,350),heavy=fruit(9,239,350);
light.vx=150;impact.pile=[light,heavy];N.update(impact,1/120);
assert(light.vx<0&&heavy.vx>0&&heavy.vx<1);
// A wedged fruit must stop moving and wake up when a support disappears.
const resting=fresh(),left=fruit(4,188,N.gardenFloor-42),right=fruit(5,282,N.gardenFloor-52);
const perched=fruit(2,229,580);
resting.pile=[left,right];advance(resting,60);resting.pile.push(perched);advance(resting,240);
assert(perched.asleep&&left.asleep&&right.asleep);
const snapshot=resting.pile.map(p=>[p.x,p.y,p.angle]);advance(resting,120);
assert.deepEqual(resting.pile.map(p=>[p.x,p.y,p.angle]),snapshot);
resting.pile.splice(1,1);advance(resting,1);assert(!perched.asleep);
advance(resting,100);assert(perched.y>snapshot[2][1]+20);
const push=fresh(),target=fruit(2,220,N.gardenFloor-27);
push.pile=[target];advance(push,60);assert(target.asleep);
const heavyBall=fruit(5,141,N.gardenFloor-52);heavyBall.vx=250;
push.pile.push(heavyBall);advance(push,12);assert(!target.asleep&&target.x>230);
const merge=fresh();merge.pile=[fruit(0,240,N.gardenFloor-16)];
advance(merge,60);assert(merge.pile[0].asleep);
N.action(merge,'fire');advance(merge,90);
assert.equal(merge.pile.length,1);assert.equal(merge.pile[0].kind,1);
console.log('PASS resting pile, support release, collision wake, sleeping merge');
// A newly dropped smallest fruit can nudge a resting medium one in either direction.
for(const fps of [30,60,120])for(const dir of [-1,1])for(const kind of [3,4,5,6,9]){
 const trial=fresh(),base=fruit(kind,240,N.gardenFloor-N.fruitSize[kind]);
 trial.pile=[base];advance(trial,60);assert(base.asleep);
 N.gardenAim(trial,240-dir*15);N.action(trial,'fire');
 for(let n=0;n<fps*3;n++)N.update(trial,1/fps);
 const shift=dir*(base.x-240);
 if(kind<=5)assert(shift>3&&shift<13);
 else assert.equal(base.x,240);
 assert(base.asleep);
 const x=base.x;advance(trial,120);assert.equal(base.x,x);
}
console.log('PASS smallest fruit nudge, heavy fruit stability and re-settling');
// Drop the last orange onto a loaded flank. Mirror the same board to check
// that gravity spreads the base toward either open wall, then stops.
for(const dir of [-1,1]){
 const s=fresh(),mirror=x=>240+dir*(240-x);
 s.pile=[[5,96,627],[2,171,652],[0,238,663],[6,302,615],[4,414,637],
  [3,205,601],[0,239,565],[4,382,545],[1,435,578],[1,435,512]]
  .map(([k,x,y])=>({...fruit(k,mirror(x),y),asleep:true,loadChecked:true,spin:0}));
 const apple=s.pile[0],peach=s.pile[3];
 s.held=2;N.gardenAim(s,mirror(401));N.action(s,'fire');advance(s,240);
 assert(dir*(apple.x-mirror(96))>10&&dir*(peach.x-mirror(302))>10);
 const positions=s.pile.map(f=>[f.x,f.y,f.angle]);advance(s,120);
 assert.deepEqual(s.pile.map(f=>[f.x,f.y,f.angle]),positions);
}
console.log('PASS mirrored stack pressure and stable base');
