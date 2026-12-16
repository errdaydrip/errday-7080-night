'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{mock}=require('node:test');
const read=file=>fs.readFileSync(require.resolve('../public/'+file),'utf8');
const app=read('app.js'),html=read('index.html'),css=read('style.css');
assert(!html.includes('id="musicToggle"')&&!app.includes('musicToggle'));
for(const [id,x] of [['chatToggle',8],['adminMobBtn',60],['motionRec',112]]){
 assert(html.includes('id="'+id+'"'));
 assert(new RegExp('#'+id+'[^{}]*\\{[^}]*left:calc\\('+x+'px').test(css));
}
const elements={},$=id=>elements[id]??={classList:{toggle(k,b){this[k]=b;}},setAttribute(k,v){this[k]=v;}};
const events={},serverEvents={},server={id:'a',data:{},on:(k,f)=>serverEvents[k]=f,once(){},emit:(k,v)=>events[k]?.(v)};
const p={pos:[0,0,-3],rot:0,dance:1},saved=[];
const npc={rememberDance:f=>saved.push(['춤',f.length]),rememberTrain:f=>saved.push(['기차',f.length]),resetTrain(){saved.length=0;}};
mock.timers.enable({apis:['Date','setInterval'],now:2000});
try{
 require('../npc-dance').recorder(server,{a:p},t=>t==='ok',npc);
 const ctx={$,socket:{on:(k,f)=>events[k]=f,timeout(){return this},connected:true,emit(k,v,cb){serverEvents[k](v,s=>cb(null,s));}},
 joined:true,adminToken:null,adminAccess:false,adminAccessPending:false,rollerSelectOpen:false,mySeat:null,
 window:{},me:p,rig:{object3D:{position:{x:0,z:-3}}},ROLLER:require('../public/roller'),confirm:()=>true,setInterval,performance:{now:Date.now}};
 vm.runInNewContext(app.slice(app.indexOf('// Mobile movement recorder'),app.indexOf('// End mobile movement recorder')),ctx);
 const btn=$('motionRec'),label=$('motionLabel');
 assert(btn.classList.hidden);serverEvents.motionControl({kind:'춤',action:'start'},s=>assert(!s.kind));
 ctx.adminAccess=true;ctx.adminToken=server.data.adminToken='ok';mock.timers.tick(200);
 assert(!btn.classList.hidden);assert.equal(label.textContent,'춤');
 btn.onclick();assert.equal(label.textContent,'30초');
 for(let i=0;i<20;i++)mock.timers.tick(100);
 btn.onclick();assert.deepEqual(saved,[['춤',21]]);
 ctx.rig.object3D.position.z=20;mock.timers.tick(200);assert(btn.disabled);
 ctx.rig.object3D.position.z=41;ctx.rig.object3D.position.x=10;p.pos=[10,0,41];p.rollerSkates=true;
 mock.timers.tick(200);assert.equal(label.textContent,'기차');
 btn.onclick();assert.equal(label.textContent,'60초');
 for(let i=0;i<600;i++)mock.timers.tick(100);
 assert.equal(label.textContent,'기차');assert.deepEqual(saved[1],['기차',601]);
 $('resetTrain').onclick();assert.equal(saved.length,0);
 console.log('mobile buttons, permissions, recording and auto-stop passed');
}finally{mock.timers.reset();}
async function keypad(){
 const actions=[{},{},{}],keys=[],dots={setAttribute(){}},grid={appendChild:b=>keys.push(b)};
 const el={setAttribute(){},querySelector:k=>k==='.pinDots'?dots:grid,querySelectorAll:()=>actions,focus(){},remove(){}};
 const ctx={matchMedia:()=>({matches:true}),document:{createElement:k=>k==='div'?el:{setAttribute(){}},body:{appendChild(){}}}};
 vm.runInNewContext(app.slice(app.indexOf('function askPw()'),app.indexOf('function askTextPw(')),ctx);
 const answer=ctx.askPw();
 assert(!el.innerHTML.includes('<input'));assert(actions[2].disabled);
 keys[10].onclick();keys[2].onclick();keys[11].onclick();keys[7].onclick();
 assert.equal(dots.textContent,'●●');actions[2].onclick();assert.equal(await answer,'08');assert.equal(dots.textContent,'');
 console.log('masked keypad and backspace passed');
}
keypad().catch(e=>{console.error(e);process.exitCode=1;});
