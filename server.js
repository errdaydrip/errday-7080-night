const zlibWZ=require('zlib');
const express=require('express'),http=require('http'),path=require('path'),fs=require('fs'),multer=require('multer');
const {Server}=require('socket.io');
const {parsePlaylistHtml}=require('./yt-playlist');
const links=require('./links');
const ytFail=require('./yt-fail');
const YTL=require('./yt-live');
let ytLiveChannel=null,ytLiveSubChannel=null,ytLiveSourceTouched=false; // 자동 감시 주소만 영구 저장
const Coast=require('./public/coast.js');
const RaceCore=require('./public/race-core.js');
const NightStreet=require('./public/night-street.js');
const skiPark=require('./public/ski-park');
const ROLLER=require('./public/roller.js');const ARCADE=require('./public/arcade.js');
const renderTraffic=require('./render-traffic').create(process.env);
const metamoa=require('./metamoa');
const PORT=process.env.PORT||8080, UP=path.join(__dirname,'uploads');
fs.mkdirSync(UP,{recursive:true});
const ADMIN_PW=process.env.ADMIN_PASSWORD||null; // Disable admin login when no password is configured.
const tokens=new Set();const isAdmin=t=>!!t&&tokens.has(t);
const app=express(),server=http.createServer(app),io=new Server(server,{maxHttpBufferSize:1e6,transports:['websocket','polling'],perMessageDeflate:process.env.WS_DEFLATE_OFF?false:{threshold:64,zlibDeflateOptions:{level:1},serverNoContextTakeover:false,clientNoContextTakeover:false}});
const {assets}=require('./delivery');
const publicRoot=path.join(__dirname,'public'),delivery=assets(publicRoot);
app.use((req,res,next)=>{
 res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 delivery.serve(req,res,next);
});
app.get('/race',(req,res)=>res.sendFile(path.join(publicRoot,'index.html')));
app.get('/hamsu',(req,res)=>res.sendFile(require('path').join(publicRoot,'hamsu.html')));
app.get('/muhan',(req,res)=>res.sendFile(require('path').join(publicRoot,'muhan.html')));
app.use(express.static(publicRoot));
app.use(express.json());
app.get('/health',(req,res)=>res.json({ok:true,remote:REMOTE.status(),uptime:process.uptime(),playing:music.playing,players:Object.keys(players).filter(id=>!players[id].isNpc).length,isDefault:!!music.isDefault,track:(music.playlist[music.index]||{}).title||null,ytLive:ytLiveDiag,liveMusic:!!liveMusicOn,npc:npc?npc.status():null}));
app.post('/admin/login',(req,res)=>{if(ADMIN_PW&&req.body&&req.body.password===ADMIN_PW){const t=require('crypto').randomBytes(16).toString('hex');tokens.add(t);return res.json({token:t});}res.status(401).json({error:'비밀번호가 틀렸어요'});});
app.use('/uploads',express.static(UP));
// ---- 유튜브: 링크 → 영상 ID 목록 (API 키 없이, 최선 노력) ----
function parseYT(u){try{const x=new URL(u);const list=x.searchParams.get('list');let v=x.searchParams.get('v');
 if(/youtu\.be$/.test(x.hostname))v=x.pathname.slice(1);if(/\/shorts\//.test(x.pathname))v=x.pathname.split('/')[2];return {list,v};}catch(e){return {};}}
async function ytTitle(id){try{const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id));if(r.ok)return (await r.json()).title;}catch(e){}return '유튜브 '+id;}
async function ytPlaylist(list){const r=await fetch('https://www.youtube.com/playlist?list='+encodeURIComponent(list)+'&hl=ko',{headers:{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36','Accept-Language':'ko'}});
 return parsePlaylistHtml(await r.text());}
// 재생목록 전체(제목+길이): YOUTUBE_API_KEY 있으면 공식 API, 없으면 페이지 파싱(최대 ~100곡). 테스트는 YT_MOCK_FILE
const isoDur=d=>{const m=/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d||'');return m?(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0):0;};
async function ytPlaylistFull(list){
 if(process.env.YT_MOCK_FILE){const j=JSON.parse(fs.readFileSync(process.env.YT_MOCK_FILE,'utf8'));if(!j[list])throw new Error('not found');return j[list];}
 const K=process.env.YOUTUBE_API_KEY;
 if(K){const out=[];let page='';do{const r=await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(list)}&key=${K}${page?'&pageToken='+page:''}`);const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||r.status);
   for(const it of j.items||[]){const id=it.snippet&&it.snippet.resourceId&&it.snippet.resourceId.videoId;if(id&&!/^(Deleted|Private) video$/.test(it.snippet.title))out.push({id,title:it.snippet.title});}page=j.nextPageToken;}while(page&&out.length<200);
  for(let i=0;i<out.length;i+=50){try{const r=await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${out.slice(i,i+50).map(o=>o.id).join(',')}&key=${K}`);const j=await r.json();for(const v of j.items||[]){const o=out.find(x=>x.id===v.id);if(o)o.dur=isoDur(v.contentDetails.duration);}}catch(e){}}
  return out;}
 const r=await fetch('https://www.youtube.com/playlist?list='+encodeURIComponent(list)+'&hl=ko',{headers:{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36','Accept-Language':'ko'}});
 return parsePlaylistHtml(await r.text());}
const PRESET_DEF=[{name:'7080mix',url:'https://www.youtube.com/playlist?list=PL1cIIyrjZ9L3YEUl8DAz_R6uTf2-80wWY'},{name:'뮤직비디오',url:'https://www.youtube.com/playlist?list=PLFHMiSLBhKxo'},{name:'탑골나이트',url:'https://www.youtube.com/playlist?list=PLak-Kzc3H_lQ'}];
let presets=PRESET_DEF.map(p=>({...p}));
async function addLink(req,res){if(!isAdmin(req.get('x-admin-token')))return res.status(403).json({error:'관리자만 추가 가능'});
 const url=String(req.body.url||'').slice(0,2000);const r=await links.resolve(url).catch(e=>({error:'링크 확인 실패: '+e.message}));
 if(r.error)return res.status(400).json({error:r.error});let items=[];const by=String(req.body.by||'관리자').slice(0,20);
 if(r.yt){const {list,v}=r.yt;try{if(list)items=await ytPlaylist(list);}catch(e){}
  if(!items.length&&v)items=[{id:v,title:null}];
  if(!items.length)return res.status(400).json({error:list?'재생목록을 읽지 못했어요 (비공개/믹스 목록은 안 될 수 있음)':'유튜브 링크를 확인해 주세요'});
  for(const it of items){if(!it.title)it.title=await ytTitle(it.id);}
  items=items.map(it=>({type:'yt',videoId:it.id,title:it.title}));}
 else items=r.items;
 music.cleared=false;if(music.isDefault){music.playlist=[];music.index=-1;music.isDefault=false;music.shuffle=false;played=new Set();}
 const stamp=Date.now();items.forEach((it,i)=>{it.title=String(it.title||'?').slice(0,200);music.playlist.push({...it,id:it.type+'_'+(it.videoId||'')+'_'+stamp+'_'+i,by});});
 if(music.index<0){music.index=music.playlist.length-items.length;music.playing=true;music.startedAt=Date.now();music.pausedAt=0;}
 broadcastMusic();res.json({added:items.length,service:r.service,title:items.length===1?items[0].title:undefined});}
app.post('/link',addLink);app.post('/youtube',addLink);
const {advance}=require('./playback');
// 투네이션 후원 전광판: 최근 후원 목록을 모두에게
const DON=require('./donations');let donList=[],tickerIdle='',tickerUrl=process.env.TOONATION_TICKER_URL||DON.DEFAULT_URL,donTicker=null;
let worldTime="auto"; // 관리자 선택: auto 또는 day/sunset/night 고정
let worldTimeAutoV1=false; // 자동 시간대 첫 배포 때 한 번만 자동으로 바꿈
// 자동: 매시 0~20분 주간, 20~30분 해질녘, 30~60분 야간 (벽시계 기준)
function autoWorldTime(now=new Date()){const m=now.getMinutes();return m<20?'day':m<30?'sunset':'night'}
const resolvedWorldTime=()=>worldTime==='auto'?autoWorldTime():worldTime;
let sentWorldTime=null;
function pushWorldTime(){const r=resolvedWorldTime();if(r!==sentWorldTime){sentWorldTime=r;io.emit('worldTime',r);}}
setInterval(pushWorldTime,5000).unref();
let clubOpen=true,rollerOpen=true;let rankUrl=DON.RANK_URL,rankData=null,rankWs=null,boards={ticker:true,rank:true};
const boardsPub=()=>({...boards,idle:tickerIdle});
function startRank(){if(rankWs)rankWs.stop();rankWs=process.env.TICKER_OFF||!boards.rank?null:DON.startRank({url:rankUrl,clean:t=>cleanText(t),onRank:r=>{rankData=r;save();io.emit('ranking',rankData);},log:m=>console.log(m)});}
let donAlert=null;
function weekStartKST(){const now=new Date(Date.now()+9*3600e3);const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.getTime()-9*3600e3;}
function pruneDon(){const ws=weekStartKST();donList=donList.filter(d=>d.t>=ws);}
function startTicker(){if(donTicker)donTicker.stop();donTicker=process.env.TICKER_OFF||!boards.ticker?null:DON.start({url:tickerUrl,clean:t=>cleanText(t),onDonation:(l,ds)=>{pruneDon();donList=[...ds,...donList].slice(0,10);save();io.emit('donations',donList);},log:m=>console.log(m)});
 if(donAlert)donAlert.stop();donAlert=process.env.TICKER_OFF?null:DON.startAlert({clean:t=>cleanText(t),onDonation:ds=>{pruneDon();donList=[...ds,...donList].slice(0,10);save();io.emit('donations',donList);},log:m=>console.log(m)});}
const STATE=process.env.STATE_FILE||path.join(__dirname,'data','state.json');
const dartRecs=[[],[],[]];
const REMOTE=require('./remote-state').create(process.env,m=>console.log(m)); // 곡 목록·게임 점수 등을 Upstash 에도 복사(채팅 제외)
async function restoreRemote(){try{if(!REMOTE.enabled)return;const s=await REMOTE.restore();if(STATE_HAD||!s)return;fs.mkdirSync(path.dirname(STATE),{recursive:true});fs.writeFileSync(STATE,s);load();console.log('state restored from Upstash');}catch(e){}}
const durations={}; // videoId 또는 mp3 id -> 초 (클라이언트가 알려줌)
const durOf=t=>t&&(t.dur||durations[t.type==='yt'?t.videoId:t.id]);
const {clean:cleanText,isBad}=require('./filter');
const STYLES=['basic','suit','disco','hanbok','aerobic'],HEX=/^#[0-9a-fA-F]{6}$/;const LOOKS=require('./public/looks.js');const look=p=>{const r=LOOKS.resolve(p);return{gender:r.gender,style:r.style,basicVariant:r.basicVariant,outfit:HEX.test(p.outfit)?p.outfit:'',top:r.top,bottom:r.bottom,acc:r.acc,hair:r.hair,hairColor:r.hairColor,face:r.face,beard:r.beard,...ROLLER.colours(p),skin:HEX.test(p.skin)?p.skin:''};};
const arcadeScores=require('./arcade-rankings').createRankings(ARCADE.GAMES,cleanText);
const players={}; // id -> {nick,gender,outfit,skin,style,pos,rot,seat}
const music={playlist:[],index:-1,playing:false,startedAt:0,pausedAt:0,shuffle:false};
let played=new Set(); // 랜덤 재생: 이미 튼 곡 id
function nextIndex(){const n=music.playlist.length;if(!n)return -1;if(!music.shuffle)return (music.index+1)%n;
 const cur=music.playlist[music.index];if(cur)played.add(cur.id);let left=music.playlist.map((t,i)=>i).filter(i=>!played.has(music.playlist[i].id)&&i!==music.index);
 if(!left.length){played=new Set(cur?[cur.id]:[]);left=music.playlist.map((t,i)=>i).filter(i=>i!==music.index);if(!left.length)return music.index;}
 return left[Math.floor(Math.random()*left.length)];}
let lastErrorSkipAt=0,errorSkipTimer=null;
function clearErrorSkipTimer(){if(errorSkipTimer){clearTimeout(errorSkipTimer);errorSkipTimer=null;}}
function skipAfterError(){
  errorSkipTimer=null;lastErrorSkipAt=Date.now();
  if(!music.playing||!music.playlist.length)return;
  music.index=nextIndex();music.startedAt=Date.now();music.pausedAt=0;music.playing=true;
  broadcastMusic();
}
const upload=multer({storage:multer.diskStorage({destination:UP,filename:(r,f,cb)=>cb(null,Date.now()+'_'+Math.random().toString(36).slice(2,7)+'.mp3')}),
 limits:{fileSize:30*1024*1024},fileFilter:(r,f,cb)=>cb(null,/audio|mpeg|mp3/i.test(f.mimetype)||/\.mp3$/i.test(f.originalname))});
app.post('/upload',(req,res,next)=>isAdmin(req.get('x-admin-token'))?next():res.status(403).json({error:'관리자만 업로드 가능'}),(req,res)=>upload.single('file')(req,res,err=>{
 if(err) return res.status(400).json({error:err.code==='LIMIT_FILE_SIZE'?'30MB 초과':String(err.message)});
 if(!req.file) return res.status(400).json({error:'mp3 파일만 가능'});
 const name=Buffer.from(req.file.originalname,'latin1').toString('utf8');
 const t={type:'mp3',id:req.file.filename,title:name.replace(/\.mp3$/i,''),url:'/uploads/'+req.file.filename,by:req.body.by||'?'};
 music.cleared=false;if(music.isDefault){music.playlist=[];music.index=-1;music.isDefault=false;music.shuffle=false;played=new Set();}
 music.playlist.push(t); if(music.index<0){music.index=music.playlist.length-1;music.playing=true;music.startedAt=Date.now();}
 broadcastMusic(); res.json(t);
}));
function save(){try{fs.mkdirSync(path.dirname(STATE),{recursive:true});const str=JSON.stringify({music,durations,played:[...played],presets,tickerUrl,donList,tickerIdle,rankUrl,rankData,boards,clubOpen,rollerOpen,worldTime,worldTimeAutoV1,arcadeScores:arcadeScores.export(),dartRecs,ytLiveChannel,ytLiveSubChannel,npc:npc?npc.settings():undefined});fs.writeFileSync(STATE,str);REMOTE.save(str);}catch(e){}}
function load(){try{const j=JSON.parse(fs.readFileSync(STATE,'utf8'));if(!ytLiveSourceTouched){ytLiveChannel=YTL.parseChannelLiveUrl(j.ytLiveChannel);ytLiveSubChannel=YTL.parseChannelLiveUrl(j.ytLiveSubChannel);if(ytLiveSubChannel===ytLiveChannel)ytLiveSubChannel=null;}if(j.worldTimeAutoV1){worldTimeAutoV1=true;if(['auto','day','sunset','night'].includes(j.worldTime))worldTime=j.worldTime;}else{worldTime='auto';}Object.assign(music,j.music);Object.assign(durations,j.durations||{});played=new Set(j.played||[]);if(Array.isArray(j.presets)&&j.presets.length===3)presets=j.presets;if(typeof j.tickerUrl==='string'&&DON.payloadOf(j.tickerUrl))tickerUrl=j.tickerUrl;if(typeof j.rankUrl==='string'&&DON.rankPayload(j.rankUrl))rankUrl=j.rankUrl;if(j.rankData&&Array.isArray(j.rankData.list))rankData=j.rankData;if(j.clubOpen===false)clubOpen=false;if(j.rollerOpen===false)rollerOpen=false;if(j.boards)boards={ticker:j.boards.ticker!==false,rank:j.boards.rank!==false};if(typeof j.tickerIdle==='string')tickerIdle=j.tickerIdle.slice(0,120);if(Array.isArray(j.donList))donList=j.donList.slice(0,10);pruneDon();if(!donList.some(d=>d.name==='디오'&&d.msg))donList.unshift({name:'디오',amount:5000,msg:'항상 감사합니다 고생하셨어요 _ _ )',t:Date.now()});if(j.npc)global.__npcSaved=j.npc;
 arcadeScores.restore(j.arcadeScores);
 try{if(Array.isArray(j.dartRecs))j.dartRecs.slice(0,3).forEach((rows,b)=>{if(Array.isArray(rows))dartRecs[b]=rows.filter(r=>r&&typeof r.nick==='string'&&Number.isFinite(r.score)).slice(0,50);});}catch(e){} /* 다트 기록 복원 */
 music.playlist=music.playlist.filter(t=>t.type!=='mp3'||fs.existsSync(path.join(UP,t.id)));if(music.index>=music.playlist.length)music.index=music.playlist.length?0:-1;}catch(e){}}
const STATE_HAD=fs.existsSync(STATE);load();pruneDon();
if(!donList.some(d=>d.name==='디오'&&d.msg))donList.unshift({name:'디오',amount:5000,msg:'항상 감사합니다 고생하셨어요 _ _ )',t:Date.now()});
startRank();startTicker();
const DEFAULT_LIST='PL1cIIyrjZ9L3YEUl8DAz_R6uTf2-80wWY';let defLoading=false;
async function ensureDefault(){if(music.playlist.length||defLoading||music.cleared)return; /* 관리자가 전체삭제했으면 기본목록 다시 안 채움 */defLoading=true;try{const items=await ytPlaylist(DEFAULT_LIST);
  if(items.length&&!music.playlist.length){music.playlist=items.map(it=>({type:'yt',id:'yt_'+it.id+'_def',videoId:it.id,title:it.title||'YouTube',by:'기본 재생목록'}));
   music.isDefault=true;music.shuffle=true;played=new Set();music.index=Math.floor(Math.random()*items.length);music.playing=true;music.startedAt=Date.now();music.pausedAt=0;broadcastMusic();fillTitles();}}
 catch(e){console.log('default playlist fail',e.message);}finally{defLoading=false;}}
async function fillTitles(){for(const t of music.playlist){if(!music.isDefault)return;if(t.title==='YouTube'){try{t.title=await ytTitle(t.videoId)||'YouTube';}catch(e){}}}broadcastMusic();}
setInterval(ensureDefault,60000).unref();
let timer=null;
let liveMusicOn=false,liveMusicId=null;
function tick(){if(liveMusicOn)return;const ch=advance(music,durOf,Date.now(),nextIndex);if(ch){io.emit('music',state());save();}schedule();}
function schedule(){clearTimeout(timer);const t=music.playlist[music.index],d=durOf(t);
 if(liveMusicOn)return;
 if(music.playing&&d)timer=setTimeout(tick,Math.max(500,music.startedAt+d*1000-Date.now()+300));}
const state=()=>{if(!liveMusicOn)advance(music,durOf,Date.now(),nextIndex);return {...music,durations,serverNow:Date.now(),liveVideoId:liveMusicOn?liveMusicId:null};};
function broadcastMusic(){if(!music.playlist.length)setTimeout(ensureDefault,0);io.emit('music',state());save();schedule();}
function pub(){const o={};for(const id in players){const {cid,seen,joinedAt,lastDrink,lastServe,lastAct,lastEat,gone,timer,isNpc,...r}=players[id];o[id]=r;}return o;}
function nickTaken(n,cid,sid){n=n.trim().toLowerCase();for(const id in players){const q=players[id];if(q.isNpc)continue;if(id!==sid&&q.cid!==cid&&q.nick.trim().toLowerCase()===n)return true;}return false;}
// 관리자 인증된 소켓에만 NPC id 목록을 보냄 (일반 클라이언트에는 NPC 여부가 절대 가지 않음)
const npcIdList=()=>Object.keys(players).filter(id=>players[id].isNpc&&!players[id].gone);
function sendNpcIds(sock){if(sock&&isAdmin(sock.data&&sock.data.adminToken))sock.emit('npcIds',npcIdList());}
function broadcastNpcIds(){const ids=npcIdList();for(const [,sock] of io.sockets.sockets)if(isAdmin(sock.data&&sock.data.adminToken))sock.emit('npcIds',ids);}
// Keep the counter and its popup on the same authoritative chat roster.
// 전체 채팅과 접속자 목록에 표시하는 위치만 통일한다.
function locLabel(pl){const p=pl?.pos;if(!p)return '나이트';
 if(RaceCore.inside(p[0]))return 'N타워';
 if(p[0]<-400)return '스키장';
 if(Coast.inside(p[0]))return '바닷가';
 return '나이트';}
function bcOnline(force){
 const groups={night:[],sea:[],ski:[],race:[]},all=[];
 for(const [id,p] of Object.entries(players))if(!p.gone){groups[chatSectionOf(p)].push([id,p.nick]);if(!p.isNpc)all.push([id,p.nick,locLabel(p)]);}
 const allVersion='all'+JSON.stringify(all);
 const versions={night:'night'+JSON.stringify(groups.night),sea:'sea'+JSON.stringify(groups.sea),ski:'ski'+JSON.stringify(groups.ski),race:'race'+JSON.stringify(groups.race)};
 for(const [id,sock] of io.sockets.sockets){
  const p=players[id];if(!p||p.gone||p.isNpc)continue;
  const section=chatSectionOf(p),rows=groups[section];
  if(force||sock.data.allOnlineVersion!==allVersion){sock.data.allOnlineVersion=allVersion;sock.emit('allOnline',all);}
  if(!force&&sock.data.onlineVersion===versions[section])continue;
  sock.data.onlineVersion=versions[section];
  sock.emit('online',rows.length,rows);
 }
}
setInterval(()=>bcOnline(false),1000).unref();
function sweep(){for(const id in players){if(players[id].isNpc)continue;const so=io.sockets.sockets.get(id);if((!so||!so.connected)&&!players[id].gone){const pl=players[id];delete players[id];io.emit('leave',id);io.emit('chat',{sys:true,text:pl.nick+' 님 퇴장',section:chatSectionOf(pl)});}}bcOnline();}
setInterval(sweep,15000).unref();
metamoa.start(()=>Object.values(players).filter(p=>!p.isNpc&&!p.gone).length);
const chatHist=[],allChatHist=[];
function chatSectionOf(pl){return RaceCore.inside(pl?.pos?.[0])?'race':pl?.pos?.[0]<-400?'ski':pl&&pl.pos&&Coast.inside(pl.pos[0])?'sea':'night';}
function deliverChat(msg,section){
 const out={...msg};delete out.section;
 for(const [id,sock] of io.sockets.sockets){
  const pl=players[id];
  if(!pl||pl.isNpc||pl.gone)continue;
  if(section!=='all'&&chatSectionOf(pl)!==section)continue;
  sock.emit('chat',out);
 }
}
function historyFor(section){return chatHist.filter(m=>(m.section||'night')===section).map(({section,...m})=>m);}
const chatEmitBase=io.emit.bind(io);
io.emit=(ev,msg,...rest)=>{
 if(ev!=='chat')return chatEmitBase(ev,msg,...rest);
 let section=msg&&msg.section;
 if(!section){
  if(msg&&msg.id&&players[msg.id])section=chatSectionOf(players[msg.id]);
  else if(msg&&msg.sys)section='night';
  else section='night';
 }
 deliverChat(msg||{},section);
 return io;
};
const chatSectionSeen=new Map();
setInterval(()=>{
 for(const [id,sock] of io.sockets.sockets){
  const pl=players[id];if(!pl||pl.isNpc||pl.gone)continue;
  const sec=chatSectionOf(pl);
  if(chatSectionSeen.get(id)===sec)continue;
  const had=chatSectionSeen.has(id);
  chatSectionSeen.set(id,sec);
  if(had)sock.emit('chatHistory',historyFor(sec));
 }
 for(const id of [...chatSectionSeen.keys()])if(!io.sockets.sockets.get(id))chatSectionSeen.delete(id);
},700).unref();
const GRACE_MS=+process.env.GRACE_MS||30000;
const HIDDEN_LEAVE_MS=+process.env.HIDDEN_LEAVE_MS||5*60*1000;
const BZ={x0:10.55,x1:11.4,z0:-1.6,z1:6.75},BAR_Z={};for(let k=0;k<5;k++)BAR_Z['BAR-'+k]=3-3.5+k*1.4;
const glasses={};const glassPub=()=>{const o={};for(const k in glasses)o[k]=glasses[k].type||'whiskey';return o;};
const life=require('./resort-service')(io,players,BAR_Z,glasses,glassPub,Coast);
const DRINKS=['soju','beer','whiskey','cocktail','cola','cider','coffee'];
const TABLES={Y1:[-7.6,16.4],Y2:[-3,16.4],Y3:[-7.6,20.2],Y4:[-3,20.2],Y5:[2.2,19.6],T1:[-7,-4,2.4],T2:[-7,2,2.4],T3:[-7,7.5,2.4],T4:[4.5,6,2.4],T5:[0,8.5,2.4],T6:[-2.5,3.5,2.4]};for(const t of ROLLER.tables)TABLES[t.id]=[t.x,t.z,1.8];Coast.tables.forEach(({x,z},i)=>TABLES['B'+(i+1)]=[x,z,2]);for(let i=0;i<3;i++)TABLES['S'+(i+1)]=[-483,255+i*4];const tables={};for(const k in TABLES)tables[k]={items:[null,null,null,null],t:0};
const PICK={soju:{x:-0.7,z:21.5,r:1.8},beer:{x:-0.7,z:21.5,r:1.8}};for(const f of ['dakbal','kkom','fish','squid'])PICK[f]={x:0.8,z:16.0,r:2.4};PICK.chicken={x:-11.6,z:20.5,r:2.4};PICK.hoe={x:-11.6,z:15,r:2.4};
const usesPub=()=>{const o={};for(const k in tables)o[k]=tables[k].items.map(i=>i?i.u:0);return o;};const tablePub=()=>{const o={};for(const k in tables)o[k]=tables[k].items.map(i=>i?i.k:null);return o;};
const FOODS=['dakbal','kkom','fish','squid','chicken','hoe','fruit','ramen','tteokbokki'],MAX_ITEMS=4,USES=6; /* 음식·술 한 개당 6번 */
function useItem(tb,kind){const t=tables[tb],i=t.items.findIndex(x=>x&&x.k===kind);if(i<0)return false;if(--t.items[i].u<=0)t.items[i]=null;t.t=Date.now();(io.emit('tableUses',usesPub()),io.emit('table',tablePub()));return true;}
// 웨이터 리필: 서버가 일을 정하고 모두에게 같은 시각으로 알림 → 모든 화면에서 같은 웨이터가 같은 테이블로 감
const {refill:wRefill,needs:wNeeds}=require('./waiter');const W_WALK=+process.env.WAITER_WALK_MS||5000,W_PLACE=+process.env.WAITER_PLACE_MS||1500,W_DELAY=process.env.REFILL_DELAY_MS!==undefined?+process.env.REFILL_DELAY_MS:20000;
const waiterJobs=[null,null];
function waiterTick(){const n=Date.now();for(let w=0;w<waiterJobs.length;w++){if(waiterJobs[w])continue;
  const busy=waiterJobs.filter(Boolean).map(j=>j.table);const tb=Object.keys(tables).filter(k=>k[0]==='T'&&!busy.includes(k)&&wNeeds(tables[k].items)&&n-tables[k].t>=W_DELAY).sort((a,b)=>tables[a].t-tables[b].t)[0];if(!tb)return;
  const job={w,table:tb,t0:n,walk:W_WALK,place:W_PLACE};waiterJobs[w]=job;io.emit('waiterJob',job);
  setTimeout(()=>{const t=tables[tb];t.items=wRefill(t.items,USES);t.t=Date.now();io.emit('tableUses',usesPub());io.emit('table',tablePub());},W_WALK+W_PLACE/2).unref();
  setTimeout(()=>{waiterJobs[w]=null;},W_WALK*2+W_PLACE+200).unref();}}
// 야장 알바: 포차 테이블에 앉은 손님 주문 → 가져와서 테이블에 놓음 (서버 시계 기준, 한 명이 순서대로)
const ALBA_HOME=[0.2,18.4],ALBA_SP=+process.env.ALBA_SPEED||2.6,ALBA_PICK=+process.env.ALBA_PICK_MS||800,ALBA_PLACE=+process.env.ALBA_PLACE_MS||1000;
const ORDER_ANJU=['dakbal','kkom','fish','squid','chicken','hoe'],ORDER_DRINK=['soju','beer'];
const ALBA_SRC=k=>k==='soju'||k==='beer'?[-0.7,20.7]:k==='chicken'?[-10.5,20.5]:k==='hoe'?[-10.5,15]:[0.8,16.9];
const albaWorkers={beach:{queue:[],job:null},pocha:{queue:[],job:null},roller:{queue:[],job:null}};
let albaSeq=0;
function albaPending(tb){const worker=albaWorkers[tb[0]==='B'?'beach':tb[0]==='R'?'roller':'pocha'];return worker.queue.filter(o=>o.table===tb).length+(worker.job&&worker.job.table===tb&&!worker.job.done?1:0);}
function albaNext(venue='pocha'){
 const worker=albaWorkers[venue];if(worker.job||!worker.queue.length)return;
 const roller=venue==='roller',o=worker.queue.shift(),n=Date.now(),src=venue==='beach'?(o.kind==='soju'||o.kind==='beer'?[Coast.fridge.x,Coast.fridge.z+1.45]:[190,26.25]):roller?ROLLER.STAFF.source:ALBA_SRC(o.kind),c=TABLES[o.table];
 const home=venue==='beach'?[192,27.35]:roller?ROLLER.STAFF.home:ALBA_HOME,speed=roller?ALBA_SP*1.8:ALBA_SP;
 const dx=src[0]-c[0],dz=src[1]-c[1],l=Math.hypot(dx,dz)||1;
 const to=roller?ROLLER.tables.find(t=>t.id===o.table).service:[+(c[0]+dx/l).toFixed(2),+(c[1]+dz/l).toFixed(2)];
 const ms=(a,b)=>Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/speed*1000);
 const j={...o,t0:n,home,src,to,c:[c[0],c[1]],leg1:ms(home,src),pick:ALBA_PICK,leg2:ms(src,to),place:ALBA_PLACE,leg3:ms(to,home)};
 if(roller){
  j.route2=[src,[17,to[1]],to];j.route3=[to,[17,to[1]],[17,32],home];
  j.leg2=j.route2.slice(1).reduce((sum,p,i)=>sum+ms(j.route2[i],p),0);
  j.leg3=j.route3.slice(1).reduce((sum,p,i)=>sum+ms(j.route3[i],p),0);
 }
 if(venue==='beach'){
  const aisle=c[0]+(c[0]===195?-2:2);
  j.to=[aisle,c[1]];
  j.route2=[src,[aisle,27.35],j.to];j.route3=[j.to,[aisle,27.35],home];
  j.leg2=ms(src,j.route2[1])+ms(j.route2[1],j.to);
  j.leg3=ms(j.to,j.route3[1])+ms(j.route3[1],home);
 }
 worker.job=j;io.emit(venue==='beach'?'beachAlbaJob':roller?'rollerAlbaJob':'albaJob',j);
 setTimeout(()=>{
  const t=tables[j.table],i=t.items.indexOf(null);j.done=true;
  if(i>=0){t.items[i]={k:j.kind,u:USES,by:j.by};t.t=Date.now();io.emit('tableUses',usesPub());io.emit('table',tablePub());}
  io.emit('albaDone',{id:j.id,by:j.by,ok:i>=0,kind:j.kind,table:j.table});
 },j.leg1+j.pick+j.leg2+j.place/2).unref();
 setTimeout(()=>{worker.job=null;albaNext(venue);},j.leg1+j.pick+j.leg2+j.place+(roller||venue==='beach'?j.leg3:0)).unref();
}
if(!process.env.WAITER_OFF)setInterval(waiterTick,+process.env.WAITER_TICK_MS||4000).unref();
const pochaTable=seat=>{const w=/^SNOWCAFE-(\d)-/.exec(seat||'');if(w)return tables['S'+(+w[1]+1)]?'S'+(+w[1]+1):null;const m=/^([YTRB]\d)-/.exec(seat||'');return m&&tables[m[1]]?m[1]:null;};
function canDrink(seat,type){if(BAR_Z[seat]!==undefined)return !!glasses[seat]&&(glasses[seat].type||'whiskey')===type;if(type==='whiskey'||type==='cocktail')return false;const tb=pochaTable(seat);if(tb)return tables[tb].items.some(i=>i&&i.k===type);return false;}
setInterval(()=>{const n=Date.now();let ch=false;for(const k in tables)if(tables[k].items.some(Boolean)&&n-tables[k].t>1200000){tables[k].items=[null,null,null,null];ch=true;}if(ch)(io.emit('tableUses',usesPub()),io.emit('table',tablePub()));},10000).unref();
setInterval(()=>{const n=Date.now();let ch=false;for(const k in glasses)if(n-glasses[k].t>60000){delete glasses[k];ch=true;}if(ch)io.emit('glasses',glassPub());},2000).unref();
// 위치는 이동마다 바로 보내지 않고 0.1초마다 바뀐 사람만 묶어서 한 번에 방송 (N² 메시지 → 틱당 1개)
const skateTimes=new WeakMap();
const dirty=new class extends Set {
 add(id){
  const p=players[id];
  if(p?.isNpc&&p.rollerSkates)skateTimes.set(p,Date.now());
  return super.add(id);
 }
}();
const r2=v=>Math.round(v*100)/100;
// 나이트 문 닫힘 때 막는 클럽 안 위치. 바닷가 오락실과 스키장은 제외
const inClosedClub=pos=>!RaceCore.inside(pos[0])&&pos[2]<12&&!NightStreet.alley.contains(pos[0],pos[2])&&!ARCADE.beach.inside(pos[0],pos[2])&&!(pos[0]<-400);
function ejectClubPlayer(id){
 const pl=players[id];if(!pl)return;
 pl.pos=[-3.3,0,14.5];pl.seat=null;pl.dance=0;dirty.add(id);
 io.to(id).emit('accessPosition',{pos:pl.pos,rollerSkates:false});io.emit('seat',{id,seat:null});
}
// 구역별 전송: 나이트(롤러장·오락실 포함)와 바다는 서로 보이지 않으므로, 접속자가 있는 구역의 캐릭터 이동·테이블 정보만 보냄.
const venueOf=p=>RaceCore.inside(p?.pos?.[0])?'race':p?.pos?.[0]<-400?'ski':p?.pos?.[0]>100?'sea':'night';
const venueSeen=new Map();
function venueTargets(venue){const out=[];for(const [id,sock] of io.sockets.sockets){const pl=players[id];if(!pl||pl.isNpc){if(venue==='night')out.push(sock);continue;}if(venueOf(pl)===venue)out.push(sock);}return out;}
// 스키장 NPC 의 등장·모습·자리·퇴장은 스키장에 있는 접속자에게만 보냄 (나이트·바다에는 보내지 않음)
const skiNpcSent=new Set();
{
 const prevEmit=io.emit.bind(io);
 io.emit=(ev,...args)=>{
  let id=null;
  if(ev==='player'&&args[0]&&typeof args[0]==='object')id=args[0].id;
  else if(ev==='seat'&&args[0]&&typeof args[0]==='object')id=args[0].id;
  else if(ev==='leave'&&typeof args[0]==='string')id=args[0];
  if(id!=null){
   const p=players[id];
   if(p&&p.isNpc&&venueOf(p)==='ski')skiNpcSent.add(id);
   const skiOnly=p?(p.isNpc&&venueOf(p)==='ski'):(ev==='leave'&&skiNpcSent.has(id));
   if(skiOnly){for(const sock of venueTargets('ski'))sock.emit(ev,...args);if(ev==='leave')skiNpcSent.delete(id);return io;}
  }
  return prevEmit(ev,...args);
 };
}
function emitVenue(venue,volatile,ev,args){if(!io.sockets)return (volatile?io.volatile:io).emit(ev,...args);for(const sock of venueTargets(venue))(volatile?sock.volatile:sock).emit(ev,...args);}
function tableVenue(o,venue){const r={};if(venue==='race')return r;for(const k in o)if(venue==='ski'?k[0]==='S':k[0]!=='S'&&(k[0]==='B')===(venue==='sea'))r[k]=o[k];return r;}
{
 const emitAll=typeof io.emit==='function'?io.emit.bind(io):null;
 io.emit=(ev,...args)=>{
  if(ev==='table'||ev==='tableUses'){for(const v of ['night','sea','ski','race'])for(const sock of venueTargets(v))sock.emit(ev,tableVenue(args[0]||{},v));return io;}
  return emitAll?emitAll(ev,...args):io;
 };
}
// Seats in the resort share the club seat protocol. One attendant serves tables in order.
const snowSeats={},snowMeals={};const snowPending=[];
const skiTopZ=-306;
for(const x of [-24,-7,7,22,36])for(const i of [-1,1]){
 snowSeats['SNOWREST-'+x+'-'+(i+1)]=[-500+x+i*.73,x<20?32.3:skiTopZ-15.7,x<20?60:120];
}
for(let i=0;i<3;i++){
 snowSeats['SNOWCAB-'+(i+1)]=[-495+(i?-.6:.35),273+(i===1?-.38:.38)];
 for(const side of [-1,1])snowSeats['SNOWCAFE-'+i+'-'+(side+1)]=[-483+side*1.08,255+i*4];
}
function refreshMeals(){
 let changed=false;
 for(const [seat,m] of Object.entries(snowMeals)){
  const p=players[m.id];
  if(Date.now()>=m.start+3750||(p&&p.gone&&Date.now()>=m.start+3750)){delete snowMeals[seat];changed=true}
 }
 if(changed)emitVenue('ski',false,'snowMeals',[snowMeals,Date.now()]);
}
function syncVenue(sock,venue){
 if(venue==='race'){for(const [id,p] of Object.entries(players))if(!p.gone&&venueOf(p)==='race'&&id!==sock.id)sock.emit('player',{id,...pub()[id]});sock.emit('race:state',racing.publicState());}
 if(venue==='ski')sock.emit('snowMeals',snowMeals,Date.now());
 if(venue==='ski')for(const [id,p] of Object.entries(players)){
  if(!p.gone&&venueOf(p)==='ski')sock.emit('skiKit',id,p.skiKit||'',p.snowColor||0,p.snowLeft===true);
  if(Number.isInteger(p.iceColor))sock.emit('iceSkate',id,p.iceColor);
 }
 if(venue==='ski')for(const [id,p] of Object.entries(players)){
  // 스키장으로 들어온 접속자에게 스키장 캐릭터(스키장 NPC 포함) 정보를 보냄
  if(p.gone||venueOf(p)!=='ski'||id===sock.id)continue;
  const {cid,seen,joinedAt,lastDrink,lastServe,lastAct,lastEat,gone,timer,isNpc,...r}=p;sock.emit('player',{id,...r});
 }
 const a=[],skaters=[],samples=[];
 for(const id in players){
  const p=players[id];if(!p||p.gone||venueOf(p)!==venue)continue;
  const timed=p.isNpc&&p.rollerSkates&&!p.seat&&ROLLER.inside(p.pos[0],p.pos[2]);
  (timed?skaters:a).push(id,r2(p.pos[0]),r2(p.pos[1]),r2(p.pos[2]),r2(p.rot),p.dance|0);
  if(timed)samples.push(skateTimes.get(p)??Date.now(),p.rollerMotion||'idle');
 }
 if(a.length)sock.emit('m',a);
 for(const other of venueTargets(venue))if(other.id!==sock.id&&other.data.smokeOrigin&&other.data.smokeVenue===venue)sock.emit('beachSmoke',other.id,venue);
 if(venue==='ski'){sock.emit('tableUses',tableVenue(usesPub(),venue));sock.emit('table',tableVenue(tablePub(),venue));return;}
 if(skaters.length)sock.emit('m',skaters,samples);
 sock.emit('tableUses',tableVenue(usesPub(),venue));sock.emit('table',tableVenue(tablePub(),venue));
 if(venue==='sea')sock.emit('beachCars',bumperCars,null,Date.now());
}
setInterval(()=>{
 // 구역을 옮기거나 다시 들어온 접속자에게 그 구역의 최신 상태를 바로 보냄
 for(const [id,sock] of io.sockets?.sockets||[]){
  const pl=players[id];if(!pl||pl.isNpc)continue;
  const v=venueOf(pl);
  if(venueSeen.get(id)===v)continue;
  const had=venueSeen.has(id);venueSeen.set(id,v);
  if(had)syncVenue(sock,v);
 }
 for(const id of [...venueSeen.keys()])if(!io.sockets?.sockets.get(id))venueSeen.delete(id);
 if(!dirty.size)return;
 const groups={night:{a:[],skaters:[],samples:[]},sea:{a:[],skaters:[],samples:[]},ski:{a:[],skaters:[],samples:[]},race:{a:[],skaters:[],samples:[]}};
 for(const id of dirty){
  const p=players[id];if(!p||p.gone)continue;
  const g=groups[venueOf(p)];
  const timed=p.isNpc&&p.rollerSkates&&!p.seat&&ROLLER.inside(p.pos[0],p.pos[2]);
  const batch=timed?g.skaters:g.a;
  batch.push(id,r2(p.pos[0]),r2(p.pos[1]),r2(p.pos[2]),r2(p.rot),p.dance|0);
  if(timed)g.samples.push(skateTimes.get(p)??Date.now(),p.rollerMotion||'idle');
 }
 dirty.clear();
 for(const v of ['night','sea','ski','race']){
  const g=groups[v];
  if(g.a.length)emitVenue(v,true,'m',[g.a]);
  // Retain the 6-field wire format for clients still on the previous build.
  if(g.skaters.length)emitVenue(v,false,'m',[g.skaters,g.samples]);
 }
},100).unref();
const bans=[];const BAN_MS=+process.env.BAN_MS||600000;const ipOf=so=>String(so.handshake.headers['x-forwarded-for']||so.handshake.address||'').split(',')[0].trim();
setInterval(refreshMeals,1000).unref();
const banned=(cid,ip,nick)=>{const n=Date.now();for(let i=bans.length-1;i>=0;i--)if(bans[i].until<n)bans.splice(i,1);return bans.find(b=>b.cid===cid||b.nick===nick||(process.env.BAN_IP==='1'&&ip&&b.ip===ip));};
const connectDarts=require('./dartgame').attach(io,players,dartRecs,save,isAdmin);
/* 🎱 당구: 서버가 물리 계산(결정적) → 모두에게 샷(각도·세기·결과) 보내 같은 장면 재생 */
const POOL=require('./public/pool.js');const poolMax=()=>pool.kind==='carom'?2:4;const POOL_POS=[[-9,-7.6],[-9,-10.4]],CAROM_GOAL=+(process.env.CAROM_GOAL||10);const pools=['pool','carom'].map(kind=>({kind,balls:kind==='carom'?POOL.rackCarom():POOL.rack(),players:[],turn:0,groups:{},scores:{},queue:[],forfeits:[],shots:0,votes:{},deadline:0,busy:0,msg:'',over:null,t:Date.now()}));let pool=pools[0];const useT=t=>{t=t===1?1:0;pool=pools[t];return t;};
const poolPub=()=>({t:pools.indexOf(pool),kind:pool.kind,mode:pool.mode||(pool.kind==='carom'?'4':'8'),max:poolMax(),goal:CAROM_GOAL,balls:pool.balls,players:pool.players.map(p=>({id:p.id,nick:p.nick})),turn:pool.turn,scores:pool.scores,groups:pool.groups,bih:!!pool.bih,queue:pool.queue.map(q=>({id:q.id,nick:q.nick})),shots:pool.shots,forfeits:pool.forfeits,votes:Object.keys(pool.votes),left:pool.deadline?Math.max(0,pool.deadline-Date.now()):0,msg:pool.msg,over:pool.over});
function poolReset(keep){pool.balls=pool.kind==='carom'?POOL.rackCarom(pool.mode):POOL.rack();pool.turn=0;pool.scores={};pool.groups={};pool.bih=false;pool.forfeits=[];pool.shots=0;pool.votes={};pool.deadline=Date.now()+POOL_TURN;pool.msg='';pool.over=null;if(!keep)pool.players=[];}
function poolLeave(id){let any=false;for(const P of pools){pool=P;if(poolLeave1(id)){any=true;io.emit('poolState',poolPub());}}return false&&any;}
function poolLeave1(id){const qi=pool.queue.findIndex(p=>p.id===id);if(qi>=0)pool.queue.splice(qi,1);const i=pool.players.findIndex(p=>p.id===id);if(i<0)return qi>=0;const lf=pool.players[i];if(!pool.over)pool.forfeits.push({nick:lf.nick,score:pool.scores[lf.id]||0});pool.players.splice(i,1);if(pool.players.length<2){const o=pool.players[0];if(o&&!pool.over){pool.over={win:o.nick,forfeit:lf.nick};pool.deadline=0;pool.msg=`🏳 ${lf.nick} 기권패 · 🏆 ${o.nick} 우승`;io.emit('poolWin',poolPub());const P0=pool;setTimeout(()=>{pool=P0;if(pool.over&&pool.over.forfeit===lf.nick){poolNext(pool.players.slice());io.emit('poolState',poolPub());}},6000);}else if(!o)poolNext([]);}else{if(pool.turn>i)pool.turn--;pool.turn%=pool.players.length;pool.deadline=Date.now()+POOL_TURN;delete pool.votes[lf.id];pool.msg=`🏳 ${lf.nick} 기권패 · 차례: ${pool.players[pool.turn].nick}`;}return true;}
const poolInv={},POOL_TURN=+(process.env.POOL_TURN_MS||15000);
setInterval(()=>{for(const P of pools){if(P.players.length<2||P.over||!P.deadline||Date.now()<P.deadline||Date.now()<P.busy)continue;pool=P;const was=P.players[P.turn];P.turn=(P.turn+1)%P.players.length;P.bih=false;P.deadline=Date.now()+POOL_TURN;P.msg=`⏰ ${was.nick} 시간 초과 → 차례: ${P.players[P.turn].nick}`;io.emit('poolState',poolPub());}},500);
function poolNext(prev){const M=poolMax(),q=pool.queue.splice(0,M);let pl=q;if(q.length===1)pl=q.concat((prev||[]).filter(p=>players[p.id]&&!q.some(x=>x.id===p.id))).slice(0,M);poolReset();if(pl.length>=2){pool.players=pl.map(p=>({id:p.id,nick:p.nick}));pool.msg=`🎱 다음 게임 시작! 차례: ${pool.players[0].nick}`;for(const p of pool.players)io.to(p.id).emit('poolStart',{t:0});}else pool.queue.unshift(...q);}/* targetId -> {from,t} */
function caromShot(id,a,p,sx,sy){const pl=pool.players[pool.turn];if(!pl||pl.id!==id)return{ok:false,err:'내 차례가 아니에요'};if(pool.over)return{ok:false,err:'게임 끝'};if(Date.now()<pool.busy)return{ok:false,err:'공이 아직 움직여요'};
 a=+a;p=+p;if(!Number.isFinite(a)||!Number.isFinite(p))return{ok:false};p=Math.max(.05,Math.min(1,p));const cue=pool.turn%2,opp=1-cue;const before=POOL.clone(pool.balls);const r=POOL.simulate(before,a,p,{carom:true,cue,sx,sy});
 let keep=false,msg='',over=null;const sc=pool.scores;
 if(pool.mode!=='3'&&r.hits.includes(opp)){sc[id]=Math.max(0,(sc[id]||0)-1);msg=`❌ ${pl.nick} 상대 공 맞힘 (파울 -1)`;}
 else if(pool.mode==='3'){if(r.hits.includes(opp)&&r.hits.includes(2)&&r.c2>=3){sc[id]=(sc[id]||0)+1;keep=true;msg=`👍 ${pl.nick} 3쿠션 성공 +1 (${sc[id]}점) · 한 번 더!`;if(sc[id]>=CAROM_GOAL){over={win:pl.nick};msg=`🏆 ${pl.nick} ${CAROM_GOAL}점 달성! 우승`;}}else msg=r.hits.length>=2?`${pl.nick} 쿠션 ${r.c2}번 (3번 필요)`:'';}
 else if(r.hits.includes(2)&&r.hits.includes(3)){sc[id]=(sc[id]||0)+1;keep=true;msg=`👍 ${pl.nick} +1 (${sc[id]}점) · 한 번 더!`;if(sc[id]>=CAROM_GOAL){over={win:pl.nick};msg=`🏆 ${pl.nick} ${CAROM_GOAL}점 달성! 우승`;}}
 pool.balls=r.balls;if(!keep&&!over)pool.turn=(pool.turn+1)%pool.players.length;if(!over&&!keep)msg=(msg?msg+' · ':'')+`다음: ${pool.players[pool.turn].nick}`;
 pool.msg=msg;pool.over=over;pool.shots++;pool.t=Date.now();pool.busy=Date.now()+r.steps/240*1000+300;pool.deadline=over?0:pool.busy+POOL_TURN;
 return{ok:true,shot:{by:id,nick:pl.nick,a,p,before,cue,carom:true,sx,sy},msg,over};}
function eightShot(id,a,p,sx,sy){const pl=pool.players[pool.turn];if(!pl||pl.id!==id)return{ok:false,err:'내 차례가 아니에요'};if(pool.over)return{ok:false,err:'게임 끝'};if(Date.now()<pool.busy)return{ok:false,err:'공이 아직 움직여요'};
 a=+a;p=+p;if(!Number.isFinite(a)||!Number.isFinite(p))return{ok:false};p=Math.max(.05,Math.min(1,p));const before=POOL.clone(pool.balls);const r=POOL.simulate(before,a,p,{sx,sy});
 const team=i=>i%2,T=team(pool.turn),G=pool.groups;const pk=r.pocketed,scratch=pk.includes(0),eight=pk.includes(8),objs=pk.filter(n=>n!==0&&n!==8);
 const names=t=>pool.players.filter((q,i)=>team(i)===t).map(q=>q.nick).join(', ');const left=g=>r.balls.filter(o=>!o.in&&POOL.kind(o.n)===g).length;
 if(G[T]===undefined&&objs.length&&!scratch&&pool.shots>0){const g=POOL.kind(objs[0]);G[T]=g;G[1-T]=g==='solid'?'stripe':'solid';}
 const mine=G[T];const own=objs.filter(n=>mine?POOL.kind(n)===mine:true);for(const q of pool.players)pool.scores[q.id]=pool.scores[q.id]||0;pool.scores[id]+=own.length;
 let keep=!scratch&&own.length>0,msg='',over=null;const gname=g=>g==='solid'?'솔리드(1~7)':'스트라이프(9~15)';
 if(eight){const cleared=mine&&left(mine)===0&&!scratch;if(cleared){over={win:names(T)};msg=`🎱 8번 마무리! 🏆 ${over.win} 우승`;}else{over={win:names(1-T)||'없음'};msg=`💥 ${pl.nick} 8번 공 먼저 넣음 → 패배 · 🏆 ${over.win} 우승`;}}
 else if(scratch)msg='⚠️ 파울: 흰 공 빠짐';else if(r.firstHit===null)msg='⚠️ 파울: 아무 공도 못 맞힘';else if(own.length)msg=`👍 ${pl.nick} ${own.length}개 넣음 · 한 번 더!`;
 if(!over&&G[T]&&objs.length&&own.length===objs.length&&!msg.includes('내 공'))msg+=` (내 공: ${gname(G[T])})`;
 pool.balls=r.balls;if(scratch&&!over)POOL.spotCue(pool.balls);if(!keep&&!over)pool.turn=(pool.turn+1)%pool.players.length;
 if(!over&&!keep&&!scratch)msg=(msg?msg+' · ':'')+`다음: ${pool.players[pool.turn].nick}`;
 pool.bih=!over&&(scratch||r.firstHit===null);if(pool.bih)msg+=' · 🖐 '+pool.players[pool.turn].nick+' 흰 공 자유 배치';pool.msg=msg;pool.over=over;pool.shots++;pool.t=Date.now();pool.busy=Date.now()+r.steps/240*1000+300;pool.deadline=over?0:pool.busy+POOL_TURN;
 return{ok:true,shot:{by:id,nick:pl.nick,a,p,before,sx,sy},msg,over};}
const STRAIGHT_GOAL=+(process.env.STRAIGHT_GOAL||8);
function straightShot(id,a,p,sx,sy){const pl=pool.players[pool.turn];if(!pl||pl.id!==id)return{ok:false,err:'내 차례가 아니에요'};if(pool.over)return{ok:false,err:'게임 끝'};if(Date.now()<pool.busy)return{ok:false,err:'공이 아직 움직여요'};
 a=+a;p=+p;if(!Number.isFinite(a)||!Number.isFinite(p))return{ok:false};p=Math.max(.05,Math.min(1,p));const before=POOL.clone(pool.balls);const r=POOL.simulate(before,a,p,{sx,sy});
 const pk=r.pocketed,scratch=pk.includes(0),objs=pk.filter(n=>n!==0),foul=scratch||r.firstHit===null;const sc=pool.scores;let keep=false,msg='',over=null;
 if(foul){sc[id]=Math.max(0,(sc[id]||0)-1);msg=`❌ ${pl.nick} 파울 (${scratch?'흰 공 빠짐':'아무 공도 못 맞힘'}) -1`;}
 else if(objs.length){sc[id]=(sc[id]||0)+objs.length;keep=true;msg=`👍 ${pl.nick} +${objs.length} (${sc[id]}점) · 한 번 더!`;}
 pool.balls=r.balls;if(scratch)POOL.spotCue(pool.balls);const left=pool.balls.filter(o=>!o.in&&o.n!==0).length;
 if((sc[id]||0)>=STRAIGHT_GOAL){over={win:pl.nick};msg=`🏆 ${pl.nick} ${STRAIGHT_GOAL}점 달성! 우승`;}
 else if(!left){const best=Math.max(...pool.players.map(q=>sc[q.id]||0));over={win:pool.players.filter(q=>(sc[q.id]||0)===best).map(q=>q.nick).join(', ')};msg=`공이 다 들어감 · 🏆 ${over.win} 우승 (${best}점)`;}
 if(!keep&&!over)pool.turn=(pool.turn+1)%pool.players.length;if(!over&&!keep)msg=(msg?msg+' · ':'')+`다음: ${pool.players[pool.turn].nick}`;
 pool.bih=!over&&(foul);if(pool.bih)msg+=' · 🖐 '+pool.players[pool.turn].nick+' 흰 공 자유 배치';pool.msg=msg;pool.over=over;pool.shots++;pool.t=Date.now();pool.busy=Date.now()+r.steps/240*1000+300;pool.deadline=over?0:pool.busy+POOL_TURN;
 return{ok:true,shot:{by:id,nick:pl.nick,a,p,before,sx,sy},msg,over};}
function poolShot(id,a,p,sx,sy){sx=Math.max(-1,Math.min(1,+sx||0));sy=Math.max(-1,Math.min(1,+sy||0));if(pool.kind==='carom')return caromShot(id,a,p,sx,sy);if(pool.mode==='s')return straightShot(id,a,p,sx,sy);return eightShot(id,a,p,sx,sy);const pl=pool.players[pool.turn];if(!pl||pl.id!==id)return{ok:false,err:'내 차례가 아니에요'};if(pool.over)return{ok:false,err:'게임 끝'};if(Date.now()<pool.busy)return{ok:false,err:'공이 아직 움직여요'};
 a=+a;p=+p;if(!Number.isFinite(a)||!Number.isFinite(p))return{ok:false};p=Math.max(.05,Math.min(1,p));const before=POOL.clone(pool.balls);const r=POOL.simulate(before,a,p,{sx,sy});
 const pk=r.pocketed,scratch=pk.includes(0),eight=pk.includes(8),objs=pk.filter(n=>n!==0&&n!==8);pool.scores[id]=(pool.scores[id]||0)+objs.length;
 let keep=!scratch&&objs.length>0,msg='',over=null;
 if(eight){const rest=r.balls.filter(o=>!o.in&&o.n!==0&&o.n!==8).length;const early=rest>0||scratch;
  const cand=pool.players.filter(q=>!(early&&q.id===id));const best=Math.max(...cand.map(q=>pool.scores[q.id]||0),0);const win=cand.filter(q=>(pool.scores[q.id]||0)===best).map(q=>q.nick);
  over={win:win.join(', ')||pl.nick};msg=(early?`🎱 ${pl.nick} 8번 공 먼저 넣음 → 탈락! `:`🎱 8번 마무리! `)+`🏆 ${over.win} 승리 (${best}개)`;}
 else if(scratch)msg='⚠️ 흰 공 빠짐! 다시 놓고 차례 넘김';else if(objs.length)msg=`👍 ${pl.nick} ${objs.length}개 넣음 · 한 번 더!`;
 pool.balls=r.balls;if(scratch&&!over)POOL.spotCue(pool.balls);if(!keep&&!over)pool.turn=(pool.turn+1)%pool.players.length;
 if(!over&&!keep&&!scratch)msg=`다음: ${pool.players[pool.turn].nick}`;
 pool.msg=msg;pool.over=over;pool.shots++;pool.t=Date.now();pool.busy=Date.now()+r.steps/240*1000+300;pool.deadline=over?0:pool.busy+POOL_TURN;
 return{ok:true,shot:{by:id,nick:pl.nick,a,p,before,sx,sy},msg,over};}
let npc=null;
const rollerSocial=require('./roller-social').create({io,players,dirty,isNpcTrainLeader:id=>!!npc?.isUserTrainLeader(id),stopNpcTrain:id=>!!npc?.stopUserTrain(id)}); // 🤖 NPC 손님 (아래에서 생성)

let ytLiveManual=null,ytLiveLast='';
let ytLiveDiag={at:0,active:false,videoId:null,why:null,http:null,bytes:0,url:null,err:null};
function makeYtMonitor(name){
  let last='';
  return YTL.createLiveMonitor({disabled:!!process.env.YT_LIVE_OFF,onChange:(st,diag)=>{
    refreshYtDiag();
    const key=JSON.stringify([diag.why,diag.videoId,diag.err]);
    if(key!==last){last=key;console.log('yt-live',name,st.status,diag.videoId||'',diag.why,diag.err||'');}
    ytLiveBroadcast();
  }});
}
const ytMonitor=makeYtMonitor('main'),ytSubMonitor=makeYtMonitor('sub');
function ytLivePub(){
  const main=ytMonitor.snapshot(),sub=ytSubMonitor.snapshot(),channels={main,sub};
  if(ytLiveManual)return {active:true,videoId:ytLiveManual,manual:true,mode:'video',status:'live',channelUrl:YTL.CHANNEL_URL,channels};
  const st=YTL.selectLiveChannel(main,sub);
  return {...st,channelUrl:st.channelUrl||YTL.CHANNEL_URL,manual:false,mode:st.channelUrl?'channel':'off',channels};
}
function refreshYtDiag(){
  const selected=ytLivePub().selected;
  const main=ytMonitor.diagnostic(),sub=ytSubMonitor.diagnostic();
  ytLiveDiag={...(selected==='sub'?sub:main),main,sub};
}
function pollYtChannels(){
  if(ytLiveChannel&&!ytLiveManual)void ytMonitor.poll();
  if(ytLiveSubChannel&&!ytLiveManual)void ytSubMonitor.poll();
}
function setYtLiveSource(channel,sub,video){
  ytLiveChannel=channel;ytLiveSubChannel=sub;ytLiveManual=video;
  ytMonitor.setChannel(channel);ytSubMonitor.setChannel(sub);refreshYtDiag();
  ytLiveBroadcast(true);save();pollYtChannels();
}
// 유튜브 라이브 중에는 재생목록 시계를 멈춰 두고, 방송이 끝나면 멈춘 위치부터 원래 음악을 이어 재생
function syncLiveMusic(){
  const st=ytLivePub(),id=st.active&&st.videoId?st.videoId:null;
  if(id){
    if(!liveMusicOn){
      advance(music,durOf,Date.now(),nextIndex);
      liveMusicOn=true;liveMusicId=id;
      if(music.playing&&music.index>=0)music.pausedAt=Math.max(0,Date.now()-music.startedAt);
      clearTimeout(timer);clearErrorSkipTimer();
      broadcastMusic();
    }else if(liveMusicId!==id){liveMusicId=id;broadcastMusic();}
  }else if(liveMusicOn){
    liveMusicOn=false;liveMusicId=null;
    if(music.playing&&music.index>=0)music.startedAt=Date.now()-(music.pausedAt||0);
    broadcastMusic();
  }
}
function ytLiveBroadcast(force){
  const st=ytLivePub(),key=JSON.stringify(st);
  if(!force&&key===ytLiveLast)return;
  ytLiveLast=key;io.emit('ytLive',st);
  syncLiveMusic();
}
// 등록한 채널만 감시: 접속자 수와 관계없이 서버에서 5분마다 한 번 확인.
setInterval(pollYtChannels,5*60*1000).unref();
const npcTable={kinds:tb=>tables[tb]?tables[tb].items.filter(Boolean).map(i=>i.k):[],
 menu:tb=>tb[0]==='R'?ROLLER.MENU.slice():['Y','B'].includes(tb[0])?ORDER_ANJU.concat(ORDER_DRINK):[],
 canOrder:tb=>{if(!tables[tb]||!/^[YRB]/.test(tb))return false;const w=albaWorkers[tb[0]==='B'?'beach':tb[0]==='R'?'roller':'pocha'];return w.queue.length<2&&tables[tb].items.filter(i=>!i).length>albaPending(tb);},
 order:(id,nick,tb,kind)=>{if(!npcTable.canOrder(tb)||!npcTable.menu(tb).includes(kind))return false;const venue=tb[0]==='B'?'beach':tb[0]==='R'?'roller':'pocha',w=albaWorkers[venue];w.queue.push({id:++albaSeq,by:id,nick,table:tb,kind});if(venue==='pocha')io.emit('albaQueue',w.queue.length);albaNext(venue);return true;},
 items:tb=>tables[tb]?tables[tb].items:[],
 pending:(tb,by)=>Object.values(albaWorkers).some(w=>w.queue.some(o=>o.table===tb&&o.by===by)||!!(w.job&&w.job.table===tb&&w.job.by===by&&!w.job.done)),
 realOwner:by=>{const q=by&&players[by];return !!q&&!q.isNpc&&!q.gone;},
 consumeItem:(id,tb,it)=>{const t=tables[tb],i=t?t.items.indexOf(it):-1;if(i<0)return false;if(--it.u<=0)t.items[i]=null;t.t=Date.now();io.emit('tableUses',usesPub());io.emit('table',tablePub());if(FOODS.includes(it.k))io.emit('eat',{id,kind:it.k});else io.emit('drink',{id,type:it.k});return true;},
 consume:(id,tb,kind,use)=>{if(!tables[tb]||!tables[tb].items.some(i=>i&&i.k===kind))return false;if(use&&!useItem(tb,kind))return false;if(FOODS.includes(kind))io.emit('eat',{id,kind});else io.emit('drink',{id,type:kind});return true;}};
npc=require('./npc').create({io,players,dirty,onRoster:()=>broadcastNpcIds(),look,cleanText,chatHist,table:npcTable,getRollerOpen:()=>rollerOpen,getSong:()=>liveMusicOn?'유튜브 라이브 방송':((music.playlist[music.index]||{}).title||''),getLive:()=>!!(liveMusicOn||ytLivePub().active),getClubOpen:()=>clubOpen,getMusicPlaying:()=>!!(music.playing||liveMusicOn),onUserTrainStart:id=>rollerSocial.promote(id),log:m=>console.log(m)});
const motionStore=require('./npc-record-store').create(process.env,STATE,npc);
motionStore.load();
if(global.__npcSaved){npc.restore(global.__npcSaved);delete global.__npcSaved;}
// 바다 NPC: 나이트와 같은 AI 두뇌 NPC 시스템(npc.js)을 바다 구역 전용으로 하나 더 돌림. 채팅·기록·대화 맥락은 구역별로 분리.
const seaNpc=require('./npc').create({section:'sea',ai:npc.ai,io,players,dirty,onRoster:()=>broadcastNpcIds(),look,cleanText,chatHist,getSong:()=>liveMusicOn?'유튜브 라이브 방송':((music.playlist[music.index]||{}).title||''),getLive:()=>!!(liveMusicOn||ytLivePub().active),getClubOpen:()=>true,getRollerOpen:()=>false,getMusicPlaying:()=>!!(music.playing||liveMusicOn),holdMeal:id=>coastMealHold.has(id),log:m=>console.log(m)});
seaNpc.restore(npc.settings());
setInterval(()=>{const a=npc.settings(),b=seaNpc.settings();if(a.enabled!==b.enabled||a.target!==b.target)seaNpc.setConfig({enabled:a.enabled,target:a.target});},2000).unref();
const skiMealHold=new Set();
// 스키장 NPC: 나이트·바다와 같은 AI 두뇌 NPC 시스템(npc.js)을 스키장 구역 전용으로 하나 더 돌림(나이트와 같은 목표 인원, 기본 6~8명). 채팅·기록·대화 맥락은 구역별로 분리.
const skiNpc=require('./npc').create({section:'ski',ai:npc.ai,io,players,dirty,onRoster:()=>broadcastNpcIds(),look,cleanText,chatHist,getSong:()=>liveMusicOn?'유튜브 라이브 방송':((music.playlist[music.index]||{}).title||''),getLive:()=>!!(liveMusicOn||ytLivePub().active),getClubOpen:()=>true,getRollerOpen:()=>false,getMusicPlaying:()=>!!(music.playing||liveMusicOn),holdMeal:id=>skiMealHold.has(id),log:m=>console.log(m)});
skiNpc.restore(npc.settings());
setInterval(()=>{const a=npc.settings(),b=skiNpc.settings();if(a.enabled!==b.enabled||a.target!==b.target)skiNpc.setConfig({enabled:a.enabled,target:a.target});},2000).unref();
// 스키장 NPC 이동: 스키·보드 착용 → 리프트 → 정상 → 슬로프 카빙 하강 → 하단 활주, 가끔 매점 테이블에서 휴식
const skiGuests=[],SNOW_NPC_MENU=['ramen','tteokbokki','coffee','cola'];
const SKX=-500,skiGround=z=>.3*Math.max(0,Math.min(200,248-z)),skiGround3=z=>120*Math.max(0,Math.min(1,(248-z)/(248-skiTopZ)));
// 최상급 하프파이프 높이(public/ski.js feature와 동일)
const skiPipe=(x,z)=>{const q=Math.abs(x+26);if(q>9||z<=52||z>=244)return 0;const t=Math.max(0,Math.min(1,Math.min(z-52,244-z)/14));return 3.7*Math.pow(Math.max(0,(q-2)/7),2)*t*t*(3-2*t);};
const skiLiftClear=t=>{const e=Math.min(t,1-t),k=Math.max(0,Math.min(1,e/.08));return .15+4.7*(k*k*(3-2*k));};
const skiIsNpc=id=>{const p=players[id];return !!p&&p.isNpc&&skiNpc.isNpc(id);};
const skiRnd=(a,b)=>a+Math.random()*(b-a),skiPick=a=>a[Math.floor(Math.random()*a.length)];
const lxOf=x=>x-SKX,W=(a,b)=>[SKX+a,b]; // 로컬 좌표(택시 중심 lx 5, z 273, 대여샵 뒤쪽 끝, 렌탈샵 -6,271) ↔ 월드 좌표
// 베이스 산책 지점: 택시·매점 테이블·카운터·남쪽 렌탈샵(-6,271)에서 떨어진 열린 곳만
const SKI_BASE=[W(-6,254.5),W(-9,257),W(-8.5,260),W(-10,261),W(-2,257),W(3,256),W(-9,263),W(-4,265),W(2,265.5),W(13.5,266),W(13.5,258.5),W(-9.5,266.5),W(-8,254),W(26,258),W(34,260)];
const SKI_PEAK=[[-500,38],[-506,40],[-494,41],[-512,36],[-489,36],[-524,40],[-500,33],[-486,38]];
// 장애물 + 안전 여유(약 0.5m) — 렌탈샵(-6,271) 남쪽 위치 반영
function skiBlocked(a,b,peak){return peak?[-24,-7,7].some(v=>Math.abs(a-v)<2.2&&Math.abs(b-32.2)<1.1):
(a>14.48&&a<21.18&&b<253.1)||(Math.abs(a-17)<1.0&&[255,259,263].some(v=>Math.abs(b-v)<1.0))||(Math.abs(a+6)<4.7&&b>267.4)||(!peak&&skiRinkFence(a,b))||(!peak&&b<=248.6&&Math.abs(a+51)<12.4)||(!peak&&b<=249.4&&Math.abs(a+37.6)<1.9);}
// 쇼트트랙 스케이트장(대여샵 서쪽, x -56.5~-12.5, z 268~290) 보드. 앞쪽 가운데 입구와 앞쪽 양쪽 모서리 입구만 통과
function skiRinkFence(a,b){const x0=-56.5,x1=-12.5,z0=268,z1=290,r=11,cx=(x0+x1)/2,cz=(z0+z1)/2,hx=(x1-x0)/2-r,hz=(z1-z0)/2-r;
 const qx=Math.abs(a-cx)-hx,qz=Math.abs(b-cz)-hz,d=Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-r;
 if(Math.abs(d)>=.6||(b<z0+1.2&&a>-36.5&&a<-32.5))return false;
 const s=a>cx?1:-1,t=Math.atan2(b-cz,a-(cx+s*hx));
 return !((a-cx)*s>hx&&Math.abs(t-(s>0?-Math.PI/4:-Math.PI*3/4))<.27);}
// 눈썰매 탑승 중 위치는 썰매장(x -62~-40, z 48~248) 안으로 제한
function skiSledPos(pos){const z=Math.max(48,Math.min(267,pos[2]));const g=skiGround(z)+.06;return [SKX+Math.max(-62,Math.min(-40,pos[0]-SKX)),Math.max(g,Math.min(g+6,pos[1])),z];}
function skiInArea(a,b,peak){return peak?(a>=-36&&a<=20&&b>=29&&b<=49):
 (a>=-58&&a<=45&&b<=293&&(b>=250||(Math.abs(a-10)<3&&b>=246.5)));}
const skiFree=(a,b,peak)=>skiInArea(a,b,peak)&&!skiBlocked(a,b,peak);
// 0.1m 간격으로 검사: 0.3m 간격이면 대여샵 모서리(-1.3,267.4)를 비스듬히 스치는 경로를 통과로 보고, 실제 이동 한 걸음은 모서리에 막혀 제자리에 멈춤
function skiSegClear(ax,az,bx,bz,peak){const d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/.1));
 for(let i=0;i<=n;i++){const t=i/n;if(!skiFree(lxOf(ax+(bx-ax)*t),az+(bz-az)*t,peak))return false;}return true;}
// 경유 지점(열린 통로): 택시 북쪽·남쪽·좌우 통로 + 3코스 착지 연결 통로
const SKI_VIA=[W(-34.5,265.6),W(-34.5,270.6),W(-34.5,279),W(-46,279),W(-24,279),W(-9,264),W(-11,258),W(-11,261),W(-2,258.5),W(3.5,258.5),W(13.5,258.5),W(14,262),W(13.5,266),W(3,266.3),W(-3,265.5),W(3.5,255),W(-8,258),W(-2,262),W(22,258.5),W(22,266),W(30,260)];
function skiRoute(ax,az,bx,bz,peak){
 if(skiSegClear(ax,az,bx,bz,peak))return [[bx,bz]];
 if(peak)return [[bx,bz]];
 const nodes=[[ax,az],[bx,bz],...SKI_VIA.filter(([x,z])=>skiFree(lxOf(x),z,false))];
 const N=nodes.length,dist=Array(N).fill(Infinity),prev=Array(N).fill(-1),done=Array(N).fill(false);dist[0]=0;
 for(let k=0;k<N;k++){let u=-1;for(let i=0;i<N;i++)if(!done[i]&&(u<0||dist[i]<dist[u]))u=i;if(u<0||dist[u]===Infinity)break;done[u]=true;
  for(let v=0;v<N;v++)if(!done[v]&&skiSegClear(nodes[u][0],nodes[u][1],nodes[v][0],nodes[v][1],false)){const d=dist[u]+Math.hypot(nodes[v][0]-nodes[u][0],nodes[v][1]-nodes[u][1]);if(d<dist[v]){dist[v]=d;prev[v]=u;}}}
 if(dist[1]===Infinity)return [[bx,bz]];
 const path=[];for(let v=1;v!==0;v=prev[v])path.unshift(nodes[v]);return path;
}
function skiKit(id,kit){const p=players[id];if(!p||p.skiKit===kit)return;p.skiKit=kit;p.snowColor=p.snowColor||0;emitVenue('ski',false,'skiKit',[id,kit,p.snowColor]);}
function skiSnowOrder(id,kind){
 const pl=players[id],seat=pl?.seat,tb=pochaTable(seat);
 if(!pl||venueOf(pl)!=='ski'||!tb||tb[0]!=='S'||!SNOW_NPC_MENU.includes(kind))return false;
 if(tables[tb].items.filter(i=>!i).length<=snowPending.filter(o=>o.table===tb).length)return false;
 const now=Date.now(),start=Math.max(now,...Object.values(snowMeals).map(o=>o.start+3750));
 const order={id:++albaSeq,by:id,table:tb,kind,seat,start};snowPending.push(order);
 snowMeals[seat]={id,kind,start};emitVenue('ski',false,'snowMeals',[snowMeals,Date.now()]);
 setTimeout(()=>{const i=snowPending.indexOf(order);if(i>=0)snowPending.splice(i,1);
  const t=tables[tb],slot=t.items.indexOf(null);
  if(slot>=0){t.items[slot]={k:kind,u:USES,by:order.by};t.t=Date.now();io.emit('tableUses',usesPub());io.emit('table',tablePub());}
 },Math.max(0,start+1875-now)).unref();
 return true;
}
const skiSeatTaken=id=>Object.values(players).some(o=>!o.gone&&o.seat===id);
function skiCafeSeats(){return Object.keys(snowSeats).filter(k=>k.startsWith('SNOWCAFE-')).map(k=>{const i=+k.split('-')[1],sd=+k.split('-')[2]-1,x=-483+sd*1.08;return {id:k,table:'S'+(i+1),x,z:255+i*4,yaw:-sd*Math.PI/2,stand:[x,255+i*4+1.12]};});}
// 목표까지 경로를 따라 이동. 도착하면 true.
function skiGo(g,p,tx,tz,peak,speed){
 const key=tx.toFixed(1)+','+tz.toFixed(1)+','+(peak?1:0);
 if(g.goalKey!==key||!g.path){g.goalKey=key;g.path=skiRoute(p.pos[0],p.pos[2],tx,tz,peak);}
 while(g.path.length>1&&Math.hypot(g.path[0][0]-p.pos[0],g.path[0][1]-p.pos[2])<.35)g.path.shift();
 const [wx,wz]=g.path[0],dx=wx-p.pos[0],dz=wz-p.pos[2],len=Math.hypot(dx,dz);
 if(len<.3){if(g.path.length>1){g.path.shift();return false;}g.path=null;return true;}
 const step=Math.min((speed||g.speed)*.1,len),nx=p.pos[0]+step*dx/len,nz=p.pos[2]+step*dz/len;
 if(!skiFree(lxOf(nx),nz,peak)&&skiFree(lxOf(p.pos[0]),p.pos[2],peak)){
  g.path=null;g.goalKey=null;g.stuck=(g.stuck||0)+1;
  if(g.stuck>30){g.stuck=0;const open=peak?SKI_PEAK:SKI_BASE;const q=open.slice().sort((a,b)=>Math.hypot(a[0]-p.pos[0],a[1]-p.pos[2])-Math.hypot(b[0]-p.pos[0],b[1]-p.pos[2]))[0];g.detour=[q[0],q[1]];}
  return false;
 }
 p.pos[0]=nx;p.pos[2]=nz;p.rot=Math.atan2(dx,dz);p.pos[1]=peak?60:0;p.dance=0;dirty.add(g.id);g.stuck=0;
 return false;
}
// 멈춘 NPC 를 주변(0.6~3m)에서 지금 위치와 직선으로 트여 있고 사방 0.35m 도 트인 가장 가까운 지점으로 옮김
function skiUnstick(g,p,peak){
 const x=p.pos[0],z=p.pos[2];let best=null,bd=Infinity;
 for(let r=.6;r<=3.01;r+=.4)for(let k=0;k<16;k++){const a=k*Math.PI/8,nx=x+Math.cos(a)*r,nz=z+Math.sin(a)*r;
  if(!skiFree(lxOf(nx),nz,peak)||![[.35,0],[-.35,0],[0,.35],[0,-.35]].every(([dx,dz])=>skiFree(lxOf(nx+dx),nz+dz,peak)))continue;
  if(!skiSegClear(x,z,nx,nz,peak))continue;
  const d=Math.hypot(nx-x,nz-z);if(d<bd){bd=d;best=[nx,nz];}}
 if(!best){const open=(peak?SKI_PEAK:SKI_BASE).slice().sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z))[0];best=[open[0],open[1]];}
 p.pos[0]=best[0];p.pos[2]=best[1];dirty.add(g.id);
}
// 스키장 NPC: 가끔 스케이트장이나 눈썰매장을 이용
const SKI_RINK_SPOTS=[W(-46,279),W(-24,279),W(-35,275),W(-35,284),W(-42,283),W(-28,275)];
const skiWave=skiPark.sledWave;
// Ski invitations belong to the caller. Participants retain the same choice until release.
function skiInvitation(text){
 const t=text.normalize('NFC').replace(/[\s~!?.,ㅋㅎ。！？]/gu,'');
 if(!/^(?:자|이제|그럼|우리)*(?:모두|다들|전부|다같이|얘들아|여러분|친구들|다모여)/.test(t)||/안타|말자|말고|말아|마세요|하지마|타지마|모이지마|오지마|싫어/.test(t))return '';
 if(/해산|각자|그만|끝내자/.test(t))return 'stop';
 if(!/(?:하자|해요|합시다|타자|타요|타자고|탑시다|타보자|가자|놀자|내려가자|와|와봐|와라|와줘|오세요|모여|모여라|모이자|집합|타세요)(?:요)?$/.test(t))return '';
 return /썰매/.test(t)?'sled':/스케이트|빙상|링크/.test(t)?'rink':/보드/.test(t)?'board':/스키/.test(t)?'ski':'here';
}
function skiRelease(g,p){
 const call=g.call;if(!call)return;
 delete g.call;g.wait=0;g.stillN=0;g.path=g.goalKey=g.detour=null;
 if(g.mode==='sledRide'){g.play.wait=0;return;}
 if(g.mode==='rink'){g.play.left=2;return;}
 if(g.mode==='summit'){g.target=skiPick(SKI_PEAK);return;}
 if(g.mode==='toTop3'){g.target=W(g.course,skiTopZ);return;}
 skiNextBase(g);
}
function skiGroupCommand(id,text){
 const pl=players[id],kind=skiInvitation(text);
 if(!kind||!pl||pl.isNpc||venueOf(pl)!=='ski')return false;
 for(const g of skiGuests){
  const p=players[g.id];if(!p||p.gone)continue;
  if(g.call?.id===id)skiRelease(g,p);
  if(kind==='stop'||g.call||Math.random()>=.7)continue;
  if(g.meal){g.meal=null;skiMealHold.delete(g.id);if(p.seat){p.seat=null;io.emit('seat',{id:g.id,seat:null});}}
  if(p.seat)continue;
  const color=p.skiKit==='sled'?(g.play?.color??0):p.snowColor||0;
  p.snowColor=color;g.wait=g.stillN=g.stuck=g.airTick=0;g.nextJump=g.detour=g.path=g.goalKey=g.play=null;
  g.call={id,kind,until:Date.now()+180000,color,stage:'',offset:0};
  if(kind==='ski'||kind==='board')g.gear=kind;
 }
 const group=skiGuests.filter(g=>g.call?.id===id);
 group.forEach((g,i)=>g.call.offset=(i%2?1:-1)*(1.45+Math.floor(i/2)*1.42));
 return true;
}
function skiGroupStep(g,p){
 const c=g.call,leader=players[c.id];
 if(!leader||leader.gone||venueOf(leader)!=='ski'||Date.now()>c.until){skiRelease(g,p);return;}
 const [wx,y,z]=leader.pos,x=wx-SKX,kit=leader.skiKit||'',off=c.offset;
 const bound=(a,l,h)=>Math.min(h,Math.max(l,a));
 const set=(a,b,h,rot=0)=>{p.pos=[SKX+a,h,b];p.rot=rot;p.dance=0;dirty.add(g.id);};
 const stage=c.kind==='sled'||kit==='sled'?'sled':c.kind==='rink'||(Math.hypot(Math.max(0,Math.abs(x+34.5)-11),z-279)<11)?'rink':
  kit.endsWith('Lift')?(z<36?'peak2':'peak'):z<=skiTopZ||z<16&&y>60.3||x>=21.5&&z<245&&y>0?'peak2':z<=48||z<246&&y>0?'peak':'base';
 const entering=c.stage!==stage;
 if(entering){c.stage=stage;g.path=g.goalKey=g.detour=null;}
 if(stage==='sled'){
  if(entering){
   const a=-51+off;
   g.mode='sledRide';g.play={x:a,z:49.5,vx:0,vz:3,wait:0,color:c.color};
   set(a,49.5,skiGround(49.5)+skiWave(49.5)+.06);
   p.snowColor=4096+Math.floor(Math.random()*8);p.skiKit='';
   skiKit(g.id,'sled');
  }
  if(kit==='sled'&&z>49.55&&z<246.5&&Math.abs(x+51)<12){delete g.call;g.play.group=true;skiPlayStep(g,p);}
  return;
 }
 if(entering){p.snowColor=c.color;skiKit(g.id,stage==='rink'?'':g.gear);}
 if(stage==='rink'){
  if(entering){g.mode='rink';g.play={left:20,target:skiPick(SKI_RINK_SPOTS)};set(-34.5+off,271,0);}
  if(z>268&&z<290&&x<-12.5&&x>-56.5){
   g.play.target=W(bound(x+off,-48,-21),bound(z,273,285));g.play.left=20;skiPlayStep(g,p);
  }
  return;
 }
 if(stage==='base'){
  const a=bound(x+off,-56,43),b=bound(z+1.5,250,289);
  if(entering){if(p.pos[2]<249||p.pos[1]>1||!skiFree(lxOf(p.pos[0]),p.pos[2],false))set(-4+off,257,0);g.mode='base';}
  const dest=skiFree(a,b,false)?W(a,b):W(bound(x,-53,41),bound(z+3,253,266));
  if(skiGo(g,p,...dest,false,5.6)===true){p.rot=Math.atan2(wx-p.pos[0],z-p.pos[2]);dirty.add(g.id);}
  return;
 }
 const high=stage==='peak2',start=high?skiTopZ:48;
 const course=high?(x>=21.5?34:-4):x<-15?-26:0;
 const a=bound(x+off,course-8,course+8),b=bound(z+1,start-10,start-1);
 g.mode=high?'toTop3':'summit';g.course=course;
 if(entering||Math.abs(lxOf(p.pos[0])-a)>13)set(a,b,high?120:60);
 if(kit.endsWith('Lift'))return;
 if(z>start+.015){
  delete g.call;g.mode='down';g.speed2=8;g.weave=g.slot*1.4;g.amp=.52;g.freq=.061;
  set(a,start,high?120:60);return;
 }
 const dx=a-lxOf(p.pos[0]),dz=b-p.pos[2],len=Math.hypot(dx,dz);
 if(len>.12){const k=Math.min(1,.56/len);set(lxOf(p.pos[0])+dx*k,p.pos[2]+dz*k,high?120:60,Math.atan2(dx,dz));}
 else if(p.rot!==0){p.rot=0;dirty.add(g.id);}
}
function skiGroupHeight(x,z){
 if(z>=16)return skiGround(z);
 const h=60+60*(16-z)/(16-skiTopZ);
 let bump=0;
 for(const ramp of skiPark.free)bump=Math.max(bump,skiPark.surface(ramp,x,z));
 if(z>-36&&z< -10){const t=(z+18)/8;bump=Math.max(bump,3.8*(t<0?((z+36)/18)**2:1-t*t*(3-2*t)));}
 return h+bump;
}
function skiPlayStep(g,p){
 const mv=(tx,tz,sp)=>{const dx=tx-p.pos[0],dz=tz-p.pos[2],len=Math.hypot(dx,dz);if(len<.35)return true;const st=Math.min(sp*.1,len);p.pos[0]+=st*dx/len;p.pos[2]+=st*dz/len;p.rot=Math.atan2(dx,dz);dirty.add(g.id);return false;};
 const back=()=>{if(p.skiKit==='sled'&&g.play&&g.play.color!==undefined)p.snowColor=g.play.color;p.pos[1]=0;skiKit(g.id,g.gear);g.mode='base';g.legs=0;g.target=skiPick(SKI_BASE);g.wait=4;g.path=null;g.goalKey=null;g.play=null;};
 if(g.mode==='toRink'){
  if(skiGo(g,p,SKX-34.5,265.6,false)){g.mode='rinkIn';g.play={left:skiRnd(18,35),target:skiPick(SKI_RINK_SPOTS)};g.path=null;g.goalKey=null;}
  return;
 }
 if(g.mode==='rinkIn'){if(mv(SKX-34.5,271.2,2.6)){g.mode='rink';}return;}
 if(g.mode==='rink'){
  g.play.left-=.1;
  if(g.play.left<=0){g.mode='rinkOut';return;}
  if(mv(g.play.target[0],g.play.target[1],2.4+(g.speed-1.6)))g.play.target=skiPick(SKI_RINK_SPOTS);
  return;
 }
 if(g.mode==='rinkOut'){if(!g.play.exit){if(mv(SKX-34.5,271.2,2.6))g.play.exit=true;return;}if(mv(SKX-34.5,265.4,2.6))back();return;}
 if(g.mode==='toSled'){
  if(skiGo(g,p,SKX-37.6,252.2,false)){
   g.mode='sledRide';g.play={x:-51+skiRnd(-5,5),z:49.5,vx:0,vz:3,wait:skiRnd(1,2.5),color:p.snowColor||0};
   p.pos=[SKX+g.play.x,60+skiWave(49.5)+.06,49.5];p.rot=0;
   p.snowColor=4096+Math.floor(Math.random()*8);p.skiKit='sled';
   emitVenue('ski',false,'skiKit',[g.id,'sled',p.snowColor,false]);dirty.add(g.id);
  }
  return;
 }
 if(g.mode==='sledRide'){
  const q=g.play;
  if(q.wait>0){q.wait-=.1;return;}
  q.vz=Math.min(q.group?15:11,q.vz+.9*.1*6);
  const brake=q.z>222?Math.max(0,1-(246.5-q.z)/24):0;
  if(brake>0)q.vz+=(6-q.vz)*.25;
  q.vx+=((Math.sin(q.z*.07+g.slot)*.5)*3-q.vx)*.2;
  q.x=Math.max(-57.8,Math.min(-41.6,q.x+q.vx*.1));
  const prevZ=q.z;q.z+=q.vz*.1;
  [q.air,q.vy]=skiPark.sledHop(prevZ,q.z,q.vz,.1,q.air||0,q.vy||0);
  if(q.z>=246.5){q.z=246.5;g.mode='sledOut';q.gs=Math.max(6,q.vz);}
  p.pos=[SKX+q.x,skiGround(q.z)+skiWave(q.z)+.06+q.air,q.z];p.rot=0;dirty.add(g.id);
  return;
 }
 if(g.mode==='sledOut'){
  const q=g.play;
  q.gs=Math.max(0,q.gs-.1*(3.2+q.gs*.55));
  p.pos[2]+=q.gs*.1;p.pos[1]=Math.max(.04,skiGround(p.pos[2])+skiWave(p.pos[2])+.06);p.rot=0;dirty.add(g.id);
  if(q.gs<.4)back();
  return;
 }
}
function skiNextBase(g){g.mode='base';g.target=skiPick(SKI_BASE);g.wait=0;g.path=null;g.goalKey=null;g.legs=(g.legs||0)+1;}
function skiGoLift(g){g.mode='toLift';g.target=[-490,253.5];g.path=null;g.goalKey=null;g.runs=(g.runs||0)+1;}
setInterval(()=>{
 for(let i=skiGuests.length-1;i>=0;i--)if(!skiIsNpc(skiGuests[i].id)){skiMealHold.delete(skiGuests[i].id);skiGuests.splice(i,1);}
 const known=new Set(skiGuests.map(g=>g.id));
 for(const id of Object.keys(players)){
  if(known.has(id)||!skiIsNpc(id))continue;
  const p=players[id];if(!(p.pos&&p.pos[0]<-400))continue;
  const slot=skiGuests.length%6;
  const g={id,mode:'base',target:skiPick(SKI_BASE),wait:skiRnd(3,15)|0,speed:skiRnd(1.6,2.3),gear:Math.random()<.5?'ski':'board',legs:0,runs:0,slot};
  skiGuests.push(g);p.snowColor=Math.floor(Math.random()*6);skiKit(id,g.gear);
  // 처음 등장할 때 상태를 흩어 놓아 1단·2단 리프트와 3개 슬로프에 늘 NPC 가 보이게 함
  if(slot===1){g.mode='lift';g.ride=.3;skiKit(id,g.gear+'Lift');}
  else if(slot===4){g.mode='lift2';g.ride=.45;skiKit(id,g.gear+'Lift');}
  else if(slot===2){g.mode='down';g.course=34;g.speed2=skiRnd(7,10);g.weave=Math.random()*6;g.amp=skiRnd(.45,.75);g.freq=skiRnd(.05,.08);
   p.pos=[SKX+34+skiRnd(-3,3),0,skiRnd(-90,90)];p.pos[1]=skiGround3(p.pos[2])+skiPark.flagHeight(p.pos[0]-SKX,p.pos[2]);dirty.add(id);}
  else if(slot===5){g.mode='down';g.course=Math.random()<.5?-26:0;g.speed2=skiRnd(6,9);g.weave=Math.random()*6;g.amp=skiRnd(.45,.8);g.freq=skiRnd(.05,.09);
   p.pos=[SKX+g.course+skiRnd(-3,3),0,skiRnd(110,180)];p.pos[1]=skiGround(p.pos[2])+skiPipe(p.pos[0]-SKX,p.pos[2]);dirty.add(id);}
  else skiGoLift(g);
 }
},1000).unref();
function skiMealTick(g,p){
 const m=g.meal,s=m.seat,tb=s.table;
 const finish=()=>{if(p.seat===s.id){p.seat=null;p.pos=[s.stand[0],0,s.stand[1]];io.emit('seat',{id:g.id,seat:null});dirty.add(g.id);}
  g.meal=null;skiMealHold.delete(g.id);skiKit(g.id,g.gear);skiGoLift(g);g.wait=15;g.sinceMeal=0;};
 if(!m.arrived){
  if(--m.left<=0||skiSeatTaken(s.id)){finish();return;}
  const r=skiGo(g,p,s.stand[0],s.stand[1],false,1.6);
  if(r!==true&&g.stuck>30){finish();return;}
  if(r!==true)return;
  if(skiSeatTaken(s.id)){finish();return;}
  p.seat=s.id;p.pos=[s.x,.07,s.z];p.rot=s.yaw;p.dance=0;io.emit('seat',{id:g.id,seat:s.id});dirty.add(g.id);
  m.arrived=true;m.started=Date.now();return;
 }
 if(p.seat!==s.id){finish();return;}
 if(--m.pause>0)return;
 const items=tables[tb].items;
 if(!m.item){
  const got=items.find(it=>it&&it.by===g.id&&SNOW_NPC_MENU.includes(it.k));
  if(got){m.item=got;return;}
  if(m.ordered){if(!snowPending.some(o=>o.by===g.id)){if(++m.miss>3){finish();return;}m.ordered=false;}m.pause=10;return;}
  if(skiSnowOrder(g.id,m.kind)){m.ordered=true;m.pause=15;return;}
  if(++m.tries>40){finish();return;}
  m.pause=20;return;
 }
 if(!items.includes(m.item)){finish();return;}
 if(Date.now()-m.started>15*60*1000){finish();return;}
 npcTable.consumeItem(g.id,tb,m.item);m.pause=45+Math.floor(Math.random()*35);
}
function skiStartMeal(g){
 const busy=new Set(skiGuests.map(q=>q.meal?.seat.table));
 for(const q of Object.values(players))if(!q.gone&&q.seat?.startsWith('SNOWCAFE-'))busy.add('S'+(+q.seat.split('-')[1]+1));
 const seats=skiCafeSeats().filter(s=>!busy.has(s.table)&&!skiSeatTaken(s.id));
 if(!seats.length)return false;
 g.meal={seat:skiPick(seats),left:400,pause:15,kind:skiPick(SNOW_NPC_MENU),item:null,ordered:false,tries:0,miss:0,started:0};
 g.mode='meal';g.path=null;g.goalKey=null;skiMealHold.add(g.id);return true;
}
// 100ms 하강 틱에서 설면 위의 높이와 기술 이벤트를 함께 갱신한다.
function npcFlagLine(x,z){
 const block=skiPark.flagBlocks.find(b=>b.z>=z-1&&b.z<z+9);
 if(!block||Math.abs(x-block.x)>block.half+1.2)return x;
 const side=Math.sign(x-block.x)||Math.sign(34-block.x)||1;
 return block.x+side*(block.half+1.2);
}
function skiNpcTrick(g,p){
 const z=p.pos[2];
 if(!g.airTick){
  if(z>=231||z<(g.nextJump??(g.course===34||g.course===-4?skiTopZ+14:62)))return;
  const moves=g.gear==='ski'?[1,8,9]:[2,10,11];
  const pool=g.rotateNext??(Math.random()<.5);
  const move=skiPick((pool?[3,4,5,6,7]:moves).filter(m=>m!==g.lastMove));
  g.rotateNext=!pool;g.lastMove=move;g.airTick=1;
  g.nextJump=z+skiRnd(32,57);
  emitVenue('ski',false,'skiFlip',[g.id,0,0,move,.72]);
 }
 const t=g.airTick/9;
 p.pos[1]+=6*t*(1-t);
 g.airTick=g.airTick>=9?0:g.airTick+1;
}
setInterval(()=>{
 for(const g of skiGuests){
  const p=players[g.id];if(!p||p.gone)continue;
  if(g.call){skiGroupStep(g,p);continue;}
  // 서 있어야 할 때(대기·식사·착석·리프트)가 아닌데 6초 넘게 제자리면 경로를 새로 잡고 가까운 열린 지점으로 보냄
  if(g.stillAt&&Math.hypot(p.pos[0]-g.stillAt[0],p.pos[2]-g.stillAt[1])>.15){g.stillAt=[p.pos[0],p.pos[2]];g.stillN=0;}
  else if(!g.stillAt){g.stillAt=[p.pos[0],p.pos[2]];g.stillN=0;}
  else if(!(g.wait>0)&&!p.seat&&!(g.meal&&g.meal.arrived)&&!/^lift/.test(g.mode)&&++g.stillN>60){
   // 서 있어야 할 때(대기·착석·식사 중·리프트)가 아닌데 6초 넘게 제자리면(매점 자리로 걸어가는 중 포함) 주변의 확실히 트인 곳으로 한 걸음 옮겨 빠져나옴
   g.stillN=0;g.stuck=0;g.detour=null;g.path=null;g.goalKey=null;
   const peak=g.mode==='summit'||g.mode==='toLift2';
   skiUnstick(g,p,peak);
   if(!g.meal){
    const open=(peak?SKI_PEAK:SKI_BASE).filter(q=>Math.hypot(q[0]-p.pos[0],q[1]-p.pos[2])>1.5&&skiSegClear(p.pos[0],p.pos[2],q[0],q[1],peak));
    if(g.mode==='base'||g.mode==='toLift'){g.mode='base';g.legs=0;}
    if(open.length&&(g.mode==='base'||g.mode==='toLift'||peak))g.target=open.slice().sort((a,b)=>Math.hypot(a[0]-p.pos[0],a[1]-p.pos[2])-Math.hypot(b[0]-p.pos[0],b[1]-p.pos[2]))[0];
    else if(g.mode==='base'||g.mode==='toLift')g.target=skiPick(peak?SKI_PEAK:SKI_BASE);
   }
  }
  if(g.meal){skiMealTick(g,p);continue;}
  if(p.seat)continue;
  if(['toRink','rinkIn','rink','rinkOut','toSled','sledRide','sledOut'].includes(g.mode)){skiPlayStep(g,p);continue;}
  if(g.detour){const r=skiGo(g,p,g.detour[0],g.detour[1],g.mode==='summit',g.speed);if(r===true)g.detour=null;continue;}
  if(g.wait>0){g.wait--;continue;}
  if(g.mode==='base'){
   const r=skiGo(g,p,g.target[0],g.target[1],false);
   if(r!==true)continue;
   skiKit(g.id,g.gear);
   g.sinceMeal=(g.sinceMeal||0)+1;
   if(g.sinceMeal>=2&&Math.random()<.18&&skiGuests.filter(o=>o.meal).length<2&&skiStartMeal(g))continue;
   const play=Math.random();
   if(play<.22){g.mode='toRink';g.path=null;g.goalKey=null;continue;}
   if(play<.40){g.mode='toSled';g.path=null;g.goalKey=null;continue;}
   if(Math.random()<.75||g.legs>=1){skiGoLift(g);g.wait=3;continue;}
   skiNextBase(g);g.wait=skiRnd(8,25)|0;
   continue;
  }
  if(g.mode==='toLift'){
   skiKit(g.id,g.gear);
   const r=skiGo(g,p,g.target[0],g.target[1],false);
   if(r!==true)continue;
   if(g.target[1]>249.5){g.target=[-490,248.6];g.goalKey=null;continue;}
   g.mode='lift';g.ride=0;skiKit(g.id,g.gear+'Lift');continue;
  }
  if(g.mode==='lift'){
   g.ride=Math.min(1,g.ride+.1/20);
   const z=248-200*g.ride;p.pos=[SKX+10,skiGround(z)+skiLiftClear(g.ride),z];p.rot=Math.PI;p.dance=0;dirty.add(g.id);
   if(g.ride>=1){p.pos=[SKX+4,60,39];p.rot=0;skiKit(g.id,g.gear);g.mode='summit';g.target=skiPick(SKI_PEAK.slice(0,4));g.wait=5;g.path=null;g.goalKey=null;dirty.add(g.id);}
   continue;
  }
  if(g.mode==='summit'){
   const r=skiGo(g,p,g.target[0],g.target[1],true);
   if(r!==true)continue;
   if(Math.random()<.15){g.target=skiPick(SKI_PEAK);g.wait=skiRnd(5,20)|0;continue;}
   // 약 40%는 2단 리프트로 올라가 3번째 초장거리 코스 하강
   if(Math.random()<.4){g.mode='toLift2';g.target=[SKX+16,34.8];g.path=null;g.goalKey=null;continue;}
   g.mode='toTop';g.course=Math.random()<.35?-26:0;g.target=[SKX+g.course+skiRnd(-2,2),46];continue;
  }
  if(g.mode==='toLift2'){
   const r=skiGo(g,p,g.target[0],g.target[1],true);
   if(r!==true)continue;
   g.mode='lift2';g.ride=0;skiKit(g.id,g.gear+'Lift');continue;
  }
  if(g.mode==='lift2'){
   g.ride=Math.min(1,g.ride+.1/20);
   const z=34+(skiTopZ-34)*g.ride,gy=60+60*g.ride;p.pos=[SKX+16,gy+skiLiftClear(g.ride),z];p.rot=Math.PI;p.dance=0;dirty.add(g.id);
   if(g.ride>=1){p.pos=[SKX+26,120,skiTopZ-7];p.rot=0;skiKit(g.id,g.gear);g.mode='toTop3';g.course=34;g.target=[SKX+34+skiRnd(-2,2),skiTopZ];g.wait=4;dirty.add(g.id);}
   continue;
  }
  if(g.mode==='toTop'||g.mode==='toTop3'){
   const dx=g.target[0]-p.pos[0],dz=g.target[1]-p.pos[2],len=Math.hypot(dx,dz);
   if(len<.4){g.airTick=0;g.nextJump=null;g.mode='down';g.speed2=skiRnd(6.5,9.5);g.weave=Math.random()*6;g.amp=skiRnd(.45,.75);g.freq=skiRnd(.05,.08);continue;}
   const step=Math.min(.35,len);p.pos[0]+=step*dx/len;p.pos[2]+=step*dz/len;p.pos[1]=g.course===34?120:skiGround(p.pos[2]);p.rot=Math.atan2(dx,dz);dirty.add(g.id);continue;
  }
  if(g.mode==='down'){
   if(g.course===-4&&p.pos[2]>=16)g.course=lxOf(p.pos[0])<-13?-26:0;
   g.speed2=Math.min(13,g.speed2+.25);g.weave+=g.freq||.07;
   const limit=g.course===-26?7.5:(g.course===34?8.5:9),cx=SKX+g.course+Math.sin(g.weave)*limit*(g.amp||.6);
   const flag=g.course===34,z0=p.pos[2];
   const targetX=flag?SKX+npcFlagLine(cx-SKX,z0):cx;
   const dz=g.speed2*.1*Math.sqrt(1-.1),dx=Math.max(-.45,Math.min(.45,(targetX-p.pos[0])*.12));
   p.pos[2]+=dz;p.pos[0]+=dx;p.pos[1]=g.course===34?skiGround3(p.pos[2]):g.course===-4?skiGroupHeight(lxOf(p.pos[0]),p.pos[2]):skiGround(p.pos[2]);if(g.course===-26){const ph=skiPipe(p.pos[0]-SKX,p.pos[2]);p.pos[1]+=ph+(ph>0?.085:0);}p.rot=Math.atan2(dx,dz);p.dance=0;dirty.add(g.id);
   if(flag){
    const x=p.pos[0]-SKX,z=p.pos[2];
    p.pos[1]+=skiPark.flagHeight(x,z);
    if(!g.airTick&&skiPark.flags.some(j=>z0<j.lip&&z>=j.lip&&Math.abs(x-j.x)<j.half))g.nextJump=z;
   }
   skiNpcTrick(g,p);
   if(p.pos[2]>=250){g.mode='glide';g.gs=g.speed2*.8;g.gyaw=Math.atan2(dx,dz)*.5;}
   continue;
  }
  if(g.mode==='glide'){
   g.gs=Math.max(0,g.gs-.1*(5+g.gs*1.3)*.1*2.2);
   const nx=p.pos[0]+Math.sin(g.gyaw)*g.gs*.1,nz=p.pos[2]+Math.cos(g.gyaw)*g.gs*.1;
   if(g.gs<.4||!skiFree(lxOf(nx),nz,false)){g.mode='base';g.legs=0;g.target=skiPick(SKI_BASE);g.wait=5;g.path=null;g.goalKey=null;continue;}
   p.pos[0]=nx;p.pos[2]=nz;p.pos[1]=0;p.rot=g.gyaw;dirty.add(g.id);continue;
  }
 }
},100).unref();
// 바다 NPC 이동: 기존 해변 손님 이동(벽 우회·놀이기구 탑승·극장/오락실 출입 금지)을 그대로 사용
const coastPaths=[
 [[176,42],[187,43],[194,47],[180,47],[170,44],[171,42]],
 [[182.2,35.7],[188,36.5],[196,35.6],[193,38],[182.2,37],[182.2,27.1],[187,27.1],[182.2,27.1]],
 [[164,31.4],[164,26.9],[155,27.4],[154,23],[154,30],[164,31],[164,36],[168,36],[164,36]]
];
const coastGuests=[];
const coastIsSeaNpc=id=>{const p=players[id];return !!p&&p.isNpc&&seaNpc.isNpc(id);};
setInterval(()=>{
 for(let i=coastGuests.length-1;i>=0;i--)if(!coastIsSeaNpc(coastGuests[i].id))coastGuests.splice(i,1);
 const known=new Set(coastGuests.map(g=>g.id));
 let k=coastGuests.length;
 for(const id of Object.keys(players)){
  if(known.has(id)||!coastIsSeaNpc(id))continue;
  const p=players[id];
  if(!(p.pos&&p.pos[0]>100))continue;
  const path=coastPaths[k++%coastPaths.length];
  let index=0,bd=1e9;path.forEach(([x,z],i)=>{const d=Math.hypot(p.pos[0]-x,p.pos[2]-z);if(d<bd){bd=d;index=i;}});
  coastGuests.push({id,path,index,mealNext:k%2===0,cool:60+k*35,dir:1,wait:0,hop:0,ride:null,route:null,speed:1.65+Math.random()});
 }
},1000).unref();
setInterval(()=>{
 for(const g of coastGuests){
  const p=players[g.id];if(!p)continue;
  if(g.meal){coastMealTick(g,p);continue;}
  if(coastRideTick(g,p))continue;
  if(g.wait>0){g.wait--;continue;}
  const [x,z]=g.path[(g.index+g.dir+g.path.length)%g.path.length];
  if(!coastClear(p.pos[0],p.pos[2],x,z)){coastWalkTo(g,p,x,z);continue;}
  const dx=x-p.pos[0],dz=z-p.pos[2],length=Math.hypot(dx,dz),step=Math.min(g.speed*.1,length);
  if(length<.02){
   g.index=(g.index+g.dir+g.path.length)%g.path.length;
   if(Math.random()<.18)g.dir*=-1;
   p.rot=Math.random()*Math.PI*2;g.wait=12+Math.floor(Math.random()*55);
   p.dance=Math.random()<.4?1+Math.floor(Math.random()*3):0;
   p.pos[1]=0;g.hop=0;g.speed=1.5+Math.random()*1.6;
  }else{
   p.dance=0;p.rot=Math.atan2(dx,dz);
   p.pos[0]+=step*dx/length;p.pos[2]+=step*dz/length;
   if(!g.hop&&length>3&&Math.random()<.014)g.hop=7;
   p.pos[1]=g.hop ? .78*Math.sin(Math.PI*g.hop--/7):0;
  }
  dirty.add(g.id);
 }
},100).unref();
// Beach visitors sometimes ride the Beach Land rides, then give the seat back.
const coastRideSpots=[{prefix:'FUN0-',at:[Coast.rides[0].x,28.3],leave:[Coast.rides[0].x,28.6],keep:1},{prefix:'FUN1-',at:[176,29.2],leave:[176,29.4],keep:2},{prefix:'FUN2-',at:[153,23],leave:[153,23],keep:0}];
const coastSeatTaken=id=>Object.values(players).some(o=>!o.gone&&o.seat===id);
const coastSolid=(x,z)=>Coast.blocked(x,z)||Coast.onDisc(x,z)||ARCADE.beach.inside(x,z)||Coast.arcadeBlocked(ARCADE.beach,x,z);
let coastGrid;
function coastClear(ax,az,bx,bz,spacing=.2){
 const n=Math.ceil(Math.hypot(bx-ax,bz-az)/spacing);
 for(let i=1;i<=n;i++)if(coastSolid(ax+(bx-ax)*i/n,az+(bz-az)*i/n))return false;
 return true;
}
function coastPath(ax,az,bx,bz){
 // Leave a small clearance at corners when smoothing a walking path.
 const clear=(x,z,u,v)=>coastClear(x,z,u,v,.045);
 if(clear(ax,az,bx,bz))return [[bx,bz]];
 const S=.5,x0=124,z0=13,W=Math.round((212-x0)/S)+1,H=Math.round((49-z0)/S)+1;
 const id=(i,j)=>j*W+i,cx=i=>x0+i*S,cz=j=>z0+j*S;
 const near=(x,z)=>[Math.max(0,Math.min(W-1,Math.round((x-x0)/S))),Math.max(0,Math.min(H-1,Math.round((z-z0)/S)))];
 // Static obstacles: precompute once rather than rechecking every obstacle per neighbor.
 if(!coastGrid)coastGrid=Uint8Array.from({length:W*H},(_,k)=>+!coastSolid(cx(k%W),cz(Math.floor(k/W))));
 const open=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&coastGrid[id(i,j)];
 let [si,sj]=near(ax,az),[ti,tj]=near(bx,bz);
 if(!open(si,sj)){let best=null;for(let di=-2;di<=2;di++)for(let dj=-2;dj<=2;dj++)if(open(si+di,sj+dj)&&clear(ax,az,cx(si+di),cz(sj+dj))){const d=di*di+dj*dj;if(!best||d<best[2])best=[si+di,sj+dj,d];}if(!best)return [[bx,bz]];[si,sj]=best;}
 if(!open(ti,tj)){let best=null;for(let di=-3;di<=3;di++)for(let dj=-3;dj<=3;dj++)if(open(ti+di,tj+dj)){const d=di*di+dj*dj;if(!best||d<best[2])best=[ti+di,tj+dj,d];}if(!best)return [[bx,bz]];[ti,tj]=best;}
 const prev=new Int32Array(W*H).fill(-1),seen=new Uint8Array(W*H),q=[id(si,sj)];seen[q[0]]=1;
 for(let h=0;h<q.length;h++){
  const c=q[h];if(c===id(ti,tj))break;
  const i=c%W,j=(c-i)/W;
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const ni=i+di,nj=j+dj;if(!open(ni,nj))continue;
   if(di&&dj&&(!open(i+di,j)||!open(i,j+dj)))continue;
   const k=id(ni,nj);if(seen[k])continue;seen[k]=1;prev[k]=c;q.push(k);
  }
 }
 if(!seen[id(ti,tj)])return [[bx,bz]];
 const cells=[];for(let c=id(ti,tj);c!==-1&&c!==id(si,sj);c=prev[c]){const i=c%W;cells.push([cx(i),cz((c-i)/W)]);}
 cells.reverse();
 if(clear(ax,az,cx(si),cz(sj)))cells.unshift([cx(si),cz(sj)]);
 if(!coastSolid(bx,bz))cells.push([bx,bz]);
 const out=[];let from=[ax,az];
 for(let i=0;i<cells.length;i++){
  let k=i;while(k+1<cells.length&&clear(from[0],from[1],cells[k+1][0],cells[k+1][1]))k++;
  out.push(cells[k]);from=cells[k];i=k;
 }
 return out.length?out:[[bx,bz]];
}
function coastWalkTo(g,p,x,z){
 if(!g.leg||g.leg[0]!==x||g.leg[1]!==z){g.leg=[x,z];g.legs=coastPath(p.pos[0],p.pos[2],x,z);}
 const [tx,tz]=g.legs[0]||[x,z];
 const dx=tx-p.pos[0],dz=tz-p.pos[2],length=Math.hypot(dx,dz);
 if(length<(g.legs.length>1 ? .001 : .25)){g.legs.shift();if(!g.legs.length){g.leg=null;return true;}return false;}
 const step=Math.min(g.speed*.1,length),nx=p.pos[0]+step*dx/length,nz=p.pos[2]+step*dz/length;
 p.dance=0;p.rot=Math.atan2(dx,dz);
 if(!coastSolid(nx,nz)||coastSolid(p.pos[0],p.pos[2])){p.pos[0]=nx;p.pos[2]=nz;}
 else g.leg=null;
 p.pos[1]=0;dirty.add(g.id);return false;
}
const coastMealHold=new Set(); /* 시킨 음식·술을 다 먹기 전에는 바다 NPC 가 교체로 퇴장하지 않게 */
const COAST_FOOD=['dakbal','kkom','fish','squid','chicken','hoe'],COAST_DRINK=['soju','beer'];
function coastStartMeal(g,p){
 const busy=new Set(coastGuests.map(q=>q.meal?.seat.table));
 for(const q of Object.values(players))if(!q.gone&&q.seat?.startsWith('B'))busy.add(q.seat.split('-')[0]);
 const seats=Coast.seats.filter(s=>/^B\d-/.test(s.id)&&!busy.has(s.table)&&
  (npcTable.kinds(s.table).some(k=>COAST_FOOD.includes(k)||COAST_DRINK.includes(k))||npcTable.canOrder(s.table)));
 if(!seats.length)return false;
 const seat=seats[Math.floor(Math.random()*seats.length)];
 g.meal={seat,left:450,pause:15,mine:[],food:null,drink:null,foodDone:false,drinkDone:false,foodTries:0,drinkTries:0,started:0,last:null};g.leg=null;p.dance=0;coastMealHold.add(g.id);return true;
}
function coastMealTick(g,p){
 const m=g.meal,s=m.seat,tb=s.table;
 function finish(){
  if(p.seat===s.id){p.seat=null;p.pos=[s.stand[0],0,s.stand[1]];io.emit('seat',{id:g.id,seat:null});dirty.add(g.id);}
  g.meal=null;coastMealHold.delete(g.id);g.leg=null;g.wait=10;g.cool=180+Math.floor(Math.random()*230);
 }
 const items=npcTable.items(tb),onTable=it=>items.includes(it);
 // 남은 음식·술 중 다른 사람이 시킨 것이 아닌 것을 골라 씀
 const free=list=>items.find(it=>it&&list.includes(it.k)&&!it.npcBy&&!npcTable.realOwner(it.by)&&!coastGuests.some(o=>o!==g&&o.meal&&o.meal.mine.includes(it)));
 if(!m.arrived){
  if(--m.left<=0||coastSeatTaken(s.id)){finish();return;}
  if(!coastWalkTo(g,p,...s.stand))return;
  p.seat=s.id;p.pos=[s.x,0,s.z];p.rot=s.yaw;p.dance=0;
  io.emit('seat',{id:g.id,seat:s.id});dirty.add(g.id);
  m.arrived=true;m.started=Date.now();return;
 }
 if(p.seat!==s.id){finish();return;}
 if(--m.pause>0)return;
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 // 안주와 술을 각각: 테이블에 남은 것이 있으면 그걸 먹고, 없으면 새로 시킴
 for(const [key,list] of [['food',COAST_FOOD],['drink',COAST_DRINK]]){
  if(m[key]||m[key+'Done'])continue;
  const got=items.find(it=>it&&it.by===g.id&&list.includes(it.k)&&!m.mine.includes(it));
  if(got){m[key]=got;m.mine.push(got);continue;}
  if(m[key+'Ordered']){if(!npcTable.pending(tb,g.id))m[key+'Done']=true;continue;}
  const left=free(list);
  if(left){left.npcBy=g.id;m[key]=left;m.mine.push(left);continue;}
  const kind=pick(list);
  if(npcTable.order(g.id,p.nick,tb,kind)){m[key+'Ordered']=true;m.pause=15;return;}
  m.pause=20;
  if(++m[key+'Tries']>30)m[key+'Done']=true;
 }
 const live=m.mine.filter(onTable);
 const waiting=(!m.food&&!m.foodDone)||(!m.drink&&!m.drinkDone);
 // 아주 오래 배달이 안 오는 경우만 예외로 일어남
 if(Date.now()-m.started>15*60*1000){finish();return;}
 if(!live.length){if(waiting){m.pause=10;return;}finish();return;}
 const foods=live.filter(it=>COAST_FOOD.includes(it.k)),drinks=live.filter(it=>!COAST_FOOD.includes(it.k));
 let it;
 if(m.last==='food'&&drinks.length)it=drinks[0];else if(m.last==='drink'&&foods.length)it=foods[0];else it=foods[0]||drinks[0];
 if(npcTable.consumeItem(g.id,tb,it)){m.last=COAST_FOOD.includes(it.k)?'food':'drink';m.pause=45+Math.floor(Math.random()*35);}
 else m.pause=10;
}
function coastLeaveRide(g,p){
 const spot=coastRideSpots.find(r=>p.seat&&p.seat.startsWith(r.prefix));
 p.seat=null;io.emit('seat',{id:g.id,seat:null});
 if(spot){p.pos=[spot.leave[0],0,spot.leave[1]];}
 g.invitedBy=null;g.call=null;g.ride=null;g.route=null;g.wait=10;dirty.add(g.id);
}
const lastBeachCall=new WeakMap();
// 100 ms simulation steps, counted from actual boarding.
const invitedRideTicks=()=>750+Math.floor(Math.random()*151);
function coastRideCommand(pl,text){
 if(!pl||pl.isNpc||!Coast.inside(pl.pos[0])||ARCADE.beach.inside(pl.pos[0],pl.pos[2]))return false;
 const msg=text.normalize('NFC').replace(/[\s!?~.,ㅋㅎ。！?？]/gu,'');
 if(/안타|말자|말고|말아|마세요|타지마|모이지마|오지마|싫어/.test(msg))return false;
 const name=msg.match(/바이킹|디스코팡팡|디스코팡|디팡|범퍼카|범버카/)?.[0];
 if(/^(?:다들|모두|전부|다|이제|그만)*(?:내려|내려라|내리자|해산|각자할거해|그만타자|그만놀자|끝)$/.test(msg)){
  let released=false;
  for(const g of coastGuests){
   if(g.invitedBy!==pl||!players[g.id])continue;
   coastLeaveRide(g,players[g.id]);g.leg=null;g.speed=2;g.cool=180;released=true;
  }
  lastBeachCall.delete(pl);
  return released;
 }
 const verb=msg.match(/(?:놀자고?|놀아줘요?|놉시다|놀까요?|놀래요?|타자고?|타봐요?|타세요|타라|타줘요?|타실래요?|탈래요?|탈까요?|타볼까요?|탑시다|타요?|타보자|타러가자|탑승(?:해|하자|하세요)?|가자|모여(?:라|요|봐요?|주세요|줘요?|보세요)?|모이(?:자|세요|자고)|집합(?:해|하자|하세요|해라)?|와(?:라|봐요?|줘요?|요|주세요|보세요)?|오세요|오자)$/)?.[0];
 if(!verb)return false;
 const rest=msg.slice(0,-verb.length).replace(name||'','').replace(/얘들아|애들아|친구들|여러분|다같이|다들|모두|우리|전부|같이|이제|빨리|얼른|여기|이쪽|좀|가서|앞에서|앞으로|앞에|앞|쪽으로|쪽에|으로|에서|에|로|를|한번|타러|타고|놀러|함께|비치랜드|엔피씨|npc|들|한판|모여서|모여|집합해서|다시|하러|다|자/gi,'');
 if(rest)return false;
 let i=name?(name.startsWith('바')?0:name.startsWith('디')?1:2):coastRideSpots.findIndex(s=>pl.seat?.startsWith(s.prefix));
 if(i<0){
  const [x,,z]=pl.pos;
  if(x>=125&&x<=151&&z>=14&&z<=32)i=2;
  else{
   let best=4.6;
   coastRideSpots.forEach(({at},k)=>{
    const d=Math.hypot(x-at[0],z-at[1]);
    if(d<best){best=d;i=k;}
   });
  }
 }
 const last=lastBeachCall.get(pl);
 if(i<0&&last&&Date.now()-last.time<35000)i=last.i;
 if(i<0)return false;
 // Keep the same party for repeated calls and the follow-up "타자".
 const pool=coastGuests.filter(g=>coastIsSeaNpc(g.id)&&!players[g.id].gone);
 const repeat=last?.i===i&&Date.now()-last.time<35000;
 const count=repeat&&last.total===pool.length?last.ids.size:Coast.responseCount(pool.length);
 const priority=g=>repeat&&last.ids.has(g.id)?2:g.rideSpot===i&&(g.ride||g.call)?1:0;
 for(let k=pool.length-1;k>0;k--){
  const j=Math.floor(Math.random()*(k+1));
  [pool[k],pool[j]]=[pool[j],pool[k]];
 }
 const group=pool.sort((a,b)=>priority(b)-priority(a)).slice(0,count);
 lastBeachCall.set(pl,{time:Date.now(),i,total:pool.length,ids:new Set(group.map(g=>g.id))});
 const board=/^(타|탈|탑|놀|놉)/.test(verb)||msg.includes('타러')||msg.includes('타고');
 const spot=coastRideSpots[i];
 let n=0;
 for(const g of group){
  const p=players[g.id];
  if(board&&p.seat?.startsWith(spot.prefix)){g.invitedBy=pl;g.rideLeft=invitedRideTicks();continue;}
  if(g.meal){g.meal.left=0;coastMealTick(g,p);}
  if(p.seat)coastLeaveRide(g,p);
  const lane=([0,-1,1,-2,2][n++%5])*.85;
  const dest=i===2?[spot.at[0],spot.at[1]+lane]:[spot.at[0]+lane,spot.at[1]];
  Object.assign(g,{invitedBy:pl,rideSpot:i,ride:'going',call:board?'board':'meet',leg:null,route:[dest],wait:0,hop:0,speed:3.7,cool:0});
  p.dance=0;
 }
 return true;
}
function coastRideTick(g,p){
 if(g.call==='queue'){
  if(--g.wait<=0){g.call=null;g.invitedBy=null;g.cool=120;return true;}
  if(!Coast.seats.some(q=>q.ride===2&&!coastSeatTaken(q.id)))return true;
  g.call='board';g.route=[[p.pos[0],p.pos[2]]];g.wait=0;
 }
 if(g.call==='waiting'){
  if(--g.wait>0)return true;
  g.invitedBy=null;g.call=null;g.cool=120;g.wait=0;
 }
 if(g.ride&&p.seat&&p.seat.startsWith('FUN')){
  if(--g.rideLeft>0)return true;
  coastLeaveRide(g,p);return true;
 }
 if(p.seat){p.seat=null;}
 if(g.route){
  const [x,z]=g.route[0];
  if(coastWalkTo(g,p,x,z)){
   g.route.shift();
   if(!g.route.length){
    const spot=coastRideSpots[g.rideSpot],free=Coast.seats.filter(q=>q.id.startsWith(spot.prefix)&&!coastSeatTaken(q.id));
    g.route=null;
    const call=g.call;g.call=null;
    if(call){
     g.speed=2;
     if(call==='meet'||free.length<=spot.keep){
      const queue=call==='board'&&g.rideSpot===2;
      g.ride=null;g.call=queue?'queue':'waiting';g.wait=queue?900:350;p.rot=g.rideSpot===2?-Math.PI/2:Math.PI;dirty.add(g.id);return true;
     }
    }
    if(free.length>spot.keep){const seat=free[Math.floor(Math.random()*free.length)].id;p.seat=seat;io.emit('seat',{id:g.id,seat});g.ride=seat;g.rideLeft=call?invitedRideTicks():170+Math.floor(Math.random()*140);
     g.mealNext=true;g.lastRide=g.rideSpot;p.dance=0;
     const q=Coast.seats.find(s=>s.id===seat);p.pos=[q.x,q.y,q.z];dirty.add(g.id);}
    else g.ride=null;
    g.cool=130+Math.floor(Math.random()*200);
   }
  }
  return true;
 }
 if(g.ride){g.ride=null;}
 g.cool=g.cool??(200+Math.floor(Math.random()*400));
 if(--g.cool>0)return false;
 g.cool=75+Math.floor(Math.random()*90);
 if(g.mealNext&&coastGuests.filter(o=>o.meal).length<2&&coastStartMeal(g,p)){
  g.mealNext=false;return true;
 }
 const riding=coastGuests.filter(o=>o.ride);
 if(riding.length>=3)return false;
 const options=[0,1,2].filter(i=>i!==g.lastRide&&!riding.some(o=>o.rideSpot===i));
 if(!options.length)return false;
 const i=options[Math.floor(Math.random()*options.length)],spot=coastRideSpots[i];
 g.leg=null;
 const inside=p.pos[2]<33;
 g.rideSpot=i;g.ride='going';
 g.route=inside?[spot.at]:(p.pos[0]>160&&p.pos[0]<168?[[164,34.2],[164,31.2],spot.at]:[[164,34.6],[164,31.2],spot.at]);
 if(inside&&p.pos[0]<151.5)g.route=spot.prefix==='FUN2-'?[spot.at]:[[153,23],...g.route];
 return true;
}
const bumperCars=Coast.cars.map(q=>({...q}));
const driverInput=new Map();
const bumperContacts=new Set();
let lastCarTick=Date.now();
function npcDrive(i,now){
 const car=bumperCars[i],t=now/1000+i*3;
 const dx=138+10*Math.sin(t*.67)-car.x,dz=23+6.8*Math.sin(t*.91+1)-car.z;
 const scale=.74/Math.max(2,Math.hypot(dx,dz));
 return {x:dx*scale,z:dz*scale};
}
const carIndex=seat=>/^FUN2-[0-7]$/.test(seat)?Number(seat.at(-1)):-1;
setInterval(()=>{
 const controls=[],now=Date.now();let moving=false;
 const elapsed=Coast.clamp((now-lastCarTick)/1000,.005,.15);lastCarTick=now;
 for(const [id,p] of Object.entries(players)){
  const i=carIndex(p.seat);if(i<0||p.gone)continue;
  const input=driverInput.get(id);moving=true;
  if(p.isNpc)controls[i]=npcDrive(i,now);
  else if(input&&now-input.at<450){
   controls[i]=input;
   // Echo only the driver's own input clock. It never sets server physics.
   if(input.firstTick==null)input.firstTick=now;
  }
 }
 let stopped=false;
 bumperCars.forEach((car,i)=>{
  const cmd=controls[i],level=cmd?Math.min(1,Math.hypot(cmd.x,cmd.z)):0;
  if(car.motor&&!level)stopped=true;
  car.motor=cmd?.reverse?-level:level;
 });
 if(!moving&&!stopped&&!bumperCars.some(c=>Math.hypot(c.vx,c.vz)>.02))return;
 const hits=[],steps=Math.ceil(elapsed/.05);
 for(let step=0;step<steps;step++)Coast.step(bumperCars,controls,elapsed/steps,hits,bumperContacts);
 for(const [id,p] of Object.entries(players)){
  if(p.gone||!Coast.inside(p.pos[0]))continue;
  const car=bumperCars[carIndex(p.seat)];
  if(car){p.pos=[car.x,.34,car.z];p.rot=car.yaw;}
  if(p.isNpc)continue;
  const client=io.sockets.sockets.get(id);
  if(client){
   const applied=car&&controls[carIndex(p.seat)];
   const ack=applied?.clock==null?null:applied.clock+(now-applied.firstTick);
   (car||hits.length?client:client.volatile).emit('beachCars',bumperCars,hits.length?hits:null,now,ack);
  }
 }
},50).unref();
// 앱 수준 압축: Render 앞의 Cloudflare가 웹소켓 permessage-deflate 를 전달하지 않아, 새 클라이언트(wz=1)에게는
// 서버가 직접 deflate(문맥 유지, level 1)로 압축한 'wz' 패킷을 보냄. 예전 클라이언트는 원래대로 받음.

io.on('connection',s=>{
 if(!s.handshake.query||s.handshake.query.wz!=='1')return;
 const z=zlibWZ.createDeflateRaw({level:1,memLevel:7});
 let chain=Promise.resolve();
 const rawPacket=s.packet.bind(s);
 s.packet=(packet,opts)=>{
  const skip=!packet||packet.type!==2||!Array.isArray(packet.data)||packet.data[0]==='wz'||packet.data.some(x=>x&&(Buffer.isBuffer(x)||x instanceof ArrayBuffer||ArrayBuffer.isView(x)));
  let json=null;if(!skip){try{json=JSON.stringify(packet.data);}catch(e){}}
  if(skip||!json||json.length<64){chain=chain.then(()=>{try{rawPacket(packet,opts);}catch(e){}}).catch(()=>{});return;}
  chain=chain.then(()=>new Promise(done=>{
   const chunks=[];const on=c=>chunks.push(c);z.on('data',on);
   z.write(json);z.flush(zlibWZ.constants.Z_SYNC_FLUSH,()=>{
    z.off('data',on);
    const body=Buffer.concat(chunks),out=Buffer.allocUnsafe(4+body.length);
    out.writeUInt32BE(Buffer.byteLength(json),0);body.copy(out,4);
    try{rawPacket({type:2,data:['wz',out],nsp:packet.nsp},opts&&opts.volatile?{...opts,volatile:false}:opts);}catch(e){}
    done();
   });
  })).catch(()=>{});
 };
 s.on('disconnect',()=>{try{z.close();}catch(e){}});
});
const racing=require('./race-server')({io,players,dirty,emitVenue,notifyTransfer:(sock,p,prior)=>{
 const prev=venueOf({pos:prior}),next=venueOf(p);life.cancel(sock.id);sock.data.smokeOrigin=null;sock.data.smokeVenue=null;
 io.emit('seat',{id:sock.id,seat:null});io.emit('player',{id:sock.id,...pub()[sock.id]});
 if(prev!==next)emitVenue(prev,false,'m',[[sock.id,...p.pos,p.rot,0]]);
 chatSectionSeen.set(sock.id,next);sock.emit('chatHistory',historyFor(next));venueSeen.set(sock.id,next);syncVenue(sock,next);bcOnline(true);
}});
io.on('connection',s=>{
 racing.connect(s);
 s.on('beachSync',()=>s.emit('beachCars',bumperCars,null,Date.now()));
 function notifySmoke(event,venue){emitVenue(venue,false,event,[s.id,venue]);}
 function endSmokeIfMoved(pos){
  const start=s.data.smokeOrigin,venue=s.data.smokeVenue;
  if(!start||pos&&Math.hypot(pos[0]-start[0],pos[2]-start[2])<=2.4)return; /* 3걸음 정도 벗어나면 자동 끄기 */
  s.data.smokeOrigin=null;s.data.smokeVenue=null;
  if(venue)notifySmoke('beachSmokeEnd',venue);
 }
 s.on('beachSmoke',()=>{
  const pl=players[s.id],now=Date.now();
  if(!pl?.pos||pl.seat||s.data.smokeOrigin||now-(s.data.lastSmoke||0)<500)return;
  const venue=venueOf(pl);
  if(!(venue==='sea'?Coast.nearAshtray(...pl.pos):venue==='night'&&NightStreet.alley.near(...pl.pos)))return;
  s.data.lastSmoke=now;s.data.smokeOrigin=pl.pos.slice();s.data.smokeVenue=venue;
  pl.dance=0;dirty.add(s.id);notifySmoke('beachSmoke',venue);
 });
 s.on('beachSmokeStop',()=>endSmokeIfMoved());
 s.on('beachHorn',()=>{
  const pl=players[s.id];if(!pl||!/^FUN2-[0-7]$/.test(pl.seat||''))return;
  const now=Date.now();if(now-(pl.lastHorn||0)<600)return;pl.lastHorn=now;
  const car=bumperCars[carIndex(pl.seat)];
  s.broadcast.emit('beachHorn',{id:s.id,x:car.x,z:car.z});
 });
 let lastTiming=0,timingCount=0;
 s.on('carTiming',v=>{
  if(carIndex(players[s.id]?.seat)<0||timingCount>=3||Date.now()-lastTiming<9000)return;
  if(!Array.isArray(v)||v.length!==14||!v.every(n=>Number.isInteger(n)&&n>=0&&n<=60000))return;
  lastTiming=Date.now();timingCount++;
  const keys=['fps','frameMax','longFrames','packets','rxMax','late','tickMax','slowTicks','jitter','driveMs','stallMs','noMotorMs','recoilMs','reverseSteps'];
  console.log('carTiming',JSON.stringify(Object.fromEntries(keys.map((k,i)=>[k,v[i]]))));
 });
 s.on('beachDrive',d=>{
  if(carIndex(players[s.id]?.seat)<0||!Number.isFinite(d?.x)||!Number.isFinite(d?.z))return;
  const len=Math.max(1,Math.hypot(d.x,d.z));const clock=Number.isFinite(d.clock)&&d.clock>=0&&d.clock<1e12?d.clock:null;
  driverInput.set(s.id,{reverse:d.reverse===true,x:d.x/len,z:d.z/len,at:Date.now(),clock});
 });
 s.on('disconnect',()=>driverInput.delete(s.id));
 rollerSocial.attach(s);
 s.on('npcGet',(tok,ack)=>{if(typeof ack!=='function')return;if(!isAdmin(tok))return ack({ok:false,err:'관리자만 가능'});ack({ok:true,...npc.status()});});
 s.on('npcDebug',(tok,ack)=>{if(typeof ack!=='function')return;if(!isAdmin(tok))return ack({ok:false});ack({ok:true,list:npc.debug(),...npc.status(),aiUsage:npc&&npc.aiUsage?npc.aiUsage():null,renderTraffic:renderTraffic.get()});});
 s.on('npcSet',(d,ack)=>{if(typeof ack!=='function')ack=()=>{};d=d||{};if(!isAdmin(d.token))return ack({ok:false,err:'관리자만 가능'});const st=npc.setConfig({enabled:d.enabled,target:d.target});save();ack({ok:true,...st});});
 s.emit('ytLive',ytLivePub());
 s.on('ytLiveOverride',(d,ack)=>{if(typeof ack!=='function')ack=()=>{};d=d||{};if(!isAdmin(d.token))return ack({ok:false,err:'관리자만 가능'});
  const raw=String(d.url||'').trim(),rawSub=String(d.subUrl||'').trim(),channel=YTL.parseChannelLiveUrl(raw),sub=YTL.parseChannelLiveUrl(rawSub),id=channel?null:YTL.parseVideoId(raw);
  if(raw&&!channel&&!id)return ack({ok:false,err:'유튜브 채널 /live 주소 또는 영상 ID를 확인해 주세요'});
  if(rawSub&&!sub)return ack({ok:false,err:'서브채널의 유튜브 채널 /live 주소를 확인해 주세요'});
  if(id&&sub)return ack({ok:false,err:'개별 영상 ID 연결 시 서브채널 주소를 비워 주세요'});
  if(channel&&sub&&channel.toLowerCase()===sub.toLowerCase())return ack({ok:false,err:'본채널과 서브채널 주소가 같아요'});
  ytLiveSourceTouched=true;setYtLiveSource(channel,sub,id);ack({ok:true,...ytLivePub()});
 });

 connectDarts(s);
 s.on('adminKick',(q,ack)=>{if(typeof ack!=='function')ack=()=>{};q=q||{};if(!isAdmin(q.token))return ack({ok:false,error:'관리자만 가능'});const id=String(q.id||'');if(id===s.id)return ack({ok:false,error:'자기 자신은 강퇴할 수 없어요'});
  const pl=players[id];if(!pl)return ack({ok:false,error:'이미 나간 사람이에요'});if(pl.isNpc){delete players[id];dirty.delete(id);io.emit('leave',id);io.emit('chat',{sys:true,text:pl.nick+' 님이 강퇴되었습니다',section:chatSectionOf(pl)});bcOnline();broadcastNpcIds();npc.sync();seaNpc.sync();skiNpc.sync();return ack({ok:true});}const so=io.sockets.sockets.get(id);
  bans.push({cid:pl.cid,ip:so?ipOf(so):pl.ip,nick:pl.nick,until:Date.now()+BAN_MS});clearTimeout(pl.timer);delete players[id];dirty.delete(id);
  for(const oid in players)if(players[oid].cid===pl.cid){delete players[oid];io.emit('leave',oid);const o=io.sockets.sockets.get(oid);if(o){o.emit('kicked',{min:Math.round(BAN_MS/60000)});o.disconnect(true);}}
  if(so){so.emit('kicked',{min:Math.round(BAN_MS/60000)});setTimeout(()=>so.disconnect(true),200);}
  io.emit('leave',id);io.emit('chat',{sys:true,text:pl.nick+' 님이 강퇴되었습니다',section:chatSectionOf(pl)});bcOnline();ack({ok:true});});
 s.on('adminList',(tok,ack)=>{if(typeof ack!=='function')return;if(!isAdmin(tok))return ack({ok:false});ack({ok:true,me:s.id,list:Object.entries(players).filter(([,p])=>!p.gone).map(([id,p])=>({id,nick:p.nick+(p.isNpc?' 🤖':''),npc:!!p.isNpc}))});});
 s.emit('arcadeRankings',arcadeScores.publicScores());
 s.emit('worldTime',resolvedWorldTime());s.emit('worldTimeSetting',worldTime);
 s.on('setWorldTime',(d,ack)=>{
  if(typeof ack!=='function')return;
  if(!isAdmin(d?.token)||!['auto','day','sunset','night'].includes(d?.mode))return ack({ok:false});
  worldTime=d.mode;worldTimeAutoV1=true;save();io.emit('worldTime',resolvedWorldTime());sentWorldTime=resolvedWorldTime();io.emit('worldTimeSetting',worldTime);ack({ok:true});
 });
 s.emit('init',{id:s.id,build:delivery.version,players:pub(),music:state()});s.emit('chatHistory',historyFor(chatSectionOf(players[s.id])));
 const touch=()=>{const pl=players[s.id];if(pl)pl.seen=Date.now();};s.onAny(touch);s.conn.on('packet',touch);s.conn.on('heartbeat',touch);
 s.on('adminCleanup',(tok,ack)=>{if(typeof ack!=='function')ack=()=>{};if(!isAdmin(tok))return ack({ok:false,error:'관리자만 가능'});
  const now=Date.now(),seenCid=new Map(),rm=[];
  for(const id in players){const pl=players[id],so=io.sockets.sockets.get(id);if(pl.isNpc)continue;
   if(!so||!so.connected||pl.gone||(id!==s.id&&now-(pl.seen||pl.joinedAt||now)>60000)){rm.push(id);continue;}
   const o=seenCid.get(pl.cid);if(o){const keep=(players[o].seen||0)>=(pl.seen||0)?o:id,drop=keep===o?id:o;rm.push(drop);seenCid.set(pl.cid,keep);}else seenCid.set(pl.cid,id);}
  for(const id of new Set(rm)){const pl=players[id];if(!pl)continue;clearTimeout(pl.timer);delete players[id];dirty.delete(id);io.emit('leave',id);const so=io.sockets.sockets.get(id);if(so&&id!==s.id)so.disconnect(true);}
  io.emit('snapshot',pub());bcOnline();ack({ok:true,removed:new Set(rm).size});});
 s.on('join',(p,ack)=>{p=p||{};const cid=String(p.clientId||s.id).slice(0,64);const nick=String(p.nick||'손님').trim().slice(0,16)||'손님';
  if(isBad(nick)){if(typeof ack==='function')ack({ok:false,error:'bad'});return;}
  const bn=banned(cid,ipOf(s),nick);if(bn){if(typeof ack==='function')ack({ok:false,error:'kicked',min:Math.ceil((bn.until-Date.now())/60000)});s.emit('kicked',{min:Math.ceil((bn.until-Date.now())/60000)});setTimeout(()=>s.disconnect(true),200);return;}
  if(nickTaken(nick,cid,s.id)){if(typeof ack==='function')ack({ok:false,error:'nick'});s.emit('nickTaken',nick);return;}
  let prev=null,prevId=null;for(const id in players){if(id!==s.id&&players[id].cid===cid){if(!prev){prev=players[id];prevId=id;}delete players[id];const os=io.sockets.sockets.get(id);if(os)os.disconnect(true);}}
  if(prev){clearTimeout(prev.timer);prev.timer=null;prev.gone=null;}
  const L=p.last&&typeof p.last==='object'?p.last:null,cur=players[s.id]||prev;
  const base=cur?{pos:cur.pos,rot:cur.rot,seat:cur.seat,rollerSkates:!!cur.rollerSkates,carry:cur.carry||null,drinks:cur.drinks||[]}
   :L?{pos:Array.isArray(L.pos)&&L.pos.length===3&&L.pos.every(Number.isFinite)?L.pos:[0,0,4],rot:+L.rot||0,rollerSkates:L.rollerSkates===true,seat:typeof L.seat==='string'?L.seat.slice(0,16):null,carry:PICK[L.carry]?L.carry:null,drinks:Array.isArray(L.drinks)?L.drinks.filter(Number.isFinite).slice(-20):[]}
   :{pos:[0,0,4],rot:0,seat:null,carry:null,drinks:[]};
  const re=!!cur;players[s.id]={...(cur||{}),seen:Date.now(),joinedAt:Date.now(),cid,nick,...look(p),...base};
  const rp=players[s.id];delete rp.robot; /* 로봇 외형은 얼봇 NPC 전용 */rp.rollerSkates=ROLLER.inside(rp.pos[0],rp.pos[2])&&!!base.rollerSkates;
  if(!cur&&L&&(L.worldVersion||0)<2&&rp.pos[0]>-12&&rp.pos[0]<12&&rp.pos[2]>48&&rp.pos[2]<70){
   rp.pos=[rp.pos[0]+ROLLER.OFFSET.x,rp.pos[1],rp.pos[2]+ROLLER.OFFSET.z];rp.rollerSkates=!!base.rollerSkates;
  }
  // Restore visitors from the retired west hall or its forecourt to the nightclub entrance.
  const [savedX,,savedZ]=rp.pos;
  const inFormerHall=L?.worldVersion===2
   ? savedX>-36&&savedX<-18&&savedZ>-16&&savedZ<22
   : L?.worldVersion===3&&savedX>=-30.5&&savedX<-12&&savedZ>=-26&&savedZ<=12;
  const inFormerApproach=(L?.worldVersion===2||L?.worldVersion===3)&&savedX<-12.35&&savedZ>=12&&savedZ<=18.3;
  if(!cur&&(inFormerHall||inFormerApproach)){
   rp.pos=[-3.3,0,13.4];rp.seat=null;rp.rollerSkates=false;
  }
  if(!cur&&L&&(L.worldVersion||0)>=2&&L.worldVersion<5&&rp.pos[0]>-22&&rp.pos[0]<-2.8&&rp.pos[2]>29.7&&rp.pos[2]<55.7&&!ARCADE.inside(rp.pos[0],rp.pos[2])){
   rp.pos=[ARCADE.ARRIVE.x,0,ARCADE.ARRIVE.z];rp.seat=null;rp.rollerSkates=false;
  }
  if(venueOf(rp)==='ski'){rp.pos=[-500,0,259];rp.seat=null;delete rp.skiKit;}
  if(venueOf(rp)==='race'){const v=RaceCore.spawn(RaceCore.nearest(rp.pos[0]-RaceCore.OFFSET,rp.pos[2]).course);rp.pos=[RaceCore.OFFSET+v.x,v.y,v.z];rp.seat=null;rp.rollerSkates=false;}
  // Restore returning players on the open approach if their saved spot is now closed or occupied.
  if(rp.pos[0]>=12.35&&rp.pos[0]<=24.55&&rp.pos[2]>=-11.5&&rp.pos[2]<=12.15){
   const [x,,z]=rp.pos,A=NightStreet.alley;
   if(A.beyond(x,z)||[A.ashtray,...A.locals].some(q=>Math.hypot(x-q.x,z-q.z)<.56)){
    rp.pos=[13.05,0,11.2];rp.seat=null;
   }
  }
  if(!RaceCore.inside(rp.pos[0])&&(Coast.inAlley(rp.pos[0],rp.pos[2])||(!rp.seat&&Coast.inside(rp.pos[0])&&Coast.blocked(rp.pos[0],rp.pos[2])))){
   rp.pos=[207,0,36];rp.seat=null;
  }
  if(ROLLER.inside(rp.pos[0],rp.pos[2])&&!rp.rollerSkates)rp.pos=[ROLLER.ARRIVE.x,0,ROLLER.ARRIVE.z];
  if(!clubOpen&&!isAdmin(s.data.adminToken)&&inClosedClub(rp.pos)){rp.pos=[-3.3,0,14.5];rp.seat=null;}
  if(typeof rp.seat==='string'&&rp.seat.startsWith('R')){const seat=ROLLER.seats.find(seat=>seat.id===rp.seat);if(seat)rp.pos=[seat.x,seat.y,seat.z];else{rp.seat=null;rp.pos=[Math.max(ROLLER.T.x0+1,Math.min(ROLLER.T.x1-1,rp.pos[0])),0,rp.pos[2]];}}
  base.seat=rp.seat;
  Object.assign(base,{pos:rp.pos,rollerSkates:rp.rollerSkates});
  if(prevId)io.emit('rekey',{old:prevId,id:s.id});io.emit('player',{id:s.id,...pub()[s.id]});
  if(typeof ack==='function')ack(re||L?{ok:true,resume:base}:{ok:true});/* 유예시간이 지나도 앱이 기억한 위치/자리로 복원 */s.emit('chatHistory',historyFor(chatSectionOf(rp)));s.emit('allChatHistory',allChatHist);chatSectionSeen.set(s.id,chatSectionOf(rp));{const v=venueOf(rp);venueSeen.set(s.id,v);syncVenue(s,v);}if(!re)io.emit('chat',{sys:true,text:nick+' 님 입장!',section:chatSectionOf(rp)});bcOnline(true);npc.sync();});
 s.on('profile',(p,ack)=>{const pl=players[s.id];if(!pl)return;const nn=String(p.nick||pl.nick).trim().slice(0,16)||pl.nick;if(isBad(nn)){if(typeof ack==='function')ack({ok:false,error:'bad'});return;}if(nickTaken(nn,pl.cid,s.id)){if(typeof ack==='function')ack({ok:false,error:'nick'});s.emit('nickTaken',nn);return;}if(typeof ack==='function')ack({ok:true});Object.assign(pl,{nick:nn,...look(p)});io.emit('player',{id:s.id,...pl});});
 s.on('adminAccess',(token,ack)=>{
  s.data.adminToken=isAdmin(token)?token:null;
  const pl=players[s.id];if(!s.data.adminToken&&!clubOpen&&pl&&inClosedClub(pl.pos))ejectClubPlayer(s.id);
  if(typeof ack==='function')ack({ok:!!s.data.adminToken});
  if(s.data.adminToken)sendNpcIds(s);
 });
 const danceCommand=require('./npc-dance').recorder(s,players,isAdmin,npc,motionStore);
 // 장기 이탈: 화면이 숨겨진 채 HIDDEN_LEAVE_MS(기본 5분) 넘게 이어지면 연결을 끊음. 관리자·동작 녹화 중은 제외. 보이는 화면은 건드리지 않음
 {const clearAway=()=>{if(s.data.awayTimer){clearTimeout(s.data.awayTimer);s.data.awayTimer=null;}};
  const awayExempt=()=>isAdmin(s.data.adminToken)||!!s.data.motionRec;
  const armAway=()=>{clearAway();s.data.awayTimer=setTimeout(()=>{s.data.awayTimer=null;if(!s.data.awayHidden||!s.connected)return;if(awayExempt())return armAway();s.data.awayCut=true;s.disconnect(true);},HIDDEN_LEAVE_MS);};
  let visN=0,visT=0;
  s.on('pageVis',h=>{const now=Date.now();if(now-visT>10000){visT=now;visN=0;}if(++visN>30)return; /* 가벼운 남용 제한 */
   h=h===true||h===1;if(h===!!s.data.awayHidden)return;s.data.awayHidden=h;if(h)armAway();else clearAway();});
  s.on('disconnect',clearAway);}
 // 스키장 매점: 기존 테이블 주문 방식. 주문하면 직원이 자리로 가져다 테이블에 놓음(6회 사용).
 const SNOW_MENU=['ramen','tteokbokki','coffee','cola'];
 s.on('snowOrder',()=>{});
 function snowOrder(kind,ack){
  const pl=players[s.id],seat=pl?.seat,tb=pochaTable(seat);
  if(!pl||venueOf(pl)!=='ski'||!tb||tb[0]!=='S')return ack({ok:false,err:'테이블에 앉아야 주문할 수 있어요'});
  if(!SNOW_MENU.includes(kind))return ack({ok:false,err:'없는 메뉴'});
  const now=Date.now();if(now-(pl.lastOrder||0)<700)return ack({ok:false,err:'천천히 주문해 주세요'});
  if(snowPending.filter(o=>o.by===s.id).length>=3)return ack({ok:false,err:'주문은 3개까지 기다릴 수 있어요'});
  if(tables[tb].items.filter(i=>!i).length<=snowPending.filter(o=>o.table===tb).length)return ack({ok:false,err:'테이블이 꽉 찼어요'});
  pl.lastOrder=now;
  const start=Math.max(now,...Object.values(snowMeals).map(o=>o.start+3750));
  const order={id:++albaSeq,by:s.id,table:tb,kind,seat,start};snowPending.push(order);
  snowMeals[seat]={id:s.id,kind,start};emitVenue('ski',false,'snowMeals',[snowMeals,Date.now()]);
  ack({ok:true,id:order.id,table:tb});
  setTimeout(()=>{
   const i=snowPending.indexOf(order);if(i>=0)snowPending.splice(i,1);
   const t=tables[tb],slot=t.items.indexOf(null);
   if(slot>=0){t.items[slot]={k:kind,u:USES,by:order.by};t.t=Date.now();io.emit('tableUses',usesPub());io.emit('table',tablePub());}
   s.emit('albaDone',{id:order.id,by:order.by,ok:slot>=0,kind,table:tb});
  },start+1875-now).unref();
 };
 s.on('skiFlip',(dir,side,dur)=>{
  const pl=players[s.id],now=Date.now();
  if(!pl||venueOf(pl)!=='ski'||now-(s.data.skiFlipAt||0)<220)return;
  if(dir==='trick'){
   const ok=(pl.skiKit==='ski'&&[1,3,4,5,6,7,8,9].includes(side))||(pl.skiKit==='board'&&[2,3,4,5,6,7,10,11].includes(side));
   if(!ok)return;
   const d=Number.isFinite(dur)?Math.max(.3,Math.min(.72,dur)):.72;
   s.data.skiFlipAt=now;emitVenue('ski',false,'skiFlip',[s.id,0,0,side,d]);return;
  }
  s.data.skiFlipAt=now;emitVenue('ski',false,'skiFlip',dir!=='back'?[s.id]:side===1||side===-1?[s.id,1,side]:[s.id,1]);
 });
 s.on('pangTrick',type=>{
  const pl=players[s.id],now=Date.now();
  if(!pl||venueOf(pl)!=='sea'||!Number.isInteger(type)||type<0||type>4||now-(s.data.pangTrickAt||0)<400)return;
  s.data.pangTrickAt=now;emitVenue('sea',false,'pangTrick',[s.id,type]);
 });
 s.on('iceSkate',c=>{const pl=players[s.id];if(!pl||venueOf(pl)!=='ski'||!Number.isInteger(c)||c<0||c>7)return;pl.iceColor=c;emitVenue('ski',false,'iceSkate',[s.id,c]);});
 s.on('skiKit',(kit,color=0,left=false)=>{
  const pl=players[s.id];
  if(!pl||venueOf(pl)!=='ski'||!['','ski','board','skiLift','boardLift','sled'].includes(kit)||!Number.isInteger(color)||!((color>=0&&color<=5)||((color&4096)!==0&&color<8192&&[color&15,(color>>4)&15,(color>>8)&15].every(i=>i<11)))||(pl.skiKit===kit&&pl.snowColor===color&&!!pl.snowLeft===(kit.startsWith('board')&&left===true)))return;
  pl.skiKit=kit;pl.snowColor=color;pl.snowLeft=kit.startsWith('board')&&left===true;
  emitVenue('ski',false,'skiKit',[s.id,kit,color,pl.snowLeft]);
 });
 s.on('move',m=>{
  const pl=players[s.id];
  if(!pl||!m||!Array.isArray(m.pos)||m.pos.length!==3||!m.pos.every(Number.isFinite))return;
  if(RaceCore.inside(pl.pos[0])||RaceCore.inside(m.pos[0]))return;
  if(rollerSocial.isFollowing(s.id)||carIndex(pl.seat)>=0)return;
  endSmokeIfMoved(m.pos);
  const admin=isAdmin(s.data.adminToken),wasRoller=ROLLER.inside(pl.pos[0],pl.pos[2]),willRoller=ROLLER.inside(m.pos[0],m.pos[2]);
  if(!clubOpen&&!admin&&inClosedClub(m.pos)){
   if(inClosedClub(pl.pos))ejectClubPlayer(s.id);
   else{pl.seat=null;io.emit('seat',{id:s.id,seat:null});s.emit('accessPosition',{pos:pl.pos,rollerSkates:!!pl.rollerSkates});}
   return;
  }
  if(wasRoller!==willRoller){
   const throughDoor=Math.abs(m.pos[0]-ROLLER.DOOR.x)<ROLLER.DOOR.half-.2&&Math.abs(m.pos[2]-ROLLER.DOOR.z)<1.2&&ROLLER.near(pl.pos,ROLLER.ENTRY,3.5);
   if(!throughDoor||(willRoller&&!rollerOpen&&!admin)){
    s.emit('rollerPosition',{pos:pl.pos,rollerSkates:!!pl.rollerSkates});return;
   }
   pl.rollerSkates=false;pl.rollerMotion='idle';pl.dance=0;
   pl.pos=[m.pos[0],0,m.pos[2]];
   s.emit('rollerSkateState',{rollerSkates:false});io.emit('player',{id:s.id,...pub()[s.id]});dirty.add(s.id);return;
  }
  /* 신발을 안 신었어도 걸어서 움직일 수 있음 (문 통과가 끊기지 않게) */
  if(NightStreet.motel.beyond(m.pos[0],m.pos[2])||Coast.inAlley(m.pos[0],m.pos[2])||(!Coast.inside(m.pos[0])&&NightStreet.alley.beyond(m.pos[0],m.pos[2]))){s.emit('arcadePosition',{pos:pl.pos,rollerSkates:false});return;}
  const seaDoor=ARCADE.beach.DOOR;
  const previous=venueOf(pl),switching=previous!==chatSectionOf(m);
  if(ARCADE.beach.inside(pl.pos[0],pl.pos[2])!==ARCADE.beach.inside(m.pos[0],m.pos[2])&&
   !(Math.abs(m.pos[0]-seaDoor.x)<seaDoor.half-.2&&Math.abs(m.pos[2]-seaDoor.z)<1.3&&Math.hypot(pl.pos[0]-seaDoor.x,pl.pos[2]-seaDoor.z)<3.5)){
   s.emit('arcadePosition',{pos:pl.pos,rollerSkates:false});return;
  }
  const wasArcade=ARCADE.inside(pl.pos[0],pl.pos[2]),willArcade=ARCADE.inside(m.pos[0],m.pos[2]);
  if(wasArcade!==willArcade){const d=ARCADE.DOOR,through=Math.abs(m.pos[0]-d.x)<d.half-.2&&Math.abs(m.pos[2]-d.z)<1.2&&Math.hypot(pl.pos[0]-d.x,pl.pos[2]-d.z)<3.5;if(!through){s.emit('arcadePosition',{pos:pl.pos,rollerSkates:!!pl.rollerSkates});return;}}
  pl.pos=pl.skiKit==='sled'&&m.pos[0]<-400?skiSledPos(m.pos):m.pos;
  if(switching){
   life.cancel(s.id);
   delete pl.skiKit;
   emitVenue(previous,false,'m',[[s.id,...m.pos,0,0]]);
   const section=venueOf(pl);
   if(section==='ski')emitVenue('ski',false,'skiKit',[s.id,'']);
   chatSectionSeen.set(s.id,section);s.emit('chatHistory',historyFor(section));
   bcOnline(false);
  }
  pl.rot=Number.isFinite(+m.rot)?+m.rot:0;pl.dance=(+m.dance|0)%4;dirty.add(s.id);
 });
 s.on('boatAction',kind=>{
  const pl=players[s.id],now=Date.now();
  if(!pl||!pl.seat?.startsWith('FUN0-')||!Coast.seats.some(s=>s.id===pl.seat))return;
  if(kind==='jump'){
   if(now-(s.data.boatStart||0)<470)return;
   s.data.boatStart=now;
  }else if(kind!=='hold'||!s.data.boatStart||now-(s.data.boatHold||0)<90)return;
  else s.data.boatHold=now;
  s.broadcast.emit('boatAction',{id:s.id,kind});
 });
 s.on('seat',seat=>{
  const pl=players[s.id];if(!pl)return;
  if(seat&&(venueOf(pl)==='race'||/^(PASSCAB|RIDGE)/.test(String(seat)))){
   const v=RaceCore.taxiSeats.find(a=>a.id===seat)||RaceCore.cafeSeats.find(a=>a.id===seat);
   if(!v||venueOf(pl)!=='race'||racing.driver.has(s.id)||Math.hypot(pl.pos[0]-v.x,pl.pos[2]-v.z)>4.6||Object.entries(players).some(([id,p])=>id!==s.id&&!p.gone&&p.seat===seat)){
    s.emit('seatRejected',{seat,error:'빈자리에 가까이 가 주세요'});return;
   }
   pl.pos=[v.x,v.y,v.z];pl.rot=v.yaw;dirty.add(s.id);
  }
  if(seat&&(venueOf(pl)==='ski'||String(seat).startsWith('SNOW'))){
   const pt=Object.hasOwn(snowSeats,seat)&&snowSeats[seat];
   if(!pt||venueOf(pl)!=='ski'||(pt.length===3&&(pl.isNpc||Math.abs(pl.pos[1]-pt[2])>2))||Math.hypot(pt[0]-pl.pos[0],pt[1]-pl.pos[2])>4||
     Object.entries(players).some(([id,u])=>id!==s.id&&!u.gone&&u.seat===seat)){
    s.emit('seatRejected',{seat,error:'가까운 빈자리를 선택하세요'});return;
   }
  }
  if(typeof seat==='string'&&/^(CAB-|FUN|BED-|B[0-9])/.test(seat)){
   const car=bumperCars[carIndex(seat)],spot=car||Coast.seats.find(q=>q.id===seat);
   if(!spot||!Coast.inside(pl.pos[0])||Math.hypot(spot.x-pl.pos[0],spot.z-pl.pos[2])>(car?2.35:seat.startsWith("BED-")?2:8)||
    Object.entries(players).some(([id,o])=>id!==s.id&&!o.gone&&o.seat===seat)){
    s.emit('seatRejected',{seat,error:'빈 자리 가까이에서 다시 시도해 주세요'});return;
   }
  }
  if(typeof seat==='string'&&/^R/.test(seat)){
   const target=ROLLER.seats.find(s=>s.id===seat);
   if(!target||!ROLLER.near(pl.pos,target,1.9)||Object.entries(players).some(([id,p])=>id!==s.id&&!p.gone&&p.seat===seat)){
    s.emit('seatRejected',{seat,error:'자리에 가까이 오거나 비어 있는 의자를 골라 주세요'});return;
   }
   pl.pos=[target.x,target.y,target.z];dirty.add(s.id);
  }
  if(seat)endSmokeIfMoved();
  if(pl.carry&&/^(TAXI|CAB|SNOWCAB|PASSCAB[0-3])-/.test(seat)){
   pl.carry=null;io.emit('carry',{id:s.id,kind:null});
  }
  if(pl.seat!==seat)life.cancel(s.id);
  s.data.boatStart=0;driverInput.delete(s.id);pl.seat=seat;refreshMeals();io.emit('seat',{id:s.id,seat});
 });
 life.connect(s);
 s.emit('glasses',glassPub());
 s.emit('tableUses',usesPub());s.emit('table',tablePub());waiterJobs.forEach(j=>j&&s.emit('waiterJob',j));s.emit('tickerIdle',tickerIdle);pruneDon();s.emit('donations',donList);s.emit('boards',boardsPub());s.emit('clubDoor',{open:clubOpen});s.emit('rollerDoor',{open:rollerOpen});if(rankData)s.emit('ranking',rankData);for(const [venue,worker] of Object.entries(albaWorkers))if(worker.job)s.emit(venue==='beach'?'beachAlbaJob':venue==='roller'?'rollerAlbaJob':'albaJob',worker.job);
 s.on('drink',type=>{const pl=players[s.id];if(!pl||!pl.seat||!DRINKS.includes(type))return;if(!canDrink(pl.seat,type))return;const n=Date.now();if(n-(pl.lastDrink||0)<2000)return;pl.lastDrink=n;
  if(!['cola','cider','coffee'].includes(type)){pl.drunkN=(pl.drunkN||0)+1;const keep=(pl.drinks||[]).length>=20?6*3600e3:1800000;pl.drinks=(pl.drinks||[]).filter(x=>n-x<keep).concat(n).slice(-24);}
  if(BAR_Z[pl.seat]!==undefined){delete glasses[pl.seat];io.emit('glasses',glassPub());}const tb=pochaTable(pl.seat);if(tb)useItem(tb,type);io.emit('drink',{id:s.id,type});});
 s.emit('presets',presets);
 s.on('getTicker',(tok,ack)=>{if(typeof ack==='function')ack(isAdmin(tok)?{ok:true,rankUrl}:{ok:false});});
 s.on('setTickerIdle',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};if(!d||!isAdmin(d.token))return ack({ok:false,err:'관리자만'});tickerIdle=cleanText(String(d.text||'').replace(/\s+/g,' ').trim().slice(0,120));save();io.emit('tickerIdle',tickerIdle);io.emit('boards',boardsPub());ack({ok:true,text:tickerIdle});});
 s.on('setRank',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};if(!d||!isAdmin(d.token))return ack({ok:false,err:'관리자만'});const u=String(d.url||'').trim().slice(0,300);if(!DON.rankPayload(u))return ack({ok:false,err:'투네이션 ranking 위젯 주소가 아니에요'});
  rankUrl=u;rankData=null;save();io.emit('ranking',null);startRank();ack({ok:true,url:rankUrl});});
 for(const P of pools){pool=P;s.emit('poolState',poolPub());}
 s.on('poolChallenge',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};const T=useT(d&&d.t),me=players[s.id],to=d&&d.to,tp=players[to];if(!me)return ack({ok:false});
  const inT=pool.players.some(p=>p.id===s.id);if(pool.players.length&&!inT)return ack({ok:false,err:'게임 중이에요 — 대기열에 들어가세요'});if(inT&&pool.shots>0)return ack({ok:false,err:'게임이 이미 시작됐어요 — 다음 게임에 함께'});if(pool.players.length>=poolMax())return ack({ok:false,err:`만석 (${poolMax()}명)`});if(!inT&&pools.some(P=>P.players.some(p=>p.id===s.id)))return ack({ok:false,err:'다른 테이블에서 치는 중이에요'});if(!tp||to===s.id)return ack({ok:false,err:'상대가 없어요'});if(tp.isNpc)return ack({ok:false,err:tp.nick+'님은 지금 다른 데 정신이 팔려 있어요 😅'});if(pools.some(P=>P.players.some(p=>p.id===to)))return ack({ok:false,err:'상대가 이미 치는 중이에요'});{const q=tp.pos||[0,0,0],dd=POOL_POS.map(TP=>Math.hypot(q[0]-TP[0],q[2]-TP[1]));if(dd[T]>3||dd.some((v,i)=>i!==T&&v<dd[T]))return ack({ok:false,err:'당구대 근처에 있는 사람만 신청할 수 있어요'});}if(poolInv[to])return ack({ok:false,err:'상대가 다른 신청을 받는 중'});
  const tm=setTimeout(()=>{if(poolInv[to]&&poolInv[to].from===s.id){delete poolInv[to];s.emit('poolChallengeResult',{ok:false,msg:`${tp.nick}님이 응답하지 않았어요 (시간 초과)`});io.to(to).emit('poolInviteGone');}},20000);
  const MODE=pool.kind==='carom'?(d.mode==='3'?'3':'4'):(d.mode==='s'?'s':'8');poolInv[to]={from:s.id,tm,T,MODE};io.to(to).emit('poolInvite',{from:s.id,nick:me.nick,sec:20,t:T,mode:MODE,kind:pool.kind});ack({ok:true});});
 s.on('poolAnswer',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};const inv=poolInv[s.id];if(!inv||!d||inv.from!==d.from)return ack({ok:false,err:'신청이 만료됐어요'});clearTimeout(inv.tm);delete poolInv[s.id];useT(inv.T);
  const ch=players[inv.from],me=players[s.id];if(!ch||!me)return ack({ok:false,err:'상대가 나갔어요'});
  if(!d.accept){io.to(inv.from).emit('poolChallengeResult',{ok:false,msg:`${me.nick}님이 같이 치기 신청을 거절했어요`});return ack({ok:true});}
  const inT=pool.players.some(p=>p.id===inv.from);if((pool.players.length&&!inT)||pool.players.length>=poolMax()){io.to(inv.from).emit('poolChallengeResult',{ok:false,msg:pool.players.length>=poolMax()?'만석이라 못 들어와요':'당구대가 이미 사용 중이에요'});return ack({ok:false,err:pool.players.length>=poolMax()?'만석':'당구대가 이미 사용 중이에요'});}
  if(pools.some(P=>P.players.some(p=>p.id===s.id)))return ack({ok:false,err:'이미 치는 중이에요'});
  if(inT&&pool.shots>0){if(!pool.queue.some(q=>q.id===s.id))pool.queue.push({id:s.id,nick:me.nick});io.emit('poolState',poolPub());io.to(inv.from).emit('poolChallengeResult',{ok:true,msg:`${me.nick}님 수락 → 게임 중이라 대기 ${pool.queue.length}번째`});return ack({ok:true,queued:pool.queue.length});}
  if(!inT){if(inv.MODE)pool.mode=inv.MODE;poolReset();pool.players=[{id:inv.from,nick:ch.nick}];}pool.players.push({id:s.id,nick:me.nick});pool.msg=`🎱 ${me.nick} 합류! (${pool.players.length}명) · 차례: ${pool.players[pool.turn].nick}`;
  io.emit('poolState',poolPub());io.to(inv.from).emit('poolChallengeResult',{ok:true,msg:`${me.nick}님이 수락했어요`});io.to(inv.from).emit('poolStart',{t:inv.T});s.emit('poolStart',{t:inv.T});ack({ok:true});});
 s.on('poolLeave',()=>poolLeave(s.id));
 s.on('poolPlace',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};if(!d)return ack({ok:false});useT(d.t);const pl=pool.players[pool.turn];if(!pl||pl.id!==s.id||!pool.bih||pool.over||Date.now()<pool.busy)return ack({ok:false,err:'지금은 놓을 수 없어요'});
  const x=+d.x,y=+d.y;if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>POOL.L/2-POOL.R||Math.abs(y)>POOL.Wd/2-POOL.R)return ack({ok:false,err:'테이블 안에 놓아 주세요'});
  if(pool.balls.some(o=>o.n!==0&&!o.in&&Math.hypot(o.x-x,o.y-y)<2*POOL.R+.002))return ack({ok:false,err:'다른 공과 겹쳐요'});const c=pool.balls.find(o=>o.n===0);c.x=x;c.y=y;c.in=false;io.emit('poolState',poolPub());ack({ok:true});});
 s.on('poolSfx',d=>{if(!players[s.id]||!d||!Array.isArray(d.e))return;const now=Date.now();if(now-(s.data.psT||0)<400)return;s.data.psT=now;const e=d.e.slice(0,40).filter(x=>Array.isArray(x)&&x.length===3).map(([ms,k,g])=>[Math.max(0,Math.min(25000,+ms||0)),['cue','ball','cush','pocket'].includes(k)?k:'ball',Math.max(0,Math.min(1,+g||0))]);s.broadcast.emit('poolSfx',{t:d.t===1?1:0,e});});
 s.on('poolQueue',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};useT(d&&d.t);const me=players[s.id];if(!me)return ack({ok:false});const qi=pool.queue.findIndex(q=>q.id===s.id);
  if(d&&d.join===false){if(qi>=0)pool.queue.splice(qi,1);io.emit('poolState',poolPub());return ack({ok:true});}
  if(pool.players.some(p=>p.id===s.id))return ack({ok:false,err:'이미 치는 중이에요'});if(qi<0)pool.queue.push({id:s.id,nick:me.nick});
  if(!pool.players.length&&pool.queue.length>=2)poolNext([]);io.emit('poolState',poolPub());ack({ok:true,pos:pool.queue.findIndex(q=>q.id===s.id)+1});});
 s.on('poolNew',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};useT(d&&d.t);if(!pool.players.some(p=>p.id===s.id))return ack({ok:false});const v=pool.votes;if(v[s.id])delete v[s.id];else v[s.id]=1;const n=pool.players.filter(p=>v[p.id]).length,m=pool.players.length;if(n>=m){poolReset(true);pool.msg='🔄 모두 동의 — 새 게임!';}else pool.msg=`🔄 새 게임 동의 ${n}/${m}`;io.emit('poolState',poolPub());ack({ok:true,n,m});});
 s.on('poolShoot',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};if(!d)return ack({ok:false});const T=useT(d.t);const r=poolShot(s.id,d.a,d.p,d.sx,d.sy);if(!r.ok)return ack(r);io.emit('poolShot',{...r.shot,state:poolPub()});ack({ok:true});
  if(r.over){const prev=pool.players.slice();setTimeout(()=>{useT(T);poolNext(prev);io.emit('poolState',poolPub());},6000);}});
 s.on('clearChat',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};if(!d||!isAdmin(d.token))return ack({ok:false,err:'관리자만'});chatHist.length=0;io.emit('chatCleared');ack({ok:true});});
 // Roller access and food are validated on the server for every connected player.
 s.on('setRollerDoor',(d,ack)=>{
  ack=typeof ack==='function'?ack:()=>{};
  if(!d||!isAdmin(d.token)||typeof d.open!=='boolean')return ack({ok:false,err:'관리자만 가능'});
  rollerOpen=d.open;save();io.emit('rollerDoor',{open:rollerOpen});ack({ok:true,open:rollerOpen});
 });
 s.on('rollerTravel',(d,ack)=>{
  ack=typeof ack==='function'?ack:()=>{};const pl=players[s.id];
  if(!pl||pl.seat)return ack({ok:false,err:'자리에서 일어나 주세요'});
  const direction=typeof d==='string'?d:d&&d.direction;
  const admin=isAdmin(s.data.adminToken)||isAdmin(d&&d.token);
  if(direction==='enter'){
   if(!rollerOpen&&!admin)return ack({ok:false,err:'롤라장 문이 닫혀 있어요'});
   if(!ROLLER.near(pl.pos,ROLLER.ENTRY,2.5))return ack({ok:false,err:'택시 옆 롤라장 입구로 와 주세요'});
   pl.pos=[Math.max(ROLLER.DOOR.x-ROLLER.DOOR.half+.6,Math.min(ROLLER.DOOR.x+ROLLER.DOOR.half-.6,pl.pos[0])),0,ROLLER.DOOR.z+.45];pl.rollerSkates=false;
  }else if(direction==='exit'){
   if(!ROLLER.inside(pl.pos[0],pl.pos[2])||!(ROLLER.near(pl.pos,ROLLER.ARRIVE,2.8)||ROLLER.near(pl.pos,ROLLER.EXIT,2.8)))return ack({ok:false,err:'롤라장 출구로 와 주세요'});
   pl.pos=[Math.max(ROLLER.DOOR.x-ROLLER.DOOR.half+.6,Math.min(ROLLER.DOOR.x+ROLLER.DOOR.half-.6,pl.pos[0])),0,ROLLER.DOOR.z-.45];pl.rollerSkates=false;
  }else return ack({ok:false});
  pl.dance=0;pl.rollerMotion='idle';io.emit('player',{id:s.id,...pub()[s.id]});
  ack({ok:true,pos:pl.pos,rollerSkates:pl.rollerSkates});
 });
 s.on('arcadeStart', (request, ack) => {
  if (typeof ack !== 'function') return;
  const player = players[s.id];
  const room=ARCADE.at(player?.pos[0]);const machine = room.machines.find(item => item.id === request?.machineId);
  const nearMachine = player && machine && room.inside(player.pos[0], player.pos[2]) &&
   Math.hypot(player.pos[0] - machine.spot.x, player.pos[2] - machine.spot.z) < 2.1;
  if (!nearMachine || player.seat) return ack({ok:false, error:'게임기 앞에서 시작해 주세요'});

  const token = require('crypto').randomBytes(16).toString('hex');
  s.data.arcadeSession = {token, game:machine.game, startedAt:Date.now(), clientId:player.cid};
  ack({ok:true, token});
 });
 s.on('arcadeFinish', (request, ack) => {
  if (typeof ack !== 'function') return;
  const player = players[s.id];
  const session = s.data.arcadeSession;
  if (!player || !session || session.clientId !== player.cid || request?.token !== session.token) {
   return ack({ok:false, error:'플레이 기록을 확인할 수 없어요'});
  }
  const elapsed = Date.now() - session.startedAt;
  const score = request.score;
  const limits = {blocks:10000000, shooter:2000000, breaker:14000, racer:2500,
   pump:90000, mole:50000, rhythm:90000, ddr:90000, pingpong:7, hockey:7,
   pacman:5000000, bubble:2000000, pinball:20000000, muhan:2000000, orbit:100000000, garden:10000000, snake:1000000, gems:10000000, fruit:1000000, jump:1000000};
  if (elapsed < 100 || elapsed > 3600000 || !Number.isSafeInteger(score) || score < 0 || score > limits[session.game]) {
   return ack({ok:false, error:'유효한 점수가 아니에요'});
  }
  delete s.data.arcadeSession;
  const result = arcadeScores.record(session.game, player.cid, player.nick, score);
  if (result.changed) {save();io.emit('arcadeRankings',arcadeScores.publicScores());}
  ack({ok:true, rank:result.rank});
 });
 // 관리자: 게임기 앞 리셋 버튼 — 그 게임의 스코어보드 기록만 지우고 모두에게 반영
 s.on('arcadeResetScores',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};d=d||{};if(!isAdmin(d.token))return ack({ok:false,error:'관리자만 가능'});const game=String(d.game||'');if(!arcadeScores.reset(game))return ack({ok:false,error:'없는 게임이에요'});save();io.emit('arcadeRankings',arcadeScores.publicScores());ack({ok:true});});
 s.on('arcadeTravel',(direction,ack)=>{ack=typeof ack==='function'?ack:()=>{};const pl=players[s.id];if(!pl||pl.seat)return ack({ok:false,err:'자리에서 일어나 주세요'});const near=(q,r)=>Math.hypot(pl.pos[0]-q.x,pl.pos[2]-q.z)<r;
  if(direction==='enter'){if(!near(ARCADE.ENTRY,2.5))return ack({ok:false,err:'빨간 자동차 앞 오락실 입구로 와 주세요'});pl.pos=[ARCADE.ARRIVE.x,0,ARCADE.ARRIVE.z];}
  else if(direction==='exit'){if(!ARCADE.inside(pl.pos[0],pl.pos[2])||!near(ARCADE.ARRIVE,3))return ack({ok:false,err:'출입문으로 와 주세요'});pl.pos=[ARCADE.ENTRY.x,0,ARCADE.ENTRY.z];}else return ack({ok:false});
  pl.rollerSkates=false;pl.dance=0;io.emit('player',{id:s.id,...pub()[s.id]});dirty.add(s.id);ack({ok:true,pos:pl.pos,rollerSkates:false});});
 s.on('rollerEquip',(d,ack)=>{
  ack=typeof ack==='function'?ack:()=>{};const pl=players[s.id];
  if(!pl||pl.seat||!ROLLER.inside(pl.pos[0],pl.pos[2])||!(ROLLER.near(pl.pos,ROLLER.ARRIVE,2.3)||ROLLER.near(pl.pos,ROLLER.CHANGE,2.2)))return ack({ok:false,err:'입구 또는 롤러 교체 코너에서 이용해 주세요'});
  pl.rollerSkates=!!(d&&d.on);Object.assign(pl,ROLLER.colours(d||{}));pl.rollerMotion='idle';
  io.emit('player',{id:s.id,...pub()[s.id]});ack({ok:true,rollerSkates:pl.rollerSkates,...ROLLER.colours(pl)});
 });
 s.on('rollerMotion',motion=>{
  const pl=players[s.id];if(!pl||!pl.rollerSkates||!ROLLER.inside(pl.pos[0],pl.pos[2])||rollerSocial.isFollowing(s.id))return;
  if(!['idle','skate','run','jump'].includes(motion)||pl.rollerMotion===motion)return;
  pl.rollerMotion=motion;io.emit('rollerMotion',{id:s.id,motion});
 });
 s.on('setClubDoor',(d,ack)=>{
  ack=typeof ack==='function'?ack:()=>{};
  if(!d||!isAdmin(d.token)||typeof d.open!=='boolean')return ack({ok:false,err:'관리자만'});
  clubOpen=d.open;save();
  if(!clubOpen)for(const [id,pl] of Object.entries(players)){
   const client=io.sockets.sockets.get(id);
   if(!inClosedClub(pl.pos)||isAdmin(client&&client.data.adminToken))continue;
   ejectClubPlayer(id);
  }
  io.emit('clubDoor',{open:clubOpen,by:true});ack({ok:true,open:clubOpen});
 });
 s.on('setBoards',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};if(!d||!isAdmin(d.token))return ack({ok:false,err:'관리자만'});const was={...boards};
  if(typeof d.ticker==='boolean')boards.ticker=d.ticker;if(typeof d.rank==='boolean')boards.rank=d.rank;save();if(was.rank!==boards.rank)startRank();io.emit('boards',boardsPub());ack({ok:true,boards});});
 s.on('setPresets',(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};if(!d||!isAdmin(d.token)||!Array.isArray(d.list)||d.list.length!==3)return ack({ok:false,err:'관리자만'});
  const L=d.list.map(p=>({name:String(p&&p.name||'').trim().slice(0,20),url:String(p&&p.url||'').trim().slice(0,300)}));if(L.some(p=>!p.name||!parseYT(p.url).list))return ack({ok:false,err:'이름과 유튜브 재생목록 주소(list=)를 확인해 주세요'});
  presets=L;save();io.emit('presets',presets);ack({ok:true});});
 s.on('loadPreset',async(d,ack)=>{ack=typeof ack==='function'?ack:()=>{};if(!d||!isAdmin(d.token)||!presets[d.i])return ack({ok:false,err:'관리자만'});const P=presets[d.i],list=parseYT(P.url).list;
  let items=[];try{items=await ytPlaylistFull(list);}catch(e){return ack({ok:false,err:'재생목록을 읽지 못했어요: '+e.message});}if(!items.length)return ack({ok:false,err:'재생목록이 비었거나 비공개예요'});
  for(const t of music.playlist)if(t.type==='mp3')fs.unlink(path.join(UP,t.id),()=>{});const stamp=Date.now();
  music.playlist=items.map((it,i)=>{if(it.dur)durations[it.id]=it.dur;return {type:'yt',id:'yt_'+it.id+'_'+stamp+'_'+i,videoId:it.id,title:String(it.title||'YouTube').slice(0,200),by:'🎛 '+P.name,...(it.dur?{dur:it.dur}:{})};});
  Object.assign(music,{index:0,playing:true,startedAt:Date.now(),pausedAt:0,isDefault:false,cleared:false,shuffle:false});played=new Set();
  io.emit('chat',{sys:true,text:`🎛 재생목록을 '${P.name}' (${items.length}곡)으로 바꿨어요`});broadcastMusic();ack({ok:true,count:items.length});
  if(items.some(it=>!it.title))(async()=>{for(const t of music.playlist){if(t.title==='YouTube'){t.title=await ytTitle(t.videoId);}}broadcastMusic();})();});
 s.on('order',(kind,ack)=>{
  ack=typeof ack==='function'?ack:()=>{};const pl=players[s.id];if(!pl)return ack({ok:false,err:'입장 먼저'});
  const tb=pochaTable(pl.seat);if(tb&&tb[0]==='S')return snowOrder(kind,ack);if(!tb||!['Y','R','B'].includes(tb[0]))return ack({ok:false,err:'테이블에 앉아야 주문할 수 있어요'});
  const roller=tb[0]==='R',venue=tb[0]==='B'?'beach':roller?'roller':'pocha',worker=albaWorkers[venue];
  const allowed=roller?ROLLER.MENU:ORDER_ANJU.concat(ORDER_DRINK);
  if(!allowed.includes(kind))return ack({ok:false,err:'없는 메뉴'});
  if(roller&&!ROLLER.near(pl.pos,{x:TABLES[tb][0],z:TABLES[tb][1]},2.2))return ack({ok:false,err:'매점 테이블에 앉아 주세요'});
  const n=Date.now();if(n-(pl.lastOrder||0)<700)return ack({ok:false,err:'천천히 주문해 주세요'});
  if(worker.queue.filter(o=>o.by===s.id).length+(worker.job&&!worker.job.done&&worker.job.by===s.id?1:0)>=3)return ack({ok:false,err:'주문은 3개까지 기다릴 수 있어요'});
  if(tables[tb].items.filter(i=>!i).length<=albaPending(tb))return ack({ok:false,err:'테이블이 꽉 찼어요'});
  pl.lastOrder=n;const order={id:++albaSeq,by:s.id,nick:pl.nick,table:tb,kind};worker.queue.push(order);
  ack({ok:true,id:order.id,queue:worker.queue.length+(worker.job?1:0)});
  if(!roller)io.emit('albaQueue',worker.queue.length);albaNext(venue);
 });
 s.on('eat',kind=>{const pl=players[s.id];if(!pl||!FOODS.includes(kind))return;const tb=pochaTable(pl.seat);if(!tb||!tables[tb].items.some(i=>i&&i.k===kind))return;const n=Date.now();if(n-(pl.lastEat||0)<2000)return;pl.lastEat=n;useItem(tb,kind);io.emit('eat',{id:s.id,kind});});
 s.on('serve',q=>{const pl=players[s.id];if(!pl||pl.seat)return;const kind=q&&q.kind==='cocktail'?'cocktail':'whiskey';const x=+(q&&q.x),z=+(q&&q.z);if(!(x>=BZ.x0-.2&&x<=BZ.x1+.2&&z>=BZ.z0-.2&&z<=BZ.z1+.2))return;
  const n=Date.now();if(n-(pl.lastServe||0)<3000)return;pl.lastServe=n;s.broadcast.emit('pour',{id:s.id,kind});
  const seated=Object.values(players).filter(o=>o.seat&&BAR_Z[o.seat]!==undefined&&!glasses[o.seat]&&!life.busy(o.seat)).map(o=>o.seat);
  const cand=seated.length?seated:Object.keys(BAR_Z).filter(k=>!glasses[k]&&!life.busy(k));if(!cand.length)return;
  cand.sort((a,b)=>Math.abs(BAR_Z[a]-z)-Math.abs(BAR_Z[b]-z));const seat=cand[0];
  setTimeout(()=>{if(glasses[seat]||life.busy(seat))return;glasses[seat]={t:Date.now(),type:kind};io.emit('glasses',glassPub());},1400);});
 s.on('pickup',kind=>{const pl=players[s.id];if(!pl||pl.seat)return;const p=pl.pos||[0,0,0],sources=Coast.inside(p[0])?Coast.pickups:PICK;
  if(typeof kind!=='string'||!Object.hasOwn(sources,kind))return;
  const src=sources[kind];if(Math.hypot(p[0]-src.x,p[2]-src.z)>src.r)return;
  const n=Date.now();if(n-(pl.lastAct||0)<500)return;if(pl.holdingSpark)return;pl.lastAct=n;pl.carry=kind;io.emit('carry',{id:s.id,kind});});
 s.on('place',()=>{const pl=players[s.id];if(!pl||!pl.carry)return;const p=pl.pos||[0,0,0];let best=pochaTable(pl.seat),bd=1e9;if(!best)for(const k in TABLES){const t=TABLES[k],d=Math.hypot(p[0]-t[0],p[2]-t[1]);if(d<(t[2]||1.9)&&d<bd){bd=d;best=k;}}
  if(!best)return;const n=Date.now();if(n-(pl.lastAct||0)<500)return;pl.lastAct=n;const tb=tables[best];const fs=tb.items.indexOf(null);if(fs<0){s.emit('chat',{sys:true,text:'테이블이 꽉 찼어요 (최대 '+MAX_ITEMS+'개)'});return;}tb.items[fs]={k:pl.carry,u:USES};tb.t=n;pl.carry=null;io.emit('carry',{id:s.id,kind:null});(io.emit('tableUses',usesPub()),io.emit('table',tablePub()));});
 s.on('allChat',text=>{const pl=players[s.id];if(!pl||pl.isNpc)return;text=cleanText(String(text).slice(0,200));if(!text.trim())return;
  if(ADMIN_PW&&text.includes(ADMIN_PW)){s.emit('chat',{sys:true,text:'🔒 비밀번호는 채팅에 보내지 않았어요'});return;}
  const m={id:s.id,nick:pl.nick,text,t:Date.now(),loc:locLabel(pl),section:chatSectionOf(pl)};
  allChatHist.push(m);if(allChatHist.length>50)allChatHist.shift();
  for(const [id,sock] of io.sockets.sockets){const q=players[id];if(q&&!q.isNpc&&!q.gone)sock.emit('allChat',m);}});
 s.on('chat',text=>{const pl=players[s.id];if(!pl)return;text=String(text).slice(0,200);if(danceCommand(text))return;if(!text.trim())return;if(ADMIN_PW&&text.includes(ADMIN_PW)&&/^\s*(\/?(admin|관리자)\s*)?\d+\s*$/i.test(text)||text.trim()===ADMIN_PW){s.emit('chat',{sys:true,text:'🔒 비밀번호는 채팅에 보내지 않았어요. 🔑 버튼으로 로그인하세요'});return;}text=cleanText(text);
  const t=Date.now(),section=chatSectionOf(pl);chatHist.push({nick:pl.nick,text,t,section});if(chatHist.length>100)chatHist.shift();io.emit('chat',{id:s.id,nick:pl.nick,text,t,section});if(section==='sea'){if(!coastRideCommand(pl,text))seaNpc.onChat(s.id,text);}else if(section==='ski'){if(!skiGroupCommand(s.id,text))skiNpc.onChat(s.id,text);}else if(section==='night')npc.onChat(s.id,text);});
 s.on('duration',d=>{if(liveMusicOn)return;const t=music.playlist[d&&d.index];const sec=+(d&&d.sec);if(!t||!(sec>1&&sec<36000))return;const k=t.type==='yt'?t.videoId:t.id;if(durations[k])return;durations[k]=sec;broadcastMusic();});
 s.on('music',cmd=>{if(!cmd||!isAdmin(cmd.token)&&cmd.type!=='ended'&&cmd.type!=='error'&&cmd.type!=='playing')return;
  if(liveMusicOn&&(cmd.type==='ended'||cmd.type==='error'||cmd.type==='skip'))return; /* 라이브 방송 중에는 재생목록을 넘기지 않음 */
  if(cmd.type==='playing')return;
  const now=Date.now();
  if(cmd.type==='play'&&!music.playing&&music.index>=0){clearErrorSkipTimer();music.startedAt=now-music.pausedAt;music.playing=true;}
  else if(cmd.type==='pause'&&music.playing){clearErrorSkipTimer();music.pausedAt=now-music.startedAt;music.playing=false;}
  else if(cmd.type==='skip'||cmd.type==='ended'||cmd.type==='error'){ if(cmd.type!=='skip'&&cmd.index!==music.index)return;
   if(cmd.type==='error'){
    console.log('yt-error',cmd.code,cmd.src||'',cmd.index,(music.playlist[music.index]||{}).title||'');
    if(!music.playing)return; /* 일시정지 중 오류로 다시 재생되지 않게 */
    if(!ytFail.shouldSkipError(cmd.code))return; /* 코드 없는 오류는 건너뛰지 않음 */
    if(errorSkipTimer)return;
    const wait=ytFail.nextSkipWait(now,lastErrorSkipAt);
    if(wait>0){errorSkipTimer=setTimeout(skipAfterError,wait);return;}
    skipAfterError();return;
   }else{
    clearErrorSkipTimer();
    if(cmd.type==='ended'&&(Date.now()-music.startedAt<3000||durOf(music.playlist[music.index])))return; // 길이를 알면 서버 시계가 넘김
    if(music.playlist.length){music.index=nextIndex();music.startedAt=now;music.pausedAt=0;music.playing=true;}
   }}
  else if(cmd.type==='select'&&music.playlist[cmd.index]){clearErrorSkipTimer();music.index=cmd.index;music.startedAt=now;music.pausedAt=0;music.playing=true;}
  else if(cmd.type==='shuffleToggle'){music.shuffle=!music.shuffle;played=new Set();}
  else if(cmd.type==='shuffleNow'&&music.playlist.length>1){const cur=music.playlist[music.index];const rest=music.playlist.filter(t=>t!==cur);
   for(let i=rest.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]];}music.playlist=cur?[cur,...rest]:rest;music.index=cur?0:music.index;}
  else if(cmd.type==='clearAll'){for(const t of music.playlist)if(t.type==='mp3')fs.unlink(path.join(UP,t.id),()=>{});music.playlist=[];music.index=-1;music.playing=false;music.startedAt=0;music.pausedAt=0;music.isDefault=false;music.cleared=true;played=new Set();clearErrorSkipTimer();io.emit('chat',{sys:true,text:'🗑 관리자가 재생목록을 모두 비웠어요'});}
  else if(cmd.type==='delete'&&music.playlist[cmd.index]){const [t]=music.playlist.splice(cmd.index,1);if(t.type==='mp3')fs.unlink(path.join(UP,t.id),()=>{});
   if(cmd.index<music.index)music.index--;else if(cmd.index===music.index){if(!music.playlist.length){music.index=-1;music.playing=false;}else{music.index%=music.playlist.length;music.startedAt=now;music.pausedAt=0;}}}
  broadcastMusic();});
 s.on('bye',ack=>{poolLeave(s.id);const pl=players[s.id];if(pl){clearTimeout(pl.timer);delete players[s.id];dirty&&dirty.delete&&dirty.delete(s.id);io.emit('leave',s.id);io.emit('chat',{sys:true,text:pl.nick+' 님 퇴장',section:chatSectionOf(pl)});bcOnline();npc.sync();}s.data.kicked=true;if(typeof ack==='function')ack({ok:true});});
 s.on('disconnect',()=>{poolLeave(s.id);const pl=players[s.id];if(!pl||s.data.kicked)return;pl.gone=Date.now();clearTimeout(pl.timer);
  pl.timer=setTimeout(()=>{if(players[s.id]!==pl||!pl.gone)return;delete players[s.id];io.emit('leave',s.id);io.emit('chat',{sys:true,text:pl.nick+' 님 퇴장',section:chatSectionOf(pl)});bcOnline();},GRACE_MS);bcOnline();});
});
server.listen(PORT,'0.0.0.0',()=>{tick();restoreRemote().then(()=>{if(!ytLiveSourceTouched&&(ytLiveChannel||ytLiveSubChannel)){ytMonitor.setChannel(ytLiveChannel);ytSubMonitor.setChannel(ytLiveSubChannel);refreshYtDiag();ytLiveBroadcast(true);pollYtChannels();}tick();ensureDefault();if(!worldTimeAutoV1){worldTime='auto';worldTimeAutoV1=true;save();}});
 const ext=process.env.RENDER_EXTERNAL_URL;if(ext)setInterval(()=>fetch(ext.replace(/\/$/,'')+'/health').catch(()=>{}),10*60*1000);console.log('ERRDAY 7080 나이트 서버: http://localhost:'+PORT);console.log('관리자 로그인: 사용 가능 (고정 비밀번호)');
 const n=require('os').networkInterfaces();for(const k in n)for(const a of n[k])if(a.family==='IPv4'&&!a.internal)console.log('같은 Wi-Fi 친구 접속: http://'+a.address+':'+PORT);});
