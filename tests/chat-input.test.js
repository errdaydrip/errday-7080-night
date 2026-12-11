const p=require('/workspace/errday-7080-night/node_modules/puppeteer-core');
const {io}=require('/workspace/errday-7080-night/node_modules/socket.io-client');
const base=process.env.BASE||('http://127.0.0.1:'+(process.env.PORT||8080));
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:false,env:{...process.env,DISPLAY:process.env.DISPLAY||':7'},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const obs=io(base,{transports:['websocket']});const got=[];obs.on('chat',m=>{if(!m.sys)got.push(m.text);});
 await new Promise(r=>obs.on('connect',r));
 obs.emit('join',{nick:'관찰'+Math.floor(Math.random()*900),clientId:'obs'+Date.now()});
 async function run(label,vp){
  const pg=await b.newPage();await pg.setViewport(vp);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
  const nick='입력봇'+label+Math.floor(Math.random()*90);
  await pg.evaluate(n=>{document.getElementById('nick').value=n;document.getElementById('enter').click();},nick);
  await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:20000});
  await pg.evaluate(()=>document.getElementById('hud').classList.add('showChat'));
  await sleep(600);
  const attrs=await pg.evaluate(()=>{const e=document.getElementById('chatIn');const r=e.getBoundingClientRect();return {tag:e.tagName,ce:e.getAttribute('contenteditable'),hint:e.getAttribute('enterkeyhint'),ph:e.getAttribute('data-placeholder'),before:getComputedStyle(e,'::before').content,h:+r.height.toFixed(1),font:getComputedStyle(e).fontSize,inputs:document.querySelectorAll('#chatForm input').length};});
  console.log(label,JSON.stringify(attrs));
  ok(attrs.tag==='DIV'&&attrs.ce==='true','['+label+'] contenteditable div');
  ok(attrs.hint==='send'&&attrs.ph==='채팅...','['+label+'] enterkeyhint send + placeholder');
  ok(attrs.before.includes('채팅...'),'['+label+'] placeholder visible when empty');
  ok(attrs.inputs===0,'['+label+'] no input in chat form');
  ok(parseFloat(attrs.font)>=16,'['+label+'] font >=16');
  await pg.click('#chatIn');
  await pg.keyboard.type('안녕하세요 채팅');
  await pg.keyboard.press('Enter');
  await sleep(800);
  let st=await pg.evaluate(()=>({html:document.getElementById('chatIn').innerHTML,txt:document.getElementById('chatIn').textContent}));
  ok(got.includes('안녕하세요 채팅'),'['+label+'] Enter sends message');
  ok(st.html==='' ,'['+label+'] cleared after send '+JSON.stringify(st));
  const ph2=await pg.evaluate(()=>getComputedStyle(document.getElementById('chatIn'),'::before').content);
  ok(ph2.includes('채팅...'),'['+label+'] placeholder back after send');
  // IME composing enter should not send
  const n0=got.length;
  await pg.evaluate(()=>{const e=document.getElementById('chatIn');e.focus();e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));e.textContent='한글';e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',keyCode:229,isComposing:true,bubbles:true,cancelable:true}));});
  await sleep(500);
  ok(got.length===n0,'['+label+'] composing Enter does not send');
  await pg.evaluate(()=>{const e=document.getElementById('chatIn');e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'한글'}));});
  await pg.keyboard.press('Enter');await sleep(700);
  ok(got.includes('한글'),'['+label+'] Enter after composition sends');
  // paste multiline rich
  await pg.evaluate(()=>{const e=document.getElementById('chatIn');e.focus();const dt=new DataTransfer();dt.setData('text/plain','첫줄\n둘째줄 '+('가'.repeat(250)));dt.setData('text/html','<b>첫줄</b><br>둘째줄');e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));});
  await sleep(200);
  st=await pg.evaluate(()=>({txt:document.getElementById('chatIn').textContent,html:document.getElementById('chatIn').innerHTML,h:document.getElementById('chatIn').getBoundingClientRect().height}));
  ok(!/\n/.test(st.txt)&&st.txt.startsWith('첫줄 둘째줄')&&st.txt.length<=200&&!/<b>/.test(st.html),'['+label+'] paste plain single-line within 200 ('+st.txt.length+')');
  // typing over limit
  await pg.evaluate(()=>{document.getElementById('chatIn').textContent='';});
  await pg.evaluate(()=>{const e=document.getElementById('chatIn');e.textContent='나'.repeat(230);e.dispatchEvent(new InputEvent('input',{bubbles:true}));});
  const len=await pg.$eval('#chatIn',e=>e.textContent.length);
  ok(len===200,'['+label+'] max length 200 enforced ('+len+')');
  // send button
  await pg.evaluate(()=>{document.getElementById('chatIn').textContent='버튼전송 '+location.pathname;});
  const tag=await pg.$eval('#chatIn',e=>e.textContent);
  await pg.click('#chatForm button');await sleep(700);
  ok(got.includes(tag.trim()),'['+label+'] send button works');
  ok(errs.length===0,'['+label+'] no page errors '+errs.join(';'));
  await pg.close();
 }
 await run('PC',{width:1280,height:800});
 await run('MOB',{width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
 obs.close();await b.close();
 console.log(fail_());
 function fail_(){return fails.length?'FAILED: '+fails.join(' | '):'ALL PASS';}
 process.exit(fails.length?2:0);
})().catch(e=>{console.error(e);process.exit(1);});
