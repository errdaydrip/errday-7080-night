'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../server.js'),'utf8'),looks=require('../public/looks'),skiPark=require('../public/ski-park');
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const guests=Array.from({length:10},(_,i)=>({id:'n'+i,gear:'ski',slot:i,mode:'base',speed:2}));
const players={caller:{pos:[-551,60,49.5],skiKit:'sled'},other:{pos:[-501,0,254]}};
for(const g of guests)players[g.id]={pos:[-500,0,257],isNpc:true,snowColor:3};
let roll=0;
const ctx={players,skiGuests:guests,skiPark,Math:Object.assign(Object.create(Math),{random:()=>((roll++%10)+.5)/10}),dirty:new Set(),skiMealHold:new Set(),venueOf:p=>p.pos[0]<-400?'ski':'night',skiTopZ:-306,emitVenue(){}};
vm.runInNewContext(section('const SKX=-500','function skiSnowOrder(')+section('function skiGo(g,','setInterval(()=>{'),ctx);
const call=t=>ctx.skiGroupCommand('caller',t);
const tick=()=>guests.filter(g=>g.call).forEach(g=>ctx.skiGroupStep(g,players[g.id]));
assert.equal(call('모두 썰매 타지마'),false);
assert.equal(call('모두 썰매타러와'),true);
assert.equal(guests.filter(g=>g.call).length,7);
tick();players.caller.pos[0]=-549;
for(let i=0;i<90;i++)tick();
const riders=guests.slice(0,7);
assert.equal(new Set(riders.map(g=>players[g.id].pos[0])).size,7);
for(const g of riders){assert.equal(players[g.id].skiKit,'sled');assert.equal(g.play.z,49.5);}
players.other.pos[2]=60;tick();assert(riders.every(g=>g.call));
players.caller.pos[2]=50;tick();assert(riders.every(g=>!g.call&&g.play.z>49.5));
for(let i=0;i<250;i++)for(const g of riders)if(g.mode!=='base')ctx.skiPlayStep(g,players[g.id]);
assert(riders.every(g=>g.mode==='base'&&players[g.id].snowColor===3));
for(const [x,z,y,course] of [[0,48,60,0],[-26,48,60,-26],[34,-306,120,34],[-4,-306,120,-4]]){
 players.caller={pos:[-500+x,y,z-5],skiKit:'board'};roll=0;
 assert(call('다들 보드 타자'));tick();assert(riders.every(g=>g.call&&players[g.id].skiKit==='board'));
 players.caller.pos[2]=z+1;tick();
 assert(riders.every(g=>!g.call&&g.mode==='down'&&g.course===course));
}
players.caller={pos:[-534,0,276]};roll=0;assert(call('모두 스케이트 하자'));tick();
assert(riders.every(g=>g.mode==='rink'));assert(call('모두 해산'));assert(!guests.some(g=>g.call));
for(const color of ['#ffffff','#f5f5f5','#c9ced8'])assert.equal(looks.resolve({hairColor:color}).hairColor,'#c9ced8');
assert.equal(looks.resolve({hairColor:'invalid'}).hairColor,'');
for(const [hairColor] of looks.HAIR_COLORS)assert.equal(looks.resolve({hairColor}).hairColor,hairColor);
