// 성능 최적화 테스트: 조명 수·전광판 텍스처 업로드·이방성(글자 선명도)·미리보기 3D 정지·백그라운드 탭 일시정지
const p=require('/workspace/errday-7080-night/node_modules/puppeteer-core');
const base=process.env.BASE||('http://127.0.0.1:'+(process.env.PORT||8080));
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MOBILE_UA='Mozilla/5.0 (Linux; Android 12; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:false,env:{...process.env,DISPLAY:process.env.DISPLAY||':7'},args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const stats={};
 async function run(label,mobile){
  const pg=await b.newPage();
  if(mobile){await pg.setUserAgent(MOBILE_UA);await pg.setViewport({width:390,height:800,isMobile:true,hasTouch:true,deviceScaleFactor:2});}else await pg.setViewport({width:1280,height:800});
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  // GPU 텍스처 업로드 횟수 세기
  await pg.evaluateOnNewDocument(()=>{try{localStorage.clear();sessionStorage.clear();}catch(e){}window.__up=0;for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){if(!C)continue;for(const f of ['texImage2D','texSubImage2D']){const o=C.prototype[f];C.prototype[f]=function(){window.__up++;return o.apply(this,arguments);};}}});
  await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});
  await pg.waitForSelector('#enter:not([disabled])',{timeout:90000});
  await sleep(2500);
  // 입장 전: 미리보기 3D 가 돌고 있어야 함
  ok(await pg.evaluate(()=>pv!==null),'['+label+'] preview 3D exists before entering');
  // 조명
  const L=await pg.evaluate(()=>{const s=document.querySelector('a-scene'),o={point:0,spot:0,zero:0};s.object3D.traverse(x=>{if(x.isPointLight){o.point++;if(!x.intensity)o.zero++;}if(x.isSpotLight){o.spot++;if(!x.intensity)o.zero++;}});return o;});
  console.log('['+label+'] lights',JSON.stringify(L));stats[label]=L;
  ok(L.zero===0,'['+label+'] no zero-intensity point/spot lights ('+L.zero+')');
  ok(L.point+L.spot<=(mobile?29:37),'['+label+'] point+spot lights reduced ('+(L.point+L.spot)+', was 41)');
  await pg.evaluate(()=>{document.getElementById('nick').value='성능봇'+Math.floor(Math.random()*900);document.getElementById('enter').click();});
  await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:20000});
  await sleep(2500);
  // 미리보기 3D 정지
  ok(await pg.evaluate(()=>pv===null),'['+label+'] preview WebGL released after entering');
  // 1.5초 전체 순회 제거 + 전광판 업로드 0
  await pg.evaluate(()=>{const s=document.querySelector('a-scene');window.__trav=0;const o=s.object3D.traverse;s.object3D.traverse=function(){const st=new Error().stack.split('\n').slice(2,5).join(' | ');if(!/collectWalls/.test(st)){window.__trav++;(window.__stk=window.__stk||[]).push(st);}return o.apply(this,arguments);};window.__up=0;window.__s0=document.querySelector('a-scene').renderer.info.render.frame;});
  await sleep(4200);
  const m=await pg.evaluate(()=>({trav:window.__trav,up:window.__up,frames:document.querySelector('a-scene').renderer.info.render.frame-window.__s0}));
  console.log('['+label+'] 4.2s:',JSON.stringify(m),JSON.stringify(await pg.evaluate(()=>window.__stk||[])));stats[label].m=m;
  ok(m.trav===0,'['+label+'] no periodic full-scene traverse ('+m.trav+')');
  ok(m.up<=3,'['+label+'] GPU texture uploads while idle ~0 ('+m.up+' in 4.2s)');
  // 전광판: 셰이더 값으로 흐름, 텍스처 버전 안 변함
  const t1=await pg.evaluate(()=>{let u=null;document.querySelector('a-scene').object3D.traverse(o=>{if(o.material&&o.material.uniforms&&o.material.uniforms.uShift)u=o.material.uniforms;});return u?{sh:u.uShift.value,ver:u.uMask.value.version,pc:u.uPc.value}:null;});
  await sleep(1200);
  const t2=await pg.evaluate(()=>{let u=null;document.querySelector('a-scene').object3D.traverse(o=>{if(o.material&&o.material.uniforms&&o.material.uniforms.uShift)u=o.material.uniforms;});return {sh:u.uShift.value,ver:u.uMask.value.version};});
  ok(t1&&t1.sh!==t2.sh,'['+label+'] ticker scrolls by shader offset ('+(t1&&t1.sh)+' -> '+t2.sh+')');
  ok(t1&&t1.ver===t2.ver,'['+label+'] ticker texture not re-uploaded (version '+t2.ver+')');
  // 글자 텍스처 선명도: 모든 캔버스 텍스처가 최대 이방성
  const A=await pg.evaluate(()=>{const R=document.querySelector('a-scene').renderer,AN=R.capabilities.getMaxAnisotropy(),bad=[];let n=0,hi=0;document.querySelector('a-scene').object3D.traverse(o=>{const m=o.material,t=m&&m.map;if(t&&t.isCanvasTexture){n++;if(t.anisotropy!==AN)bad.push(t.anisotropy);if(t.image&&t.image.width>=1024)hi++;}});return {AN,n,bad:bad.length,hi};});
  console.log('['+label+'] aniso',JSON.stringify(A));
  ok(A.n>20&&A.bad===0,'['+label+'] all '+A.n+' canvas textures at max anisotropy '+A.AN);
  // 새로 만든 글자(말풍선·이름표)도 최대 이방성 + 2배/3배 해상도 유지
  const K=await pg.evaluate(()=>{const e=document.createElement('a-entity');e.setAttribute('ktext','value:선명도 확인;size:48;width:2');document.getElementById('world').appendChild(e);return new Promise(r=>setTimeout(()=>{const t=e.getObject3D('mesh').material.map;r({an:t.anisotropy,h:t.image.height,AN:document.querySelector('a-scene').renderer.capabilities.getMaxAnisotropy()});},300));});
  ok(K.an===K.AN&&K.h>=48*2*1.7-1,'['+label+'] new ktext texture keeps 2x resolution ('+K.h+'px) and max anisotropy ('+K.an+')');
  const ratio=await pg.evaluate(()=>document.querySelector('a-scene').renderer.getPixelRatio());
  console.log('['+label+'] pixelRatio',ratio);
  // 백그라운드 탭: 일시정지/재개 (소켓 유지)
  await pg.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});await sleep(300);
  const h=await pg.evaluate(()=>({playing:document.querySelector('a-scene').isPlaying,sock:socket.connected}));
  ok(h.playing===false&&h.sock===true,'['+label+'] hidden tab pauses 3D, socket stays connected');
  await pg.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  const f0=await pg.evaluate(()=>document.querySelector('a-scene').renderer.info.render.frame);await sleep(1200);
  const h2=await pg.evaluate(()=>({playing:document.querySelector('a-scene').isPlaying,f:document.querySelector('a-scene').renderer.info.render.frame}));
  ok(h2.playing===true&&h2.f>f0,'['+label+'] visible again resumes rendering ('+f0+' -> '+h2.f+')');
  // 입장 화면이 다시 열리면 미리보기 새로 생성, 다시 닫으면 해제
  await pg.evaluate(()=>document.getElementById('entry').classList.remove('hidden'));await sleep(500);
  ok(await pg.evaluate(()=>pv!==null),'['+label+'] preview re-created when entry reopens');
  await pg.evaluate(()=>document.getElementById('entry').classList.add('hidden'));await sleep(500);
  ok(await pg.evaluate(()=>pv===null),'['+label+'] preview released again');
  ok(errs.length===0,'['+label+'] no page errors '+errs.join(';'));
  await pg.close();
 }
 await run('desktop',false);await run('mobile',true);
 await b.close();
 console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
