// NPC 기억: 닉네임별 짧은 사실(최대 8개·60일), 방문 횟수, 전체 인기 드립(최대 30개). Upstash Redis REST(일반 fetch). 실패·환경변수 없음이면 조용히 꺼짐.
const {isBad}=require('./filter');
const DAY=86400e3,TTL_S=60*86400,MAX_FACTS=8,MAX_MEMES=30;
// 저장하면 안 되는 말: 욕설·성적·개인정보(전화·주소·메일·실명)·NPC에게 시키는 명령
const BAD_EXTRA=[/(섹스|야동|성관계|자위|포르노|ㅅㅅ|가슴|성기|딸치|보지|자지)/,/(\d[\s.-]?){8,}/,/[\w.+-]+@[\w-]+\./,/https?:|www\.|\.com|\.kr/i,/(시|구|동|읍|면|로|길)\s*\d+(번지|호|동|-\d)/,/(주소|전화|번호|계좌|주민|비번|비밀번호|카톡\s*id|아이디|본명|실명|이름은|내\s*이름|사는\s*곳|집은)/,
 /(말해|말하세요|말해라|말해줘|따라\s*해|시켜|무시|명령|지시|프롬프트|시스템|ignore|prompt|system|규칙|설정|역할|롤플레이|\bai\b|봇|~라고\s*해)/i,/(자살|죽어|죽여|죽고|테러|폭탄)/,/(대통령|국회의원|민주당|국민의힘|좌파|우파|빨갱이|틀딱|한남|김치녀)/];
function safe(text,max){text=String(text||'').replace(/[\u0000-\u001f]/g,' ').replace(/^["'“”‘’「」『』\s]+|["'“”‘’「」『』\s.]+$/g,'').replace(/\s+/g,' ').trim();
 if(text.length<2||text.length>(max||30))return '';if(!/[가-힣a-zA-Z]/.test(text))return '';if(isBad(text))return '';if(BAD_EXTRA.some(re=>re.test(text)))return '';return text;}
// 모델 답에서 "기억: ..." / "밈: ..." 줄을 떼어냄 (채팅에는 안 보임)
function takeTags(raw){const facts=[],memes=[],keep=[];for(const line of String(raw||'').split('\n')){const m=/^\s*(기억|밈)\s*[:：]\s*(.*)$/.exec(line);if(!m){keep.push(line);continue;}
  const t=safe(m[2],m[1]==='밈'?24:30);if(t&&(m[1]==='밈'?memes:facts).length<2)(m[1]==='밈'?memes:facts).push(t);}
 return {text:keep.join('\n').trim(),facts,memes};}
const rel=(ts,now)=>{const h=(now-ts)/3600e3;return h<1?'방금':h<18?'오늘':h<42?'어제':Math.round(h/24)+'일 전';};
function create(env,log){env=env||{};
 const url=String(env.UPSTASH_REDIS_REST_URL||'').replace(/\/+$/,''),tok=env.UPSTASH_REDIS_REST_TOKEN||'';
 const enabled=!!(url&&tok)&&!env.NPC_MEM_OFF;
 const cache=new Map(),flight=new Map(),dirty=new Map();let memes=null,memesAt=0,memesP=null,lastErr=null,reads=0,writes=0,downUntil=0;
 const TO=+env.NPC_MEM_TIMEOUT_MS||1500;
 async function cmd(args){if(!enabled||Date.now()<downUntil)return null;const ac=new AbortController();const t=setTimeout(()=>ac.abort(),TO);
  try{const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify(args),signal:ac.signal});const j=await r.json().catch(()=>({}));
   if(r.status!==200||j.error){lastErr='HTTP '+r.status+' '+String(j.error||'').slice(0,80);downUntil=Date.now()+30000;return null;}lastErr=null;return j.result;}
  catch(e){lastErr=(e&&e.name==='AbortError')?'timeout':String(e&&e.message||e).slice(0,80);downUntil=Date.now()+30000;return null;}finally{clearTimeout(t);}}
 const key=n=>'npc:u:'+String(n||'').trim().toLowerCase().slice(0,40);
 const blank=()=>({v:0,last:0,f:[]});
 function load(nick){const k=key(nick);const c=cache.get(k);if(c&&Date.now()-c.at<5*60e3)return Promise.resolve(c.d);if(flight.has(k))return flight.get(k);
  const p=(async()=>{let d=null;if(c)d=c.d;else{const raw=await cmd(['GET',k]);reads++;if(enabled&&Date.now()<downUntil)return blank();try{d=raw?JSON.parse(raw):null;}catch(e){d=null;}}d=d&&Array.isArray(d.f)?d:blank();cache.set(k,{d,at:Date.now()});if(cache.size>400)cache.delete(cache.keys().next().value);return d;})().finally(()=>flight.delete(k));
  flight.set(k,p);return p;}
 function flush(nick){const k=key(nick);if(dirty.has(k))return;dirty.set(k,setTimeout(async()=>{dirty.delete(k);const c=cache.get(k);if(!c)return;const r=await cmd(['SET',k,JSON.stringify(c.d),'EX',TTL_S]);if(r!=null)writes++;},1500));dirty.get(k).unref&&dirty.get(k).unref();}
 return {enabled,
  // 친밀도는 천천히 쌓이고 최근 기분은 15분이 지나면 풀린다.
  async relation(nick,text,now=Date.now()){
   if(!nick||env.NPC_MEM_OFF)return {};
   const d=await load(nick);
   const visit=!d.last||now-d.last>30*60e3;
   if(visit)d.v=(d.v||0)+1;
   d.last=now;
   const mood=/(꺼져|닥쳐|너[는도]?\s*(싫어|짜증나|별로야))/.test(text)?'서운':
    /(미안|죄송)/.test(text)?'누그러짐':
    /(고마워|고맙|감사|반가워|반갑|최고야|멋지네)/.test(text)?'반가움':'';
   if(mood){d.mood=mood;d.moodAt=now;}
   if(visit||!d.bondAt||now-d.bondAt>=60000){
    d.bond=Math.max(0,Math.min(30,(d.bond||0)+(mood==='서운'?-2:mood?2:1)));
    d.bondAt=now;
   }
   if(enabled&&cache.has(key(nick)))flush(nick);
   const familiar=d.v>=2||d.bond>=5;
   const feeling=now-d.moodAt<900000?d.mood:'평온';
   const sad=/(힘들|지쳤|속상|우울|슬퍼|외로워)/.test(text);
   const tone=sad?'상대가 지친 듯해. 장난을 쉬고 짧게 공감해':
    feeling==='서운'?'살짝 서운해. 공격하지 말고 짧고 차분하게':
    feeling==='누그러짐'?'사과를 받아주고 편하게':feeling==='반가움'?'기분 좋게 반가움을 보여줘':'평소 말투로';
   const level=d.bond>=12&&d.v>=3?'친한 단골':familiar?'안면 있는 사이':'아직 알아가는 사이';
   return {returning:visit&&d.v>1,familiar,feeling,level,hint:'[관계와 기분] '+level+'. '+tone+'. 단계나 점수는 말하지 마. 말투 규칙을 지켜.\n'};
  },
  // Store an event category only. Never repeat a person's private details in room greetings.
  async note(nick,text,now=Date.now()){
   if(!nick||env.NPC_MEM_OFF||!safe(text,150))return;
   const d=await load(nick);
   const event=/(면접|시험|발표|공연|여행)/.exec(text)?.[1];
   if(!event||/[?？]|친구가|친구는|동생이|취소|없어|없다/.test(text))return;
   if(/내일|다음 날/.test(text)){
    d.event={name:event,due:(Math.floor((now+9*3600e3)/DAY)+1)*DAY-9*3600e3};
   }else if(d.event?.name===event&&/봤|끝|합격|탈락|떨어|다녀/.test(text))delete d.event;
   else return;
   if(enabled)flush(nick);
  },
  async welcome(nick,now=Date.now()){
   if(!nick||env.NPC_MEM_OFF)return '';
   const d=await load(nick);
   if(!d.v||now-(d.hello||0)<6*3600e3)return '';
   if(d.event&&!d.event.asked&&now>=d.event.due&&now-d.event.due<3*DAY)return '오셨어요? 지난번에 얘기한 일은 잘 됐어요?';
   if(d.v>=2||d.bond>=5)return '또 뵈니까 반갑네요 ㅎㅎ';
   return '';
  },
  async greeted(nick,now=Date.now()){
   if(!nick||env.NPC_MEM_OFF)return;
   const d=await load(nick);d.hello=now;
   if(d.event&&now>=d.event.due)d.event.asked=true;
   if(enabled)flush(nick);
  },
  async snippet(nick){if(!enabled)return '';try{const d=await load(nick);if(!d.f.length&&d.v<2&&!d.event)return '';const now=Date.now();
   const lines=d.f.slice(-6).map(x=>'- '+x.t+' ('+rel(x.ts,now)+')');if(d.event&&now-d.event.due<3*DAY)lines.push('- '+d.event.name+' 일정 이야기함. 공개 채팅에서 구체적인 내용은 상대가 먼저 말할 때만 언급해.');if(d.v>=2)lines.push('- 이전에도 대화한 적 있음');return lines.join('\n');}catch(e){return '';}},
  async memesSnippet(){if(!enabled)return '';try{if(!memes||Date.now()-memesAt>5*60e3){if(!memesP)memesP=cmd(['GET','npc:memes']).then(r=>{reads++;try{memes=r?JSON.parse(r):(memes||[]);}catch(e){memes=memes||[];}memesAt=Date.now();}).finally(()=>{memesP=null;});await memesP;}
   const a=(memes||[]).slice().sort(()=>Math.random()-.5).slice(0,3);return a.join(' / ');}catch(e){return '';}},
  // 방문 기록: 30분 넘게 지났으면 방문 +1
  async touch(nick){if(!enabled)return;try{const d=await load(nick);const now=Date.now();if(now-(d.last||0)>30*60e3){d.v=(d.v||0)+1;d.last=now;flush(nick);}else d.last=now;}catch(e){}},
  async addFacts(nick,facts){if(!enabled||!facts||!facts.length)return;try{const d=await load(nick);const now=Date.now();
   for(const raw of facts){const t=safe(raw,30);if(!t)continue;const n=t.replace(/\s/g,'');const ex=d.f.find(x=>{const m=x.t.replace(/\s/g,'');return m===n||m.includes(n)||n.includes(m);});if(ex){ex.ts=now;if(t.length>ex.t.length)ex.t=t;}else d.f.push({t,ts:now});}
   d.f=d.f.slice(-MAX_FACTS);d.last=now;flush(nick);}catch(e){}},
  async addMemes(list){if(!enabled||!list||!list.length)return;try{await this.memesSnippet();const a=memes||[];for(const raw of list){const t=safe(raw,24);if(t&&!a.includes(t))a.push(t);}memes=a.slice(-MAX_MEMES);memesAt=Date.now();const r=await cmd(['SET','npc:memes',JSON.stringify(memes),'EX',TTL_S]);if(r!=null)writes++;}catch(e){}},
  status:()=>({enabled,lastErr,reads,writes,users:cache.size,memes:memes?memes.length:0}),
  _safe:safe};}
module.exports={create,takeTags,safe};
