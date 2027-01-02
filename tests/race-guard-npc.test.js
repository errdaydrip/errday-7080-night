const assert=require('node:assert/strict'),C=require('../public/race-core');
function straightRail(c){
 return C.guardrails(c).find(r=>r.d>65&&r.d<c.len-65&&Math.abs(C.angle(C.point(c,r.d-5).yaw,C.point(c,r.d+9).yaw))<.0001&& !C.point(c,r.d).join);
}
for(const c of C.roads){
 if(c.urban){assert.equal(C.guardrails(c).length,0);continue}
 const rail=straightRail(c);assert(rail,'Expected continuous straight rail on '+c.id);
 for(const model of [3,16,17,20]){
  const m=C.models[model];
  const car=C.vehicle(model,m.color,{x:rail.x,y:rail.y-.5,z:rail.z,yaw:rail.yaw});
  const pose=(gap,yaw=rail.yaw)=>{
   const a=C.angle(yaw,rail.yaw),extent=Math.abs(Math.cos(a))*m.w/2+Math.abs(Math.sin(a))*m.l/2,d=extent+rail.sx/2+gap;
   return {x:rail.x-rail.nx*d,z:rail.z-rail.nz*d,yaw};
  };
  for(const yaw of [rail.yaw,rail.yaw+Math.PI/8,rail.yaw-Math.PI/4]){
   const away=pose(.06,yaw),touch=pose(-.04,yaw);
   assert(C.driveSurface(car,away.x,away.z,yaw).valid,'False contact before rail '+c.id+' '+m.name);
   assert(!C.guardContact(car,away.x,away.z,yaw));
   assert(C.guardContact(car,touch.x,touch.z,yaw),'Crossed visible rail without collision');
   assert(!C.driveSurface(car,touch.x,touch.z,yaw).valid);
  }
  // Cruise along a real rail closer than the old invisible 1.07m margin.
  const safe=pose(.065);Object.assign(car,safe,{vx:Math.sin(safe.yaw)*12,vz:Math.cos(safe.yaw)*12,speed:12});
  assert(C.driveSurface(car,car.x,car.z).valid);
  C.step(car,{gas:.5,steer:0},.033);assert.equal(car.impact,0);assert.equal(car.scrape,0);
  // Heading at the rail: solid contact, resolve to the inside with no penetration.
  const facing=Math.atan2(rail.nx,rail.nz),before=pose(.12,facing);
  Object.assign(car,before,{vx:rail.nx*14,vz:rail.nz*14,speed:14});
  C.step(car,{gas:1,steer:0},.033);
  assert(car.impact>5,'Expected physical contact');
  assert(!C.guardContact(car,car.x,car.z),'Collision did not resolve out of rail');
  assert(car.vx*rail.nx+car.vz*rail.nz<=.001);
 }
 for(const p of c.samples.filter((_,i)=>i%3===0)){
  const v=C.vehicle(3,C.models[3].color,p);
  assert(!C.guardContact(v,v.x,v.z),'Guard rail blocks course center');
  if(p.join)assert(C.driveSurface(v,v.x,v.z).valid,'Open junction collision');
 }
}
console.log('PASS: visible rail geometry, 4 vehicle widths/angles, free close tracking, physical contact and open junctions');

function oldTime(c,reverse,model,slot){
 let progress=7+Math.floor(slot/2)*6,speed=0,t=0;
 for(;progress<c.len-3&&t<240;t+=.033){
  const p=C.directed(c,progress,reverse),q=C.directed(c,Math.min(c.len,progress+11),reverse),curve=Math.abs(C.angle(q.yaw,p.yaw)),target=C.clamp(21+((model+3)%4)*1.7-curve*8,7.5,26);
  speed+=(target-speed)*.033*1.4;progress+=speed*.033*C.travelScale(speed);
 }return t;
}
for(const course of C.courses)for(const reverse of [false,true])for(const host of [3,12,17]){
 const times=[],oldTimes=[];
 for(let slot=1;slot<=3;slot++){
  const model=C.npcModels[(slot*3+course.id*2+4)%C.npcModels.length],pace=C.npcPace(course,reverse,model,host,slot),v=C.vehicle(model,C.models[model].color,C.directed(course,pace.start,reverse));
  let s=pace.start,t=0,peak=0,previous=0;
  assert(pace.top<=Math.min(C.models[model].maxKmh,C.models[host].maxKmh)/3.6);
  assert(Math.min(...pace.limits)<pace.top*.80,'Hairpin profile must anticipate braking');
  for(;s<course.len-3&&t<240;t+=.033){
   const next=C.npcRaceStep(v,course,reverse,s,pace,.033);
   assert(v.speed<=pace.top+1e-6&&next>=s&&next-s<=v.speed*.033+1e-8);
   assert(v.speed-previous<=.99,'No instant launch boost');
   assert(!C.guardContact(v,v.x,v.z),'Battle NPC crosses a solid guard rail');
   previous=v.speed;peak=Math.max(peak,v.speed);s=next;
  }
  assert(s>=course.len-3&&t<240&&peak>=100/3.6,'NPC failed to race competitively');
  times.push(t);oldTimes.push(oldTime(course,reverse,model,slot));
 }
 assert(Math.min(...times)<Math.min(...oldTimes)*(host===17?1.02:.97),'NPC must remain competitive with the old fastest racer');
 assert(times.reduce((a,b)=>a+b,0)<oldTimes.reduce((a,b)=>a+b,0)*.95,'NPC field must finish faster on average');
 assert(Math.max(...times)/Math.min(...times)<1.16,'NPC racers must stay competitive with one another');
}
console.log('PASS: 72 simulated NPC races, all courses and directions, sports/PT/BUS caps, corner braking and closer finishing times');
