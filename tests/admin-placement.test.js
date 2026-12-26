'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const code=src.slice(src.indexOf('(function adminToolPlacement(){'),src.indexOf('// Mobile movement recorder'));
const elements={};
function node(id){
 return elements[id]??={id,children:[],
 appendChild(n){this.insertBefore(n,null)},
 insertBefore(n,before){
  if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);
  this.children.splice(before?this.children.indexOf(before):this.children.length,0,n);n.parent=this;
 }};
}
const topbar=node('topbar'),hud=node('hud'),vol=node('vol'),rec=node('motionRec'),reset=node('arcadeScoreReset'),yt=node('ytToggle');
topbar.appendChild(vol);hud.appendChild(topbar);hud.appendChild(rec);hud.appendChild(reset);hud.appendChild(yt);
let listener;const media={matches:true,addEventListener:(event,f)=>{assert.equal(event,'change');listener=f;}};
vm.runInNewContext(code,{$:node,matchMedia:q=>{assert(q.includes('pointer:fine'));return media;}});
assert.deepEqual(topbar.children.map(n=>n.id),['vol','arcadeScoreReset','motionRec']);
assert.deepEqual(hud.children.map(n=>n.id),['topbar','ytToggle']);
media.matches=false;listener();
assert.deepEqual(topbar.children.map(n=>n.id),['vol']);
assert.deepEqual(hud.children.map(n=>n.id),['topbar','motionRec','arcadeScoreReset','ytToggle']);
media.matches=true;listener();assert.deepEqual(topbar.children.map(n=>n.id),['vol','arcadeScoreReset','motionRec']);
console.log('PASS same controls next to PC volume, mobile return and responsive change');
