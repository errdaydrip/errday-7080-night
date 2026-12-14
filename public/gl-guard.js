/* 3D 화면(WebGL)이 휴대폰에서 갑자기 하얗게 비는 문제 대비
   - webglcontextlost: preventDefault 로 복구 가능하게 두고, 안내 문구를 띄움 (끊긴 캔버스는 숨겨서 깨진 아이콘이 안 보이게)
   - 몇 초 안에 복구되지 않으면 10분에 한 번만 자동 새로고침 (닉네임·위치·자리는 자동입장/재접속 유예로 이어짐)
     → 새로고침을 반복하면 크롬이 이 사이트의 그래픽을 아예 막아 버리므로, 그 다음부터는 "브라우저 완전 종료" 안내 + 다시 시도 버튼
   - 처음부터 그래픽(WebGL)을 못 쓰면 입장 화면에 한국어 안내
   - 좌표가 NaN/Infinity 로 오면 걸러내는 도우미 (서버·브라우저 공용) */
(function(root){
const isNum=v=>typeof v==='number'&&Number.isFinite(v);
function finite3(a){return Array.isArray(a)&&a.length===3&&a.every(isNum);}
function safePos(a,fallback){return finite3(a)?a:(fallback||null);}
function safeNum(v,fb){return isNum(v)?v:(fb||0);}
const MSG_LOST='화면이 잠깐 끊겨서 다시 불러오는 중이에요…';
const MSG_FAIL='휴대폰 그래픽이 잠시 막혔어요. 브라우저 앱을 완전히 종료했다가 다시 열어 주세요.';
function createRecovery(o){
 const set=o.setTimeout||((f,ms)=>setTimeout(f,ms)),clr=o.clearTimeout||(t=>clearTimeout(t)),now=o.now||(()=>Date.now());
 const restoreMs=o.restoreMs==null?6000:o.restoreMs,maxReloads=o.maxReloads||1,windowMs=o.windowMs||600000,KEY='glReloads';
 const store=o.store||null;let lost=false,timer=null,reloading=false;
 const notice=(m,x)=>{try{o.notice&&o.notice(m,x);}catch(e){}};
 const hide=h=>{try{if(o.canvas&&o.canvas.style)o.canvas.style.visibility=h?'hidden':'';}catch(e){}};
 function recent(){try{const a=JSON.parse(store&&store.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(t=>isNum(t)&&now()-t<windowMs):[];}catch(e){return [];}}
 function fail(){timer=null;if(!lost||reloading)return;
  const r=recent();if(r.length>=maxReloads){notice(MSG_FAIL,{retry:true});return;}
  r.push(now());try{store&&store.setItem(KEY,JSON.stringify(r));}catch(e){}
  reloading=true;try{o.beforeReload&&o.beforeReload();}catch(e){}o.reload();}
 function onLost(e){if(e&&e.preventDefault)e.preventDefault();if(lost)return;lost=true;hide(true);notice(MSG_LOST);if(timer)clr(timer);timer=set(fail,restoreMs);}
 function onRestored(){if(!lost)return;lost=false;hide(false);if(timer){clr(timer);timer=null;}notice(null);}
 function check(){let l=false;try{l=!!(o.isLost&&o.isLost());}catch(e){}if(l)onLost(null);else if(lost)onRestored();}
 if(o.canvas&&o.canvas.addEventListener){o.canvas.addEventListener('webglcontextlost',onLost,false);o.canvas.addEventListener('webglcontextrestored',onRestored,false);}
 return {onLost,onRestored,check,get lost(){return lost;},recentReloads:recent};
}
function showNotice(msg,x){if(typeof document==='undefined')return;let d=document.getElementById('glNotice');
 if(!msg){if(d)d.remove();return;}
 if(!d){d=document.createElement('div');d.id='glNotice';d.style.cssText='position:fixed;left:50%;top:38%;transform:translateX(-50%);z-index:99990;width:min(80vw,360px);padding:14px 18px;border-radius:12px;background:rgba(20,6,30,.94);border:1px solid #ff3cac;color:#fff;font:bold 15px "Malgun Gothic",sans-serif;text-align:center;line-height:1.5;pointer-events:none';document.body.appendChild(d);}
 d.textContent=msg;
 if(x&&x.retry){d.style.pointerEvents='auto';const b=document.createElement('button');b.type='button';b.id='glRetry';b.textContent='다시 시도';b.style.cssText='display:block;margin:10px auto 0;padding:8px 18px;border-radius:8px;border:0;background:#ff3cac;color:#fff;font:bold 14px sans-serif';b.onclick=()=>location.reload();d.appendChild(b);}}
/* 처음부터 그래픽을 못 쓰는 경우: 하얀 원·깨진 아이콘 대신 입장 화면에 안내 */
function noWebgl(){if(typeof document==='undefined')return;root.NO_WEBGL=true;const go=()=>{document.body.classList.add('noWebgl');
  if(!document.getElementById('noGlMsg')){const e=document.getElementById('entry'),m=document.createElement('div');m.id='noGlMsg';m.textContent=MSG_FAIL;
   m.style.cssText='margin:10px auto;max-width:340px;padding:10px 14px;border-radius:10px;border:1px solid #ffd84a;background:rgba(255,216,74,.12);color:#ffe9a8;font:bold 14px "Malgun Gothic",sans-serif;line-height:1.5;text-align:center';
   if(e)e.insertBefore(m,e.firstChild);else document.body.appendChild(m);}
  const L=document.getElementById('loading');if(L)L.style.display='none';};
 if(document.body)go();else document.addEventListener('DOMContentLoaded',go,{once:true});}
function probe(){try{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl')||c.getContext('experimental-webgl');if(!gl)return false;
  try{const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();}catch(e){} /* 검사용 연결은 바로 반납 */return true;}catch(e){return false;}}
const api={finite3,safePos,safeNum,createRecovery,showNotice,noWebgl,probe,MSG_LOST,MSG_FAIL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else{root.GLGuard=api;if(!probe())noWebgl();
 /* 3D 장면을 만들다가 그래픽 오류로 멈추면(입장 버튼이 안 먹는 상태) 안내로 바꿈 */
 root.addEventListener('error',e=>{const m=String((e&&e.message)||'');if(/WebGL|webgl|getContext|context lost|THREE.WebGLRenderer/i.test(m))noWebgl();});}
})(typeof window!=='undefined'?window:globalThis);
