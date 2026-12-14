// 서버 상태(곡 목록·게임 점수·설정 등, 채팅 제외)를 Upstash Redis REST 에 복사해 두었다가 배포/재시작 뒤 되살림. 실패해도 서버는 정상 동작.
// 업로드한 mp3 파일 자체는 용량(최대 30MB) 때문에 저장하지 않음 → 목록에서는 빠짐(유튜브 곡은 유지).
function create(env,log){env=env||{};const url=String(env.UPSTASH_REDIS_REST_URL||'').replace(/\/+$/,''),tok=env.UPSTASH_REDIS_REST_TOKEN||'';
 const enabled=!!(url&&tok)&&!env.STATE_REMOTE_OFF,KEY=env.STATE_REMOTE_KEY||'errday:state',MAX=900*1024;
 let ready=false,timer=null,pending=null,lastErr=null,saves=0,lastSaveAt=0;
 async function cmd(args,ms){const ac=new AbortController();const t=setTimeout(()=>ac.abort(),ms||4000);
  try{const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify(args),signal:ac.signal});const j=await r.json().catch(()=>({}));
   if(r.status!==200||j.error){lastErr='HTTP '+r.status+' '+String(j.error||'').slice(0,80);return undefined;}lastErr=null;return j.result==null?null:j.result;}
  catch(e){lastErr=(e&&e.name==='AbortError')?'timeout':String(e&&e.message||e).slice(0,80);return undefined;}finally{clearTimeout(t);}}
 // 시작할 때 한 번: 저장된 JSON 문자열(없으면 null). 읽기에 성공해야 저장을 허용(실패하면 30초마다 재시도: 빈 상태로 덮어쓰지 않기 위해)
 async function restore(){if(!enabled)return null;
  for(let i=0;i<4;i++){const r=await cmd(['GET',KEY]);if(r!==undefined){ready=true;return r;}await new Promise(res=>setTimeout(res,1500));}
  const retry=setInterval(async()=>{const r=await cmd(['GET',KEY]);if(r!==undefined){ready=true;clearInterval(retry);if(log)log('remote-state: Upstash 다시 연결됨(저장 재개)');}},30000);retry.unref&&retry.unref();
  return null;}
 function save(str){if(!enabled||!ready||typeof str!=='string'||str.length>MAX)return;pending=str;if(timer)return;
  timer=setTimeout(async()=>{timer=null;const s=pending;pending=null;const r=await cmd(['SET',KEY,s]);if(r!==undefined){saves++;lastSaveAt=Date.now();}},+env.STATE_REMOTE_DEBOUNCE_MS||3000);timer.unref&&timer.unref();}
 return {enabled,restore,save,flush:async()=>{if(timer){clearTimeout(timer);timer=null;}if(pending){const s=pending;pending=null;await cmd(['SET',KEY,s]);}},status:()=>({enabled,ready,lastErr,saves,lastSaveAt})};}
module.exports={create};
