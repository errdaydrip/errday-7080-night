'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('node:fs').readFileSync(require.resolve('../public/world.js'),'utf8');
const noop=()=>{},prop=()=>({rotation:{set:noop}});
let now=0;
const ctx={window:{},makeChibi:c=>c,animateChibi:noop,makeItem:prop,makeCup:prop,
 disposeObj:o=>o.parent=null,performance:{now:()=>now},spiralEyes:noop,RED_FACE:{}};
vm.runInNewContext(src.slice(src.indexOf('window.makeHuman=async'),src.indexOf('function makeRollerSkate(')),ctx);
async function check(type){
 const arms=[-1,1].map(s=>({rotation:{x:0,z:0},children:[{rotation:{z:s*.55},add(o){o.parent=this;}}]}));
 const c={arms,head:{rotation:{x:0}},M:{blush:{color:{set:noop}}},faceM:{color:{copy:()=>({lerp:noop})}}};
 const h=await ctx.window.makeHuman({object3D:{add:noop}},c);
 const [right,left]=arms.map(a=>a.children[0]);
 h.carry('beer');assert.equal(h.held.parent,right);
 h.drink(type);now+=900;h.mixer.update(.016);
 const pour=type==='pour';
 assert.equal(h.cup.parent,pour?left:right);
 assert.equal(h.held.parent,pour?right:left);
 assert(arms[+pour].rotation.x<-1);
 assert.equal(arms[+!pour].rotation.x,0);
 if(!pour)assert(arms[0].rotation.z+right.rotation.z>0);
 now+=1200;h.mixer.update(.016);
 assert.equal(h.cup,null);assert.equal(h.held.parent,right);
}
(async()=>{for(const type of ['eat','ramen','cider','cola','soju','beer','whiskey','rock','cocktail','pour'])await check(type);})();
