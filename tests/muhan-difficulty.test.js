const assert=require('node:assert/strict');
const C=require('../public/arcade-core');
for(const [difficulty,lives] of [['easy',10],['normal',3],['invalid',3]]){
 const s=C.create('muhan',123,1,undefined,{difficulty});
 assert.equal(s.lives,lives);assert.equal(s.hp,100);
 for(let i=1;i<=lives;i++){
  s.hurt=0;s.superKick=false;s.hp=1;s.knives=[{x:s.px,y:430,lane:430,vx:0,damage:15}];
  C.update(s,.001,{});
  assert.equal(s.lives,lives-i);assert.equal(s.over,i===lives);
  if(!s.over)assert.equal(s.hp,100);
 }
}
assert.equal(C.create('muhan',123).lives,3);
assert.equal(C.create('blocks',123,1,undefined,{difficulty:'easy'}).lives,3);
console.log('Muhan Easy 10 / Normal 3, all lives consumed correctly, default Normal and other games unchanged');
