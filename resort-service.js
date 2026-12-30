'use strict';
module.exports=function resortService(io,players,bar,glasses,glassPub,coast){
 const orders=[],held=new Map();
 let timer,z=2.3;
 function next(){
  clearTimeout(timer);
  const job=orders[0];
  if(!job){io.emit('barJob',null);return}
  job.walk=Math.round(350+Math.abs(z-bar[job.seat])*470);
  z=bar[job.seat];
  io.emit('barJob',job);
  timer=setTimeout(()=>{
   const p=players[job.id];
   if(p&&!p.gone&&p.seat===job.seat&&!glasses[job.seat]){
    glasses[job.seat]={type:job.kind,t:Date.now()};
    io.emit('glasses',glassPub());
   }
   orders.shift();next();
  },job.walk+1950);
 }
 function drop(id){
  const item=held.get(id);
  if(item){if(players[id])delete players[id].holdingSpark;clearTimeout(item.timer);held.delete(id);io.emit('sparkItem',{id})}
 }
 function cancel(id){
  drop(id);
  const i=orders.findIndex(o=>o.id===id);
  if(i>=0){orders.splice(i,1);if(!i)next()}
 }
 const busy=seat=>orders.some(o=>o.seat===seat);
 function connect(s){
  const id=s.id;
  s.on('disconnect',()=>cancel(id));
  s.emit('barJob',orders[0]||null);
  for(const [id,item] of held)s.emit('sparkItem',{id,kind:item.kind,elapsed:item.start?Date.now()-item.start:null,shots:item.shots||0,yaw:item.yaw});
  s.on('barOrder',kind=>{
   const p=players[id],seat=p?.seat;
   if(!p||p.gone||typeof seat!=='string'||!Object.hasOwn(bar,seat)||Math.hypot(p.pos[0]-8.9,p.pos[2]-bar[seat])>2.6||glasses[seat]||busy(seat)||!['whiskey','cocktail'].includes(kind))return;
   orders.push({id,seat,kind});s.emit('barQueued',seat);
   if(orders.length===1)next();
  });
  s.on('sparkOrder',kind=>{
   const p=players[id];
   if(!p||p.gone||p.seat||p.carry||held.has(id)||typeof kind!=="string"||!Object.hasOwn(coast.fireworks,kind)||!coast.atCart(p.pos[0],p.pos[2]))return;
   p.holdingSpark=true;held.set(id,{kind,shots:0});io.emit('sparkItem',{id,kind,elapsed:null,shots:0});
  });
  s.on('ignite',yaw=>{
   const p=players[id],item=held.get(id);
   if(!p||p.gone||p.seat||p.carry||!coast.inside(p.pos[0])||!item)return;
   const dir=Number.isFinite(yaw)?Math.atan2(Math.sin(yaw),Math.cos(yaw)):(Number(p.rot)||0);
   if(item.kind==='volley'){
    // 연발폭죽: 누를 때마다 한 발씩, 6발을 다 쓰면 잠시 뒤 사라짐
    const now=Date.now();
    if(item.shots>=6||now-(item.lastShot||0)<350)return;
    item.lastShot=now;item.shots=(item.shots||0)+1;item.yaw=dir;
    if(!item.start)item.start=now;
    io.emit('sparkItem',{id,kind:item.kind,elapsed:now-item.start,shots:item.shots,yaw:dir});
    clearTimeout(item.timer);
    item.timer=setTimeout(()=>drop(id),item.shots>=6?2600:180000);
    return;
   }
   if(item.start)return;
   item.start=Date.now();item.yaw=dir;
   io.emit('sparkItem',{id,kind:item.kind,elapsed:0,shots:0,yaw:dir});
   item.timer=setTimeout(()=>drop(id),coast.fireworks[item.kind].ms);
  });
 }
 return {connect,cancel,busy};
};
