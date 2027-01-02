/* Node-only racing regression: works without a browser or external assets. */
const assert=require('node:assert/strict');
const C=require('../public/race-core');
const visual=require('../public/race-visuals')({},C);
assert.equal(C.models.length,17);
assert.equal(visual.specs.length,C.models.length);
assert.equal(new Set(visual.specs.map(s=>JSON.stringify(s.body))).size,17);
for(const spec of visual.specs){
 assert.equal(spec.body[0][0],-.5);assert.equal(spec.body.at(-1)[0],.5);
 assert(spec.ax[0]<0&&spec.ax[1]>0);assert(spec.cab[0]<spec.cab[1]&&spec.cab[1]<spec.cab[2]&&spec.cab[2]<spec.cab[3]);
}
for(const course of C.courses){
 for(let s=0;s<=course.len;s+=5){
  const p=C.point(course,s),h=C.terrainHeight(p.x,p.z);
  assert(Number.isFinite(h));assert(h<=p.y+.08,'Terrain covers road: '+course.name+' '+s);
 }
}
for(const lot of [...C.lots,...C.stops]){
 for(let x=-lot.w/2+1;x<lot.w/2;x+=4)for(let z=-lot.h/2+1;z<lot.h/2;z+=4)assert(C.terrainHeight(lot.x+x,lot.z+z)<lot.y,'Terrain covers plaza');
}
for(let i=0;i<C.models.length;i++){
 const d=C.models[i],p=C.point(C.courses[0],100),v=C.vehicle(i,d.color,p);
 for(let j=0;j<40;j++)C.step(v,{gas:1,steer:0,brake:false},.025);
 assert(v.speed>2&&Number.isFinite(v.x)&&Number.isFinite(v.z)&&C.surface(v.x,v.z).valid,'Vehicle physics '+d.name);
}
console.log('PASS: 17 unique vehicle profiles, road and plaza clearance, shared vehicle physics');
assert.deepEqual(C.courses.map(c=>c.lots.map(l=>l.id)),[[0,1],[0,2],[1,2],[0,0]]);
assert.equal(C.lots.length,3);
assert(C.courseBy(2).samples.every(p=>!C.lotAt(p.x,p.z)||C.lotAt(p.x,p.z).top));
for(const id of [0,1,2,3]){
 const c=C.courseBy(id);
 for(let i=0;i<c.samples.length;i++){const p=c.samples[i];assert(C.surface(p.x,p.z).valid,'Composite race leaves drivable road at '+p.s);if(i){const q=c.samples[i-1];assert(Math.hypot(p.x-q.x,p.z-q.z)<4,'Disconnected path')}}
 for(const reverse of [false,true]){
  let prev=0;for(let dist=0;dist<c.len;dist+=4){const p=C.directed(c,dist,reverse);prev=C.raceProgress(p,c,reverse,prev)}
  assert(prev>c.len-22,'Race progression failed: '+id+' '+reverse+' '+prev)
 }
}
assert.deepEqual(C.models.map(m=>m.name),['T3','S9','E9','A86','F7T','C7','G32','WX','G34','NX','P93','F7C','PT','M3','R8','GT40','G63']);
assert(Math.max(...C.models.map(m=>m.power))-Math.min(...C.models.map(m=>m.power))<.04);
for(const lot of C.lots){assert.equal(C.meetNear(C.meetup(lot).x,C.meetup(lot).z),lot);for(const mode of C.battleModes(lot)){const c=C.courseBy(mode.id);assert.equal(c.lots[mode.reverse?1:0],lot)}}
assert.equal(C.vehicle(7,'#aabbcc',{x:0,y:0,z:0},'#112233').wheelColor,'#112233');
console.log('PASS: both summit courses in both directions, technical city route, no shortcut, equal vehicle stats and battle origins');

assert.equal(C.courseBy(0).landmark,'N타워');assert.equal(C.courseBy(1).landmark,'팔각정');
const road=C.courseBy(0),rp=C.point(road,150),edge=C.roadHalf(0)-1.16;const hit=C.vehicle(0,C.models[0].color,{x:rp.x+Math.cos(rp.yaw)*edge,y:rp.y,z:rp.z-Math.sin(rp.yaw)*edge,yaw:rp.yaw+Math.PI/2});hit.vx=Math.sin(hit.yaw)*16;hit.vz=Math.cos(hit.yaw)*16;C.step(hit,{gas:1,steer:0,brake:false},.033);assert(hit.impact>2,'Road impact strength not reported');console.log('PASS: landmark labels and road impact strength');

// New switchbacks are tangent, close parallel straights with a non-drivable median.
for(const id of [0,1]){
 const c=C.courseBy(id),k=id?1:-1;
 for(const z of [-60,-232,-414]){
  for(const offset of [15,30,45,60,75]){
   const n=C.nearCourse(k*324,z-offset,c);assert(n.d<.15,'Missing straight at '+z+':'+offset);
  }
  const between=C.surface(k*324,z-22.5,1.07);assert(!between.valid,'No shortcut through median');
 }
}
// The double-U S at the city hall is continuous and remains outside the plaza.
const city=C.courseBy(3);
for(const z of [421,443,465])assert(C.nearCourse(10,z,city).d<.15,'City S hairpin missing');
assert(!C.surface(10,432,1.07).valid);
assert(C.surface(10,428.5,.22).valid,'Pedestrian sidewalk should be accessible');
// Verify the same rendered terrain mesh interpolation as the browser.
const cached=new Map(),vertex=(x,z)=>{const k=x+','+z;if(!cached.has(k))cached.set(k,C.terrainHeight(x,z));return cached.get(k)};
function meshHeight(x,z){const a=Math.floor((x+536)/4)*4-536,b=Math.floor((z+840)/4)*4-840,u=(x-a)/4,v=(z-b)/4;
 return u+v<1?vertex(a,b)*(1-u-v)+vertex(a+4,b)*u+vertex(a,b+4)*v:vertex(a+4,b+4)*(u+v-1)+vertex(a+4,b)*(1-v)+vertex(a,b+4)*(1-u);}
for(const c of C.courses.slice(0,2))for(const p of c.samples.filter((_,i)=>i%3===0))for(const o of [-5.2,-4.4,0,4.4,5.2])assert(meshHeight(p.x+Math.cos(p.yaw)*o,p.z-Math.sin(p.yaw)*o)<p.y+.025,'Terrain intersects tight road shoulder');
console.log('PASS: tangent switchbacks, 15m center spacing, city S and rendered shoulder clearance');
