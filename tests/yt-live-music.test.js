const p=require('/workspace/errday-7080-night/node_modules/puppeteer-core');
const {io}=require('/workspace/errday-7080-night/node_modules/socket.io-client');
const base=process.env.BASE||('http://127.0.0.1:'+(process.env.PORT||8080));
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:false,env:{...process.env,DISPLAY:process.env.DISPLAY||':7'},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const pg=await b.newPage();await pg.setViewport({width:1280,height:800});
 await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});
 await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
 await pg.evaluate(async()=>{const r=await fetch('/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'6651'})});const j=await r.json();sessionStorage.setItem('adminToken',j.token);});
 await pg.reload({waitUntil:'domcontentloaded'});
 await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
 await pg.evaluate(()=>{document.getElementById('nick').value='라이브봇';document.getElementById('enter').click();});
 await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:20000});
 await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));
 await sleep(4000);
 const snap=()=>pg.evaluate(()=>{
  let vid=null,st=null;try{vid=yt.getVideoData().video_id;st=yt.getPlayerState();}catch(e){}
  return {now:document.getElementById('now').textContent,vid,st,liveVideoId:music.liveVideoId||null,index:music.index,playing:music.playing,
   title:(music.playlist[music.index]||{}).title,n:music.playlist.length,
   ytTab:document.getElementById('tabYt').classList.contains('on'),liveBadge:document.getElementById('tabYt').classList.contains('live'),
   frame:document.getElementById('ytChatFrame').getAttribute('src')};
 });
 const ctl=io(base,{transports:['websocket']});
 const tok=await pg.evaluate(()=>sessionStorage.getItem('adminToken'));
 const override=url=>new Promise(r=>ctl.emit('ytLiveOverride',{token:tok,url},r));
 const before=await snap();console.log('before',JSON.stringify(before));
 ok(!before.liveVideoId,'starts in normal playlist mode');
 const r1=await override('https://www.youtube.com/watch?v=N-YWM69XwmA');
 await sleep(6000);
 const live=await snap();console.log('live',JSON.stringify(live),r1);
 ok(r1.ok&&r1.active,'admin live connect ok');
 ok(live.liveVideoId==='N-YWM69XwmA','music state carries liveVideoId');
 ok(live.vid==='N-YWM69XwmA','player loaded live videoId');
 ok(/유튜브 라이브 방송 중/.test(live.now),'now-playing shows live label: '+live.now);
 ok(live.ytTab&&live.liveBadge,'YouTube chat tab activated');
 ok(live.frame&&live.frame.includes('live_chat?v=N-YWM69XwmA'),'live chat iframe loaded');
 ok(live.index===before.index && live.title===before.title,'playlist index preserved during live');
 // ended event from client should not skip playlist while live
 ctl.emit('music',{type:'ended',index:live.index});
 await sleep(1500);
 const live2=await snap();
 ok(live2.index===before.index&&live2.vid==='N-YWM69XwmA','ended event ignored during live');
 // player-reported stream end
 await pg.evaluate(()=>socket.emit('ytLiveEnded',{videoId:'N-YWM69XwmA'}));
 await sleep(5000);
 const after=await snap();console.log('after',JSON.stringify(after));
 ok(!after.liveVideoId,'live mode off after stream end');
 ok(after.index===before.index,'same playlist track after live');
 ok(before.n? (after.vid && after.vid!=='N-YWM69XwmA') : after.st!==1,'player left live video '+after.vid+' state '+after.st);
 ok(!/라이브 방송 중/.test(after.now),'now-playing back to track: '+after.now);
 ok(!after.ytTab,'YouTube tab back to night chat');
 // connect again then admin clears
 await override('N-YWM69XwmA');await sleep(5000);
 const live3=await snap();ok(live3.vid==='N-YWM69XwmA','reconnect live');
 await override('');await sleep(5000);
 const after2=await snap();console.log('after clear',JSON.stringify(after2));
 ok(!after2.liveVideoId && (before.n? after2.vid!=='N-YWM69XwmA' : after2.st!==1),'admin clear returns to playlist');
 ctl.close();await b.close();
 console.log(fails.length?'FAILED: '+fails.join(' | '):'ALL PASS');process.exit(fails.length?2:0);
})().catch(e=>{console.error(e);process.exit(1);});
