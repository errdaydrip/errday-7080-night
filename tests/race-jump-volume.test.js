const assert=require('node:assert/strict'),C=require('../public/race-core'),fs=require('fs'),vm=require('vm');
for(const [i,m] of C.models.entries()){
 const c={x:100,z:100,y:0,yaw:0,model:i,raise:0};
 const z=c.z+(m.kind==='truck'?.30*m.l:0),x=c.x;
 const roof=C.carTop(c,x,z);
 assert(roof>m.h*.72 && roof<m.h+.1,m.name+' roof');
 assert(C.walkCarBlocked([c],x+m.w,z,x,z,.1),m.name+' blocks feet');
 assert(!C.walkCarBlocked([c],x+m.w,z,x,z,roof+.3),m.name+' passes above');
 assert.equal(C.walkCarFloor([c],x,z,roof+.02,0),roof);
 assert.equal(C.walkCarFloor([c],x,z,.05,0),0);
 assert(C.carJumpSpeed([c],x+m.w/2+.6,z,0,4.7,12)**2/(2*12)>roof);
}
for(const l of C.lots){for(const car of C.parkedCars(l)){assert(C.walkSurface(car.x,car.z,.22,true).valid);assert(C.walkCarBlocked([car],car.x+2,car.z,car.x,car.z,car.y))}}
for(const taxi of C.raceTaxis){assert(C.walkSurface(taxi.x,taxi.z,.22,true).valid);assert(C.carTop(taxi,taxi.x,taxi.z)>taxi.y+1.80)}
const src=fs.readFileSync('public/app.js','utf8'),f=src.slice(src.indexOf('function musicVolume()'),src.indexOf('const isAud='));
const audio={},yt={setVolume(v){this.v=v},mute(){this.m=true},unMute(){this.m=false}},window={},vikingAudio={};
const ctx={window,volume:0,muted:false,ytReady:true,yt,audio,vikingAudio,extVol(){},inBeachLand:()=>false};vm.createContext(ctx);vm.runInContext(f,ctx);
for(const place of ['night','out','arcade','roller','theater','ski','race']) {
 Object.assign(window,{OUTSIDE:['out','ski','race'].includes(place),IN_ARCADE:place==='arcade',IN_ROLLER:place==='roller',IN_THEATER:place==='theater'});
 vm.runInContext('applyVolume()',ctx);assert.equal(audio.volume,0);assert.equal(audio.muted,true);assert.equal(yt.v,0);assert.equal(yt.m,true);assert.equal(vikingAudio.muted,true);
}
ctx.volume=60;vm.runInContext('applyVolume()',ctx);assert.equal(audio.volume,.3);assert(!audio.muted);assert(!yt.m);
console.log('vehicle hood/roof and walking collision across 22 options and parked taxis; zero volume hard mute across zones');
