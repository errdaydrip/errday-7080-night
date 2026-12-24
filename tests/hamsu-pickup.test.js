'use strict';
const assert=require('node:assert/strict'),N=require('../public/arcade-new');
function create(t,seq=[]){
 const s={kind:'jump',t,score:0,event:0,random:()=>seq.shift()??.52};
 N.init(s);s.spawnIn=0;return s;
}
let count=0;
for(const t of [12,32,65])for(const fps of [30,60,120])for(const lead of [.19,.3,.42])for(const power of [.2,.8]){
 const s=create(t,[.6,.9,.43,...Array(t>30?4:2).fill(.99),.5,.01,power]),dt=1/fps;
 N.update(s,dt);s.spawnIn=100;
 assert.equal(s.obs[0].type,'cone');assert.equal(s.obs.length,1);
 const item=s.items[0];assert(item.x>s.obs[0].x+s.obs[0].w);assert.equal(item.y,.54);
 let jumped=false;
 while(s.t<t+3&&!s.over){
  if(!jumped&&s.obs[0]?.x-N.JX<=s.speed*lead){N.action(s,'jump');jumped=true;}
  N.update(s,dt);
 }
 assert(jumped&&!s.over,JSON.stringify({t,fps,lead,power}));
 assert(item.got&&s[item.type]>0,'missed '+JSON.stringify({t,fps,lead,power}));
 assert(s.got>0);count++;
}
for(const double of [false,true]){
 const s=create(15);s.spawnIn=100;N.action(s,'jump');
 for(let i=0;i<58;i++){
  if(i===23&&double)N.action(s,'jump');
  s.items=[{type:'magnet',x:.2,y:.32,high:true}];N.update(s,1/60);
  if(s.magnet)break;
 }
 assert.equal(s.magnet>0,double);
}
console.log(count,'cone jumps passed, high items still require double jump');
{
 const s=create(10);s.spawnIn=100;
 const collect=()=>{s.coins=[{x:N.JX,y:.71}];N.update(s,.01);};
 collect();for(let i=0;i<160;i++)N.update(s,.02);assert.equal(s.chain,0);
 for(let i=0;i<15;i++)collect();assert.equal(s.fever,5);
 const before=s.score-s.distScore;collect();assert.equal(s.score-s.distScore-before,20);
 for(let i=0;i<260;i++)N.update(s,.02);assert.equal(s.fever,0);
 console.log('PASS chain timeout, fever, double pickup points and expiry');
}
