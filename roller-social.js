// Shared rink social state is transient. Each follower uses the leader's travelled path.
const R = require('./public/roller');
const GAP = .55;
const distance = (a,b) => Math.hypot(a[0]-b[0],a[2]-b[2]);
function eligible(player) {
 return player && !player.gone && !player.seat && player.rollerSkates &&
  Array.isArray(player.pos)&&player.pos.length===3&&player.pos.every(Number.isFinite)&&R.inside(player.pos[0],player.pos[2]);
}
function behind(follower,leader) {
 if (!eligible(follower) || !eligible(leader)) return false;
 const dx=follower.pos[0]-leader.pos[0], dz=follower.pos[2]-leader.pos[2];
 const d=Math.hypot(dx,dz);
 return d>.45 && d<1.8 && Math.abs(follower.pos[1]-leader.pos[1])<.3 &&
  (dx*Math.sin(leader.rot)+dz*Math.cos(leader.rot))/d<-.55;
}
function clearPath(a,b) {
 const steps=Math.max(1,Math.ceil(distance(a,b)/.12));
 for(let i=1;i<=steps;i++) {
  const k=i/steps,x=a[0]+(b[0]-a[0])*k,z=a[2]+(b[2]-a[2])*k,y=a[1]+(b[1]-a[1])*k;
  if(!R.inside(x,z))return false;
  if(R.obstacles.some(o=>!(o.jumpTop!==undefined&&y>=o.jumpTop-.1)&&
   x>o.x0-.2&&x<o.x1+.2&&z>o.z0-.2&&z<o.z1+.2))return false;
 }
 return true;
}
function create({io,players,dirty,isNpcTrainLeader=()=>false,stopNpcTrain=()=>false}) {
 const modes=new Map(),paths=new Map();
 const state=id=>{if(!modes.has(id))modes.set(id,{leader:null,backwards:false});return modes.get(id);};
 const hasFollowers=id=>[...modes.values()].some(m=>m.leader===id);
 function setMotion(id,motion){
  const p=players[id];if(p&&p.rollerMotion!==motion){p.rollerMotion=motion;io.emit('rollerMotion',{id,motion});}
 }
 function publicState() {
  const ids=new Set([...modes.keys(),...Object.keys(players).filter(isNpcTrainLeader)]);
  return Object.fromEntries([...ids].filter(id=>players[id]&&(modes.get(id)?.leader||modes.get(id)?.backwards||hasFollowers(id)||isNpcTrainLeader(id))).map(id=>{
   const m=state(id),p=players[id],npcLeading=isNpcTrainLeader(id);return [id,{...m,leader:npcLeading?null:m.leader,npcLeading,leading:hasFollowers(id)||npcLeading,pos:p.pos,rot:p.rot,motion:p.rollerMotion||'idle'}];
  }));
 }
 let lastBroadcast='';
 function broadcast(){const data=publicState(),key=JSON.stringify(data);if(key===lastBroadcast)return;lastBroadcast=key;
  // Only skaters in the rink need this; sending it to everyone at 20Hz wastes bandwidth.
  for(const [id,sock] of io.sockets?.sockets||[]){const p=players[id];if(p&&R.inside(p.pos[0],p.pos[2]))sock.emit('rollerSocialState',data);}}
 // Starting an NPC-led group as its human head only releases the old upstream link.
 // Do not call leave(): that would also release the new NPC group and downstream riders.
 function promote(id){
  if(!players[id])return;
  state(id).leader=null;
  broadcast();
 }
 // An explicit release by the head dissolves the whole line, not merely the first link.
 function leave(id) {
  const descendants=[id],seen=new Set(descendants);
  for(let i=0;i<descendants.length;i++)for(const [child,m] of modes)if(m.leader===descendants[i]&&!seen.has(child)){
   seen.add(child);descendants.push(child);
  }
  for(const member of descendants){
   const m=modes.get(member);
   if(m?.leader){m.leader=null;setMotion(member,'idle');}
   paths.delete(member);
  }
  stopNpcTrain(id);
  broadcast();
 }
 function remove(id) {
  leave(id);modes.delete(id);paths.delete(id);broadcast();
 }
 function connect(id,leaderId) {
  if(id===leaderId||isNpcTrainLeader(id)||modes.get(id)?.leader||!behind(players[id],players[leaderId]))return false;
  if([...modes.entries()].some(([other,m])=>other!==id&&m.leader===leaderId))return false;
  const visited=new Set([id]);let next=leaderId;
  while(next){if(visited.has(next))return false;visited.add(next);next=modes.get(next)?.leader;}
  if(!clearPath(players[id].pos,players[leaderId].pos))return false;
  const m=state(id);m.leader=leaderId;m.backwards=false;state(leaderId);
  // Seed a route from the joining skater. Existing stale samples from before the connection must not be followed.
  paths.set(leaderId,[players[id].pos.slice(),players[leaderId].pos.slice()]);
  paths.set(id,[players[id].pos.slice()]);
  broadcast();return true;
 }
 function sample(id) {
  const p=players[id];if(!eligible(p)){paths.delete(id);return;}
  let trail=paths.get(id);if(!trail){trail=[];paths.set(id,trail);}
  if(!trail.length||distance(trail.at(-1),p.pos)>.025||Math.abs(trail.at(-1)[1]-p.pos[1])>.025)trail.push(p.pos.slice());
  if(trail.length>240)trail.splice(0,trail.length-240);
 }
 function target(id) {
  const trail=paths.get(id)||[];let remaining=GAP;
  for(let i=trail.length-1;i>0;i--){
   const newer=trail[i],older=trail[i-1],length=distance(newer,older);
   if(length>=remaining&&length>0){const k=remaining/length;return {pos:newer.map((v,j)=>v+(older[j]-v)*k),index:i-1};}
   remaining-=length;
  }
  return trail.length?{pos:trail[0],index:0}:null;
 }
 // Follow the recorded route. A blocked shortcut means wait or take an older safe waypoint;
 // transient height/distance differences must never delete the relationship.
 function nextStep(from,goal,dt){
  const planar=distance(from,goal),vertical=Math.abs(goal[1]-from[1]);
  const ratio=Math.min(1,dt*9/Math.max(.001,planar),dt*10/Math.max(.001,vertical));
  const to=from.map((v,i)=>v+(goal[i]-v)*ratio);
  return clearPath(from,to)?to:null;
 }
 function tick(dt) {
  for(const id of Object.keys(players)){if(isNpcTrainLeader(id)&&modes.get(id)?.leader)promote(id);sample(id);}
  const updated=new Set();
  function follow(id,depth=0) {
   if(updated.has(id)||depth>100)return;updated.add(id);
   const m=modes.get(id);if(!m?.leader||isNpcTrainLeader(id))return;
   follow(m.leader,depth+1);
   const p=players[id],leader=players[m.leader];
   if(!eligible(p)||!eligible(leader)){leave(id);return;}
   const goal=target(m.leader);if(!goal)return;
   const before=p.pos;
   // Smooth exponential approach to the goal instead of snapping onto it,
   // which read as stutter and let the follower jump ahead at turns/stops.
   let next=null;
   {
    const k=1-Math.exp(-dt*14);
    const cand=before.map((v,i)=>v+(goal.pos[i]-v)*k);
    const step=distance(before,cand),cap=10*dt;
    const scaled=step>cap?before.map((v,i)=>v+(cand[i]-v)*cap/step):cand;
    if(clearPath(before,scaled))next=scaled;
   }
   if(!next)next=nextStep(before,goal.pos,dt);
   if(!next){
    const trail=paths.get(m.leader)||[];
    // Prefer reachable points along the travelled path, not a straight line through an obstacle.
    for(let i=goal.index;i>=0;i--){
     if(distance(before,trail[i])<.04&&Math.abs(before[1]-trail[i][1])<.04)continue;
     if(!clearPath(before,trail[i]))continue;
     next=nextStep(before,trail[i],dt);if(next)break;
    }
   }
   if(!next){setMotion(id,p.pos[1]>.12?'jump':'idle');return;}
   const dx=next[0]-before[0],dz=next[2]-before[2],d=Math.hypot(dx,dz);
   p.pos=next;
   if(d>.005)p.rot=Math.atan2(dx,dz);
   else if(distance(p.pos,leader.pos)>.1)p.rot=Math.atan2(leader.pos[0]-p.pos[0],leader.pos[2]-p.pos[2]);
   const floor=R.floorAt(next[0],next[2])||0;
   setMotion(id,next[1]-floor>.12?'jump':d>.01?(d/dt>5?'run':'skate'):'idle');
   p.dance=0;dirty.add(id);sample(id);
  }
  for(const id of modes.keys())follow(id);
  for(const [id,m] of modes)if(!eligible(players[id])){if(m.leader||hasFollowers(id)||isNpcTrainLeader(id))leave(id);m.backwards=false;}
 }
 let previous=Date.now();
 const timer=setInterval(()=>{const t=Date.now();tick(Math.min(.1,(t-previous)/1000));previous=t;broadcast();},50);timer.unref();
 function attach(socket) {
  socket.emit('rollerSocialState',publicState());
  socket.on('rollerTrainJoin',(leader,ack)=>{
   const ok=typeof leader==='string'&&connect(socket.id,leader);
   if(typeof ack==='function')ack({ok,error:ok?null:'앞사람 등 뒤의 빈자리에 가까이 와 주세요'});
  });
  socket.on('rollerTrainLeave',ack=>{leave(socket.id);if(typeof ack==='function')ack({ok:true});});
  socket.on('rollerBackwards',(on,ack)=>{
   const ok=eligible(players[socket.id])&&typeof on==='boolean';
   if(ok){state(socket.id).backwards=on;broadcast();}
   if(typeof ack==='function')ack({ok});
  });
  // The authoritative seat handler must actually accept a seat before the next tick unlinks.
  socket.on('bye',()=>remove(socket.id));
  socket.on('disconnect',()=>remove(socket.id));
 }
 return {attach,tick,connect,leave,promote,isFollowing:id=>!isNpcTrainLeader(id)&&!!modes.get(id)?.leader,close:()=>clearInterval(timer)};
}
module.exports={create,eligible,behind,clearPath};

