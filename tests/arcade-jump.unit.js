// 얼데이 런(jump): 핀볼 옆 자리, 시작, 점프, 코인 점수, 목숨 3개 후 게임 오버
const assert=require('assert'),A=require('../public/arcade'),C=require('../public/arcade-core');
assert.strictEqual(A.machines.find(m=>m.id==='AC-R5').game,'jump','pinball neighbour is jump');
assert.strictEqual(A.machines.find(m=>m.id==='AC-R4').game,'pinball');
assert.strictEqual(A.machines.find(m=>m.id==='AC-L5').game,'rhythm','left rhythm unchanged');
assert.strictEqual(A.GAMES.jump.name,'얼데이 런');
const s=C.create('jump',5);assert.strictEqual(s.lives,3);
for(let i=0;i<30;i++)C.update(s,.016,{});const y0=s.jy;C.action(s,'jump');let top=y0;for(let i=0;i<20;i++){C.update(s,.016,{});top=Math.min(top,s.jy);}assert(top<y0-.1,'jump rises');
let scored=false;for(let i=0;i<400;i++){C.update(s,.016,{});if(s.got>0){scored=true;break;}}assert(scored&&s.score>0,'coins give score');
for(let i=0;i<60*120&&!s.over;i++)C.update(s,.016,{});assert(s.over&&s.lives===0,'no jump -> game over after 3 hits');
const v=C.create('jump',9);for(let i=0;i<60*5;i++)C.update(v,.016,{jump:i%50<2});const v1=v.speed;for(let i=0;i<60*40;i++){if(i%40===0)C.action(v,'jump');C.update(v,.016,{});}assert(v.speed>v1,'speed ramps up');
console.log('arcade-jump OK');
