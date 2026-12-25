'use strict';
const N=require('../public/arcade-new'),A=require('../public/arcade'),assert=require('node:assert/strict');
assert.equal(A.machines.find(m=>m.id==='AC-R6').game,'gems');
assert.equal(A.machines.find(m=>m.id==='AC-R5').game,'jump');
assert.equal(A.machines.filter(m=>m.game==='ddr').length,1);
let seed=13,chains=0,lines=0;
const random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
function settle(s){
 for(let i=0;i<1000&&!s.over&&s.phase!=='idle';i++){
  N.update(s,.03);
  if(s.phase==='clear'&&s.lines.length)lines++;
 }
 assert(s.over||s.phase==='idle');
 assert(!N.gemRuns(s.board).length);
}
for(let k=0;k<50;k++){
 const s={kind:'gems',score:0,t:0,random};N.init(s);
 assert.equal(N.gemRuns(s.board).length,0);
 for(let n=30;n>0;n--){
  assert(s.hint&&!s.over);assert.equal(s.moves,n);
  const [a,b]=s.hint;N.gemPick(s,a);N.gemPick(s,b);
  const score=s.score;settle(s);
  assert(s.score>=score+150);assert.equal(s.moves,n-1);
  if(s.chain>1)chains++;
 }
 assert(s.over);
}
assert(chains&&lines);
const s={kind:'gems',score:0,t:0,random};N.init(s);
s.board=Array.from({length:64},(_,i)=>(i%8+(i>>3))%6);
const before=s.board.slice();
N.gemPick(s,0);N.gemPick(s,1);settle(s);
assert.equal(s.moves,30);assert.deepEqual(s.board,before);
console.log('PASS 50 rounds, 1500 moves, chains:',chains);
