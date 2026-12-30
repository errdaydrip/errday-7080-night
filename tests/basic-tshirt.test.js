'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const LOOKS=require('../public/looks'),ROLLER=require('../public/roller');
const read=path=>fs.readFileSync(require.resolve('../'+path),'utf8');
const app=read('public/app.js'),server=read('server.js'),world=read('public/world.js');
assert.deepEqual(LOOKS.BASIC_VARIANTS,[1,2,4,0]);
for(const invalid of [undefined,null,3,'2',{},-1,5])assert.equal(LOOKS.resolve({style:'basic',basicVariant:invalid}).basicVariant,1);
const serverLook=vm.runInNewContext(server.slice(server.indexOf('const look=p=>'),server.indexOf('const look=p=>')+server.slice(server.indexOf('const look=p=>')).indexOf(';};')+3)+';look',{LOOKS,ROLLER,HEX:LOOKS.HEX});
for(const gender of ['m','f']){
 const me={gender,style:'suit',basicVariant:0,top:'#39394c',bottom:'#39394c',hair:gender==='f'?'f2':'m2',face:2};
 const ui={LOOKS,me};let resets=0;
 vm.runInNewContext(app.slice(app.indexOf('function selectOutfitStyle'),app.indexOf('// 미리보기')),ui);
 const reset=()=>{resets++;[me.top,me.bottom]=LOOKS.DEF[gender][me.style];};
 const click=style=>ui.selectOutfitStyle(style,reset);
 click('basic');assert.equal(me.basicVariant,1);assert.equal(resets,1);
 Object.assign(me,{top:'#2f9e44',bottom:'#ffd400'});
 for(const variant of [2,4,0,1,2,4,0]){
  click('basic');assert.equal(me.basicVariant,variant);assert.equal(resets,1);
  const saved=JSON.parse(JSON.stringify(me)),network=serverLook(saved);
  assert.equal(network.basicVariant,variant);
  assert.equal(LOOKS.resolve(network).basicVariant,variant);
  assert.equal(network.style,'basic');assert.equal(network.gender,gender);
  assert.equal(network.top,'#2f9e44');assert.equal(network.bottom,'#ffd400');
  assert.equal(network.hair,me.hair);assert.equal(network.face,2);
 }
 click('hanbok');assert.equal(resets,2);
 assert.deepEqual([me.top,me.bottom],LOOKS.DEF[gender].hanbok);
 click('basic');assert.equal(me.basicVariant,1);assert.equal(resets,3);
}
let builds=0;
const p={id:'remote',nick:'원격',style:'basic',gender:'m',top:'#f5f5f5',bottom:'#2f7bff'};
const receiver={myId:'self',others:{remote:{el:{},target:{},key:null}},GLGuard:{finite3:()=>false},buildAvatar:()=>builds++,applySeatPose(){}};
vm.runInNewContext(app.slice(app.indexOf('function upsertOther('),app.indexOf('function applySeatPose(')),receiver);
for(const variant of [1,2,4,0,1]){receiver.upsertOther({...p,basicVariant:variant});receiver.upsertOther({...p,basicVariant:variant});}
assert.equal(builds,5);
assert.match(world,/modern\?modernTee\(col,basicVariant,'body'\):streetKnit\(col\)/);
assert.match(world,/modern\?streetShape\(boxy\?'teeBoxy':'teeFitted',true\):streetShape\('body'\)/);
console.log('PASS basic tab sequence, colour preservation, saved look, server validation, remote avatar rebuild and legacy geometry');
