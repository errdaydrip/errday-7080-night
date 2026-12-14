
// 모바일: 채팅창이 열려 있을 때 뒤로가기 → 채팅창만 닫힘 / 닫혀 있으면 원래대로 페이지 나감 / 버튼으로 닫은 뒤엔 한 번에 나감
const p=require('/workspace/errday-7080-night/node_modules/puppeteer-core');
const {spawn}=require('child_process'),path=require('path'),os=require('os');
const PORT=+(process.env.CB_TEST_PORT||(+(process.env.PORT||8080)+67));const base='http://127.0.0.1:'+PORT;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const srv=spawn('node',['server.js'],{cwd:path.join(__dirname,'..'),env:{...process.env,PORT:String(PORT),NPC_OFF:'1',WAITER_OFF:'1',YT_LIVE_OFF:'1',TICKER_OFF:'1',STATE_FILE:path.join(os.tmpdir(),'errday-back-'+Date.now()+'.json')},stdio:'ignore'});
const UA='Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
(async()=>{let b;try{
 for(let i=0;i<60;i++){try{if((await (await fetch(base+'/health')).json()).ok)break;}catch(e){}await sleep(300);}
 b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
 const chatOpen=pg=>pg.evaluate(()=>document.getElementById('hud').classList.contains('showChat'));
 const onApp=pg=>pg.url().startsWith(base)&&!pg.url().includes('/health');
 async function fresh(vp,mobile){
  const pg=await b.newPage();await pg.setViewport(vp);if(mobile)await pg.setUserAgent(UA);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/health',{waitUntil:'domcontentloaded'}); /* 이전 페이지: 나가면 여기로 돌아옴 */
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:90000});await pg.waitForSelector('#enter:not([disabled])',{timeout:120000});
  await pg.evaluate(()=>{document.getElementById('nick').value='뒤로'+Math.floor(Math.random()*900);document.getElementById('enter').click();});
  await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:30000});await sleep(1500);
  return {pg,errs};}
 const openChat=async pg=>{await pg.evaluate(()=>document.getElementById('chatToggle').click());await sleep(500);};
 const back=async pg=>{await pg.goBack({timeout:15000}).catch(()=>{});await sleep(700);};
 // 1) 채팅 열고 뒤로가기 → 채팅만 닫힘, 페이지 그대로
 {const {pg,errs}=await fresh({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2},true);
  await openChat(pg);ok(await chatOpen(pg),'[1] 채팅창 열림');
  const href=await pg.evaluate(()=>location.href);
  await back(pg);ok(onApp(pg),'[1] 뒤로가기 후에도 앱 페이지 그대로 '+pg.url());
  ok(!(await chatOpen(pg)),'[1] 뒤로가기로 채팅창이 닫힘');
  ok(await pg.evaluate(h=>location.href===h,href),'[1] 주소 그대로');
  // 2) 채팅 닫힌 상태에서 뒤로가기 → 원래대로 나감
  await back(pg);ok(!onApp(pg),'[2] 채팅 닫힌 뒤 뒤로가기 → 페이지 나감 '+pg.url());
  ok(errs.length===0,'[1-2] 페이지 오류 없음 '+errs.join('|'));await pg.close();}
 // 3) 열고 버튼으로 닫기 → 뒤로가기 한 번에 나감
 {const {pg,errs}=await fresh({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2},true);
  await openChat(pg);await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));
  const closed=await pg.evaluate(()=>{const c=document.getElementById('chatClose');if(c&&getComputedStyle(c).display!=='none'){c.click();return 'close';}document.getElementById('chatToggle').click();return 'toggle';});
  await sleep(900);ok(!(await chatOpen(pg)),'[3] 버튼('+closed+')으로 채팅창 닫힘');
  await back(pg);ok(!onApp(pg),'[3] 버튼으로 닫은 뒤 뒤로가기 한 번에 나감 '+pg.url());
  ok(errs.length===0,'[3] 페이지 오류 없음 '+errs.join('|'));await pg.close();}
 // 3b) 여러 번 열고 닫아도 기록이 쌓이지 않음
 {const {pg}=await fresh({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2},true);
  for(let i=0;i<3;i++){await openChat(pg);await pg.evaluate(()=>{const c=document.getElementById('chatClose');if(c&&getComputedStyle(c).display!=='none')c.click();else document.getElementById('chatToggle').click();});await sleep(800);}
  await back(pg);ok(!onApp(pg),'[3b] 3번 열고 닫은 뒤에도 뒤로가기 한 번에 나감 '+pg.url());await pg.close();}
 // 4) PC: 기록 표시를 넣지 않음
 {const {pg}=await fresh({width:1400,height:900},false);
  await openChat(pg);ok(!(await pg.evaluate(()=>!!(history.state&&history.state.errdayChat))),'[4] PC 는 기록 표시 없음');await pg.close();}
}catch(e){console.log('FAIL exception',e.stack||e.message);fails.push('exception');}finally{if(b)await b.close().catch(()=>{});srv.kill();}
 if(fails.length){console.log('FAILED',fails.length);process.exit(1);}console.log('chat-back OK');process.exit(0);})();
