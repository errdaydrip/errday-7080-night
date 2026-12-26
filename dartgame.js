const {score,order,names,project}=require('./public/dart-rules');
const newGame=(rounds=3,mode='high')=>({mode,rounds:mode==='301'?Infinity:rounds===8?8:3,players:[],t:Date.now()});
const target=prev=>{
 const choices=order.filter(n=>n!==prev);
 return choices[Math.floor(Math.random()*choices.length)];
};
function join(g,id,nick){
 const p={id,nick,score:g.mode==='301'?301:0,round:1,thrown:0,count:0,t:Date.now()};
 if(g.mode==='hunter')p.target=target();
 g.players.push(p);g.t=p.t;return p;
}
function throwDart(g,id,x,y,nick){
 let p=g.players.find(q=>q.id===id);
 if(!p&&g.mode==='high'&&g.players.length<6)p=join(g,id,nick);
 if(!p||p.finished||g.mode==='battle'&&g.players.length!==2)return {ok:false,err:'참가 상태를 확인해 주세요'};
 g.t=p.t=Date.now();
 const hit=score(x,y);
 p.count++;p.thrown++;
 if(g.mode==='301'){
  if(hit.pts>p.score){hit.pts=0;hit.label='버스트';}
  p.score-=hit.pts;
 }else{
  if(g.mode==='hunter'){
   hit.pts=hit.n===p.target?25*hit.m:0;
   hit.label=hit.pts?'명중 ×'+hit.m:'실패';
   p.target=target(p.target);
  }
  p.score+=hit.pts;
 }
 if(p.thrown===3){p.thrown=0;p.round++;}
 const end=g.mode==='301'?p.score===0:p.round>g.rounds;
 let done=null,result=null;
 if(end){
  p.finished=true;done={nick:p.nick,score:p.score,count:p.count};
  if(g.mode==='battle'){
   if(g.players.every(q=>q.finished)){
    const [a,b]=g.players;
    result={players:pub(g).players,winner:a.score===b.score?null:(a.score>b.score?a:b).id};
    g.players=[];
   }
  }else g.players.splice(g.players.indexOf(p),1);
 }
 return {ok:true,hit,done,result,me:{...p},player:p.nick};
}
function pub(g){return {mode:g.mode,rounds:g.rounds,players:g.players.map(({t,...p})=>p)};}
const key=r=>r.mode|| (r.rounds===8?'legacy':'high');
function rank(rows,mode){
 return rows.filter(r=>key(r)===mode).sort((a,b)=>(mode==='301'?a.score-b.score:b.score-a.score)||a.t-b.t).slice(0,10);
}
function attach(io,players,records,save){
 const games=Object.keys(names).map(mode=>newGame(3,mode));
 function state(g,b,extra){
  const all=records.flat();
  const top={};
  for(const m of Object.keys(names))top[m]=rank(all,m).slice(0,6).map(r=>({nick:r.nick,total:r.score}));
  return {b,g:pub(g),top,...extra};
 }
 const emit=(g,b,extra)=>io.emit('dartState',state(g,b,extra));
 function leave(id,reason='상대가 나갔어요'){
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
  function listen(event,fn){
   s.on(event,(d,ack)=>{
    if(typeof ack!=='function')return;
    const pl=players[s.id];
    if(!pl||!Number.isInteger(d?.b)||d.b<0||d.b>2)return ack({ok:false,err:'나이트에 다시 입장해 주세요'});
    ack(fn(d,pl));
   });
  }
  listen('dartNew',({b,mode},pl)=>{
   const g=games.find(q=>q.mode===mode);
   if(!g)return {ok:false,err:'모드를 선택하세요'};
   if(games.some(game=>game.players.some(p=>p.id===s.id)))return {ok:false,err:'진행 중인 게임을 종료해 주세요'};
   if(mode==='battle'&&g.players.length>=2)return {ok:false,err:'사용 중인 기계예요'};
   join(g,s.id,pl.nick).station=b;emit(g,b);return {ok:true,g:pub(g)};
  });
  listen('dart',(d,pl)=>{
   const g=games.find(q=>q.players.some(p=>p.id===s.id&&p.station===d.b));
   const b=d.b,xy=project(d);
   if(!xy||!g)return {ok:false,err:'다시 던져 주세요'};
   if(Date.now()-(pl.dartT||0)<600)return {ok:false,err:'잠시만요'};
   const r=throwDart(g,s.id,xy.x,xy.y,pl.nick);
   if(!r.ok)return r;
   pl.dartT=Date.now();
   if(r.done&&(g.mode!=='battle'||r.result)){
    const rows=r.result?r.result.players:[r.done];
    const combined=records[b].concat(rows.map(p=>({nick:p.nick,score:g.mode==='301'?p.count:p.score,mode:g.mode,rounds:g.rounds===Infinity?null:g.rounds,t:Date.now()})));
    records[b]=[...Object.keys(names),'legacy'].flatMap(m=>rank(combined,m));save();
   }
   emit(g,b,{hit:{...xy,...r.hit,id:s.id,nick:pl.nick,total:r.me.score},result:r.result});
   return r;
  });
 };
}
module.exports={score,newGame,throwDart,pub,attach,rank,join};
