const CID=localStorage.getItem('cid')||(()=>{const v=(crypto.randomUUID?crypto.randomUUID():Date.now()+''+Math.random()).toString();localStorage.setItem('cid',v);return v;})();
// ===== ERRDAY 나이트클럽: 아바타 · 이동 · 채팅 · 음악 =====
const WZ_OK=typeof DecompressionStream==='function';
const socket=io({transports:['websocket','polling'],query:WZ_OK?{wz:'1'}:{}});
/* 서버가 압축해서 보낸 'wz' 패킷을 순서대로 풀어 원래 이벤트처럼 처리 */
if(WZ_OK){let wzDs,wzW,wzR,wzChain=Promise.resolve(),wzGen=0;const wzReset=()=>{wzGen++;try{wzDs=new DecompressionStream('deflate-raw');wzW=wzDs.writable.getWriter();wzR=wzDs.readable.getReader();}catch(e){}wzChain=Promise.resolve();};wzReset();socket.on('connect',wzReset);
socket.on('wz',buf=>{const gen=wzGen,wzW0=wzW,wzR0=wzR;wzChain=wzChain.then(async()=>{if(gen!==wzGen)return;const u8=buf instanceof Uint8Array?buf:new Uint8Array(buf.buffer?buf:buf);if(u8.length<5)return;const len=(u8[0]<<24|u8[1]<<16|u8[2]<<8|u8[3])>>>0;const wzWrote=wzW0.write(u8.subarray(4));wzWrote.catch(()=>{});let got=new Uint8Array(0);while(got.length<len){const r=await wzR0.read();if(r.done)return;const n=new Uint8Array(got.length+r.value.length);n.set(got);n.set(r.value,got.length);got=n;}
 await wzWrote;if(gen!==wzGen)return;const arr=JSON.parse(new TextDecoder().decode(got.subarray(0,len)));const ev=arr[0];for(const fn of socket.listeners(ev).slice())fn.apply(socket,arr.slice(1));}).catch(()=>{});});
/* 압축 안 된 작은 패킷이 먼저 보낸 압축 패킷보다 앞서 처리되지 않게, 같은 순서로 처리 */
const wzOne=socket.onevent;socket.onevent=function(pk){const d=pk&&pk.data;if(d&&d[0]==='wz')return wzOne.call(this,pk);const gen=wzGen;wzChain=wzChain.then(()=>{if(gen===wzGen)wzOne.call(socket,pk);}).catch(()=>{});};}
const $=id=>document.getElementById(id);
// A deployment reconnects Socket.IO. Apply a new client only after play/input stops.
const pageBuild=document.querySelector('meta[name="game-build"]')?.content;
let quietResume=false;
try{
 const saved=sessionStorage.getItem('quietBuild');
 sessionStorage.removeItem('quietBuild');
 quietResume=!!pageBuild&&saved===pageBuild;
}catch{}
function watchBuild(){
 if(!pageBuild)return;
 let pending='',timer=0,lastInput=Date.now(),busy=false;
 const touch=()=>{lastInput=Date.now();};
 for(const event of ['keydown','input','pointerdown','pointermove','wheel'])
  addEventListener(event,touch,{passive:true});
 const safe=()=>joined&&!window.SkiResort?.inSession&&socket.connected&&!window.BYE&&!kickedOut&&!mySeat&&!moving&&!goal&&jumpV===null&&!boatAction&&
  !window.ARCADE_PLAYING&&!rollerSelectOpen&&!window.IN_THEATER&&!window.rollerSocial?.isFollowing()&&
  !document.querySelector('#edarts,#poolUI,#arcadeOverlay:not(.hidden),#motionRec[aria-pressed=true],dialog[open],input:focus,textarea:focus,[contenteditable=true]:focus')&&
  $('entry').classList.contains('hidden')&&!$('chatIn')?.value&&!myAv._h?.smoking&&
  Date.now()-lastInput>=(document.hidden?10000:45000);
 async function apply(){
  if(!pending||busy||!safe())return;
  busy=true;
  try{
   // Avoid an old/new instance reload loop during a rolling deploy.
   const result=await fetch('/game-build',{cache:'no-store'});
   if(!result.ok||(await result.text())!==pending||!pending||!safe())return;
   const now=Date.now();
   if(now-Number(sessionStorage.getItem('quietAt')||0)<120000)return;
   saveState(true);
   sessionStorage.setItem('quietBuild',pending);
   sessionStorage.setItem('quietAt',String(now));
   localStorage.setItem('joinedAt',String(now));
   clearInterval(timer);
   location.reload();
  }catch{}finally{busy=false;}
 }
 socket.on('init',({build})=>{
  pending=build&&build!==pageBuild?build:'';
  if(timer)clearInterval(timer);
  if(pending)timer=setInterval(apply,10000);
 });
}
watchBuild();
const COLORS=['#2b3352','#9a9cc0','#2a3f9e','#2fb8b0','#2f8f45','#e2525c','#c8102e','#ffd400','#ff69b4','#7b2cbf','#ff8c00','#f5f5f5','#ff2fa6','#9cf03a','#4fc3ff','#b04cff'];
const JOINT={basic:'#2f7bff',suit:'#1a1a1a',disco:'#ffd700',hanbok:'#ffffff',aerobic:'#ff69b4'};
let me={nick:'',gender:'m',style:'suit',outfit:'#2b3352',skin:'#f2c29a'},myId=null,joined=false,mySeat=null,adminToken=sessionStorage.getItem('adminToken');
try{Object.assign(me,JSON.parse(localStorage.getItem('profile')||'{}'));}catch(e){}delete me.hat;if(!LOOKS.STYLES.includes(me.style))me.style='suit';
me.rollerConfigured=me.rollerConfigured===true||(me.rollerConfigured!==false&&['skateBoot','skateWheel','skateLace'].every(k=>/^#[0-9a-f]{6}$/i.test(me[k]||'')));
me.rollerSkates=false;Object.assign(me,ROLLER.colours(me));
let rollerSelectOpen=false,rollerDraft=null,rollerTravelPending=false,lastRollerMotion='',rollerEquipPending=false;
let adminAccess=false,adminAccessPending=!!adminToken,rollerPreview=null;
window.ROLLER_OPEN=true;window.IN_ROLLER=false;window.IN_ARCADE=false;window.ARCADE_PLAYING=false;
const SKATE_ANIMATION={idle:'Idle_Loop',skate:'Skate_Loop',run:'Skate_Run',jump:'Skate_Jump'};
SkiResort.connect(socket);
Racing.connect(socket);
let worldTime='night',worldTimeSetting='auto';
socket.on('worldTime',mode=>{worldTime=mode;if(worldTimeSetting!=='auto')$('worldTime').value=mode;NightStreet.setTime(mode)});
socket.on('worldTimeSetting',mode=>{worldTimeSetting=mode;$('worldTime').value=mode});
$('worldTime').onchange=function(){
 const mode=this.value;
 if(!socket.connected){this.value=worldTimeSetting;sys('서버에 다시 연결한 뒤 변경해 주세요');return}
 this.disabled=true;
 socket.timeout(25000).emit('setWorldTime',{mode,token:adminToken},(err,res)=>{
  this.disabled=false;this.value=worldTimeSetting;
  if(err&&worldTimeSetting!==mode)sys('서버 응답이 늦어지고 있습니다');
  else if(!err&&!res?.ok)sys('시간대 변경 실패 · 관리자 연결을 확인해 주세요');
 });
};
const others={};const scene=document.querySelector('a-scene');
/* 3D 화면 하얗게 비는 현상 대비: 그래픽 연결이 끊기면(webglcontextlost) 안내 → 몇 초 안에 안 돌아오면 자동 새로고침(닉네임·위치 유지) */
(function(){const G=window.GLGuard;if(!G)return;let rec=null;const setup=()=>{if(rec||!scene.canvas||!scene.renderer)return;let gl=null;try{gl=scene.renderer.getContext();}catch(e){}
 rec=window.__glRec=G.createRecovery({canvas:scene.canvas,isLost:()=>!!(gl&&gl.isContextLost&&gl.isContextLost()),notice:G.showNotice,reload:()=>location.reload(),beforeReload:()=>{try{saveState(true);}catch(e){}},store:(()=>{try{return sessionStorage;}catch(e){return null;}})()});
 setInterval(()=>{if(!document.hidden)rec.check();},2000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){rec.check();setTimeout(()=>rec.check(),600);}});addEventListener('pageshow',()=>rec.check());};
 if(scene.hasLoaded)setup();else scene.addEventListener('loaded',setup);})();
const humanOpts=p=>({...LOOKS.resolve(p),...ROLLER.colours(p),robot:!!p.robot,rollerSkates:!!p.rollerSkates,outfit:p.outfit||null,skin:p.skin||'#f2c29a',gender:p.gender==='f'?'f':'m',style:LOOKS.STYLES.includes(p.style)?p.style:'suit'});
const SKINS=['#f2c29a','#ffdcc0','#d9a074','#a8724a'];
const STYLE_NAMES={m:{basic:'기본',suit:'정장',disco:'디스코',hanbok:'한복',aerobic:'에어로빅',special:'스페셜'},f:{basic:'기본',suit:'정장',disco:'디스코',hanbok:'한복',aerobic:'에어로빅',special:'스페셜'}};
// 모바일 성능: 픽셀 비율 낮추기
/* 모바일 화질: 예전엔 픽셀비율 1.25 고정 + 안티앨리어싱 꺼짐 → 깨져 보임. 이제 최대 2 로 시작하고 프레임이 떨어지면 자동으로 낮춤 */
scene.addEventListener('loaded',()=>{const R=scene.renderer;if(!R)return;
 let gameMarked=false,gamePopping=false;
 addEventListener('popstate',e=>{if(gamePopping){gamePopping=false;e.stopImmediatePropagation();return;}if(!gameMarked)return;e.stopImmediatePropagation();gameMarked=false;const pc=document.getElementById('poolClose'),ac=document.getElementById('arcadeClose');if(document.getElementById('poolUI')&&pc)pc.click();else if(ac)ac.click();},true);
 setInterval(()=>{const g=document.querySelector('#edarts,#poolUI,#arcadeOverlay:not(.hidden)');if(g&&!window.__gameBgOff){window.__gameBgOff=true;scene.renderer.setAnimationLoop(null);}else if(!g&&window.__gameBgOff){window.__gameBgOff=false;scene.play();scene.renderer.setAnimationLoop(scene.render);}
  const pg=document.querySelector('#poolUI,#arcadeOverlay:not(.hidden)');
  if(pg&&!gameMarked&&matchMedia('(max-width:700px), (pointer:coarse)').matches){try{if(!history.state?.errdayGame)history.pushState({errdayGame:1},'',location.href);gameMarked=true;}catch{}}
  else if(!pg&&gameMarked){gameMarked=false;try{if(history.state?.errdayGame){gamePopping=true;history.back();}}catch{gamePopping=false;}}},400); /* 게임 중 뒤 3D 정지 + 뒤로가기는 게임 닫기 */
 /* 글자 텍스처 선명하게: 비스듬히 봐도 덜 뭉개지게 최대 이방성 필터 */const AN=R.capabilities.getMaxAnisotropy?R.capabilities.getMaxAnisotropy():4;window.MAX_AN=AN; /* 이후 만들어지는 글자 텍스처는 처음부터 최대 이방성으로 생성 */
 const fixAniso=()=>scene.object3D.traverse(o=>{const m=o.material,t=m&&m.map;if(t&&t.isCanvasTexture&&t.anisotropy!==AN){t.anisotropy=AN;t.needsUpdate=true;}});fixAniso();document.addEventListener('models-ready',fixAniso,{once:true});window.fixAniso=fixAniso; /* 1.5초마다 장면 전체를 훑던 반복 제거 → 처음 한 번만 */
 if(!IS_MOBILE)return;const MAXPR=Math.min(2,devicePixelRatio||1),STEPS=[MAXPR,1.75,1.5,1.25,1].filter((v,i,a)=>v<=MAXPR&&a.indexOf(v)===i); /* 글자 흐림 방지: 최소 1.5 까지만 낮춤 */
 let lvl=+(localStorage.getItem('prLvl2')||0);if(!(lvl>=0&&lvl<STEPS.length))lvl=0;const apply=()=>{R.setPixelRatio(STEPS[lvl]);const s=scene.canvas;if(s)R.setSize(s.clientWidth,s.clientHeight,false);window.MOBILE_PR=STEPS[lvl];};apply();
 let fr=0,t0=performance.now(),good=0;(function mon(){requestAnimationFrame(mon);if(document.hidden||window.RACE_ACTIVE){t0=performance.now();fr=0;return;}fr++;const now=performance.now();if(now-t0<2000)return;const fps=fr*1000/(now-t0);fr=0;t0=now;
  if(fps<45&&lvl<STEPS.length-1){lvl++;good=0;apply();localStorage.setItem('prLvl2',lvl);}else if(fps>56){if(++good>=4&&lvl>0){lvl--;good=0;apply();localStorage.setItem('prLvl2',lvl);}}else good=0;})();});
// ---------- 입장 화면 ----------
function renderPalette(){
 const special=me.style==='special';
 if(special){
  const key='special-'+me.gender;
  if($('swTop').dataset.palette!==key){
   $('swTop').dataset.palette=key;
   $('swTop').innerHTML=LOOKS.SPECIAL[me.gender].map(([color,,name])=>
    '<span class="swatch tp" data-v="'+color+'" title="'+name+'" aria-label="'+name+'" style="background:'+color+'"></span>').join('');
  }
  const bot=(LOOKS.SPECIAL[me.gender].find(([c])=>c===me.top)||[])[1]||me.bottom;
  $('swBot').innerHTML='<span style="opacity:.65;font-size:12px">고정</span>';
  return;
 }
 const aerobic=me.style==='aerobic',hanbok=me.style==='hanbok';
 const palette=aerobic?LOOKS.AERO_PALETTE:hanbok?LOOKS.HANBOK_PALETTE:LOOKS.PALETTE;
 const key=aerobic?'aerobic':hanbok?'hanbok':'standard';
 if($('swTop').dataset.palette===key)return;
 $('swTop').dataset.palette=key;
 const row=k=>palette.map(([c,n])=>{
  const print=aerobic&&c===LOOKS.AERO_PRINT;
  const name=print?'무지개':n;
  const bg=print?'linear-gradient(115deg,'+LOOKS.AERO_STRIPES.map((v,i)=>v+' '+(i*25)+'% '+((i+1)*25)+'%').join(',')+')':c;
  return '<span class="swatch '+k+'" data-v="'+c+'" title="'+name+'" style="background:'+bg+'"></span>';
 }).join('');
 $('swTop').innerHTML=row('tp');$('swBot').innerHTML=row('bt');
}
$('accs').innerHTML=LOOKS.ACC.map(a=>`<button class="opt a" data-v="${a}">${LOOKS.ACC_NAME[a]}</button>`).join('');
function renderHairs(){$('hairs').innerHTML=LOOKS.HAIR[me.gender==='f'?'f':'m'].map(([k,n])=>`<button class="opt h${(me.hair||'')===k?' sel':''}" data-v="${k}">${n}</button>` ).join('');}
function fillLook(){const r=LOOKS.resolve(me);me.top=r.top;me.bottom=r.bottom;me.acc=r.acc;me.hair=r.hair;me.hairColor=r.hairColor;me.face=r.face;me.beard=r.beard;me.basicVariant=r.basicVariant;}
$('hairColors').innerHTML=LOOKS.HAIR_COLORS.map(([c,n])=>`<button type="button" class="swatch hc" data-v="${c}" title="${n}" aria-label="헤어색 ${n}" style="background:${!c?'conic-gradient(#40271e,#a77450,#40271e)':c==='#c9ced8'?'linear-gradient(135deg,#8993a4,#edf1f6,#a4adbe)':c}">${c?'':'↺'}</button>`).join('');
$('skins').innerHTML=SKINS.map(c=>`<span class="swatch sk" data-v="${c}" style="background:${c}"></span>`).join('');
function renderStyles(){$('styles').innerHTML=Object.entries(STYLE_NAMES[me.gender==='f'?'f':'m']).map(([k,v])=>{
 const selected=me.style===k;
 const hint=k==='basic'?(selected?'기본 '+(LOOKS.BASIC_VARIANTS.indexOf(me.basicVariant)+1)+'/4 · '+LOOKS.BASIC_VARIANT_NAMES[me.basicVariant]+' (다시 눌러 변경)':'기본 · 반복 클릭으로 티셔츠 변경'):'';
 return `<button class="opt s${selected?' sel':''}" data-v="${k}"${hint?' title="'+hint+'" aria-label="'+hint+'"':''}>${v}</button>`;
 }).join('');}
function selectOutfitStyle(style,resetCol){
 if(!LOOKS.STYLES.includes(style))return;
 if(style==='basic'&&me.style==='basic'){me.basicVariant=LOOKS.nextBasicVariant(me.basicVariant);return;}
 if(style==='basic')me.basicVariant=LOOKS.BASIC_VARIANTS[0];
 me.style=style;resetCol();
}
// 미리보기 (작은 3D 캔버스)
let pv=null;function initPreview(){const cv=$('preview');if(window.NO_WEBGL)throw new Error('no webgl');const r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cv.style.visibility='hidden';},false);cv.addEventListener('webglcontextrestored',()=>{cv.style.visibility='';},false); /* 미리보기가 끊기면 하얀 원 대신 숨김 */r.setPixelRatio(Math.min(2,devicePixelRatio));r.setSize(cv.clientWidth||150,cv.clientHeight||162,false);
 const sc=new THREE.Scene();sc.add(new THREE.AmbientLight('#fff',1.4));const dl=new THREE.DirectionalLight('#fff',1.6);dl.position.set(1,2,3);sc.add(dl);
 const cm=new THREE.PerspectiveCamera(30,(cv.clientWidth||150)/(cv.clientHeight||162),.1,20);cm.position.set(0,1.02,3.6);cm.lookAt(0,.92,0);pv={r,sc,cm,c:null,t:0};
 const P=pv;(function loop(){if(pv!==P)return;P.raf=requestAnimationFrame(loop);if(document.hidden||!P.c)return;P.t+=1/60;P.c.root.rotation.y=Math.sin(P.t*.8)*.6;animateChibi(P.c,'idle',P.t,{});r.render(sc,cm);})();}
/* 입장하면 미리보기 3D(두 번째 WebGL)를 완전히 끄고, 입장 화면이 다시 열리면 새로 만듦 */
function stopPreview(){if(!pv)return;const P=pv;pv=null;cancelAnimationFrame(P.raf);if(P.c)disposeObj(P.c.root);try{P.r.dispose();P.r.forceContextLoss();}catch(e){}const cv=$('preview');if(cv&&cv.parentNode){const nc=cv.cloneNode(false);cv.parentNode.replaceChild(nc,cv);}}
new MutationObserver(()=>{if($('entry').classList.contains('hidden'))stopPreview();else if(!pv)updatePreview();}).observe($('entry'),{attributes:true,attributeFilter:['class']});
function updatePreview(){if(!pv){try{initPreview();}catch(e){window.GLGuard&&GLGuard.noWebgl&&GLGuard.noWebgl();return;}}if(pv.c)disposeObj(pv.c.root);pv.cm.position.z=3.6; /* 모든 의상에서 기본 미리보기 크기 유지 */pv.c=makeChibi(humanOpts(me));pv.sc.add(pv.c.root);}
const nickVal=()=>($('nick').textContent||'').replace(/\u00a0/g,' ');
const setNick=v=>{if(document.activeElement!==$('nick'))$('nick').textContent=v||'';};
$('nick').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('nick').blur();}});
$('nick').addEventListener('input',()=>{const el=$('nick'),t=el.textContent||'';if(t.length>16){el.textContent=t.slice(0,16);const r=document.createRange();r.selectNodeContents(el);r.collapse(false);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);}});
function syncOpts(){fillLook();renderPalette();renderHairs();setNick(me.nick);document.querySelectorAll('#swTop .swatch').forEach(b=>b.classList.toggle('sel',b.dataset.v===me.top));document.querySelectorAll('#swBot .swatch').forEach(b=>b.classList.toggle('sel',b.dataset.v===me.bottom));document.querySelectorAll('.opt.a').forEach(b=>b.classList.toggle('sel',b.dataset.v===me.acc));document.querySelectorAll('.opt.g').forEach(b=>b.classList.toggle('sel',b.dataset.v===me.gender));renderStyles();
 document.querySelectorAll('#hairColors .hc').forEach(b=>{const on=b.dataset.v===me.hairColor;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))});
 document.querySelectorAll('#skins .swatch').forEach(b=>b.classList.toggle('sel',b.dataset.v===me.skin));updatePreview();}
syncOpts();
$('entry').addEventListener('click',e=>{const b=e.target;const resetCol=()=>{const d=LOOKS.DEF[me.gender==='f'?'f':'m'][me.style];me.top=d[0];me.bottom=d[1];delete me.outfit;};
 if(b.classList.contains('g')){const rb=()=>LOOKS.BEARDS[Math.floor(Math.random()*LOOKS.BEARDS.length)];if(me.gender===b.dataset.v){me.face=((+me.face||0)+1)%LOOKS.FACES;
 if(pv?.c?.setExpression){
  me.beard=me.gender==='m'?rb():'';
  pv.c.setExpression(me.face,me.beard);
  return;
 }} /* 같은 성별 버튼 다시 누르면 다음 얼굴 */else{const slot=me.style==='special'?LOOKS.SPECIAL[me.gender].findIndex(([c])=>c===me.top):-1;
 me.gender=b.dataset.v;me.hair='';me.face=0;resetCol();
 if(slot>0&&LOOKS.SPECIAL[me.gender][slot])me.top=LOOKS.SPECIAL[me.gender][slot][0];}me.beard=me.gender==='m'?rb():'';}if(b.classList.contains('s'))selectOutfitStyle(b.dataset.v,resetCol); /* 의상 바꿔도 직접 고른 머리는 그대로 (안 고른 상태면 의상 기본 머리) */
 if(b.classList.contains('hc'))me.hairColor=LOOKS.hairColor(b.dataset.v);
 if(b.classList.contains('sk'))me.skin=b.dataset.v;else if(b.classList.contains('tp')||b.classList.contains('bt')){
  me[b.classList.contains('tp')?'top':'bottom']=b.dataset.v;
  delete me.outfit;
 }
 if(b.classList.contains('h'))me.hair=b.dataset.v;if(b.classList.contains('a'))me.acc=b.dataset.v;me.nick=nickVal();syncOpts();});
// PC 캐릭터 설정창의 가로 슬라이드. 모바일·터치 화면에는 적용하지 않음.
(()=>{
 const entry=$('entry');
 const desktop=matchMedia('(min-width:701px) and (not (pointer:coarse))');
 const tracks=[...entry.querySelectorAll(':scope > .row > span')];
 const controls=new Map();
 let drag=null,suppressClick=false;
 function makeArrow(track,dir){
  const b=document.createElement('button');
  b.type='button';b.className='entry-slide-arrow';
  b.textContent=dir<0?'‹':'›';
  const label=track.parentElement.querySelector('b').textContent;
  b.setAttribute('aria-label',label+(dir<0?' 이전 항목':' 다음 항목'));
  b.title=b.getAttribute('aria-label');
  b.addEventListener('click',e=>{
   e.stopPropagation();
   if(!desktop.matches)return;
   track.scrollLeft+=dir*Math.max(184,track.clientWidth*.7);refresh();
  });
  return b;
 }
 function refresh(){
  for(const [track,[left,right]] of controls){
   const max=track.scrollWidth-track.clientWidth;
   const overflow=desktop.matches&&max>1;
   left.classList.toggle('entry-arrow-unused',!overflow);
   right.classList.toggle('entry-arrow-unused',!overflow);
   left.disabled=!overflow||track.scrollLeft<=1;
   right.disabled=!overflow||track.scrollLeft>=max-1;
  }
 }
 for(const track of tracks){
  const left=makeArrow(track,-1),right=makeArrow(track,1);
  track.before(left);track.after(right);
  controls.set(track,[left,right]);
  track.addEventListener('scroll',refresh,{passive:true});
  track.addEventListener('wheel',e=>{
   if(!desktop.matches||e.ctrlKey)return;
   const max=track.scrollWidth-track.clientWidth;
   if(max<=1)return;
   let delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   if(!delta)return;
   if(e.deltaMode===1)delta*=16;else if(e.deltaMode===2)delta*=track.clientWidth;
   track.scrollLeft=Math.max(0,Math.min(max,track.scrollLeft+delta));
   e.preventDefault();e.stopPropagation();refresh();
  },{passive:false});
  track.addEventListener('pointerdown',e=>{
   suppressClick=false;
   if(!desktop.matches||e.pointerType!=='mouse'||e.button!==0)return;
   drag={track,id:e.pointerId,x:e.clientX,left:track.scrollLeft,moved:false};
  });
  track.addEventListener('dragstart',e=>{if(desktop.matches)e.preventDefault();});
 }
 window.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!desktop.matches){endDrag();return;}
  const dx=e.clientX-drag.x;
  if(!drag.moved&&Math.abs(dx)>=6){
   drag.moved=true;drag.track.classList.add('entry-dragging');
  }
  if(drag.moved){
   drag.track.scrollLeft=drag.left-dx;
   e.preventDefault();
  }
 });
 function endDrag(){
  if(!drag)return;
  if(drag.moved){
   suppressClick=true;
   setTimeout(()=>{suppressClick=false;},0);
  }
  drag.track.classList.remove('entry-dragging');
  drag=null;refresh();
 }
 window.addEventListener('pointerup',endDrag);
 window.addEventListener('pointercancel',endDrag);
 window.addEventListener('blur',endDrag);
 entry.addEventListener('click',e=>{
  if(suppressClick&&desktop.matches){
   suppressClick=false;e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 // 선택한 항목을 다시 그려도 각 줄의 슬라이드 위치를 유지
 const originalSync=syncOpts;
 syncOpts=function(){
  const positions=desktop.matches?tracks.map(t=>t.scrollLeft):null;
  const result=originalSync.apply(this,arguments);
  if(positions)tracks.forEach((t,i)=>{t.scrollLeft=positions[i];});
  refresh();
  return result;
 };
 new MutationObserver(refresh).observe(entry,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});
 window.addEventListener('resize',refresh);
 if(desktop.addEventListener)desktop.addEventListener('change',refresh);
 refresh();
})();
// Keep the club entry below mobile chat, admin and darts overlays.
let nightMarked=false;
function markNight(){
 if(nightMarked||(!matchMedia('(max-width:700px), (pointer:coarse)').matches&&!window.Racing?.inside(rig.object3D.position.x)))return;
 try{
  if(!history.state?.errdayNight)history.pushState({errdayNight:1},'',location.href);
  nightMarked=true;
 }catch{}
}
addEventListener('popstate',event=>{
 if(!nightMarked||window.BYE)return;
 const state=event.state;
 if(state?.errdayNight||state?.errdayChat||state?.errdayAdmin||state?.errdayDarts||state?.errdayGame)return;
 nightMarked=false;
 if(!joined)return;
 if(!$('entry').classList.contains('hidden')){
  $('entry').classList.add('hidden');markNight();return;
 }
 if(window.Racing?.inside(rig.object3D.position.x)){
  if(Racing.closeTopMenu?.()){markNight();return}
  if(!$('orderMenu').classList.contains('hidden')){$('orderClose').click();markNight();return}
  if(document.body.classList.contains('photoMode')){window.setPhotoMode?.(false);markNight();return}
  if($('hud').classList.contains('showChat')){$('hud').classList.remove('showChat');document.body.classList.remove('typing');markNight();return}
  if($('hud').classList.contains('showMusic')){$('hud').classList.remove('showMusic');markNight();return}
 }
 if(!matchMedia('(max-width:700px), (pointer:coarse)').matches&&!window.Racing?.inside(rig.object3D.position.x)){history.back();return;}
 if(confirm('종료하시겠습니까?'))exitNight();
 else markNight();
});
$('enter').onclick=()=>{markNight();if(window.enterFullscreenMobile&&!window.AUTO_JOIN)enterFullscreenMobile();me.nick=nickVal().trim()||('손님'+Math.floor(Math.random()*1000));setNick(me.nick);localStorage.setItem('profile',JSON.stringify(me));
 $('entry').classList.add('hidden');$('hud').classList.remove('hidden');chatBottom();
 const ev=joined?'profile':'join';socket.emit(ev,{...me,clientId:CID,last:lastState()},r=>{if(r&&!r.ok){nickErr(r.error);return;}joined=true;localStorage.setItem('joinedAt',Date.now());enterOk();
  if(!localStorage.getItem('errdayGuideV1')){localStorage.setItem('errdayGuideV1','1');
   const lines=['어서 오세요! 저는 안내 로봇 얼봇이에요 🤖','여기는 얼데이드립 메타버스예요. 나이트에서 춤추고, 오락실에서 게임하고, 롤라장·극장·포차도 있어요.','다른 구역은 택시를 타면 갈 수 있어요. 광안리 바닷가랑 스키장도 있으니 꼭 가보세요 🚕'];
   lines.forEach((t,i)=>setTimeout(()=>{addMsg(`<b style="color:#8ff2dc">얼봇</b>: ${esc(t)}`);chatBottom();},1500+i*2600));}if(r&&r.resume)setTimeout(()=>resumeState(r.resume),50);if(SEA_ENTRY&&!(quietResume&&r?.resume))setTimeout(enterSeaDirect,r&&r.resume?90:20);if(RACE_ENTRY&&!Racing.inside(r?.resume?.pos?.[0]||0))setTimeout(()=>Racing.enter(0,true),r?.resume?160:40);});};
// 앱(설치 모드)이 백그라운드에서 종료됐다 다시 열려도 이어서: 위치·자리·들고있는 것까지 localStorage 에 (6시간)
const RESUME_MS=6*3600*1000;
function lastState(){try{const v=JSON.parse(localStorage.getItem('lastState')||sessionStorage.getItem('lastState')||'null');return v&&Date.now()-v.t<RESUME_MS?v:null;}catch(e){return null;}}
let lastSaved='',lastSavedAt=0; /* 상태가 그대로면 디스크에 매초 다시 쓰지 않음 (바뀌었거나 30초 지났거나 강제일 때만) */
function saveState(force){if(!joined||window.BYE)return;try{const p=rig.object3D.position,m=$('myAvatar');if(!Number.isFinite(p.x+p.y+p.z))return;const body=JSON.stringify({worldVersion:5,pos:[p.x,p.y,p.z],rot:myYaw,seat:mySeat,rollerSkates:!!me.rollerSkates,carry:myCarry||null,drinks:(m._h&&m._h.drinks)||[]});const now=Date.now();if(force!==true&&body===lastSaved&&now-lastSavedAt<30000)return;lastSaved=body;lastSavedAt=now;localStorage.setItem('lastState',JSON.stringify({t:now,...JSON.parse(body)}));}catch(e){}}
setInterval(()=>{if(!document.hidden)saveState();},1000);addEventListener('pagehide',()=>saveState(true));addEventListener('freeze',()=>saveState(true));
// 돌아왔을 때: 소켓 즉시 재연결 + 음악 위치 다시 맞춤
function wake(){if(document.hidden||window.BYE||kickedOut)return; /* 숨겨진 동안엔 다시 붙지 않음 (장기 이탈로 끊긴 경우 포함) */if(!socket.connected)socket.connect();if(joined){setTimeout(()=>{applyMusic(true);},300);}}
/* 다른 탭/화면 꺼짐: 3D 그리기만 멈춤 (소켓·음악은 그대로), 돌아오면 바로 재개 */
let scenePausedByHidden=false;document.addEventListener('visibilitychange',()=>{if(document.hidden){saveState(true);try{if(scene.isPlaying&&scene.pause){scene.pause();scenePausedByHidden=true;}}catch(e){}}else{if(scenePausedByHidden){scenePausedByHidden=false;try{scene.play();}catch(e){}}wake();}});addEventListener('pageshow',e=>{if(e.persisted)wake();});addEventListener('resume',wake);addEventListener('focus',wake);
/* 장기 이탈: 숨김/복귀를 서버에 알림. 숨김이 5분 넘게 이어지면 서버가 연결을 끊고, 돌아오면 위의 wake()가 다시 붙음 */
(function(){let last=null,lastAt=0;
 function report(force){if(!socket.connected||window.BYE)return;const h=!!document.hidden,now=Date.now();if(!force&&h===last&&now-lastAt<1000)return;last=h;lastAt=now;socket.emit('pageVis',h);}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveState(true);report();});
 socket.on('connect',()=>{last=null;report(true);});
 socket.on('disconnect',()=>{if(document.hidden){try{saveState(true);}catch(e){}}});
})();
// 새로 열렸는데(앱이 OS에 의해 종료된 경우) 최근에 입장했었다면 입장 화면 없이 자동 입장
function autoJoinOk(){try{const a=+localStorage.getItem('joinedAt')||0;return !!me.nick&&Date.now()-a<RESUME_MS&&!sessionStorage.getItem('noAuto');}catch(e){return false;}}
if(autoJoinOk()){$('entry').classList.add('hidden');const tryAuto=()=>{if($('enter').disabled)return setTimeout(tryAuto,200);window.AUTO_JOIN=true;$('enter').onclick();};tryAuto();}
const RACE_ENTRY=/^\/race\/?$/.test(location.pathname);
const SEA_ENTRY=/^\/(sea|beach)\/?$/.test(location.pathname);let seaEntered=false;
function enterSeaDirect(){if(seaEntered)return;seaEntered=true;if(mySeat){mySeat=null;socket.emit('seat',null);}const p=rig.object3D.position;p.set(Coast.taxiArrive[0],0,Coast.taxiArrive[1]);myYaw=Math.PI;camYaw=0;camPitch=.2;socket.emit('move',{pos:[p.x,0,p.z],rot:myYaw,dance:0});updateWhere();saveState(true);refreshAct(true);}
function resumeState(r){me.rollerSkates=!!r.rollerSkates;const m=$('myAvatar');if(m._h)m._h.setSkates(me.rollerSkates);if(m._h&&r.drinks)m._h.drinks=r.drinks.slice();if(r.carry!==undefined){myCarry=r.carry;if(m._h)m._h.carry(r.carry);if(typeof refreshAct==='function')refreshAct(true);}
 if(r.pos&&Coast.inside(r.pos[0])&&!r.seat?.startsWith('BED-'))camYaw=Math.PI;const s=r.seat&&SEATS.find(x=>x.id===r.seat);if(s){for(const id in others)if(others[id].data&&others[id].data.nick===me.nick&&id!==myId)removeOther(id); /* 재접속 전 내 예전 접속이 자리를 쥔 것처럼 보이는 문제 */mySeat=null;sit(s);}else if(r.pos){mySeat=null;updateWhere();rig.object3D.position.set(...r.pos);if(Number.isFinite(r.rot))myYaw=r.rot;}}
function nickErr(why){if(why==='kicked')return;$('entry').classList.remove('hidden');$('hud').classList.add('hidden');alert(why==='bad'?'사용할 수 없는 닉네임이에요':'이미 사용 중인 닉네임이에요. 다른 닉네임을 입력해 주세요.');$('nick').focus();}
function enterOk(){
 buildAvatar($('myAvatar'),{...me,id:myId},true);$('enter').textContent='입장하기 (소리 켜짐)';userGesture=true;applyMusic(true);
 if(window.AUTO_JOIN){window.AUTO_JOIN=false;if(!quietResume)sys('🔄 이어서 입장했어요');}}
$('setBtn').onclick=()=>{$('enter').textContent='저장';$('entry').classList.remove('hidden');};
// 모바일: 채팅/음악 패널은 같은 자리라 하나만 열림 (음악 패널이 채팅을 가리던 문제 수정)
$('chatToggle').onclick=()=>{const h=$('hud');h.classList.toggle('showChat');if(h.classList.contains('showChat')){h.classList.remove('showMusic');clearTimeout(chatHoldT);chatHold=0;chatBottom(true);}};
function placeYtWindow(){const yw=$('ytWrap'),btn=$('ytToggle'),m=$('music'),tb=$('topbar');if(!yw||yw.classList.contains('theater')||!yw.classList.contains('shown')){if(yw&&!yw.classList.contains('theater'))yw.style.top='';return;}const below=el=>{if(!el||getComputedStyle(el).display==='none')return;const r=el.getBoundingClientRect();if(r.height>0&&r.top<innerHeight/2)bottom=Math.max(bottom,r.bottom);};let bottom=0;below(btn);below(tb);if(m&&matchMedia('(min-width:701px) and (pointer:fine)').matches)below(m);yw.style.top=Math.round(bottom+8)+'px';}
function setYtWindow(open){const yw=$('ytWrap'),btn=$('ytToggle'),hud=$('hud');if(yw)yw.classList.toggle('shown',!!open);if(hud)hud.classList.toggle('ytShown',!!open);if(btn){btn.classList.toggle('on',!!open);btn.setAttribute('aria-pressed',open?'true':'false');btn.title=open?'유튜브 화면 숨기기':'유튜브 화면 보기';btn.setAttribute('aria-label',btn.title);}placeYtWindow();}
$('ytToggle').onclick=e=>{e.preventDefault();e.stopPropagation();setYtWindow(!$('ytWrap').classList.contains('shown'));};
window.addEventListener('resize',placeYtWindow);
$('chatIn').addEventListener('focus',()=>{$('hud').classList.add('showChat');$('hud').classList.remove('showMusic');});
// 이름표: 머리/머리카락(아프로·갓 등) 실제 높이에 맞춰 위치 (앉기/춤 포즈도 추적)
const _bx=new THREE.Box3(),_v=new THREE.Vector3();
function labelLayer(){let L=document.getElementById('labelLayer');if(!L){L=document.createElement('div');L.id='labelLayer';L.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:5;overflow:hidden';document.body.appendChild(L);}return L;}
const _lp=new THREE.Vector3(),_wp=new THREE.Vector3(),_cp=new THREE.Vector3(),_mp=new THREE.Vector3();
/* 이름표 위치 계산: 예전엔 이름표마다 매 프레임 화면 크기를 다시 재서(강제 레이아웃) 사람·NPC 가 많을수록 버벅임 → 0.5초마다 한 번만 재고, 위치가 그대로면 안 건드림 */
let _cvR=null,_cvRT=0,_cvRC=null;function cvRect(cv){const n=performance.now();if(!_cvR||_cvRC!==cv||n-_cvRT>500){_cvR=cv.getBoundingClientRect();_cvRT=n;_cvRC=cv;}return _cvR;}addEventListener('resize',()=>{_cvR=null;});
AFRAME.registerComponent('tag-follow',{init(){this.n=0;this.y=1.78;const d=this.div=document.createElement('div');d.className='nameLabel';
  d.style.cssText='position:absolute;left:0;top:0;transform:translate(-50%,-100%);color:#fff;font:bold 14px "Malgun Gothic",sans-serif;white-space:nowrap;text-shadow:0 0 6px #ff3cac,0 0 3px #ff3cac,0 1px 2px #000;will-change:transform';
  d.textContent=this.el.dataset.nick||'';labelLayer().appendChild(d);},
 remove(){this.div.remove();},
 tick(){const m=this.el.getObject3D('mesh');if(m)m.visible=false;const sc=this.el.sceneEl,cam=sc.camera,cv=sc.canvas;
  if(cam&&cv&&this.el.isConnected&&!(mySeat&&mySeat.startsWith('TH-'))&&!(this.el.parentNode&&this.el.parentNode.object3D&&this.el.parentNode.object3D.visible===false)&&!(this.el.parentNode&&this.el.parentNode._culled&&!this.el.parentNode._tagOnly)){this.el.object3D.getWorldPosition(_wp);_lp.copy(_wp).project(cam);const r=cvRect(cv);
   /* 내 얼굴 뒤에 있는 이름표는 얼굴을 뚫고 나오지 않게 숨김 */
   cam.getWorldPosition(_cp);_mp.copy(rig.object3D.position);_mp.y+=1.1;
   const dTag=_cp.distanceTo(_wp),dMe=_cp.distanceTo(_mp);
   const behindMe=dTag>dMe+.3&&_wp.clone().sub(_cp).normalize().angleTo(_mp.clone().sub(_cp).normalize())<Math.atan2(.5,Math.max(dMe,.1));
   if(!behindMe&&_lp.z<1&&_lp.z>-1&&Math.abs(_lp.x)<1.1&&Math.abs(_lp.y)<1.1){if(this._d!==''){this._d='';this.div.style.display='';}const tf=`translate(${Math.round((r.left+(_lp.x+1)/2*r.width)*2)/2}px,${Math.round((r.top+(1-_lp.y)/2*r.height)*2)/2}px) translate(-50%,-100%)`;if(tf!==this._tf){this._tf=tf;this.div.style.transform=tf;}}else if(this._d!=='none'){this._d='none';this.div.style.display='none';}}
  else if(this._d!=='none'){this._d='none';this.div.style.display='none';}
  const root=this.el.parentNode,h=root&&root._h;if(!h||!h.root)return;
 if(root.object3D.visible===false||this._d==='none'||h.culled)return; /* 숨겨지거나 화면 밖인 이름표는 모델 높이 계산 생략 */
 if(this.n++%(window.RACE_ACTIVE?90:30)===0){_bx.setFromObject(h.root,true);if(!_bx.isEmpty()){_v.set(0,_bx.max.y,0);const ry=root.object3D.getWorldPosition(new THREE.Vector3()).y;
  const s=root.object3D.getWorldScale(new THREE.Vector3()).y||1;this.y=(_bx.max.y-ry)/s+.22;}}
 const p=this.el.object3D.position;p.y+=(this.y-p.y)*.3;const b=root.querySelector('.bubble');if(b)b.object3D.position.y=p.y+.36;}});
// ---------- 아바타 (CC0 3D 모델) ----------
async function buildAvatar(root,p,mine){if(root._h){HUMANS.delete(root._h);root._h.dispose();root._h=null;}
 root.querySelectorAll('.tag,.bubble').forEach(e=>e.remove());const token=root._tok=Math.random();
 const tag=document.createElement('a-entity');tag.classList.add('tag');tag.setAttribute('position','0 1.78 0');tag.setAttribute('billboard','');
 tag.dataset.nick=p.nick||'';tag.setAttribute('tag-follow','');root.appendChild(tag);
 const bub=document.createElement('a-entity');bub.classList.add('bubble');bub.setAttribute('position','0 2.12 0');bub.setAttribute('billboard','');bub.setAttribute('visible',false);root.appendChild(bub);
 const h=await makeHuman(root,humanOpts(p));if(!h||root._tok!==token){if(h)h.dispose();return;}root._h=h;h.culled=!!root._culled;if(h.root)h.root.visible=!root._culled;h.animInterval=root._avatarAnimMs||0;HUMANS.add(h);h.after=(t,c)=>{dartPose(root,mine?myId:p.id,c);window.rollerSocial?.pose(mine?myId:p.id,c);SkiResort.pose(root,c,mine?myId:p.id);window.ResortLife?.pose(c,mine?myId:p.id);};}
function upsertOther(p){if(p.id===myId)return;let o=others[p.id];
 if(!o){const el=document.createElement('a-entity');$('others').appendChild(el);o=others[p.id]={el,target:new THREE.Vector3(...GLGuard.safePos(p.pos,[0,0,4])),rot:GLGuard.safeNum(p.rot,0)};el.object3D.position.copy(o.target);}
 const key=[p.nick,p.robot?1:0,p.gender,p.style,p.basicVariant,p.outfit,p.top,p.bottom,p.acc,p.hair,p.hairColor,p.face,p.beard,p.skin,p.skateBoot,p.skateWheel,p.skateLace,p.rollerSkates].join('|');if(o.key!==key){o.key=key;buildAvatar(o.el,p);}if(p.drinks&&o.el._h&&!(o.el._h.drinks||[]).length)o.el._h.drinks=p.drinks.slice();if(GLGuard.finite3(p.pos)){if(ROLLER.inside(o.target.x,o.target.z)!==ROLLER.inside(p.pos[0],p.pos[2]))o.el.object3D.position.set(...p.pos);o.target.set(...p.pos);}o.data=p;o.dance=p.dance||0;applySeatPose(o,p.seat);}
function applySeatPose(o,seat){if(seat||!o.data?.rollerSkates||!ROLLER.inside(o.target.x,o.target.z))o.skating=null;o.seat=seat;const s=SEATS.find(x=>x.id===seat);if(s){o.target.set(s.x,s.y||0,s.z);o.rot=s.yaw;}}
/* Character visibility: everyone in the same venue stays visible, regardless of
   distance or crowd size. Budget only adjacent-room avatars near entrances. */
const CULL=IS_MOBILE?{max:4,dist:10,farAnim:12,animMs:50,at:0}:{max:8,dist:16,farAnim:20,animMs:40,at:0};window.CULL=CULL;
function avatarSection(p){
 if(Racing.inside(p.x))return 'race';
 if(p.x < -400)return 'ski';
 if(Coast.inside(p.x))return ARCADE.beach.inside(p.x,p.z)?"beachArcade":"beach";
 if(ROLLER.inside(p.x,p.z))return 'roller';
 if(ARCADE.inside(p.x,p.z))return 'arcade';
 if(THEATER.inside(p.x,p.z))return 'theater';
 return isOut(p.z,p.x)?'outdoor':'club';
}
function setAvatarVisible(o,vis,d){
 // Keep the name tag visible at any distance; hide only the body model.
 o.el._culled=!vis;o.el._tagOnly=!vis&&d<=45;
 if(o.el._h&&o.el._h.root)o.el._h.root.visible=vis;
 // Keep translation/interpolation smooth; reduce only distant pose updates.
 const skating=vis&&o.skating&&window.IN_ROLLER;
 const interval=vis&&!skating&&d>CULL.farAnim?CULL.animMs:0;
 o.el._avatarAnimMs=interval;
 if(o.el._h){o.el._h.culled=!vis;o.el._h.animInterval=interval;}
}
function cullOthers(){
 const rp=rig.object3D.position,section=avatarSection(rp),adjacent=[];
 for(const id in others){
  const o=others[id],p=o.el.object3D.position,d=Math.hypot(p.x-rp.x,p.z-rp.z);
  if(Racing.active&&Racing.isDriver(id))setAvatarVisible(o,false,Infinity);
  else if(avatarSection(p)===section)setAvatarVisible(o,section!=='race'||d<160,d);
  else if(d<=CULL.dist)adjacent.push([d,o]);
  else setAvatarVisible(o,false,d);
 }
 adjacent.sort((a,b)=>a[0]-b[0]);
 adjacent.forEach(([d,o],i)=>setAvatarVisible(o,i<CULL.max,d));
}
window.cullOthers=cullOthers;
socket.on('pangTrick',(id,type)=>{if(id!==myId)pangTricks.set(id,{t:performance.now(),type});});
AFRAME.registerComponent('others-lerp',{tick(t,ms){const now=performance.now();if(t-CULL.at>250||t<CULL.at){CULL.at=t;cullOthers();if(window.IN_ROLLER)applyRollerCulling(true);applyClubCulling();applyArcadeCulling();}for(const id in others){const o=others[id];const p=o.el.object3D.position,d=p.distanceTo(o.target);const ride=Gwangalli.ride(o.seat),standing=o.seat?.startsWith('FUN0-')&&Coast.boatPose(o.boatAction,performance.now());
 const pose=o.skating?.sample(now),lift=window.Racing?.active&&window.Racing.liftPose?.(id,now);
 if(lift){p.set(lift.x,lift.y,lift.z);o.rot=lift.yaw;}
 else if(ride&&Coast.inside(rig.object3D.position.x)){p.set(ride.x,ride.y+(standing?.lift||0),ride.z);o.rot=ride.yaw;}
 else if(d>50)p.copy(o.target);else if(pose)p.lerp(pose,1-Math.exp(-.035*(ms||16)));else p.lerp(o.target,.15);
 let r=(pose?pose.rot:o.rot)+(window.rollerSocial?.backwardsFor(id)?Math.PI:0)-o.el.object3D.rotation.y;r=Math.atan2(Math.sin(r),Math.cos(r));o.el.object3D.rotation.y+=r*(pose?1-Math.exp(-.024*(ms||16)):.2);
 const h=o.el._h;
  const pt=pangTricks.get(id);
  if(pt&&h&&h.root){const e=(performance.now()-pt.t)/650;
   if(e>=1){pangTricks.delete(id);h.root.quaternion.identity();h.root.position.set(0,0,0);}
   else{const k=e*e*(3-2*e);
    if(pt.type===0)o.el.object3D.rotation.y+=Math.PI*2*k;
    else{const ax=pt.type===1?[1,0,0]:pt.type===2?[-1,0,0]:pt.type===3?[0,0,1]:[0,0,-1];
     h.root.quaternion.setFromAxisAngle(new THREE.Vector3(...ax),Math.PI*2*k);
     h.root.position.set(0,-.68,0).applyQuaternion(h.root.quaternion);h.root.position.y+=.68;}}}
  if(!h||h.culled)continue;
 if(o.smokeVenue&&!o.seat){const venue=o.smokeVenue;NightStreet.startSmoke(o.el,null,()=>o.smokeVenue===venue&&!o.seat);}
 Gwangalli.rest(h,o.seat);
 if(p.x < -400)h.play(o.seat||SkiResort.sitting(id)?'Sitting_Idle_Loop':(d>.03?(SkiResort.rink(p)?'Skate_Loop':'Walk_Loop'):'Idle_Loop'));
 else if(o.data&&o.data.rollerSkates&&!o.seat)h.play(SKATE_ANIMATION[pose?.motion||o.data.rollerMotion]||'Idle_Loop');
 else h.play(lift||standing||o.seat?.startsWith('BED-')?'Idle_Loop':o.seat?'Sitting_Idle_Loop':(d>.03?'Walk_Loop':(o.dance&&!h.smoking?'Dance_'+o.dance:'Idle_Loop')));}}});
scene.setAttribute('others-lerp','');
function bubble(id,text){const el=id===myId?$('myAvatar'):others[id]&&others[id].el;if(!el)return;const b=el.querySelector('.bubble');if(!b)return;
 b.setAttribute('cbubble',{value:text.slice(0,200)});b.setAttribute('visible',true);
 clearTimeout(b._t);b._t=setTimeout(()=>b.setAttribute('visible',false),Math.min(15000,10000+text.length*150));}
// ---------- 3인칭 카메라 · 이동 · 클릭 이동 · 자동 앉기 ----------
const rig=$('rig'),cam=$('cam'),myAv=$('myAvatar'),marker=$('marker');
const keys={};let skiCamDist=null,camGoal=null,myDance=0,idleT=0,camYaw=0,camPitch=.4,camDist=IS_MOBILE?5.5:4.5,myYaw=Math.PI,goal=null,goalSeat=null,stillT=0,moving=false;
function taxiTrip(sea){
 if(!mySeat?.startsWith(sea?'TAXI-':'CAB-'))return;
 if(sea)Gwangalli.unlock();
 stand();resetRollerMovement();
 const p=rig.object3D.position;
 p.set(...(sea?[Coast.taxiArrive[0],0,Coast.taxiArrive[1]]:[6.6,0,22.2]));
 myYaw=sea?0:Math.PI;camYaw=sea?Math.PI:0;camPitch=sea ? .12 : .35;
 socket.emit('move',{pos:[p.x,0,p.z],rot:myYaw,dance:0});
 updateWhere();saveState(true);refreshAct(true);
}
let boatAction=null;
function jumpOnBoat(){
 if(mySeat){
  const row=Coast.vikingRows[Number(mySeat.slice(5))];
  if(!row)return;
  boatAction={x:row.x,z:0,lift:0};
  mySeat=null;socket.emit('seat',null);updateWhere();
 }
 const a=boatAction;
 if(a.exit||a.lift>0||a.v>0)return;
 a.v=4.7;a.idle=0;camGoal=null;goal=goalSeat=null;route=[];
 marker.setAttribute('visible',false);
}
function walkOnBoat(p,dt){
 const a=boatAction;
 if(!a)return false;
 if(mySeat||!joined||Math.abs(p.x-Coast.rides[0].x)>7||Math.abs(p.z-23)>3){
  boatAction=null;return false;
 }
 if(a.exit){
  p.z+=a.exit*4.8*dt;
  a.v-=14*dt;p.y=Math.max(0,p.y+a.v*dt);
  if(Math.abs(p.z-23)>=2.72){jumpV=a.v;boatAction=null;}
  return true;
 }
 const joy=joyX||joyY;
 const f=joy?-joyY:Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown));
 const r=joy?joyX:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft));
 const input=Math.hypot(f,r);
 moving=input>.08&&$('entry').classList.contains('hidden');
 if(moving){
  const dx=r*Math.cos(camYaw)-f*Math.sin(camYaw),dz=-f*Math.cos(camYaw)-r*Math.sin(camYaw);
  const step=dt*(keys.ShiftLeft||keys.ShiftRight||window.RUN_HOLD?5:3.3)/Math.max(1,input);
  a.x+=dx*step;a.z+=dz*step;myYaw=Math.atan2(dx,dz);
 }
 const airborne=a.lift>0||a.v>0;
 if(airborne&&(Math.abs(a.z)>1||Math.abs(a.x)>4.14)){
  a.exit=Math.sign(a.z)||1;a.v=Math.max(a.v,2.6);
 }
 if(!airborne){a.x=Coast.clamp(a.x,-3.99,3.99);a.z=Coast.clamp(a.z,-.88,.88);}
 if(airborne){
  a.v-=14*dt;a.lift=Math.max(0,a.lift+a.v*dt);
  if(!a.lift)a.v=0;
 }
 // Interpolate between the actual moving benches, even near the swing apex.
 const rows=Coast.vikingRows,u=Coast.clamp((a.x-rows[0].x)/1.04,0,rows.length-1);
 const i=Math.min(Math.floor(u),rows.length-2),t=u-i;
 const l=Gwangalli.ride('FUN0-'+i),b=Gwangalli.ride('FUN0-'+(i+1));
 if(!l||!b){boatAction=null;return false;}
 p.set(l.x+(b.x-l.x)*t,l.y+(b.y-l.y)*t+.43+a.lift,l.z+a.z);
 a.idle=moving||airborne?0:a.idle+dt;
 if(a.idle>=1){
  const seat=t<.5?l:b;
  if(!seatTaken(seat)){
   boatAction=null;sit(seat);camGoal=null;
  }
 }
 return true;
}
// One proximity, interaction and boarding policy for every section.
const NightSeats={
 radius:.8,wait:.6,keyRadius:1.6,locked:null,lastChair:null,
 release(p){
  const last=this.lastChair;
  if(last&&Math.hypot(p.x-last.x,p.z-last.z)>this.radius)this.lastChair=null;
 },
 idle(p,list){
  const s=this.nearest(p,list,this.radius);
  return s===this.lastChair?null:s;
 },
 nearest(p,list,r){
  let best=null;
  for(const s of list){
   if(s.ride!==undefined)continue;
   const d=Math.hypot(s.x-p.x,s.z-p.z);
   if(d<r&&!seatTaken(s)){best=s;r=d}
  }
  return best;
 },
 taxi(p,origin,table,id,enter=s=>sit(s)){
  if(!origin||Math.hypot(p.x-origin.x,p.z-origin.z)>=3.55)return null;
  const pick=()=>this.nearest(p,SEATS.filter(s=>s.table===table),Infinity);
  return pick()?['🚕 택시 타기',()=>{const s=pick();if(s)enter(s);else sys('지금은 만석이에요')},id]:['🚕 만석',null,'lbl'];
 },
 door(p,origin,table,enter=s=>sit(s)){
  if(!origin)return false;
  const dx=p.x-origin.x,dz=p.z-origin.z,doorAngle=origin.doorRotation||0;
  const x=Math.abs(dx*Math.cos(doorAngle)-dz*Math.sin(doorAngle)),z=Math.abs(dx*Math.sin(doorAngle)+dz*Math.cos(doorAngle));
  if(x>2.4||z>2.4)this.locked=null;
  if(this.locked===table||x>=1.22||z<=.9||z>=1.78)return false;
  this.locked=table;
  const a=this.taxi(p,origin,table,'taxi',enter);
  if(a[1])a[1]();else sys('지금은 만석이에요');
  return true;
 }
};
function walkVehicleCars(p){if(Coast.inside(p.x))return [{kind:'taxi',...Coast.taxi,y:0,yaw:Math.PI/2,raise:0}];return OBSTACLES.filter(o=>o.jumpCar&&Math.abs(o.jumpCar.x-p.x)<6&&Math.abs(o.jumpCar.z-p.z)<6).map(o=>o.jumpCar)}
let jumpV=null,spinT=-1,spinBase=0,spinType=0,trickUsed=false;const pangTricks=new Map();function jump(){if(Racing.inside(rig.object3D.position.x)){Racing.jump();return;}if(joined&&rig.object3D.position.x < -400)return SkiResort.jump();
 // 디스코팡팡 위 2단 점프: 공중에서 다시 누르면 스노보드처럼 360° 돌기
 if(jumpV!==null&&spinT<0&&!trickUsed&&Coast.onDisc(rig.object3D.position.x,rig.object3D.position.z)){spinT=0;trickUsed=true;spinBase=myYaw;spinType=Math.floor(Math.random()*5);jumpV=Math.max(jumpV,3.5);socket.emit('pangTrick',spinType);return;}
 if(window.ARCADE_PLAYING||!joined||rollerSelectOpen||!$('entry').classList.contains('hidden')||jumpV!==null||window.rollerSocial?.isFollowing())return;if(mySeat?.startsWith('FUN0-')||(!mySeat&&boatAction))return jumpOnBoat();if(mySeat?.startsWith('FUN1-')){const p=rig.object3D.position.clone();stand();rig.object3D.position.copy(p);}if(mySeat)return;const jp=rig.object3D.position;jumpV=Math.hypot(jp.x-Coast.rides[0].x,jp.z-23)<6.6?7.2:Math.hypot(jp.x-176,jp.z-23)<6.8?7.3:window.IN_ROLLER&&Math.hypot(rig.object3D.position.x-10,rig.object3D.position.z-49.8)<5?6.8:RaceCore.carJumpSpeed(walkVehicleCars(jp),jp.x,jp.z,jp.y,5,14);}window.jump=jump;
const typing=()=>document.activeElement?.isContentEditable||document.activeElement?.tagName==='INPUT';
window.addEventListener('keydown',e=>{if(window.ARCADE_PLAYING||rollerSelectOpen||typing()||!$('entry').classList.contains('hidden'))return;if(e.repeat&&mySeat?.startsWith('CAB-'))return;keys[e.code]=true;if(/Key[WASD]|Arrow/.test(e.code)){route=[];goal=null;goalSeat=null;marker.setAttribute('visible',false);}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump();}
 if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)runEKey();return;}if(e.code==='Escape')stand();});
window.addEventListener('keyup',e=>{keys[e.code]=false;});window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
// 포인터: 드래그=회전, 짧은 탭=이동, 두 손가락=줌
const ptrs=new Map();let down=null,pinch0=0,dist0=0,zoom0=1,thZoom=1;const inThSeat=()=>!!(mySeat&&mySeat.startsWith('TH-'));
scene.addEventListener('loaded',()=>{const c=scene.canvas;
 c.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});try{c.setPointerCapture(e.pointerId);}catch(_){}
  if(ptrs.size===1)down={x:e.clientX,y:e.clientY,t:performance.now(),moved:0};else{down=null;const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);dist0=camDist;zoom0=thZoom;}});
 c.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0){if(inThSeat())thZoom=Math.max(.6,Math.min(1.8,zoom0*pinch0/d));else camDist=Math.max(2,Math.min(10,dist0*pinch0/d));}return;}
  if(down){down.moved+=Math.abs(dx)+Math.abs(dy);if(down.moved>8){camGoal=null;const T=e.pointerType==='touch',sg=T?1.3:1;camYaw-=dx*.006*sg;if(rig.object3D.position.x< -400){const q=rig.object3D.position,qy=mySeat?.startsWith('BED-')?1.1:q.y+(mySeat?.95:1.1)+(mySeat&&mySeat.startsWith('TH-')?THEATER.CAM_LIFT:0),cd=skiCamDist??camDist;const start=SkiResort.limitCamera(q.x,qy,q.z,camPitch,camYaw,cd);camPitch=SkiResort.limitCamera(q.x,qy,q.z,Math.min(1.2,start+dy*.005*sg),camYaw,cd);}else camPitch=Math.max(mySeat&&mySeat.startsWith('TH-')?-.4:window.OUTSIDE&&!window.IN_ARCADE&&!window.IN_ROLLER&&!window.IN_THEATER?-.42:.05,Math.min(1.2,camPitch+dy*.005*sg));}}});
 const up=e=>{ptrs.delete(e.pointerId);if(down&&e.type==='pointerup'&&down.moved<=8&&performance.now()-down.t<600)tapAt(e.clientX,e.clientY);if(ptrs.size===0)down=null;pinch0=0;};
 c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 c.addEventListener('wheel',e=>{e.preventDefault();if(inThSeat()){thZoom=Math.max(.6,Math.min(1.8,thZoom*(1+e.deltaY*.001)));return;}camDist=Math.max(2,Math.min(10,camDist+e.deltaY*.004));},{passive:false});});
const ray=new THREE.Raycaster(),v2=new THREE.Vector2(),floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function tapAt(x,y){if(Racing.inside(rig.object3D.position.x)){Racing.tap(x,y);return;}if(rig.object3D.position.x < -400){SkiResort.tap(x,y);return}if(mySeat?.startsWith('FUN')||window.ARCADE_PLAYING||!joined||rollerSelectOpen||!$('entry').classList.contains('hidden'))return;const r=scene.canvas.getBoundingClientRect();v2.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(v2,scene.camera);
 if(window.IN_ARCADE){let target=null,dist=Infinity;for(const m of ARCADE.at(rig.object3D.position.x).machines){const b=m.box,hit=ray.ray.intersectBox(new THREE.Box3(new THREE.Vector3(b.x0,0,b.z0),new THREE.Vector3(b.x1,2.6,b.z1)),new THREE.Vector3());if(hit){const d=ray.ray.origin.distanceTo(hit);if(d<dist){dist=d;target=m;}}}if(target){const p=rig.object3D.position;if(Math.hypot(p.x-target.spot.x,p.z-target.spot.z)<2.1)window.openArcadeGame(target.id);else setRoute(target.spot.x,target.spot.z);return;}}
 // 의자/소파를 눌렀나?
 const hits=ray.intersectObjects(SEATS.filter(s=>!!s.coast===Coast.inside(rig.object3D.position.x)&&s.el).map(s=>s.el.object3D),true);
 if(hits.length){let o=hits[0].object;while(o&&!(o.el&&o.el.dataset&&o.el.dataset.seat))o=o.parent;const s=o&&SEATS.find(q=>q.id===o.el.dataset.seat);
  if(s){if(seatTaken(s)){sys('이미 누가 앉은 자리예요');return;}if(mySeat)stand();goalSeat=s;setRoute(s.x,s.z);return;}}
 const pt=new THREE.Vector3(),sp=new THREE.Vector3();let onStage=false;
 if(window.IN_ROLLER)for(const h of [ROLLER.DJ.operatorH,ROLLER.DJ.h]){const rp=new THREE.Vector3();if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-h),rp)&&Math.abs((ROLLER.floorAt(rp.x,rp.z)??-1)-h)<.01){pt.copy(rp);onStage=true;break;}}
 if(!onStage&&ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-STAGE.h),sp)&&heightAt(sp.x,sp.z)>=STAGE.h-.01){pt.copy(sp);onStage=true;}
 if(!onStage&&!ray.ray.intersectPlane(floorPlane,pt))return;
 if(mySeat)stand();goalSeat=null;setRoute(NightStreet.alley.contains(pt.x,pt.z)&&!Coast.inside(rig.object3D.position.x)?pt.x:clampX(pt.x),clampZ(pt.z));}
// 무대 ↔ 바닥 이동은 계단을 거쳐서
let route=[];
function setRoute(x,z){
 if(window.rollerSocial?.isFollowing())return;
 window.rollerSocial?.manual();
 const rp=rig.object3D.position;
 if(Coast.inside(rig.object3D.position.x)){
  const room=ARCADE.beach;route=[];
  if(room.inside(x,z)!==window.IN_ARCADE){
   const a=room.ENTRY,b=room.ARRIVE;
   for(const q of window.IN_ARCADE?[b,a]:[a,b])route.push(new THREE.Vector3(q.x,0,q.z));
  }
  route.push(new THREE.Vector3(x,0,z));goal=route.shift();showMarker(x,z);return;
 }
 if(window.IN_ARCADE||ARCADE.inside(x,z)){
  route=[];const dest=ARCADE.inside(x,z);
  if(dest&&!window.IN_ARCADE)route.push(new THREE.Vector3(ARCADE.ENTRY.x,0,ARCADE.ENTRY.z),new THREE.Vector3(ARCADE.ARRIVE.x,0,ARCADE.ARRIVE.z));
  else if(!dest&&window.IN_ARCADE)route.push(new THREE.Vector3(ARCADE.ARRIVE.x,0,ARCADE.ARRIVE.z),new THREE.Vector3(ARCADE.ENTRY.x,0,ARCADE.ENTRY.z));
  route.push(new THREE.Vector3(x,0,z));goal=route.shift();showMarker(x,z);return;
 }
 if(window.IN_ROLLER){
  const high=(X,Z)=>ROLLER.onDeck(X,Z);
  route=[];
  if(high(x,z)!==high(rp.x,rp.z)){
   const ramp=ROLLER.ramps[rp.x<10?0:1],low=ramp.lowX+ramp.side*.45,top=ramp.topX-ramp.side*.35,z0=ROLLER.DJ.z0-.7;
   if(high(x,z))route.push(new THREE.Vector3(low,0,z0),new THREE.Vector3(low,0,ramp.z),new THREE.Vector3(top,0,ramp.z));
   else route.push(new THREE.Vector3(top,0,ramp.z),new THREE.Vector3(low,0,ramp.z),new THREE.Vector3(low,0,z0));
  }
  route.push(new THREE.Vector3(x,0,z));goal=route.shift();showMarker(x,z,heightAt(x,z));return;
 }
 const p=rig.object3D.position,onSt=(X,Z)=>X>=STAGE.x0-.3&&X<=STAGE.x1+.3&&Z<=STAGE.sz1&&heightAt(X,Z)>.35,up=onSt(x,z),me_up=onSt(p.x,p.z);route=[];
 const bottom=new THREE.Vector3(0,0,STAGE.sz1+.35),top=new THREE.Vector3(0,0,STAGE.sz0-.35);
 if(up&&!me_up)route=[bottom,top];else if(!up&&me_up)route=[top,bottom];
 const alley=NightStreet.alley,fromAlley=alley.contains(p.x,p.z),toAlley=alley.contains(x,z),alleyRoute=alley.waypoints(p.x,p.z,x,z,(ax,az)=>blocked(ax,az)).map(([ax,az])=>new THREE.Vector3(ax,0,az));
 const motel=NightStreet.motel,atMotel=motel.contains(p.x,p.z),toMotel=motel.contains(x,z);
 if(atMotel&&!toMotel&&z<23.45)route.push(new THREE.Vector3(-11.65,0,25.6));
 if(fromAlley&&!toAlley)route.push(...alleyRoute);
 if(isOut(z,x)!==isOut(p.z,p.x)){const D0=window.DOOR,D1=THEATER.CLUB_DOOR,dd=d=>Math.abs(p.x-d.x)+Math.abs(x-d.x),D=dd(D1)<dd(D0)?D1:D0,a=new THREE.Vector3(D.x,0,11.1),b=new THREE.Vector3(D.x,0,12.9);if(isOut(z,x))route.push(a,b);else route.push(b,a);}
 if(toMotel&&!atMotel&&p.z<23.45)route.push(new THREE.Vector3(-11.65,0,25.6));
 if(toAlley)route.push(...alleyRoute);
 {const inZ=(X,Z)=>{const B=window.BAR_ZONE;return B&&X>=B.x0-.1&&X<=B.x1&&Z>=B.z0&&Z<=B.z1;},N=(p.z+z)/2<2.25,A=new THREE.Vector3(9.9,0,N?-2.4:6.8),Bv=new THREE.Vector3(11.02,0,N?-2.4:6.8);
  if(inZ(x,z)&&!inZ(p.x,p.z))route.push(A,Bv);else if(!inZ(x,z)&&inZ(p.x,p.z))route.push(Bv,A);}
 route.push(new THREE.Vector3(x,0,z));goal=route.shift();showMarker(x,z,heightAt(x,z));}
function showMarker(x,z,y=0){marker.object3D.position.set(x,y+.06,z);marker.setAttribute('visible',true);}
const BOUND={x0:-11.4,x1:13.4,z0:-11.4,z1:51.2},ROOM_IN={x0:-11.8,x1:11.8,z0:-11.8,z1:11.8,y1:7.8},ROOM_ROLLER={...ROLLER.T,y1:5.8},ROOM_ARCADE={...ARCADE.T,y1:6.0},ROOM_OUT={x0:-13.5,x1:25.5,z0:12.2,z1:30.2,y1:14};let ROOM=ROOM_IN;
const isOut=(z,x)=>NightStreet.alley.outside(x,z);
// 앞벽(문 구멍 제외)은 사각 장애물
{const D=window.DOOR,dl=D.x-D.w/2,dr=D.x+D.w/2;OBSTACLES.push({x0:11.6,x1:12.10,z0:-12.5,z1:12.15},{x0:-12.5,x1:dl,z0:11.85,z1:12.15},{x0:dr,x1:THEATER.CLUB_DOOR.x-THEATER.CLUB_DOOR.w/2,z0:11.85,z1:12.15},{x0:THEATER.CLUB_DOOR.x+THEATER.CLUB_DOOR.w/2,x1:12.10,z0:11.85,z1:12.15});}
// 카메라 충돌: 벽·바·무대 구조물을 상자(AABB)로 근사해 머리→카메라 광선 검사 (모바일에서도 가벼움)
const CAM_OCC=[[10-.65,0,-1.65,10+.65,1.3,6.15],[9.4,1.2,6,10.6,2.3,6.15],[9.45,0,7.45,10.55,1.3,7.75],[11.4,0,-1.6,12.5,3.9,7.6],[-3.6,0,-11.8,3.6,4.9,-11.45],[-5.6,.7,-11.6,-3.5,5.5,-11.05],[3.5,.7,-11.6,5.6,5.5,-11.05],[-5.6,4.8,-11.4,5.6,5.5,-11],[1.65,.7,-9.45,4.35,1.95,-8.55],[TENT.x0-.1,TENT.e-.1,TENT.z0-.1,TENT.x1+.1,TENT.r+.2,TENT.z1+.1],[TENT.x0,.4,TENT.z1-.1,TENT.x1,TENT.e,TENT.z1+.1],[-.6,0,15.3,2.2,1.1,16.7],THEATER.camOcc[THEATER.camOcc.length-1]];CAM_OCC.push([-20.05,0,29.67,-12.85,9.7,38.9],[-16.6,0,18,-13.6,5,23]);const CAM_SKIP=new Set([3]); // 벽은 카메라를 막지 않음 (대신 가리는 벽을 숨김)
function camHit(ox,oy,oz,dr,max,bt){let t=max;const lim=[[dr.y,oy,.25,ROOM.y1-.1]];
 if(window.IN_ROLLER){
  const doorDistance=dr.z<0?(ROLLER.DOOR.z-oz)/dr.z:Infinity;
  const throughDoor=(window.ROLLER_OPEN||adminAccess)&&Math.abs(ox+dr.x*doorDistance-ROLLER.DOOR.x)<ROLLER.DOOR.half-.1;
  lim.push([dr.x,ox,ROLLER.T.x0+.35,ROLLER.T.x1-.35],[dr.z,oz,throughDoor?ROLLER.T.z0-6:ROLLER.T.z0+.35,ROLLER.T.z1-.35]);
 }
 if(window.IN_ARCADE){const d=dr.z<0?(ARCADE.DOOR.z-oz)/dr.z:Infinity,through=dr.z<0&&Math.abs(ox+dr.x*d-ARCADE.DOOR.x)<ARCADE.DOOR.half;lim.push([dr.x,ox,ARCADE.T.x0+1.42,ARCADE.T.x1-1.42],[dr.z,oz,through?ARCADE.T.z0-5:ARCADE.T.z0+.3,ARCADE.T.z1-.3]);}
 for(const [v,o,a,b] of lim){if(v>1e-6)t=Math.min(t,(b-o)/v);else if(v<-1e-6)t=Math.min(t,(a-o)/v);}
 const O=[ox,oy,oz],D=[dr.x,dr.y,dr.z];for(const bx of (NightStreet.alley.contains(ox,oz)?CAM_OCC.concat(THEATER.camOcc,NightStreet.alleyCam):window.IN_THEATER?CAM_OCC.concat(THEATER.camOcc):CAM_OCC)){if(bx===CAM_OCC[3]||(bt&&bx===CAM_OCC[0]))continue;let t0=0,t1=t,ok=true;for(let i=0;i<3&&ok;i++){const lo=bx[i],hi=bx[i+3];
  if(Math.abs(D[i])<1e-6){if(O[i]<lo||O[i]>hi)ok=false;}else{let a=(lo-O[i])/D[i],b=(hi-O[i])/D[i];if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)ok=false;}}
  if(ok&&t0>0)t=Math.min(t,t0);}return t;}
const clampX=x=>Coast.inside(rig.object3D.position.x)?Coast.clamp(x,127.1,225.6):window.IN_ARCADE?Math.max(ARCADE.T.x0+.5,Math.min(ARCADE.T.x1-.5,x)):window.IN_ROLLER?Math.max(ROLLER.T.x0+.5,Math.min(ROLLER.T.x1-.5,x)):Math.max(window.OUTSIDE?NightStreet.motel.left:BOUND.x0,Math.min(window.OUTSIDE?THEATER.T.x1-.45:BOUND.x1,x)),clampZ=z=>Coast.inside(rig.object3D.position.x)?Coast.clamp(z,ARCADE.beach.T.z0+.4,49):window.IN_ARCADE?Math.max(ARCADE.T.z0-1,Math.min(ARCADE.T.z1-.5,z)):window.IN_ROLLER?Math.max(ROLLER.T.z0-1,Math.min(ROLLER.T.z1-.5,z)):Math.max(BOUND.z0,Math.min(BOUND.z1,z));
function blocked(x,z,ignoreSeatTable){
 if(Coast.inside(x)){const p=rig.object3D.position;return Gwangalli.deckBlocked(p,x,z)||Coast.blocked(x,z,jumpV!==null||p.y>.3?p.y:0,true)||RaceCore.walkCarBlocked(walkVehicleCars(p),p.x,p.z,x,z,p.y)||Coast.arcadeBlocked(ARCADE.beach,x,z);}
 // Invisible perimeter of the open lot.
 if(NightStreet.motel.beyond(x,z)||NightStreet.alley.beyond(x,z))return true;
 if(z>ROLLER.T.z0&&!ROLLER.inside(x,z)&&!ARCADE.inside(x,z))return true;
 if(!window.IN_ROLLER&&ROLLER.inside(x,z)&&!window.ROLLER_OPEN&&!adminAccess)return true;
const p0=rig.object3D.position;if(heightAt(x,z)-Math.max(p0.y,heightAt(p0.x,p0.z))>.2)return true;for(const o of OBSTACLES){if(o.jumpCar){if(RaceCore.walkCarBlocked([o.jumpCar],p0.x,p0.z,x,z,p0.y))return true;continue}if(o.r!==undefined){if(ignoreSeatTable&&Math.hypot(o.x-ignoreSeatTable.x,o.z-ignoreSeatTable.z)<.01)continue;if(Math.hypot(x-o.x,z-o.z)<o.r+.25)return true;}
 else if(x>o.x0-.25&&x<o.x1+.25&&z>o.z0-.25&&z<o.z1+.25&&!(o.jumpTop!==undefined&&p0.y>=o.jumpTop-.03))return true;}return false;}
function seatTaken(s){return Object.values(others).some(o=>o.seat===s.id);}
let hornCtx=null,lastHorn=0;
let vikingAudio=null;
function vikingSound(on){
 try{
  if(on&&!muted){if(!vikingAudio){vikingAudio=new Audio('/viking.mp3');vikingAudio.loop=true;vikingAudio.preload='auto';}vikingAudio.volume=volume/100;vikingAudio.muted=volume===0;if(vikingAudio.paused)vikingAudio.play().catch(()=>{});}
  else if(vikingAudio&&!vikingAudio.paused)vikingAudio.pause();
 }catch(e){}
}
setInterval(()=>{if(joined)vikingSound(!!boatAction||!!mySeat?.startsWith('FUN0-'));},250);
function hornSound(level=1){
 if(muted||document.hidden||level<=0)return;
 try{
  const ctx=Gwangalli.audioContext()||(hornCtx??=new (window.AudioContext||window.webkitAudioContext)());
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const t=ctx.currentTime,g=ctx.createGain(),peak=.40*level;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.02);
  g.gain.setValueAtTime(peak,t+.42);g.gain.linearRampToValueAtTime(0,t+.55);g.connect(ctx.destination);
  for(const f of [415,494]){
   const o=ctx.createOscillator(),lp=ctx.createBiquadFilter();
   o.type='sawtooth';o.frequency.value=f;lp.type='lowpass';lp.frequency.value=1800;
   o.connect(lp).connect(g);o.start(t);o.stop(t+.56);
  }
 }catch{}
}
function horn(){if(!mySeat?.startsWith('FUN2-'))return;const n=Date.now();if(n-lastHorn<700)return;lastHorn=n;hornSound();socket.emit('beachHorn');}
socket.on('beachHorn',d=>{if(!d||d.id===myId)return;const p=rig.object3D.position;if(Coast.inside(p.x))hornSound(.35*Coast.audibility(Math.hypot(d.x-p.x,d.z-p.z),40));});
function nearestSeat(maxD){return NightSeats.nearest(rig.object3D.position,SEATS,maxD)}
function tableCenter(t){const ss=SEATS.filter(s=>s.table===t);return{x:ss.reduce((a,s)=>a+s.x,0)/ss.length,z:ss.reduce((a,s)=>a+s.z,0)/ss.length};}
function sit(s){if(!s||seatTaken(s))return;if(/^(TAXI|CAB|SNOWCAB|PASSCAB[0-3])$/.test(s.table)){
 NightSeats.locked=s.table;socket.emit('move',{pos:rig.object3D.position.toArray(),rot:myYaw});
 for(const key in keys)keys[key]=false;
 joyId=null;joyX=joyY=0;$('joyKnob').style.transform='';
 }mySeat=s.id;goal=null;goalSeat=null;marker.setAttribute('visible',false);rig.object3D.position.set(s.x,s.y||0,s.z);myYaw=s.yaw;{const bar=s.table==='BAR';camGoal=(s.ride!==undefined||/^(FUN|TAXI|CAB|SNOWCAB)/.test(s.id))?(s.id.startsWith('BED-')?null:s.table==='TH'?THEATER.aim(s):bar?{yaw:myYaw+Math.PI,pitch:.4}:{yaw:myYaw,pitch:.4}):null;}
 socket.emit('seat',s.id);socket.emit('move',{pos:[s.x,s.y||0,s.z],rot:myYaw});updateWhere();}
function stand(){if(!mySeat)return;boatAction=null;Gwangalli.leave(mySeat);camGoal=null;const s=SEATS.find(x=>x.id===mySeat);mySeat=null;NightSeats.lastChair=s;if(!s){socket.emit('seat',null);updateWhere();return;}if(s.stand)rig.object3D.position.set(s.stand[0],s.groundY||0,s.stand[1]);else{const c=tableCenter(s.table);
 rig.object3D.position.set(clampX(s.x+(s.x-c.x)*.45),0,clampZ(s.z+(s.z-c.z)*.45));}route=[];socket.emit('seat',null);updateWhere();}
function updateWhere(){document.body.classList.toggle('seated',!!mySeat&&!/^FUN[01]-/.test(mySeat));document.body.classList.toggle('barseat',!!mySeat&&mySeat.startsWith('BAR-'));document.body.classList.toggle('thseat',!!(mySeat&&mySeat.startsWith('TH-')));const t=mySeat&&mySeat.split('-')[0];$('where').textContent=Racing.inside(rig.object3D.position.x)?'🏁 N타워':rig.object3D.position.x < -400?'❄ 스키장':window.IN_ARCADE?'🎮 ERRDAY ARCADE':window.IN_ROLLER?'🛼 추억의 롤라장':t==='BAR'?'🍸 바 스툴':t==='TH'?'🎬 극장':window.IN_THEATER?'🎬 극장':t&&t[0]==='Y'?'🏮 야장':t?'🛋 테이블':'🌐 로비';}
/* Inside the rink, hide every other venue so only the rink renders. */
function applyRollerCulling(inside){
 const W=$('world');if(!W)return;
 for(const child of W.children){
  if(child.id==='rollerWorld')continue;
  if(inside){
   // Keep nearby scenery and any light source so the rink does not go dark
   // and a bit of the outside still shows through the entrance.
   const p=child.object3D.position,near=Math.hypot(p.x-10,p.z-41)<38;
   let hasLight=false;child.object3D.traverse(o=>{if(o.isLight)hasLight=true;});
   if(!near&&!hasLight&&child.object3D.visible){child.object3D.visible=false;child.dataset.rollerHidden='1';}
  }
  else if(child.dataset.rollerHidden){child.object3D.visible=true;delete child.dataset.rollerHidden;}
 }
}
window.applyRollerCulling=applyRollerCulling;
/* 게임랜드 안에 있을 때 바깥 구역은 숨겨 흐릿하게(가까운 풍경·조명만 남김) */
function applyArcadeCulling(){
 const W=$('world');if(!W)return;
 for(const child of W.children){
  if(child.id==='arcadeWorld')continue;
  if(window.IN_ARCADE){
   const p=child.object3D.position,near=Math.hypot(p.x+7.6,p.z-42.7)<30;
   let hasLight=false;child.object3D.traverse(o=>{if(o.isLight)hasLight=true;});
   if(!near&&!hasLight&&child.object3D.visible){child.object3D.visible=false;child.dataset.arcadeHidden='1';}
  }else if(child.dataset.arcadeHidden){child.object3D.visible=true;delete child.dataset.arcadeHidden;}
 }
}
/* 나이트 안에 있을 때 포차 쪽 작은 소품은 숨겨 흐릿하게(큰 천막·건물·조명만 남김) — 버벅임 완화 */
function applyClubCulling(){
 const p=rig.object3D.position,W=$('world');if(!W)return;
 const inside=!isOut(p.z,p.x)&&Math.abs(p.x)<13&&!window.IN_ROLLER&&!window.IN_ARCADE&&!window.IN_THEATER;
 for(const child of W.children){
  const cp=child.object3D.position;
  /* 포차는 보이게 두고, 그 뒤 게임랜드·롤라장·극장 쪽만 숨김 */
  const outside=child.id==='rollerWorld'||child.id==='arcadeWorld'||cp.z>29||(cp.z>13.8&&cp.x>=13.5);
  if(inside&&outside){
   if(child.dataset.clubKeep===undefined){
    let hasLight=false;child.object3D.traverse(o=>{if(o.isLight)hasLight=true;});
    child.dataset.clubKeep=hasLight?'1':'0';
   }
   if(child.dataset.clubKeep==='0'&&child.object3D.visible){child.object3D.visible=false;child.dataset.clubHidden='1';}
  }else if(child.dataset.clubHidden){child.object3D.visible=true;delete child.dataset.clubHidden;}
 }
}
AFRAME.registerComponent('my-sync',{tick(t,dt){dt=Math.min(dt||16,50)/1000;const p=rig.object3D.position;moving=false;let following=false;
 /* 좌표가 NaN/Infinity 가 되면 화면이 통째로 비므로 마지막 정상 위치로 되돌림 */
 if(Number.isFinite(p.x+p.y+p.z)){const g=window.__lastGoodPos||(window.__lastGoodPos=[0,0,6]);g[0]=p.x;g[1]=p.y;g[2]=p.z;}else{const g=window.__lastGoodPos||[0,0,6];p.set(g[0],g[1],g[2]);goal=null;goalSeat=null;route=[];jumpV=null;}
 if(!Number.isFinite(camYaw+camPitch+camDist+myYaw)){camYaw=0;camPitch=.4;camDist=IS_MOBILE?5.5:4.5;myYaw=Math.PI;}

 if(Racing.inside(p.x)){if(!Racing.active){SkiResort.tick(p,dt);SkiResort.section(p);}Racing.tick(p,dt);return;}
 if(Racing.active)Racing.tick(p,dt);
 const snow=p.x < -400;
 if(!snow)SkiResort.tick(p,dt);
 Gwangalli.tick(p,dt);window.ResortLife?.tick(p,dt);
 if(snow)SkiResort.tick(p,dt);
 SkiResort.section(p);
 const indoor=!snow&&(ARCADE.at(p.x).inside(p.x,p.z)||(!Coast.inside(p.x)&&(!isOut(p.z,p.x)||THEATER.inside(p.x,p.z)||ROLLER.inside(p.x,p.z))));
 NightStreet.setIndoor(indoor);NightStreet.fogTime(scene.object3D.fog);
 const onBoat=walkOnBoat(p,dt);
 if(!onBoat&&joined&&!mySeat&&Coast.inside(p.x)&&!window.ARCADE_PLAYING)Gwangalli.auto(p);
 const ride=Gwangalli.ride(mySeat);
 if(ride){
  jumpV=null;p.set(ride.x,ride.y,ride.z);myYaw=ride.yaw;idleT=0;myDance=0;camGoal=null;
 }
 if(!onBoat&&!ride&&!mySeat&&jumpV===null)Gwangalli.spin(p,dt);
 if(!snow&&!onBoat&&!ride&&joined&&!window.ARCADE_PLAYING&&!rollerSelectOpen&&$('entry').classList.contains('hidden')){let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  const sea=Coast.inside(p.x);
  NightSeats.release(p);
  if(!mySeat&&jumpV===null&&p.y-heightAt(p.x,p.z)<.5&&NightSeats.door(p,sea?Coast.taxi:window.TAXI,sea?'CAB':'TAXI'))f=r=0;
  let mx=0,mz=0,ignore=null,spd=1;if(joyX||joyY){f=-joyY;r=joyX;spd=Math.min(1,Math.hypot(f,r));}
  following=!!window.rollerSocial?.tick(dt,!!(f||r));
  if(following){mx=mz=0;}
  else if(f||r){if(mySeat)stand();const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);mx=fx*f+rx*r;mz=fz*f+rz*r;}
  else if(goal&&!mySeat){mx=goal.x-p.x;mz=goal.z-p.z;const d=Math.hypot(mx,mz);if(goalSeat&&!goalSeat.stand)ignore=tableCenter(goalSeat.table);
   if(d<.12&&route.length){goal=route.shift();}else if(d<.12||(goalSeat&&d<NightSeats.radius)){if(goalSeat){sit(goalSeat);}goal=null;mx=mz=0;marker.setAttribute('visible',false);}}
  const l=Math.hypot(mx,mz);
  if(l>1e-4&&!mySeat){mx/=l;mz/=l;const sp=4*dt*spd*((keys.ShiftLeft||keys.ShiftRight||window.RUN_HOLD)?1.8:1); /* 달리기: PC 왼쪽 Shift / 모바일 달리기 버튼 누르고 있기 */let nx=clampX(p.x+mx*sp),nz=clampZ(p.z+mz*sp);
   if(!blocked(nx,nz,ignore)){p.x=nx;p.z=nz;moving=true;}
   else if(!blocked(nx,p.z,ignore)){p.x=nx;moving=true;}else if(!blocked(p.x,nz,ignore)){p.z=nz;moving=true;}
   else if(goal){goal=null;goalSeat=null;marker.setAttribute('visible',false);sys('앞이 막혀서 멈췄어요');}
   if(spinT<0){const target=Math.atan2(mx,mz);let d=target-myYaw;d=Math.atan2(Math.sin(d),Math.cos(d));myYaw+=d*Math.min(1,dt*12);}}
  // 멈춘 채 의자 0.8m 이내면 자동으로 앉기
  if(!following&&!mySeat&&!moving&&!goal&&jumpV===null&&p.y-heightAt(p.x,p.z)<.5){stillT+=dt;if(stillT>NightSeats.wait){const s=NightSeats.idle(p,SEATS);if(s)sit(s);stillT=0;}}else stillT=0;
  if(!following){const ss=mySeat&&SEATS.find(q=>q.id===mySeat);const ground=Gwangalli.deckHeight(p.x,p.z)??heightAt(p.x,p.z),hy=mySeat?(ss.y||0):RaceCore.walkCarFloor(walkVehicleCars(p),p.x,p.z,p.y,ground);if(mySeat)jumpV=null;else if(jumpV===null&&p.y-hy>.25)jumpV=0;if(jumpV!==null){jumpV-=14*dt;p.y+=jumpV*dt;if(p.y<=hy&&jumpV<0){p.y=hy;jumpV=null;trickUsed=false;}}else p.y+=(hy-p.y)*Math.min(1,dt*14);}if(!mySeat)$('prompt').classList.add('hidden');}
 if((mySeat||jumpV!==null)&&myAv._h?.smoking){myAv._h.stopSmoke?.();socket.emit("beachSmokeStop");}
 if(!snow&&!myAv._h?.smoking&&!onBoat&&!mySeat&&!moving&&!goal&&joined&&!rollerSelectOpen&&!window.ARCADE_PLAYING){idleT+=dt;if(idleT>3&&!myDance&&!me.rollerSkates)myDance=1+Math.floor(Math.random()*3);}else{idleT=0;myDance=0;}
 let rollerMotion='idle';
 if(moving)rollerMotion=(keys.ShiftLeft||keys.ShiftRight||window.RUN_HOLD)?'run':'skate';
 if(jumpV!==null)rollerMotion='jump';
 if(following)rollerMotion=window.rollerSocial.motion();
 if(spinT>=0){spinT+=dt/.65;const u=Math.min(1,spinT),k=u*u*(3-2*u);
  if(spinType===0)myYaw=spinBase+Math.PI*2*k;
  else if(myAv._h&&myAv._h.root){const r=myAv._h.root,ax=spinType===1?[1,0,0]:spinType===2?[-1,0,0]:spinType===3?[0,0,1]:[0,0,-1];
   r.quaternion.setFromAxisAngle(new THREE.Vector3(...ax),Math.PI*2*k);
   r.position.set(0,-.68,0).applyQuaternion(r.quaternion);r.position.y+=.68;}
  if(spinT>=1){spinT=-1;myYaw=spinBase;if(myAv._h&&myAv._h.root){myAv._h.root.quaternion.identity();myAv._h.root.position.set(0,0,0);}}}
 myAv.object3D.rotation.y=myYaw+(window.IN_ROLLER&&window.rollerSocial?.backwards()?Math.PI:0);
 if(myAv._h){
  Gwangalli.rest(myAv._h,mySeat);
  if(snow)myAv._h.play(mySeat||SkiResort.sitting(myId)?'Sitting_Idle_Loop':moving?(SkiResort.rink(p)?'Skate_Loop':'Walk_Loop'):'Idle_Loop');
  else if(me.rollerSkates&&!mySeat)myAv._h.play(SKATE_ANIMATION[rollerMotion]);
  else myAv._h.play(mySeat?.startsWith('BED-')?'Idle_Loop':mySeat?'Sitting_Idle_Loop':(moving?'Walk_Loop':(myDance?'Dance_'+myDance:'Idle_Loop')));
 }
 {
 const arcade=ARCADE.at(p.x).inside(p.x,p.z);if(arcade!==window.IN_ARCADE){window.IN_ARCADE=arcade;applyVolume();updateWhere();}
 const bl=inBeachLand();if(bl!==window.IN_BEACHLAND){window.IN_BEACHLAND=bl;applyVolume();}
 const roller=ROLLER.inside(p.x,p.z);if(roller!==window.IN_ROLLER){window.IN_ROLLER=roller;applyVolume();updateWhere();applyRollerCulling(roller);}
 if(roller&&joined&&!me.rollerSkates&&!rollerSelectOpen&&!rollerTravelPending)ensureRollerEntry();
 if(me.rollerSkates&&rollerMotion!==lastRollerMotion){lastRollerMotion=rollerMotion;if(!following)socket.emit('rollerMotion',rollerMotion);}
 if(window.CLUB_OPEN===false&&joined&&!adminAccess&&!adminAccessPending&&!Coast.inside(p.x)&&!SkiResort.inside(p.x)&&!isOut(p.z,p.x)){ejectFromClub();} /* 문 닫힘: 클럽 안이면 밖으로 */const out=Coast.inside(p.x)||isOut(p.z,p.x);ROOM=arcade?ROOM_ARCADE:roller?ROOM_ROLLER:out?ROOM_OUT:ROOM_IN;if(out!==window.OUTSIDE){window.OUTSIDE=out;applyVolume();}const th=THEATER.inside(p.x,p.z);if(th!==!!window.IN_THEATER){window.IN_THEATER=th;applyVolume();updateWhere();applySubs();placeYtWindow();}}
 const tx=p.x,ty=mySeat?.startsWith('BED-')?1.1:p.y+(mySeat?.95:1.1)+(mySeat&&mySeat.startsWith('TH-')?THEATER.CAM_LIFT:0),tz=p.z;let d=camDist;
 if(camGoal){let d=camGoal.yaw-camYaw;d=Math.atan2(Math.sin(d),Math.cos(d));const k=1-Math.exp(-dt*5);camYaw+=d*k;camPitch+=(camGoal.pitch-camPitch)*k;if(Math.abs(d)<.002&&Math.abs(camGoal.pitch-camPitch)<.002)camGoal=null;}
 const skyTilt=window.OUTSIDE&&!window.IN_ARCADE&&!window.IN_ROLLER&&!window.IN_THEATER&&camPitch<0?camPitch:0;
 const orbit=skyTilt?0:camPitch;
 const dir=new THREE.Vector3(Math.sin(camYaw)*Math.cos(orbit),Math.sin(orbit),Math.cos(camYaw)*Math.cos(orbit));
 {const bt=!mySeat&&p.x>10.45&&p.x<11.6&&p.z>-2.2&&p.z<7.5;const hit=snow?d+1:Coast.inside(tx)?Gwangalli.camera(tx,ty,tz,dir,d):camHit(tx,ty,tz,dir,d,bt);const inAlley=NightStreet.alley.contains(tx,tz);const want=Math.max(inAlley?.18:1.0,Math.min(d,hit-(inAlley?.08:.3)));if(this.cd===undefined||want<this.cd)this.cd=want;else this.cd+=(want-this.cd)*Math.min(1,dt*6);d=this.cd;}
 if(snow){
  skiCamDist=d;
  const limited=SkiResort.limitCamera(tx,ty,tz,camPitch,camYaw,d);
  if(limited!==camPitch){camPitch=limited;dir.set(Math.sin(camYaw)*Math.cos(camPitch),Math.sin(camPitch),Math.cos(camYaw)*Math.cos(camPitch));}
 }else skiCamDist=null;
 const cx=tx+dir.x*d,cy=snow?SkiResort.cameraClearanceY(tx+dir.x*d,ty+dir.y*d,tz+dir.z*d):ty+dir.y*d,cz=tz+dir.z*d;cam.object3D.position.set(cx,cy,cz);{const hide=cx>11.25&&cz>-2.5&&cz<8.5;if(hide!==window._shelfHid){window._shelfHid=hide;for(const e of (window.SHELF_EL||[]))e.object3D.visible=!hide;}}cam.object3D.lookAt(2*cx-tx,2*cy-ty+d*Math.tan(skyTilt),2*cz-tz);if(!snow)hideWalls(tx,ty,tz,cx,cy,cz);theaterFov(cx,cy,cz);
 // Send the direction of travel. Each viewer applies the backwards pose once.
 if(joined&&!mySeat?.startsWith('FUN2-')&&(!this.last||t-this.last>(spinT>=0?33:100))){
  this.last=t;
  const rot=window.IN_ROLLER?myYaw:myAv.object3D.rotation.y;
  const k=[p.x,p.z,p.y,rot].map(n=>n.toFixed(2)).join('/')+'/'+myDance;
  if(k!==this.k){this.k=k;socket.emit('move',{pos:[p.x,p.y,p.z],rot,dance:myDance});}
 }
}});
scene.setAttribute('my-sync','');
// 가상 조이스틱 (모바일): 카메라 기준 방향, 거리=속도
let joyX=0,joyY=0,joyId=null;{const J=$('mob'),K=$('joyKnob'),R=60;
 const mv=e=>{const r=J.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const l=Math.hypot(x,y);if(l>R){x*=R/l;y*=R/l;}
  K.style.transform=`translate(${x}px,${y}px)`;joyX=x/R;joyY=y/R;if(Math.hypot(joyX,joyY)<.15)joyX=joyY=0;};
 const end=e=>{if(e.pointerId!==joyId)return;joyId=null;joyX=joyY=0;K.style.transform='';};
 J.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(joyId!==null)return;joyId=e.pointerId;J.setPointerCapture(e.pointerId);goal=null;goalSeat=null;marker.setAttribute('visible',false);mv(e);});
 window.addEventListener('pointermove',e=>{if(joyId!==null&&e.pointerId===joyId){if(e.cancelable)e.preventDefault();mv(e);}},{passive:false});
 J.addEventListener('pointerup',end);J.addEventListener('pointercancel',end);addEventListener('pointerup',end);addEventListener('pointercancel',end);}
// ---------- 채팅 (전체) ----------
let chatHold=0,chatHoldT=null;
function chatAtBottom(m){return m.scrollHeight-m.scrollTop-m.clientHeight<24;}
function chatPoke(){const m=$('msgs');if(!m)return;clearTimeout(chatHoldT);if(chatAtBottom(m)){chatHold=0;return;}chatHold=1;chatHoldT=setTimeout(()=>{chatHold=0;chatBottom(true);},5000);}
(()=>{const m=$('msgs');if(!m)return;for(const ev of ['wheel','touchstart','touchmove','mousedown'])m.addEventListener(ev,()=>setTimeout(chatPoke,50),{passive:true});
 m.addEventListener('scroll',()=>{if(chatHold)chatPoke();},{passive:true});})();
function chatBottom(force){const m=$('msgs');if(!m)return;if(chatHold&&force!==true)return;const f=()=>{m.scrollTop=m.scrollHeight;};f();requestAnimationFrame(()=>{f();requestAnimationFrame(f);});setTimeout(f,60);setTimeout(f,300);}
function addMsg(html,force){const m=$('msgs');const near=force||!chatHold;const d=document.createElement('div');d.innerHTML=html;m.appendChild(d);while(m.children.length>100)m.firstChild.remove();if(near)chatBottom();}
window.addEventListener('resize',()=>chatBottom());
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* 시스템/게임 알림은 채팅창에 쌓지 않고 화면 위쪽에 잠깐 떴다 사라짐 (채팅창은 사람 대화만) */
function sys(t){let b=document.getElementById('toast');if(!b){b=document.createElement('div');b.id='toast';document.body.appendChild(b);}const d=document.createElement('div');d.textContent=t;b.appendChild(d);while(b.children.length>3)b.firstChild.remove();setTimeout(()=>d.remove(),2800);}
$('chatIn').addEventListener('focus',()=>{for(const k in keys)keys[k]=false;});
$('chatIn').addEventListener('keydown',e=>e.stopPropagation());
/* 모바일 채팅 입력 중: 먹기/마시기/점프/조이스틱 숨기고 채팅창 크게 */
$('chatIn').addEventListener('focus',()=>{clearTimeout(window._typT);document.body.classList.add('typing');const m=$('msgs');setTimeout(()=>{m.scrollTop=m.scrollHeight;},50);});
$('chatIn').addEventListener('blur',()=>{window._typT=setTimeout(()=>document.body.classList.remove('typing'),150);});
/* 모바일 세로: 채팅창을 열면 3D 화면을 위쪽 16:9로 줄이고, 채팅창은 그 바로 아래.
   한 번 16:9로 잡으면(폭이 그대로인 동안) 자판이 열려 화면 높이가 줄어 가로>세로가 되어도 절대 풀리지 않고,
   A-Frame이 창 크기대로 캔버스를 다시 늘려도 바로 16:9로 되돌림. */
(function(){
 const root=document.documentElement;
 const mobileQ=matchMedia('(max-width:700px), (pointer:coarse)');
 let stageW=0,stageHpx=0;
 function lock(){stageW=window.innerWidth||root.clientWidth;stageHpx=Math.round(stageW*9/16);root.style.setProperty('--chat-stage-h',stageHpx+'px');window.__stage={w:stageW,h:stageHpx};}
 window.__stageSize=()=>document.body.classList.contains('chatStage')&&stageW?{w:stageW,h:stageHpx}:null;
 function pin(){
  if(!document.body.classList.contains('chatStage')||!stageW)return;
  const sc=document.querySelector('a-scene');if(!sc||!sc.renderer||!sc.camera||!sc.canvas)return;
  const rd=sc.renderer,cv=sc.canvas,pr=rd.getPixelRatio?rd.getPixelRatio():1;
  if(cv.width!==Math.round(stageW*pr)||cv.height!==Math.round(stageHpx*pr))rd.setSize(stageW,stageHpx,false);
  const cam=sc.camera;if(cam&&cam.isPerspectiveCamera){const a=stageW/stageHpx;if(Math.abs(cam.aspect-a)>1e-4){cam.aspect=a;cam.updateProjectionMatrix();}}
 }
 window.__pinStage=pin;
 function update(){
  const hud=$('hud');
  const chatOn=hud.classList.contains('showChat')&&!hud.classList.contains('hidden');
  const was=document.body.classList.contains('chatStage');
  let on=false;
  if(chatOn&&mobileQ.matches&&!document.body.classList.contains('photoMode')){
   if(was&&stageW&&(window.innerWidth||0)===stageW)on=true; /* 이미 16:9 고정 중이고 폭이 그대로면(자판만 열고 닫는 중) 유지 */
   else on=innerHeight>=innerWidth && !matchMedia('(orientation:landscape) and (max-height:500px)').matches;
  }
  if(on&&(!was||(window.innerWidth||0)!==stageW))lock();
  document.body.classList.toggle('chatStage',on);
  if(on!==was){const sc=document.querySelector('a-scene');
   const fix=()=>{if(!document.body.classList.contains('chatStage')){try{sc&&sc.resize&&sc.resize();}catch(e){}}if(window.__fitFov)window.__fitFov();pin();};
   fix();setTimeout(fix,30);setTimeout(fix,450);}
  else if(on)pin();
 }
 lock();update();
 new MutationObserver(update).observe($('hud'),{attributes:true,attributeFilter:['class']});
 const burst=()=>{update();pin();requestAnimationFrame(pin);setTimeout(pin,120);setTimeout(pin,450);};
 addEventListener('resize',burst);addEventListener('orientationchange',()=>setTimeout(burst,350));
 if(window.visualViewport)visualViewport.addEventListener('resize',burst);
 const sc0=document.querySelector('a-scene');if(sc0)sc0.addEventListener('rendererresize',pin);
 setInterval(()=>{if(!document.hidden)update();},500);setInterval(()=>{if(!document.hidden)pin();},400);
})();

/* 모바일 채팅: 위쪽은 전체 화면 높이의 32%에 고정, 아래는 자판 바로 위.
   안드로이드(resizes-content)는 브라우저가 화면을 자판 위로 줄여 주므로 bottom:0.
   iOS 사파리처럼 화면은 그대로고 visualViewport만 줄어드는 경우에만 bottom을 올림. */
(function(){
 const iphone=/iPhone|iPod/i.test(navigator.userAgent)||
  (navigator.maxTouchPoints>1&&/Mac/i.test(navigator.platform||navigator.userAgent)&&Math.min(screen.width,screen.height)<500);
 if(iphone){
  const mobile=()=>matchMedia('(max-width:700px), (pointer:coarse)').matches;
  const root=document.documentElement,body=document.body;
  const probe=document.createElement('div');
  probe.setAttribute('aria-hidden','true');
  probe.style.cssText='position:fixed;inset:0;visibility:hidden;pointer-events:none;contain:strict;';
  body.appendChild(probe);
  let fullH=0,fullW=0,keyboard=false;
  const focused=()=>document.activeElement===$('chatIn');
  function sync(){
   if(!mobile()){
    for(const key of ['--kb-ios','--chat-shift','--ios-chat-limit-top'])root.style.removeProperty(key);
    body.classList.remove('kbPadOff','iosChatKeyboard','iosChatKeyboardTight');keyboard=false;fullH=fullW=0;return;
   }
   const layoutH=probe.getBoundingClientRect().height||root.clientHeight||window.innerHeight;
   const vv=window.visualViewport;
   const height=vv&&vv.height>0?vv.height:layoutH;
   const top=Math.max(0,Math.min(layoutH,vv&&Number.isFinite(vv.offsetTop)?vv.offsetTop:0));
   const bottom=Math.max(top,Math.min(layoutH,top+height));
   const visible=bottom-top,off=Math.max(0,layoutH-bottom);
   const w=window.innerWidth||root.clientWidth;
   const typing=focused()||body.classList.contains('typing');
   if(w!==fullW){fullW=w;fullH=0;}
   if(!fullH||layoutH>fullH||(!typing&&!keyboard&&layoutH>=fullH*.85))fullH=layoutH;
   const reduced=fullH-visible>70||off>70;
   keyboard=reduced&&(typing||keyboard);
   const active=typing||keyboard;
   root.style.setProperty('--full-h',Math.round(fullH)+'px');
   root.style.setProperty('--chat-top-px',Math.round(fullH*(fullW>fullH?.12:.32))+'px');
   root.style.setProperty('--kb-ios',Math.ceil(active||off>80?off:0)+'px');
   root.style.setProperty('--chat-shift',Math.round(active||off>80?top:0)+'px');
   // Allow enough room for both the header and composer even with a very tall keyboard.
   root.style.setProperty('--ios-chat-limit-top',Math.max(Math.ceil(top),Math.floor(bottom-132))+'px');
   body.classList.toggle('kbPadOff',keyboard);
   body.classList.toggle('iosChatKeyboard',active);
   body.classList.toggle('iosChatKeyboardTight',active&&visible<132);
  }
  let raf=0;
  function burst(){
   sync();if(raf)cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{raf=0;sync();});
  }
  function settle(){burst();for(const ms of [50,150,300,550])setTimeout(burst,ms);}
  sync();
  ['focus','blur'].forEach(ev=>$('chatIn').addEventListener(ev,settle));
  addEventListener('resize',burst);
  if(window.visualViewport){visualViewport.addEventListener('resize',burst);visualViewport.addEventListener('scroll',burst);}
  addEventListener('scroll',burst,{passive:true});
  addEventListener('pageshow',settle);
  addEventListener('orientationchange',()=>{fullH=0;fullW=0;keyboard=false;settle();});
 }else{
  const mobile=()=>matchMedia('(max-width:700px), (pointer:coarse)').matches;
  const root=document.documentElement;
  let fullH=0, fullW=0;
  const lockScroll=()=>{if(window.scrollX||window.scrollY)scrollTo(0,0);if(root.scrollTop)root.scrollTop=0;if(document.body.scrollTop)document.body.scrollTop=0;};
  const focused=()=>document.activeElement===$('chatIn');
  function setFull(h){
   fullH=h;
   root.style.setProperty('--full-h',h+'px');
   root.style.setProperty('--chat-top-px',Math.round(h*(fullW>h?0.12:0.32))+'px');
  }
  function measure(){
   const w=window.innerWidth||0;
   if(w!==fullW){fullW=w;fullH=0;}
   const h=Math.max(window.innerHeight||0, root.clientHeight||0);
   if(!fullH){setFull(h);return;}
   // 입력 중이거나 자판이 떠 있으면 기준 높이를 절대 줄이지 않음. 커질 때만 갱신
   if(h>fullH)setFull(h);
   else if(h<fullH && !focused() && !document.body.classList.contains('typing') && h>=fullH*0.85)setFull(h);
  }
  function sync(){
   measure();
   const chat=$('chat'); if(!chat)return;
   if(!mobile()){root.style.removeProperty('--kb-ios');root.style.removeProperty('--chat-shift');return;}
   const vv=window.visualViewport;
   let off=0, shift=0;
   if(vv){
    const layoutH=Math.max(window.innerHeight||0, root.clientHeight||0);
    const hidden=layoutH - vv.height - vv.offsetTop;
    if(hidden>80 && layoutH>=fullH-2) off=Math.round(hidden);
    // iOS가 보이는 화면을 아래로 밀었으면 그만큼 내려서 화면상 위치를 고정
    if(layoutH>=fullH-2 && vv.offsetTop>0) shift=Math.round(vv.offsetTop);
    if(focused()||document.body.classList.contains('typing'))lockScroll();
   }
   root.style.setProperty('--kb-ios', off+'px');
   root.style.setProperty('--chat-shift', shift+'px');
   const layoutNow=Math.max(window.innerHeight||0, root.clientHeight||0);
   document.body.classList.toggle('kbPadOff', off>0 || !!(fullH && layoutNow < fullH-80));
  }
  measure(); sync();
  ['focus','blur'].forEach(ev=>$('chatIn').addEventListener(ev,()=>{setTimeout(sync,50);setTimeout(sync,300);}));
  addEventListener('resize',sync);
  if(window.visualViewport){visualViewport.addEventListener('resize',sync);visualViewport.addEventListener('scroll',sync);}
  addEventListener('scroll',()=>{if(document.body.classList.contains('typing'))lockScroll();},{passive:true});
  addEventListener('orientationchange',()=>{fullH=0;fullW=0;setTimeout(sync,400);});
 }
 const cc=$('chatClose');
 if(cc){cc.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();const inp=$('chatIn');if(document.activeElement===inp)inp.blur();$('hud').classList.remove('showChat');document.body.classList.remove('typing');});
  ['pointerdown','touchstart','mousedown'].forEach(ev=>cc.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));}
})();

// Keep short taps visible without delaying or repeating the action.
function bindActionPress(id,code,run){
 const b=$(id);if(!b)return;
 const held=new Set();let timer,until=0;
 function down(key){
  clearTimeout(timer);held.add(key);until=performance.now()+140;b.classList.add('on');
 }
 function up(key){
  if(!held.delete(key)||held.size)return;
  timer=setTimeout(()=>b.classList.remove('on'),Math.max(0,until-performance.now()));
 }
 b.addEventListener('pointerdown',e=>{
  e.preventDefault();e.stopPropagation();down(e.pointerId);
  if(b.hasPointerCapture?.(e.pointerId)===false&&e.isTrusted)b.setPointerCapture(e.pointerId);
  run();
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>up(e.pointerId));
 b.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault();e.stopPropagation()},{passive:false});
 window.addEventListener('keydown',e=>{
  if(e.code===code&&!e.repeat&&!typing()&&joined&&b.getClientRects().length)down(code);
 });
 window.addEventListener('keyup',e=>{if(e.code===code)up(code)});
 window.addEventListener('blur',()=>{clearTimeout(timer);held.clear();b.classList.remove('on')});
}
bindActionPress('jumpBtn','Space',jump);
bindActionPress('flipBtn','KeyE',()=>window.SkiResort?.flip?.());
/* 채팅 입력칸: contenteditable (안드로이드 크롬 자동완성 바 방지) */
const CHAT_MAX=200;
function chatInText(){const el=$('chatIn');return (el.innerText||el.textContent||'').replace(/\u00a0/g,' ').replace(/[\r\n]+/g,' ');}
function chatInClean(){const el=$('chatIn');const txt=(el.textContent||'').trim();if(!txt||el.innerHTML==='<br>'||el.innerHTML==='<div><br></div>'){if(el.innerHTML!=='')el.innerHTML='';}}
function chatInSet(v){const el=$('chatIn');el.textContent=v||'';chatInClean();}
function chatInTrimLen(){const el=$('chatIn');const t=chatInText();if(t.length>CHAT_MAX){el.textContent=t.slice(0,CHAT_MAX);const r=document.createRange();r.selectNodeContents(el);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);}}
(()=>{const el=$('chatIn');let composing=false;
 el.addEventListener('compositionstart',()=>{composing=true;});
 el.addEventListener('compositionend',()=>{composing=false;setTimeout(()=>{chatInTrimLen();chatInClean();},0);});
 el.addEventListener('keydown',e=>{
  if(e.key==='Enter'){
   e.preventDefault();
   if(composing||e.isComposing||e.keyCode===229)return;
   $('chatForm').requestSubmit?$('chatForm').requestSubmit():$('chatForm').dispatchEvent(new Event('submit',{cancelable:true}));
  }
 });
 el.addEventListener('beforeinput',e=>{
  if(e.inputType==='insertParagraph'||e.inputType==='insertLineBreak'){e.preventDefault();return;}
  if(composing||e.isComposing)return;
  if(e.inputType&&e.inputType.startsWith('insert')&&e.data&&chatInText().length+e.data.length>CHAT_MAX){
   const sel=getSelection();const selected=sel&&el.contains(sel.anchorNode)?String(sel).length:0;
   if(chatInText().length-selected+e.data.length>CHAT_MAX)e.preventDefault();
  }
 });
 el.addEventListener('input',()=>{if(!composing)chatInTrimLen();chatInClean();});
 el.addEventListener('paste',e=>{
  e.preventDefault();
  let t=((e.clipboardData||window.clipboardData).getData('text/plain')||'').replace(/[\r\n]+/g,' ');
  const sel=getSelection();const selected=sel&&el.contains(sel.anchorNode)?String(sel).length:0;
  const room=CHAT_MAX-(chatInText().length-selected);
  t=t.slice(0,Math.max(0,room));
  if(!t)return;
  if(sel&&sel.rangeCount&&el.contains(sel.anchorNode)){const r=sel.getRangeAt(0);r.deleteContents();const n=document.createTextNode(t);r.insertNode(n);r.setStartAfter(n);r.collapse(true);sel.removeAllRanges();sel.addRange(r);}
  else el.appendChild(document.createTextNode(t));
  chatInClean();
 });
 el.addEventListener('blur',chatInClean);
})();
$('chatForm').onsubmit=e=>{e.preventDefault();const t=chatInText().trim().slice(0,CHAT_MAX);if(t)socket.emit(window.chatMode==='all'?'allChat':'chat',t);chatInSet('');
 // Train commands immediately hand keyboard/joystick control back to the player.
 // Normal chat keeps its focus for consecutive messages.
 if(ROLLER.isTrainJoinCall(t)){
  $('chatIn').blur();clearTimeout(window._typT);document.body.classList.remove('typing');
 }
};
socket.on('chatHistory',h=>{$('msgs').innerHTML='';if(!h||!h.length)return;const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');};for(const m of h)addMsg(`<span style="opacity:.55"><small style="color:#888">${hm(m.t)}</small> <b style="color:#ffd84a">${esc(m.nick)}</b>: ${esc(m.text)}</span>`);addMsg('<div style="text-align:center;color:#888;font-size:11px;opacity:.8">— 이전 채팅 —</div>');;chatBottom();});
socket.on('chat',m=>{if(m.sys){sys(m.text);return;}bubble(m.id,m.text);addMsg(`<b style="color:#ffd84a" data-kid="${esc(m.id||'')}" data-knick="${esc(m.nick)}">${esc(m.nick)}</b>: ${esc(m.text)}`);});
let npcSet=new Set(),onlineRows=[],allRows=[];
function addAllMsg(html){const m=$('allMsgs');if(!m)return;const d=document.createElement('div');d.innerHTML=html;m.appendChild(d);while(m.children.length>100)m.firstChild.remove();m.scrollTop=m.scrollHeight;}
socket.on('allChat',m=>{addAllMsg(`<b style="color:#7dd8ff">${esc(m.nick)}</b> <small style="color:#888">[${esc(m.loc||'')}]</small>: ${esc(m.text)}`);
 const p=rig.object3D.position,mySec=Racing.inside(p.x)?'race':p.x<-400?'ski':Coast.inside(p.x)?'sea':'night';
 if(m.section===mySec){bubble(m.id,m.text);addMsg(`<b style="color:#ffd84a">${esc(m.nick)}</b> <small style="color:#7dd8ff">[전체]</small>: ${esc(m.text)}`);}});
socket.on('allChatHistory',h=>{const m=$('allMsgs');if(!m)return;m.innerHTML='';for(const x of h||[])addAllMsg(`<span style="opacity:.55"><b style="color:#7dd8ff">${esc(x.nick)}</b> <small>[${esc(x.loc||'')}]</small>: ${esc(x.text)}</span>`);});
socket.on('allOnline',rows=>{if(Array.isArray(rows)){allRows=rows;paintOnline();}});
function chatRoster(){
 return onlineRows.map(([id,nick])=>({n:id===myId?(nick||'손님')+' (나)':nick,npc:!!adminToken&&npcSet.has(id),self:id===myId}))
  .sort((a,b)=>Number(b.self)-Number(a.self));
}
const paintOnline=()=>{
 const e=document.getElementById('onlineCnt');if(!e)return;
 if(window.chatMode==='all'){e.textContent='👥 '+allRows.length+'명';return;}
 const rows=chatRoster(),count=rows.filter(r=>r.npc).length;
 e.textContent='👥 '+rows.length+'명'+(count?' (NPC '+count+')':'');
};
socket.on('online',(n,rows)=>{if(Array.isArray(rows)){onlineRows=rows;paintOnline();}});
socket.on('disconnect',()=>{onlineRows=[];paintOnline();});
socket.on('npcIds',a=>{if(!adminToken)return;npcSet=new Set(Array.isArray(a)?a:[]);paintOnline();}); /* 관리자에게만 오는 NPC 목록 */
// ---------- 네트워크 ----------
socket.on('beachCars',Gwangalli.sync);
socket.on('beachSmoke',(id,venue='sea')=>{
 // This event also carries the nightclub alley action; the server validates the spot.
 if(id===myId){myDance=0;idleT=0;NightStreet.startSmoke(myAv,rig.object3D.position);}
 else if(others[id]){others[id].smokeVenue=venue;others[id].dance=0;}
});
socket.on('beachSmokeEnd',id=>{
 if(others[id])others[id].smokeVenue=null;
 (id===myId?myAv:others[id]?.el)?._h?.stopSmoke?.();
});
socket.on('init',d=>{myId=d.id;if(Coast.inside(rig.object3D.position.x))socket.emit('beachSync');clearOthers();for(const id in d.players)upsertOther({id,...d.players[id]});setMusic(d.music);if(joined){saveState();socket.emit('join',{...me,clientId:CID,last:lastState()},r=>{if(r&&!r.ok){joined=false;nickErr(r.error);}});}});
socket.on('rekey',({old,id})=>{if(id===myId){if(others[old])removeOther(old);return;}if(!others[old])return;others[id]=others[old];delete others[old];});
socket.on('disconnect',clearOthers);
socket.on('player',upsertOther);
socket.on('snapshot',ps=>{for(const id in others)if(!ps[id])removeOther(id);for(const id in ps)if(id!==myId)upsertOther({id,...ps[id]});});
socket.on('m',(a,samples)=>{
 const now=samples?performance.now():0;
 for(let i=0;i<a.length;i+=6){
  const o=others[a[i]];if(!o)continue;
  o.dance=a[i+5]||0;
  if(o.seat)continue;
  if(samples&&Number.isFinite(samples[i/3])){
   o.skating??=ROLLER.playback();
   o.skating.push(samples[i/3],now,a[i+1],a[i+2],a[i+3],a[i+4],samples[i/3+1],o.target,o.rot);
  }else o.skating=null;
  o.target.set(a[i+1],a[i+2],a[i+3]);o.rot=a[i+4];
 }
});
socket.on('move',m=>{const o=others[m&&m.id];if(o){o.dance=m.dance||0;if(!o.seat&&GLGuard.finite3(m.pos)){o.skating=null;o.target.set(...m.pos);o.rot=GLGuard.safeNum(m.rot,o.rot);}}});
socket.on('seatRejected',d=>{if(mySeat===d.seat)stand();sys(d.error);});
socket.on('seat',({id,seat})=>{const o=others[id];if(o){o.boatAction=null;applySeatPose(o,seat);}});
socket.on('boatAction',({id,kind})=>{
 const o=others[id];if(!o?.seat?.startsWith('FUN0-'))return;
 const now=performance.now();
 if(kind==='jump')o.boatAction={start:now,sitAt:now+1540};
 else o.boatAction={start:o.boatAction?.start??now-540,sitAt:now+1000};
});
function removeOther(id){const o=others[id];if(o){try{if(o.el._h){HUMANS.delete(o.el._h);o.el._h.dispose();}}catch(e){}o.el.remove();delete others[id];}}
function clearOthers(){for(const id in others)removeOther(id);}
socket.on('leave',removeOther);
socket.on('drink',({id,type})=>{if(id===myId)return;const el=others[id]&&others[id].el;if(el&&el._h)el._h.drink(type);setTimeout(()=>sfxNear('ka',id),2000);});
const GLASS_EL={};let GLASSES={},TABLE_ITEMS={};const TABLE_EL={};
const ITEM_NAME={soju:'🍶 소주',beer:'🍺 맥주',dakbal:'🌶️ 닭발',kkom:'🐍 꼼장어',fish:'🐟 생선구이',squid:'🍢 어묵탕',chicken:'🍗 통닭',hoe:'🍣 모듬회',fruit:'🍉 과일안주',ramen:'🍜 컵라면',tteokbokki:'🍡 떡볶이',cola:'🥤 콜라',cider:'🍾 사이다',coffee:'☕ 커피'};
const ITEM_SHORT={soju:'소주',beer:'맥주',dakbal:'닭발',kkom:'꼼장어',fish:'생선구이',squid:'어묵탕',chicken:'통닭',hoe:'모듬회',fruit:'과일',ramen:'컵라면',tteokbokki:'떡볶이',cola:'콜라',cider:'사이다',coffee:'커피'};
/* 버튼 아이콘: 이모지로 구분 안 되는 음식은 작은 SVG로 그림 */
const _ic=b=>'<svg class="itemIcon" viewBox="0 0 24 24" aria-hidden="true">'+b+'</svg>';
const ITEM_ICON={
ramen:_ic('<path d="M5 9h14l-1.6 10.2a2 2 0 0 1-2 1.8H8.6a2 2 0 0 1-2-1.8z" fill="#f6efe2"/><path d="M5.7 13h12.6l-.7 4.4H6.4z" fill="#c8281a"/><ellipse cx="12" cy="9" rx="7" ry="1.8" fill="#d8541e"/><path d="M7.5 8.6c1.5-1.6 3 1.2 4.5-.4s3 1.2 4.5-.4" stroke="#f7cf6a" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M15 7.5 20 2.5M17 8l4.5-4" stroke="#d8b878" stroke-width="1.5" stroke-linecap="round"/>'),
cider:_ic('<path d="M10 2.5h4V5l1.2 2.2c.5.9.8 1.9.8 3v9.3a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9.3c0-1.1.3-2.1.8-3L10 5z" fill="#dff6ea" opacity=".92"/><rect x="9.7" y="1.8" width="4.6" height="2.2" rx=".6" fill="#1d9c68"/><path d="M8 12.5h8V18H8z" fill="#12a05e"/><path d="M8 14.6h8v1.6H8z" fill="#fff"/><circle cx="12" cy="15.4" r="1.5" fill="#f7e14a"/><circle cx="10.2" cy="9.5" r=".9" fill="#fff"/><circle cx="13.6" cy="8" r=".7" fill="#fff"/><circle cx="12.4" cy="20" r=".8" fill="#fff"/>'),
cola:_ic('<path d="M7 4h10l-.7 16.2a1.8 1.8 0 0 1-1.8 1.8h-5a1.8 1.8 0 0 1-1.8-1.8z" fill="#c8102e"/><ellipse cx="12" cy="4" rx="5" ry="1.4" fill="#d8d8d8"/><path d="M6.6 12c2.4-2.2 4.8 1.6 7.2-.4 1.2-1 2.4-.8 3.6.2l-.3 3.4c-1.2-1-2.4-1.2-3.6-.2-2.2 1.9-4.4-1.4-6.6.4z" fill="#fff"/>'),
tteokbokki:_ic('<ellipse cx="12" cy="16.5" rx="10" ry="4.6" fill="#f6f2ea"/><ellipse cx="12" cy="15.6" rx="8.6" ry="3.8" fill="#b01a0a"/><g fill="#f07038"><rect x="4.6" y="11.6" width="7" height="3.2" rx="1.6" transform="rotate(-14 8 13)"/><rect x="12" y="10.8" width="7" height="3.2" rx="1.6" transform="rotate(10 15.5 12.4)"/><rect x="8.4" y="14" width="7" height="3.2" rx="1.6" transform="rotate(-4 12 15.6)"/></g><rect x="13.4" y="13.8" width="4.6" height="3" rx=".8" fill="#e0aa6a" transform="rotate(18 15.7 15.3)"/><circle cx="7" cy="14.8" r=".8" fill="#2e9a2e"/><circle cx="16.8" cy="12.2" r=".8" fill="#2e9a2e"/><circle cx="11" cy="12" r=".7" fill="#fff7dc"/>'),
hoe:_ic('<ellipse cx="12" cy="16.8" rx="10.4" ry="4.8" fill="#22303a"/><ellipse cx="12" cy="15.9" rx="9" ry="4" fill="#57b34a"/><g><rect x="3.8" y="11" width="6.4" height="3.4" rx="1.4" fill="#f6f0e4" transform="rotate(-18 7 12.7)"/><rect x="8.8" y="9.8" width="6.4" height="3.4" rx="1.4" fill="#f47a50" transform="rotate(-4 12 11.5)"/><rect x="13.8" y="11" width="6.4" height="3.4" rx="1.4" fill="#b01e2e" transform="rotate(14 17 12.7)"/></g><path d="M11 10.2l.8 3M13.4 10.4l.8 3" stroke="#ffe8dc" stroke-width="1.1"/><circle cx="18.6" cy="16.4" r="1.7" fill="#7ab83a"/><path d="M4.6 16.8a2.6 2.6 0 0 1 3.4-2.2l-.6 2.6z" fill="#f7e14a"/>'),
fish:_ic('<ellipse cx="12" cy="17.6" rx="10.4" ry="3.9" fill="#f2f0ea"/><path d="M3.5 13.5 1.6 9.8l4.6 1.2zM3.5 13.5l-1.9 3.7 4.6-1.2z" fill="#7a4a1c"/><path d="M4.8 13.5c2.8-3.6 7.4-5 11.4-3.8 2.6.8 4.6 2.2 5.8 3.8-1.2 1.6-3.2 3-5.8 3.8-4 1.2-8.6-.2-11.4-3.8z" fill="#b5762e"/><path d="M8 10.6l1.8 5.8M11.6 9.9l1.8 7M15.2 10.4l1.6 6" stroke="#4a2a0e" stroke-width="1.3" stroke-linecap="round"/><circle cx="19" cy="12.4" r="1.1" fill="#14100c"/><path d="M17.2 17.8a2.8 2.8 0 0 0 3.6-2.4l-3.4.4z" fill="#f7e14a"/>'),
dakbal:_ic('<ellipse cx="12" cy="16.8" rx="10" ry="4.6" fill="#f6f2ea"/><ellipse cx="12" cy="15.9" rx="8.6" ry="3.8" fill="#9e1408"/><g fill="#d03418"><circle cx="8" cy="13.4" r="2.5"/><circle cx="13.4" cy="12.4" r="2.7"/><circle cx="16.8" cy="14.6" r="2.3"/></g><g stroke="#d03418" stroke-width="1.7" stroke-linecap="round"><path d="M6.4 11.8 5 9.6M8.2 11.2 7.8 8.6M9.8 11.8l1-2.4M12 10.4l-.6-2.8M14 10.2l.8-2.7M15.6 11l2-2"/></g><circle cx="10.6" cy="14.8" r=".7" fill="#fff7dc"/><circle cx="15" cy="15.8" r=".7" fill="#2e9a2e"/>'),
squid:_ic('<path d="M4 11h16l-1.2 8.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z" fill="#3a3d44"/><ellipse cx="12" cy="11" rx="8" ry="1.9" fill="#c9a15a"/><g stroke="#d8b878" stroke-width="1.4" stroke-linecap="round"><path d="M7.5 10.5 5.5 3M12 10.5V2.5M16.5 10.5l2-7.5"/></g><g fill="#e8c27a"><rect x="4.4" y="4.6" width="3.6" height="2.6" rx=".7" transform="rotate(-14 6.2 5.9)"/><rect x="10.2" y="4" width="3.6" height="2.6" rx=".7"/><rect x="16" y="4.6" width="3.6" height="2.6" rx=".7" transform="rotate(14 17.8 5.9)"/></g><circle cx="9" cy="10.8" r=".8" fill="#2e9a2e"/><circle cx="15" cy="10.6" r=".8" fill="#2e9a2e"/>'),
soju:_ic('<path d="M10 3h4v2.4l1.4 2.4c.4.7.6 1.5.6 2.4v9.8a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9.8c0-.9.2-1.7.6-2.4L10 5.4z" fill="#2e9a4a"/><rect x="9.7" y="1.8" width="4.6" height="2.4" rx=".6" fill="#1a6a34"/><path d="M8 12h8v6.4H8z" fill="#f4f8ff"/><path d="M8 13.4h8v1.8H8z" fill="#2a7ad8"/><circle cx="12" cy="16.8" r="1.1" fill="#2e9a4a"/>'),
beer:_ic('<path d="M5 7h12v11.4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#f2b632"/><path d="M17 9.5h1.6a2.9 2.9 0 0 1 0 5.8H17" fill="none" stroke="#e8a81e" stroke-width="2"/><circle cx="7.5" cy="6" r="2.3" fill="#fffdf2"/><circle cx="11" cy="5" r="2.7" fill="#fffdf2"/><circle cx="14.8" cy="6" r="2.3" fill="#fffdf2"/><path d="M8.4 10.5v7M12 10.5v7" stroke="#d8941e" stroke-width="1.6" stroke-linecap="round"/>'),
kkom:_ic('<ellipse cx="12" cy="16.8" rx="10" ry="4.6" fill="#2a2a2a"/><g fill="none" stroke-linecap="round"><path d="M5.5 14.5c2.4-2.6 5.4 1.4 8-.8" stroke="#a2401a" stroke-width="2.6"/><path d="M10.5 16.8c2.6-2.4 5.2 1 7.8-.8" stroke="#8a3014" stroke-width="2.6"/><path d="M6.8 17.4c2-1.8 4.2.8 6.4-.6" stroke="#c05a28" stroke-width="2.2"/></g><circle cx="8" cy="13" r=".8" fill="#2e9a2e"/><circle cx="15.5" cy="14.6" r=".8" fill="#d01818"/><circle cx="12" cy="16.4" r=".7" fill="#fff7dc"/>'),
chicken:_ic('<ellipse cx="12" cy="17.8" rx="9.6" ry="3.6" fill="#8a5a2a"/><path d="M5.4 15.6c-.6-4.4 2.6-8 6.6-8s7.2 3.6 6.6 8c-.4 2.8-3.2 4.4-6.6 4.4s-6.2-1.6-6.6-4.4z" fill="#c8801e"/><path d="M8 11c1.2-1.6 3.4-2.4 5.4-1.8" stroke="#e8a83e" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M17.8 9.4l2.6-2.8M6.2 9.4 3.6 6.6" stroke="#f0e0c0" stroke-width="2" stroke-linecap="round"/><circle cx="20.8" cy="6" r="1.5" fill="#f6ecd8"/><circle cx="3.2" cy="6" r="1.5" fill="#f6ecd8"/>'),
fruit:_ic('<path d="M3.5 10.5a9.4 9.4 0 0 0 17 0z" fill="#e8322a"/><path d="M3.5 10.5a9.4 9.4 0 0 0 17 0l-1.7-.2a7.8 7.8 0 0 1-13.6 0z" fill="#3a8a2a"/><g fill="#3a1a1a"><circle cx="8.4" cy="13.6" r=".7"/><circle cx="12" cy="15" r=".7"/><circle cx="15.6" cy="13.6" r=".7"/></g><circle cx="18.6" cy="6.4" r="3" fill="#ff8a1a"/><path d="M18.6 3.6c.4-1 1.4-1.6 2.4-1.4-.2 1-1 1.8-2.4 1.4z" fill="#3a8a2a"/><circle cx="5.6" cy="6.8" r="2.2" fill="#9a2a7a"/><circle cx="8.6" cy="5.4" r="2" fill="#b03a8a"/>'),
whiskey:_ic('<path d="M5.5 7h13l-1.4 13.2a1.8 1.8 0 0 1-1.8 1.6H8.7a1.8 1.8 0 0 1-1.8-1.6z" fill="#eaf4ff" opacity=".55"/><path d="M6.4 13h11.2l-.8 7.2a1.6 1.6 0 0 1-1.6 1.4H8.8a1.6 1.6 0 0 1-1.6-1.4z" fill="#d8841c"/><rect x="9.4" y="10.4" width="5" height="4.6" rx="1" fill="#eaf8ff" opacity=".9" transform="rotate(14 11.9 12.7)"/>'),
cocktail:_ic('<path d="M3.5 5h17L12 14.5z" fill="#ff4fa0"/><path d="M3.5 5h17l-1.8 2H5.3z" fill="#ff8ac0"/><path d="M12 14.5V20M7.5 21.4h9" stroke="#cfe4f4" stroke-width="1.8" stroke-linecap="round"/><path d="M15.5 8.5 19 3" stroke="#d8b878" stroke-width="1.4" stroke-linecap="round"/><circle cx="18.4" cy="4.2" r="1.9" fill="#7ab83a"/><circle cx="18.4" cy="4.2" r=".7" fill="#d01818"/>')
};
const itemBtnHtml=(k,t)=>(ITEM_ICON[k]||'')+esc(t);
function myTable(){const w=/^SNOWCAFE-(\d)-/.exec(mySeat||'');if(w)return 'S'+(+w[1]+1);const m=/^([YTRB]\d)-/.exec(mySeat||'');return m?m[1]:null;}
function isBarSeat(){return !!mySeat&&mySeat.startsWith('BAR-');}
function canDrink(type){if(!mySeat)return false;if(isBarSeat())return GLASSES[mySeat]===type;if(type==='whiskey'||type==='cocktail')return false;const t=myTable();if(t)return (TABLE_ITEMS[t]||[]).includes(type);return false;}
// "캬~" 효과음 (Web Audio 합성, 내 화면에서만)
/* 효과음: 술 마시면 '캬~', 안주 먹으면 'Yum yum~'. 음소거면 전부 끔, 볼륨 슬라이더는 음악만 */
const SFX={ka:'/sfx/ka.mp3',yum:'/sfx/yum.mp3'},SFXA={};for(const k in SFX){SFXA[k]=new Audio(SFX[k]);SFXA[k].preload='auto';}
function sfx(k,g=1){if(muted||!SFXA[k]||g<=0)return;try{const a=SFXA[k].cloneNode();a.volume=Math.min(1,(window.OUTSIDE?.7:1)*(k==='ka'?.8:1)*g); /* 캐 20% 줄임 */const pr=a.play();pr&&pr.catch(()=>{});}catch(e){}}
function kya(){sfx('ka');}function chew(){sfx('yum');}
/* 다른 사람 먹고 마시는 소리: 가까이(7m 안)만 들리고 멀수록 작게 */
function sfxNear(k,id){const el=others[id]&&others[id].el;if(!el)return;const p=rig.object3D.position,q=el.object3D.position,d=Math.hypot(p.x-q.x,p.z-q.z);if(d>7)return;sfx(k,Math.pow(1-d/7,1.5)*.9);}
window.kya=kya;window.chew=chew;window.sfx=sfx;
function drink(type){if(!canDrink(type))return;const n=Date.now();if(n-(window._lastDrink||0)<2000)return;window._lastDrink=n;const m=$('myAvatar');if(m._h)m._h.drink(type);socket.emit('drink',type);setTimeout(kya,2000);}
function eat(k){const t=myTable();if(!t||!(TABLE_ITEMS[t]||[]).includes(k))return;const n=Date.now();if(n-(window._lastEat||0)<2000)return;window._lastEat=n;const m=$('myAvatar');if(m._h)m._h.drink(k==='ramen'?'ramen':'eat');socket.emit('eat',k);setTimeout(chew,600);}
window.eat=eat;
socket.on('eat',({id,kind})=>{if(id===myId)return;const el=others[id]&&others[id].el;if(el&&el._h)el._h.drink(kind==='ramen'?'ramen':'eat');setTimeout(()=>sfxNear('yum',id),600);});
function inBarZone(){const B=window.BAR_ZONE,p=rig.object3D.position;return !mySeat&&B&&p.x>=B.x0&&p.x<=B.x1&&p.z>=B.z0&&p.z<=B.z1;}
const near=(o,r)=>{const p=rig.object3D.position;return o&&!mySeat&&Math.hypot(p.x-o.x,p.z-o.z)<r;};
function nearTable(){const p=rig.object3D.position;let best=null,bd=1e9;for(const k in (window.POCHA_TABLES||{})){const [x,z,,r]=POCHA_TABLES[k],d=Math.hypot(p.x-x,p.z-z);if(d<(r||1.7)&&d<bd){bd=d;best=k;}}return best;}
socket.on('glasses',g=>{GLASSES=g||{};for(const k in GLASS_EL)if(GLASSES[k]!==GLASS_EL[k].kind){disposeObj(GLASS_EL[k]);delete GLASS_EL[k];}
 for(const k in GLASSES)if(!GLASS_EL[k]){const s=SEATS.find(q=>q.id===k);if(!s)continue;const g3=shareProp((GLASSES[k]==='cocktail'?cocktailGlass:rockGlass)(new THREE.Group()));g3.kind=GLASSES[k];g3.position.set(9.68,1.3,s.z);g3.scale.setScalar(1.6);scene.object3D.add(g3);GLASS_EL[k]=g3;}refreshAct(true);});
const SLOT=[[-.22,-.22],[.22,-.22],[-.22,.22],[.22,.22],[0,-.28],[0,.28],[-.28,0],[.28,0]];
let TABLE_USES={};socket.on('tableUses',u=>{TABLE_USES=u||{};});
function usesTxt(k){const t=myTable();const it=TABLE_ITEMS[t]||[],i=it.indexOf(k);const n=i<0?0:((TABLE_USES[t]||[])[i]||6);return n;}
/* 포차 테이블 음식: 예전엔 누가 한 입 먹을 때마다(NPC 는 몇 초마다) 모든 테이블 음식을 새로 만들고 옛것은 그래픽 메모리에 남겨 둠 → 휴대폰 그래픽이 끊기던 주원인.
   이제는 바뀐 테이블만 다시 만들고, 치운 것은 반납 */
const TABLE_SIG={};
socket.on('table',t=>{TABLE_ITEMS=t||{};for(const k in TABLE_ITEMS){const sig=JSON.stringify(TABLE_ITEMS[k]);if(TABLE_EL[k]&&TABLE_SIG[k]===sig)continue;TABLE_SIG[k]=sig;if(TABLE_EL[k]){disposeObj(TABLE_EL[k]);delete TABLE_EL[k];}const g=new THREE.Group(),c=(window.POCHA_TABLES||{})[k];if(!c)continue;g.position.set(c[0],c[2]||.7,c[1]);
 TABLE_ITEMS[k].forEach((it,i)=>{if(!it||!SLOT[i])return;const m=makeItem(it);m.position.set(SLOT[i][0],0,SLOT[i][1]);g.add(m);});scene.object3D.add(g);TABLE_EL[k]=g;}refreshAct(true);});
socket.on('carry',({id,kind})=>{if(id===myId){myCarry=kind;const m=$('myAvatar');if(m._h)m._h.carry(kind);refreshAct(true);return;}const el=others[id]&&others[id].el;if(el&&el._h)el._h.carry(kind);});
let myCarry=null;
socket.on('pour',({id,kind})=>{const el=others[id]&&others[id].el;if(el&&el._h)el._h.drink('pour');});
function serve(kind){if(!inBarZone())return;const n=Date.now();if(n-(window._lastServe||0)<3000)return;window._lastServe=n;const m=$('myAvatar');if(m._h)m._h.drink('pour');
 const p=rig.object3D.position;socket.emit('serve',{x:p.x,z:p.z,kind});}
window.serve=serve;window.drink=drink;
function nearestDart(){return (window.DARTS||[]).reduce((best,d,i)=>near(d,1.2)&&(best<0||Math.abs(d.z-rig.object3D.position.z)<Math.abs(window.DARTS[best].z-rig.object3D.position.z))?i:best,-1);}
function nearestArcadeMachine(){const p=rig.object3D.position;return ARCADE.at(p.x).machines.filter(m=>Math.hypot(m.spot.x-p.x,m.spot.z-p.z)<2.1).sort((a,b)=>Math.hypot(a.spot.x-p.x,a.spot.z-p.z)-Math.hypot(b.spot.x-p.x,b.spot.z-p.z))[0];}
function actions(){const A=[];
 if(Racing.inside(rig.object3D.position.x))return Racing.actions(rig.object3D.position);
 if(rig.object3D.position.x < -400){const a=SkiResort.actions(rig.object3D.position);if(mySeat?.startsWith('SNOWCAB-'))a.push(['🏁 N타워로',()=>Racing.enter(0),'race-taxi']);return a;}
 if(boatAction)return [['내리기',()=>{if(boatAction){boatAction.exit=1;boatAction.v=3;}},'getoff']];
 if(mySeat?.startsWith('CAB-'))return [['🌃 나이트클럽으로',()=>taxiTrip(false),'night'],['⛷ 스키장으로',()=>SkiResort.enter(),'ski'],['🏁 N타워로',()=>Racing.enter(0),'race-taxi'],['🏠 집으로',goHome,'home']];
 if(mySeat?.startsWith('BED-'))return [['일어나기',stand,'stand']];
 if(mySeat?.startsWith('FUN2-'))return [['📢 경적',horn,'horn'],['내리기',stand,'getoff']];
 if(mySeat?.startsWith('FUN'))return [['내리기',stand,'getoff']];
 const extra=window.ResortLife?.actions();if(extra)return extra;
 if(Coast.inside(rig.object3D.position.x)&&!window.IN_ARCADE&&!mySeat){
  const pos=rig.object3D.position;
  const cab=NightSeats.taxi(pos,Coast.taxi,'CAB','cab');if(cab)A.push(cab);
  {const smoking=!!$('myAvatar')._h?.smoking;
   if(Coast.nearAshtray(pos.x,pos.y,pos.z)||smoking)
    A.push([smoking?'담배 끄기':'담배 피기',()=>socket.emit(smoking?'beachSmokeStop':'beachSmoke'),'smoke',0,null,smoking]);}
  const [bx,bz]=Coast.booths[0];
  if(near({x:bx,z:bz},2.35)||(window.BEACH_ALBA&&near(window.BEACH_ALBA,2)))
   A.push(['💝 후원하기',()=>window.open('https://toon.at/donate/errdaydrip','_blank','noopener'),'donate']);
  if(myCarry&&nearTable())A.push(['🍽 놓기',()=>socket.emit('place'),'place']);
  for(const [k,src] of Object.entries(Coast.pickups))if(near(src,src.r-.16))
   A.push([ITEM_SHORT[k]+(src===Coast.fridge?' 꺼내기':''),()=>socket.emit('pickup',k),'p-'+k,0,k]);
  Coast.rides.forEach((r,i)=>{
   if(near({x:r.x,z:r.gate},3.7)||near(r,5.6))A.push([r.name+' 타기',()=>Gwangalli.board('FUN'+i+'-'),'ride'+i]);
  });
  return A;
 }
 if(window.IN_ARCADE){if(window.ARCADE_PLAYING)return A;const m=nearestArcadeMachine();if(m)if(ARCADE.GAMES[m.game].maintenance)A.push(['🔧 '+ARCADE.GAMES[m.game].name+' · 점검중',()=>window.openArcadeGame(m.id),'arcade-play']);else A.push(['🎮 '+ARCADE.GAMES[m.game].name+' 플레이',()=>window.openArcadeGame(m.id),'arcade-play']);return A;}
 if(window.IN_ROLLER&&window.ROLLER_ALBA&&near(window.ROLLER_ALBA,2))A.push(['💝 후원하기',()=>window.open('https://toon.at/donate/errdaydrip','_blank','noopener'),'donate']);
 if(window.IN_ROLLER&&!mySeat){
  if(near(ROLLER.CHANGE,2.2))A.push(['🛼 롤러 교체',()=>openRollerSelection(),'roller-style']);
  return A;
 }
if(mySeat&&mySeat.startsWith('TAXI')){A.push(['🌊 바닷가로',()=>taxiTrip(true),'sea'],['⛷ 스키장으로',()=>SkiResort.enter(),'ski'],['🏁 N타워로',()=>Racing.enter(0),'race-taxi'],['🏠 집으로',()=>goHome(),'home']);return A;}if(mySeat){if(mySeat.match(/^B\d-/)&&!Coast.inside(rig.object3D.position.x))A.push(['일어나기',stand,'stand']);if(isBarSeat()){if(GLASSES[mySeat])A.push([GLASSES[mySeat]==='cocktail'?'칵테일':'위스키',()=>drink(GLASSES[mySeat]),'d-'+GLASSES[mySeat],0,GLASSES[mySeat]]);}
  else{for(const k of ['soju','beer','cola','cider'])if(canDrink(k))A.push([ITEM_SHORT[k],()=>drink(k),'d-'+k,usesTxt(k),k]);const t=myTable();if(t&&myCarry)A.push(['🍽 놓기',()=>socket.emit('place'),'place']);if(t)for(const k of ['dakbal','kkom','fish','squid','chicken','hoe','fruit','ramen','tteokbokki'])if((TABLE_ITEMS[t]||[]).includes(k))A.push([ITEM_SHORT[k],()=>eat(k),'e-'+k,usesTxt(k),k]);if(t&&['Y','R','B'].includes(t[0])){if(ORDER_NOTE)A.push([ORDER_NOTE,null,'lbl']);A.push(['🛎 주문',()=>openOrder(),'order']);}}
  return A;}
 {const p=rig.object3D.position,smoking=!!myAv._h?.smoking;
  if(NightStreet.alley.near(p.x,p.y,p.z)||smoking)
   A.push([smoking?'담배 끄기':'담배 피기',()=>socket.emit(smoking?'beachSmokeStop':'beachSmoke'),'smoke',0,null,smoking]);
 }
 if(inBarZone()){A.push(['위스키',()=>serve('whiskey'),'s-whiskey',0,'whiskey'],['칵테일',()=>serve('cocktail'),'s-cocktail',0,'cocktail']);return A;}
 if(!mySeat&&((window.WAITERS||[]).some(w=>w.near)||(window.ALBA&&near(window.ALBA,2))))A.push(['💝 후원하기',()=>window.open('https://toon.at/donate/errdaydrip','_blank','noopener'),'donate']);
 const nt=nearTable();if(myCarry&&nt)A.push(['🍽 놓기',()=>socket.emit('place'),'place']);
 {const DB=nearestDart();if(DB>=0)A.push(['🎯 다트게임',()=>window.dartAim(nearestDart()),'dart']);}
 {const cab=NightSeats.taxi(rig.object3D.position,window.TAXI,'TAXI','taxi');if(cab)A.push(cab);}
 if(window.POOLT&&!mySeat){const pp=rig.object3D.position;let bi=-1,bd=2.6;POOLT.forEach((q,i)=>{const d=Math.hypot(q.x-pp.x,q.z-pp.z);if(d<bd){bd=d;bi=i;}});if(bi>=0)A.push([POOLT[bi].kind==='carom'?'🔴 4구 치기':'🎱 포켓볼 치기',()=>poolOpen(bi),'pool']);}
 if(near(window.FRIDGE,1.6))for(const k of ['soju','beer'])A.push([ITEM_SHORT[k]+' 꺼내기',()=>socket.emit('pickup',k),'p-'+k,0,k]);
 if(near(window.COOK,2.2))for(const k of ['dakbal','kkom','fish','squid'])A.push([ITEM_SHORT[k],()=>socket.emit('pickup',k),'p-'+k,0,k]);
 if(near({x:-11.6,z:20.5},2.2))A.push([ITEM_SHORT.chicken,()=>socket.emit('pickup','chicken'),'p-chicken',0,'chicken']);if(near({x:-11.6,z:15},2.2))A.push([ITEM_SHORT.hoe,()=>socket.emit('pickup','hoe'),'p-hoe',0,'hoe']);
 if(myCarry&&!A.length)A.push(['들고 있음: '+ITEM_NAME[myCarry],null,'lbl']);
 return A;}
// PC E키: 지금 E로 실행되는 동작 하나. {id: 버튼 data-act, run}
function eKeyAction(){
 if(!joined)return null;
 const p=rig.object3D.position;
 if(Racing.inside(p.x)){if(mySeat)return {id:"stand",run:stand,stand:true};const a=Racing.actions(p).find(a=>/^(race-sit|race-board|race-off|taxi|race-rent)$/.test(a[2]));return a?{id:a[2],run:a[1]}:null;}
 if(Coast.inside(p.x)){const fire=actions().find(a=>a[2]==='fire-use'&&a[1]);if(fire)return {id:'fire-use',run:fire[1]};}
 if(p.x < -400){
  if(mySeat)return {id:'stand',run:SkiResort.up,stand:true};
  if(SkiResort.descending)return {id:'flip',run:()=>SkiResort.flip()};
  const a=actions()[0];if(a&&a[1])return {id:a[2],run:a[1]};
  return SkiResort.seatKey(p);
 }
 if(window.IN_ARCADE){if(window.ARCADE_PLAYING)return null;const m=nearestArcadeMachine();return m?{id:'arcade-play',run:()=>window.openArcadeGame(m.id)}:null;}
 if(!mySeat&&nearestDart()>=0)return {id:'dart',run:()=>window.dartAim(nearestDart())};
 if(mySeat)return {id:'getoff',run:stand,stand:true};
 const A=actions(),smoke=A.find(a=>a[2]==='smoke'&&a[1]);
 if(smoke)return {id:'smoke',run:smoke[1]};
 // 바이킹·디스코팡팡·택시: 버튼이 보이는 곳에서 E로 탑승
 const rides=A.filter(a=>/^ride[01]$/.test(a[2])&&a[1]);
 if(rides.length){rides.sort((a,b)=>Math.hypot(p.x-Coast.rides[+a[2].slice(4)].x,p.z-Coast.rides[+a[2].slice(4)].z)-Math.hypot(p.x-Coast.rides[+b[2].slice(4)].x,p.z-Coast.rides[+b[2].slice(4)].z));return {id:rides[0][2],run:rides[0][1]};}
 const cab=A.find(a=>(a[2]==='cab'||a[2]==='taxi')&&a[1]);
 if(cab)return {id:cab[2],run:cab[1]};
 const s=nearestSeat(NightSeats.keyRadius);return s?{id:null,run:()=>sit(s)}:null;
}
function runEKey(){const a=eKeyAction();if(a)a.run();}
function markEKey(){
 const a=eKeyAction(),bar=$('actBar');let done=false;
 for(const b of bar.querySelectorAll('button')){
  const on=!!a&&!done&&b._eOk&&(a.stand?b.dataset.act==='getoff'||b.dataset.act==='stand':b.dataset.act===a.id);
  b.classList.toggle('eKey',on);if(on)done=true;
 }
}
let actKey='';function refreshAct(force){const A=actions().sort((a,b)=>(a[2]==='place')-(b[2]==='place')),k=A.map(a=>a[2]+a[0]+(a[3]||'')+(a[5]??'')).join('|')+myCarry;if(!force&&k===actKey){markEKey();return}actKey=k;const bar=$('actBar');bar.innerHTML='';bar.classList.toggle('hidden',!A.length);bar.classList.toggle('taxiDest',/^(TAXI-|CAB-|SNOWCAB-|PASSCAB[0-3]-)/.test(mySeat||''));bar.classList.toggle('bumperRide',!!mySeat?.startsWith('FUN2-'));
 for(const [t,f,id,n,ic,selected] of A){const b=document.createElement(f?'button':'span');if(ic)b.innerHTML=itemBtnHtml(ic,t);else if(id==='horn')b.innerHTML='<span class="hornIco">📢</span><small>경적</small>';else b.textContent=t;if(n){const c=n>=4?'#3ee05a':n>=2?'#ffd23a':'#ff3b3b';b.classList.add('uses');b.style.background=`linear-gradient(rgba(30,10,40,.9),rgba(30,10,40,.9)) padding-box,conic-gradient(${c} 0 ${n*100/6}%,#3a3a3a 0) border-box`;b.title=n+'/6';}b.dataset.act=id;if(/^(donate|arcade-play|dart|pool|taxi|cab|ride[0-9]+|ski-taxi)$/.test(id)||t.includes('택시 타기'))b.classList.add('mainAction');if(f){if(id==='horn'||id==='fire-use')b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f();});else b.addEventListener('click',e=>{e.stopPropagation();f();});}else b.className='lbl';bar.appendChild(b);b._eOk=!!f;if(typeof selected==='boolean')b.setAttribute('aria-pressed',String(selected));}
 // 단일 상황 버튼·스키 대여소 스키/스노보드는 우측 제일 하단(달리기 밑)으로. 반납은 점프 위 유지
 {const kids=[...bar.children],seated=document.body.classList.contains('seated'),special=bar.classList.contains('taxiDest')||bar.classList.contains('bumperRide');
  let rental=false;
  if(!seated&&!special){rental=kids.some(b=>/^ski-(ski|board)$/.test(b.dataset.act));
   if(rental)kids.forEach(b=>{if(/^ski-(ski|board)$/.test(b.dataset.act))b.classList.add('dockLow');});
   else if(kids.length===1)kids[0].classList.add('dockLow');}
  const low=b=>b.classList.contains('dockLow')||b.classList.contains('mainAction');
  if(kids.some(low)&&(rental||kids.some(b=>!low(b)))){const g=document.createElement('div');g.className='dockLowGroup';kids.filter(low).forEach(b=>g.appendChild(b));bar.appendChild(g);}}
 markEKey();
}
setInterval(()=>{if(!document.hidden)refreshAct();},200);
// ---------- 공유 음악 (MP3 업로드 + 유튜브) ----------
let music={playlist:[],index:-1,playing:false},offset=0,userGesture=false;const audio=$('audio');
let muted=localStorage.getItem('muted')==='1',volume=Math.max(0,Math.min(100,Number(localStorage.getItem('vol')??80)||0));$('vol').value=volume;
let yt=null,ytReady=false,ytVid=null;
window.onYouTubeIframeAPIReady=()=>{
 yt=new YT.Player('yt',{width:200,height:200,playerVars:{autoplay:0,cc_load_policy:0,cc_lang_pref:'ko',hl:'ko',controls:0,disablekb:1,playsinline:1,rel:0,origin:location.origin,widget_referrer:location.origin},
 events:{onReady:()=>{ytReady=true;applyMusic(true);},onStateChange:e=>{if(e.data===YT.PlayerState.PLAYING){applyVolume();applySubs();socket.emit('music',{type:'playing',index:music.index});}if(e.data===YT.PlayerState.PLAYING||e.data===YT.PlayerState.CUED){const d=yt.getDuration();if(d>1)reportDur(d);}if(e.data===YT.PlayerState.ENDED){if(music.liveVideoId){socket.emit('ytLiveEnded',{videoId:music.liveVideoId});retryLive();}else socket.emit('music',{type:'ended',index:music.index});}},
  onError:e=>{if(music.liveVideoId){retryLive();return;}const code=e&&e.data;socket.emit('music',{type:'error',index:music.index,code,src:'yt'});}}});};
function setMusic(m){music=m;offset=m.serverNow-Date.now();window.SERVER_OFFSET=offset;window.MUSIC_PLAYING=!!(m.playing&&m.playlist[m.index]);renderMusic();applyMusic(true);}
socket.on('music',setMusic);
function curDur(){const c=music.playlist[music.index];return c&&(c.dur||(music.durations||{})[c.type==='yt'?c.videoId:c.id]);}
function reportDur(sec){if(music.liveVideoId)return;const c=music.playlist[music.index];if(c&&sec>1&&!curDur())socket.emit('duration',{index:music.index,sec});}
function curPos(){return music.playing?(Date.now()+offset-music.startedAt)/1000:(music.pausedAt||0)/1000;}
const ICON={yt:'📺 ',sc:'☁️ ',vimeo:'🎬 ',url:'🔗 '};function renderMusic(){const cur=music.playlist[music.index];const yw=$('ytWrap');if(yw)yw.classList.toggle('on',!!(cur&&cur.type==='yt'));window.theaterScreen&&window.theaterScreen(cur,!!music.playing);typeof applySubs==='function'&&applySubs();$('shufBtn').textContent=music.shuffle?'🔀 랜덤 켬':'🔀 랜덤 끔';$('shufBtn').classList.toggle('sel',!!music.shuffle);$('now').textContent=music.liveVideoId?'🔴 유튜브 라이브 방송 중':cur?(music.shuffle?'🔀 ':'')+(music.playing?'▶ ':'⏸ ')+(ICON[cur.type]||'')+(cur.live?'📻 ':'')+cur.title:'재생목록이 비었어요 · 관리자가 곡을 추가하면 재생돼요';
 $('pl').classList.toggle('hidden',!adminToken);$('pl').innerHTML=!adminToken?'':music.playlist.map((t,i)=>`<li class="${i===music.index?'cur':''}">${ICON[t.type]||''}${esc(t.title)} <small>(${esc(t.by)})</small>${adminToken?` <button data-sel="${i}">▶</button><button data-del="${i}">🗑</button>`:''}</li>`).join('');
 $('adminCtl').classList.toggle('hidden',!adminToken);const fold=localStorage.getItem('admFold')==='1';$('admFold').classList.toggle('hidden',!adminToken);$('music').classList.toggle('fold',!!adminToken&&fold);document.body.classList.toggle('adminOpen',!!adminToken&&!fold);$('adminMobBtn').classList.toggle('hidden',!adminToken);const mobileAdmin=matchMedia('(max-width:700px), (pointer:coarse)').matches;if(mobileAdmin&&(!adminToken||fold))$('hud').classList.remove('showMusic');$('admFold').textContent=mobileAdmin?'관리자 창 닫기':fold?'⚙ 관리자 ▼':'⚙ 관리자 ▲';$('adminBtn').textContent=adminToken?'🔑ON':'🔑';$('muteBtn').textContent=muted?'🔇':'🔊';placeYtWindow();}
function inBeachLand(){const p=rig.object3D.position;return p.x>124&&p.x<181&&p.z>13&&p.z<33;}
function musicVolume(){return muted?0:Math.max(0,Math.min(100,(window.OUTSIDE&&!window.IN_THEATER&&!window.IN_ROLLER&&!window.IN_ARCADE&&!inBeachLand()?volume*.5:volume)*(window.POOL_DUCK??1)*(window.ARCADE_DUCK??1)))}
function applyVolume(){const v=musicVolume(),silence=v===0;audio.volume=v/100;audio.muted=silence;extVol();if(ytReady){yt.setVolume(v);silence?yt.mute():yt.unMute();}if(vikingAudio){vikingAudio.volume=muted?0:volume/100;vikingAudio.muted=muted||volume===0;}}
const isAud=c=>c&&(c.type==='mp3'||c.type==='url');let hls=null,hlsUrl=null;
function loadScript(src){return new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=no;document.head.appendChild(e);});}
function setAudioSrc(cur){if(cur.type==='url'&&cur.hls&&!audio.canPlayType('application/vnd.apple.mpegurl')){if(hlsUrl===cur.url)return;hlsUrl=cur.url;
  (window.Hls?Promise.resolve():loadScript('https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js')).then(()=>{if(hls)hls.destroy();hls=new Hls();hls.loadSource(cur.url);hls.attachMedia(audio);
   hls.on(Hls.Events.ERROR,(e,d)=>{if(d.fatal&&hlsUrl===cur.url){socket.emit('music',{type:'error',index:music.index,src:'hls'});}});}).catch(()=>{});return;}
 if(hls){hls.destroy();hls=null;}hlsUrl=null;if(audio.src!==new URL(cur.url,location.href).href)audio.src=cur.url;}
// 외부 플레이어 (사운드클라우드 / 비메오): 숨은 iframe
let ext=null; // {type,key,api,ready,el}
function extStop(){if(!ext)return;try{ext.type==='sc'?ext.api.pause():ext.api.destroy();}catch(e){}if(ext.el)ext.el.remove();ext=null;}
function extVol(){if(!ext||!ext.ready)return;const v=musicVolume();try{if(ext.type==='sc'){ext.api.setVolume(v);if(v===0)ext.api.pause();}else{ext.api.setVolume(v/100)?.catch?.(()=>{});ext.api.setMuted?.(v===0)?.catch?.(()=>{});}}catch(e){}}
async function extEnsure(cur){const key=cur.type+'|'+cur.url+'|'+cur.id;if(ext&&ext.key===key)return ext;extStop();
 const me_={type:cur.type,key,ready:false};ext=me_;const wrap=$('ytWrap');
 try{if(cur.type==='sc'){if(!window.SC)await loadScript('https://w.soundcloud.com/player/api.js');
   const f=document.createElement('iframe');f.allow='autoplay';f.src='https://w.soundcloud.com/player/?auto_play=false&visual=false&url='+encodeURIComponent(cur.url);wrap.appendChild(f);me_.el=f;
   const w=SC.Widget(f);me_.api=w;const E=SC.Widget.Events;
   w.bind(E.READY,()=>{me_.ready=true;w.getDuration(ms=>{if(!cur.set&&ms>1000)reportDur(ms/1000);});extVol();applyMusic(true);});
   const end=()=>socket.emit('music',{type:'ended',index:music.index});w.bind(E.FINISH,()=>{if(!cur.set)return end();w.getSounds(ss=>w.getCurrentSoundIndex(i=>{if(i>=ss.length-1)end();}));});
   w.bind(E.ERROR,()=>{socket.emit('music',{type:'error',index:music.index,src:'sc'});});}
  else{if(!window.Vimeo)await loadScript('https://player.vimeo.com/api/player.js');
   const d=document.createElement('div');wrap.appendChild(d);me_.el=d;const pl=new Vimeo.Player(d,{id:+cur.vimeoId,width:200,autoplay:false,controls:false,playsinline:true});me_.api=pl;
   pl.ready().then(()=>{me_.ready=true;applySubs();pl.getDuration().then(reportDur).catch(()=>{});extVol();applyMusic(true);}).catch(()=>{socket.emit('music',{type:'error',index:music.index,src:'vimeo'});});
   pl.on('ended',()=>socket.emit('music',{type:'ended',index:music.index}));}}
 catch(e){socket.emit('music',{type:'error',index:music.index,src:'ext'});}return me_;}
function extApply(cur,force,pos,wantPlay){if(!ext||!ext.ready)return;const a=ext.api,d=curDur();extVol();wantPlay=wantPlay&&musicVolume()>0;
 if(d>1&&pos>=d-0.5){a.pause();return;}
 const set=t=>{wantPlay=wantPlay&&musicVolume()>0;if(force||Math.abs(t-pos)>2.5){cur.type==='sc'?a.seekTo(pos*1000):a.setCurrentTime(pos).catch(()=>{});}
  if(wantPlay){const p=a.play();if(p&&p.catch)p.catch(()=>$('unmute').classList.remove('hidden'));}else a.pause();};
 if(cur.type==='sc'){if(cur.set&&!force){wantPlay?a.play():a.pause();return;}a.getPosition(ms=>set(ms/1000));}else a.getCurrentTime().then(set).catch(()=>set(-99));}
let liveRetryT=null;function retryLive(){clearTimeout(liveRetryT);liveRetryT=setTimeout(()=>{const id=music.liveVideoId;if(!id||!ytReady)return;try{const st=yt.getPlayerState&&yt.getPlayerState();if(st===1||st===3)return;if(!muted&&userGesture)yt.loadVideoById(id);}catch(e){}},4000);}
function applyLiveBroadcast(force){
 const id=music.liveVideoId;const wantPlay=!muted&&userGesture;
 audio.pause();if(hls){hls.destroy();hls=null;hlsUrl=null;}extStop();
 const yw=$('ytWrap');if(yw)yw.classList.add('on');
 if(!ytReady)return;
 if(ytVid!=='live:'+id){ytVid='live:'+id;wantPlay?yt.loadVideoById(id):yt.cueVideoById(id);} // 라이브는 벽시계 위치로 이동하지 않음
 else if(wantPlay){const st=yt.getPlayerState&&yt.getPlayerState();if(st!==1&&st!==3)yt.playVideo();}
 else yt.pauseVideo();
 if(wantPlay)setTimeout(()=>{const st=yt.getPlayerState&&yt.getPlayerState();if(music.liveVideoId&&!muted&&st!==1&&st!==3)$('unmute').classList.remove('hidden');else $('unmute').classList.add('hidden');},2500);
}
function applyMusic(force){applyVolume();if(music.liveVideoId)return applyLiveBroadcast(force);const cur=music.playlist[music.index];
 if(!isAud(cur)){audio.pause();if(hls){hls.destroy();hls=null;hlsUrl=null;}}
 if(!cur||cur.type!=='yt'){if(ytReady&&ytVid){yt.stopVideo();ytVid=null;}}
 if(!cur||(cur.type!=='sc'&&cur.type!=='vimeo'))extStop();
 if(!cur)return;const pos=(()=>{const x=curPos();return Number.isFinite(x)&&x>0?x:0;})(),wantPlay=music.playing&&!muted&&userGesture;
 if(cur.type==='sc'||cur.type==='vimeo'){extEnsure(cur).then(()=>extApply(cur,force,pos,wantPlay));return;}
 if(isAud(cur)){setAudioSrc(cur);
  const go=()=>{if(!cur.live&&(force||Math.abs(audio.currentTime-pos)>1.5)){if(isFinite(audio.duration)){reportDur(audio.duration);if(pos>=audio.duration-0.5){audio.pause();return;}audio.currentTime=pos;}}
   if(wantPlay)audio.play().then(()=>$('unmute').classList.add('hidden')).catch(()=>$('unmute').classList.remove('hidden'));else audio.pause();};
  audio.readyState>=1?go():audio.addEventListener('loadedmetadata',go,{once:true});}
 else if(ytReady){if(ytVid!==cur.videoId){ytVid=cur.videoId;wantPlay?yt.loadVideoById(cur.videoId,pos):yt.cueVideoById(cur.videoId,pos);}
  else{const d=yt.getDuration&&yt.getDuration();if(d>1)reportDur(d);if(d>1&&pos>=d-0.5){yt.pauseVideo();return;} // 곡 끝 지남: 처음부터 다시 틀지 않고 서버의 다음 곡을 기다림
   if(force||Math.abs(yt.getCurrentTime()-pos)>2)yt.seekTo(pos,true);wantPlay?yt.playVideo():yt.pauseVideo();}
  if(wantPlay)setTimeout(()=>{const st=yt.getPlayerState&&yt.getPlayerState();if(music.playing&&!muted&&st!==1&&st!==3)$('unmute').classList.remove('hidden');else $('unmute').classList.add('hidden');},2500);}}
$('unmute').onclick=()=>{userGesture=true;muted=false;localStorage.setItem('muted','0');renderMusic();applyMusic(true);$('unmute').classList.add('hidden');};
$('muteBtn').onclick=()=>{muted=!muted;localStorage.setItem('muted',muted?'1':'0');userGesture=true;renderMusic();applyMusic(true);};
$('vol').oninput=()=>{const previous=volume;volume=+$('vol').value;localStorage.setItem('vol',volume);applyVolume();if((previous===0)!==(volume===0))applyMusic(true);};
audio.addEventListener('ended',()=>socket.emit('music',{type:'ended',index:music.index}));
audio.addEventListener('error',()=>{if(music.playlist[music.index]&&isAud(music.playlist[music.index])&&audio.src){socket.emit('music',{type:'error',index:music.index,src:'audio'});}});
setInterval(()=>{if(music.playing&&!muted&&userGesture)applyMusic(false);},5000);
// ---------- 관리자 ----------
function askPw(){
 if(!matchMedia('(max-width:700px), (pointer:coarse)').matches)return askTextPw();
 return new Promise(resolve=>{
  const d=document.createElement('div');d.id='pwBox';d.tabIndex=-1;
  d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','관리자 비밀번호');
  d.innerHTML='<div class="pinPanel"><strong>관리자 비밀번호</strong><div class="pinDots" aria-live="polite"></div><div class="pinGrid"></div><div class="pinActions"><button type="button">취소</button><button type="button">문자 입력</button><button type="button">확인</button></div></div>';
  const dots=d.querySelector('.pinDots'),grid=d.querySelector('.pinGrid');
  const [cancel,letters,submit]=d.querySelectorAll('.pinActions button');
  let value='';
  function finish(next){value='';dots.textContent='';d.remove();resolve(next);}
  function edit(key){
   if(key==='⌫')value=value.slice(0,-1);
   else if(key==='지움')value='';
   else if(value.length<40)value+=key;
   dots.textContent='●'.repeat(value.length);dots.setAttribute('aria-label',value.length+'자리 입력');
   submit.disabled=!value;
  }
  for(const key of ['1','2','3','4','5','6','7','8','9','지움','0','⌫']){
   const button=document.createElement('button');button.type='button';button.textContent=key;
   if(key==='⌫')button.setAttribute('aria-label','한 자리 지우기');
   button.onclick=()=>edit(key);grid.appendChild(button);
  }
  cancel.onclick=()=>finish('');submit.onclick=()=>finish(value);
  letters.onclick=()=>finish(askTextPw(value));
  d.onkeydown=e=>{
   e.stopPropagation();
   if(/^\d$/.test(e.key))edit(e.key);
   else if(e.key==='Backspace')edit('⌫');
   else if(e.key==='Escape')finish('');
   else if(e.key==='Enter'&&e.target===d&&value)finish(value);
   else return;
   e.preventDefault();
  };
  document.body.appendChild(d);edit('지움');d.focus();
 });
}
function askTextPw(initial=''){return new Promise(ok=>{const d=document.createElement('div');d.id='pwBox';d.innerHTML='<form autocomplete="off"><div>관리자 비밀번호</div><input type="password" autocomplete="off" inputmode="text" maxlength="40"><div><button>확인</button> <button type="button">취소</button></div></form>';
 document.body.appendChild(d);const f=d.querySelector('form'),i=d.querySelector('input');i.value=initial;i.focus();const done=v=>{d.remove();ok(v);};
 f.onsubmit=e=>{e.preventDefault();done(i.value);};d.querySelector('button[type=button]').onclick=()=>done('');i.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')done('');};});}
$('adminMobBtn').onclick=()=>{const h=$('hud');const open=h.classList.contains('showMusic')&&localStorage.getItem('admFold')!=='1';if(open){h.classList.remove('showMusic');}else{localStorage.setItem('admFold','0');h.classList.add('showMusic');h.classList.remove('showChat');renderMusic();}};
$('admFold').onclick=()=>{
 if(matchMedia('(max-width:700px), (pointer:coarse)').matches){
  $('hud').classList.remove('showMusic');localStorage.setItem('admFold','1');
 }else localStorage.setItem('admFold',localStorage.getItem('admFold')==='1'?'0':'1');
 renderMusic();
};
$('adminBtn').onclick=async()=>{if(adminToken){if(confirm('관리자 로그아웃할까요?')){adminToken=null;sessionStorage.removeItem('adminToken');syncAdminAccess();renderMusic();}return;}
 const pw=await askPw();if(!pw)return;const r=await fetch('/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:pw})});
 const j=await r.json();if(j.token){adminToken=j.token;sessionStorage.setItem('adminToken',j.token);sys('관리자 로그인 완료');syncAdminAccess();renderMusic();renderPresets();window.loadNpcCtl&&window.loadNpcCtl();}else alert(j.error);};
const cmd=(type,extra)=>socket.emit('music',{type,token:adminToken,...extra});
document.querySelectorAll('#adminCtl > button[data-c]').forEach(b=>b.onclick=()=>cmd(b.dataset.c));
$('clearAllBtn').onclick=()=>{if(!music.playlist.length){sys('재생목록이 이미 비어 있어요');return;}if(confirm(`재생목록 ${music.playlist.length}곡을 모두 삭제할까요? (되돌릴 수 없어요)`))cmd('clearAll');};
$('pl').onclick=e=>{const b=e.target;if(b.dataset.sel)cmd('select',{index:+b.dataset.sel});if(b.dataset.del&&confirm('이 곡을 삭제할까요?'))cmd('delete',{index:+b.dataset.del});};
function adminFail(r){if(r.status===403){adminToken=null;sessionStorage.removeItem('adminToken');syncAdminAccess();renderMusic();}}
$('file').onchange=async()=>{const f=$('file').files[0];if(!f)return;if(f.size>30*1024*1024){$('upMsg').textContent='30MB 초과';return;}
 const fd=new FormData();fd.append('by',me.nick||'관리자');fd.append('file',f);$('upMsg').textContent='업로드 중...';
 const r=await fetch('/upload',{method:'POST',headers:{'x-admin-token':adminToken},body:fd});const j=await r.json();$('upMsg').textContent=r.ok?'완료!':(j.error||'실패');adminFail(r);$('file').value='';};
$('ytForm').onsubmit=async e=>{e.preventDefault();const url=$('ytUrl').value.trim();if(!url)return;$('upMsg').textContent='링크 확인 중...';
 const r=await fetch('/link',{method:'POST',headers:{'Content-Type':'application/json','x-admin-token':adminToken},body:JSON.stringify({url,by:me.nick||'관리자'})});
 const j=await r.json();$('upMsg').textContent=r.ok?`✅ ${j.service} 인식 · ${j.added>1?j.added+'곡':'「'+(j.title||'')+'」'} 추가!`:(j.error||'실패');adminFail(r);if(r.ok)$('ytUrl').value='';};
(function mobileActionLayout(){
 const mobile=matchMedia('(max-width:700px),(pointer:coarse)');
 const visibleRect=id=>{const el=$(id);if(!el||getComputedStyle(el).display==='none')return null;const r=el.getBoundingClientRect();return r.width>0&&r.height>0?r:null;};
 function place(){
  if(document.hidden)return;
  const bar=$('actBar');if(!bar)return;
  const rects=mobile.matches?['jumpBtn','runBtn','rollerSocialControls','subsMob'].map(visibleRect).filter(Boolean):[];
  if(!rects.length){bar.style.removeProperty('--action-bottom');bar.style.removeProperty('--action-height');return;}
  const top=Math.min(...rects.map(r=>r.top)),bottom=Math.max(0,Math.round(innerHeight-top+8))+'px';
  const ceiling=Math.max(0,$('topbar')?.getBoundingClientRect().bottom||0)+8;
  const height=Math.max(36,Math.floor(top-ceiling-8))+'px';
  if(bar.style.getPropertyValue('--action-bottom')!==bottom)bar.style.setProperty('--action-bottom',bottom);
  if(bar.style.getPropertyValue('--action-height')!==height)bar.style.setProperty('--action-height',height);
 }
 setInterval(place,200);
 window.addEventListener('resize',place);
})();
{const rb=$('runBtn');if(rb){
 const held=new Set();
 const sync=()=>{window.RUN_HOLD=held.size>0;rb.classList.toggle('on',held.size>0);};
 rb.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  e.preventDefault();e.stopPropagation();held.add(e.pointerId);sync();
  if(e.isTrusted){try{rb.setPointerCapture(e.pointerId);}catch(_){}}
 });
 const end=e=>{if(held.delete(e.pointerId))sync();};
 window.addEventListener('pointerup',end,true);window.addEventListener('pointercancel',end,true);
 rb.addEventListener('lostpointercapture',end);
 rb.addEventListener('pointerleave',e=>{if(!rb.hasPointerCapture?.(e.pointerId))end(e);});
 window.addEventListener('blur',()=>{held.clear();sync();});
}}
// Each touch on a game button works independently, even while another finger holds the joystick.
(()=>{
 const pointers=new Map();
 const consumed=[];
 function control(t){
  if(!(t instanceof Element))return null;
  const b=t.closest('button');
  if(!b||b.disabled||(b.form&&b.type==='submit'))return null;
  if(b.matches('#jumpBtn,#flipBtn,#runBtn,[data-input],[data-act="horn"],[data-act="fire-use"]'))return null;
  if(!b.closest('#hud,#actBar,#rollerSocialControls,#rollerSelect,#skiCustom,#orderMenu'))return null;
  return b;
 }
 window.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch')return;
  if(e.isPrimary)pointers.clear();
  const b=control(e.target);if(!b)return;
  pointers.set(e.pointerId,{b,x:e.clientX,y:e.clientY,moved:false,act:b.dataset.act,text:b.textContent});
 },true);
 window.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId);
  if(p&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)p.moved=true;
 },true);
 window.addEventListener('pointerup',e=>{
  const p=pointers.get(e.pointerId);if(!p)return;
  pointers.delete(e.pointerId);
  const now=performance.now();
  while(consumed.length&&now-consumed[0].t>1000)consumed.shift();
  consumed.push({x:e.clientX,y:e.clientY,b:p.b,t:now});
  if(p.moved||Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)return;
  let b=p.b;
  if(!b.isConnected&&p.act){
   b=[...document.querySelectorAll('#actBar button[data-act]')].find(x=>x.dataset.act===p.act&&x.textContent===p.text);
  }
  if(!b||!b.isConnected||b.disabled||!b.getClientRects().length)return;
  b.click();
 },true);
 window.addEventListener('pointercancel',e=>pointers.delete(e.pointerId),true);
 window.addEventListener('click',e=>{
  if(!e.isTrusted)return;
  const now=performance.now();
  const i=consumed.findIndex(p=>now-p.t<=1000&&(p.b===e.target||p.b.contains(e.target)||Math.hypot(e.clientX-p.x,e.clientY-p.y)<=12));
  if(i<0)return;
  consumed.splice(i,1);
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 window.addEventListener('blur',()=>pointers.clear());
})();


// ---------- 화면 비율별 시야각 / 전체화면 ----------
(function(){
 const sc=document.querySelector('a-scene');
 window.__fitFov=()=>fitFov();
 function fitFov(){const st=window.__stageSize&&window.__stageSize();const w=st?st.w:innerWidth,h=st?st.h:innerHeight,a=w/h;if(!(w>0&&h>0&&Number.isFinite(a)))return; /* 화면 돌리는 순간 높이 0 → 종횡비 무한대 → 장면이 통째로 비는 것 방지 */const v=70,maxH=95;let f=v;
  if(a>1){f=2*Math.atan(Math.tan(maxH*Math.PI/360)/a)*180/Math.PI;f=Math.max(48,Math.min(v,f));}
  const c=document.getElementById('cam');c.setAttribute('camera','fov',f);
  window.BASE_FOV=f;const o=sc.camera;if(o&&o.isPerspectiveCamera){o.fov=f;o.aspect=a;o.updateProjectionMatrix();}
  if(sc.renderer){if(st){if(window.__pinStage)window.__pinStage();}else if(sc.resize)sc.resize();}}
 let t,fovW=innerWidth;const later=()=>{if(window.__stageSize&&window.__stageSize()){if(window.__pinStage)window.__pinStage();return;}if(document.body.classList.contains('typing')&&innerWidth===fovW)return;fovW=innerWidth;clearTimeout(t);fitFov();t=setTimeout(fitFov,350);};
 addEventListener('resize',later);addEventListener('orientationchange',later);
 if(screen.orientation)screen.orientation.addEventListener('change',later);
 if(window.visualViewport)visualViewport.addEventListener('resize',later);
 if(sc.hasLoaded)fitFov();else sc.addEventListener('loaded',fitFov);
 const de=document.documentElement,touch=matchMedia('(pointer:coarse)').matches;
 const canFs=!!(de.requestFullscreen||de.webkitRequestFullscreen),standalone=matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches||navigator.standalone;
 const isFs=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 function goFs(){if(standalone||isFs()||!canFs)return;try{const p=(de.requestFullscreen?de.requestFullscreen({navigationUI:'hide'}):de.webkitRequestFullscreen());if(p&&p.catch)p.catch(()=>{});}catch(e){}}
 function exitFs(){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document);}catch(e){}}
 const btn=document.getElementById('fsBtn'),hint=document.getElementById('fsHint');
 let entered=false,optOut=false;
 // 모바일: 크롬 전체화면 API는 '상단에서 드래그…' 안내를 강제로 띄움 → 모바일에선 API를 안 쓰고 앱 설치(홈 화면) 전체화면을 안내
 let installEvt=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;});
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
 const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const hintTxt=()=>isIOS?'📱 Safari 공유 버튼 → <b>홈 화면에 추가</b> 후 그 아이콘으로 열면 안내 문구 없이 전체화면이에요':'📱 크롬 메뉴(⋮) → <b>홈 화면에 추가 / 앱 설치</b> 후 그 아이콘으로 열면 안내 문구 없이 전체화면이에요';
 const showHint=()=>{hint.querySelector('span').innerHTML=hintTxt();hint.classList.remove('hidden');};
 window.enterFullscreenMobile=()=>{if(!touch)return;entered=true;document.body.classList.add('pfs');scrollTo(0,0);};
 btn.onclick=()=>{if(touch){if(isFs()){exitFs();return;}if(installEvt){installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;});return;}if(hint.classList.contains('hidden'))showHint();else hint.classList.add('hidden');return;}
  if(!canFs)return;if(isFs()){optOut=true;exitFs();}else{optOut=false;goFs();}};
 document.getElementById('fsHintX').onclick=()=>hint.classList.add('hidden');
 if(standalone)btn.style.display='none';
 document.addEventListener('fullscreenchange',later);const fsCls=()=>document.body.classList.toggle('fs',isFs()&&touch);document.addEventListener('fullscreenchange',fsCls);document.addEventListener('webkitfullscreenchange',fsCls);
})();

/* 나이트 입장 문: 관리자가 닫으면 클럽 안 사람 전부 야장 포차로 내보내고 새로 못 들어옴 */
window.CLUB_OPEN=true;const DOOR_BLOCK=[];
function setClubDoor(open,announce){const was=window.CLUB_OPEN;window.CLUB_OPEN=open;for(const b of DOOR_BLOCK){const i=OBSTACLES.indexOf(b);if(i>=0)OBSTACLES.splice(i,1);}DOOR_BLOCK.length=0;
 if(!open&&!adminAccess){for(const D of [window.DOOR,THEATER.CLUB_DOOR]){const b={x0:D.x-D.w/2-.1,x1:D.x+D.w/2+.1,z0:11.7,z1:12.3};OBSTACLES.push(b);DOOR_BLOCK.push(b);}}
 window.setClubDoorVis&&window.setClubDoorVis(open||adminAccess);const bt=$('clubDoorBtn');if(bt)bt.textContent='🚪 나이트 문: '+(open?'열림':'닫힘');
 if(announce&&was!==open)sys(open?'🚪 나이트클럽 문이 열렸어요!':'🚪 나이트클럽 문이 닫혔어요');}
function ejectFromClub(){if(mySeat){const s=mySeat;mySeat=null;socket.emit('seat',null);camGoal=null;}route=[];goal=null;goalSeat=null;marker.setAttribute('visible',false);
 const D=window.DOOR;rig.object3D.position.set(D.x+(Math.random()-.5)*3,0,14+Math.random()*1.5);myYaw=0;updateWhere();}
window.ejectFromClub=ejectFromClub;
window.DART_THROW={};
/* 🎯 다트 자세: 게임 참가 중이면 보드를 보고 팔 들기, 던질 때 팔 휘두르기 (모두에게 보임) */
function dartPose(root,id,c){if(!id)return;const G=window.DART_G||[],D=window.DARTS||[];let b=-1;for(let i=0;i<G.length;i++){const g=G[i];if(g&&g.players&&g.players.some(p=>p.id===id)){b=i;break;}}
 if(b<0||!D[b]){c.root.rotation.y=0;return;}const wp=root.object3D.getWorldPosition(new THREE.Vector3()),wy=new THREE.Euler().setFromQuaternion(root.object3D.getWorldQuaternion(new THREE.Quaternion()),'YXZ').y,bx=11.94,bz=D[b].z;if(Math.hypot(wp.x-D[b].x,wp.z-bz)>2.2){c.root.rotation.y=0;return;}
 const yaw=Math.atan2(bx-wp.x,bz-wp.z);c.root.rotation.y=yaw-wy+(window.DART_YAWOFF||0);
 const a=c.arms[0],e=(performance.now()-(window.DART_THROW[id]||0))/1000;let x=-1.75;if(e<.5){x=e<.25?-1.75-(e/.25)*.9:-2.65+((e-.25)/.25)*1.9;}
 a.rotation.set(x,0,-.15);c.arms[1].rotation.set(-.2,0,.25);}
window.DART_G=[];
window.ErrdayDarts(socket);
socket.on('clubDoor',d=>setClubDoor(!!(d&&d.open),!!(d&&d.by)));
$('clubDoorBtn').onclick=()=>{if(!adminToken)return;const open=!window.CLUB_OPEN;if(!open&&!confirm('나이트 문을 닫을까요? 일반 이용자는 야장 포차로 나가고 관리자는 계속 이용할 수 있어요.'))return;socket.emit('setClubDoor',{token:adminToken,open},r=>{if(!(r&&r.ok))sys('실패: '+((r&&r.err)||'?'));});};
$('cleanBtn').onclick=()=>{if(!adminToken)return;socket.emit('adminCleanup',adminToken,r=>{if(r&&r.ok)sys(`🔄 유령 정리 완료: ${r.removed}명 제거`);else{sys('정리 실패: '+((r&&r.error)||'오류'));}});};

// 관리자 강퇴
let kickedOut=false;socket.on('kicked',k=>{kickedOut=true;localStorage.removeItem('joinedAt');socket.io.opts.reconnection=false;socket.io.reconnection(false);const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.88);color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;font-size:20px;padding:20px';d.innerHTML='🚫 관리자에 의해 강퇴되었습니다<br><small style="color:#aaa">'+((k&&k.min)||10)+'분 후에 다시 들어올 수 있어요</small>';document.body.appendChild(d);});
function doKick(id,nick){if(!adminToken||!id)return;if(id===myId){alert('자기 자신은 강퇴할 수 없어요');return;}if(!confirm(nick+' 님을 강퇴할까요? (10분간 재입장 차단)'))return;socket.emit('adminKick',{token:adminToken,id},r=>{if(!(r&&r.ok))sys('강퇴 실패: '+((r&&r.error)||'오류'));loadKickList();});}
function loadKickList(){const box=$('kickList');if(!box)return;if(!adminToken){box.innerHTML='';return;}socket.emit('adminList',adminToken,r=>{if(!r||!r.ok){box.innerHTML='';return;}box.innerHTML='<b>👥 접속자 ('+r.list.length+(r.list.some(p=>p.npc)?', NPC '+r.list.filter(p=>p.npc).length:'')+')</b>'+r.list.map(p=>`<div class="krow${p.npc?' npcrow':''}">${p.npc?'<small>🤖</small> '+esc(String(p.nick).replace(/ 🤖$/,'')):esc(p.nick)}${p.id===r.me?' <small>(나)</small>':` <button data-kick="${esc(p.id)}" data-kn="${esc(p.nick)}">강퇴</button>`}</div>`).join('');});}
(function(){const ac=$('adminCtl');const box=document.createElement('div');box.id='kickList';box.style.cssText='max-height:150px;overflow:auto;font-size:12px;margin-top:4px;width:100%';ac.appendChild(box);
 box.addEventListener('click',e=>{const b=e.target.closest('[data-kick]');if(b)doKick(b.dataset.kick,b.dataset.kn);});
 $('msgs').addEventListener('click',e=>{const b=e.target.closest('[data-kid]');if(b&&adminToken&&b.dataset.kid)doKick(b.dataset.kid,b.dataset.knick);});
 for(const ev of ['online','player','leave','snapshot'])socket.on(ev,()=>{clearTimeout(loadKickList._t);loadKickList._t=setTimeout(loadKickList,300);});
 setInterval(()=>{if(adminToken&&!$('adminCtl').classList.contains('hidden'))loadKickList();},10000);setTimeout(loadKickList,1500);})();
// 🤖 NPC 손님 관리 (켜기/끄기 · 목표 인원)
(function(){const tg=$('npcToggle'),sel=$('npcTarget'),info=$('npcInfo');if(!tg||!sel)return;let st=null;
 const show=r=>{if(!r||!r.ok)return;st=r;tg.textContent='🤖 NPC: '+(r.enabled?'켜짐':'꺼짐');tg.classList.toggle('on',!!r.enabled);sel.value=String(r.targetCount);info.textContent='지금 '+r.activeCount+'명 · '+(r.aiMode==='builtin'?'기본 대화':r.aiMode==='gemini'?'Gemini AI':'Groq AI');};
 const load=()=>{if(!adminToken)return;socket.emit('npcGet',adminToken,show);};window.loadNpcCtl=load;
 tg.onclick=()=>{if(!adminToken)return;socket.emit('npcSet',{token:adminToken,enabled:!(st&&st.enabled)},r=>{if(r&&r.ok){show(r);sys('🤖 NPC 손님 '+(r.enabled?'켜짐':'꺼짐'));}else sys('실패: '+((r&&r.err)||'?'));});};
 sel.onchange=()=>{if(!adminToken)return;socket.emit('npcSet',{token:adminToken,target:+sel.value},r=>{if(r&&r.ok){show(r);sys('🤖 NPC 목표 인원(사람 포함): '+r.targetCount+'명');}else sys('실패: '+((r&&r.err)||'?'));});};
 for(const ev of ['online','player','leave'])socket.on(ev,()=>{clearTimeout(load._t);load._t=setTimeout(load,800);});
 setInterval(()=>{if(adminToken&&!$('adminCtl').classList.contains('hidden'))load();},10000);setTimeout(load,1500);})();

// ---------- 극장 스크린: 클럽과 같은 (숨은) 영상 플레이어를 스크린 위치에 원근 투영해 보여줌 → 소리/싱크가 하나 ----------
(function(){const wrap=$('ytWrap'),PW=640,PH=360,v=new THREE.Vector3();let shown=false;
 const hide=()=>{if(!shown)return;shown=false;wrap.classList.remove('theater');wrap.style.transform='';};
 AFRAME.registerComponent('theater-screen',{tick(){const cur=music.playlist[music.index];
  if(!window.IN_THEATER||!cur||(cur.type!=='yt'&&cur.type!=='vimeo')){hide();return;}
  const cam=this.el.sceneEl.camera;if(!cam)return;const cv=this.el.sceneEl.canvas,r=cv.getBoundingClientRect();const pts=[];
  for(const c of THEATER.corners()){v.set(c[0],c[1],c[2]).applyMatrix4(cam.matrixWorldInverse);if(v.z>-.05){hide();return;}v.applyMatrix4(cam.projectionMatrix);pts.push([r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]);}
  const M=THEATER.quadMatrix(PW,PH,pts);if(!M){hide();return;}shown=true;wrap.classList.add('theater');wrap.style.transform=`matrix3d(${M.join(',')})`;}});
 document.querySelector('a-scene').setAttribute('theater-screen','');})();

// ---------- 극장 자막 켜기/끄기 (극장 안에서만 보임, 선택은 기억) ----------
let subsPref=localStorage.getItem('subs')==='1',subsKey='';
function applySubs(){const btn=$('subsBtn');if(!btn)return;const cur=music.playlist[music.index],u=THEATER.subsUI(cur,subsPref,!!window.IN_THEATER);
 btn.classList.toggle('hidden',!u.visible);btn.disabled=!u.enabled;btn.textContent=u.enabled?(u.on?'💬 자막 켬':'💬 자막 끔'):'💬 자막 · '+u.note;btn.classList.toggle('sel',u.on);{const m=$('subsMob');if(m){m.disabled=!u.enabled;m.classList.toggle('sel',u.on);m.innerHTML='💬<br><small>'+(u.enabled?(u.on?'자막 켬':'자막 끔'):'자막 없음')+'</small>';m.title=u.note||'';}}
 const want=u.on;
 if(cur&&cur.type==='yt'&&ytReady){try{if(want){yt.loadModule('captions');const tr=THEATER.pickTrack(yt.getOption('captions','tracklist'));if(tr)yt.setOption('captions','track',{languageCode:tr.languageCode});else setTimeout(()=>{if(subsPref&&window.IN_THEATER){const t2=THEATER.pickTrack(yt.getOption('captions','tracklist'));if(t2)yt.setOption('captions','track',{languageCode:t2.languageCode});}},1500);}
  else{yt.unloadModule('captions');yt.setOption('captions','track',{});}}catch(e){}}
 if(cur&&cur.type==='vimeo'&&ext&&ext.ready&&ext.type==='vimeo'){const a=ext.api;if(want)a.getTextTracks().then(l=>{const t=THEATER.pickTrack(l,'language');if(t)a.enableTextTrack(t.language,t.kind).catch(()=>{});}).catch(()=>{});else a.disableTextTrack().catch(()=>{});}}
$('subsMob').onclick=e=>{e.stopPropagation();$('subsBtn').onclick();};$('subsBtn').onclick=()=>{subsPref=!subsPref;localStorage.setItem('subs',subsPref?'1':'0');applySubs();sys(subsPref?'자막을 켰어요 (영상에 자막이 없으면 안 나와요)':'자막을 껐어요');};
applySubs();

window.WAITER_JOBS={};socket.on('waiterJob',j=>{WAITER_JOBS[j.w]=j;});

// ---------- 모든 벽: 카메라와 내 캐릭터 사이에 낀 벽은 잠깐 숨김 (바 쪽 벽과 같은 방식) ----------
let WALLS=null,_wallsAt=0;const _ray=new THREE.Ray(),_hv=new THREE.Vector3(),_bb=new THREE.Box3();
function collectWalls(){const L=[];const sc=document.querySelector('a-scene').object3D;sc.updateMatrixWorld(true);
 sc.traverse(o=>{if(!o.isMesh||!o.geometry)return;for(let p=o;p;p=p.parent){if(p.userData&&p.userData.human)return;if(p.el&&(p.el.id==='rig'||p.el.id==='cam'||p.el.classList&&p.el.classList.contains('seat')))return;}
  _bb.setFromObject(o);const sx=_bb.max.x-_bb.min.x,sy=_bb.max.y-_bb.min.y,sz=_bb.max.z-_bb.min.z;
  if(window.isWallBox&&window.isWallBox(sx,sy,sz))L.push({o,b:_bb.clone(),h:false});});return L;}
window.isWallBox=(sx,sy,sz)=>sy>=1.9&&Math.min(sx,sz)<=3.2&&Math.max(sx,sz)>=1.2&&!(sx>3.2&&sz>3.2);
function hideWalls(tx,ty,tz,cx,cy,cz){const n=performance.now();if(!WALLS||(n-_wallsAt>4000&&n<60000)){if(document.querySelector('a-scene').hasLoaded){WALLS=collectWalls();_wallsAt=n;}else return;}
 _ray.origin.set(tx,ty,tz);_hv.set(cx-tx,cy-ty,cz-tz);const len=_hv.length();if(len<1e-4)return;_ray.direction.copy(_hv).divideScalar(len);
 const TT=THEATER.T,inTh=!!window.IN_THEATER,inAlley=NightStreet.alley.contains(tx,tz);for(const w of WALLS){if(inAlley||(inTh&&w.b.max.x>TT.x0-.6&&w.b.min.z<TT.z1+.2&&w.b.max.z>TT.z0-.2)){if(w.h){w.h=false;w.o.visible=true;}continue;}const pt=_ray.intersectBox(w.b,_hv);const hit=!!pt&&_ray.origin.distanceTo(pt)<len+.3&&!w.b.containsPoint(_ray.origin);if(hit!==w.h){w.h=hit;w.o.visible=!hit;}}}

// 극장 좌석: 화면 비율(세로/가로 폰)에 맞춰 스크린 전체가 여유 있게 들어오도록 시야각 조절 (+두 손가락/휠 줌)
let _fovNow=0;function theaterFov(cx,cy,cz){const o=scene.camera;if(!o||!o.isPerspectiveCamera)return;const base=window.BASE_FOV||70;let want=base;
 if(inThSeat()){const S=THEATER.T.screen;want=THEATER.fitFov(Math.hypot(S.x-cx,S.y-cy,S.z-cz),o.aspect||innerWidth/innerHeight,base)*thZoom;want=Math.max(25,Math.min(125,want));}
 if(Math.abs(want-o.fov)>.05){o.fov+= (want-o.fov)*.2;o.updateProjectionMatrix();}}

// ---------- 야장 주문 (포차 테이블에 앉으면 🛎 주문하기 → 알바가 가져다 줌) ----------
const ORDER_MENU={anju:['dakbal','kkom','fish','squid','chicken','hoe'],drink:['soju','beer']};var MY_ORDERS=[],ORDER_NOTE='';let _onT=0;/* 주문 관련 안내는 채팅창이 아니라 행동바에만 잠깐 표시 */function orderNote(t){ORDER_NOTE=t;clearTimeout(_onT);_onT=setTimeout(()=>{ORDER_NOTE='';refreshAct(true);},3000);refreshAct(true);}window.ALBA_JOB=null;window.ROLLER_ALBA_JOB=null;
function renderOrder(){if(Racing.menu)return;const m=$('orderMenu');const L=m.querySelector('.olist');L.innerHTML='';
 const roller=!!(myTable()&&myTable()[0]==='R'),snow=!!(myTable()&&myTable()[0]==='S');
 m.querySelector('.ohead').firstChild.textContent=snow?'🛎 스키장 매점 주문 ':roller?'🛎 롤라장 매점 주문 ':'🛎 야장 주문 ';
 const menu=snow?['ramen','tteokbokki','coffee','cola']:roller?ROLLER.MENU:ORDER_MENU.anju.concat(ORDER_MENU.drink);
 for(const k of menu){const b=document.createElement('button');b.innerHTML=itemBtnHtml(k,ITEM_SHORT[k]);b.dataset.k=k;b.onclick=e=>{e.stopPropagation();placeOrder(k);};L.appendChild(b);}}
function openOrder(){const m=$('orderMenu');if(!m.classList.contains('hidden')){m.classList.add('hidden');return;}renderOrder();m.classList.remove('hidden');}
function placeOrder(k){socket.emit('order',k,r=>{if(r&&r.ok){MY_ORDERS.push({id:r.id,kind:k,table:myTable()});$('orderMenu').classList.add('hidden');refreshAct(true);}else orderNote('주문 실패: '+((r&&r.err)||'?'));});}
$('orderClose').onclick=e=>{e.stopPropagation();$('orderMenu').classList.add('hidden');};
socket.on('beachAlbaJob',j=>{window.BEACH_ALBA_JOB=j;});socket.on('albaJob',j=>{window.ALBA_JOB=j;});socket.on('rollerAlbaJob',j=>{window.ROLLER_ALBA_JOB=j;});
socket.on('albaDone',d=>{const i=MY_ORDERS.findIndex(o=>o.id===d.id);if(i>=0){MY_ORDERS.splice(i,1);if(!d.ok)orderNote('자리가 꽉 차서 못 놨어요');refreshAct(true);}});
setInterval(()=>{if(Racing.menu)return;const t=mySeat&&myTable();if(!(t&&['Y','R','B','S'].includes(t[0]))&&!isBarSeat()&&!(window.ResortLife?.menuOpen?.()==='cart'))$('orderMenu').classList.add('hidden');},300);

// ---------- 재생목록 프리셋 3개 (관리자) : 모바일=버튼만, PC=버튼+이름/주소 편집 ----------
let PRESETS=[];
function renderPresets(){const B=document.querySelector('#presetBox .pbtns'),E=document.querySelector('#presetBox .presetEdit');if(!B)return;B.innerHTML='';
 PRESETS.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.textContent='🎛 '+p.name;b.title='재생목록을 이 목록으로 교체';b.onclick=e=>{e.stopPropagation();if(!adminToken)return;if(!confirm(`지금 재생목록을 '${p.name}'으로 통째로 바꿀까요?`))return;b.disabled=true;sys(`🎛 '${p.name}' 불러오는 중…`);socket.emit('loadPreset',{token:adminToken,i},r=>{b.disabled=false;if(!(r&&r.ok))sys('불러오기 실패: '+((r&&r.err)||'?'));});};B.appendChild(b);});
 if(E.contains(document.activeElement))return;E.innerHTML=PRESETS.map((p,i)=>`<div class="prow"><input class="pn" maxlength="20" value="${esc(p.name)}" placeholder="이름"><input class="pu" maxlength="300" value="${esc(p.url)}" placeholder="유튜브 재생목록 주소"></div>`).join('')+'<button type="button" id="presetSave">💾 버튼 저장</button><div class="prow trow"><input class="pu" id="tickerIdle" maxlength="120" placeholder="💜 LED 전광판 문구"><button type="button" id="tickerIdleSave">💾 전광판 글자</button><button type="button" id="tickerIdleClear">🗑 지우기</button></div><div class="prow trow"><input class="pu" id="rankUrl" maxlength="300" placeholder="투네이션 후원 랭킹(ranking) 위젯 주소"><button type="button" id="rankSave">💾 랭킹 링크</button></div><div class="prow trow"><button type="button" id="tgTicker"></button><button type="button" id="tgRank"></button></div>';
 const tgl=()=>{const B=window.BOARDS||{ticker:true,rank:true};$('tgTicker').textContent='💜 전광판 '+(B.ticker?'ON':'OFF');$('tgRank').textContent='🏆 랭킹판 '+(B.rank?'ON':'OFF');};tgl();window.renderBoardsUi=tgl;
 ['ticker','rank'].forEach(k=>{$(k==='ticker'?'tgTicker':'tgRank').onclick=e=>{e.stopPropagation();const B=window.BOARDS||{ticker:true,rank:true};socket.emit('setBoards',{token:adminToken,[k]:!B[k]},r=>{if(!(r&&r.ok))sys('변경 실패: '+((r&&r.err)||'?'));});};});
 $('rankSave').onclick=e=>{e.stopPropagation();socket.emit('setRank',{token:adminToken,url:$('rankUrl').value},r=>sys(r&&r.ok?'💾 랭킹 링크 저장됨 (다시 연결)':'저장 실패: '+((r&&r.err)||'?')));};
 {const i=$('tickerIdle');if(i)i.value=window.TICKER_IDLE||'';}
 $('tickerIdleClear').onclick=e=>{e.stopPropagation();if(!confirm('전광판 글자를 지울까요?'))return;$('tickerIdle').value='';socket.emit('setTickerIdle',{token:adminToken,text:''},r=>sys(r&&r.ok?'🗑 전광판 글자 지움':'실패: '+((r&&r.err)||'?')));};
 $('tickerIdleSave').onclick=e=>{e.stopPropagation();socket.emit('setTickerIdle',{token:adminToken,text:$('tickerIdle').value},r=>sys(r&&r.ok?'💾 전광판 글자 저장됨 (모두에게 반영)':'저장 실패: '+((r&&r.err)||'?')));};
 if(adminToken)socket.emit('getTicker',adminToken,r=>{const j=$('rankUrl');if(r&&r.ok&&j&&document.activeElement!==j)j.value=r.rankUrl||'';});
 $('presetSave').onclick=e=>{e.stopPropagation();const list=[...E.querySelectorAll('.prow:not(.trow)')].map(r=>({name:r.querySelector('.pn').value,url:r.querySelector('.pu').value}));socket.emit('setPresets',{token:adminToken,list},r=>sys(r&&r.ok?'💾 프리셋 저장됨 (모두에게 반영)':'저장 실패: '+((r&&r.err)||'?')));};}
socket.on('presets',p=>{PRESETS=p||[];renderPresets();});
socket.on('boards',b=>{window.BOARDS=b;window.setBoards&&window.setBoards(b);window.renderBoardsUi&&window.renderBoardsUi();});socket.on('ranking',r=>{window.setRanking&&window.setRanking(r);});socket.on('tickerIdle',t=>{window.setTickerIdle&&window.setTickerIdle(t);const i=$('tickerIdle');if(i&&document.activeElement!==i)i.value=t||'';});socket.on('donations',l=>{window.setDonations&&window.setDonations(l);});

/* 관리자: 채팅 기록 전체 삭제 (서버 기록 + 모든 사람 채팅창) */
setInterval(()=>{const b=$('chatClear');if(b)b.style.display=adminToken?'':'none';},800);
$('chatClear').addEventListener('click',e=>{e.stopPropagation();e.preventDefault();if(!adminToken||!confirm('모든 사람의 채팅 기록을 지울까요?'))return;socket.emit('clearChat',{token:adminToken},r=>{if(!r||!r.ok){sys('채팅 지우기 실패: '+((r&&r.err)||'관리자 다시 로그인'));}});});
['pointerdown','touchstart','mousedown'].forEach(ev=>$('chatClear').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
socket.on('chatCleared',()=>{$('msgs').innerHTML='';sys('🧹 채팅 기록이 지워졌어요');});

/* 🚕 택시 '집으로 돌아가기' = 게임 종료 (서버에서 바로 퇴장 처리, 유령 안 남음) */
function goHome(){if(confirm('집으로 돌아갈까요? (게임에서 나가요)'))exitNight();}
function exitNight(){if(window.BYE)return;window.setPhotoMode?.(false);window.BYE=true;
 /* 다음 접속 땐 처음부터 (이름·캐릭터 창). 외형(profile)은 창에 미리 채워지도록 유지 */
 try{['lastState','joinedAt'].forEach(k=>{localStorage.removeItem(k);sessionStorage.removeItem(k);});}catch(e){}
 try{audio.pause();yt&&yt.pauseVideo&&yt.pauseVideo();}catch(e){}
 const end=()=>{if(window._byeDone)return;window._byeDone=true;try{socket.disconnect();}catch(e){}
  const d=document.createElement('div');d.id='byeScreen';d.innerHTML='<div class="bx"><div class="bt">🚕 안녕히 가세요!</div><div class="bs">오늘 밤도 즐거우셨나요? 또 놀러 오세요 ✨</div><button type="button">다시 들어가기</button></div>';document.body.appendChild(d);d.querySelector('button').onclick=()=>location.reload();};
 socket.timeout(1500).emit('bye',()=>end());setTimeout(end,1600);}
window.goHome=goHome;

/* ---------- 🎱 당구: 탑뷰 화면에서 직접 조준(큐볼 주위로 돌리기) + 파워바 드래그 → 놓으면 샷 ---------- */
let SHARED=[0,1].map(t=>({t,max:t?2:4,kind:t?'carom':'pool',goal:10,balls:t?POOL.rackCarom():POOL.rack(),players:[],turn:0,scores:{},msg:''})),POOLT_I=0,PRAC=true,PRACS=null,POOLS=SHARED[0],poolAnim=null;
const poolMe=()=>PRAC?0:POOLS.players.findIndex(p=>p.id===myId),poolMyTurn=()=>{const i=poolMe();return i>=0&&POOLS.turn===i&&!POOLS.over&&!poolAnim;};
const isCar=()=>POOLS.kind==='carom',cueN=()=>isCar()&&!PRAC?POOLS.turn%2:0;
let poolMode=localStorage.getItem('caromMode')==='3'?'3':'4',pocketMode=localStorage.getItem('pocketMode')==='s'?'s':'8';const selMode=()=>POOLT_I?poolMode:pocketMode;const curMode=()=>POOLS.mode||(isCar()?'4':'8');const modeName=m=>m==='s'?'스트레이트':m==='8'?'8볼':m+'구';
const poolNewPrac=()=>({t:-1,tab:POOLT_I,kind:POOLT_I?'carom':'pool',mode:selMode(),sc:0,balls:POOLT_I?POOL.rackCarom(poolMode):POOL.rack(),players:[{id:myId,nick:me.nick||'나'}],turn:0,scores:{},msg:'연습 중',practice:true});
const poolIn=()=>SHARED.findIndex(S=>S.players.some(p=>p.id===myId));
function poolPlay(before,a,p,final,mine,t,op){const SR=POOL.simulate(before,a,p,{frames:true,...(op||{})}),fr=SR.frames,EVS=SR.ev||[];let ei=0;if(document.getElementById('poolUI')&&((t<0&&PRAC)||(!PRAC&&t===POOLT_I)))poolSfx('cue',p);const anim={balls:before,fr:null};const vis=()=>document.getElementById('poolUI')&&((t<0&&PRAC)||(!PRAC&&t===POOLT_I));if(vis())poolAnim=anim;const t0=performance.now();
 const step=()=>{const i=Math.floor((performance.now()-t0)/1000*60);{const ui=vis();let fac=ui?1:0;if(!ui&&t>=0&&window.POOLT&&!document.getElementById('poolUI')){const q=POOLT[t]||POOLT[0],pp=rig.object3D.position,dd=Math.hypot(q.x-pp.x,q.z-pp.z);fac=dd<7?Math.pow(1-dd/7,1.5)*.8:0;}let n=0;while(ei<EVS.length&&EVS[ei].f<=i){const e=EVS[ei++];if(fac>0&&n<4){poolSfx(e.k,e.g*fac);n++;}}}if(i>=fr.length){if(poolAnim===anim)poolAnim=null;if(t>=0){SHARED[t]=final;window.poolRender&&window.poolRender(final.balls,t);if(!PRAC&&t===POOLT_I)POOLS=final;}else PRACS=final,POOLS=PRAC?final:POOLS;poolDraw();
   if(final.over&&t>=0){const best=final.over.win;window.poolWinner&&window.poolWinner('🏆 우승: '+best,t);if(mine)poolBanner(final);}else if(mine&&final.msg)sys('🎱 '+final.msg);return;}
  anim.fr=fr[i];if(t>=0)window.poolRenderFrame&&window.poolRenderFrame(before,fr[i],t);if(poolAnim===anim)poolDraw();requestAnimationFrame(step);};step();}
socket.on('poolState',st=>{const t=st.t||0;st._dl=st.left?performance.now()+st.left:0;SHARED[t]=st;if(!poolAnim)window.poolRender&&window.poolRender(st.balls,t);if(!PRAC&&t===POOLT_I&&!poolAnim)POOLS=st;
 if(!PRAC&&t===POOLT_I&&!st.players.some(p=>p.id===myId)&&document.getElementById('poolUI')){PRAC=true;if(!PRACS||PRACS.tab!==POOLT_I)PRACS=poolNewPrac();POOLS=PRACS;}poolDraw();});
socket.on('poolShot',d=>{const t=d.state.t||0;d.state._dl=d.state.left?performance.now()+d.state.left:0;poolPlay(d.before,d.a,d.p,d.state,d.state.players.some(p=>p.id===myId),t,{cue:d.cue||0,carom:!!d.carom,sx:d.sx||0,sy:d.sy||0});});
socket.on('poolStart',d=>{POOLT_I=(d&&d.t)||0;PRAC=false;POOLS=SHARED[POOLT_I];if(!document.getElementById('poolUI'))poolOpen(POOLT_I,true);poolDraw();});
socket.on('poolWin',st=>{const t=st.t||0;SHARED[t]=st;if(!PRAC&&t===POOLT_I)POOLS=st;window.poolWinner&&window.poolWinner('🏆 우승: '+st.over.win,t);if(st.players.some(p=>p.id===myId))poolBanner(st);poolDraw();});
socket.on('poolEnded',d=>{sys('🎱 '+(d&&d.msg||'같이 치기가 끝났어요'));});
socket.on('poolChallengeResult',d=>{if(d&&d.msg)sys('🎱 '+d.msg);});
socket.on('poolInvite',d=>{const old=document.getElementById('poolInv');if(old)old.remove();const o=document.createElement('div');o.id='poolInv';let left=d.sec||20;
 o.innerHTML=`<div class="pih">🎱 같이 치기 신청</div><div><b>${esc(d.nick)}</b>님이 ${d.kind==='carom'?(d.mode||'4')+'구':'포켓볼 '+modeName(d.mode||'8')} 같이 치자고 해요</div><div class="pit"></div><div class="pib"><button type="button" class="ok">수락</button><button type="button" class="no">거절</button></div>`;document.body.appendChild(o);
 const tk=()=>{o.querySelector('.pit').textContent=`${left}초 안에 답해 주세요`;};tk();const iv=setInterval(()=>{left--;tk();if(left<=0)done(false,true);},1000);
 function done(acc,silent){clearInterval(iv);o.remove();if(silent)return;socket.emit('poolAnswer',{from:d.from,accept:acc},r=>{if(r&&!r.ok&&r.err)sys('🎱 '+r.err);});}
 o.querySelector('.ok').onclick=()=>done(true);o.querySelector('.no').onclick=()=>done(false);});
socket.on('poolInviteGone',()=>{const o=document.getElementById('poolInv');if(o)o.remove();});
function poolInviteUI(){if(document.getElementById('poolPick'))return;const S=SHARED[POOLT_I];const mine=S.players.some(p=>p.id===myId);const room=(S.max||4)-Math.max(S.players.length,1);
 if(S.players.length&&!mine)return sys('🎱 게임 중이에요 — 대기열에 들어가세요');if(mine&&S.shots>0)return sys('🎱 게임이 이미 시작됐어요');if(room<=0)return sys('🎱 만석 (4명)');
 const busy=new Set(SHARED.flatMap(x=>x.players.map(p=>p.id).concat((x.queue||[]).map(q=>q.id))));const TQ=(window.POOLT||[])[POOLT_I]||{x:-9,z:-8.9};const L=Object.entries(others).filter(([id,o])=>{if(!o.data||!o.data.nick||o.gone||busy.has(id))return false;const q=o.el.object3D.position;const dd=(window.POOLT||[]).map(T=>Math.hypot(q.x-T.x,q.z-T.z));return dd[POOLT_I]<=3&&!dd.some((v,i)=>i!==POOLT_I&&v<dd[POOLT_I]);});
 const o=document.createElement('div');o.id='poolPick';o.innerHTML=`<div class="pih">🎱 같이 치기 신청 (${modeName(selMode())}) <button type="button" class="x">✕</button></div><div class="pis">이 테이블 근처에 있는 사람만 보여요 · 최대 ${room}명 더</div><div class="pil">${L.length?L.map(([id,q])=>`<label><input type="checkbox" value="${id}"> ${esc(q.data.nick)}</label>`).join(''):'<i>이 테이블 근처에 신청할 수 있는 사람이 없어요</i>'}</div><div class="pib"><button type="button" class="ok">신청 보내기</button></div>`;
 document.getElementById('poolUI').appendChild(o);o.querySelector('.x').onclick=()=>o.remove();
 o.querySelectorAll('input').forEach(c=>c.onchange=()=>{const n=o.querySelectorAll('input:checked').length;if(n>room){c.checked=false;sys(`🎱 최대 ${room}명까지`);}});
 o.querySelector('.ok').onclick=()=>{const ids=[...o.querySelectorAll('input:checked')].map(c=>c.value);if(!ids.length)return sys('🎱 한 명 이상 골라 주세요');
  ids.forEach(to=>socket.emit('poolChallenge',{t:POOLT_I,to,mode:selMode()},r=>{if(r&&!r.ok&&r.err)sys('🎱 '+r.err);}));sys(`🎱 같이 치기 신청 보냄 (${ids.length}명) · 20초 기다려요`);o.remove();};}
function poolBanner(f){const W=new Set(String(f.over.win).split(', '));const rows=f.players.map(p=>({nick:p.nick,sc:f.scores[p.id]||0,r:W.has(p.nick)?'🏆 우승':'패'})).sort((x,y)=>(y.r==='🏆 우승')-(x.r==='🏆 우승')||y.sc-x.sc).concat((f.forfeits||[]).map(q=>({nick:q.nick,sc:q.score,r:'🏳 기권패'})));
 const o=document.createElement('div');o.id='poolWin';o.innerHTML=`<div class="pw1">🏆 우승: ${esc(f.over.win)}</div>`+rows.map(x=>`<div class="${x.r==='🏆 우승'?'w':''}">${x.r} · ${esc(x.nick)} — ${x.sc}${f.kind==='carom'||f.mode==='s'?'점':'개'}</div>`).join('')+`<div class="pw2">${esc(f.msg||'')}</div>`;document.body.appendChild(o);setTimeout(()=>o.remove(),6000);}
const CAROM3_RULES='· 2명 대결 (신청한 사람 흰 공 vs 받은 사람 노란 공), 공 3개 (흰·노랑·빨강)<br>· 내 공으로 상대 공과 빨간 공을 모두 맞히고, 두 번째 공을 맞히기 전에 쿠션을 3번 이상 닿으면 +1점, 한 번 더<br>· 못 하면 차례 넘김 (감점 없음)<br>· 10점 먼저 내면 우승<br>· 당점: 위=밀어치기, 아래=끌어치기, 좌우=회전 (쿠션 각도 바뀜)<br>· 한 차례 15초, 넘기면 다음 사람<br>· 새 게임은 모두 동의해야 시작<br>· 게임 중 나가면 기권패';
const CAROM_RULES='· 2명 대결 (신청한 사람 흰 공 vs 받은 사람 노란 공), 다른 사람은 대기열<br>· 내 공으로 빨간 공 2개를 한 번에 맞히면 +1점, 한 번 더<br>· 상대 공(흰/노랑)을 맞히면 파울 -1점, 차례 넘김<br>· 빨간 공 하나만 맞히거나 못 맞히면 차례 넘김<br>· 10점 먼저 내면 우승<br>· 당점: 위=밀어치기, 아래=끌어치기, 좌우=회전 (쿠션 각도 바뀜)<br>· 한 차례 15초, 넘기면 다음 사람<br>· 새 게임은 모두 동의해야 시작<br>· 게임 중 나가면 기권패';
const STRAIGHT_RULES='· 2~4명이 차례대로 친다<br>· 아무 공이나 넣으면 1개=1점 (8번도 1점), 넣으면 한 번 더<br>· 못 넣으면 다음 사람<br>· 파울 = 흰 공이 아무 공도 못 맞히거나 구멍에 빠짐 → -1점, 차례 넘김, 다음 사람이 흰 공을 원하는 곳에 놓고 침<br>· 8점 먼저 내면 우승 (공이 다 떨어지면 점수 많은 사람 우승)<br>· 당점: 위=밀어치기, 아래=끌어치기, 좌우=회전<br>· 한 차례 15초, 넘기면 다음 사람<br>· 새 게임은 모두 동의해야 시작<br>· 게임 중 나가면 기권패';
const POOL_RULES='· 2~4명이 차례대로 (2명 이상이면 1·3번째 vs 2·4번째 편)<br>· 처음 공을 넣은 편이 그 공 종류로 정해짐: 솔리드(1~7) 또는 스트라이프(9~15)<br>· 내 편 공을 아무 포켓에나 넣으면 한 번 더, 못 넣으면 다음 사람<br>· 내 공을 다 넣은 뒤 8번 공을 아무 포켓에 넣으면 승리<br>· 8번 공을 먼저 넣으면(또는 흰 공과 같이 빠지면) 패배<br>· 파울 = 흰 공이 아무 공도 못 맞히거나 구멍에 빠짐 → 차례 넘김, 다음 사람이 흰 공을 원하는 곳에 놓고 침<br>· 당점: 위=밀어치기, 아래=끌어치기, 좌우=회전<br>· 한 차례 15초, 넘기면 다음 사람<br>· 새 게임은 모두 동의해야 시작<br>· 게임 중 나가면 기권패';
let PAC=null;function poolSfx(k,g=1){if(muted||g<=0)return;try{PAC=PAC||new (window.AudioContext||window.webkitAudioContext)();if(PAC.state==='suspended')PAC.resume();const A=PAC,t=A.currentTime,out=A.createGain();out.connect(A.destination);
 const vol=Math.min(1,.15+.85*g)*(window.OUTSIDE?.7:1);const tone=(f,f2,d,type,v)=>{const o=A.createOscillator(),gg=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);gg.gain.setValueAtTime(v*vol,t);gg.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(gg);gg.connect(out);o.start(t);o.stop(t+d+.02);};
 const noise=(d,fq,v)=>{const b=A.createBuffer(1,Math.ceil(A.sampleRate*d),A.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=(Math.random()*2-1)*Math.pow(1-i/c.length,3);const s=A.createBufferSource();s.buffer=b;const f=A.createBiquadFilter();f.type='bandpass';f.frequency.value=fq;const gg=A.createGain();gg.gain.value=v*vol;s.connect(f);f.connect(gg);gg.connect(out);s.start(t);};
 if(k==='cue'){noise(.05,2500,.9);tone(320,120,.08,'triangle',.5);}else if(k==='ball'){tone(2400,1900,.05,'sine',.55);noise(.03,4000,.6);}else if(k==='cush'){tone(140,70,.12,'sine',.6);noise(.06,500,.4);}else if(k==='pocket'){tone(220,70,.25,'triangle',.6);noise(.18,350,.5);setTimeout(()=>{try{tone(160,90,.12,'sine',.35);}catch(e){}},140);}}catch(e){}}
window.poolSfx=poolSfx;
const poolRev=()=>localStorage.getItem('poolAimRev')!=='0';const poolHintTxt=()=>matchMedia('(pointer:fine)').matches?'🖱 조준 · 클릭 유지 → 놓으면 샷':poolRev()?'손가락 쪽이 큐 · 바 당겼다 놓으면 샷':'끄는 쪽으로 조준 · 바 당겼다 놓으면 샷';
let poolAim=0,poolPow=0,poolHold=false,poolSX=0,poolSY=0;
function poolSfxSend(t,a,p,op){try{const r=POOL.simulate(POOL.clone(PRACS.balls),a,p,{frames:true,...op});const e=[[0,'cue',p]].concat((r.ev||[]).slice(0,39).map(x=>[Math.round(x.f/60*1000),x.k,+x.g.toFixed(2)]));socket.emit('poolSfx',{t,e});}catch(_){}}
socket.on('poolSfx',d=>{if(!window.POOLT||!d||!d.e||document.getElementById('poolUI'))return;const q=POOLT[d.t]||POOLT[0],pp=rig.object3D.position,dd=Math.hypot(q.x-pp.x,q.z-pp.z);if(dd>7)return;const fac=Math.pow(1-dd/7,1.5)*.8;d.e.forEach(([ms,k,g])=>setTimeout(()=>poolSfx(k,g*fac),ms));});
function poolShootLocal(a,p){poolSfxSend(POOLT_I,a,p,PRACS.kind==='carom'?{carom:true,cue:0,sx:poolSX,sy:poolSY}:{sx:poolSX,sy:poolSY});if(PRACS.kind==='carom'){const before=POOL.clone(PRACS.balls);const r=POOL.simulate(POOL.clone(before),a,p,{carom:true,cue:0,sx:poolSX,sy:poolSY});const f={...PRACS,balls:r.balls};
  if(PRACS.mode==='3'){if(r.hits.includes(1)&&r.hits.includes(2)&&r.c2>=3){f.sc=(PRACS.sc||0)+1;f.msg=`👍 3쿠션 성공! +1 (${f.sc}점)`;}else f.msg=r.hits.length>=2?`공 2개 맞힘, 쿠션 ${r.c2}번 (3번 필요)`:r.hits.length?'공 하나만 맞음':'안 맞음';}
  else if(r.hits.includes(1)){f.msg='노란 공 맞힘 (실전이면 파울 -1)';}else if(r.hits.includes(2)&&r.hits.includes(3)){f.sc=(PRACS.sc||0)+1;f.msg=`👍 빨간 공 둘 다! +1 (${f.sc}점)`;}else f.msg=r.hits.length?'빨간 공 하나만 맞음':'안 맞음';
  poolPlay(before,a,p,f,false,-1,{carom:true,cue:0,sx:poolSX,sy:poolSY});return;}
 const before=POOL.clone(PRACS.balls);const r=POOL.simulate(POOL.clone(before),a,p,{sx:poolSX,sy:poolSY});const pk=r.pocketed;const f={...PRACS,balls:r.balls,msg:'연습 중',bih:pk.includes(0)||r.firstHit===null,shots:(PRACS.shots||0)+1,groups:{...(PRACS.groups||{})}};
 {const ob=pk.filter(n=>n&&n!==8);if(PRACS.mode!=='s'&&f.groups[0]===undefined&&ob.length&&!pk.includes(0)&&(PRACS.shots||0)>0){const g=ob[0]<8?'solid':'stripe';f.groups={0:g,1:g==='solid'?'stripe':'solid'};}}
 if(pk.includes(0)){POOL.spotCue(f.balls);f.msg='파울: 흰 공 빠짐 → 🖐 원하는 곳에 놓기';}else if(r.firstHit===null)f.msg='파울: 아무 공도 못 맞힘 → 🖐 원하는 곳에 놓기';else if(pk.length)f.msg=`${pk.length}개 들어감!`;
 if((PRACS.mode!=='s'&&pk.includes(8))||f.balls.filter(o=>!o.in&&o.n).length===0){f.msg+=' · 새로 배치';setTimeout(()=>{if(PRACS===f){PRACS=poolNewPrac();if(PRAC)POOLS=PRACS;poolDraw();}},2000);}
 poolPlay(before,a,p,f,false,-1,{sx:poolSX,sy:poolSY});}
function poolOpen(t,shared){if(document.getElementById('poolUI'))return;if(t===undefined){const ps=window.POOLT||[];let bi=0,bd=1e9;
  const rig=document.getElementById('rig');const pp=rig?rig.object3D.position:{x:0,z:0};ps.forEach((q,i)=>{const d=Math.hypot(q.x-pp.x,q.z-pp.z);if(d<bd){bd=d;bi=i;}});t=bi;}
 POOLT_I=t;const inT=poolIn();if(inT>=0){POOLT_I=inT;PRAC=false;POOLS=SHARED[inT];}else{PRAC=true;if(!PRACS||PRACS.tab!==POOLT_I)PRACS=poolNewPrac();POOLS=PRACS;}
 const o=document.createElement('div');o.id='poolUI';
 o.innerHTML='<div class="ph"><span id="poolStat"></span></div><div id="poolHud"></div><canvas id="poolCv" width="1200" height="660"></canvas><div class="pbw"><div id="poolBar"><div id="poolFill"></div><span id="poolHint"></span></div></div><div class="pbtn"><button type="button" id="poolJoin">🎱 같이</button><button type="button" id="poolMode"></button><button type="button" id="poolCtl">조작변경</button><button type="button" id="poolRule">❓ 규칙</button><button type="button" id="poolNew">🔄 새로</button><button type="button" id="poolClose">닫기</button></div><div id="poolRules"></div><div id="poolSpin"><canvas width="120" height="120"></canvas><div>당점</div></div>';
 document.body.appendChild(o);const cv=o.querySelector('#poolCv');window.POOL_DUCK=.3;applyVolume();
 if(matchMedia('(max-width:700px)').matches)o.classList.add('narrow');o.querySelector('#poolHint').textContent=poolHintTxt();
 {const sc=o.querySelector('#poolSpin canvas');const setS=e=>{const b=sc.getBoundingClientRect();let x=((e.clientX-b.left)/b.width-.5)*2/.8,y=-((e.clientY-b.top)/b.height-.5)*2/.8;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}if(l<.15){x=0;y=0;}poolSX=x;poolSY=y;poolDraw();};sc.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();sc.setPointerCapture(e.pointerId);sc._d=1;setS(e);});sc.addEventListener('pointermove',e=>{if(sc._d)setS(e);});sc.addEventListener('pointerup',()=>sc._d=0);}
 {const cb=o.querySelector('#poolCtl');if(matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches)cb.style.display='none';cb.onclick=()=>{localStorage.setItem('poolAimRev',poolRev()?'0':'1');o.querySelector('#poolHint').textContent=poolHintTxt();sys(poolRev()?'🎱 조작: 손가락 쪽이 큐 (기본)':'🎱 조작: 끄는 쪽으로 샷');};}
 o.querySelector('#poolMode').onclick=()=>{if(!PRAC)return sys('🔴 게임 중엔 모드를 못 바꿔요');if(POOLT_I){poolMode=poolMode==='4'?'3':'4';localStorage.setItem('caromMode',poolMode);}else{pocketMode=pocketMode==='8'?'s':'8';localStorage.setItem('pocketMode',pocketMode);}PRACS=poolNewPrac();POOLS=PRACS;poolDraw();};
 o.querySelector('#poolJoin').onclick=()=>{const S=SHARED[POOLT_I],mine=S.players.some(p=>p.id===myId),qi=(S.queue||[]).findIndex(q=>q.id===myId);
  if(qi>=0)return socket.emit('poolQueue',{t:POOLT_I,join:false},()=>sys('🎱 대기 취소'));if(S.players.length&&!mine)return socket.emit('poolQueue',{t:POOLT_I,join:true},r=>{if(r&&r.ok)sys(`🎱 대기 ${r.pos}번째 — 이번 게임 끝나면 시작`);else if(r&&r.err)sys('🎱 '+r.err);});poolInviteUI();};o.querySelector('#poolRule').onclick=()=>{o.querySelector('#poolRules').classList.toggle('on');poolDraw();};
 const toTable=e=>{const b=cv.getBoundingClientRect(),sx=(e.clientX-b.left)/b.width*1200,sy=(e.clientY-b.top)/b.height*660;return[(sx-600)/POOLK,(sy-330)/POOLK];};
 const aim=e=>{if(!poolMyTurn())return;const c=POOLS.balls.find(q=>q.n===cueN());const [x,y]=toTable(e);poolAim=(e.pointerType==='mouse'||!poolRev())?Math.atan2(y-c.y,x-c.x):Math.atan2(c.y-y,c.x-x); /* 모바일: 손가락 쪽에 큐, 반대 방향으로 샷 */poolDraw();};
 const canPlace=()=>!isCar()&&POOLS.bih&&poolMyTurn();const cueB=()=>POOLS.balls.find(q=>q.n===0);
 const placeMove=e=>{const c=cueB();let [x,y]=toTable(e);x=Math.max(-POOL.L/2+POOL.R,Math.min(POOL.L/2-POOL.R,x));y=Math.max(-POOL.Wd/2+POOL.R,Math.min(POOL.Wd/2-POOL.R,y));c.x=x;c.y=y;c.in=false;poolDraw();};
 const placeEnd=()=>{cv._p=false;const c=cueB();if(POOLS.balls.some(o=>o.n!==0&&!o.in&&Math.hypot(o.x-c.x,o.y-c.y)<2*POOL.R+.002)){c.x=cv._p0[0];c.y=cv._p0[1];poolDraw();return sys('🖐 다른 공과 겹쳐요');}
  if(!PRAC)socket.emit('poolPlace',{t:POOLT_I,x:c.x,y:c.y},r=>{if(r&&!r.ok){c.x=cv._p0[0];c.y=cv._p0[1];poolDraw();if(r.err)sys('🖐 '+r.err);}});};
 cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);if(canPlace()){const c=cueB(),[x,y]=toTable(e);if(Math.hypot(x-c.x,y-c.y)<POOL.R*3.5){cv._p=true;cv._p0=[c.x,c.y];placeMove(e);return;}}if(e.pointerType==='mouse'){if(e.button!==0)return;aim(e);if(!poolMyTurn())return sys('🎱 아직 차례가 아니에요');poolHold=true;cv._m=true;const t0=performance.now();const up=()=>{if(!cv._m)return;const ph=((performance.now()-t0)/1300)%2;poolPow=ph<1?ph:2-ph;poolDraw();requestAnimationFrame(up);};up();return;}cv._d=true;aim(e);});
 cv.addEventListener('pointermove',e=>{if(cv._p)return placeMove(e);if(cv._d||e.pointerType==='mouse')aim(e);});cv.addEventListener('pointerup',e=>{if(cv._p)return placeEnd();cv._d=false;if(cv._m){cv._m=false;rel();}});cv.addEventListener('pointercancel',()=>{cv._d=false;if(cv._m){cv._m=false;poolHold=false;poolPow=0;poolDraw();}});
 const bar=o.querySelector('#poolBar'),setP=e=>{const b=bar.getBoundingClientRect();poolPow=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width));poolDraw();};
 bar.addEventListener('pointerdown',e=>{e.preventDefault();if(!poolMyTurn()){sys('🎱 아직 차례가 아니에요');return;}bar.setPointerCapture(e.pointerId);poolHold=true;setP(e);});
 bar.addEventListener('pointermove',e=>{if(poolHold)setP(e);});
 const rel=()=>{if(!poolHold)return;poolHold=false;const p=poolPow;poolPow=0;poolDraw();if(p<.03)return;if(PRAC)poolShootLocal(poolAim,p);else socket.emit('poolShoot',{t:POOLT_I,a:poolAim,p,sx:poolSX,sy:poolSY},r=>{if(r&&!r.ok&&r.err)sys('🎱 '+r.err);});};
 bar.addEventListener('pointerup',rel);bar.addEventListener('pointercancel',()=>{poolHold=false;poolPow=0;poolDraw();});
 o.querySelector('#poolClose').onclick=()=>poolClose();o.querySelector('#poolNew').onclick=()=>{if(!PRAC)return socket.emit('poolNew',{t:POOLT_I},()=>{});PRACS=poolNewPrac();POOLS=PRACS;poolDraw();};poolDraw();}
function poolClose(auto){const o=document.getElementById('poolUI');if(!o)return;o.remove();window.POOL_DUCK=1;applyVolume();socket.emit('poolLeave');PRAC=true;poolAnim=null;}
window.poolOpen=poolOpen;window.poolClose=poolClose;setInterval(()=>{if(!PRAC&&document.getElementById('poolUI')&&!poolAnim)poolDraw();},500);
const POOLK=1200/(POOL.L+.3);
function poolDraw(){const cv=document.getElementById('poolCv');if(!cv)return;const c=cv.getContext('2d'),K=POOLK,X=x=>600+x*K,Y=y=>330+y*K;
 c.fillStyle='#4a240c';c.fillRect(0,0,1200,660);c.fillStyle=isCar()?'#1d4fa8':'#0f6b3a';c.fillRect(X(-POOL.L/2),Y(-POOL.Wd/2),POOL.L*K,POOL.Wd*K);
 c.fillStyle='#000';if(!isCar())POOL.POCKETS.forEach(([x,y])=>{c.beginPath();c.arc(X(x),Y(y),POOL.PR*K,0,7);c.fill();});
 c.strokeStyle='rgba(255,255,255,.15)';c.beginPath();c.moveTo(X(-POOL.L/4),Y(-POOL.Wd/2));c.lineTo(X(-POOL.L/4),Y(POOL.Wd/2));c.stroke();
 const COL=n=>isCar()?['#f4f1e6','#f2c418','#d12a1f','#d12a1f'][n]:['#f4f1e6','#f2c418','#1f4fd1','#d12a1f','#5a2a9a','#ff7a1a','#1f8a3a','#8a1a1a','#111'][n<=8?n:n-8];
 const B=poolAnim&&poolAnim.fr?poolAnim.balls.map((o,i)=>({n:o.n,in:!poolAnim.fr[i],x:poolAnim.fr[i]?poolAnim.fr[i][0]:0,y:poolAnim.fr[i]?poolAnim.fr[i][1]:0})):POOLS.balls;
 const cue=B.find(o=>o.n===cueN()&&!o.in);if(cue&&!isCar()&&POOLS.bih&&poolMyTurn()){c.strokeStyle='#3cff8a';c.lineWidth=4;c.setLineDash([6,6]);c.beginPath();c.arc(X(cue.x),Y(cue.y),POOL.R*K*2.2,0,7);c.stroke();c.setLineDash([]);}
 if(poolMyTurn()&&cue&&!cue.in){/* 조준선: 처음 맞는 공/쿠션까지 + 맞은 뒤 갈 방향 (나만 보임) */const dx=Math.cos(poolAim),dy=Math.sin(poolAim);let tmin=3,hit=null;
  for(const o of B){if(o===cue||o.in)continue;const ox=o.x-cue.x,oy=o.y-cue.y,t=ox*dx+oy*dy;if(t<=0)continue;const d2=ox*ox+oy*oy-t*t,rr=4*POOL.R*POOL.R;if(d2>rr)continue;const th=t-Math.sqrt(rr-d2);if(th<tmin){tmin=th;hit=o;}}
  const tx=dx>0?(POOL.L/2-POOL.R-cue.x)/dx:dx<0?(-POOL.L/2+POOL.R-cue.x)/dx:9,ty=dy>0?(POOL.Wd/2-POOL.R-cue.y)/dy:dy<0?(-POOL.Wd/2+POOL.R-cue.y)/dy:9;let wall=null;if(Math.min(tx,ty)<tmin){tmin=Math.min(tx,ty);hit=null;wall=tx<ty?'x':'y';}
  const gx=cue.x+dx*tmin,gy=cue.y+dy*tmin;const dl=(x0,y0,x1,y1,col,w)=>{c.setLineDash([8,8]);c.strokeStyle=col;c.lineWidth=w||3;c.beginPath();c.moveTo(X(x0),Y(y0));c.lineTo(X(x1),Y(y1));c.stroke();c.setLineDash([]);};
  dl(cue.x,cue.y,gx,gy,'rgba(255,255,255,.75)');c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=2;c.beginPath();c.arc(X(gx),Y(gy),POOL.R*K,0,7);c.stroke();
  const LN=.38;
  if(hit){const nx=(hit.x-gx)/(2*POOL.R),ny=(hit.y-gy)/(2*POOL.R),dn=dx*nx+dy*ny;dl(hit.x,hit.y,hit.x+nx*LN*(.4+dn),hit.y+ny*LN*(.4+dn),'rgba(255,230,90,.9)');
   let cx=dx-dn*nx,cy=dy-dn*ny;cx+=dx*poolSY*.55*dn;cy+=dy*poolSY*.55*dn;const cl=Math.hypot(cx,cy);if(cl>.03)dl(gx,gy,gx+cx/cl*LN*Math.min(1,cl+.2),gy+cy/cl*LN*Math.min(1,cl+.2),'rgba(150,220,255,.85)');}
  else if(wall){const r0x=wall==='x'?-dx:dx,r0y=wall==='y'?-dy:dy,an=poolSX*.32,rx=r0x*Math.cos(an)-r0y*Math.sin(an),ry=r0x*Math.sin(an)+r0y*Math.cos(an);dl(gx,gy,gx+rx*LN,gy+ry*LN,'rgba(150,220,255,.85)');}
  /* 큐대 (파워만큼 뒤로) */const back=POOL.R*1.5+.04+poolPow*.35;c.strokeStyle='#e0c090';c.lineWidth=10;c.lineCap='round';c.beginPath();c.moveTo(X(cue.x-dx*back),Y(cue.y-dy*back));c.lineTo(X(cue.x-dx*(back+1.1)),Y(cue.y-dy*(back+1.1)));c.stroke();
  c.strokeStyle='#2a6aff';c.lineWidth=10;c.beginPath();c.moveTo(X(cue.x-dx*back),Y(cue.y-dy*back));c.lineTo(X(cue.x-dx*(back+.03)),Y(cue.y-dy*(back+.03)));c.stroke();}
 for(const o of B){if(o.in)continue;const x=X(o.x),y=Y(o.y),r=POOL.R*K;c.fillStyle=o.n>8?'#fff':COL(o.n);c.beginPath();c.arc(x,y,r,0,7);c.fill();if(o.n>8){c.fillStyle=COL(o.n);c.fillRect(x-r,y-r*.5,r*2,r);}
  if(o.n){c.fillStyle='#fff';c.beginPath();c.arc(x,y,r*.45,0,7);c.fill();c.fillStyle='#000';c.font=`bold ${Math.round(r*.6)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(o.n,x,y+1);}}
 {const H=document.getElementById('poolHud');if(H){const B0=POOLS.balls,left=B0.filter(o=>!o.in&&o.n!==0),objL=left.filter(o=>o.n!==8).length,eightIn=!left.some(o=>o.n===8);
  const CAR=isCar(),myB=CAR&&!PRAC?(POOLS.players.findIndex(p=>p.id===myId)%2?'노란':'흰'):'흰';const ST=!CAR&&curMode()==='s';const GN=g=>g==='solid'?'솔리드(1~7)':'스트라이프(9~15)';const myT=PRAC?0:(POOLS.players.findIndex(p=>p.id===myId)<0?-1:POOLS.players.findIndex(p=>p.id===myId)%2),myG=(POOLS.groups||{})[myT],myLeft=myG?left.filter(o=>(myG==='solid'?o.n<8:o.n>8)).length:0;const tgt=ST?`🎯 아무 공 넣기 (1개=1점)${PRAC?'':' · 8점'}`:CAR?(curMode()==='3'?`🎯 ${myB} 공: 상대 공+빨강, 쿠션 3번`:`🎯 ${myB} 공: 빨간 공 2개 맞히기`)+(PRAC?'':' · '+(POOLS.goal||10)+'점'):eightIn?'':PRAC?(objL?'🎯 8번 빼고 아무 공 ('+objL+'개)':'🎯 8번 공만 남음!'):myT<0?'':!myG?'🎯 아무 공 (넣은 종류가 내 공)':myLeft?`🎯 내 공 ${myLeft}개 남음`:'🎯 이제 8번 공!';
  if(PRAC&&CAR){H.innerHTML=`<div>🔴 ${curMode()}구 연습 · 득점 <b>${POOLS.sc||0}</b></div><div>${tgt}</div>`;}else if(PRAC){H.innerHTML=`<div>🎱 ${modeName(curMode())} 연습 · 남은 공 <b>${left.length}</b> · 넣은 공 <b>${15-left.length}</b></div><div>${tgt}</div>`;}
  else{const P=POOLS.players,sec=POOLS._dl&&!POOLS.over?Math.ceil(Math.max(0,POOLS._dl-performance.now())/1000):null;
   H.innerHTML=P.map((p,i)=>`<div class="${i===POOLS.turn?'on':''}">${i===POOLS.turn?'▶ ':''}${CAR?(i%2?'🟡':'⚪'):''}${esc(p.nick)}${p.id===myId?' (나)':''}${!CAR&&!ST&&(POOLS.groups||{})[i%2]?' '+((POOLS.groups[i%2]==='solid')?'●':'◐'):''} — <b>${POOLS.scores[p.id]||0}</b>${CAR||ST?'점':'개'}</div>`).join('')+(CAR?`<div>🔴 ${curMode()}구 대결</div><div>${tgt}</div>`:`<div>남은 공 <b>${left.length}</b> · ${tgt}</div>`)+(sec!==null&&!poolAnim?`<div class="tm${sec<=3?' hot':''}">⏱ ${sec}초 · ${P[POOLS.turn]&&P[POOLS.turn].id===myId?'내 차례!':esc((P[POOLS.turn]||{}).nick||'')+' 차례'}</div>`:'')+((POOLS.queue||[]).length?`<div class="q">대기: ${POOLS.queue.map(q=>esc(q.nick)).join(', ')}</div>`:'');}}}
 {const sc=document.querySelector('#poolSpin canvas');if(sc){const g=sc.getContext('2d');g.clearRect(0,0,120,120);g.fillStyle=isCar()&&cueN()===1?'#f2c418':'#f4f1e6';g.beginPath();g.arc(60,60,48,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.beginPath();g.moveTo(12,60);g.lineTo(108,60);g.moveTo(60,12);g.lineTo(60,108);g.stroke();g.fillStyle='#e0261a';g.beginPath();g.arc(60+poolSX*48*.8,60-poolSY*48*.8,8,0,7);g.fill();}}
 {const mb=document.getElementById('poolMode');if(mb){mb.style.display='';mb.textContent=`🔁 ${modeName(PRAC?selMode():curMode())}`;mb.disabled=!PRAC;}}
 {const H=document.getElementById('poolHud');if(H&&!isCar()&&curMode()==='8'){const T=PRAC?0:POOLS.players.findIndex(p=>p.id===myId);if(T>=0||PRAC){const t=PRAC?0:T%2,G=POOLS.groups||{},mg=G[t],og=G[1-t],B0=POOLS.balls.filter(o=>!o.in);const GN=g=>g==='solid'?'솔리드 (1~7)':'스트라이프 (9~15)';
   const COLB=n=>['#f4f1e6','#f2c418','#1f4fd1','#d12a1f','#5a2a9a','#ff7a1a','#1f8a3a','#8a1a1a','#111'][n<=8?n:n-8];const icons=g=>B0.filter(o=>g==='solid'?o.n>0&&o.n<8:o.n>8).map(o=>`<span class="mb${o.n>8?' st':''}" style="--c:${COLB(o.n)}">${o.n}</span>`).join('');
   const mine=mg?B0.filter(o=>mg==='solid'?o.n>0&&o.n<8:o.n>8).length:-1;
   const div=document.createElement('div');div.className='grp';div.innerHTML=!mg?'<div>내 공: <b>미정</b></div>':`<div>내 공: <b>${GN(mg)}</b> ${mine?icons(mg):'<b class="e8">이제 8번!</b>'}</div><div class="op">${PRAC?'나머지':'상대'}: ${GN(og)} (${B0.filter(o=>og==='solid'?o.n>0&&o.n<8:o.n>8).length}개)</div>`;H.appendChild(div);}}}
 {const H=document.getElementById('poolHud');if(H&&!isCar()&&POOLS.bih&&poolMyTurn()&&!poolAnim){const d=document.createElement('div');d.className='bih';d.textContent='🖐 흰 공을 원하는 곳에 놓으세요';H.prepend(d);}}
 const st=document.getElementById('poolStat');if(st){const P=POOLS.players,cur=P[POOLS.turn];
  st.textContent=PRAC?`혼자 연습 (나만 보여요)${POOLS.msg?' · '+POOLS.msg:''}`:``+P.map(p=>`${p.nick} ${POOLS.scores[p.id]||0}개`).join(' / ')+(cur?` · 차례: ${cur.nick}${cur.id===myId?' (나!)':''}`:'')+(!PRAC&&POOLS._dl&&!POOLS.over&&!poolAnim?` · ⏱ ${Math.ceil(Math.max(0,POOLS._dl-performance.now())/1000)}초`:'')+(POOLS.msg?` · ${POOLS.msg}`:'');}
 {const j=document.getElementById('poolJoin'),n=document.getElementById('poolNew'),S=SHARED[POOLT_I];if(j){const mine=S.players.some(p=>p.id===myId),qi=(S.queue||[]).findIndex(q=>q.id===myId),other=S.players.length&&!mine;j.disabled=!!(mine&&(S.shots>0||S.players.length>=(S.max||4)));j.textContent=qi>=0?`⏳ ${qi+1}번째·취소`:other?`🎱 대기하기${(S.queue||[]).length?'('+S.queue.length+')':''}`:mine?(S.players.length>=(S.max||4)?'🎱 만석':S.shots>0?'🎱 게임 중':'🎱 같이'):'🎱 같이';}if(n){const mine=S.players.some(p=>p.id===myId),vt=(S.votes||[]).includes(myId);n.style.display=PRAC||mine?'':'none';n.textContent=PRAC?'🔄 새로':`🔄 동의 ${(S.votes||[]).length}/${S.players.length}${vt?'✓':''}`;}
  const R=document.getElementById('poolRules');if(R)R.innerHTML=isCar()?(curMode()==='3'?(PRAC?'<b>3구 연습</b><br>· 나만 보이는 테이블<br><br><b>같이 치기 규칙</b><br>':'<b>3구 규칙</b><br>')+CAROM3_RULES:(PRAC?'<b>4구 연습</b><br>· 나만 보이는 테이블<br>· 흰 공으로 빨간 공 2개를 한 번에 맞혀 보세요<br><br><b>같이 치기 규칙</b><br>':'<b>4구 규칙</b><br>')+CAROM_RULES):(PRAC?`<b>${modeName(curMode())} 연습</b><br>· 나만 보이는 테이블, 자유롭게 연습<br>· 파울(못 맞힘/흰 공 빠짐)이면 흰 공을 원하는 곳에 놓고 다시 쳐요<br>· 공을 다 넣으면${curMode()==='8'?' (또는 8번이 들어가면)':''} 새로 배치<br><br><b>같이 치기 규칙</b><br>`:`<b>${modeName(curMode())} 규칙</b><br>`)+(curMode()==='s'?STRAIGHT_RULES:POOL_RULES);}
 const f=document.getElementById('poolFill');if(f){f.style.width=(poolPow*100)+'%';f.style.background=poolPow>.75?'#ff3b3b':poolPow>.4?'#ffd23a':'#3ee05a';}}

/* 👥 접속자 목록: 인원수 누르면 열고/닫기 */
{const oc=$('onlineCnt');if(oc){oc.style.cursor='pointer';oc.title='접속자 보기';const stop=e=>e.stopPropagation();['pointerdown','touchstart','mousedown'].forEach(ev=>oc.addEventListener(ev,stop,{passive:true}));
 let tmr=null;const mob=()=>matchMedia('(max-width:700px),(pointer:coarse)').matches;
 const place=()=>{const p=document.getElementById('userList'),c=$('chat');if(!p||!c)return;const t=$('chatTitle'),f=$('chatForm');const cr=c.getBoundingClientRect();
  if(!(mob()&&$('hud').classList.contains('showChat'))){p.style.removeProperty('--ul-top');p.style.removeProperty('--ul-bot');return;}
  p.style.setProperty('--ul-top',Math.max(0,Math.round(t.getBoundingClientRect().bottom-cr.top+4))+'px');
  p.style.setProperty('--ul-bot',Math.max(0,Math.round(cr.bottom-f.getBoundingClientRect().top+4))+'px');};
 const render=()=>{const p=document.getElementById('userList');if(!p)return;
  if(window.chatMode==='all'){
   const L=allRows.map(([id,nick,loc])=>({n:id===myId?nick+' (나)':nick,loc,self:id===myId})).sort((a,b)=>Number(b.self)-Number(a.self));
   p.querySelector('.ulb').innerHTML=L.map(x=>`<div>• ${esc(x.n)} <small style="color:#7dd8ff">[${esc(x.loc)}]</small></div>`).join('');
   p.querySelector('.ulh span').textContent=`👥 전체 접속자 ${L.length}명`;place();return;}
  const L=chatRoster();
  p.querySelector('.ulb').innerHTML=L.map(x=>x.npc?`<div class="npcrow">• <small>🤖</small> ${esc(x.n)}</div>`:`<div>• ${esc(x.n)}</div>`).join('');const nc=L.filter(x=>x.npc).length;p.querySelector('.ulh span').textContent=`👥 접속자 ${L.length}명`+(adminToken&&nc?` (NPC ${nc})`:'');place();};
 const isOpen=()=>{const p=document.getElementById('userList');return !!(p&&p.classList.contains('open'));};
 const close=()=>{const p=document.getElementById('userList');if(p)p.classList.remove('open');clearInterval(tmr);tmr=null;oc.setAttribute('aria-expanded','false');};
 const open=()=>{let p=document.getElementById('userList');if(!p){p=document.createElement('div');p.id='userList';p.innerHTML='<div class="ulh"><span></span><button type="button">✕</button></div><div class="ulb"></div>';
  ['pointerdown','touchstart','mousedown','click'].forEach(ev=>p.addEventListener(ev,stop,{passive:true}));p.querySelector('button').onclick=close;$('chat').appendChild(p);}
  render();void p.offsetWidth;p.classList.add('open');oc.setAttribute('aria-expanded','true');clearInterval(tmr);tmr=setInterval(render,1000);};
 oc.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();if(isOpen())close();else open();});
 new MutationObserver(()=>{if(!$('hud').classList.contains('showChat')&&isOpen())close();}).observe($('hud'),{attributes:true,attributeFilter:['class']});
 addEventListener('resize',place);}}


// ---------- Roller rink entry, customization and shared snack animations ----------
function resetRollerMovement(){
 route=[];goal=null;goalSeat=null;jumpV=null;boatAction=null;moving=false;joyX=joyY=0;
 for(const k in keys)keys[k]=false;
 marker.setAttribute('visible',false);lastRollerMotion='';
}
function applyRollerPosition(d){
 if(!d||!Array.isArray(d.pos))return;
 const pp=rig.object3D.position,jump=Math.hypot(pp.x-d.pos[0],pp.z-d.pos[2]);
 if(jump>0.6){resetRollerMovement();pp.set(...d.pos);}
 me.rollerSkates=!!d.rollerSkates;
 if(myAv._h)myAv._h.setSkates(me.rollerSkates);
 window.IN_ROLLER=ROLLER.inside(d.pos[0],d.pos[2]);window.OUTSIDE=isOut(d.pos[2],d.pos[0]);
applyVolume();updateWhere();saveState();
}
function rollerTravel(direction){
 if(rollerTravelPending)return;rollerTravelPending=true;
 // Flush the latest position before the server checks entrance proximity.
 const p=rig.object3D.position;socket.emit('move',{pos:[p.x,p.y,p.z],rot:myYaw});
 socket.timeout(5000).emit('rollerTravel',direction,(err,r)=>{
  rollerTravelPending=false;if(err||!r||!r.ok){sys((r&&r.err)||'연결을 확인하고 다시 시도해 주세요');return;}
  applyRollerPosition(r);
  if(direction==='enter')ensureRollerEntry();
 });
}
function ensureRollerEntry(){
 if(rollerEquipPending||rollerSelectOpen||me.rollerSkates)return;
 if(me.rollerConfigured)wearRollers(ROLLER.colours(me));else openRollerSelection();
}
function openRollerSelection(){
 if(rollerSelectOpen||!joined)return;
 const position=rig.object3D.position;socket.emit('move',{pos:[position.x,position.y,position.z],rot:myYaw});
 resetRollerMovement();window.RUN_HOLD=false;rollerDraft=ROLLER.colours(me);rollerSelectOpen=true;
 $('hud').classList.add('hidden');$('rollerSelect').classList.remove('hidden');$('rollerSelect').scrollTop=0;
 renderRollerColours();updateRollerPreview();
}
function closeRollerSelection(){
 rollerSelectOpen=false;rollerDraft=null;$('rollerSelect').classList.add('hidden');$('hud').classList.remove('hidden');
 if(rollerPreview){cancelAnimationFrame(rollerPreview.frame);const P=rollerPreview;rollerPreview=null; /* 스케이트 미리보기 그래픽 연결 반납 (휴대폰은 연결이 여러 개면 부담) */
  try{if(P.group)P.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});P.renderer.dispose();P.renderer.forceContextLoss();}catch(e){}
  const cv=$('rollerPreview');if(cv&&cv.parentNode){const nc=cv.cloneNode(false);cv.parentNode.replaceChild(nc,cv);}}
}
function renderRollerColours(){
 for(const [key,id] of [['skateBoot','rollerBootColours'],['skateWheel','rollerWheelColours'],['skateLace','rollerLaceColours']]){
  $(id).innerHTML='';
  for(const [colour,name] of ROLLER.PALETTE){
   const b=document.createElement('button');b.type='button';b.style.background=colour;b.title=name;
   b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(rollerDraft[key]===colour));
   b.onclick=()=>{rollerDraft[key]=colour;renderRollerColours();updateRollerPreview();};$(id).appendChild(b);
  }
 }
}
function updateRollerPreview(){
 if(!rollerPreview){
  const canvas=$('rollerPreview'),renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  const scene=new THREE.Scene();scene.add(new THREE.AmbientLight('#fff',1.6));
  const light=new THREE.DirectionalLight('#d7ffff',2);light.position.set(1,2,3);scene.add(light);
  const camera=new THREE.PerspectiveCamera(35,1,.01,10);camera.position.set(.35,.32,.9);camera.lookAt(0,-.01,0);
  rollerPreview={renderer,scene,camera,group:null,frame:0};
 }
 const p=rollerPreview;
 if(p.group){
  p.scene.remove(p.group);const materials=new Set();
  p.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material);}});materials.forEach(m=>m.dispose());
 }
 p.group=new THREE.Group();
 for(const side of [-1,1]){const skate=makeRollerSkate(rollerDraft);skate.position.x=side*.12;skate.rotation.y=side*.13;p.group.add(skate);}
 p.scene.add(p.group);cancelAnimationFrame(p.frame);
 const draw=t=>{
  if(!rollerSelectOpen)return;
  const canvas=$('rollerPreview'),w=canvas.clientWidth,h=canvas.clientHeight;
  p.renderer.setSize(w,h,false);p.camera.aspect=w/h;p.camera.updateProjectionMatrix();
  p.group.rotation.y=Math.sin(t/1800)*.25;p.renderer.render(p.scene,p.camera);p.frame=requestAnimationFrame(draw);
 };
 p.frame=requestAnimationFrame(draw);
}
function finishRollerSelection(){wearRollers(rollerDraft);}
function wearRollers(colours){
 if(rollerEquipPending)return;rollerEquipPending=true;const b=$('rollerConfirm');b.disabled=true;
 socket.timeout(5000).emit('rollerEquip',{on:true,...colours},(err,r)=>{
  rollerEquipPending=false;b.disabled=false;if(err||!r||!r.ok){sys((r&&r.err)||'스케이트 착용에 실패했어요');return;}
  me.rollerSkates=true;me.rollerConfigured=true;Object.assign(me,ROLLER.colours(r));localStorage.setItem('profile',JSON.stringify(me));
  closeRollerSelection();buildAvatar(myAv,{...me,id:myId},true);saveState();applyMusic(true);refreshAct(true);
  sys(IS_MOBILE?'🛼 입장 완료! 달리기·점프 버튼을 이용하세요':'🛼 입장 완료! Shift로 달리기 · Space로 점프');
 });
}
$('rollerConfirm').onclick=finishRollerSelection;
$('rollerCancel').onclick=()=>{const leave=!me.rollerSkates;closeRollerSelection();if(leave)rollerTravel('exit');};
function syncAdminAccess(){
 const token=adminToken;adminAccessPending=!!token;
 socket.timeout(5000).emit('adminAccess',token,(err,r)=>{
  if(token!==adminToken)return;
  adminAccess=!!(!err&&r&&r.ok);adminAccessPending=false;if(!adminAccess){npcSet=new Set();paintOnline();}
  if(!adminAccess&&adminToken){adminToken=null;sessionStorage.removeItem('adminToken');renderMusic();}
  setClubDoor(window.CLUB_OPEN,false);
  window.setRollerDoorVis&&window.setRollerDoorVis(window.ROLLER_OPEN||adminAccess,!window.ROLLER_OPEN);refreshAct(true);
 });
}
socket.on('connect',syncAdminAccess);
socket.on('disconnect',()=>{adminAccess=false;adminAccessPending=!!adminToken;npcSet=new Set();paintOnline();});
socket.on('accessPosition',d=>{mySeat=null;socket.emit('seat',null);applyRollerPosition(d);});
socket.on('rollerPosition',d=>applyRollerPosition(d));
socket.on('rollerSkateState',d=>{if(!d)return;me.rollerSkates=!!d.rollerSkates;if(myAv&&myAv._h)myAv._h.setSkates(me.rollerSkates);});
socket.on('rollerDoor',d=>{
 window.ROLLER_OPEN=!!d.open;window.setRollerDoorVis&&window.setRollerDoorVis(d.open||adminAccess,!d.open);
 $('rollerDoorBtn').textContent='🛼 롤라장 문: '+(d.open?'열림':'닫힘');refreshAct(true);
});
$('rollerDoorBtn').onclick=()=>{
 if(!adminToken)return;socket.emit('setRollerDoor',{token:adminToken,open:!window.ROLLER_OPEN},r=>{
  if(!r||!r.ok)sys((r&&r.err)||'문 설정에 실패했어요');
 });
};
socket.on('rollerMotion',d=>{const o=others[d.id];if(o&&o.data)o.data.rollerMotion=d.motion;});

// Arcade travel uses the same doorway for walking and action-button entry.
let arcadeTravelPending=false;
function applyArcadePosition(d){if(window.ARCADE_PLAYING)window.closeArcadeGame();applyRollerPosition(d);window.IN_ARCADE=ARCADE.at(d.pos[0]).inside(d.pos[0],d.pos[2]);camYaw=(window.IN_ARCADE||Coast.inside(d.pos[0]))?Math.PI:0;camPitch=.35;updateWhere();applyVolume();}
function arcadeTravel(direction){if(arcadeTravelPending||window.ARCADE_PLAYING)return;arcadeTravelPending=true;const p=rig.object3D.position;socket.emit('move',{pos:[p.x,p.y,p.z],rot:myYaw});socket.timeout(5000).emit('arcadeTravel',direction,(err,r)=>{arcadeTravelPending=false;if(err||!r?.ok){sys(r?.err||'잠시 후 다시 시도해 주세요');return;}applyArcadePosition(r);});}
socket.on('arcadePosition',applyArcadePosition);
socket.on('disconnect',()=>{if(window.ARCADE_PLAYING)window.closeArcadeGame();});

socket.on('arcadeRankings',rankings=>{window.ARCADE_RANKINGS=rankings;window.setArcadeRankings?.(rankings);});


// 유튜브 라이브 채팅 탭: 서버가 채널 라이브를 감지하면 공식 채팅 iframe을 띄움
(()=>{
  const pane=$('ytChatPane'),frame=$('ytChatFrame'),off=$('ytChatOff');
  const tabN=$('tabNight'),tabA=$('tabAll'),tabY=$('tabYt'),chat=$('chat');
  if(!pane||!tabN||!tabY)return;
  let live={active:false,videoId:null,manual:false,channelUrl:'https://www.youtube.com/@ERRDAYDRIP'};
  let ytTab=false,loaded='',sourceKey=null;window.chatMode='night';
  function frameSrc(id){return 'https://www.youtube.com/live_chat?v='+encodeURIComponent(id)+'&embed_domain='+encodeURIComponent(location.hostname)+'&dark_theme=1';}
  function paint(){
    const on=!!(live.active&&live.videoId);
    tabY.classList.toggle('live',on);
    tabY.classList.toggle('on',ytTab);
    tabA.classList.toggle('on',!ytTab&&window.chatMode==='all');
    tabN.classList.toggle('on',!ytTab&&window.chatMode!=='all');
    chat.classList.toggle('ytMode',ytTab);
    pane.classList.toggle('hidden',!ytTab);
    $('msgs').classList.toggle('hidden',ytTab||window.chatMode==='all');
    $('allMsgs').classList.toggle('hidden',ytTab||window.chatMode!=='all');
    $('chatForm').classList.toggle('hidden',ytTab);
    if(on){
      off.classList.add('hidden');
      frame.classList.remove('hidden');
      const src=frameSrc(live.videoId);
      const pop=$('ytChatPop');if(pop){pop.href='https://www.youtube.com/live_chat?is_popout=1&v='+encodeURIComponent(live.videoId);pop.classList.remove('hidden');}
      if(loaded!==src){frame.src=src;loaded=src;} // 라이브가 켜지면 탭을 열기 전이라도 바로 불러옴
    }else{
      frame.classList.add('hidden');
      off.classList.remove('hidden');
      if(loaded){frame.removeAttribute('src');loaded='';}
      const pop2=$('ytChatPop');if(pop2)pop2.classList.add('hidden');
    }
    const st=$('ytLiveStat');
    const channels=live.channels||{},main=channels.main||{},sub=channels.sub||{};
    const mainInput=$('ytLiveUrl'),subInput=$('ytLiveSubUrl');
    const key=JSON.stringify([main.channelUrl||'',sub.channelUrl||'',live.manual?live.videoId:'']);
    if(sourceKey!==key&&live.channels){
      sourceKey=key;
      if(mainInput)mainInput.value=live.manual?live.videoId:main.channelUrl||'';
      if(subInput)subInput.value=sub.channelUrl||'';
    }
    if(st){
      const labelFor=c=>c.active?'방송 중':({checking:'확인 중',offline:'방송 대기',error:'확인 실패 · 자동 재시도',disabled:'자동 감시 비활성'}[c.status]||'미등록');
      if(live.mode==='channel')st.textContent='유튜브 라이브: '+(on?(live.selected==='sub'?'서브채널 연결됨':'본채널 연결됨')+' · '+live.videoId:'자동 감시 중')+' | 본채널 '+labelFor(main)+' · 서브채널 '+labelFor(sub);
      else st.textContent=on?'유튜브 라이브: 연결됨 · 관리자 지정 · '+live.videoId:'유튜브 라이브: 꺼짐';
    }
  }
  function setTab(mode){ytTab=mode==='yt';window.chatMode=ytTab?'night':mode;
   if(ytTab){const inp=$('chatIn');if(document.activeElement===inp)inp.blur();}
   paint();paintOnline();
   const m=$(window.chatMode==='all'?'allMsgs':'msgs');if(m)m.scrollTop=m.scrollHeight;}
  tabN.addEventListener('click',e=>{e.stopPropagation();setTab('night');});
  tabA.addEventListener('click',e=>{e.stopPropagation();setTab('all');});
  tabY.addEventListener('click',e=>{e.stopPropagation();setTab('yt');});
  ['pointerdown','touchstart','mousedown'].forEach(ev=>{[tabN,tabA,tabY].forEach(t=>t.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));});
  let wasLive=false;
  socket.on('ytLive',st=>{if(st&&typeof st==='object'){const nowLive=!!(st.active&&st.videoId);live=st;if(nowLive&&!wasLive)ytTab=true;if(!nowLive&&ytTab)ytTab=false;wasLive=nowLive;paint();}});
  function adminLive(url,subUrl){
    socket.emit('ytLiveOverride',{token:adminToken,url,subUrl},r=>{
      const msg=$('upMsg');
      if(!r||!r.ok){if(msg)msg.textContent=(r&&r.err)||'유튜브 라이브 설정 실패';return;}
      live=r;paint();
      if(msg)msg.textContent=r.mode==='channel'?'채널 고정 주소를 저장했어요. 방송 시작/종료를 자동으로 확인해요.':r.manual?'유튜브 라이브를 연결했어요':'유튜브 라이브 연결을 해제했어요';
    });
  }
  const setB=$('ytLiveSet'),offB=$('ytLiveOff');
  if(setB)setB.onclick=()=>adminLive(($('ytLiveUrl').value||'').trim(),($('ytLiveSubUrl').value||'').trim());
  if(offB)offB.onclick=()=>{adminLive('','');};
  paint();
})();

/* PC 채팅창: 절반으로 줄이기 / 원래 크기로 (선택 기억) */
(function(){
 const b=$('chatHalfBtn'),c=$('chat');if(!b||!c)return;
 const KEY='errday_chat_half';
 const apply=half=>{c.classList.toggle('half',half);b.textContent=half?'▴ 크게':'▾ 절반';
  const t=half?'채팅창 원래 크기로 늘리기':'채팅창 절반으로 줄이기';b.title=t;b.setAttribute('aria-label',t);b.setAttribute('aria-pressed',half?'true':'false');
  const m=$('msgs');if(m)requestAnimationFrame(()=>{m.scrollTop=m.scrollHeight;});};
 let saved=false;try{saved=localStorage.getItem(KEY)==='1';}catch(e){}
 apply(saved);
 ['pointerdown','mousedown'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
 b.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();const half=!c.classList.contains('half');apply(half);try{localStorage.setItem(KEY,half?'1':'0');}catch(e){}});
})();


/* 모바일: 채팅창이 열려 있을 때 휴대폰 뒤로가기를 누르면 앱이 닫히지 않고 채팅창만 닫힘.
   채팅창 아래에는 모바일 종료 확인 기록이 남는다. */
(function(){
 const hud=$('hud');const mob=()=>matchMedia('(max-width:700px), (pointer:coarse)').matches;
 const open=()=>hud.classList.contains('showChat')&&!hud.classList.contains('hidden');
 let marked=false,consuming=false;
 const isMark=()=>{try{return !!(history.state&&history.state.errdayChat);}catch(e){return false;}};
 function sync(){
  if(!mob())return;
  if(open()){
   if(marked||consuming)return;
   try{if(isMark()){marked=true;return;} /* 새로고침 뒤 이미 표시가 있으면 재사용 */
    history.pushState({errdayChat:1},'',location.href);marked=true;}catch(e){}
  }else if(marked){
   marked=false;
   if(isMark()){consuming=true;try{history.back();}catch(e){consuming=false;}} /* 버튼 등으로 닫으면 표시 기록을 걷어냄 */
  }
 }
 new MutationObserver(sync).observe(hud,{attributes:true,attributeFilter:['class']});
 addEventListener('popstate',()=>{
  if(consuming){consuming=false;if(open())sync();return;}
  if(marked){marked=false;
   if(open()){const inp=$('chatIn');try{if(document.activeElement===inp)inp.blur();}catch(e){}
    hud.classList.remove('showChat');document.body.classList.remove('typing');}}
 });
 if(isMark()&&!open()){try{history.replaceState(null,'',location.href);}catch(e){}}
 sync();
})();

/* 모바일: 관리자 설정창이 열려 있을 때 뒤로가기를 누르면 설정창만 닫힘 (채팅창과 같은 방식) */
(function(){
 const hud=$('hud'),music=$('music');const mob=()=>matchMedia('(max-width:700px), (pointer:coarse)').matches;
 const open=()=>hud.classList.contains('showMusic')&&!hud.classList.contains('hidden')&&!!adminToken&&!music.classList.contains('fold');
 let marked=false,consuming=false;
 const isMark=()=>{try{return !!(history.state&&history.state.errdayAdmin);}catch(e){return false;}};
 function sync(){
  if(!mob())return;
  if(open()){if(marked||consuming)return;
   try{if(isMark()){marked=true;return;}history.pushState({errdayAdmin:1},'',location.href);marked=true;}catch(e){}}
  else if(marked){marked=false;if(isMark()){consuming=true;try{history.back();}catch(e){consuming=false;}}}
 }
 const mo=new MutationObserver(sync);mo.observe(hud,{attributes:true,attributeFilter:['class']});mo.observe(music,{attributes:true,attributeFilter:['class']});mo.observe(document.body,{attributes:true,attributeFilter:['class']});
 addEventListener('popstate',()=>{
  if(consuming){consuming=false;if(open())sync();return;}
  if(marked){marked=false;if(open())hud.classList.remove('showMusic');}
 });
 if(isMark()&&!open()){try{history.replaceState(null,'',location.href);}catch(e){}}
 sync();
})();
// A single photo toggle and admin tools move between the responsive toolbars.
(function adminToolPlacement(){
 const desktop=matchMedia('(min-width:701px) and (pointer:fine)');
 const topbar=$('topbar'),hud=$('hud'),anchor=$('ytToggle'),chatButton=$('chatToggle'),photo=$('photoModeBtn'),body=document.body;
 const tools=[$('arcadeScoreReset'),$('motionRec')];
 function place(){
  const active=body.classList.contains('photoMode');
  if(desktop.matches){
   if(!active)topbar.appendChild(photo);
   for(const button of tools)topbar.appendChild(button);
  }else{
   if(!active)hud.insertBefore(photo,chatButton.nextElementSibling);
   for(const button of [...tools].reverse())hud.insertBefore(button,anchor);
  }
 }
 function setPhotoMode(active){
  active=!!active;
  if(active===body.classList.contains('photoMode'))return;
  if(active&&(!joined||hud.classList.contains('hidden')||window.ARCADE_PLAYING||rollerSelectOpen))return;
  if(active){
   document.activeElement?.blur?.();
   // The same toggle stays outside the hidden HUD. Stop held touch movement.
   body.appendChild(photo);
   joyId=null;joyX=joyY=0;$('joyKnob').style.transform='';
   window.RUN_HOLD=false;$('runBtn').classList.remove('on');
  }
  body.classList.toggle('photoMode',active);
  hud.inert=active;
  hud.classList.toggle('photoHidden',active);
  photo.setAttribute('aria-pressed',String(active));
  if(!active)place();
 }
 window.setPhotoMode=setPhotoMode;
 photo.onclick=()=>setPhotoMode(!body.classList.contains('photoMode'));
 desktop.addEventListener?desktop.addEventListener('change',place):desktop.addListener(place);
 place();
})();

// Mobile movement recorder
(function mobileRecorder(){
 const btn=$('motionRec'),label=$('motionLabel');
 let active='',until=0,pending=false;
 function kindHere(){
  const p=rig.object3D?.position;
  if(!p||mySeat||rollerSelectOpen||window.ARCADE_PLAYING)return '';
  if(ROLLER.inside(p.x,p.z))return me.rollerSkates?'기차':'';
  return Math.abs(p.x)<=3.2&&Math.abs(p.z+3.5)<=3.2?'춤':'';
 }
 function paint(){
  const visible=joined&&adminToken&&adminAccess&&!adminAccessPending&&socket.connected;
  btn.classList.toggle('hidden',!visible);
  if(!visible)return;
  const kind=active||kindHere();
  const sec=Math.max(0,Math.ceil((until-performance.now())/1000));
  const name=active?active+' 녹화 중지':kind?kind+' 녹화 시작':'댄스플로어나 롤라장에서 녹화';
  btn.disabled=pending||!kind;
  btn.setAttribute('aria-label',name);btn.title=name;
  btn.setAttribute('aria-pressed',String(!!active));
  label.textContent=active?sec+'초':kind||'녹화';
 }
 function update(state){
  active=state?.kind||'';until=performance.now()+(state?.remaining||0);pending=false;paint();
 }
 function control(kind,action){
  if(pending||!kind||!adminAccess||!socket.connected)return;
  pending=true;paint();
  socket.timeout(5000).emit('motionControl',{kind,action},(err,state)=>{
   if(err){pending=false;paint();sys('녹화 상태를 확인하지 못했어요');return;}
   update(state);
  });
 }
 btn.onclick=()=>control(active||kindHere(),active?'stop':'start');
 for(const [id,kind] of [['resetDance','춤'],['resetTrain','기차']]){
  $(id).onclick=()=>{if(confirm(kind+' 녹화 기록을 모두 삭제할까요?'))control(kind,'reset');};
 }
 socket.on('motionState',update);
 socket.on('disconnect',()=>update(null));
 setInterval(paint,200);paint();
})();
// End mobile movement recorder
// 관리자: 오락기 앞에서 그 게임 스코어보드 점수 리셋
(function arcadeScoreResetButton(){
 const btn=$('arcadeScoreReset');if(!btn)return;let pending=false;
 function machineHere(){
  const p=rig.object3D?.position;
  if(!p||!joined||mySeat||window.ARCADE_PLAYING||document.getElementById('edarts'))return null;
  const station=nearestDart();if(station>=0)return {game:'dart',mode:DartRules.boards[station]};
  if(!ARCADE.inside(p.x,p.z)&&!ARCADE.beach?.inside(p.x,p.z))return null;
  const m=nearestArcadeMachine();
  return m&&m.game!=='pingpong'&&m.game!=='hockey'?m:null; // 탁구·하키는 스코어보드가 없음
 }
 function paint(){
  const admin=joined&&adminToken&&adminAccess&&!adminAccessPending&&socket.connected;
  const m=admin?machineHere():null;
  btn.classList.toggle('hidden',!m);
  if(!m)return;
  const name=(m.game==='dart'?'다트 '+DartRules.names[m.mode]:ARCADE.GAMES[m.game].name)+' 스코어보드 점수 리셋';
  btn.disabled=pending;btn.title=name;btn.setAttribute('aria-label',name);btn.dataset.game=m.game;
 }
 btn.onclick=()=>{
  const m=machineHere();if(!m||pending||!adminToken||!adminAccess||adminAccessPending||!socket.connected)return;
  const gameName=m.game==='dart'?'다트 '+DartRules.names[m.mode]:ARCADE.GAMES[m.game].name;
  if(!confirm(gameName+' 스코어보드 점수를 모두 지울까요?'))return;
  pending=true;paint();
  socket.timeout(5000).emit(m.game==='dart'?'dartResetScores':'arcadeResetScores',{token:adminToken,game:m.game,mode:m.mode},(err,r)=>{
   pending=false;paint();
   sys(err||!r?.ok?'점수 리셋 실패: '+((r&&r.error)||'잠시 후 다시 시도해 주세요'):'🧹 '+gameName+' 스코어보드 점수를 리셋했어요');
  });
 };
 // 화면이 느린 기기에서는 setInterval이 1초 가까이 밀려 버튼이 이전 게임기를 가리킬 수 있어, 매 프레임 위치를 다시 확인
 (function frame(){paint();requestAnimationFrame(frame);})();
 setInterval(paint,200);
})();

(function(){
 const box=document.getElementById('aiUsageBox');if(!box)return;
 let seq=0;
 function paint(){
  const current=++seq,token=adminToken;
  if(!token){box.textContent='';return;}
  socket.emit('npcDebug',token,r=>{
   if(current!==seq||token!==adminToken)return;
   if(!r?.ok){box.textContent='';return;}
   const traffic=typeof r.renderTraffic?.text==='string'?' · '+r.renderTraffic.text:'';
   if(!r.aiUsage?.pct){box.textContent=traffic?'Render '+traffic.slice(3):'';return;}
   const {pct:v,tiny}=r.aiUsage.pct;
   const value=!r.aiUsage.ready?'집계 중':!Number.isFinite(v)?'집계 불가':
    tiny||(v>0&&v<1)?'1% 미만':v===0?'0%':v>=100?'100%':'약 '+Math.min(99,Math.round(v))+'%';
   box.textContent='AI 일일 사용량 '+value+traffic;
  });
 }
 setInterval(paint,15000);setTimeout(paint,2000);
 document.addEventListener('click',e=>{if(['adminBtn','admFold'].includes(e.target?.id))setTimeout(paint,800);});
})();

