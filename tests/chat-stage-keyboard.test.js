// 모바일 세로 채팅창 16:9 고정: 자판 열고 닫아도(안드로이드 resizes-content 에서 390x360 처럼 가로>세로가 돼도, iOS visualViewport 축소) 안 깨지는지
const p=require('/workspace/errday-7080-night/node_modules/puppeteer-core');
const base=process.env.BASE||('http://127.0.0.1:'+(process.env.PORT||8080));
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const UA='Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
const W=390,H=844,STAGE=Math.round(W*9/16);
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:false,env:{...process.env,DISPLAY:process.env.DISPLAY||':7'},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 async function open(label,fakeVV){
  const pg=await b.newPage();const cdp=await pg.target().createCDPSession();
  await pg.setUserAgent(UA);
  // 실제 폰처럼: screen 크기는 390x844 그대로, 창(레이아웃) 높이만 자판만큼 줄어듦
  const setWin=async h=>cdp.send('Emulation.setDeviceMetricsOverride',{width:W,height:h,deviceScaleFactor:2,mobile:true,screenWidth:W,screenHeight:H});
  await setWin(H);
  await pg.emulate?.call(pg,{viewport:{width:W,height:H,isMobile:true,hasTouch:true,deviceScaleFactor:2},userAgent:UA});
  await setWin(H);
  if(fakeVV)await pg.evaluateOnNewDocument(()=>{const vv=new EventTarget();vv.height=innerHeight;vv.width=innerWidth;vv.offsetTop=0;vv.offsetLeft=0;vv.scale=1;vv.pageTop=0;Object.defineProperty(window,'visualViewport',{value:vv,configurable:true});window.__vvSet=(h,top)=>{vv.height=h;vv.offsetTop=top;vv.dispatchEvent(new Event('resize'));vv.dispatchEvent(new Event('scroll'));};});
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
  await pg.evaluate(n=>{document.getElementById('nick').value=n;document.getElementById('enter').click();},'자판'+label+Math.floor(Math.random()*90));
  await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:20000});
  await sleep(1500);
  return {pg,setWin,errs};
 }
 const measure=(pg)=>pg.evaluate(()=>{
  const sc=document.querySelector('a-scene'),cv=sc.canvas,R=e=>e.getBoundingClientRect().toJSON();
  const rd=sc.renderer,pr=rd.getPixelRatio();
  const vis=id=>{const e=document.getElementById(id);const cs=getComputedStyle(e);const r=e.getBoundingClientRect();return {d:cs.display,r:R(e),show:cs.display!=='none'&&r.width>0};};
  return {stage:document.body.classList.contains('chatStage'),typing:document.body.classList.contains('typing'),iw:innerWidth,ih:innerHeight,
   scene:R(sc),canvas:R(cv),buf:{w:cv.width/pr,h:cv.height/pr},aspect:sc.camera.aspect,chat:R(document.getElementById('chat')),chatIn:vis('chatIn'),mob:vis('mob'),jump:vis('jumpBtn'),act:vis('actBar'),
   shift:getComputedStyle(document.documentElement).getPropertyValue('--chat-shift')};});
 const near=(a,b,t=1.5)=>Math.abs(a-b)<=t;
 function check(label,m,shiftTop){
  const top=shiftTop||0;
  ok(m.stage,'['+label+'] chatStage 유지');
  ok(near(m.scene.top,top)&&near(m.scene.width,W)&&near(m.scene.height,STAGE),'['+label+'] a-scene '+Math.round(m.scene.top)+'/'+Math.round(m.scene.width)+'x'+Math.round(m.scene.height)+' == '+W+'x'+STAGE);
  ok(near(m.canvas.width,W)&&near(m.canvas.height,STAGE)&&near(m.canvas.top,top),'['+label+'] canvas rect 16:9 '+Math.round(m.canvas.width)+'x'+Math.round(m.canvas.height));
  ok(near(m.buf.w,W,1)&&near(m.buf.h,STAGE,1),'['+label+'] 그리기 버퍼 16:9 '+m.buf.w+'x'+m.buf.h);
  ok(Math.abs(m.aspect-W/STAGE)<0.01,'['+label+'] camera.aspect '+m.aspect.toFixed(3));
  ok(near(m.chat.top,STAGE+top),'['+label+'] #chat top = 스테이지 바로 아래 '+Math.round(m.chat.top));
  ok(m.chatIn.show&&m.chatIn.r.bottom<=m.ih+top+1&&m.chatIn.r.top>=m.chat.top,'['+label+'] 입력칸 보임 '+Math.round(m.chatIn.r.top)+'-'+Math.round(m.chatIn.r.bottom)+' (창높이 '+m.ih+')');
  for(const k of ['mob','jump','act']){if(!m[k].show&&k==='act')continue;ok(m[k].show&&m[k].r.bottom<=STAGE+top+1&&m[k].r.top>=top-1,'['+label+'] '+k+' 16:9 안에 표시 '+Math.round(m[k].r.top)+'-'+Math.round(m[k].r.bottom));}
 }
 // ===== 안드로이드(resizes-content): 창 높이가 실제로 줄었다 늘어남 =====
 {
  const {pg,setWin,errs}=await open('and');
  const full0=await measure(pg);
  ok(!full0.stage&&Math.abs(full0.scene.height-H)<2,'[and] 채팅 열기 전엔 전체화면 '+Math.round(full0.scene.height));
  await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));await sleep(900);
  let m=await measure(pg);check('1 채팅 처음 열림 390x844',m);
  const base0=JSON.stringify([m.scene,m.canvas,m.aspect.toFixed(3)]);
  const kb=async(h,tag)=>{await setWin(h);await sleep(150);await pg.evaluate(()=>{const e=document.getElementById('chatIn');if(document.activeElement!==e)e.focus();});await sleep(1200);const mm=await measure(pg);ok(mm.ih===h,'['+tag+'] 창 높이 '+mm.ih+' (w>h='+(mm.iw>mm.ih)+')');check(tag,mm);return mm;};
  const close=async tag=>{await pg.evaluate(()=>document.getElementById('chatIn').blur());await setWin(H);await sleep(1400);const mm=await measure(pg);ok(mm.ih===H,'['+tag+'] 창 높이 복귀');check(tag,mm);const cur=JSON.stringify([mm.scene,mm.canvas,mm.aspect.toFixed(3)]);if(cur!==base0)console.log('DIFF',base0,cur);ok(cur===base0,'['+tag+'] 처음과 완전히 동일');return mm;};
  await kb(360,'2 자판 열림 390x360 (w>h)');
  await close('3 자판 닫힘 390x844');
  await kb(380,'4 자판 다시 열림 390x380');
  await close('5 자판 닫힘 390x844');
  // 열림 도중 창 크기가 여러 번 흔들려도(애니메이션) 유지
  await pg.evaluate(()=>document.getElementById('chatIn').focus());
  for(const h of [700,560,430,360,420,500]){await setWin(h);await sleep(120);}
  await sleep(1000);m=await measure(pg);check('5b 자판 애니메이션 중간(500)',m);
  await pg.evaluate(()=>document.getElementById('chatIn').blur());await setWin(H);await sleep(1200);
  // 채팅창 닫기
  await pg.click('#chatClose').catch(()=>pg.evaluate(()=>document.getElementById('hud').classList.remove('showChat')));await sleep(1200);
  m=await measure(pg);
  ok(!m.stage&&near(m.scene.top,0)&&near(m.scene.height,H,2)&&near(m.scene.width,W),'[6 채팅 닫음] 전체화면 복원 '+Math.round(m.scene.width)+'x'+Math.round(m.scene.height));
  ok(near(m.canvas.height,H,2)&&near(m.buf.h,H,2)&&near(m.buf.w,W,2)&&Math.abs(m.aspect-W/H)<0.01,'[6] 캔버스·버퍼·카메라 비율 복원 '+m.buf.w+'x'+m.buf.h+' aspect '+m.aspect.toFixed(3));
  // 닫은 뒤 다시 열어도 처음과 같음
  await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));await sleep(900);
  m=await measure(pg);check('7 다시 열기',m);
  ok(errs.length===0,'[and] 페이지 오류 없음 '+errs.join(';'));
  await pg.close();
 }
 // ===== iOS 사파리: 창은 그대로, visualViewport만 줄고 offsetTop 이 생김 =====
 {
  const {pg,errs}=await open('ios',true);
  await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));await sleep(900);
  let m=await measure(pg);check('ios 1 처음',m);
  for(let i=0;i<2;i++){
   await pg.evaluate(()=>{document.getElementById('chatIn').focus();window.__vvSet(430,120);});await sleep(1200);
   m=await measure(pg);const sh=parseFloat(m.shift)||0;
   ok(sh===120,'[ios '+(i+1)+'] 화면이 밀린 만큼 보정 shift='+sh);
   check('ios '+(i+1)+' 자판 열림',m,sh);
   ok(m.chat.bottom<=430+120+1,'[ios '+(i+1)+'] 채팅창이 자판 위 '+Math.round(m.chat.bottom));
   await pg.evaluate(()=>{document.getElementById('chatIn').blur();window.__vvSet(844,0);});await sleep(1200);
   m=await measure(pg);check('ios '+(i+1)+' 자판 닫힘',m);
  }
  ok(errs.length===0,'[ios] 페이지 오류 없음 '+errs.join(';'));
  await pg.close();
 }
 // ===== 진짜 가로(폰을 눕힘): 16:9 고정 아님 =====
 {
  const {pg,errs}=await open('land');
  const cdp=await pg.target().createCDPSession();
  await cdp.send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:2,mobile:true,screenWidth:844,screenHeight:390});await sleep(600);
  await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));await sleep(900);
  let m=await measure(pg);ok(!m.stage&&near(m.scene.height,390,2),'[land] 진짜 가로에선 16:9 고정 안 함 '+m.stage+' '+Math.round(m.scene.height));
  // 세로 16:9 고정 중 눕히면 해제
  await cdp.send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:2,mobile:true,screenWidth:W,screenHeight:H});await sleep(1200);
  m=await measure(pg);ok(m.stage,'[land] 다시 세로 + 채팅 열림 → 16:9');
  await cdp.send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:2,mobile:true,screenWidth:844,screenHeight:390});await sleep(1500);
  m=await measure(pg);ok(!m.stage&&near(m.scene.height,390,2),'[land] 눕히면 16:9 해제 '+m.stage+' '+Math.round(m.scene.height));
  ok(errs.length===0,'[land] 페이지 오류 없음');
  await pg.close();
 }
 await b.close();
 console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
