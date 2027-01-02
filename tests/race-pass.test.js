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
assert.deepEqual(C.courses.map(c=>c.id),[0,1,3,4],'Only four physical roads; no summit connector');
assert.equal(C.surface(0,-680).valid,false,'There must not be a summit shortcut');
const cross=C.courseBy(2),town=C.courseBy(3);
assert.equal(cross.lots[0],C.lots[1]);assert.equal(cross.lots[1],C.lots[3]);
assert(cross.len>C.courses[0].len+C.courses[1].len+town.len);
const low=cross.samples.filter(p=>p.y<5&&p.z>175);
assert(low.some(p=>p.x< -195)&&low.some(p=>p.x>195),'Both foothill plazas must be visited');
for(const id of [2,5]){
 const c=C.courseBy(id);
 for(let i=0;i<c.samples.length;i++){const p=c.samples[i];assert(C.surface(p.x,p.z).valid,'Composite race leaves drivable road at '+p.s);if(i){const q=c.samples[i-1];assert(Math.hypot(p.x-q.x,p.z-q.z)<4,'Disconnected path')}}
 for(const reverse of [false,true]){
  let prev=0;for(let dist=0;dist<c.len;dist+=4){const p=C.directed(c,dist,reverse);prev=C.raceProgress(p,c,reverse,prev)}
  if(id===2||!reverse)assert(prev>c.len-22,'Race progression failed: '+id+' '+reverse+' '+prev)
 }
}
console.log('PASS: both summit approaches, continuous two-mountain route via town, no shortcuts');
