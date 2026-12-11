const p=require('/workspace/errday-7080-night/node_modules/puppeteer-core');
const {io}=require('/workspace/errday-7080-night/node_modules/socket.io-client');
const base=process.env.BASE||('http://127.0.0.1:'+(process.env.PORT||8080));
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:false,env:{...process.env,DISPLAY:process.env.DISPLAY||':7'},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const obs=[];for(let i=0;i<14;i++){const o=io(base,{transports:['websocket']});await new Promise(r=>o.on('connect',r));o.emit('join',{nick:'참여봇'+i+'_'+Math.floor(Math.random()*900),clientId:'ul'+i+Date.now()});obs.push(o);}
 async function settle(pg,open){await sleep(150);await pg.waitForFunction(o=>{const u=document.getElementById('userList');if(!u)return false;const cs=getComputedStyle(u);const m=new DOMMatrix(cs.transform).m41;return o?(m===0||cs.transform==='none'):(cs.display==='none'||cs.visibility==='hidden');},{timeout:8000}).catch(()=>{});await sleep(100);}
async function run(label,vp,mobile){
  const pg=await b.newPage();await pg.setViewport(vp);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
  await pg.evaluate(n=>{document.getElementById('nick').value=n;document.getElementById('enter').click();},'드로어'+label+Math.floor(Math.random()*90));
  await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:20000});
  await sleep(1500);
  await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));
  await sleep(900);
  const state=()=>pg.evaluate(()=>{const u=document.getElementById('userList');const c=document.getElementById('chat').getBoundingClientRect();if(!u)return {none:true,chat:c.toJSON()};const r=u.getBoundingClientRect();const cs=getComputedStyle(u);const oc=document.getElementById('onlineCnt').getBoundingClientRect();const ob=document.getElementById('onlineCnt');const el=document.elementFromPoint(oc.x+oc.width/2,oc.y+oc.height/2);return {open:u.classList.contains('open'),vis:cs.visibility,disp:cs.display,tf:cs.transform,r:r.toJSON(),chat:c.toJSON(),items:[...u.querySelectorAll('.ulb div')].map(d=>d.textContent),head:u.querySelector('.ulh span').textContent,scrollable:u.scrollHeight>u.clientHeight,btnOnTop:el===ob||ob.contains(el),stageCls:document.body.classList.contains('chatStage')};});
  const btn='#onlineCnt';
  ok(await pg.$eval(btn,e=>/👥/.test(e.textContent)),'['+label+'] button shows count');
  await pg.click(btn);await settle(pg,true);
  let s=await state();
  console.log(label,JSON.stringify({open:s.open,vis:s.vis,tf:s.tf,r:s.r,chat:s.chat,n:s.items&&s.items.length,sc:s.scrollable}));
  ok(s.open&&s.vis==='visible','['+label+'] drawer open+visible');
  if(mobile){
   ok(s.r.right<=s.chat.right+1&&s.r.right>=s.chat.right-1,'['+label+'] drawer flush to right edge of chat');
   ok(s.r.left>=s.chat.left&&s.r.top>=s.chat.top&&s.r.bottom<=s.chat.bottom+1&&s.r.width>120,'['+label+'] drawer inside chat bounds');
   ok(s.btnOnTop,'['+label+'] participants button still on top/clickable');
  }
  ok(s.items.length>=15&&s.items.every(t=>t.length>2),'['+label+'] list has items non-empty ('+s.items.length+')');
  ok(/접속자 \d+명/.test(s.head),'['+label+'] header count '+s.head);
  if(mobile){const sc=await pg.evaluate(()=>{const u=document.getElementById('userList');u.scrollTop=9999;return {st:u.scrollTop,scrollable:u.scrollHeight>u.clientHeight};});ok(sc.scrollable?sc.st>0:true,'['+label+'] list scrolls when long');}
  await pg.click(btn);await settle(pg,false);
  s=await state();
  ok(!s.open&&(s.vis==='hidden'||s.disp==='none'),'['+label+'] drawer closed on 2nd tap');
  if(mobile)ok(s.r.left>=s.chat.right-1,'['+label+'] drawer slid out to the right of chat');
  // reopen, then close chat -> reset
  await pg.click(btn);await sleep(500);
  ok((await state()).open,'['+label+'] reopened');
  await pg.click('#chatClose').catch(()=>{});
  if(!mobile)await pg.evaluate(()=>document.getElementById('hud').classList.remove('showChat'));
  await sleep(500);
  s=await state();ok(!s.open,'['+label+'] closing chat resets drawer');
  await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));await sleep(600);
  s=await state();ok(!s.open,'['+label+'] drawer still closed after chat reopen');
  if(mobile){
   await pg.click('#chatIn');await pg.keyboard.type('테스트');await sleep(300);
   ok(await pg.$eval('#chatIn',e=>e.textContent==='테스트'&&e.getAttribute('contenteditable')==='true'),'['+label+'] contenteditable input still works');
   await pg.evaluate(()=>{const e=document.getElementById('chatIn');e.textContent='';e.blur();});
   if(label==='portrait'){const st=await pg.evaluate(()=>({cs:document.body.classList.contains('chatStage'),a:document.querySelector('a-scene').getBoundingClientRect().height,h:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chat-stage-h')),mob:getComputedStyle(document.getElementById('mob')).display}));
    ok(st.cs&&Math.abs(st.a-st.h)<3&&st.mob!=='none','['+label+'] 16:9 stage + joystick intact '+JSON.stringify(st));}
  }
  ok(errs.length===0,'['+label+'] no page errors '+errs.join(';'));
  await pg.close();
 }
 const mobUA='Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
 async function mrun(label,w,h){const orig=b.newPage.bind(b);b.newPage=async()=>{const pg=await orig();await pg.setUserAgent(mobUA);await pg.emulate?.call(pg,{viewport:{width:w,height:h,isMobile:true,hasTouch:true,deviceScaleFactor:2},userAgent:mobUA});return pg;};try{await run(label,{width:w,height:h,isMobile:true,hasTouch:true,deviceScaleFactor:2},true);}finally{b.newPage=orig;}}
 await mrun('portrait',390,844);
 await mrun('landscape',844,390);
 await run('desktop',{width:1280,height:800},false);
 obs.forEach(o=>o.close());await b.close();
 console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
