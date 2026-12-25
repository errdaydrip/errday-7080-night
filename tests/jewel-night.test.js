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
function fresh(){
 const s={kind:'gems',score:0,t:0,random};N.init(s);return s;
}
const base=()=>Array.from({length:64},(_,i)=>(i%8+(i>>3))%6);
const square=fresh();
square.board=base();
for(const i of [0,1,8,10])square.board[i]=5;
assert.equal(N.gemRuns(square.board).length,0);
square.seconds=.05;N.gemPick(square,9);N.gemPick(square,10);N.update(square,.14);
assert.equal(square.seconds,0);assert.equal(square.phase,'clear');
assert.equal(square.score,200);assert.equal(square.cleared,4);
assert.equal(square.lines.length,0);assert.equal(square.gemSound,'square');
settle(square);assert(square.over);
const edge=base();for(const i of [7,8,15,16])edge[i]=5;
assert.equal(N.gemRuns(edge).length,0);
const idle=fresh();N.update(idle,89.99);assert(!idle.over);
N.update(idle,.01);assert(idle.over);N.gemPick(idle,3);assert.equal(idle.selected,-1);
const invalid=fresh();invalid.board=base();invalid.seconds=.05;
N.gemPick(invalid,0);N.gemPick(invalid,1);settle(invalid);
assert(invalid.over);assert.deepEqual(invalid.board,base());assert.equal(invalid.score,0);
let swaps=0;
for(let k=0;k<25;k++){
 const s=fresh();
 assert.equal(N.gemRuns(s.board).length,0);
 let n=0;
 while(!s.over){
  assert(s.hint&&s.seconds>0);
  const [a,b]=s.hint;N.gemPick(s,a);N.gemPick(s,b);
  const score=s.score;settle(s);
  assert(s.score>=score+150);
  if(s.chain>1)chains++;
  n++;assert(n<200);
 }
 assert(n>30);assert(s.t>=89.99);swaps+=n;
}
assert(chains&&lines);
console.log('PASS 25 timed rounds',swaps,'swaps',chains,'cascades');
