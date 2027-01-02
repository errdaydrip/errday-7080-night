const CHANNEL_URL='https://www.youtube.com/@ERRDAYDRIP';
const LIVE_PAGE=CHANNEL_URL+'/live';
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
// 유럽 등에서 뜨는 동의 화면을 건너뛰기 위한 표준 쿠키
const COOKIE='CONSENT=YES+cb; SOCS=CAI';
const ID_RE='[\\w-]{11}';

function parseVideoId(input){
  const s=String(input||'').trim();
  if(!s)return null;
  if(/^[\w-]{11}$/.test(s))return s;
  try{
    const u=new URL(s.startsWith('http')?s:'https://'+s);
    const host=u.hostname.replace(/^www\./,'');
    if(host==='youtu.be'){
      const id=u.pathname.split('/').filter(Boolean)[0]||'';
      return /^[\w-]{11}$/.test(id)?id:null;
    }
    if(host==='youtube.com'||host.endsWith('.youtube.com')){
      const v=u.searchParams.get('v');
      if(v&&/^[\w-]{11}$/.test(v))return v;
      const m=u.pathname.match(/^\/(?:live|embed|shorts)\/([\w-]{11})\/?$/);
      if(m&&u.pathname!=='/embed/live_stream'&&u.pathname!=='/embed/live_stream/')return m[1];
    }
  }catch(e){}
  return null;
}

// 채널 URL만 정규화한다. 영상 URL과 구분하며 외부 호스트는 허용하지 않는다.
function parseChannelLiveUrl(input){
  const s=String(input||'').trim();
  if(!s||s.length>500)return null;
  const channelId=/^UC[\w-]{22}$/;
  const fromId=id=>channelId.test(id)?'https://www.youtube.com/channel/'+id+'/live':null;
  if(channelId.test(s))return fromId(s);
  try{
    const u=new URL(s.startsWith('@')?'https://www.youtube.com/'+s:/^https?:\/\//i.test(s)?s:'https://'+s);
    if(!['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)||u.username||u.password||u.port)return null;
    const p=decodeURIComponent(u.pathname).replace(/\/+$/,'');
    if(p==='/embed/live_stream')return fromId(u.searchParams.get('channel')||'');
    const c=p.match(/^\/channel\/(UC[\w-]{22})(?:\/live)?$/);
    if(c)return fromId(c[1]);
    const h=p.match(/^\/@([\p{L}\p{N}\p{M}_.-]{1,100})(?:\/live)?$/u);
    if(h)return 'https://www.youtube.com/@'+encodeURIComponent(h[1])+'/live';
    const l=p.match(/^\/(c|user)\/([\p{L}\p{N}\p{M}_.-]{1,100})(?:\/live)?$/u);
    if(l)return 'https://www.youtube.com/'+l[1]+'/'+encodeURIComponent(l[2])+'/live';
  }catch(e){}
  return null;
}

// 현재 페이지가 가리키는 영상 ID를 여러 단서에서 찾는다(앞쪽이 우선)
function pageVideoId(text,finalUrl){
  let m=new RegExp('"currentVideoEndpoint":\\{.{0,400}?"watchEndpoint":\\{"videoId":"('+ID_RE+')"','s').exec(text);
  if(m)return m[1];
  m=new RegExp('<link rel="canonical" href="https://www\\.youtube\\.com/watch\\?v=('+ID_RE+')"').exec(text);
  if(m)return m[1];
  m=new RegExp('<meta property="og:url" content="https://www\\.youtube\\.com/watch\\?v=('+ID_RE+')"').exec(text);
  if(m)return m[1];
  if(finalUrl){
    m=String(finalUrl).match(new RegExp('[?&]v=('+ID_RE+')'))||String(finalUrl).match(new RegExp('/live/('+ID_RE+')'));
    if(m)return m[1];
  }
  m=new RegExp('"videoDetails":\\{"videoId":"('+ID_RE+')"').exec(text);
  if(m)return m[1];
  return null;
}

// 판정 결과와 이유를 같이 돌려준다. 이유는 로그·진단용.
function detectLiveDetail(html,finalUrl){
  const text=String(html||'');
  const off=why=>({active:false,videoId:null,why});
  // 예정된 방송·대기실·이미 끝난 방송은 라이브가 아님
  if(/"status"\s*:\s*"LIVE_STREAM_OFFLINE"/.test(text))return off('upcoming-offline');
  if(/"isUpcoming"\s*:\s*true/.test(text)&&!/"isLiveNow"\s*:\s*true/.test(text))return off('upcoming');
  const hasEnd=/"endTimestamp"\s*:\s*"/.test(text);
  // 신호 1: 예전 구조 microformat.liveBroadcastDetails.isLiveNow
  const legacy=/"isLiveNow"\s*:\s*true/.test(text);
  // 신호 2: 현재 구조 videoPrimaryInfoRenderer.viewCount.videoViewCountRenderer.isLive
  const viewLive=/"videoViewCountRenderer"\s*:\s*\{(?:(?!"videoViewCountRenderer")[^]){0,700}?"isLive"\s*:\s*true/.test(text);
  // 신호 3: ytInitialPlayerResponse.videoDetails.isLive (끝난 방송 표시가 없을 때만)
  let detailsLive=false;
  const vd=new RegExp('"videoDetails":\\{"videoId":"'+ID_RE+'"').exec(text);
  if(vd){
    const seg=text.slice(vd.index,vd.index+12000);
    detailsLive=/"isLive"\s*:\s*true/.test(seg)&&!/"isLiveContent"\s*:\s*true\s*,\s*"isLive"\s*:\s*false/.test(seg);
  }
  const sig=hasEnd?null:legacy?'isLiveNow':viewLive?'viewCount.isLive':detailsLive?'videoDetails.isLive':null;
  if(!sig)return off(hasEnd?'ended':'no-live-signal');
  const id=pageVideoId(text,finalUrl);
  if(!id)return off('live-without-id');
  return {active:true,videoId:id,why:sig};
}

function detectLive(html,finalUrl){
  const d=detectLiveDetail(html,finalUrl);
  return {active:d.active,videoId:d.videoId};
}

async function fetchLiveStatus(fetchFn=fetch,livePage=LIVE_PAGE){
  const page=parseChannelLiveUrl(livePage);
  if(!page)throw new Error('invalid YouTube channel');
  const r=await fetchFn(page,{headers:{'User-Agent':UA,'Accept-Language':'ko-KR,ko;q=0.9,en;q=0.8','Cookie':COOKIE},redirect:'follow',signal:AbortSignal.timeout(12000)});
  if(r.status<200||r.status>=300)throw new Error('YouTube HTTP '+r.status);
  const html=await r.text();
  const d=detectLiveDetail(html,r.url);
  // 차단/동의 화면·불완전 응답은 방송 종료로 오판하지 않는다.
  if(d.why==='live-without-id')throw new Error('YouTube live video ID unavailable');
  if(!d.active&&d.why==='no-live-signal'&&(!/ytInitialData|ytInitialPlayerResponse|youtube\.com\/(?:channel\/|@|watch\?v=)/i.test(html)||/"status"\s*:\s*"LOGIN_REQUIRED"/.test(html)))throw new Error('YouTube live status unavailable');
  return {active:d.active,videoId:d.videoId,why:d.why,http:r.status,bytes:html.length,url:String(r.url||'').slice(0,120)};
}

// 한 채널을 감시하며, 채널 변경/해제 후 늦게 도착한 요청은 무시한다.
function createLiveMonitor({fetchStatus=page=>fetchLiveStatus(fetch,page),onChange=()=>{},endMisses=3,disabled=false}={}){
  let channel=null,generation=0,busy=false,misses=0;
  let state={active:false,videoId:null,status:'off'};
  let diag={at:0,active:false,videoId:null,why:null,http:null,bytes:0,url:null,err:null};
  const snapshot=()=>({...state,channelUrl:channel});
  function setChannel(value){
    const next=value?parseChannelLiveUrl(value):null;
    if(value&&!next)throw new Error('invalid YouTube channel');
    if(next===channel)return snapshot();
    channel=next;generation++;busy=false;misses=0;
    state={active:false,videoId:null,status:channel?(disabled?'disabled':'checking'):'off'};
    diag={at:0,active:false,videoId:null,why:state.status,http:null,bytes:0,url:channel,err:null};
    return snapshot();
  }
  async function poll(){
    if(!channel||busy||disabled)return snapshot();
    const g=generation,page=channel;busy=true;
    try{
      const st=await fetchStatus(page);
      if(g!==generation)return snapshot();
      diag={at:Date.now(),active:!!st.active,videoId:st.videoId||null,why:st.why||null,http:st.http||null,bytes:st.bytes||0,url:st.url||page,err:null};
      if(st.active&&/^[\w-]{11}$/.test(st.videoId||'')){
        misses=0;state={active:true,videoId:st.videoId,status:'live'};
      }else if(!state.active||++misses>=endMisses){
        misses=0;state={active:false,videoId:null,status:'offline'};
      }
    }catch(e){
      if(g!==generation)return snapshot();
      diag={at:Date.now(),active:false,videoId:null,why:'error',http:null,bytes:0,url:page,err:String(e&&e.message||e).slice(0,120)};
      if(!state.active||++misses>=endMisses){misses=0;state={active:false,videoId:null,status:'error'};}
    }finally{
      if(g===generation){busy=false;onChange(snapshot(),{...diag});}
    }
    return snapshot();
  }
  return {setChannel,poll,snapshot,diagnostic:()=>({...diag})};
}

// 공유 플레이어는 하나: 둘 다 방송 중이면 본채널, 아니면 실제 방송 중인 채널.
function selectLiveChannel(main,sub){
  if(main.active)return {...main,selected:'main'};
  if(sub.active)return {...sub,selected:'sub'};
  if(main.channelUrl)return {...main,selected:'main'};
  if(sub.channelUrl)return {...sub,selected:'sub'};
  return {...main,selected:null};
}

module.exports={CHANNEL_URL,LIVE_PAGE,UA,COOKIE,parseVideoId,parseChannelLiveUrl,detectLive,detectLiveDetail,fetchLiveStatus,createLiveMonitor,selectLiveChannel};
