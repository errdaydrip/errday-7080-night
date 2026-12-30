// 관리자 전용: 이번 달(UTC 1일부터) Render 트래픽 사용량. 관리자가 볼 때만 갱신, 20분 캐시.
const TTL_MS=20*60*1000, DAY=86400000, CHUNK=29*DAY, SERVICE_FALLBACK='srv-dcqdsc08v5cc738tna10';
function sumBandwidth(data){ // 응답: [{unit, values:[{timestamp,value}]}] (또는 단일 객체)
 const arr=Array.isArray(data)?data:[data];let mb=0;
 for(const s of arr){if(!s||!Array.isArray(s.values))continue;const u=String(s.unit||'mb').toLowerCase();
  const k=u==='gb'?1000:u==='kb'?0.001:u==='bytes'||u==='b'?1e-6:1;
  for(const v of s.values){const n=+v?.value;if(Number.isFinite(n))mb+=n*k;}}
 return mb;}
function formatTraffic(mb,limitGb){const gb=mb/1000,pct=Math.round(gb/limitGb*100);
 const f=x=>(Math.round(x*10)/10).toString();return '트래픽 '+pct+'% ('+f(gb)+'/'+f(limitGb)+'GB)';}
function create(env=process.env,fetchFn=(...a)=>fetch(...a),now=()=>Date.now()){
 let cache=null,at=0,pending=null,failAt=0;
 const limitGb=()=>{const n=+env.RENDER_TRAFFIC_LIMIT_GB;return n>0?n:5;};
 async function fetchRange(key,res,a,b){let mb=0;
  for(let s=a;s<b;){const e=Math.min(b,s+CHUNK);
   const u='https://api.render.com/v1/metrics/bandwidth?resource='+encodeURIComponent(res)+'&startTime='+encodeURIComponent(new Date(s).toISOString())+'&endTime='+encodeURIComponent(new Date(e).toISOString());
   const r=await fetchFn(u,{headers:{Authorization:'Bearer '+key,Accept:'application/json'},signal:AbortSignal.timeout(10000)});
   if(!r.ok)throw new Error('render '+r.status);mb+=sumBandwidth(await r.json());s=e;}
  return mb;}
 async function refresh(){const key=env.RENDER_API_KEY,t=now(),d=new Date(t),start=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1);
  try{const mb=await fetchRange(key,env.RENDER_SERVICE_ID||SERVICE_FALLBACK,start,t);cache={mb,month:start};at=t;}
  catch(e){failAt=t;}
  finally{pending=null;}}
 function get(){const lim=limitGb(),t=now(),d=new Date(t),start=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1);
  if(!env.RENDER_API_KEY)return {text:'트래픽 키 설정 필요'};
  const fresh=cache&&cache.month===start;
  if((!fresh||t-at>=TTL_MS)&&!pending&&t-failAt>=5*60*1000){pending=refresh();}
  if(fresh)return {text:formatTraffic(cache.mb,lim),mb:cache.mb,limitGb:lim,pct:Math.round(cache.mb/1000/lim*100)};
  return {text:pending?'트래픽 집계 중':'트래픽 집계 불가'};}
 return {get,_pending:()=>pending};
}
module.exports={create,sumBandwidth,formatTraffic};
