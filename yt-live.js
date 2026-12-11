const CHANNEL_URL='https://www.youtube.com/@ERRDAYDRIP';
const LIVE_PAGE=CHANNEL_URL+'/live';
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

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

function detectLive(html, finalUrl){
  const text=String(html||'');
  const liveNow=/"isLiveNow"\s*:\s*true/.test(text);
  let id=null;
  const canon=/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/.exec(text);
  if(canon)id=canon[1];
  if(!id&&finalUrl){
    const m=String(finalUrl).match(/[?&]v=([\w-]{11})/)||String(finalUrl).match(/\/live\/([\w-]{11})/);
    if(m)id=m[1];
  }
  if(liveNow&&id)return {active:true,videoId:id};
  return {active:false,videoId:null};
}

async function fetchLiveStatus(fetchFn=fetch){
  const r=await fetchFn(LIVE_PAGE,{headers:{'User-Agent':UA,'Accept-Language':'ko-KR,ko;q=0.9,en;q=0.8'},redirect:'follow'});
  const html=await r.text();
  return detectLive(html,r.url);
}

module.exports={CHANNEL_URL,LIVE_PAGE,UA,parseVideoId,detectLive,fetchLiveStatus};
