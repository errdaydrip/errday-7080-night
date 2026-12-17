// 요청이 있을 때만 뉴스 헤드라인을 잠깐 가져옴(연합뉴스 RSS, 실패하면 구글뉴스 KR). 메모리 캐시 45분.
const CASUAL=/(재밌는|재미있는|재밌|웃긴|핫한|핫이슈|가벼운|연예|스포츠|화제|이슈|이야깃거리|얘깃거리|(오늘|요즘).{0,10}(뭐|무슨|뭔).{0,10}(있|없|일|얘기|이야기|소식)|(무슨|뭔)\s*일\s*(있|없|났|생))/;
const HARD=/(속보|시사|정치|국회|대통령|선거|사회\s*(소식|뉴스))/;
const NEWS=/(뉴스|헤드라인|세상\s*(돌아가|소식)|오늘\s*(소식|사건)|요즘\s*(소식|근황))/;
// 'news'(일반 뉴스·시사) / 'chat'(재밌는 뉴스·오늘 뭐 얘기 → 연예·스포츠 수다거리) / ''
// '재밌는 뉴스'처럼 가벼운 수식어가 붙으면 chat이 우선. 속보·시사·정치 등 명시적 요청만 news.
const LIGHT=/(재밌|웃긴|핫한|가벼운|연예|스포츠)/;
function kindOf(text){text=String(text||'');if(HARD.test(text))return 'news';if(LIGHT.test(text))return 'chat';if(NEWS.test(text))return 'news';if(CASUAL.test(text))return 'chat';return '';}
const Y='https://www.yna.co.kr/rss/';
const G=t=>'https://news.google.com/rss/headlines/section/topic/'+t+'?hl=ko&gl=KR&ceid=KR:ko';
const FEEDS={news:[{cat:'뉴스',url:Y+'news.xml',alt:'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko',n:6}],
 chat:[{cat:'연예',url:Y+'entertainment.xml',alt:G('ENTERTAINMENT'),n:5},{cat:'스포츠',url:Y+'sports.xml',alt:G('SPORTS'),n:5}]};
const dec=s=>String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
function parse(xml,n){const out=[];const re=/<item>([\s\S]*?)<\/item>/g;let m;while((m=re.exec(String(xml)))&&out.length<n){const t=/<title>([\s\S]*?)<\/title>/.exec(m[1]);if(!t)continue;let s=dec(t[1]).replace(/\s+-\s+[^-]{2,20}$/,'');if(s.length>=6)out.push(s.slice(0,70));}return out;}
function create(env,log){env=env||{};const cache=new Map();const TO=+env.NPC_NEWS_TIMEOUT_MS||2500,TTL=(+env.NPC_NEWS_TTL_MIN||45)*60e3;let lastErr=null;
 async function get1(f,freshOnly=false){const c=cache.get(f.url);if(c&&Date.now()-c.at<TTL)return c.items;
  for(const u of new Set([f.url,f.alt])){const ac=new AbortController();const t=setTimeout(()=>ac.abort(),TO);
   try{const r=await fetch(u,{headers:{'User-Agent':'Mozilla/5.0 errday-npc','Accept':'application/rss+xml,application/xml,text/xml'},signal:ac.signal});if(r.status!==200){lastErr='HTTP '+r.status;continue;}
    const items=parse(await r.text(),f.n).map(title=>({cat:f.cat,title}));if(items.length){cache.set(f.url,{items,at:Date.now()});lastErr=null;return items;}}
   catch(e){lastErr=(e&&e.name==='AbortError')?'timeout':String(e&&e.message||e).slice(0,80);}finally{clearTimeout(t);}}
  return !freshOnly&&c?c.items:[];}
 // kind 에 맞는 헤드라인 목록 (실패하면 빈 배열)
 async function get(kind,{freshOnly=false}={}){const fs=FEEDS[kind];if(!fs)return [];try{let items=(await Promise.all(fs.map(f=>get1(f,freshOnly)))).flat();if(kind==='chat')items=items.filter(x=>!/사고|사망|범죄|화재|구속|기소|정치|대통령|국회|선거|시위|폭행|살인|재해|참사/.test(x.title));return items;}catch(e){return [];}}
 async function search(topic){
  const t=String(topic||'').replace(/[^\p{L}\p{N}\s-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,60);if(t.length<2)return [];
  const u='https://news.google.com/rss/search?q='+encodeURIComponent(t+' when:2d')+'&hl=ko&gl=KR&ceid=KR:ko';
  const items=await get1({url:u,alt:u,cat:'뉴스',n:4},true);
  if(cache.size>100)cache.delete(cache.keys().next().value);
  return items;
 }
 return {get,search,status:()=>({lastErr,cached:cache.size})};}
function block(kind,items){if(!kind||!items||!items.length)return '';
 const list=items.map(x=>'['+x.cat+'] '+x.title).join('\n');
 if(kind==='chat')return '[방금 가져온 오늘 실제 헤드라인(연예·스포츠)]\n'+list+'\n상대가 "오늘 뭐 재밌는 얘기·이슈 없어?"처럼 물었어. 이 중 가장 수다거리 될 만한 것 1~2개를 뉴스 앵커처럼 읽지 말고 친구한테 툭 전하는 극도로 짧은 말투로 던져(예: "오늘 이강인 골 넣었대", "OO 열애설 떴던데요ㅋㅋ"). 주어+일어난 일+~대요/~던데요 형태로 15자 안팎. 제목에 없는 내용은 절대 지어내지 마. 사고·범죄·비극은 피하고 가벼운 것 위주.\n';
 return '[방금 가져온 오늘 실제 뉴스 헤드라인]\n'+list+'\n상대가 뉴스·시사를 물었어. 이 중 하나를 골라 친구한테 말하듯 짧게 전해(앵커 말투 금지). 제목에 없는 내용은 지어내지 마. 정치 얘기는 가볍게 반응만 하고 어느 편도 들지 말고, 의견·평가·찬반·특정 정당·인물 비난 금지.\n';}
module.exports={create,kindOf,parse,block};
