// 모바일 관리자: 채팅 지우기 버튼이 아이콘만 나오고 탭·인원·닫기 버튼과 한 줄에 겹치지 않는지 (360px·390px 세로, 16:9 가로, PC)
const p=require('/workspace/errday-7080-night/node_modules/puppeteer-core');
const {spawn}=require('child_process'),path=require('path'),os=require('os');
const PORT=+(process.env.CC_TEST_PORT||(+(process.env.PORT||8080)+61));const base='http://127.0.0.1:'+PORT;
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const env={...process.env,PORT:String(PORT),NPC_TARGET:'8',NPC_INIT_MS:'99999999',NPC_BANTER_MS:'99999999',WAITER_OFF:'1',YT_LIVE_OFF:'1',TICKER_OFF:'1',STATE_FILE:path.join(os.tmpdir(),'errday-cc-'+Date.now()+'.json')};delete env.NPC_OFF;
const srv=spawn('node',['server.js'],{cwd:path.join(__dirname,'..'),env,stdio:'ignore'});
(async()=>{let b;try{
 for(let i=0;i<60;i++){try{if((await (await fetch(base+'/health')).json()).ok)break;}catch(e){}await sleep(300);}
 const tok=(await (await fetch(base+'/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'6651'})})).json()).token;
 b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:false,env:{...process.env,DISPLAY:process.env.DISPLAY||':7'},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
 async function run(label,vp,mobile,admin){
  const pg=await b.newPage();await pg.setViewport(vp);const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  if(admin)await pg.evaluateOnNewDocument(t=>{try{sessionStorage.setItem('adminToken',t);}catch(e){}},tok);
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
  await pg.evaluate(n=>{document.getElementById('nick').value=n;document.getElementById('enter').click();},'지우기'+label+Math.floor(Math.random()*90));
  await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:20000});await sleep(1500);
  await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));
  if(admin)await pg.waitForFunction(()=>document.getElementById('chatClear').style.display!=='none',{timeout:5000}).catch(()=>{});
  await sleep(2500); // NPC 수 표시(관리자) 도착
  const s=await pg.evaluate(()=>{const R=id=>{const e=document.getElementById(id);if(!e)return null;const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height,disp:cs.display,txt:e.innerText,sw:e.scrollWidth,cw:e.clientWidth};};
   return {title:R('chatTitle'),night:R('tabNight'),yt:R('tabYt'),cnt:R('onlineCnt'),clr:R('chatClear'),close:R('chatClose'),half:R('chatHalfBtn'),pc:matchMedia('(min-width:701px) and (pointer:fine)').matches,doc:document.documentElement.scrollWidth,iw:innerWidth};});
  console.log(label,JSON.stringify({cnt:s.cnt&&s.cnt.txt,clr:s.clr&&s.clr.txt,w:s.clr&&Math.round(s.clr.w),title:s.title&&[Math.round(s.title.l),Math.round(s.title.r)]}));
  const vis=['night','yt','cnt','clr','close'].filter(k=>s[k]&&s[k].disp!=='none'&&s[k].w>0&&!(k==='clr'&&!admin));
  const rows=vis.map(k=>s[k]);let overlap=false;for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const a=rows[i],c=rows[j];if(a.l<c.r-0.5&&c.l<a.r-0.5&&a.t<c.b-0.5&&c.t<a.b-0.5)overlap=true;}
  ok(!overlap,'['+label+'] title buttons do not overlap');
  ok(rows.every(r=>r.l>=s.title.l-1&&r.r<=s.title.r+1),'['+label+'] all title buttons inside the title row');
  const top=Math.min(...rows.map(r=>r.t)),bot=Math.max(...rows.map(r=>r.b));if(mobile)ok(bot-top<=40,'['+label+'] everything on a single line (height '+Math.round(bot-top)+')');
  if(admin){ok(s.clr.disp!=='none','['+label+'] clear button visible for admin');
   if(mobile){ok(s.clr.txt.trim()==='🗑'&&s.clr.w<=42,'['+label+'] mobile clear button is icon-only 🗑 ('+JSON.stringify(s.clr.txt)+', '+Math.round(s.clr.w)+'px)');
    ok(await pg.$eval('#chatClear',e=>e.getAttribute('aria-label')==='채팅 지우기'&&e.title==='채팅 지우기'),'['+label+'] aria-label/title kept');
    ok(/\(NPC \d+\)/.test(s.cnt.txt),'['+label+'] admin sees NPC count next to online count: '+s.cnt.txt);
    ok(s.night.sw<=s.night.cw+1&&s.yt.sw<=s.yt.cw+1,'['+label+'] tab labels not clipped');}
   else ok(/채팅 지우기/.test(s.clr.txt)&&/🧹/.test(s.clr.txt)&&!/🗑/.test(s.clr.txt),'['+label+'] PC keeps text button: '+JSON.stringify(s.clr.txt));}
  ok(s.doc<=s.iw+1,'['+label+'] no horizontal page overflow');ok(errs.length===0,'['+label+'] no page errors '+errs.join('|'));
  await pg.close();}
 await run('360x640',{width:360,height:640,isMobile:true,hasTouch:true,deviceScaleFactor:2},true,true);
 await run('390x844',{width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2},true,true);
 await run('320x568',{width:320,height:568,isMobile:true,hasTouch:true,deviceScaleFactor:2},true,true);
 await run('landscape-640x360',{width:640,height:360,isMobile:true,hasTouch:true,deviceScaleFactor:2},true,true);
 await run('landscape-844x390',{width:844,height:390,isMobile:true,hasTouch:true,deviceScaleFactor:2},true,true);
 await run('pc-1280x720',{width:1280,height:720},false,true);
 await run('non-admin-360',{width:360,height:640,isMobile:true,hasTouch:true,deviceScaleFactor:2},true,false);
 }catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
 try{b&&await b.close();}catch(e){}srv.kill();console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);
})();
