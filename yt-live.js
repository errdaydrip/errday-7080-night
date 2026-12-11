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
    if(host.endsWith('youtube.com')){
      const v=u.searchParams.get('v');
      if(v&&/^[\w-]{11}$/.test(v))return v;
      const m=u.pathname.match(/\/(?:live|embed|shorts)\/([\w-]{11})/);
      if(m)return m[1];
    }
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
  const sig=legacy?'isLiveNow':hasEnd?null:viewLive?'viewCount.isLive':detailsLive?'videoDetails.isLive':null;
  if(!sig)return off(hasEnd?'ended':'no-live-signal');
  const id=pageVideoId(text,finalUrl);
  if(!id)return off('live-without-id');
  return {active:true,videoId:id,why:sig};
}

function detectLive(html,finalUrl){
  const d=detectLiveDetail(html,finalUrl);
  return {active:d.active,videoId:d.videoId};
}

async function fetchLiveStatus(fetchFn=fetch){
  const r=await fetchFn(LIVE_PAGE,{headers:{'User-Agent':UA,'Accept-Language':'ko-KR,ko;q=0.9,en;q=0.8','Cookie':COOKIE},redirect:'follow'});
  const html=await r.text();
  const d=detectLiveDetail(html,r.url);
  return {active:d.active,videoId:d.videoId,why:d.why,http:r.status,bytes:html.length,url:String(r.url||'').slice(0,120)};
}

module.exports={CHANNEL_URL,LIVE_PAGE,UA,COOKIE,parseVideoId,detectLive,detectLiveDetail,fetchLiveStatus};
