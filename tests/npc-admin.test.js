// 관리자에게만 NPC 구분 정보(npcIds)가 가고, 일반 접속자에게는 NPC 여부가 새지 않는지 확인
const {spawn}=require('child_process'),path=require('path'),os=require('os');
const {io}=require('/workspace/errday-7080-night/node_modules/socket.io-client');
const PORT=+(process.env.NPC_ADMIN_TEST_PORT||(+(process.env.PORT||8080)+51));const base='http://127.0.0.1:'+PORT;
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const env={...process.env,PORT:String(PORT),NPC_TARGET:'6',NPC_INIT_MS:'99999999',NPC_BANTER_MS:'99999999',GRACE_MS:'800',WAITER_OFF:'1',YT_LIVE_OFF:'1',TICKER_OFF:'1',STATE_FILE:path.join(os.tmpdir(),'errday-npc-admin-'+Date.now()+'.json')};
delete env.NPC_OFF;delete env.NPC_ID_PREFIX;delete env.GEMINI_API_KEY;delete env.GROQ_API_KEY;
const srv=spawn('node',['server.js'],{cwd:path.join(__dirname,'..'),env,stdio:'ignore'});
function client(nick){const c=io(base,{transports:['websocket'],forceNew:true});c.players={};c.raw=[];c.npcIds=null;
 c.on('init',d=>{c.myId=d.id;c.players={...d.players};c.raw.push(d.players);});c.on('player',p=>{c.raw.push(p);c.players[p.id]={...(c.players[p.id]||{}),...p};});c.on('leave',id=>{delete c.players[id];});
 c.on('npcIds',a=>{c.npcIds=a;});
 c.ready=new Promise(r=>c.on('connect',()=>{c.emit('join',{nick,clientId:'adm_'+nick+Date.now()},()=>r());}));return c;}
const ask=(c,ev,...a)=>new Promise(r=>c.emit(ev,...a,r));
(async()=>{try{
 for(let i=0;i<60;i++){try{if((await (await fetch(base+'/health')).json()).ok)break;}catch(e){}await sleep(300);}
 const G=client('일반손님'),A=client('관리자님');await G.ready;await A.ready;
 const tok=(await (await fetch(base+'/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'6651'})})).json()).token;
 for(let i=0;i<100&&Object.keys(G.players).length<6;i++)await sleep(300);
 const ar=await ask(A,'adminAccess',tok);ok(ar&&ar.ok,'admin access ok');
 for(let i=0;i<30&&!A.npcIds;i++)await sleep(100);
 ok(Array.isArray(A.npcIds)&&A.npcIds.length>=3,'admin socket receives NPC id list ('+(A.npcIds||[]).length+')');
 ok(G.npcIds===null,'normal client never receives npcIds');
 const ids=Object.keys(G.players).filter(id=>id!==G.myId&&id!==A.myId);
 ok(ids.length>=3&&ids.every(id=>(A.npcIds||[]).includes(id)),'NPC ids visible to normal client look like ordinary players and match admin list');
 ok(ids.every(id=>!/npc/i.test(id)&&id.length===20),'NPC ids do not reveal "npc" and look like socket ids: '+ids[0]);
 const leaks=JSON.stringify(G.raw);ok(!/isNpc|"npc"/.test(leaks),'no isNpc/npc field in data sent to normal clients');
 // 새 NPC 가 들어오거나 나가면 관리자에게만 갱신
 A.npcIds=null;const al=await ask(A,'adminList',tok);ok(al.ok&&al.list.filter(p=>p.npc===true).length>=3&&al.list.filter(p=>p.npc).every(p=>/🤖$/.test(p.nick)),'adminList flags NPC rows (npc:true)');
 const kid=A.npcIds&&A.npcIds[0]||al.list.find(p=>p.npc).id;const kr=await ask(A,'adminKick',{token:tok,id:kid});ok(kr.ok,'admin kicks an NPC');
 for(let i=0;i<30&&!A.npcIds;i++)await sleep(100);
 ok(Array.isArray(A.npcIds)&&!A.npcIds.includes(kid),'admin list refreshes after NPC leaves');
 ok(G.npcIds===null,'normal client still got nothing');
 // 일반 접속자의 adminList 거부
 const gl=await ask(G,'adminList','wrong');ok(!gl.ok,'normal client cannot adminList');
 G.close();A.close();
 }catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
 srv.kill();console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);
})();
