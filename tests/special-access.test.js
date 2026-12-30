'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const looks=require('../public/looks'),source=fs.readFileSync(require.resolve('../npc'),'utf8');
for(const gender of ['m','f']){
 for(const [top] of looks.SPECIAL[gender]){
  const player=looks.resolve({gender,style:'special',top});
  assert.equal(player.style,'special');
  const randomLook=vm.runInNewContext(source.slice(source.indexOf(' function randomLook('),source.indexOf(' const open=z=>'))+';randomLook',{
   require:require('node:module').createRequire(require.resolve('../npc')),
   look:()=>player,pick:a=>a[0],SKINS:['','','','']
  });
  const npc=randomLook({id:'guest',gender});
  assert.equal(npc.style,'suit');
  assert.deepEqual([npc.top,npc.bottom],looks.DEF[gender].suit);
  assert.equal(player.style,'special');
 }
}
