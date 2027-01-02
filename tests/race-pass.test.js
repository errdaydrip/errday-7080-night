/* Node-only racing regression: works without a browser or external assets. */
const assert=require('node:assert/strict');
const C=require('../public/race-core');
const visual=require('../public/race-visuals')({},C);
assert.equal(C.models.length,13);
assert.equal(visual.specs.length,C.models.length);
assert.equal(new Set(visual.specs.map(s=>JSON.stringify(s.body))).size,13);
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
console.log('PASS: 13 unique vehicle profiles, road and plaza clearance, shared vehicle physics');
assert.deepEqual(C.courses.map(c=>c.id),[0,1,3,4,6,7],'Two independent approaches per mountain and two city roads');
assert.equal(C.surface(0,-680).valid,false,'There must not be a summit shortcut');
const cross=C.courseBy(2),town=C.courseBy(3);
assert.equal(cross.lots[0],C.lots[1]);assert.equal(cross.lots[1],C.lots[3]);
assert(cross.len>C.courses[0].len+C.courses[1].len+town.len);
const low=cross.samples.filter(p=>p.y<5&&p.z>175);
assert(low.some(p=>p.x< -195)&&low.some(p=>p.x>195),'Both foothill plazas must be visited');
for(const id of [2,8,4,5,6,7]){
 const c=C.courseBy(id);
 for(let i=0;i<c.samples.length;i++){const p=c.samples[i];assert(C.surface(p.x,p.z).valid,'Composite race leaves drivable road at '+p.s);if(i){const q=c.samples[i-1];assert(Math.hypot(p.x-q.x,p.z-q.z)<4,'Disconnected path')}}
 for(const reverse of [false,true]){
  let prev=0;for(let dist=0;dist<c.len;dist+=4){const p=C.directed(c,dist,reverse);prev=C.raceProgress(p,c,reverse,prev)}
  assert(prev>c.len-22,'Race progression failed: '+id+' '+reverse+' '+prev)
 }
}
assert.deepEqual(C.models.map(m=>m.name),['T3','S9','E9','A86','F7T','C7','G32','WX','G34','NX','P93','F7C','PT']);
assert(Math.max(...C.models.map(m=>m.power))-Math.min(...C.models.map(m=>m.power))<.04);
const alt=C.courseBy(8);assert(alt.samples.some(p=>p.x<-470)&&alt.samples.some(p=>p.x>470));assert(alt.samples.some(p=>p.y<5&&p.z>400));
assert.equal(C.surface(0,-680).valid,false);
for(const lot of C.lots){assert.equal(C.meetNear(C.meetup(lot).x,C.meetup(lot).z),lot);for(const mode of C.battleModes(lot)){const c=C.courseBy(mode.id);assert.equal(c.lots[mode.reverse?1:0],lot)}}
assert.equal(C.vehicle(7,'#aabbcc',{x:0,y:0,z:0},'#112233').wheelColor,'#112233');
console.log('PASS: both summit courses in both directions, technical city route, no shortcut, equal vehicle stats and battle origins');

assert.equal(C.courseBy(0).landmark,'N타워');assert.equal(C.courseBy(1).landmark,'팔각정');
const road=C.courseBy(0),rp=C.point(road,150),edge=C.HALF-1.16;const hit=C.vehicle(0,C.models[0].color,{x:rp.x+Math.cos(rp.yaw)*edge,y:rp.y,z:rp.z-Math.sin(rp.yaw)*edge,yaw:rp.yaw+Math.PI/2});hit.vx=Math.sin(hit.yaw)*16;hit.vz=Math.cos(hit.yaw)*16;C.step(hit,{gas:1,steer:0,brake:false},.033);assert(hit.impact>2,'Road impact strength not reported');console.log('PASS: landmark labels and road impact strength');
