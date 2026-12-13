// PC 채팅창 크기·유튜브 채팅 입력칸 가림 방지·참여자 창 위치 테스트
const p=require('/workspace/errday-7080-night/node_modules/puppeteer-core');
const {io}=require('/workspace/errday-7080-night/node_modules/socket.io-client');
const base=process.env.BASE||('http://127.0.0.1:'+(process.env.PORT||8080));
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:false,env:{...process.env,DISPLAY:process.env.DISPLAY||':7'},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const obs=[];for(let i=0;i<8;i++){const o=io(base,{transports:['websocket']});await new Promise(r=>o.on('connect',r));o.emit('join',{nick:'크기봇'+i+'_'+Math.floor(Math.random()*900),clientId:'dc'+i+Date.now()});obs.push(o);}
 async function run(label,vp){
  const pg=await b.newPage();await pg.setViewport(vp);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
  await pg.evaluate(n=>{document.getElementById('nick').value=n;document.getElementById('enter').click();},'PC'+label+Math.floor(Math.random()*90));
  await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:20000});
  await sleep(1500);
  const R=sel=>pg.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom,d:getComputedStyle(e).display};},sel);
  const W=vp.width,H=vp.height;
  let c=await R('#chat');
  console.log(label,'chat',JSON.stringify(c));
  const ew=Math.min(420,Math.max(340,W*0.34));ok(Math.abs(c.w-ew)<2&&c.h>=Math.min(540,H-150)-1&&c.h<=541,'['+label+'] chat size ~420x540 ('+Math.round(c.w)+'x'+Math.round(c.h)+')');
  ok(c.x>=0&&c.y>=0&&c.r<=W&&c.b<=H,'['+label+'] chat inside viewport');
  for(const s of ['#topbar','#music']){const t=await R(s);if(t&&t.d!=='none'&&t.w>0)ok(!(t.x<c.r&&t.r>c.x&&t.y<c.b&&t.b>c.y),'['+label+'] chat does not overlap '+s+' '+JSON.stringify([t.y,t.b]));}
  const msgs=await R('#msgs'),form=await R('#chatForm');
  ok(msgs.h>=250&&form.b<=c.b&&form.y>=msgs.b-1,'['+label+'] night messages area tall ('+Math.round(msgs.h)+'), form inside chat');
  // night chat typing + send
  await pg.click('#chatIn');await pg.keyboard.type('안녕 크게 보임');await pg.keyboard.press('Enter');await sleep(600);
  ok(await pg.evaluate(()=>/안녕 크게 보임/.test(document.getElementById('msgs').textContent)&&document.getElementById('chatIn').textContent===''),'['+label+'] night chat send works');
  // 유튜브 탭 모양 흉내 (paint()와 같은 클래스 조작)
  await pg.evaluate(()=>{const c=document.getElementById('chat');c.classList.add('ytMode');document.getElementById('ytChatPane').classList.remove('hidden');document.getElementById('msgs').classList.add('hidden');document.getElementById('chatForm').classList.add('hidden');document.getElementById('ytChatOff').classList.add('hidden');document.getElementById('ytChatFrame').classList.remove('hidden');document.getElementById('ytChatPop').classList.remove('hidden');});
  await sleep(200);
  const pane=await R('#ytChatPane'),fr=await R('#ytChatFrame'),pop=await R('#ytChatPop');c=await R('#chat');
  console.log(label,'yt',JSON.stringify({pane,fr,pop}));
  ok(fr.h>=H*0.4&&fr.h>=400||fr.h>=H-250,'['+label+'] yt frame tall ('+Math.round(fr.h)+')');
  ok(fr.w>=c.w-30&&fr.b<=c.b&&fr.y>=c.y,'['+label+'] yt frame fills chat width & inside chat');
  ok(pane.h>=fr.h-1&&pop&&pop.b<=c.b+0.5&&pop.d!=='none','['+label+'] yt popup link visible inside chat');
  ok(Math.abs(c.h-Math.min(540,H-150))<2,'['+label+'] chat height unchanged in yt mode');
  // 참여자 창
  await pg.evaluate(()=>document.getElementById('chat').classList.remove('ytMode'));
  await pg.evaluate(()=>{document.getElementById('ytChatPane').classList.add('hidden');document.getElementById('msgs').classList.remove('hidden');document.getElementById('chatForm').classList.remove('hidden');});
  await pg.click('#onlineCnt');await sleep(400);
  const u=await R('#userList');c=await R('#chat');
  console.log(label,'ul',JSON.stringify(u));
  ok(u.d!=='none'&&u.x>=0&&u.y>=0&&u.r<=W&&u.b<=H,'['+label+'] userList fully inside viewport');
  ok(u.x>=c.r-1||u.b<=c.y,'['+label+'] userList does not overlap chat ('+Math.round(u.x)+' vs '+Math.round(c.r)+')');
  const hdr=await R('#chatTitle');ok(!(u.x<c.r&&u.r>c.x&&u.y<hdr.b&&u.b>hdr.y),'['+label+'] userList does not cover chat header');
  const mus=await R('#music');if(mus&&mus.d!=='none')ok(!(u.x<mus.r&&u.r>mus.x&&u.y<mus.b&&u.b>mus.y),'['+label+'] userList does not overlap music panel');
  await pg.click('#onlineCnt');await sleep(300);
  ok(errs.length===0,'['+label+'] no page errors '+errs.join(';'));
  await pg.close();
 }
 await run('1280x800',{width:1280,height:800});
 await run('1920x1080',{width:1920,height:1080});
 await run('1024x700',{width:1024,height:700});
 obs.forEach(o=>o.close());await b.close();
})().catch(e=>{console.error(e);process.exit(2)});

// ---- PC 채팅창 절반 크기 토글 (#chatHalfBtn) ----
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:false,env:{...process.env,DISPLAY:process.env.DISPLAY||':7'},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const rect=(pg,sel)=>pg.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom,d:getComputedStyle(e).display};},sel);
 async function enter(pg,nick){
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
  await pg.evaluate(n=>{document.getElementById('nick').value=n;document.getElementById('enter').click();},nick);
  await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:30000});
  await sleep(1500);
 }
 const settled=async(pg,target)=>{try{await pg.waitForFunction(t=>Math.abs(document.getElementById('chat').getBoundingClientRect().height-t)<2, {timeout:15000}, target);}catch(e){} await sleep(200);};
 async function desktop(label,vp){
  const pg=await b.newPage();await pg.setViewport(vp);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await pg.evaluate(()=>localStorage.removeItem('errday_chat_half'));
  await enter(pg,'절반'+label+Math.floor(Math.random()*90));
  const W=vp.width,H=vp.height,full=Math.min(540,H-150),half=Math.min(270,H/2-75);
  const btn=await rect(pg,'#chatHalfBtn'),hdr=await rect(pg,'#chatTitle'),oc=await rect(pg,'#onlineCnt');
  ok(btn&&btn.d!=='none'&&btn.w>20&&btn.h>14,'['+label+'] PC toggle button visible '+JSON.stringify(btn&&[Math.round(btn.w),Math.round(btn.h),btn.d]));
  ok(btn.x>=oc.r-1&&btn.b<=hdr.b+1&&btn.y>=hdr.y-1,'['+label+'] toggle sits in chat header on one row (header h '+Math.round(hdr.h)+')');
  ok(hdr.h<=40,'['+label+'] chat header not wrapped ('+Math.round(hdr.h)+')');
  const tabsOk=await pg.evaluate(()=>[...document.querySelectorAll('#chatTabs .chatTab')].every(e=>e.scrollWidth<=e.clientWidth+1));
  ok(tabsOk,'['+label+'] chat tabs not clipped');
  let c=await rect(pg,'#chat');ok(Math.abs(c.h-full)<2,'['+label+'] default full height ('+Math.round(c.h)+' vs '+full+')');
  // 절반으로
  await pg.click('#chatHalfBtn');await settled(pg,half);
  c=await rect(pg,'#chat');
  ok(Math.abs(c.h-half)<3,'['+label+'] click -> half height ('+Math.round(c.h)+' vs '+half+')');
  ok(await pg.evaluate(()=>document.getElementById('chatHalfBtn').textContent.includes('크게')&&localStorage.getItem('errday_chat_half')==='1'),'['+label+'] button shows expand label & saved');
  const form=await rect(pg,'#chatForm'),inp=await rect(pg,'#chatIn'),msgs=await rect(pg,'#msgs');
  ok(form.d!=='none'&&inp.h>=20&&form.b<=c.b+0.5&&form.y>=c.y&&inp.b<=H,'['+label+'] half: chat input fully visible inside chat (form bottom '+Math.round(form.b)+', chat bottom '+Math.round(c.b)+')');
  ok(msgs.h>=80,'['+label+'] half: messages area still usable ('+Math.round(msgs.h)+')');
  const msg='절반크기'+Math.floor(Math.random()*900);
  await pg.click('#chatIn');await pg.keyboard.type(msg);await pg.keyboard.press('Enter');await sleep(600);
  ok(await pg.evaluate(m=>document.getElementById('msgs').textContent.includes(m)&&document.getElementById('chatIn').textContent==='',msg),'['+label+'] half: night chat send works');
  // 유튜브 탭 (paint()와 같은 클래스 조작)
  await pg.evaluate(()=>{const c=document.getElementById('chat');c.classList.add('ytMode');document.getElementById('ytChatPane').classList.remove('hidden');document.getElementById('msgs').classList.add('hidden');document.getElementById('chatForm').classList.add('hidden');document.getElementById('ytChatOff').classList.add('hidden');document.getElementById('ytChatFrame').classList.remove('hidden');document.getElementById('ytChatPop').classList.remove('hidden');});
  await sleep(300);
  c=await rect(pg,'#chat');const pane=await rect(pg,'#ytChatPane'),fr=await rect(pg,'#ytChatFrame'),pop=await rect(pg,'#ytChatPop');
  ok(Math.abs(c.h-half)<3,'['+label+'] half: height kept in yt mode ('+Math.round(c.h)+')');
  ok(fr.h>=100&&fr.b<=c.b&&pane.b<=c.b+0.5,'['+label+'] half: yt frame inside chat ('+Math.round(fr.h)+')');
  ok(pop&&pop.d!=='none'&&pop.b<=c.b+0.5,'['+label+'] half: yt popup link visible inside chat');
  await pg.evaluate(()=>{document.getElementById('chat').classList.remove('ytMode');document.getElementById('ytChatPane').classList.add('hidden');document.getElementById('msgs').classList.remove('hidden');document.getElementById('chatForm').classList.remove('hidden');});
  // 참여자 창
  await pg.click('#onlineCnt');await sleep(500);
  const u=await rect(pg,'#userList');c=await rect(pg,'#chat');
  ok(u&&u.d!=='none'&&u.x>=0&&u.y>=0&&u.r<=W&&u.b<=H,'['+label+'] half: userList inside viewport '+JSON.stringify(u&&[Math.round(u.y),Math.round(u.h)]));
  ok(u.x>=c.r-1||u.b<=c.y,'['+label+'] half: userList does not overlap chat');
  await pg.click('#onlineCnt');await sleep(300);
  // 새로고침 후 유지
  await pg.reload({waitUntil:'domcontentloaded'});await sleep(2500);
  await pg.evaluate(()=>{const e=document.getElementById('entry');if(e&&!e.classList.contains('hidden')){document.getElementById('nick').value='절반재'+Math.floor(Math.random()*90);const b=document.getElementById('enter');if(!b.disabled)b.click();}});
  await sleep(2500);await settled(pg,half);
  c=await rect(pg,'#chat');
  ok(await pg.evaluate(()=>document.getElementById('chat').classList.contains('half'))&&Math.abs(c.h-half)<3,'['+label+'] reload keeps half height ('+Math.round(c.h)+')');
  // 다시 크게
  await pg.click('#chatHalfBtn');await settled(pg,full);
  c=await rect(pg,'#chat');
  ok(Math.abs(c.h-full)<2,'['+label+'] click again -> full height ('+Math.round(c.h)+' vs '+full+')');
  ok(await pg.evaluate(()=>document.getElementById('chatHalfBtn').textContent.includes('절반')&&localStorage.getItem('errday_chat_half')==='0'),'['+label+'] button shows shrink label & saved full');
  await pg.reload({waitUntil:'domcontentloaded'});await sleep(2500);await settled(pg,full);
  c=await rect(pg,'#chat');ok(!await pg.evaluate(()=>document.getElementById('chat').classList.contains('half'))&&Math.abs(c.h-full)<2,'['+label+'] reload keeps full height ('+Math.round(c.h)+')');
  ok(errs.length===0,'['+label+'] no page errors '+errs.join(';'));
  await pg.close();
 }
 async function mobile(label,vp){
  const pg=await b.newPage();await pg.setViewport(vp);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await pg.evaluate(()=>localStorage.setItem('errday_chat_half','1'));
  await enter(pg,'모바일'+Math.floor(Math.random()*90));
  await pg.evaluate(()=>{const h=document.getElementById('hud');if(!h.classList.contains('showChat'))document.getElementById('chatToggle').click();});
  await sleep(1000);
  const btn=await rect(pg,'#chatHalfBtn'),c=await rect(pg,'#chat'),form=await rect(pg,'#chatForm');
  console.log(label,'mobile',JSON.stringify({btn,c}));
  ok(!btn||btn.d==='none'||btn.w===0,'['+label+'] mobile hides toggle button');
  ok(c.d!=='none'&&Math.abs(c.w-vp.width)<2&&form.b<=c.b+1&&form.b<=vp.height+1,'['+label+'] mobile chat layout unchanged (w '+Math.round(c.w)+', form inside)');
  ok(errs.length===0,'['+label+'] no page errors '+errs.join(';'));
  await pg.close();
 }
 await desktop('1280x800',{width:1280,height:800});
 await desktop('1024x700',{width:1024,height:700});
 await mobile('390x844',{width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
 await b.close();
 console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
