/* 3D 화면(WebGL)이 휴대폰에서 갑자기 하얗게 비는 문제 대비
   - webglcontextlost: preventDefault 로 복구 가능하게 두고, 안내 문구를 띄움
   - 몇 초 안에 복구되지 않으면 자동으로 새로고침 (닉네임·위치·자리는 기존 자동입장/재접속 유예로 그대로 이어짐)
   - 무한 새로고침 방지: 2분 안에 3번까지만
   - 좌표가 NaN/Infinity 로 오면 걸러내는 도우미 (서버·브라우저 공용) */
(function(root){
const isNum=v=>typeof v==='number'&&Number.isFinite(v);
function finite3(a){return Array.isArray(a)&&a.length===3&&a.every(isNum);}
function safePos(a,fallback){return finite3(a)?a:(fallback||null);}
function safeNum(v,fb){return isNum(v)?v:(fb||0);}
const MSG_LOST='화면이 잠깐 끊겨서 다시 불러오는 중이에요…';
const MSG_FAIL='화면이 계속 끊겨요. 앱(브라우저)을 완전히 닫았다가 다시 열어 주세요.';
function createRecovery(o){
 const set=o.setTimeout||((f,ms)=>setTimeout(f,ms)),clr=o.clearTimeout||(t=>clearTimeout(t)),now=o.now||(()=>Date.now());
 const restoreMs=o.restoreMs==null?4000:o.restoreMs,maxReloads=o.maxReloads||3,windowMs=o.windowMs||120000,KEY='glReloads';
 const store=o.store||null;let lost=false,timer=null,reloading=false;
 const notice=m=>{try{o.notice&&o.notice(m);}catch(e){}};
 function recent(){try{const a=JSON.parse(store&&store.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(t=>isNum(t)&&now()-t<windowMs):[];}catch(e){return [];}}
 function fail(){timer=null;if(!lost||reloading)return;
  const r=recent();if(r.length>=maxReloads){notice(MSG_FAIL);return;}
  r.push(now());try{store&&store.setItem(KEY,JSON.stringify(r));}catch(e){}
  reloading=true;try{o.beforeReload&&o.beforeReload();}catch(e){}o.reload();}
 function onLost(e){if(e&&e.preventDefault)e.preventDefault();if(lost)return;lost=true;notice(MSG_LOST);if(timer)clr(timer);timer=set(fail,restoreMs);}
 function onRestored(){if(!lost)return;lost=false;if(timer){clr(timer);timer=null;}notice(null);}
 function check(){let l=false;try{l=!!(o.isLost&&o.isLost());}catch(e){}if(l)onLost(null);else if(lost)onRestored();}
 if(o.canvas&&o.canvas.addEventListener){o.canvas.addEventListener('webglcontextlost',onLost,false);o.canvas.addEventListener('webglcontextrestored',onRestored,false);}
 return {onLost,onRestored,check,get lost(){return lost;},recentReloads:recent};
}
function showNotice(msg){if(typeof document==='undefined')return;let d=document.getElementById('glNotice');
 if(!msg){if(d)d.remove();return;}
 if(!d){d=document.createElement('div');d.id='glNotice';d.style.cssText='position:fixed;left:50%;top:38%;transform:translateX(-50%);z-index:99990;max-width:80vw;padding:12px 18px;border-radius:12px;background:rgba(20,6,30,.92);border:1px solid #ff3cac;color:#fff;font:bold 15px "Malgun Gothic",sans-serif;text-align:center;line-height:1.5;pointer-events:none';document.body.appendChild(d);}
 d.textContent=msg;}
const api={finite3,safePos,safeNum,createRecovery,showNotice,MSG_LOST,MSG_FAIL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GLGuard=api;
})(typeof window!=='undefined'?window:globalThis);
