// 🤖 NPC 손님: 실제 접속자가 적을 때 랜덤 손님이 들어와 춤추고 돌아다니며, "사람"이 친 채팅에만 대답함 (NPC끼리 대화 없음)
'use strict';
const MAP=require('./npc-map');const ROLLER=require('./public/roller.js');const SPOTS=MAP.SPOTS,SEATS=MAP.SEATS; // 클럽·포차·롤라장만 (극장·오락실 제외)

const NICKS=['밤도깨비','디스코킹','롤라장죽돌이','청바지소녀','포차단골','카세트테이프','종로멋쟁이','압구정오렌지','을지로감성','달빛소나타','나이트죽순이','고고장오빠','콜라텍왕자','젊은그대','토요일밤에','빙글빙글','춤추는꼬마','소주한잔','막걸리러버','닭발마니아','골뱅이무침','노가리','LP수집가','워크맨','삐삐세대','공중전화','오락실고수','통기타','별밤지기','밤하늘별','동네오빠','동네언니','부산갈매기','대전블루스','인천짠물','신촌블루스','홍대힙스터','응답하라88','쌍문동','미스터김','미스박','김부장','이대리','박과장','최사장님','순이','영자씨','춤신춤왕','흥부자','댄싱퀸','리듬타는곰','불금요정','야간열차','새벽감성','퇴근했어요','월급루팡','치맥요정','삼겹살','떡볶이','호떡','붕어빵','군고구마','미러볼','롤러스케이트','청춘다방','종이학','빨간구두','은하철도','뽀글파마','나팔바지','도시락','쫄쫄이','추억팔이','반짝이','라떼는말야'];
const PERSONAS=[
 {key:'regular',name:'7080 단골',desc:'7080 나이트 20년 단골. 옛날 노래와 추억 얘기를 좋아하고 정 많은 말투(~지, ~요 섞어서). 가끔 "라떼는" 드립',zones:{club:.5,pocha:.35,roller:.15},danceP:.35},
 {key:'dancer',name:'흥 넘치는 댄서',desc:'춤을 엄청 좋아하는 흥부자. 밝고 신나는 말투, ㅋㅋ와 이모지 자주 사용, 자꾸 같이 춤추자고 함',zones:{club:.6,pocha:.1,roller:.3},danceP:.85},
 {key:'pocha',name:'포차 감성파',desc:'포장마차에서 소주 한잔하며 수다 떠는 걸 좋아하는 감성파. 따뜻하고 차분한 말투, 안주 얘기 좋아함',zones:{club:.15,pocha:.7,roller:.15},danceP:.15},
 {key:'music',name:'음악 매니아',desc:'LP 모으는 음악 매니아. 지금 나오는 노래에 관심 많고 노래 얘기를 즐겨 함, 친근한 존댓말',zones:{club:.5,pocha:.3,roller:.2},danceP:.4},
 {key:'newbie',name:'친절한 뉴비',desc:'오늘 처음 와 본 친절한 손님. 예의 바르고 궁금한 게 많으며 자주 물어봄, 공손한 존댓말',zones:{club:.35,pocha:.35,roller:.3},danceP:.3}];
const SKINS=['','','','#f1c9a5','#e8b98f','#d9a273','#f6d5b8'];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const rnd=(a,b)=>a+Math.random()*(b-a);

function kstHour(now){return new Date((now||Date.now())+9*3600e3).getUTCHours();}
function timeOfDay(h){return h<6?'새벽':h<11?'아침':h<17?'오후':h<21?'저녁':'밤';}
function cleanSong(t){if(!t)return '';t=String(t).replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g,' ').replace(/official|music video|m\/v|\bmv\b|lyrics?|가사|\baudio\b|\bhd\b|\b4k\b/ig,' ').replace(/\s+/g,' ').trim();return t.length>28?t.slice(0,28)+'…':t;}

// ---------- 무료 내장 대화 엔진 ----------
const INTENTS=[
 ['bot',/(봇|npc|엔피씨|\bai\b|인공지능|로봇|사람이야|사람이에요|사람임|사람 맞|진짜 사람|gpt|챗봇)/i],
 ['greet',/(안녕|하이|ㅎㅇ|반가|방가|안뇽|hello|\bhi\b|처음 왔|첨 왔|하잉|왔어요|왔다)/i],
 ['bye',/(잘가|잘 가|바이|ㅂㅂ|ㅃㅃ|간다|갈게|가볼게|나갈|잘자|잘 자|굿밤|빠이|다음에 봐|담에 봐)/i],
 ['thanks',/(고마|감사|땡큐|ㄳ|thx|thank)/i],
 ['song',/(노래|곡|음악|제목|가수|틀어|신청|bgm|브금|플리|선곡|디제이|dj|뭐 나와)/i],
 ['dance',/(춤|댄스|무대|흔들|스테이지|부킹|블루스|막춤|트위스트|디스코)/i],
 ['drink',/(술|소주|맥주|한잔|한 잔|짠|건배|포차|안주|치킨|닭발|배고|위스키|칵테일|막걸리|먹을|먹고|먹자|밥)/i],
 ['love',/(사랑|연애|썸|애인|결혼|여친|남친|소개팅|솔로|커플)/i],
 ['tired',/(피곤|힘들|졸려|졸리|지쳐|우울|슬퍼|슬프|외로|심심|지루|짜증|스트레스|야근)/i],
 ['compliment',/(멋지|멋있|예쁘|이쁘|잘생|귀엽|옷 |옷이|패션|스타일|센스)/i],
 ['happy',/(좋아|신나|행복|최고|재밌|재미있|대박|굿|짱|기분 좋)/i],
 ['time',/(몇 ?시|시간|새벽|늦었|아침|퇴근|주말|불금|월요일)/i],
 ['where',/(어디 ?(있|야|예요|에요|계|임|에 있|세요)|위치|어디서 놀|지금 뭐 ?해|뭐하고 있|뭐 하고 있)/i],
 ['about',/(어디 ?살|사는 곳|지역|몇 ?살|나이|직업|뭐 하는|무슨 일|뭐하세요|뭐해|뭐 해|누구)/i],
 ['laugh',/(ㅋ{2,}|ㅎ{2,}|하하|크크|lol|웃기)/i],
 ['agree',/^(ㅇㅇ|응|네+|넹|넵|그래|맞아|ㅇㅋ|오케이|ok|좋지|그쵸|그러게|ㄹㅇ|인정)[\s!~.]*$/i],
 ['question',/(\?|뭐|왜|어떻게|추천|어때|어떰|있어요|인가요|나요)/]];
const TOPIC_NAME={song:'노래',dance:'춤',drink:'포차',love:'연애',tired:'요즘 피곤한',time:'시간',about:'사는',compliment:'패션',happy:'즐거운'};
const L={
 greet:['{nick}님 안녕하세요~ 반가워요! 😄','어서 오세요 {nick}님! {tod}에 딱 놀기 좋죠','오 {nick}님 하이~ 오늘 분위기 좋아요','{nick}님 반가워요! 저도 방금 왔어요 ㅎㅎ','{nick}님 왔다~ 오늘 사람 별로 없어서 심심했는데 잘됐다!','안녕하세요 {nick}님~ 편하게 놀다 가세요 🙌'],
 bye:['{nick}님 벌써 가요? 다음에 또 놀러 와요~ 👋','조심히 들어가요 {nick}님! 또 봐요','아쉽다ㅠ {nick}님 담에 또 한잔해요','잘 가요~ 오늘 즐거웠어요 {nick}님!','{nick}님 굿밤! 내일도 와요 ㅎㅎ'],
 thanks:['에이 별말씀을요 ㅎㅎ','천만에요 {nick}님~','고맙긴요, 같이 노는 거죠 뭐 😊','{nick}님이 더 고맙죠!'],
 song:['지금 나오는 거 "{song}" 맞죠? 이거 들으면 옛날 생각나요','"{song}" 완전 좋지 않아요? 볼륨 업!','이 노래 "{song}" 전주부터 심장 뛰어요 ㅋㅋ','신청곡은 DJ님한테 부탁하면 틀어 줄걸요? 저는 지금 "{song}" 좋아요','"{song}" 나오니까 몸이 저절로 움직이네요','{nick}님은 무슨 노래 좋아해요? 저는 지금 나오는 "{song}" 같은 거 최고'],
 songNone:['지금은 노래가 잠깐 쉬는 중인가 봐요','DJ님 곧 다음 곡 틀어 주실 거예요 ㅎㅎ','{nick}님은 무슨 노래 좋아해요?'],
 dance:['춤이요? 좋죠! 댄스 플로어로 와요 {nick}님 💃','저 막춤은 자신 있어요 ㅋㅋ 같이 흔들어요','무대 앞 플로어 조명 미쳤어요, 거기서 춰야 제맛','{nick}님 춤 버튼 눌러 봐요, 디스코 포즈 완전 웃겨요 ㅋㅋ','이 노래엔 트위스트죠! 🕺','저 아까부터 계속 춤췄더니 다리 아파요 ㅋㅋ 그래도 한 곡 더!'],
 drink:['포차 가면 닭발에 소주 한잔 딱이에요 🍶','저는 맥주파! {nick}님은 소주파예요?','{tod}엔 역시 따뜻한 국물에 한잔이죠','포차 이모님 안주 진짜 맛있어요, 회도 있어요','짠~! 🍻 {nick}님 건배!','배고프면 포차 테이블 앉아서 주문해 봐요, 알바생이 갖다줘요'],
 love:['연애 얘기는 소주 한잔하면서 해야죠 ㅋㅋ','저는 아직 솔로예요ㅠ {nick}님은요?','여기서 부킹하던 시절이 있었죠~ ㅋㅋ','썸 얘기 좋아요! 썰 풀어 주세요 ㅎㅎ'],
 tired:['에고 {nick}님 고생 많았어요… 여기서 노래 듣고 쉬다 가요','힘들 땐 신나는 노래 한 곡이 약이에요 💊','{tod}까지 수고했어요! 한잔하고 털어 버려요','심심하면 저랑 얘기해요 ㅎㅎ 아니면 춤 한판?','우울할 땐 무조건 댄스 플로어죠! 기분 좀 풀려요'],
 compliment:['어머 감사해요 ㅎㅎ {nick}님도 멋져요!','에이~ {nick}님 스타일이 더 좋은데요?','오늘 좀 신경 쓰고 왔어요 ㅋㅋ 알아봐 줘서 고마워요','{nick}님 옷 색깔 완전 7080 감성이에요 👍'],
 happy:['그쵸! 오늘 분위기 진짜 좋아요 😆','{nick}님 기분 좋으니까 저도 좋네요 ㅎㅎ','이 맛에 나이트 오죠!','완전 인정! 오늘 밤 불태워요 🔥'],
 time:['벌써 {tod}이네요, 시간 진짜 빨리 간다','{tod}에 이렇게 노는 거 너무 좋아요','지금 {hour}시쯤이죠? 아직 한창이에요 ㅋㅋ','저는 {tod}마다 여기 와요 ㅎㅎ'],
 about:['저는 그냥 동네 주민이에요 ㅋㅋ 노래 좋아서 자주 와요','에이 비밀이에요~ 그래도 여기 단골이에요 ㅎㅎ','저는 낮엔 일하고 밤엔 여기서 놀아요 ㅋㅋ','{nick}님은 어디서 접속했어요? 궁금하다'],
 laugh:['ㅋㅋㅋㅋ 아 웃겨','ㅋㅋㅋ {nick}님 텐션 좋아요','ㅎㅎㅎ 저도 웃음 터졌어요','ㅋㅋㅋ 그니까요','아 진짜 ㅋㅋㅋ'],
 agree:['그쵸 ㅎㅎ','맞아요 맞아','ㅇㅇ 완전요 ㅋㅋ','그러니까요~','인정이요 👍'],
 question:['음… 그건 저도 잘 모르겠어요 ㅎㅎ {nick}님 생각은요?','좋은 질문! 근데 일단 노래부터 즐겨요 ㅋㅋ','저라면 일단 플로어 가서 한 곡 추고 생각할래요 ㅋㅋ','오 그거 궁금하다, 아시는 분~?','글쎄요 ㅎㅎ 추천하자면 포차 닭발이랑 지금 노래요!'],
 bot:['네? 저 사람인데요 ㅋㅋ 오늘 좀 로봇춤 춰서 그런가','봇이라니 섭섭하네 ㅋㅋ 그냥 흥 많은 손님이에요','ㅋㅋㅋ 제가 그렇게 기계 같아요? 춤 보면 다를걸요','에이 설마요 ㅎㅎ 저 {nick}님이랑 얘기하는 거 재밌는데'],
 fallback:['오 그렇구나 ㅎㅎ','아 진짜요? ㅋㅋ','{nick}님 말 재밌게 한다 ㅋㅋ','그러게요~ 오늘 노래 좋다 그쵸','ㅎㅎ 더 얘기해 줘요','맞아요, 그런 날 있죠','{nick}님 오늘 뭐 하다 왔어요?','오호 ㅋㅋ 그건 몰랐네요','그래서 어떻게 됐어요? ㅋㅋ','저도 그 생각 했어요 ㅎㅎ'],
 where_club:['저 지금 클럽 안에 있어요! {act} 이쪽으로 와요 ㅋㅋ','클럽 플로어 쪽이요~ 조명 아래서 놀고 있어요 💃','저 클럽 안이에요, {nick}님도 들어와요!'],
 where_pocha:['저 포차에 있어요 🍶 {act}','포차 테이블이요~ {food} 시켜 놨으니까 와서 같이 먹어요','포차 거리에서 한잔하는 중이에요 ㅎㅎ 자리 있어요!'],
 where_roller:['저 롤라장이요 🛼 스케이트 타는 중!','롤라장에서 빙글빙글 도는 중이에요 ㅋㅋ 같이 타요','롤라장 왔어요~ 스케이트 신고 한 바퀴 돌아요!'],
 loc_club:['아 근데 클럽 조명 진짜 예쁘다 ㅎㅎ','여기 클럽 음악 빵빵해서 좋아요','플로어에서 한 곡 추고 올까 봐요 ㅋㅋ'],
 loc_pocha:['포차에서 먹는 {food} 진짜 꿀맛이에요 ㅎㅎ','포차 오니까 마음이 편해지네요','여기 포차 분위기 너무 좋아요 🍶'],
 loc_roller:['롤라장 한 바퀴 돌았더니 숨차요 ㅋㅋ','스케이트 타니까 옛날 롤라장 생각나요 🛼','롤라장 음악도 신나요 ㅎㅎ'],
 topic:['아까 {topic} 얘기 말인데요, 저도 은근 관심 있어요 ㅎㅎ','{topic} 얘기 계속해요 ㅋㅋ 재밌다','그나저나 {topic} 얘기 더 해 줘요 ㅎㅎ']};
const PL={ // 성격별 말투(일부 대사를 덮어씀)
 regular:{greet:['어이 {nick}님 왔어요? 여기 앉아요~ 라떼는 이 시간에 줄 섰다니까','{nick}님 반가워요! 옛날 생각나는 노래 많이 나와요 오늘'],song:['"{song}" 크~ 이거 나오면 옛날 생각나지','라떼는 이런 노래에 미러볼 아래서 밤새 놀았지 ㅋㅋ'],fallback:['허허 그렇지~','옛날엔 말이죠… 아 아니다 ㅋㅋ','그 시절 생각나네요 ㅎㅎ']},
 dancer:{greet:['{nick}님 하이~~ 💃 바로 플로어로 와요!!','왔다왔다 {nick}님! 같이 춤춰요 ㅋㅋㅋ'],dance:['춤 얘기 나오면 저 못 참아요 ㅋㅋ 플로어로 고고 🕺','저 지금도 추는 중이에요 ㅋㅋㅋ 옆으로 와요!'],fallback:['ㅋㅋㅋ 일단 춤부터!','신난다~~ 🎶','{nick}님 텐션 업! ㅋㅋ']},
 pocha:{greet:['{nick}님 어서 와요~ 포차에 자리 있어요, 한잔해요 🍶','반가워요 {nick}님, 날 추운데 국물 한 그릇 어때요'],drink:['소주는 역시 닭발이랑 먹어야죠 🍶','포차 불빛 아래서 한잔하는 게 제일 좋아요'],fallback:['그쵸… 이런 얘기는 한잔하면서 해야 제맛','ㅎㅎ 오늘 밤 공기 좋다','천천히 얘기해요, 시간 많아요']},
 music:{greet:['{nick}님 안녕하세요! 지금 "{song}" 나오는데 타이밍 좋네요 ㅎㅎ','반가워요~ 오늘 선곡 좋아요 {nick}님'],song:['"{song}" 이 곡 편곡 진짜 좋지 않아요?','저 LP로도 갖고 있는 노래예요 ㅋㅋ "{song}"','"{song}" 다음엔 뭐 나올지 기대돼요'],fallback:['음악 들으면서 얘기하니까 좋네요 ㅎㅎ','근데 지금 노래 좋다 그쵸?']},
 newbie:{greet:['안녕하세요 {nick}님! 저 오늘 처음 와 봤어요 ㅎㅎ','{nick}님 반갑습니다~ 여기 자주 오세요?'],question:['저도 처음이라 잘 몰라요ㅠ {nick}님이 알려 주세요!','오 저도 그거 궁금했어요!'],fallback:['우와 그렇군요!','{nick}님 덕분에 여기 적응하는 중이에요 ㅎㅎ','여기 원래 이렇게 재밌어요?']}};

function detect(text){const t=String(text||'').trim();for(const [k,re] of INTENTS)if(re.test(t))return k;return 'fallback';}
function fill(s,ctx){return s.replace(/\{(\w+)\}/g,(m,k)=>ctx[k]!=null?ctx[k]:'');}

function createBuiltin(){
 const recent=[];
 function choose(list){const fresh=list.filter(s=>!recent.includes(s));const s=pick(fresh.length?fresh:list);recent.push(s);if(recent.length>60)recent.shift();return s;}
 return function reply({persona,text,userNick,song,hour,memo,zone,food}){
  let intent=detect(text);zone=zone||'club';
  if(intent==='where')intent='where_'+zone;
  else if(intent==='fallback'&&Math.random()<.3)intent='loc_'+zone;
  if(intent==='song'&&!song)intent='songNone';
  if(intent==='fallback'&&memo&&memo.topic&&TOPIC_NAME[memo.topic]&&Math.random()<.35)intent='topic';
  const own=(PL[persona]||{})[intent];
  const list=own&&(!song&&own.some(s=>s.includes('{song}'))?false:Math.random()<.6)?own:(L[intent]||L.fallback);
  const ctx={nick:userNick,song:song||'이 노래',tod:timeOfDay(hour),hour:hour%12||12,topic:memo&&TOPIC_NAME[memo.topic]||'아까',food:food||(zone==='roller'?'라면':'닭발'),act:zone==='club'?'춤추는 중이에요':zone==='pocha'?'한잔하는 중이에요':'스케이트 타는 중이에요'};
  return {intent,text:fill(choose(list),ctx)};};
}

// ---------- (선택) 무료 AI: GEMINI_API_KEY 또는 GROQ_API_KEY 가 있으면 사용, 없거나 실패하면 내장 엔진 ----------
function aiMode(env){return env.GEMINI_API_KEY?'gemini':env.GROQ_API_KEY?'groq':'builtin';}
const escRe=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
function tidy(s,nick){s=String(s||'').replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean)[0]||'';
 s=s.replace(new RegExp('^\\s*'+escRe(nick)+'\\s*[:：]\\s*'),'').replace(/^["'“”「『]+|["'“”」』]+$/g,'').trim();
 const parts=s.match(/[^.!?~。]+[.!?~。]*\s*/g)||[s];s=parts.slice(0,2).join('').trim();return s.length>120?s.slice(0,118)+'…':s;}
function createAI(env,log){
 const cool={};let lastErr=null,lastOk=null,lastModel=null;
 const TIMEOUT=+env.NPC_AI_TIMEOUT_MS||4000;
 async function post(url,body,headers,signal){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal});const j=await r.json().catch(()=>({}));return {status:r.status,j};}
 async function gemini(sys,user,signal){
  const models=env.GEMINI_MODEL?[env.GEMINI_MODEL]:['gemini-2.5-flash','gemini-2.0-flash'];
  for(const m of models){if(cool[m]&&Date.now()<cool[m])continue;
   const gc={maxOutputTokens:120,temperature:.85,topP:.95};if(/2\.5/.test(m))gc.thinkingConfig={thinkingBudget:0};
   const {status,j}=await post('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{systemInstruction:{parts:[{text:sys}]},contents:[{role:'user',parts:[{text:user}]}],generationConfig:gc,
    safetySettings:['HARASSMENT','HATE_SPEECH','SEXUALLY_EXPLICIT','DANGEROUS_CONTENT'].map(c=>({category:'HARM_CATEGORY_'+c,threshold:'BLOCK_MEDIUM_AND_ABOVE'}))},{'x-goog-api-key':env.GEMINI_API_KEY},signal);
   if(status===200){const t=(((j.candidates||[])[0]||{}).content||{}).parts;const s=(t||[]).map(p=>p.text||'').join('').trim();if(s){lastModel=m;return s;}lastErr=m+': empty';continue;}
   lastErr=m+': HTTP '+status+' '+((j.error&&j.error.message)||'').slice(0,120);
   if(status===429||status>=500)cool[m]=Date.now()+60000;else if(status===404||status===400)cool[m]=Date.now()+600000;
   if(status===401||status===403)break;}
  return null;}
 async function groq(sys,user,signal){const m=env.GROQ_MODEL||'llama-3.1-8b-instant';const {status,j}=await post('https://api.groq.com/openai/v1/chat/completions',{model:m,max_tokens:120,temperature:.85,messages:[{role:'system',content:sys},{role:'user',content:user}]},{Authorization:'Bearer '+env.GROQ_API_KEY},signal);
  if(status===200){lastModel=m;return (((j.choices||[])[0]||{}).message||{}).content||null;}lastErr='groq: HTTP '+status;return null;}
 async function reply({npc,persona,text,userNick,song,hour,history,where,activity}){
  const mode=aiMode(env);if(mode==='builtin')return null;
  const P=PERSONAS.find(p=>p.key===persona)||PERSONAS[0];
  const sys='너는 웹 메타버스 "ERRDAY 7080 나이트"(7080 나이트클럽 + 80년대 포장마차 거리)에 놀러 온 손님 "'+npc+'"야. 성격: '+P.desc+'.\n'+
   '규칙: 채팅하는 사람처럼 자연스러운 한국어 구어체로 1~2문장(최대 60자 정도)만 답해. 상대 닉네임을 가끔 부르고, 지금 나오는 노래·시간대·앞 대화 흐름을 자연스럽게 반영해. '+
   (where?'지금 너는 '+where+'에 있고 '+(activity||'놀고 있어')+'. 어디냐고 물으면 그 위치와 하는 일을 자연스럽게 말해. ':'')+
   '설명조, 목록, 따옴표, 이름표("이름:") 쓰지 마. 욕설·성적·정치·개인정보 얘기는 웃으며 다른 화제로 돌려. 봇이냐고 물으면 장난스럽게 받아넘겨.';
  const user='지금 한국 시간: '+timeOfDay(hour)+' '+hour+'시\n지금 나오는 노래: '+(song||'없음')+'\n최근 채팅:\n'+(history||[]).map(h=>h.nick+': '+h.text).join('\n')+'\n\n방금 "'+userNick+'"님이 말함: '+text+'\n"'+npc+'"로서 짧게 대답:';
  const ac=new AbortController();const tm=setTimeout(()=>ac.abort(),TIMEOUT);
  try{const raw=mode==='gemini'?await gemini(sys,user,ac.signal):await groq(sys,user,ac.signal);const s=raw&&tidy(raw,npc);if(s){lastOk=Date.now();return s;}}
  catch(e){lastErr=(e&&e.name==='AbortError')?'timeout':String(e&&e.message||e).slice(0,120);}
  finally{clearTimeout(tm);}
  if(log)log('npc-ai fallback: '+lastErr);return null;}
 return {reply,status:()=>({mode:aiMode(env),model:lastModel,lastOk,lastErr})};
}

const ZONE_NAME={club:'클럽',pocha:'포차',roller:'롤라장'};
const FOOD_NAME={soju:'소주',beer:'맥주',dakbal:'닭발',kkom:'꼼장어',fish:'생선구이',squid:'오징어',chicken:'치킨',hoe:'회',ramen:'라면',tteokbokki:'떡볶이',cola:'콜라',cider:'사이다',whiskey:'위스키',cocktail:'칵테일',fruit:'과일'};
const DRINK_KINDS=['soju','beer','whiskey','cocktail','cola','cider'];
// 사람 위치 → 구역 (극장·오락실 등은 null: 따라가지 않음)
function zoneAt(x,z){if(ROLLER.inside(x,z))return 'roller';if(x>-11.8&&x<11.8&&z>-11.8&&z<11.8)return 'club';if(z>=12&&z<=30.2&&x>-13.5&&x<25.5&&!(x>13.8&&x<25.2&&z>12.4&&z<23.8))return 'pocha';return null;}
function activityText(n){const a=n.act||'';if(n.zone==='roller')return a==='skate'?'롤러스케이트 타는 중':a==='sit'?'롤라장 매점 테이블에 앉아 쉬는 중':'롤라장에서 쉬는 중';
 if(n.zone==='pocha')return a==='sit'?'포차 테이블에 앉아 '+(FOOD_NAME[n.food]||'소주')+' 먹고 마시는 중':'포차 거리 구경하는 중';
 return a==='dance'?'클럽 댄스 플로어에서 춤추는 중':a==='sit'?'클럽 테이블에 앉아 쉬는 중':'클럽 안에서 노는 중';}

function create(o){
 const {io,players,dirty,env=process.env,look,cleanText=t=>t,chatHist,getSong=()=>'',getClubOpen=()=>true,getRollerOpen=()=>true,getMusicPlaying=()=>true,table=null,log=()=>{}}=o;
 const S={enabled:!env.NPC_OFF,target:Math.max(0,Math.min(10,env.NPC_TARGET!=null?+env.NPC_TARGET:5))};
 const npcs=new Map(); // id -> 내부 상태(계획·자리·대화)
 const builtin=createBuiltin(),ai=createAI(env,log);
 const memo=new Map(); // 사람 id -> {topic,npc,t}
 const replyRange=(()=>{const v=String(env.NPC_REPLY_MS||'1200-3200').split('-').map(Number);return [v[0]||1200,v[1]||v[0]||3200];})();
 const TS=+env.NPC_TIME_SCALE||1; // 테스트용: 머무는 시간 줄이기
 const STEP_MS=200,WALK=1.15,SKATE=2.6;let seq=0,spawnQ=0,moveT=null,churnT=null,lastReplyAt=0;const pending=new Map();
 const stats={replies:0,ai:0,builtin:0,orders:0,eats:0};
 const isReal=p=>p&&!p.isNpc;
 const realIds=()=>Object.keys(players).filter(id=>isReal(players[id]));
 const liveIds=()=>realIds().filter(id=>!players[id].gone);
 const realCount=()=>realIds().length;
 const usedNick=n=>{n=n.toLowerCase();for(const id in players)if(String(players[id].nick||'').trim().toLowerCase()===n)return true;return false;};
 function randomNick(){const free=NICKS.filter(n=>!usedNick(n));if(free.length)return pick(free);for(let i=0;i<50;i++){const n=pick(NICKS)+(10+Math.floor(Math.random()*89));if(!usedNick(n))return n;}return '손님'+Math.floor(Math.random()*9000+1000);}
 function randomLook(){const g=Math.random()<.5?'m':'f';const P=['#1a1a1a','#f5f5f5','#e0262e','#ff8c00','#ffd400','#2f9e44','#2f7bff','#24306e','#7b2cbf','#ff69b4'];
  const HAIR={m:['','m1','m2','m4','m5','m1','m2'],f:['','f1','f2','f3','f4']};const SK=['#ff2d95','#ff5252','#ff8a00','#faff00','#b6ff00','#00ff66','#00ffd5','#00cfff','#2685ff','#bd4dff'];
  const raw={gender:g,style:pick(['basic','suit','disco','disco','hanbok','aerobic','suit','basic']),top:Math.random()<.6?pick(P):'',bottom:Math.random()<.5?pick(P):'',acc:pick(['none','none','none','glasses','sunglasses','sunglasses']),hair:pick(HAIR[g]),face:Math.floor(Math.random()*5),beard:g==='m'?pick(['','','','stubble','goatee','full','mustache']):'',skin:pick(SKINS),skateBoot:pick(SK),skateWheel:pick(SK),skateLace:pick(SK)};
  return look?look(raw):raw;}
 const open=z=>z==='club'?getClubOpen():z==='roller'?getRollerOpen():true;
 function zoneFor(P){const w=Object.entries(P.zones).filter(([z])=>open(z));let t=Math.random()*w.reduce((a,[,v])=>a+v,0);for(const [z,v] of w){if((t-=v)<=0)return z;}return 'pocha';}
 const SP=z=>SPOTS[z];
 function idxOf(z,kind){const L=SP(z);const a=L.map((s,i)=>i).filter(i=>L[i][2]===kind);return a;}
 function jitter(v,j=.3){return Math.round((v+rnd(-j,j))*100)/100;}
 function pubOf(id){const {isNpc,...r}=players[id];return {id,...r};}
 function sys(text){io.emit('chat',{sys:true,text});}
 function setMotion(n,m){const p=players[n.id];if(!p||p.rollerMotion===m)return;p.rollerMotion=m;io.emit('rollerMotion',{id:n.id,motion:m});}
 function route(z,a,b){if(a===b)return [b];const L=SP(z),prev=new Map([[a,-1]]),q=[a];while(q.length){const i=q.shift();if(i===b)break;for(const j of L[i][3])if(!prev.has(j)){prev.set(j,i);q.push(j);}}if(!prev.has(b))return null;const r=[];for(let i=b;i!==a;i=prev.get(i))r.unshift(i);return r;}
 function walkTo(n,z,target,opt={}){const r=route(z,n.spot,target);if(!r)return false;const L=SP(z);for(const i of r){const j=i===target&&opt.exact?0:(L[i][2]==='oval'?.15:.25);n.plan.push({t:'walk',to:[jitter(L[i][0],j),jitter(L[i][1],j)],spot:i,speed:opt.speed});}return true;}
 // ---------- 생성/퇴장 ----------
 function spawn(){
  if(!S.enabled)return null;const P=pick(PERSONAS),zone=zoneFor(P);
  const L=SP(zone);let si;if(zone==='club')si=pick(idxOf('club',Math.random()<P.danceP?'d':'l'));else if(zone==='roller')si=pick(idxOf('roller','oval'));else si=pick(idxOf('pocha','p'));
  const sp=L[si],id='npc_'+(++seq)+'_'+Math.random().toString(36).slice(2,7),nick=randomNick();
  players[id]={isNpc:true,cid:id,nick,...randomLook(),pos:[jitter(sp[0]),0,jitter(sp[1])],rot:rnd(-Math.PI,Math.PI),seat:null,carry:null,drinks:[],dance:0,rollerSkates:zone==='roller',rollerMotion:'idle',joinedAt:Date.now(),seen:Date.now()};
  const n={id,persona:P.key,P,zone,spot:si,seat:null,act:'idle',plan:[{t:'wait',ms:rnd(1500,5000)}],cur:null,zoneT:Date.now(),lastReply:0,food:null};npcs.set(id,n);
  io.emit('player',pubOf(id));sys(nick+' 님 입장!');ensureLoop();return id;}
 function despawn(id,quiet){const p=players[id];npcs.delete(id);for(const [k,t] of pending)if(t.npc===id){clearTimeout(t.timer);pending.delete(k);}if(!p||!p.isNpc)return;delete players[id];dirty.delete(id);io.emit('leave',id);if(!quiet)sys(p.nick+' 님 퇴장');}
 function want(){if(!S.enabled)return 0;return Math.max(0,S.target-realCount());} // 사람이 없어도 NPC 는 알아서 놀고 있음
 function sync(){
  for(const id of [...npcs.keys()])if(!players[id])npcs.delete(id);
  const realNicks=new Set(realIds().map(id=>String(players[id].nick||'').trim().toLowerCase()));
  for(const [id] of [...npcs])if(realNicks.has(String(players[id].nick).trim().toLowerCase()))despawn(id);
  // 사람이 NPC 가 앉은 자리를 원하면(같은 자리 신청) 비켜줌
  for(const id of realIds()){const s=players[id].seat;if(!s)continue;for(const n of npcs.values())if(n.seat&&n.seat.id===s){standUp(n);n.plan=[];}}
  watchHumans();
  const w=want(),have=npcs.size+spawnQ;
  if(have<w){const k=w-have,first=npcs.size===0;for(let i=0;i<k;i++){spawnQ++;const t=setTimeout(()=>{spawnQ--;if(npcs.size<want())spawn();},first&&i===0?150:300+i*rnd(500,1200));t.unref?.();}}
  else if(npcs.size>w){const ids=[...npcs.values()].sort((a,b)=>a.lastReply-b.lastReply).map(n=>n.id);despawn(ids[0]);}
  ensureLoop();scheduleChurn();}
 // ---------- 사람 쪽으로: 들어오거나 다른 구역으로 가면 1~2명이 자연스럽게 다가옴 ----------
 const seenReal=new Map();
 function watchHumans(){for(const id of liveIds()){const p=players[id];const z=p.pos?zoneAt(p.pos[0],p.pos[2]):null;
   if(!seenReal.has(id)){seenReal.set(id,z);if(z)attract(id,Math.random()<.6?2:1);}
   else if(seenReal.get(id)!==z){seenReal.set(id,z);if(z)attract(id,1);}}
  for(const id of [...seenReal.keys()])if(!players[id]||players[id].gone)seenReal.delete(id);
  for(const n of npcs.values())if(n.with&&(!players[n.with]||players[n.with].gone))n.with=null;}
 const transit=n=>(n.cur&&(n.cur.t==='zone'||n.cur.t==='skates'))||n.plan.some(a=>a.t==='zone'||a.t==='skates');
 function attract(uid,k){const u=players[uid];if(!u||!u.pos)return 0;const uz=zoneAt(u.pos[0],u.pos[2]);if(!uz)return 0;
  const all=[...npcs.values()];k=Math.min(k,2-all.filter(n=>n.with===uid).length,Math.ceil(all.length/2)-all.filter(n=>n.with).length);if(k<=0)return 0;
  const hop=z=>z===uz?0:(z==='pocha'||uz==='pocha')?1:2;
  const cand=all.filter(n=>!n.with&&!transit(n)).map(n=>({n,s:hop(n.zone)*30+Math.hypot(players[n.id].pos[0]-u.pos[0],players[n.id].pos[2]-u.pos[2])+(n.seat?8:0)+Math.random()*6})).sort((a,b)=>a.s-b.s).slice(0,k);
  for(const {n} of cand){n.with=uid;n.plan=[{t:'approach',uid,tries:0}];if(n.cur&&n.cur.t!=='walk')n.cur=null;if(n.act==='dance'){players[n.id].dance=0;n.act='idle';dirty.add(n.id);}}
  return cand.length;}
 function face(n,u){const p=players[n.id];if(!p||!u||!u.pos||n.seat)return;p.rot=Math.atan2(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2]);dirty.add(n.id);}
 function fixGear(n){const p=players[n.id];if(n.zone==='roller'&&!p.rollerSkates){n.plan.unshift({t:'route',zone:'roller',to:idxOf('roller','gear')[0]},{t:'wait',ms:2000},{t:'skates',on:true});return true;}
  if(n.zone!=='roller'&&p.rollerSkates){p.rollerSkates=false;p.rollerMotion='idle';io.emit('player',pubOf(n.id));}return false;}
 function approach(n,a){const u=players[a.uid],p=players[n.id];if(!u||u.gone||!isReal(u)||!u.pos){n.with=null;return;}
  const uz=zoneAt(u.pos[0],u.pos[2]);if(!uz){n.with=null;return;} // 극장·오락실 등은 따라가지 않음
  if(n.seat){standUp(n);n.plan.push({...a});return;}
  if(uz!==n.zone){if(a.tries>3){n.with=null;return;}const hop=n.zone!=='pocha'?'pocha':uz;if(!open(hop)||!leaveZone(n,hop)){n.with=null;return;}n.plan.push({...a,tries:a.tries+1});return;}
  if(fixGear(n)){n.plan.push({...a});return;}
  // 사람이 앉아 있으면 같은 테이블 빈자리에 같이 앉음
  const tb=u.seat&&/^[YTR]\d-/.test(u.seat)?u.seat.split('-')[0]:null;
  if(tb){const seat=SEATS.find(s=>s.table===tb&&s.zone===n.zone&&!seatBusy(s.id));if(seat){const via=seat.via.slice().sort((x,y)=>(route(n.zone,n.spot,x)||[]).length-(route(n.zone,n.spot,y)||[]).length)[0];if(walkTo(n,n.zone,via)){n.plan.push({t:'walk',to:seat.stand.slice(),spot:via},{t:'sit',seat},{t:'seated',ms:rnd(60000,120000)*TS,uid:a.uid,withTable:tb});return;}}}
  const L=SP(n.zone),taken=new Set([...npcs.values()].filter(m=>m!==n&&m.target!=null).map(m=>m.target));
  const c=L.map((s,i)=>({i,d:Math.hypot(s[0]-u.pos[0],s[1]-u.pos[2])})).filter(o=>o.d>=1.3&&!['door','rdoor','gear'].includes(L[o.i][2])&&!taken.has(o.i)).sort((x,y)=>x.d-y.d);
  if(!c.length){n.with=null;return;}const t=c[Math.random()<.7?0:Math.min(1,c.length-1)];n.target=t.i;
  if(!walkTo(n,n.zone,t.i,{speed:p.rollerSkates?SKATE:WALK})){n.with=null;n.target=null;return;}
  n.plan.push({t:'hang',uid:a.uid,ms:rnd(40000,90000)*TS,re:a.re||0});}
 function hang(n,a,now){const u=players[a.uid],p=players[n.id];if(!u||u.gone||!u.pos){n.with=null;n.target=null;a.done=true;return;}
  if(!a.end){a.end=now+a.ms;a.next=0;n.act='hang';face(n,u);}
  if(now>=a.end){n.with=null;n.target=null;p.dance=0;a.done=true;dirty.add(n.id);return;}
  if(now<a.next)return;a.next=now+rnd(1500,3000);
  const d=Math.hypot(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2]),uz=zoneAt(u.pos[0],u.pos[2]);
  if(uz!==n.zone||d>7||(u.seat&&!n.seat)){p.dance=0;a.done=true;n.target=null;if(uz&&a.re<4)n.plan.unshift({t:'approach',uid:a.uid,tries:0,re:a.re+1});else n.with=null;return;}
  face(n,u);
  if(n.zone==='club'&&getMusicPlaying()&&L_DANCE(n)){if(!p.dance){p.dance=1+Math.floor(Math.random()*3);dirty.add(n.id);}}else if(p.dance&&Math.random()<.2){p.dance=0;dirty.add(n.id);}}
 const L_DANCE=n=>{const sp=SP('club')[n.target!=null?n.target:n.spot];return sp&&sp[2]==='d'?Math.random()<.8:Math.random()<.25;};
 function scheduleChurn(){if(churnT||!npcs.size)return;const ms=+env.NPC_CHURN_MS||rnd(5*60e3,10*60e3);churnT=setTimeout(()=>{churnT=null;if(npcs.size&&realCount()){const now=Date.now();const c=[...npcs.values()].filter(n=>now-n.lastReply>60000);if(c.length){despawn(pick(c).id);const t=setTimeout(()=>{if(npcs.size<want())spawn();},rnd(3000,8000));t.unref?.();}}scheduleChurn();},ms);churnT.unref?.();}
 // ---------- 자리: 앉기/일어나기, 음식·술 ----------
 const seatBusy=id=>Object.values(players).some(p=>p.seat===id);
 const tableNpcCount=tb=>[...npcs.values()].filter(n=>n.seat&&n.seat.table===tb).length;
 const tableHasReal=tb=>realIds().some(id=>{const s=players[id].seat;return s&&s.startsWith(tb+'-');});
 function freeSeats(zone){return SEATS.filter(s=>s.zone===zone&&!seatBusy(s.id)&&tableNpcCount(s.table)<2&&!tableHasReal(s.table));}
 function sitDown(n,seat){const p=players[n.id];if(!p||seatBusy(seat.id))return false;n.seat=seat;n.act='sit';p.seat=seat.id;p.dance=0;p.pos=[seat.x,seat.y||0,seat.z];io.emit('seat',{id:n.id,seat:seat.id});dirty.add(n.id);return true;}
 function standUp(n){const p=players[n.id];if(!p||!n.seat)return;const s=n.seat;n.seat=null;n.act='idle';p.seat=null;p.pos=[s.stand[0],0,s.stand[1]];io.emit('seat',{id:n.id,seat:null});dirty.add(n.id);
  const L=SP(n.zone);n.spot=s.via.slice().sort((a,b)=>Math.hypot(L[a][0]-s.stand[0],L[a][1]-s.stand[1])-Math.hypot(L[b][0]-s.stand[0],L[b][1]-s.stand[1]))[0];
  n.plan.unshift({t:'walk',to:[jitter(L[n.spot][0]),jitter(L[n.spot][1])],spot:n.spot});}
 function planSit(n,ms){const c=freeSeats(n.zone);if(!c.length)return false;const L=SP(n.zone);
  const seat=c.sort((a,b)=>Math.hypot(a.x-L[n.spot][0],a.z-L[n.spot][1])-Math.hypot(b.x-L[n.spot][0],b.z-L[n.spot][1]))[Math.floor(Math.random()*Math.min(3,c.length))];
  const via=seat.via.slice().sort((a,b)=>(route(n.zone,n.spot,a)||[]).length-(route(n.zone,n.spot,b)||[]).length)[0];
  if(!walkTo(n,n.zone,via))return false;n.plan.push({t:'walk',to:seat.stand.slice(),spot:via},{t:'sit',seat},{t:'seated',until:0,ms});return true;}
 function seatedTick(n,a,now){ // 앉아 있는 동안: 가끔 주문하고, 테이블 음식·술을 먹고 마심
  const p=players[n.id];if(!n.seat){a.done=true;return;}
  if(!a.until){a.until=now+a.ms;a.next=now+rnd(2500,5000)*TS;a.ordered=false;}
  if(a.uid){const u=players[a.uid];if(!u||u.gone||!u.seat||!u.seat.startsWith(a.withTable+'-'))a.until=Math.min(a.until,now+rnd(2000,6000));else if(Math.random()<.05)face(n,u);}
  if(now>=a.until){standUp(n);if(a.uid){n.with=null;}a.done=true;return;}
  if(now<a.next)return;a.next=now+rnd(7000,15000)*TS;
  const tb=n.seat.table;if(!table)return;const kinds=table.kinds(tb);
  if(kinds.length&&Math.random()<.85){const kind=n.food&&kinds.includes(n.food)&&Math.random()<.5?n.food:pick(kinds);if(table.consume(n.id,tb,kind,!tableHasReal(tb)&&!a.uid)){n.food=kind;stats.eats++;}return;}
  if(!a.ordered&&table.canOrder(tb)){const menu=table.menu(tb);if(menu.length){const k=pick(menu);if(table.order(n.id,p.nick,tb,k)){a.ordered=true;n.food=k;stats.orders++;a.until=Math.max(a.until,now+30000*TS);}}}}
 // ---------- 활동 고르기 ----------
 function leaveZone(n,to){const z=n.zone,L=SP(z);
  if(z==='club'&&to==='pocha'){const d=idxOf('club','door')[0];if(!walkTo(n,'club',d))return false;n.plan.push({t:'zone',zone:'pocha',spot:idxOf('pocha','door')[0]});return true;}
  if(z==='pocha'&&to==='club'){const d=idxOf('pocha','door')[0];if(!walkTo(n,'pocha',d))return false;n.plan.push({t:'zone',zone:'club',spot:idxOf('club','door')[0]});return true;}
  if(z==='pocha'&&to==='roller'){const d=idxOf('pocha','rdoor')[0];if(!walkTo(n,'pocha',d))return false;n.plan.push({t:'zone',zone:'roller',spot:idxOf('roller','door')[0]});const g=idxOf('roller','gear')[0];n.plan.push({t:'route',zone:'roller',to:g},{t:'wait',ms:2500},{t:'skates',on:true});return true;}
  if(z==='roller'&&to==='pocha'){const g=idxOf('roller','gear')[0];if(!walkTo(n,'roller',g,{speed:SKATE}))return false;n.plan.push({t:'wait',ms:2000},{t:'skates',on:false},{t:'route',zone:'roller',to:idxOf('roller','door')[0]},{t:'zone',zone:'pocha',spot:idxOf('pocha','rdoor')[0]});return true;}
  return false;}
 function choose(n,now){
  const p=players[n.id],z=n.zone,L=SP(z),P=n.P,musicOn=getMusicPlaying(),inZone=now-n.zoneT;
  p.dance=0;n.act='idle';if(p.rollerSkates)setMotion(n,'idle');n.target=null;
  if(fixGear(n))return;
  if(z==='club'&&!getClubOpen()){n.zone='pocha';n.zoneT=now;const si=pick(idxOf('pocha','p')),sp=SP('pocha')[si];n.spot=si;n.seat=null;p.seat=null;p.pos=[jitter(sp[0]),0,jitter(sp[1])];io.emit('player',pubOf(n.id));n.plan.push({t:'wait',ms:3000});return;}
  // 다른 구역으로 이동 (극장·오락실은 안 감)
  const stay=+env.NPC_ZONE_MS||60000;
  if(inZone>stay&&Math.random()<.22){const opts=Object.entries(P.zones).filter(([k])=>k!==z&&open(k)).filter(([k])=>!(z==='club'&&k==='roller')&&!(z==='roller'&&k==='club'));
   if(z==='club'&&!opts.length)opts.push(['pocha',1]);
   if(opts.length){let t=Math.random()*opts.reduce((a,[,v])=>a+v,0),to=opts[0][0];for(const [k,v] of opts){if((t-=v)<=0){to=k;break;}}
    if(z==='club'&&to==='roller')to='pocha';if(leaveZone(n,to))return;}}
  const r=Math.random();
  if(z==='club'){
   if(musicOn&&r<P.danceP*.8+.1){const d=pick(idxOf('club','d'));walkTo(n,'club',d);n.plan.push({t:'dance',ms:rnd(20000,50000)*TS});return;}
   if(r<.75&&Math.random()<.45&&planSit(n,rnd(30000,70000)*TS))return;
   if(r<.85){walkTo(n,'club',pick(idxOf('club','l')));n.plan.push({t:'wait',ms:rnd(5000,14000)});return;}
   n.plan.push({t:'turn'},{t:'wait',ms:rnd(5000,12000)});return;}
  if(z==='pocha'){
   if(r<.6&&planSit(n,rnd(45000,110000)*TS))return;
   if(r<.85){walkTo(n,'pocha',pick(idxOf('pocha','p')));n.plan.push({t:'wait',ms:rnd(4000,12000)});return;}
   n.plan.push({t:'turn'},{t:'wait',ms:rnd(4000,10000)});return;}
  if(z==='roller'){
   if(r<.65){const ov=idxOf('roller','oval');let start=ov.includes(n.spot)?n.spot:ov.reduce((b,i)=>Math.hypot(L[i][0]-p.pos[0],L[i][1]-p.pos[2])<Math.hypot(L[b][0]-p.pos[0],L[b][1]-p.pos[2])?i:b,ov[0]);
    const dir=Math.random()<.5?1:-1,laps=1+Math.floor(Math.random()*3);n.act='skate';
    if(start!==n.spot)n.plan.push({t:'walk',to:[L[start][0],L[start][1]],spot:start,speed:SKATE});
    const k0=ov.indexOf(start);for(let k=1;k<=ov.length*laps;k++){const i=ov[((k0+dir*k)%ov.length+ov.length)%ov.length];n.plan.push({t:'walk',to:[jitter(L[i][0],.2),jitter(L[i][1],.2)],spot:i,speed:SKATE});}
    n.plan.push({t:'wait',ms:rnd(3000,8000)});return;}
   if(r<.85&&planSit(n,rnd(30000,60000)*TS))return;
   walkTo(n,'roller',pick(idxOf('roller','l')),{speed:SKATE});n.plan.push({t:'wait',ms:rnd(4000,9000)});return;}}
 // ---------- 매 200ms: 걷거나 타는 NPC 만 위치 갱신 (기존 'm' 묶음 방송 재사용) ----------
 function ensureLoop(){if(moveT||!npcs.size)return;moveT=setInterval(step,STEP_MS);moveT.unref?.();}
 function step(){if(!npcs.size){clearInterval(moveT);moveT=null;return;}const now=Date.now();
  for(const n of npcs.values()){const p=players[n.id];if(!p)continue;
   if(!n.cur)n.cur=n.plan.shift()||null;
   if(!n.cur){choose(n,now);continue;}
   const a=n.cur;
   if(a.t==='walk'){const sp=a.speed||(p.rollerSkates?SKATE:WALK),dx=a.to[0]-p.pos[0],dz=a.to[1]-p.pos[2],d=Math.hypot(dx,dz),s=sp*STEP_MS/1000;
    if(p.rollerSkates)setMotion(n,'skate');if(p.dance){p.dance=0;}
    if(d<=s){p.pos=[a.to[0],0,a.to[1]];n.spot=a.spot;n.cur=null;if(p.rollerSkates&&!(n.plan[0]&&n.plan[0].t==='walk'))setMotion(n,'idle');}
    else{p.pos=[Math.round((p.pos[0]+dx/d*s)*100)/100,0,Math.round((p.pos[2]+dz/d*s)*100)/100];p.rot=Math.atan2(dx,dz);}
    p.seen=now;dirty.add(n.id);continue;}
   if(a.t==='route'){n.cur=null;const before=n.plan;n.plan=[];walkTo(n,a.zone,a.to,{speed:p.rollerSkates?SKATE:WALK});n.plan.push(...before);continue;}
   if(a.t==='wait'){if(!a.end)a.end=now+a.ms*TS;if(now>=a.end)n.cur=null;continue;}
   if(a.t==='turn'){p.rot=rnd(-Math.PI,Math.PI);dirty.add(n.id);n.cur=null;continue;}
   if(a.t==='dance'){if(!a.end){a.end=now+a.ms;n.act='dance';p.dance=1+Math.floor(Math.random()*3);dirty.add(n.id);}
    if(now>=a.end||!getMusicPlaying()){p.dance=0;n.act='idle';dirty.add(n.id);n.cur=null;}continue;}
   if(a.t==='approach'){n.cur=null;approach(n,a);continue;}
   if(a.t==='hang'){hang(n,a,now);if(a.done)n.cur=null;continue;}
   if(a.t==='sit'){n.cur=null;if(!sitDown(n,a.seat)){n.plan=[];}continue;}
   if(a.t==='seated'){seatedTick(n,a,now);if(a.done)n.cur=null;continue;}
   if(a.t==='zone'){n.cur=null;n.zone=a.zone;n.spot=a.spot;n.zoneT=now;const sp=SP(a.zone)[a.spot];n.plan.unshift({t:'walk',to:[sp[0],sp[1]],spot:a.spot});continue;}
   if(a.t==='skates'){n.cur=null;p.rollerSkates=!!a.on;p.rollerMotion='idle';p.dance=0;io.emit('player',pubOf(n.id));continue;}
   n.cur=null;}}
 // ---------- 대화: 사람 채팅에만 반응 (NPC 가 한 말은 onChat 으로 절대 들어오지 않음) ----------
 function chooseNpc(text,uid){
  const list=[...npcs.values()].filter(n=>players[n.id]);if(!list.length)return null;
  const low=String(text).toLowerCase();
  const named=list.filter(n=>low.includes(String(players[n.id].nick).toLowerCase())).sort((a,b)=>players[b.id].nick.length-players[a.id].nick.length);
  if(named.length)return {n:named[0],named:true};
  const m=memo.get(uid);if(m&&m.npc&&npcs.has(m.npc)&&Date.now()-m.t<120000&&Math.random()<.7)return {n:npcs.get(m.npc),named:false};
  const me=players[uid];const dist=n=>me&&me.pos?Math.hypot(players[n.id].pos[0]-me.pos[0],players[n.id].pos[2]-me.pos[2]):0;
  list.sort((a,b)=>(a.lastReply-b.lastReply)||(dist(a)-dist(b)));return {n:list[0],named:false};}
 function shouldReply(text,uid,named){
  if(named||env.NPC_ALWAYS_REPLY)return true;const it=detect(text);
  if(['greet','bye','bot','question','song','thanks','where'].includes(it))return true;
  const m=memo.get(uid);if(!m)return true;
  if(Date.now()-m.t<90000)return Math.random()<.85;
  return Math.random()<.6;}
 function onChat(uid,text){
  const u=players[uid];if(!isReal(u)||!S.enabled||!npcs.size)return; // NPC 말에는 절대 반응하지 않음
  text=String(text||'').trim();if(!text||text.startsWith('/'))return;
  const prev=pending.get(uid);if(prev){prev.text=text;return;} // 연달아 치면 마지막 말에 한 번만
  const ch=chooseNpc(text,uid);if(!ch)return;
  if(!shouldReply(text,uid,ch.named))return;
  const [a,b]=replyRange;let delay=rnd(a,b)+Math.min(a,text.length*25*(a/1200));
  const gap=lastReplyAt+a*.8-(Date.now()+delay);if(gap>0)delay+=gap;
  const job={npc:ch.n.id,text,timer:null};pending.set(uid,job);ch.n.lastReply=Date.now();lastReplyAt=Date.now()+delay;
  job.timer=setTimeout(async()=>{
   const n=npcs.get(job.npc),p=players[job.npc],u2=players[uid];
   if(!n||!p||!u2){pending.delete(uid);return;}
   const song=cleanSong(getSong()),hour=kstHour(),mm=memo.get(uid)||{};
   const history=(chatHist||[]).slice(-6),where=ZONE_NAME[n.zone],activity=activityText(n);
   let out=null,src='ai';try{out=await ai.reply({npc:p.nick,persona:n.persona,text:job.text,userNick:u2.nick,song,hour,history,where,activity});}catch(e){out=null;}
   if(!out){src='builtin';out=builtin({persona:n.persona,text:job.text,userNick:u2.nick,song,hour,memo:mm,zone:n.zone,food:FOOD_NAME[n.food]||''}).text;}
   pending.delete(uid);if(!players[job.npc]||!npcs.has(job.npc))return;
   out=cleanText(String(out).slice(0,200));
   const it=detect(job.text);memo.set(uid,{topic:TOPIC_NAME[it]?it:mm.topic,npc:job.npc,t:Date.now()});
   if(memo.size>200)memo.delete(memo.keys().next().value);
   if(u2.pos){const d=Math.hypot(u2.pos[0]-p.pos[0],u2.pos[2]-p.pos[2]),same=zoneAt(u2.pos[0],u2.pos[2])===n.zone;
    if(same&&d>6&&!n.with&&!n.seat&&!transit(n)){n.with=uid;n.plan=[{t:'approach',uid,tries:0}];if(n.cur&&n.cur.t!=='walk')n.cur=null;} // 멀면 대화하러 조금 다가감
    else if(d<12&&!n.seat&&!(n.cur&&n.cur.t==='walk'))face(n,u2);}
   n.lastReply=Date.now();stats.replies++;stats[src]++;
   const t=Date.now();if(chatHist){chatHist.push({nick:p.nick,text:out,t});if(chatHist.length>50)chatHist.shift();}
   io.emit('chat',{id:job.npc,nick:p.nick,text:out,t});
  },delay);job.timer.unref?.();}
 function setConfig(c){c=c||{};if(typeof c.enabled==='boolean')S.enabled=c.enabled;if(c.target!=null&&c.target!==''&&Number.isFinite(+c.target))S.target=Math.max(0,Math.min(10,Math.round(+c.target)));
  if(!S.enabled)for(const id of [...npcs.keys()])despawn(id);
  else{const w=want();while(npcs.size>w){const id=[...npcs.keys()].pop();despawn(id);}}
  sync();return status();}
 function zones(){const z={club:0,pocha:0,roller:0};for(const n of npcs.values())z[n.zone]++;return z;}
 function status(){return {enabled:S.enabled,targetCount:S.target,activeCount:npcs.size,realCount:realCount(),zones:zones(),aiMode:aiMode(env),ai:ai.status(),replies:stats.replies,aiReplies:stats.ai,builtinReplies:stats.builtin,orders:stats.orders,eats:stats.eats};}
 function settings(){return {enabled:S.enabled,target:S.target};}
 function restore(s){if(!s||env.NPC_OFF)return;if(typeof s.enabled==='boolean')S.enabled=s.enabled;if(Number.isFinite(+s.target))S.target=Math.max(0,Math.min(10,+s.target));}
 function debug(){return [...npcs.values()].map(n=>({id:n.id,with:n.with||null,nick:players[n.id]&&players[n.id].nick,zone:n.zone,act:n.act,seat:n.seat&&n.seat.id,skates:!!(players[n.id]&&players[n.id].rollerSkates),pos:players[n.id]&&players[n.id].pos,food:n.food}));}
 const syncT=setInterval(sync,2000);syncT.unref?.();
 return {sync,onChat,setConfig,status,settings,restore,realCount,debug,isNpc:id=>npcs.has(id),stop(){clearInterval(syncT);clearInterval(moveT);clearTimeout(churnT);}};
}
module.exports={zoneAt,create,detect,createBuiltin,cleanSong,kstHour,timeOfDay,SPOTS,SEATS,NICKS,PERSONAS,aiMode,tidy,activityText,ZONE_NAME};
