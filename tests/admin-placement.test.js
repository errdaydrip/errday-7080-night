'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const css=fs.readFileSync(require.resolve('../public/style.css'),'utf8');
const code=src.slice(src.indexOf('(function adminToolPlacement(){'),src.indexOf('// Mobile movement recorder'));
const elements={};
function node(id){
 const classes=new Set();
 return elements[id]??={id,children:[],style:{},attributes:{},
 classList:{contains:k=>classes.has(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k),remove:k=>classes.delete(k)},
 setAttribute(k,v){this.attributes[k]=v;},
 get nextElementSibling(){return this.parent?.children[this.parent.children.indexOf(this)+1]||null;},
 appendChild(n){this.insertBefore(n,null)},
 insertBefore(n,before){
  if(n===before)return;
  if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);
  this.children.splice(before?this.children.indexOf(before):this.children.length,0,n);n.parent=this;
 }};
}
const body=node('body'),topbar=node('topbar'),hud=node('hud'),vol=node('vol'),rec=node('motionRec'),reset=node('arcadeScoreReset'),yt=node('ytToggle'),chat=node('chatToggle'),photo=node('photoModeBtn');
body.appendChild(hud);topbar.appendChild(vol);hud.appendChild(topbar);hud.appendChild(chat);hud.appendChild(photo);hud.appendChild(rec);hud.appendChild(reset);hud.appendChild(yt);
let listener;const media={matches:true,addEventListener:(event,f)=>{assert.equal(event,'change');listener=f;}};
const env={document:{body,activeElement:{blur(){}}},window:{RUN_HOLD:true},joined:true,rollerSelectOpen:false,joyId:1,joyX:1,joyY:1,$:node,matchMedia:q=>{assert(q.includes('pointer:fine'));return media;}};
vm.runInNewContext(code,env);
const ids=n=>n.children.map(n=>n.id);
assert.deepEqual(ids(topbar),['vol','photoModeBtn','arcadeScoreReset','motionRec']);
assert.deepEqual(ids(hud),['topbar','chatToggle','ytToggle']);
media.matches=false;listener();
assert.deepEqual(ids(topbar),['vol']);
assert.deepEqual(ids(hud),['topbar','chatToggle','photoModeBtn','motionRec','arcadeScoreReset','ytToggle']);
photo.onclick();
assert.equal(photo.parent,body);
assert(body.classList.contains('photoMode'));
assert(hud.inert);
assert.equal(photo.attributes['aria-pressed'],'true');
assert.equal(env.joyX,0);
assert.equal(env.window.RUN_HOLD,false);
media.matches=true;listener();
assert.equal(photo.parent,body);
photo.onclick();
assert(!body.classList.contains('photoMode'));
assert(!hud.inert);
assert.equal(photo.attributes['aria-pressed'],'false');
assert.deepEqual(ids(topbar),['vol','photoModeBtn','arcadeScoreReset','motionRec']);
assert.deepEqual(ids(hud),['topbar','chatToggle','ytToggle']);
env.window.ARCADE_PLAYING=true;photo.onclick();assert(!body.classList.contains('photoMode'));
assert.match(css,/body\.photoMode > :not\(a-scene,#photoModeBtn,#labelLayer,#ytWrap\.theater\)/);
assert.match(css,/body\.photoMode > #photoModeBtn\{top:auto;bottom:calc\(8px/);
assert.match(src,/chatOn&&mobileQ\.matches&&!document\.body\.classList\.contains\('photoMode'\)/);
console.log('PASS photo-only toggle, responsive placement, game scene and labels preserved, admin controls restored');
