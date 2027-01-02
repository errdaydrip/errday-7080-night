'use strict';
// Run the actual scene-budget and UI update code with inert renderer stand-ins.
// No WebGL/browser dependencies. This catches conflicting visibility controllers.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../public/race-core');
class Vec{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}
const T={Vector3:Vec,Ray:class{}};
let pixelRatio=2,resizes=0;
const renderer={getPixelRatio:()=>pixelRatio,setPixelRatio:v=>{pixelRatio=v},setSize:()=>resizes++};
const scene={renderer,canvas:{clientWidth:390,clientHeight:844}};
const context={window:{THREE:T,RaceCore:C,RaceVisuals:{}},scene,performance:{now:()=>0},matchMedia:()=>({matches:true})};
const source=fs.readFileSync(path.join(__dirname,'../public/race-world.js'),'utf8').replace(' window.Racing={',' window.__test={setup(clusters,lamps){root={children:clusters};foliageRegions.push(...clusters);pools.push(...lamps);HUD={querySelector:()=>null};night=true;old={pixelRatio:2}},update(p,t){worldBudget(p,t);ui(p,t)},fixedRaceScale};\n window.Racing={');
vm.runInNewContext(source,context);
const test=context.window.__test;
const clusters=Array.from({length:30},(_,k)=>({visible:true,castShadow:false,userData:{region:{x:k*50,z:k*40}},geometry:{type:'DodecahedronGeometry'},boundingSphere:{center:{x:k*50,z:k*40},radius:50}})),lamps=[{visible:true,position:{x:900,z:-600}}];
test.setup(clusters,lamps);test.fixedRaceScale();
assert.equal(pixelRatio,1);assert.equal(resizes,1);
for(let n=0;n<180;n++){const c=C.courses[Math.floor(n/60)%3],p=C.point(c,c.len*(n%60)/60);test.update(new Vec(p.x+C.OFFSET,p.y,p.z),10000+n*110);
 assert(clusters.every(m=>m.visible&&!m.castShadow),'Static scenery changed visibility or shadow state during motion');
 assert(lamps.every(l=>l.visible),'Distant night lighting blinked');
 assert.equal(resizes,1,'Renderer resized during driving');
}
console.log('PASS: stable scenery and night lights through 180 UI/scene updates, fixed render scale');
