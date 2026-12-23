// 두더지·터보 레이서·갤럭시 슈터 난이도 + 갤럭시 슈터 자동 발사 확인
const assert=require('assert'),C=require('../public/arcade-core');
// shooter auto fire without any input
{const s=C.create('shooter',3);for(let i=0;i<60;i++)C.update(s,.05,{});assert(s.bullets.length>=8||s.score>0,'auto fire produces missiles: '+s.bullets.length);assert(s.aliens.length===32,'4 rows of aliens');}
// shooter still moves with keys
{const s=C.create('shooter',3);for(let i=0;i<10;i++)C.update(s,.05,{left:true});assert(s.x<.5,'shooter moves left');}
// mole: level1 pops more moles, shorter exposure
{const s=C.create('mole',5,1);let pops=0,prev=s.holes.filter(Boolean).length,maxUp=0,expo=0;const seen=new Map();
 for(let i=0;i<400&&!s.over;i++){C.update(s,.05,{});const up=s.holes.filter(Boolean).length;maxUp=Math.max(maxUp,up);}
 // count spawned via simulation of pop events: exposure of first mole
 const m=C.create('mole',5,1);for(let i=0;i<10&&!m.holes.some(Boolean);i++)C.update(m,.05,{});const h=m.holes.find(Boolean);assert(h.until-h.from<.95,'mole exposure shorter: '+(h.until-h.from));
 assert(maxUp===1,'level 1 moles come one at a time');}
assert.strictEqual(C.create('mole',1,1).goal,13);
assert(C.create('racer',1,1).roadSpeed>.36,'racer faster');
for(const k of ['mole','racer','shooter']){const s=C.create(k,9,1);for(let i=0;i<3000&&!s.over;i++)C.update(s,.016,{left:i%80<40,right:i%80>=40});assert(Number.isFinite(s.score));}
console.log('arcade-hard: shooter autofire, mole/racer harder OK');
