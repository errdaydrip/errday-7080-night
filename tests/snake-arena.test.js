'use strict';
const assert=require('node:assert/strict'),N=require('../public/arcade-new');
function fresh(){
 let seed=11;
 const s={kind:'snake',t:0,score:0,event:0,random:()=>((seed=1664525*seed+1013904223>>>0)/4294967296)};
 N.init(s);return s;
}
const s=fresh();
assert.equal(s.worms.length,13);
for(let i=0;i<60;i++)N.update(s,1/60);
assert(s.score>=40&&s.me.mass>=20);
N.update(s,.03,{heading:1,boost:true});assert(s.me.angle>0&&s.me.energy<1);
const energy=s.me.energy;N.update(s,.03);assert(s.me.energy>energy);
s.foods.push({x:s.me.x,y:s.me.y,value:5});N.update(s,.01);assert.equal(s.me.energy,1);
for(const reverse of [false,true]){
 const g=fresh(),[a,b]=reverse?[g.me,g.worms[1]]:[g.worms[1],g.me];
 a.shield=b.shield=0;a.think=b.think=1;
 a.x=b.body[10].x;a.y=b.body[10].y;
 N.update(g,.001);
 if(reverse)assert(!g.over&&g.crashes===1&&g.me.mass===16); // 타이머 방식: 부딪혀도 다시 출발
 else{assert(!g.over&&g.kills===1&&g.score>=250&&a.dead>0);
 for(let i=0;i<160;i++)N.update(g,1/60);
 assert.notEqual(g.worms[1],a);}
}
const g=fresh();g.me.x=N.SN-10;N.update(g,.02);assert(!g.over&&g.crashes===1); // 경계선도 다시 출발
console.log('PASS arena');
const power=fresh();
power.items=[{x:900,y:900,type:'magnet'},{x:900,y:900,type:'turbo'}];
const food={x:900,y:1000,value:1};power.foods.push(food);
power.me.energy=0;power.me.tired=true;
N.update(power,.02);
assert(power.me.boost&&power.me.energy===1&&power.turbo===5&&power.magnet===8);
assert(food.y<1000);
power.magnet=power.turbo=.01;
N.update(power,.02);assert(!power.me.boost&&!power.magnet&&!power.turbo);
