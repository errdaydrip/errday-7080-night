/* Race protocol regression with isolated sockets and deterministic server clock. */
const assert=require('node:assert/strict'),C=require('../public/race-core'),attach=require('../race-server');
let now=100000,tick;const originalNow=Date.now,originalInterval=global.setInterval;
Date.now=()=>now;global.setInterval=fn=>{tick=fn;return {unref(){}}};
const sent=[],players={},dirty=new Set(),io={to(id){return {emit(event,data){sent.push({id,event,data})}}}};
const server=attach({io,players,dirty,emitVenue(){},notifyTransfer(){}});
global.setInterval=originalInterval;
function socket(id,lot){players[id]={nick:id,pos:[C.OFFSET+lot.shop.x,lot.y,lot.shop.z],seat:null};const h={};const s={id,data:{},on(n,f){h[n]=f},emit(n,d){sent.push({id,event:n,data:d})},async call(n,p){let result;if(p===undefined)h[n](r=>{result=r});else h[n](p,r=>{result=r});return result}};server.connect(s);return s}
async function join(s,model){const r=await s.call('race:rent',{model,color:'#aabbcc',wheelColor:'#234567'});assert(r.ok,r.msg);assert.equal(r.car.wheelColor,'#234567');const c=r.car;players[s.id].pos=[C.OFFSET+c.x,c.y,c.z];const b=await s.call('race:board');assert(b.ok,b.msg);assert.equal(C.meetNear(b.car.x,b.car.z),C.lots[0]);return b.car}
(async()=>{try {
 const lot=C.lots[0],a=socket('alice',lot),b=socket('bob',lot),e=socket('eve',lot);await join(a,3);await join(b,7);
 const list=await a.call('race:opponents');assert(list.ok);assert.deepEqual(list.players.map(x=>x.id),['bob']);
 const invite=await a.call('race:challenge',{target:'bob'});assert(invite.ok&&invite.waiting);const v=sent.find(x=>x.id==='bob'&&x.event==='race:invite').data;
 assert(!(await e.call('race:respond',{token:v.token,accept:true})).ok);
 assert((await b.call('race:respond',{token:v.token,accept:true})).ok);
 const choose=sent.findLast(x=>x.id==='alice'&&x.event==='race:choose').data;assert(choose.modes.some(m=>m.id===3));
 assert(!(await b.call('race:chooseCourse',{token:choose.token,course:3,reverse:false})).ok);
 assert(!(await a.call('race:chooseCourse',{token:choose.token,course:8,reverse:false})).ok);
 assert((await a.call('race:chooseCourse',{token:choose.token,course:3,reverse:false})).ok);
 let r=server.publicState().races[0];assert.equal(r.phase,'countdown');assert.equal(r.results.length,2);
 const stage=server.publicState().cars.filter(v=>['alice','bob'].includes(v.id)).map(v=>[v.id,v.x,v.z]);
 for(let i=0;i<90;i++){now+=33;await a.call('race:input',{gas:1,steer:1,brake:false});tick();}
 assert.equal(server.publicState().races[0].phase,'countdown');assert.deepEqual(server.publicState().cars.filter(v=>['alice','bob'].includes(v.id)).map(v=>[v.id,v.x,v.z]),stage);
 now+=400;tick();r=server.publicState().races[0];assert.equal(r.phase,'run');assert.equal(r.results.length,2);assert(!server.publicState().cars.some(c=>c.ai));
 assert((await a.call('race:forfeit')).ok);assert((await b.call('race:forfeit')).ok);now+=50;tick();
 assert.equal(server.publicState().races[0].phase,'done');
 const c=socket('charlie',lot);await join(c,12);
 const npc=await c.call('race:challenge',{npc:true});assert(npc.ok);assert((await c.call('race:chooseCourse',{token:npc.token,course:0,reverse:false})).ok);
 assert.equal(server.publicState().races.find(x=>x.phase==='countdown').results.length,4);const aiGrid=server.publicState().cars.filter(v=>v.ai).map(v=>[v.id,v.x,v.z]);now+=1000;tick();assert.deepEqual(server.publicState().cars.filter(v=>v.ai).map(v=>[v.id,v.x,v.z]),aiGrid);
 now+=2400;tick();const running=server.publicState().races.find(x=>x.phase==='run');assert.equal(running.results.length,4);assert.equal(server.publicState().cars.filter(c=>c.ai).length,3);
 console.log('PASS: wheel color, co-located invitations, acceptance ownership, course restrictions, two-player duel, NPC battle and countdown');
 const d=socket('driver',lot);await join(d,1);
 for(let i=0;i<330&&!sent.some(x=>x.id==='driver'&&x.event==='race:impact');i++){now+=33;await d.call('race:input',{gas:1,steer:.65,brake:false});tick();}
 const impact=sent.find(x=>x.id==='driver'&&x.event==='race:impact');assert(impact&&impact.data.strength>=2,'Driver must receive authoritative impact event');console.log('PASS: authoritative collision event');
 for(let i=0;i<6800&&!server.publicState().races.find(x=>x.key===running.key)?.winner;i++){now+=33;tick();}
 const win=server.publicState().races.find(x=>x.key===running.key)?.winner;assert(win&&win.nick);assert(sent.some(x=>x.id==='charlie'&&x.event==='race:winner'&&x.data.nick===win.nick));
 for(let i=0;i<60;i++){now+=33;tick();}assert.equal(sent.filter(x=>x.id==='charlie'&&x.event==='race:winner'&&x.data.key===running.key).length,1);console.log('PASS: staged AI, stationary countdown, single authoritative winner');
 }finally{Date.now=originalNow}})().catch(e=>{console.error(e);process.exitCode=1});
