/* Node-only racing regression: works without a browser or external assets. */
const assert=require('node:assert/strict');
const C=require('../public/race-core');
const visual=require('../public/race-visuals')({},C);
assert.equal(C.models.length,22);
assert.equal(visual.specs.length,C.models.length);
assert.equal(new Set(visual.specs.map(s=>JSON.stringify(s.body))).size,20);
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
console.log('PASS: 20 unique chassis profiles, 22 vehicle options, road and plaza clearance, shared vehicle physics');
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
assert.deepEqual(C.models.map(m=>m.name),['T3','S9','E9','A86','F7T','C7','G32','WX','G34','NX','P93','F7C','PT','M3','R8','GT40','G63','BUS','PT 배추','PT 군용','TSLC','TSLR']);
const sports=C.models.filter(m=>m.kind!=='truck'&&!['BUS','G63','TSLC'].includes(m.name));
assert(Math.max(...sports.map(m=>m.power))-Math.min(...sports.map(m=>m.power))<.11);
assert(C.models.every(m=>m.maxKmh===(m.kind==='truck'||m.kind==='bus'?120:160)));
assert.equal(C.models[17].maxKmh,120);assert(C.models[17].power<.7);
assert.deepEqual(C.rentalGroups.find(g=>g[0]===12),[12,18,19]);
for(const i of [12,18,19]){const m=C.models[i];assert.equal(m.kind,'truck');assert.equal(m.maxKmh,120);for(const k of ['power','grip','engine','l','w','h'])assert.equal(m[k],C.models[12][k]);assert.equal(visual.specs[i].body,visual.specs[12].body)}
assert.deepEqual(C.npcModels,Array.from({length:17},(_,i)=>i));
assert.deepEqual([...new Set(C.models.map(m=>m.engine))].sort(),['diesel','electric','large','medium','small']);
assert(C.engineVoices.small.pitch>C.engineVoices.medium.pitch&&C.engineVoices.medium.pitch>C.engineVoices.large.pitch);
for(const i of [12,17,18,19])assert.equal(C.models[i].engine,'diesel');
assert.equal(visual.specs[16].face,'suv');assert.equal(C.defaultWheel(16),'#181b20');assert.deepEqual(C.rentalGroups.at(-1),[20,21]);assert.equal(visual.specs[20].face,'cyber');assert.equal(visual.specs[21].face,'electricSport');
for(const lot of C.lots){assert.equal(C.meetNear(C.meetup(lot).x,C.meetup(lot).z),lot);for(const mode of C.battleModes(lot)){const c=C.courseBy(mode.id);assert.equal(c.lots[mode.reverse?1:0],lot)}}
assert.equal(C.vehicle(7,'#aabbcc',{x:0,y:0,z:0},'#112233').wheelColor,'#112233');
console.log('PASS: both summit courses in both directions, technical city route, unchanged battle modes, balanced vehicle stats and battle origins');

assert.equal(C.courseBy(0).landmark,'N타워');assert.equal(C.courseBy(1).landmark,'팔각정');
const road=C.courseBy(0),rp=C.point(road,150),edge=C.roadHalf(0)-1.16;const hit=C.vehicle(0,C.models[0].color,{x:rp.x+Math.cos(rp.yaw)*edge,y:rp.y,z:rp.z-Math.sin(rp.yaw)*edge,yaw:rp.yaw+Math.PI/2});hit.vx=Math.sin(hit.yaw)*16;hit.vz=Math.cos(hit.yaw)*16;C.step(hit,{gas:1,steer:0,brake:false},.033);assert(hit.impact>2,'Road impact strength not reported');console.log('PASS: landmark labels and road impact strength');

// Two original climbs have different layouts and hairpin spacing, with
// fewer turns and continuous connection to the shared parking lot.
const west=C.courseBy(0),east=C.courseBy(1);
assert(west.len>1250&&west.len<1700&&east.len>1250&&east.len<1750);
assert(west.points.length<40&&east.points.length<40);
for(const z of [-80,-103,-426,-449])assert(C.nearCourse(-350,z,west).d<3,'West separated hairpin missing');
for(const z of [-250,-267,-284,-301])assert(C.nearCourse(325,z,east).d<1,'East compact turn series missing');
assert(!C.surface(-347,-91.5,1.07).valid);
assert(!C.surface(310,-258.5,1.07).valid);
let delta=0;for(let i=0;i<=40;i++){const a=C.point(west,west.len*i/40),b=C.point(east,east.len*i/40);delta+=Math.hypot(a.x+b.x,a.z-b.z)}assert(delta/41>22,'Climbs must not be near-mirrors');
// Check all sampled courses for accidental close parallel segments outside lots.
for(const c of C.courses.slice(0,2))for(const p of c.samples.filter((_,i)=>i%5===0)){
 if(C.lotAt(p.x,p.z,-15))continue;
 for(const r of C.courses)for(const q of r.samples.filter((_,i)=>i%5===0)){
  if(C.lotAt(q.x,q.z,-15)||(r===c&&Math.abs(p.s-q.s)<34))continue;
  assert(Math.hypot(p.x-q.x,p.z-q.z)>13,'Road intersection or overlapping lanes');
 }
}
// Full throttle now improves the first few metres, but keeps the original gradual rolling acceleration.
const launch=C.vehicle(0,C.models[0].color,{x:-83,z:421,y:4,yaw:Math.PI/2});let time=0;
while(launch.speed<100/3.6&&time<8){C.step(launch,{gas:1,steer:0,brake:false},.02);time+=.02}
assert(time>3.5&&time<6.5,'Incorrect 0-100 time '+time);
assert.equal(C.MAX_SPEED,160/3.6);
console.log('PASS: distinct original ridge routes, fewer hairpins, no overlapping lanes; 0-100 '+time.toFixed(2)+'s');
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
console.log('PASS: city S and rendered shoulder clearance');

// Original steering response and drift, a targeted boost at launch, one BUS color group.
assert.equal(C.models.filter(m=>m.kind==='bus').length,1);
assert.equal(C.busColors.length,4);assert.equal(new Set(C.busColors).size,4);assert(C.busColors.every(C.validColor));
assert.equal(C.models[17].color,'#287dd2');assert.equal(C.busColors[0],'#287dd2');
const driveStart={x:0,y:4,z:200,yaw:0},testTurn=C.vehicle(3,'#fffaaa',driveStart);
testTurn.vz=12;
for(let i=0;i<15;i++)C.step(testTurn,{steer:1,gas:0,brake:false},.02);
assert(Math.abs(Math.abs(testTurn.yaw)*180/Math.PI-27.53)<.10,'Steering follows reduced world travel at mid speed');
for(const gas of [1,-1]){
 const launch=C.vehicle(3,'#fffaaa',driveStart);
 for(let i=0;i<25;i++)C.step(launch,{steer:0,gas,brake:false},.02);
 assert(Math.abs(launch.z-driveStart.z)>(gas>0?1.10:1.05),'Responsive low speed '+gas);
}
const driftCar=C.vehicle(3,'#fffaaa',driveStart);driftCar.vz=16;
for(let i=0;i<20;i++)C.step(driftCar,{steer:1,gas:1,brake:true},.02);
assert(driftCar.slip>8&&driftCar.slip<10,'original unreduced lateral drift');
for(let i=0;i<15;i++)C.step(driftCar,{steer:0,gas:1,brake:false},.02);
assert(driftCar.slip<.5&&driftCar.speed>10);
const busIndex=C.models.findIndex(m=>m.kind==='bus');
for(const color of C.busColors)assert.equal(C.vehicle(busIndex,color,driveStart).color,color);
for(const m of C.models){
 const v=C.vehicle(C.models.indexOf(m),m.color,driveStart);
 v.vz=100;
 C.step(v,{steer:0,gas:1,brake:false},.02);assert(v.speed<=m.maxKmh/3.6+1e-8,'Top speed '+m.name);
 const rev=C.vehicle(C.models.indexOf(m),m.color,driveStart);rev.vz=-18;
 C.step(rev,{steer:0,gas:-1,brake:false},.02);assert(rev.speed<=(m.kind==='bus'?5.5:9)+1e-8);
}
console.log('PASS: BUS cap and blue default, original steering/drift, low speed forward/reverse boost, five engine voices');

// Moving-world scale softens perceived speed above crawl without reducing the
// speedometer, model maximum or forward/reverse launch.
assert.equal(C.travelScale(0),1);assert.equal(C.travelScale(20/3.6),1);
assert.equal(C.travelScale(160/3.6),.8);
const fast=C.vehicle(0,C.models[0].color,driveStart);fast.vz=30;
const oldZ=fast.z;C.step(fast,{gas:1,steer:0,brake:false},.02);
assert(Math.abs((fast.z-oldZ)-fast.speed*.02*.8)<1e-8);
assert(fast.speed>30);
// Every chassis, including the slower bus, responds quickly off the line. No cap changes.
for(let i=0;i<C.models.length;i++){
 const v=C.vehicle(i,C.models[i].color,{x:-83,z:421,y:4,yaw:Math.PI/2});let t=0,t10=0,t20=0;
 while(t<1){C.step(v,{gas:1,steer:0,brake:false},.02);t+=.02;if(!t10&&v.speed>=10/3.6)t10=t;if(!t20&&v.speed>=20/3.6)t20=t;}
 assert(t10>0&&t10<=.34&&t20>0&&t20<=.85,'Slow launch: '+C.models[i].name+' '+t10+' '+t20);
}
console.log('PASS: 22 vehicle options reach 10 km/h in 0.34s and 20 km/h in 0.85s or less');
