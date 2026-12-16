'use strict';
const assert=require('node:assert/strict'),{mock}=require('node:test'),npc=require('../npc'),rail=require('../npc-train');
const fs=require('node:fs'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'motion-test-'));
const old=Math.random,oldFetch=global.fetch;let seed=174;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:Date.parse('2026-12-16T10:00:00Z')});
const players={u:{nick:'시험손님',cid:'u',pos:[10,0,41],rot:0,rollerSkates:true}};
const sim=npc.create({players,dirty:new Set(),chatHist:[],io:{emit(){}},
 env:{NPC_TARGET:9,NPC_TRAIN_FIRST_MIN_MS:1e7,NPC_TRAIN_FIRST_MAX_MS:1e7,NPC_CHURN_MS:1e7,NPC_INIT_MS:1e7,NPC_BANTER_MS:1e7,AMBIENT_AI_OFF:1}});
function advance(sec){for(let i=0;i<sec*20;i++)mock.timers.tick(50);}
async function run(){
 const notes=[],s={id:'u',data:{},once(){},emit:(k,v)=>notes.push(v.text)};
 const cmd=require('../npc-dance').recorder(s,players,t=>t==='test',sim);
 cmd('/기차기록');assert.match(notes.at(-1),/관리자/);
 s.data.adminToken='test';cmd('/기차기록');
 for(let i=1;i<=600;i++){
  const t=Math.min(i,560)/20;
  Object.assign(players.u,{pos:[10+3*Math.sin(t),i%100===3?.67:0,38+3*Math.cos(t)],rot:-t+2.6,rollerMotion:'run'});
  advance(.1);
 }
 assert.match(notes.at(-1),/60초/);
 const clip=sim.motionSnapshot().train[0];
 assert.equal(clip.length,601);
 const riders=[0,1,2].map(()=>({pos:[10,0,41],jumps:[]}));
 const tick=rail.playback(clip,riders);
 for(let i=0;i<620;i++)if(!tick((p,f)=>{p.pos=[f.x,f.y,f.z];if(f.y)p.jumps.push(i);} ))break;
 assert.deepEqual(riders.map(p=>p.jumps[0]),[4,9,14]);
 sim.rememberDance(Array.from({length:21},(_,i)=>({x:i*.1,y:0,z:-3,rot:.4,dance:2})));
 let saved=null;
 global.fetch=async(url,opt)=>{const [op,key,data]=JSON.parse(opt.body);if(op==='SET')saved=data;return Response.json({result:op==='SET'?'OK':saved});};
 const store=()=>require('../npc-record-store').create({UPSTASH_REDIS_REST_URL:'https://test.invalid',UPSTASH_REDIS_REST_TOKEN:'mock'},path.join(dir,'state.json'),sim,()=>{});
 const first=store();await first.load();assert(await first.save());
 sim.resetDance();sim.resetTrain();fs.rmSync(path.join(dir,'npc-motions.json'));await store().load();
 assert.equal(sim.motionSnapshot().dance.length,1);assert.equal(sim.motionSnapshot().train[0].length,601);
 players.u.pos=[10,0,41];players.u.rot=0;sim.sync();advance(45);
 sim.onChat('u','기차놀이 하자');let jumped=new Set();
 for(let t=0;t<350;t++){advance(.1);for(const n of sim.debug())if(n.skates&&n.pos[1]===.67)jumped.add(n.id);}
 assert(jumped.size>=2,"recorded leader and followers must jump");
 sim.onChat('u','뒤로 붙어');advance(75);
 const all=sim.debug();
 assert.equal(all.filter(n=>n.act==='train'&&n.skates).length,9,JSON.stringify(all.map(n=>[n.zone,n.act,n.pos])));
 for(let i=0;i<100;i++){players.u.pos=[10+5*Math.sin(i/25),0,36+5*Math.cos(i/25)];advance(.2);}
 advance(5);
 const positions=sim.debug().map(n=>n.pos);
 for(const [i,p] of positions.entries())for(const q of positions.slice(i+1))assert(Math.hypot(p[0]-q[0],p[2]-q[2])>1);
 sim.onChat('u','기차 그만');advance(2);assert(!sim.debug().some(n=>n.act==='train'));
 cmd('/기차초기화');assert.equal(sim.motionSnapshot().train.length,0);assert.equal(sim.motionSnapshot().dance.length,1);
 console.log('train capture, delayed replay, remote restore, all nine following, stop and reset passed');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{sim.stop();mock.timers.reset();Math.random=old;global.fetch=oldFetch;fs.rmSync(dir,{recursive:true,force:true});});
