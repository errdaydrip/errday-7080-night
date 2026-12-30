const {score,order,names,project,boards}=require('./public/dart-rules');
const newGame=(rounds=3,mode='high')=>({mode,rounds:mode==='301'?Infinity:rounds===8?8:3,players:[],t:Date.now()});
const target=prev=>{
 const choices=order.filter(n=>n!==prev);
 return choices[Math.floor(Math.random()*choices.length)];
};
function join(g,id,nick){
 const p={id,nick,score:g.mode==='301'?301:0,round:1,thrown:0,count:0,t:Date.now()};
 if(g.mode==='hunter')p.target=target();
 if(g.mode==='301')p.cpu=301;
 g.players.push(p);g.t=p.t;return p;
}
// One CPU reply per player dart, aiming at a finish when available.
function cpuShot(left,lv=1,random=Math.random){
 const acc=Math.max(.3,1-(Math.min(10,Math.max(1,lv))-1)*.09);
 const single=left<=20?left:left<=40&&left%2===0?left/2:20;
 const double=left>20&&left<=40&&left%2===0;
 const a=order.indexOf(single)*Math.PI/10+(random()+random()-1)*.52*acc;
 const r=(double?.96:left>40?.59:.74)+(random()+random()-1)*.32*acc;
 const x=Math.sin(a)*r,y=Math.cos(a)*r,hit=score(x,y);
 if(hit.pts>left){hit.pts=0;hit.label='버스트';}
 return {...hit,x,y,left:left-hit.pts};
}
function throwDart(g,id,x,y,nick){
 let p=g.players.find(q=>q.id===id);
 if(!p&&g.mode==='high'&&g.players.length<6)p=join(g,id,nick);
 if(!p||p.finished||g.mode==='battle'&&g.players.length!==2)return {ok:false,err:'참가 상태를 확인해 주세요'};
 g.t=p.t=Date.now();
 const hit=score(x,y);let cpu=null;
 p.count++;p.thrown++;
 if(g.mode==='301'){
  if(hit.pts>p.score){hit.pts=0;hit.label='버스트';}
  p.score-=hit.pts;
  if(p.score){cpu=cpuShot(p.cpu,p.lv||1);p.cpu=cpu.left;}
 }else{
  if(g.mode==='hunter'){
   hit.pts=hit.n===p.target?25*hit.m:0;
   hit.label=hit.pts?'명중 ×'+hit.m:'실패';
   p.target=target(p.target);
  }
  p.score+=hit.pts;
 }
 if(p.thrown===3){p.thrown=0;p.round++;}
 const end=g.mode==='301'?(p.score===0||p.cpu===0):p.round>g.rounds;
 let done=null,result=null;
 if(end){
  p.finished=true;done={id:p.id,nick:p.nick,score:p.score,count:p.count};
  if(g.mode==='battle'){
   if(g.players.every(q=>q.finished)){
    const [a,b]=g.players;
    result={players:pub(g).players,winner:a.score===b.score?null:(a.score>b.score?a:b).id};
    g.players=[];
   }
  }else g.players.splice(g.players.indexOf(p),1);
 }
 return {ok:true,hit,cpu,done,result,me:{...p},player:p.nick};
}
function pub(g){return {mode:g.mode,rounds:g.rounds,players:g.players.map(({t,...p})=>p)};}
const key=r=>r.mode|| (r.rounds===8?'legacy':'high');
// 오락실 점수판처럼 한 사용자는 최고 기록 하나만 (같은 기기 cid 또는 같은 닉네임이면 같은 사용자).
function rank(rows,mode){
 const sorted=rows.filter(r=>key(r)===mode).sort((a,b)=>(mode==='301'?a.score-b.score:b.score-a.score)||(a.t||0)-(b.t||0));
 const owner=new Map(),parent=[];
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 const out=[],kept=new Set();
 sorted.forEach((r,i)=>{
  parent[i]=i;
  const ids=[];
  if(typeof r.cid==='string'&&r.cid)ids.push('c:'+r.cid);
  if(typeof r.nick==='string')ids.push('n:'+r.nick.trim().toLowerCase());
  for(const id of ids){if(owner.has(id)){const a=find(owner.get(id)),c=find(i);if(a!==c)parent[c]=a;}else owner.set(id,i);}
 });
 sorted.forEach((r,i)=>{const root=find(i);if(kept.has(root))return;kept.add(root);out.push(r);});
 return out.slice(0,10);
}
function attach(io,players,records,save,isAdmin=()=>false){
 const games=Object.keys(names).map(mode=>newGame(3,mode));
 function state(g,b,extra){
  const all=records.flat();
  const top={};
  for(const m of Object.keys(names))top[m]=rank(all,m).slice(0,6).map(r=>({nick:r.nick,total:r.score}));
  return {b,g:pub(g),top,...extra};
 }
 const emit=(g,b,extra)=>io.emit('dartState',state(g,b,extra));
 const invites=new Map(),battle=games.find(g=>g.mode==='battle');
 const busy=id=>games.some(g=>g.players.some(p=>p.id===id));
 function station(id,radius=3.01){
  const p=players[id];if(!p||p.gone||p.isNpc||!p.pos)return -1;
  let best=-1,distance=radius;
  [-4.6,-6.1,-7.6].forEach((z,i)=>{
   const d=Math.hypot(p.pos[0]-10.2,p.pos[2]-z);
   if(d<distance){best=i;distance=d;}
  });
  return best;
 }
 function cancel(inv,msg){
  if(!inv)return;
  clearTimeout(inv.timer);invites.delete(inv.from);invites.delete(inv.to);
  for(const id of [inv.from,inv.to])io.to(id).emit('dartInviteEnd',{msg});
 }
 function leave(id,reason='상대가 나갔어요'){
  cancel(invites.get(id),'신청이 취소됐어요');
  games.forEach(g=>{
   const member=g.players.find(p=>p.id===id);if(!member)return;
   const cancel=g.mode==='battle'&&g.players.length===2;
   g.players=cancel?[]:g.players.filter(p=>p.id!==id);
   emit(g,member.station,{reason:cancel?reason:'참가가 종료됐어요'});
  });
 }
 setInterval(()=>{
  for(const g of games)for(const p of g.players){
   if(!p.finished&&Date.now()-p.t>180000)leave(p.id,'대기 시간이 끝났어요');
  }
 },10000).unref();
 return s=>{
  games.forEach(g=>s.emit('dartState',state(g,0)));
  s.on('disconnect',()=>leave(s.id));
  s.on('dartLeave',()=>leave(s.id));
  // All physical cabinets share leaderboards. Reset historical records only.
  s.on('dartResetScores',(d,ack)=>{
   if(typeof ack!=='function')return;
   if(!isAdmin(d?.token))return ack({ok:false,error:'관리자만 가능'});
   const mode=boards[station(s.id,1.25)];
   if(!mode)return ack({ok:false,error:'다트 기계 앞으로 와 주세요'});
   if(d.mode!==mode)return ack({ok:false,error:'점수판 앞에서 다시 확인해 주세요'});
   // Each board ranks its mode across all three stations.
   records.forEach((rows,b)=>{records[b]=rows.filter(row=>key(row)!==mode);});
   save();
   for(const g of games)emit(g,0);
   ack({ok:true});
  });
  function listen(event,fn){
   s.on(event,(d,ack)=>{
    if(typeof ack!=='function')return;
    const pl=players[s.id];
    if(!pl||!Number.isInteger(d?.b)||d.b<0||d.b>2)return ack({ok:false,err:'나이트에 다시 입장해 주세요'});
    ack(fn(d,pl));
   });
  }
  const available=id=>id!==s.id&&station(id)>=0&&!busy(id)&&!invites.has(id);
  listen('dartList',()=>({ok:true,rows:Object.keys(players).filter(available).map(id=>({id,nick:players[id].nick}))}));
  listen('dartChallenge',({to,b},pl)=>{
   if(typeof to!=='string'||station(s.id)<0||!available(to)||busy(s.id)||invites.has(s.id)||battle.players.length)
    return {ok:false,err:'지금은 대결을 신청할 수 없어요'};
   if(Date.now()-(pl.challengeAt||0)<3000)return {ok:false,err:'잠시 후 다시 신청하세요'};
   pl.challengeAt=Date.now();
   const inv={to,from:s.id,b};
   inv.timer=setTimeout(()=>cancel(inv,'응답 시간이 지났어요'),20000);
   invites.set(to,inv);invites.set(s.id,inv);
   io.to(to).emit('dartInvite',{from:s.id,nick:pl.nick});
   return {ok:true};
  });
  listen('dartAnswer',({from,accept})=>{
   const inv=invites.get(s.id);
   if(!inv||inv.to!==s.id||from!==inv.from)return {ok:false,err:'만료된 신청이에요'};
   if(accept!==true){cancel(inv,'대결 신청이 거절됐어요');return {ok:true};}
   if(battle.players.length||[from,s.id].some(id=>busy(id)||station(id)<0)){
    cancel(inv,'대결을 시작할 수 없어요');return {ok:false,err:'대결을 시작할 수 없어요'};
   }
   cancel(inv,'');
   for(const id of [from,s.id])join(battle,id,players[id].nick).station=id===from?inv.b:station(id);
   emit(battle,inv.b);
   for(const p of battle.players)io.to(p.id).emit('dartMatch',{b:p.station,g:pub(battle)});
   return {ok:true};
  });
  listen('dartNew',({b,mode,lv},pl)=>{
   const g=games.find(q=>q.mode===mode);
   if(!g)return {ok:false,err:'모드를 선택하세요'};
   if(games.some(game=>game.players.some(p=>p.id===s.id)))return {ok:false,err:'진행 중인 게임을 종료해 주세요'};
   if(mode==='battle'||invites.has(s.id))return {ok:false,err:'대결 신청을 먼저 확인하세요'};
   const jp=join(g,s.id,pl.nick);jp.station=b;if(mode==='301')jp.lv=Math.min(10,Math.max(1,lv|0||1));emit(g,b);return {ok:true,g:pub(g)};
  });
  listen('dart',(d,pl)=>{
   const g=games.find(q=>q.players.some(p=>p.id===s.id&&p.station===d.b));
   const b=d.b,xy=project(d);
   if(!xy||!g||d.charge===undefined||d.phase===undefined)return {ok:false,err:'다시 던져 주세요'};
   if(Date.now()-(pl.dartT||0)<600)return {ok:false,err:'잠시만요'};
   const r=throwDart(g,s.id,xy.x,xy.y,pl.nick);
   if(!r.ok)return r;
   pl.dartT=Date.now();
   if(r.done&&r.me.cpu!==0&&(g.mode!=='battle'||r.result)){
    const rows=r.result?r.result.players:[r.done];
    const combined=records[b].concat(rows.map(p=>{const q=players[p.id];return {nick:p.nick,score:g.mode==='301'?p.count:p.score,mode:g.mode,rounds:g.rounds===Infinity?null:g.rounds,t:Date.now(),...(q&&typeof q.cid==='string'?{cid:q.cid}:{})};}));
    records[b]=[...Object.keys(names),'legacy'].flatMap(m=>rank(combined,m));save();
   }
   emit(g,b,{hit:{...xy,...r.hit,id:s.id,nick:pl.nick,total:r.me.score},result:r.result});
   return r;
  });
 };
}
module.exports={score,newGame,throwDart,pub,attach,rank,join};
