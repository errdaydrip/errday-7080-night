'use strict';
const assert=require('node:assert/strict'),C=require('../public/race-core'),attach=require('../race-server');
const lot=C.lots[0], car={...C.parking(lot,0),model:3};
assert.equal(C.courses.length,4);assert.equal(C.roads.length,5);
assert.deepEqual(C.roads.map(v=>v.id),[0,1,2,3,4]);
const shortcut=C.roads[4];assert(shortcut.shortcut&&shortcut.len>380&&shortcut.len<520);
assert.equal(C.destination(shortcut,false),'주차장');
assert(C.battleModes(lot).every(m=>m.id!==4));
for(const p of shortcut.samples){const q=C.surface(p.x,p.z,1.07);assert(q.valid);assert(Math.abs(q.y-p.y)<.12);assert(C.terrainHeight(p.x,p.z)<p.y);}
for(const j of C.junctions){const road=C.courseBy(j.road);assert(C.nearCourse(j.x,j.z,road).d<.01);assert(C.nearCourse(j.x,j.z,shortcut).d<.01);assert(C.surface(j.x,j.z,1.07).valid);}
// The widening is a visible rounded apron and not an invisible collision wall.
for(const c of C.roads){
 for(const end of [0,c.len]){const p=C.point(c,end);assert(p.join);if(!c.shortcut)assert(p.flare>=4.5);else assert(c.samples.some(q=>Math.abs(q.s-end)<11&&q.flare>3.2));}
 const middle=C.point(c,c.len*.5);if(!middle.join)assert.equal(middle.flare,0);
}
for(const j of C.junctions){
 const main=C.courseBy(j.road),branch=C.roads[4],upper=j===C.junctions[0];
 const b=C.point(branch,upper?13:branch.len-13);
 for(const dir of [-1,1]){
  const a=C.point(main,j.s+dir*13);
  for(let t=0;t<=1;t+=.025){const u=1-t,x=u*u*a.x+2*u*t*j.x+t*t*b.x,z=u*u*a.z+2*u*t*j.z+t*t*b.z;assert(C.surface(x,z,1.07).valid,'Obstruction while turning at branch');}
 }
}
for(const c of C.roads){
 const p=c.samples.find(p=>p.flare>.8&&p.flare<2.2&&!C.lotAt(p.x,p.z));if(!p)continue;
 const edge=C.roadWidth(c,p),x=p.x+Math.cos(p.yaw)*(edge-.4),z=p.z-Math.sin(p.yaw)*(edge-.4);
 const v=C.vehicle(12,'#276bbf',{x,z,y:p.y,yaw:p.yaw+Math.PI/2});v.vx=Math.sin(v.yaw)*5;v.vz=Math.cos(v.yaw)*5;
 C.step(v,{gas:1,steer:0,brake:false},.025);assert.equal(v.impact,0,'False collision at rounded road mouth');
}
assert(!C.surface(-132,336,1.07).valid,'Removed local road must not remain drivable');
assert(!C.surface(68,316,1.07).valid,'Removed cross streets must not remain drivable');
const foot=C.walkSurface(lot.spawn.x,lot.spawn.z);assert(foot.valid&&foot.y>=lot.y+.10);
for(const l of C.lots)assert(Math.abs(C.walkSurface(l.lift.x,l.lift.z).y-l.y-.3-C.CABIN_FLOOR-.012)<1e-8);
for(let m=0;m<C.models.length;m++)for(const yaw of [0,.65,Math.PI,Math.PI/2]){
 const v={...car,model:m,yaw},cs=Math.cos(yaw),sn=Math.sin(yaw),d=C.models[m],test=(u,z)=>({x:v.x+cs*u+sn*z,z:v.z-sn*u+cs*z});
 for(const side of [-1,1]){
  const a=test(side*(d.w/2+1),0),b=test(side*(d.w/2+.1),0);
  assert(C.walkCarBlocked([v],a.x,a.z,b.x,b.z,car.y));
  const p=test(0,side*(d.l/2+1)),q=test(0,side*(d.l/2+.1));
  assert(C.walkCarBlocked([v],p.x,p.z,q.x,q.z,car.y),'Front and rear bumpers block pedestrians');
 }
 const q=test(d.w/2+.7,d.l/2+.7),a=test(d.w/2+.7,-d.l/2-.7);
 assert(!C.walkCarBlocked([v],a.x,a.z,q.x,q.z,car.y),'A pedestrian can pass along the side');
 const exit=C.dismount(v,[]);assert(exit&&C.carGap(v,exit.x,exit.z)>=.30);
}
const a={x:0,y:1.2,z:0},e={x:0,y:2,z:10},b={min:{x:-3,y:0,z:3},max:{x:3,y:6,z:6}};
assert(C.cameraDistance(a,e,[b])<3);assert(C.cameraDistance(a,e,[{min:{x:15,y:0,z:3},max:{x:17,y:6,z:6}}])>10);
let now=100000;const oldNow=Date.now,oldSet=global.setInterval;Date.now=()=>now;global.setInterval=()=>({unref(){}});
const sent=[],players={p:{nick:'p',seat:null,pos:[C.OFFSET+lot.shop.x,lot.y,lot.shop.z]}},h={},io={to(){return {emit(){}}}};
const server=attach({players,io,dirty:new Set(),emitVenue(){},notifyTransfer(){}});global.setInterval=oldSet;
const socket={id:'p',data:{},on(k,f){h[k]=f},emit(k,v){sent.push({k,v})}};server.connect(socket);
const call=(k,p)=>{let r;if(p===undefined)h[k](v=>r=v);else h[k](p,v=>r=v);return r};
try{
 for(const id of [18,19,17,20,21]){const rr=call('race:rent',{model:id,color:C.models[id].color});assert(rr.ok&&rr.car.model===id);assert(call('race:return').ok);}
 const rented=call('race:rent',{model:3,color:'#ffffff'});assert(rented.ok);const v=rented.car;
 const a={x:v.x+Math.sin(v.yaw)*(C.models[v.model].l/2+.9),z:v.z+Math.cos(v.yaw)*(C.models[v.model].l/2+.9)},b={x:v.x+Math.sin(v.yaw)*(C.models[v.model].l/2+.1),z:v.z+Math.cos(v.yaw)*(C.models[v.model].l/2+.1)};
 players.p.pos=[C.OFFSET+a.x,C.walkSurface(a.x,a.z).y,a.z];h['race:walk']({x:b.x,z:b.z,yaw:v.yaw});
 assert.equal(sent.at(-1).k,'race:position');assert.equal(players.p.pos[2],a.z);
 assert(call('race:board').ok);const off=call('race:off');assert(off.ok);assert(C.carGap(v,off.pos[0]-C.OFFSET,off.pos[2])>=.30);assert(off.pos[1]>v.y);
}finally{Date.now=oldNow}
console.log('PASS: four battle courses, new public downhill shortcut; removed village streets, visible walk surfaces, oriented vehicle footprints, safe server dismount and collision camera');
