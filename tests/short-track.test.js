'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('node:fs').readFileSync(require.resolve('../public/ski'),'utf8');
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const ctx={assert,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),X:-500,RINK_CX:-34.5,RINK_CZ:279,RINK_EX:11,glideX:0,glideZ:-5,stShowResult(){}};
vm.runInNewContext(section(' const TR={',' function stMakeNpc(')+section(' function stGuard(',' function stStartRace(')+`
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,[a,b].join(' / '));
const start=trackPoint(TR.start);near(start.x,TR.cx-11);near(start.z,TR.cz+7.5);near(start.tx,1);
for(const lat of [-1.8,0,2])for(let i=-100;i<=1000;i++){
 const d=TR.lap*i/1000,p=trackPoint(d,lat),loc=trackLocate(p.x,p.z);
 near(trackDelta(d,loc.d),0);near(lat,loc.lat);
 const me={x:X+p.x,z:p.z};stGuard(me);near(me.x,X+p.x);near(me.z,p.z);
}
for(const d of [0,10,24,47,59,80]){
 const p=trackPoint(d,-4),me={x:X+p.x,z:p.z};stGuard(me);near(trackLocate(me.x-X,me.z).lat,5.62-TR.R);
}
for(const speed of [0,1.1,-1,1]){
 stState='race';stNpc={d:TR.start-ST_GRID};
 stRace={prevD:stNpc.d,pTotal:-ST_GRID,nTotal:-ST_GRID,lastTime:0};
 for(let frame=1;frame<5000&&stState==='race';frame++){
  stRace.t=frame/60;stNpc.d+=ST_SPEED/60;
  const p=trackPoint(TR.start-ST_GRID+speed*ST_SPEED*stRace.t);
  stTrackPlayer({x:X+p.x,z:p.z});
 }
 assert.equal(stState,'result');assert.equal(Math.max(stRace.lap,stRace.nLap),4);
 if(speed<=0){assert.equal(stRace.lap,0);assert(stRace.npcFin>0);}
 if(speed>1)assert(stRace.pFin&&!stRace.npcFin);
 if(speed===1)near(stRace.pFin,stRace.npcFin);
}
`,ctx);
