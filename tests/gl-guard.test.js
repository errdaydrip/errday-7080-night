// 모바일 3D 화면이 하얗게 비는 문제 대비: 그래픽 끊김 복구·좌표 NaN 방어·그래픽 메모리 반납
const assert=require('assert');const G=require('../public/gl-guard.js');
// ---- 1) 순수 로직 ----
assert.ok(G.finite3([1,2,3]));assert.ok(!G.finite3([1,NaN,3]));assert.ok(!G.finite3([1,Infinity,3]));assert.ok(!G.finite3([1,2]));assert.ok(!G.finite3(null));assert.ok(!G.finite3(['1',2,3]));
assert.deepStrictEqual(G.safePos([NaN,0,0],[0,0,4]),[0,0,4]);assert.strictEqual(G.safeNum(Infinity,5),5);assert.strictEqual(G.safeNum(2,5),2);
function fake(){const L={};return {addEventListener:(t,f)=>{(L[t]=L[t]||[]).push(f);},fire:(t)=>{let pd=false;(L[t]||[]).forEach(f=>f({preventDefault(){pd=true;}}));return pd;}};}
function mkStore(){const m={};return {getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v);}};}
function timers(){let t=0,id=0;const q=new Map();return {setTimeout:(f,ms)=>{q.set(++id,[t+ms,f]);return id;},clearTimeout:i=>q.delete(i),advance(ms){t+=ms;for(const [i,[at,f]] of [...q])if(at<=t){q.delete(i);f();}},now:()=>1e6+t};}
{ // 복구되면 새로고침 안 함
 const cv=fake(),T=timers(),notes=[];let reloads=0;const r=G.createRecovery({canvas:cv,notice:m=>notes.push(m),reload:()=>reloads++,store:mkStore(),...T});
 assert.ok(cv.fire('webglcontextlost'),'preventDefault 호출(복구 허용)');assert.ok(r.lost);assert.strictEqual(notes[0],G.MSG_LOST);
 T.advance(3000);cv.fire('webglcontextrestored');T.advance(10000);assert.strictEqual(reloads,0);assert.strictEqual(notes[notes.length-1],null);assert.ok(!r.lost);}
{ // 복구 안 되면 6초 뒤 새로고침 1번 (그 전에 저장 훅 호출) → 10분 안에 또 끊기면 새로고침 대신 '브라우저 완전 종료' 안내 + 다시 시도 버튼
 const cv=fake(),T=timers(),notes=[];let reloads=0,saved=0;const st=mkStore();cv.style={};const r=G.createRecovery({canvas:cv,notice:(m,x)=>notes.push([m,x]),reload:()=>reloads++,beforeReload:()=>saved++,store:st,...T});
 cv.fire('webglcontextlost');assert.strictEqual(cv.style.visibility,'hidden','끊긴 캔버스 숨김(깨진 아이콘 안 보이게)');T.advance(5900);assert.strictEqual(reloads,0);T.advance(200);assert.strictEqual(reloads,1);assert.strictEqual(saved,1);
 const c2=fake();G.createRecovery({canvas:c2,notice:(m,x)=>notes.push([m,x]),reload:()=>reloads++,store:st,...T});c2.fire('webglcontextlost');T.advance(6100);
 assert.strictEqual(reloads,1,'새로고침 반복 안 함(크롬 그래픽 차단 방지)');const last=notes[notes.length-1];assert.strictEqual(last[0],G.MSG_FAIL);assert.ok(last[1]&&last[1].retry);assert.ok(/완전히 종료/.test(G.MSG_FAIL));
 T.advance(601000);const c4=fake();G.createRecovery({canvas:c4,notice:()=>{},reload:()=>reloads++,store:st,...T});c4.fire('webglcontextlost');T.advance(6100);assert.strictEqual(reloads,2,'10분 지나면 다시 1번 시도');
 const c5=fake();c5.style={};G.createRecovery({canvas:c5,notice:()=>{},reload:()=>reloads++,store:mkStore(),...T});c5.fire('webglcontextlost');c5.fire('webglcontextrestored');assert.strictEqual(c5.style.visibility,'','복구되면 다시 보임');}
{ // 이벤트 없이 끊긴 경우도 폴링으로 잡기
 const cv=fake(),T=timers();let lost=false,reloads=0;const r=G.createRecovery({canvas:cv,isLost:()=>lost,notice:()=>{},reload:()=>reloads++,store:mkStore(),...T});
 r.check();lost=true;r.check();assert.ok(r.lost);lost=false;r.check();assert.ok(!r.lost,'스스로 돌아오면 해제');T.advance(10000);assert.strictEqual(reloads,0);}
console.log('PASS gl-guard logic');
// ---- 2) 브라우저(모바일 크기) ----
const p=require('../node_modules/puppeteer-core');const {spawn}=require('child_process'),path=require('path'),os=require('os');
const PORT=+(process.env.CC_TEST_PORT||(+(process.env.PORT||8080)+63));const base='http://127.0.0.1:'+PORT;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const env={...process.env,PORT:String(PORT),NPC_OFF:'1',WAITER_OFF:'1',YT_LIVE_OFF:'1',TICKER_OFF:'1',GRACE_MS:'4000',STATE_FILE:path.join(os.tmpdir(),'errday-gl-'+Date.now()+'.json')};
const srv=spawn('node',['server.js'],{cwd:path.join(__dirname,'..'),env,stdio:'ignore'});
(async()=>{let b;try{
 for(let i=0;i<60;i++){try{if((await (await fetch(base+'/health')).json()).ok)break;}catch(e){}await sleep(300);}
 b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
 const pg=await b.newPage();await pg.setViewport({width:473,height:1024,isMobile:true,hasTouch:true,deviceScaleFactor:2});await pg.setUserAgent('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36');
 const errs=[];pg.on('pageerror',e=>errs.push(e.message+' @'+String(e.stack||'').split('\n').slice(1,3).join(' ')));
 await pg.goto(base+'/',{waitUntil:'domcontentloaded',timeout:90000});await pg.waitForSelector('#enter:not([disabled])',{timeout:120000});
 const nick='글끊김'+Math.floor(Math.random()*90);
 await pg.evaluate(n=>{document.getElementById('nick').value=n;document.getElementById('enter').click();},nick);
 await pg.waitForFunction(()=>document.getElementById('entry').classList.contains('hidden'),{timeout:30000});await sleep(2500);
 ok(await pg.evaluate(()=>!!window.__glRec),'복구 감시가 시작됨');
 ok(await pg.evaluate(()=>getComputedStyle(document.body).backgroundColor!=='rgb(255, 255, 255)'&&getComputedStyle(document.body).backgroundColor!=='rgba(0, 0, 0, 0)'),'그래픽이 비어도 흰색이 아닌 어두운 배경');
 // (a) 끊겼다가 바로 복구 → 안내문 사라지고 새로고침 없음
 await pg.evaluate(()=>{window.__marker=1;const gl=document.querySelector('a-scene').renderer.getContext();window.__ext=gl.getExtension('WEBGL_lose_context');window.__ext.loseContext();});
 await sleep(500);
 ok(await pg.evaluate(()=>!!document.getElementById('glNotice')&&/다시 불러오는 중/.test(document.getElementById('glNotice').textContent)),'끊기면 한국어 안내 표시');
 await pg.evaluate(()=>window.__ext.restoreContext());await sleep(1500);
 ok(await pg.evaluate(()=>!document.getElementById('glNotice')),'복구되면 안내 사라짐');
 ok(await pg.evaluate(()=>window.__marker===1&&!document.querySelector('a-scene').renderer.getContext().isContextLost()),'새로고침 없이 그대로 이어짐');
 // 복구 후 실제로 다시 그려지는지 (draw call > 0)
 ok(await pg.waitForFunction(()=>document.querySelector('a-scene').renderer.info.render.calls>20,{timeout:15000}).then(()=>true,()=>false),'복구 후 3D 다시 그려짐');
 // (b) 복구 안 되면 자동 새로고침 → 같은 닉네임으로 바로 다시 입장
 await pg.evaluate(()=>{const gl=document.querySelector('a-scene').renderer.getContext();gl.getExtension('WEBGL_lose_context').loseContext();});
 await pg.waitForFunction(()=>!window.__marker,{timeout:15000}).catch(()=>{});
 await pg.waitForFunction(()=>document.getElementById('entry')&&document.getElementById('entry').classList.contains('hidden')&&window.__glRec,{timeout:60000}).catch(()=>{});
 await sleep(2500);
 ok(await pg.evaluate(()=>!window.__marker),'복구 실패 시 자동으로 새로고침됨');
 ok(await pg.evaluate(()=>document.getElementById('entry').classList.contains('hidden')),'새로고침 후 입장 화면 없이 바로 이어서 입장');
 ok(await pg.evaluate(n=>document.getElementById('nick').value===n||JSON.parse(localStorage.getItem('profile')||'{}').nick===n,nick),'닉네임 유지');
 // (c) 좌표가 NaN 이 되어도 마지막 정상 위치로 복귀
 await sleep(1500);
 const before=await pg.evaluate(()=>{const p=document.getElementById('rig').object3D.position;return [p.x,p.y,p.z];});
 await pg.evaluate(()=>{document.getElementById('rig').object3D.position.set(NaN,0,Infinity);});await pg.waitForFunction(()=>{const p=document.getElementById('rig').object3D.position;return Number.isFinite(p.x+p.y+p.z);},{timeout:10000}).catch(()=>{});
 const after=await pg.evaluate(()=>{const p=document.getElementById('rig').object3D.position;return [p.x,p.y,p.z];});
 ok(after.every(Number.isFinite),'내 좌표 NaN → 즉시 정상으로 '+JSON.stringify(after));
 // (d) 다른 사람 이동/등장 데이터에 NaN 이 와도 무시
 const r1=await pg.evaluate(()=>{socket.emit&&0;upsertOther({id:'x-bad',nick:'나쁜좌표',pos:[NaN,0,Infinity],rot:Infinity,gender:'m',style:'suit'});const o=others['x-bad'];const t0=o.target.toArray();socket.listeners('move').forEach(f=>f({id:'x-bad',pos:[NaN,1,2],rot:NaN}));const t1=o.target.toArray();removeOther('x-bad');return {t0,t1};});
 ok(r1.t0.every(Number.isFinite)&&r1.t1.every(Number.isFinite),'다른 사람 NaN 좌표 무시 '+JSON.stringify(r1));
 // (e) 말풍선·이름표 글자 텍스처는 사라질 때 그래픽 메모리 반납
 const mem=await pg.evaluate(async()=>{const sc=document.querySelector('a-scene'),R=sc.renderer,w=ms=>new Promise(r=>setTimeout(r,ms));
  const base=R.info.memory.textures;const els=[];for(let i=0;i<6;i++){const e=document.createElement('a-entity');e.setAttribute('position',(i-3)+' 1.6 6');e.setAttribute('cbubble','value:테스트 말풍선 '+i);sc.appendChild(e);els.push(e);}
  for(let k=0;k<40&&R.info.memory.textures<base+4;k++)await w(250);const mid=R.info.memory.textures;els.forEach(e=>e.remove());for(let k=0;k<20&&R.info.memory.textures>base;k++)await w(250);const g0=R.info.memory.geometries;return {base,mid,end:R.info.memory.textures,g0};});
 ok(mem.mid>=mem.base+4&&mem.end<=mem.base,'말풍선 텍스처 반납 '+JSON.stringify(mem));
 // (f) 아바타 정리 시 재질 반납 (dispose 이벤트)
 const disp=await pg.evaluate(async()=>{const el=document.createElement('a-entity');document.getElementById('others').appendChild(el);const h=await makeHuman(el,{gender:'f',style:'disco',skin:'#f2c29a'});let n=0,ns=0;const ms=new Set();h.root.traverse(o=>{if(o.isMesh)ms.add(o.material);});ms.forEach(m=>{if(m.userData.shared)ns++;m.addEventListener('dispose',()=>n++);});h.dispose();el.remove();return {mats:ms.size,shared:ns,disposed:n};});
 ok(disp.mats>3&&disp.shared>=disp.mats-3&&disp.disposed===disp.mats-disp.shared,'아바타 재질: 공유본은 남기고 개인 재질만 반납 '+JSON.stringify(disp));
 // (g) 포차 테이블 음식이 계속 바뀌어도(NPC 가 몇 초마다 먹음) 그래픽 메모리가 늘지 않음
 const tg=await pg.evaluate(async()=>{const R=document.querySelector('a-scene').renderer,w=ms=>new Promise(r=>setTimeout(r,ms));const T=window.POCHA_TABLES||{},ks=Object.keys(T).slice(0,3);const rp=document.getElementById('rig').object3D.position;if(ks[0])rp.set(T[ks[0]][0]+1.5,0,T[ks[0]][1]+1.5);
  const fire=d=>socket.listeners('table').forEach(f=>f(d));const menu=['soju','beer','ramen','soju'];const mk=i=>{const d={};ks.forEach((k,j)=>d[k]=[menu[(i+j)%4],menu[(i+j+1)%4],null,null]);return d;};
  const live=new Set();const GP=THREE.BufferGeometry.prototype,si=GP.setIndex,di=GP.dispose;GP.setIndex=function(){live.add(this);return si.apply(this,arguments);};GP.dispose=function(){live.delete(this);return di.apply(this,arguments);};for(let i=0;i<8;i++){fire(mk(i));await w(80);}await w(400);const g1=live.size;for(let i=0;i<60;i++){fire(mk(i));await w(60);}await w(400);const g2=live.size;GP.setIndex=si;GP.dispose=di;
  const same=mk(3);fire(same);const e1=TABLE_EL[ks[0]];fire(same);const e2=TABLE_EL[ks[0]];return {g1,g2,keep:e1===e2,n:ks.length};});
 ok(tg.n>0&&tg.g2<=tg.g1+2,'테이블 음식 60번 바뀌어도 그래픽 메모리 그대로 '+JSON.stringify(tg));ok(tg.keep,'안 바뀐 테이블은 다시 만들지 않음');
 // (h) 들고 있는 물건·술잔도 반복해도 늘지 않음
 const hd=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const live=new Set();const P=THREE.BufferGeometry.prototype,si=P.setIndex,di=P.dispose;P.setIndex=function(){live.add(this);return si.apply(this,arguments);};P.dispose=function(){live.delete(this);return di.apply(this,arguments);};
  const h=document.getElementById('myAvatar')._h;const step=i=>{h.carry(['soju','beer','ramen'][i%3]);h.drink(['beer','soju','eat'][i%3]);};for(let i=0;i<6;i++){step(i);await w(30);}const g1=live.size;for(let i=0;i<60;i++){step(i);await w(30);}const g2=live.size;h.carry(null);P.setIndex=si;P.dispose=di;h.drinks=[];return {g1,g2};});
 ok(hd.g2<=hd.g1+2,'들고 마시기 60번 반복해도 반납 안 된 모양 그대로 '+JSON.stringify(hd));
 // (i) 휴대폰: 가까운 6명(20m 안)만 그림, 같은 옷은 재질 공유
 const cu=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const rp=document.getElementById('rig').object3D.position;for(let i=0;i<10;i++)upsertOther({id:'cull'+i,nick:'컬'+i,pos:[rp.x+(i<8?1+i*.5:40),0,rp.z+1],rot:0,gender:'m',style:'suit'});
  await w(1500);cullOthers();const vis=[...Array(10).keys()].filter(i=>others['cull'+i].el.object3D.visible).length;const far=others['cull9'].el.object3D.visible;
  const m0=new Set(),m1=new Set();others.cull0.el._h&&others.cull0.el._h.root.traverse(o=>o.isMesh&&m0.add(o.material));others.cull1.el._h&&others.cull1.el._h.root.traverse(o=>o.isMesh&&m1.add(o.material));let sh=0;m0.forEach(m=>{if(m1.has(m))sh++;});
  const lbl=[...document.querySelectorAll('.nameLabel')].filter(d=>/^컬/.test(d.textContent)&&d.style.display!=='none').length;for(let i=0;i<10;i++)removeOther('cull'+i);return {mobile:IS_MOBILE,vis,far,shared:sh,total:m0.size,lbl};});
 ok(cu.mobile&&cu.vis===6&&!cu.far,'휴대폰은 가까운 6명만 그림 '+JSON.stringify(cu));ok(cu.lbl<=6,'가려진 사람 이름표도 숨김');ok(cu.shared>=cu.total-3,'같은 옷 아바타끼리 재질 공유');
 ok(errs.length===0,'페이지 오류 없음 '+errs.join('|'));
 // (j) 그래픽(WebGL)이 막힌 브라우저: 하얀 원·깨진 아이콘 대신 입장 화면에 한국어 안내
 {const b2=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-webgl','--disable-3d-apis','--disable-dev-shm-usage']});try{const q=await b2.newPage();await q.setViewport({width:473,height:1024,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await q.goto(base+'/',{waitUntil:'domcontentloaded',timeout:60000});await sleep(4000);
  const ng=await q.evaluate(()=>{const m=document.getElementById('noGlMsg');const pv=document.getElementById('preview');return {msg:m&&m.textContent,vis:m&&m.getBoundingClientRect().height>0,noGl:document.body.classList.contains('noWebgl'),pvHidden:!pv||getComputedStyle(pv).visibility==='hidden'};});
  ok(ng.noGl&&ng.vis&&/완전히 종료했다가 다시 열어/.test(ng.msg||''),'그래픽 막힘 안내 표시 '+JSON.stringify(ng));ok(ng.pvHidden,'하얀 미리보기 캔버스 숨김');
 }finally{await b2.close().catch(()=>{});}}
}catch(e){console.log('FAIL exception',e.stack||e.message);fails.push('exception');}finally{if(b)await b.close().catch(()=>{});srv.kill();}
 if(fails.length){console.log('FAILED',fails.length);process.exit(1);}console.log('gl-guard OK');process.exit(0);})();
