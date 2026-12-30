'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const app=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
const local=app.split('\n').find(s=>s.includes('myAv.object3D.rotation.y=myYaw'));
const remote=app.split('\n').find(s=>s.includes('backwardsFor(id)'));
const sync=app.slice(app.indexOf(" if(joined&&!mySeat?.startsWith('FUN2-')"),app.indexOf("\n}});",app.indexOf(" if(joined&&!mySeat?.startsWith('FUN2-')")));
const {create}=require('../roller-social');
const rider=z=>({pos:[10,0,z],rot:0,rollerSkates:true,rollerMotion:'skate'});
const players={head:rider(40),tail:rider(39.15),front:rider(40.85)};
const events={};let state;
const social=create({players,dirty:new Set(),io:{emit(k,v){if(k==='rollerSocialState')state=v}}});
try{
 social.attach({id:'head',on(k,fn){events[k]=fn},emit(){}});
 const view={id:'head',window:{IN_ROLLER:true,rollerSocial:{backwards:()=>!!state?.head?.backwards,backwardsFor:id=>!!state?.[id]?.backwards}},
 myAv:{object3D:{rotation:{}}},myYaw:0,t:0,mySeat:null,joined:true,myDance:0,p:{x:10,y:0,z:40},
 socket:{emit(k,v){assert.equal(k,'move');players.head.rot=v.rot;players.head.pos=v.pos}},
 pose:null,o:{el:{object3D:{rotation:{y:0}}}}};
 for(const on of [true,false,true]){
  events.rollerBackwards(on,r=>assert(r.ok));
  view.t+=150;view.p.z+=.01;
  vm.runInNewContext(local+'\n'+sync,view);
  assert.equal(players.head.rot,0);
  view.o.rot=players.head.rot;
  vm.runInNewContext('for(let i=0;i<80;i++){'+remote+'}',view);
  const expected=on?-1:1;
  for(const yaw of [view.myAv.object3D.rotation.y,view.o.el.object3D.rotation.y])assert(Math.abs(Math.cos(yaw)-expected)<1e-6);
 }
 assert(!social.connect('front','head'));
 assert(social.connect('tail','head'));
 players.head.pos[2]+=.5;social.tick(.05);
 assert(players.tail.pos[2]<players.head.pos[2]);
}finally{social.close()}
