// 🤖 NPC 손님: 실제 접속자가 적을 때 랜덤 손님이 들어와 춤추고 돌아다니며, "사람"이 친 채팅에만 대답함 (NPC끼리 대화 없음)
'use strict';
const MAP=require('./npc-map');const ROLLER=require('./public/roller.js');const SPOTS=MAP.SPOTS,SEATS=MAP.SEATS; // 클럽·포차·롤라장만 (극장·오락실 제외)

const NICKS=['밤도깨비','디스코킹','롤라장죽돌이','청바지소녀','포차단골','카세트테이프','종로멋쟁이','압구정오렌지','을지로감성','달빛소나타','나이트죽순이','고고장오빠','콜라텍왕자','젊은그대','토요일밤에','빙글빙글','춤추는꼬마','소주한잔','막걸리러버','닭발마니아','골뱅이무침','노가리','LP수집가','워크맨','삐삐세대','공중전화','오락실고수','통기타','별밤지기','밤하늘별','동네오빠','동네언니','부산갈매기','대전블루스','인천짠물','신촌블루스','홍대힙스터','응답하라88','쌍문동','미스터김','미스박','김부장','이대리','박과장','최사장님','순이','영자씨','춤신춤왕','흥부자','댄싱퀸','리듬타는곰','불금요정','야간열차','새벽감성','퇴근했어요','월급루팡','치맥요정','삼겹살','떡볶이','호떡','붕어빵','군고구마','미러볼','롤러스케이트','청춘다방','종이학','빨간구두','은하철도','뽀글파마','나팔바지','도시락','쫄쫄이','추억팔이','반짝이','라떼는말야'];
const PERSONAS=[
 {key:'regular',name:'7080 단골',desc:'7080 나이트 20년 단골. 옛날 노래와 추억 얘기를 좋아하고 정 많은 말투(~지, ~요 섞어서). 가끔 "라떼는" 드립',zones:{club:.5,pocha:.35,roller:.15},danceP:.35},
 {key:'dancer',name:'흥 넘치는 댄서',desc:'춤을 엄청 좋아하는 흥부자. 밝은 편이지만 호들갑 없이 ㅋㅋ 정도만 쓰는 말투, 가끔 춤 얘기를 함',zones:{club:.6,pocha:.1,roller:.3},danceP:.85},
 {key:'pocha',name:'포차 감성파',desc:'포장마차에서 소주 한잔하며 수다 떠는 걸 좋아하는 감성파. 따뜻하고 차분한 말투, 안주 얘기 좋아함',zones:{club:.15,pocha:.7,roller:.15},danceP:.15},
 {key:'music',name:'음악 매니아',desc:'LP 모으는 음악 매니아. 지금 나오는 노래에 관심 많고 노래 얘기를 즐겨 함, 친근한 존댓말',zones:{club:.5,pocha:.3,roller:.2},danceP:.4},
 {key:'newbie',name:'친절한 뉴비',desc:'오늘 처음 와 본 친절한 손님. 예의 바르고 궁금한 게 많으며 자주 물어봄, 공손한 존댓말',zones:{club:.35,pocha:.35,roller:.3},danceP:.3}];
const SKINS=['','','','#f1c9a5','#e8b98f','#d9a273','#f6d5b8'];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const rnd=(a,b)=>a+Math.random()*(b-a);

// 읽고(2~4초) + 글자 수에 비례해 타자 치는(글자당 120~180ms) 시간 → 보통 4~9.5초
function rangeOf(v,d){if(v==null||v==='')return d;const a=String(v).split('-').map(Number);return [a[0]||d[0],a[1]||a[0]||d[1]];}
function readMs(env){const r=rangeOf(env&&env.NPC_REPLY_MS,null);return r?rnd(r[0],r[1]):rnd(2000,4200);}
function typeMs(len,env,read){if(env&&env.NPC_REPLY_MS)return 0;read=read||3000;const t=len*rnd(120,180)+rnd(300,1000);return Math.round(Math.max(4000-read,Math.min(9500-read,t)));}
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
 greet:['ㅎㅇ','안녕하세요','오 ㅎㅇㅎㅇ','반가워요 ㅎㅎ','ㅎㅇ 어서오세요','오 안녕하세요 ㅋㅋ','{nick}님 ㅎㅇ','왔다 ㅋㅋ 안녕하세요'],
 bye:['ㅂㅂ','가시게요? 잘가요','넵 들어가세요 ㅎㅎ','ㅂㅂ 담에 또 봐요','굿밤요','벌써 가심? ㅋㅋ','{nick}님 잘가요'],
 thanks:['ㅇㅇ 뭘요','ㅎㅎ 별거 아님','에이 아니에요 ㅋㅋ','넵 ㅎㅎ'],
 song:['이거 {song} 맞죠 ㅋㅋ','{song} 오랜만이네','{song} 은근 좋네요','노래 좋다 {song} 맞나','아 이 노래 옛날 생각나네','{song} 나오네 ㅎㅎ 좋다','dj 노래 취향 괜찮네 ㅋㅋ {song}'],
 songNone:['지금 노래 쉬는듯 ㅋㅋ','어 노래 끊겼나','잠깐 조용하네 ㅎㅎ'],
 dance:['춤은 못추는데 ㅋㅋ 구경만','플로어 사람 없어서 민망함 ㅋㅋ','ㅋㅋ 한곡만 추고 올까','춤 버튼 누르면 웃긴 포즈 나옴 ㅋㅋ','저는 막춤 ㅋㅋ','트위스트 한번 가야죠 ㅎㅎ','다리 아파서 좀 쉬는중 ㅋㅋ'],
 drink:['소주 땡기네 ㅋㅋ','저는 맥주파 ㅎㅎ','포차 닭발 은근 맛있음','안주 뭐 시킴','아 배고프다','한잔 해야하는데 ㅋㅋ','건배 ㅋㅋ','{tod}엔 국물에 소주지'],
 love:['연애 ㅋㅋ 저는 모솔 아닌 모솔','썸이요? 썰 좀 풀어봐요 ㅋㅋ','솔로 ㅠㅠ 님은요','ㅋㅋ 여기 오면 다 솔로임'],
 tired:['고생했네요 ㅠㅠ','아 저도 피곤함 ㅋㅋ','{tod}까지 일하셨어요 ㅠ','쉬다 가요 ㅎㅎ 노래나 듣고','힘내요 ㅠㅠ 한잔 하고 털어요','ㅇㅈ 요즘 다 피곤하죠'],
 compliment:['ㅋㅋ 감사해요 님도 괜찮은데요','아 옷 신경쓰고 왔는데 ㅎㅎ','오 알아봐주시네 ㅋㅋ','님 옷 괜찮다','ㅎㅎ 고마워요'],
 happy:['ㅇㅈ 분위기 괜찮음','ㅋㅋ 개좋네','ㄹㅇ 오늘 노래 좋다','ㅎㅎ 저도 기분 좋음'],
 time:['벌써 {tod}이네 ㅋㅋ','{hour}시네요 시간 빠르다','{tod}에 접속하는 사람들 다 비슷함 ㅋㅋ','아직 안자요 ㅋㅋ'],
 about:['그냥 동네 사람임 ㅋㅋ','저는 낮에 일하고 밤에 놀러옴 ㅎㅎ','비밀 ㅋㅋ','님은 어디서 오셨어요','나이는 비밀로 할래요 ㅋㅋ'],
 laugh:['ㅋㅋㅋㅋㅋ','ㅋㅋㅋ 뭐임','ㅎㅎ 웃기네','ㅋㅋㅋ ㅇㅈ','아 ㅋㅋㅋ'],
 agree:['ㅇㅇ','ㄹㅇ','ㅇㅈ ㅋㅋ','그니까요 ㅎㅎ','맞아요'],
 question:['음 저도 잘 모르겠음 ㅋㅋ','글쎄요 ㅎㅎ 님은요','헐 저도 궁금한데','저라면 일단 한잔 ㅋㅋ','모르겠다 아시는분'],
 bot:['ㅋㅋ 사람인데요','봇은 아닌데 ㅋㅋ 왜요','ㅋㅋㅋ 그런소리 자주 들음','아 저 사람임 ㅋㅋ 말투가 이래서'],
 fallback:['오','헐','ㅋㅋ 그렇구나','아 진짜요','ㅇㅇ','그러게요 ㅎㅎ','근데 은근 그럼','오 ㅋㅋ','ㅎㅎ 그래서요','저도 그생각함','ㄹㅇ','뭔가 알것같음 ㅋㅋ'],
 where_club:['저 클럽 안임 ㅋㅋ {act}','클럽 쪽이요 ㅎㅎ','플로어 근처에 있어요 ㅋㅋ'],
 where_pocha:['포차에서 한잔중 ㅋㅋ','포차요 {food} 먹는중','포차 테이블에 앉아있음 ㅎㅎ'],
 where_roller:['롤라장이요 ㅋㅋ 타는중','롤라장 돌고있음 ㅎㅎ','롤라장 은근 재밌네 지금 거기임'],
 loc_club:['여기 조명 은근 이쁘다','클럽 음악 빵빵하네 ㅋㅋ','플로어 한번 가볼까'],
 loc_pocha:['{food} 은근 맛있네','포차오면 맘이 편함 ㅎㅎ','아 소주 땡긴다'],
 loc_roller:['롤라장 한바퀴 돌았더니 숨참 ㅋㅋ','스케이트 오랜만이라 다리 후들거림','롤라장 은근 재밌네'],
 topic:['아까 {topic} 얘기 말인데 ㅋㅋ 저도 관심있음','{topic} 얘기 더 해봐요 ㅎㅎ','근데 {topic} 얘기 계속 하고싶음 ㅋㅋ']};
const PL={ // 성격별 말투(일부 대사를 덮어씀)
 regular:{greet:['어 왔네요 ㅎㅎ 안녕하세요','라떼는 이 시간에 줄 섰는데 ㅋㅋ ㅎㅇ'],song:['{song} 크 이거 옛날에 많이 들었는데','라떼는 이런 노래에 미러볼 밑에서 놀았지 ㅋㅋ'],fallback:['허허 그렇지','옛날엔 말이죠 아 아니다 ㅋㅋ','그시절 생각나네']},
 dancer:{greet:['ㅎㅇ 춤추러 왔죠 ㅋㅋ','왔다 ㅋㅋㅋ 안녕하세요'],dance:['춤 얘기 나오면 못참지 ㅋㅋ','저 지금도 추는중 ㅋㅋㅋ'],fallback:['ㅋㅋㅋ 일단 춤부터','신난다 ㅋㅋ','텐션 좋네 ㅋㅋ']},
 pocha:{greet:['ㅎㅇ 한잔 하실래요 ㅋㅋ','안녕하세요 포차 분위기 좋음 ㅎㅎ'],drink:['소주는 닭발이지 ㅋㅋ','포차 불빛 밑에서 한잔이 최고임'],fallback:['그쵸 이런 얘기는 한잔하면서 해야 제맛','ㅎㅎ 밤공기 좋다','천천히 얘기해요 ㅎㅎ']},
 music:{greet:['ㅎㅇ {song} 나오는데 타이밍 좋네요 ㅎㅎ','안녕하세요 선곡 괜찮죠 ㅋㅋ'],song:['{song} 편곡 좋죠 이거','{song} 저 LP로도 있음 ㅋㅋ','다음곡 뭐나올지 궁금하네 노래 좋음'],fallback:['음악들으면서 얘기하니 좋네요','근데 지금 노래 좋다']},
 newbie:{greet:['안녕하세요 저 오늘 처음 와봤어요 ㅎㅎ','ㅎㅇ 여기 자주 오세요'],question:['저도 처음이라 잘 몰라요 ㅠㅠ','헐 저도 그거 궁금했는데'],fallback:['오 그렇군요','님 덕분에 적응하는중 ㅋㅋ','여기 원래 이래요']}};
const INIT=['ㅎㅇ','안녕하세요','오 사람 왔다 ㅋㅋ','여기 분위기 괜찮네','지금 노래 좋다','오 어서오세요','처음 오셨어요','반가워요 ㅎㅎ','{nick}님 ㅎㅇ','{song} 좋죠 이거'];
const QUIET={club:['노래 좋다','이노래 오랜만이네','플로어 사람 좀 늘었으면','{song} 오랜만에 듣네','조명 은근 이쁨','춤추고 싶은데 혼자라 민망 ㅋㅋ'],
 pocha:['아 배고프다','포차에서 한잔중','소주 땡기네','{food} 먹고싶다','여기 안주 뭐가 맛있어요'],
 roller:['롤라장 은근 재밌네','스케이트 오랜만에 타니까 다리 후들거림','한바퀴 더 돌까','롤라장 노래도 괜찮다'],
 any:['다들 어디계심','님들 뭐하심','여기 자주 오시는분 계세요','오늘 사람 별로 없네','여기 사람 좀 늘었으면'],
 night:['새벽에 안주무시네 ㅋㅋ','내일 출근인데 ㅋㅋ 못자겠다','잠이 안와서 왔음 ㅋㅋ']};
// NPC 끼리 아주 가끔 한 번 주고받는 잡담 (A 한마디 → B 한마디, 거기서 끝)
const BANTER=[
 {z:'club',a:'이 노래 진짜 오랜만이네',b:['ㅇㅈ 옛날 생각남','ㄹㅇ 이거 많이 들었는데']},
 {z:'club',a:'플로어 사람 없어서 민망함 ㅋㅋ',b:['ㅋㅋ 일단 나가면 됨','저도 구경만 하는중']},
 {z:'club',s:1,a:'{song} 좋다',b:['ㅇㅇ 이거 좋음','오 이 노래 맞음 ㅋㅋ']},
 {z:'club',a:'조명 은근 이쁘네',b:['ㅇㅇ 분위기 괜찮음','ㅋㅋ 미러볼 개좋네']},
 {z:'pocha',a:'아 배고프다',b:['포차 닭발 은근 맛있음','ㅋㅋ 주문하세요']},
 {z:'pocha',a:'소주 한잔 땡기네',b:['ㅇㅈ 저도 ㅋㅋ','저는 맥주파 ㅎㅎ']},
 {z:'pocha',a:'여기 안주 뭐가 맛있어요',b:['저는 오징어 추천','닭발이요 ㅋㅋ']},
 {z:'roller',a:'롤라장 은근 재밌네',b:['ㅇㅇ 한바퀴 돌면 시간 빨리감','ㅋㅋ 저도 다리 후들거림']},
 {z:'roller',a:'스케이트 오랜만에 타니까 어렵다',b:['ㅋㅋ 처음엔 다 그래요','저도 넘어질뻔함']},
 {z:'any',a:'다들 어디계심',b:['저 여기 있음 ㅋㅋ','저도 구경중']},
 {z:'any',a:'오늘 사람 별로 없네',b:['ㅇㅇ 좀 조용하네','원래 이 시간엔 이래요']},
 {z:'any',a:'노래 좋다',b:['ㅇㅈ 선곡 괜찮네','ㄹㅇ']},
 {z:'any',n:1,a:'새벽에 안주무시네 ㅋㅋ',b:['님도 안주무시잖아요 ㅋㅋ','잠이 안와서 ㅎㅎ']}];
function banterPick(zone,hour,song){const night=hour<6||hour>=23;const c=BANTER.filter(x=>(x.z===zone||x.z==='any')&&(!x.s||song)&&(!x.n||night));if(!c.length)return null;const x=pick(c);const f=t=>human(t.replace(/\{song\}/g,song||''));return {a:f(x.a),b:f(pick(x.b))};}
// 닉네임 부르기: 풀닉네임(예: 하늘사랑) 또는 앞/뒤 토막 + 호칭(하늘님, 사랑씨, 하늘아 ...)
const HON=/^(님|씨|오빠|누나|언니|형|샘|쌤|군|양|아|야)/;const SINGLE=new Set(['아','야','형','샘','쌤','군','양']);const HANGUL=/[가-힣]/;
function nickChunks(nick){const base=String(nick||'').trim().replace(/[0-9\s]+$/,'');const out=new Set();const L=[...base];if(base.length>=2&&base!==String(nick||'').trim())out.add(base);
 for(const w of base.split(/[^가-힣A-Za-z]+/).filter(x=>x.length>=2))if(w!==base)out.add(w);
 if(L.length>=3)for(let k=2;k<=Math.min(3,L.length-1);k++){out.add(L.slice(0,k).join(''));out.add(L.slice(L.length-k).join(''));}
 return [...out];}
function matchNick(text,nick){const t=String(text||'').toLowerCase(),full=String(nick||'').trim().toLowerCase();if(!t||!full)return null;
 if(t.includes(full))return {score:2,len:full.length};
 let best=null;for(const c of nickChunks(full)){let i=-1;while((i=t.indexOf(c,i+1))>=0){
   if(i>0&&HANGUL.test(t[i-1]))continue; // 다른 단어의 일부 ("우리포차님" 등) 는 제외
   const m=HON.exec(t.slice(i+c.length));if(!m)continue;
   const next=t[i+c.length+m[0].length];if(SINGLE.has(m[0])&&next&&HANGUL.test(next))continue; // "하늘아래", "사랑해요" 같은 일반 단어 오인 방지
   if(!best||c.length>best.len)best={score:1,len:c.length};}}
 return best;}
// 이모지·느낌표 없는 커뮤니티 말투로 다듬기
function human(s){s=String(s||'').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/!+/g,'').replace(/\s+/g,' ').trim();return s.replace(/[.]+$/,'').trim();}

function detect(text){const t=String(text||'').trim();for(const [k,re] of INTENTS)if(re.test(t))return k;return 'fallback';}
function fill(s,ctx){return s.replace(/\{(\w+)\}/g,(m,k)=>ctx[k]!=null?ctx[k]:'');}

function createBuiltin(){
 const recent=[];
 let proactive=null;
 function choose(list){const fresh=list.filter(s=>!recent.includes(s));const s=pick(fresh.length?fresh:list);recent.push(s);if(recent.length>60)recent.shift();return s;}
 const reply=function({persona,text,userNick,song,hour,memo,zone,food}){
  let intent=detect(text);zone=zone||'club';
  if(intent==='where')intent='where_'+zone;
  else if(intent==='fallback'&&Math.random()<.3)intent='loc_'+zone;
  if(intent==='song'&&!song)intent='songNone';
  if(intent==='fallback'&&memo&&memo.topic&&TOPIC_NAME[memo.topic]&&Math.random()<.35)intent='topic';
  const own=(PL[persona]||{})[intent];
  const list=own&&(!song&&own.some(s=>s.includes('{song}'))?false:Math.random()<.6)?own:(L[intent]||L.fallback);
  const ctx={nick:userNick,song:song||'이 노래',tod:timeOfDay(hour),hour:hour%12||12,topic:memo&&TOPIC_NAME[memo.topic]||'아까',food:food||(zone==='roller'?'라면':'닭발'),act:zone==='club'?'춤추는 중이에요':zone==='pocha'?'한잔하는 중이에요':'스케이트 타는 중이에요'};
  return {intent,text:human(fill(choose(list),ctx))};};
 reply.proactive=function({kind,zone,song,hour,userNick,food}){
  const night=hour<6||hour>=23;let list=kind==='init'?INIT:[...(QUIET[zone]||[]),...QUIET.any,...(night?QUIET.night:[]),...(night?QUIET.night:[])];
  list=list.filter(x=>song||!x.includes('{song}'));
  const ctx={nick:userNick||'',song:song||'',food:food||(zone==='roller'?'라면':'닭발'),tod:timeOfDay(hour)};
  return human(fill(choose(list),ctx));};
 return reply;
}

// ---------- (선택) 무료 AI: GEMINI_API_KEY 또는 GROQ_API_KEY 가 있으면 사용, 없거나 실패하면 내장 엔진 ----------
function aiMode(env){return env.GEMINI_API_KEY?'gemini':env.GROQ_API_KEY?'groq':'builtin';}
const escRe=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
function tidy(s,nick){s=String(s||'').replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean)[0]||'';
 s=s.replace(new RegExp('^\\s*'+escRe(nick)+'\\s*[:：]\\s*'),'').replace(/^["'“”「『]+|["'“”」』]+$/g,'').trim();
 const parts=s.match(/[^.!?~。]+[.!?~。]*\s*/g)||[s];s=human(parts.slice(0,2).join(''));return s.length>70?s.slice(0,70).trim():s;}
function createAI(env,log){
 const cool={};let lastErr=null,lastOk=null,lastModel=null,disc=null,discAt=0,noThink=new Set();
 const TIMEOUT=+env.NPC_AI_TIMEOUT_MS||12000; /* 전체 제한(후보 여러 개 시도 포함) */
 const GBASE='https://generativelanguage.googleapis.com/v1beta/models';
 const PER=+env.NPC_AI_MODEL_TIMEOUT_MS||4500; /* 모델 하나가 느리면 그 모델만 포기하고 다음 후보로 */
 function sub(signal){const c=new AbortController();const t=setTimeout(()=>c.abort(),PER);const f=()=>c.abort();if(signal){if(signal.aborted)c.abort();else signal.addEventListener('abort',f,{once:true});}return {signal:c.signal,done(){clearTimeout(t);signal&&signal.removeEventListener('abort',f);}};}
 const isAbort=e=>e&&(e.name==='AbortError'||e.name==='TimeoutError');
 async function post(url,body,headers,signal){const sb=sub(signal);try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:sb.signal});const j=await r.json().catch(e=>{if(isAbort(e))throw e;return {};});return {status:r.status,j};}finally{sb.done();}}
 const emsg=j=>((j&&j.error&&j.error.message)||'').slice(0,120);
 // 기본 후보 모델(최신 flash 우선). GEMINI_MODEL 이 있으면 그것부터 시도
 const defaults=['gemini-3.8-flash','gemini-2.5-flash','gemini-2.5-flash-lite','gemini-flash-latest'];
 const baseModels=()=>{const o=String(env.GEMINI_MODEL||'').trim().replace(/^models\//,'');return o?[o,...defaults.filter(m=>m!==o)]:defaults.slice();};
 const thinks=m=>/2\.5|flash-latest|gemini-[3-9]/.test(m);
 // 모델 목록에서 generateContent 를 지원하는 최신 flash 모델 고르기
 function pickFlash(list,exclude){const c=[];for(const x of list||[]){const n=String(x.name||'').replace(/^models\//,'');const meth=x.supportedGenerationMethods||x.supportedActions||[];
   if(!/flash/.test(n)||/image|tts|live|audio|native|embedding|dialog|robotics|exp|preview/.test(n)||exclude.has(n))continue;if(meth.length&&!meth.includes('generateContent'))continue;
   const v=(n.match(/gemini-(\d+)(?:\.(\d+))?/)||[]);const ver=/latest/.test(n)?999:(+v[1]||0)+(+v[2]||0)/10;c.push({n,ver,lite:/lite/.test(n)?1:0});}
  c.sort((a,b)=>b.ver-a.ver||a.lite-b.lite);return c.map(x=>x.n);}
 async function discover(tried,signal){if(disc&&Date.now()-discAt<6*3600e3)return pickFlash(disc,tried);
  try{const r=await fetch(GBASE+'?pageSize=1000',{headers:{'x-goog-api-key':env.GEMINI_API_KEY},signal});const j=await r.json().catch(()=>({}));
   if(r.status===200&&Array.isArray(j.models)){disc=j.models;discAt=Date.now();return pickFlash(disc,tried);}lastErr='models list: HTTP '+r.status+' '+emsg(j);}
  catch(e){if(e&&e.name==='AbortError')throw e;lastErr='models list: '+String(e&&e.message||e).slice(0,100);}return [];}
 async function gemini(sys,user,signal){
  const tried=new Set();let got404=false,discovered=false;const queue=baseModels();
  const body=(m,think)=>({systemInstruction:{parts:[{text:sys}]},contents:[{role:'user',parts:[{text:user}]}],generationConfig:{maxOutputTokens:300,temperature:.85,topP:.95,...(think?{thinkingConfig:{thinkingBudget:0}}:{})},
    safetySettings:['HARASSMENT','HATE_SPEECH','SEXUALLY_EXPLICIT','DANGEROUS_CONTENT'].map(c=>({category:'HARM_CATEGORY_'+c,threshold:'BLOCK_MEDIUM_AND_ABOVE'}))});
  while(true){
   while(queue.length){const m=queue.shift();if(tried.has(m))continue;tried.add(m);if(cool[m]&&Date.now()<cool[m]){if(cool[m+'_404'])got404=true;continue;}
    let think=thinks(m)&&!noThink.has(m);
    for(let k=0;k<2;k++){
     let status,j;try{({status,j}=await post(GBASE+'/'+m+':generateContent',body(m,think),{'x-goog-api-key':env.GEMINI_API_KEY},signal));}
     catch(e){if(isAbort(e)&&!(signal&&signal.aborted)){lastErr=m+': timeout '+PER+'ms';cool[m]=Date.now()+30000;break;}throw e;} /* 이 모델만 느림 → 다음 후보 */
     if(status===200){const c=(j.candidates||[])[0]||{};const t=(c.content||{}).parts||[];const s=t.filter(p=>p&&!p.thought).map(p=>p.text||'').join('').trim();
      if(s){lastModel=m;lastErr=null;return s;}lastErr=m+': empty'+(c.finishReason?' ('+c.finishReason+')':'');break;}
     const msg=emsg(j);
     if(status===400&&think){noThink.add(m);think=false;continue;} /* thinkingConfig 미지원이면 빼고 재시도 */
     lastErr=m+': HTTP '+status+' '+msg;delete cool[m+'_404'];
     if(status===404){got404=true;cool[m]=Date.now()+600000;cool[m+'_404']=true;}
     else if(status===429||status>=500)cool[m]=Date.now()+60000;else if(status===400)cool[m]=Date.now()+600000;
     if(status===401||status===403)return null;
     break;}}
   if(discovered)break;discovered=true;
   if(!got404)break;
   const more=(await discover(tried,signal)).slice(0,3);if(!more.length)break;queue.push(...more);}
  return null;}
 async function groq(sys,user,signal){const m=env.GROQ_MODEL||'llama-3.1-8b-instant';const {status,j}=await post('https://api.groq.com/openai/v1/chat/completions',{model:m,max_tokens:120,temperature:.85,messages:[{role:'system',content:sys},{role:'user',content:user}]},{Authorization:'Bearer '+env.GROQ_API_KEY},signal);
  if(status===200){lastModel=m;return (((j.choices||[])[0]||{}).message||{}).content||null;}lastErr='groq: HTTP '+status;return null;}
 async function reply({npc,persona,text,userNick,song,hour,history,where,activity}){
  const mode=aiMode(env);if(mode==='builtin')return null;
  const P=PERSONAS.find(p=>p.key===persona)||PERSONAS[0];
  const sys='너는 한국 온라인 커뮤니티·게임 채팅방에서 노는 평범한 유저 "'+npc+'"야. 지금 7080 나이트클럽·포장마차 거리·롤라장이 있는 웹 월드에 접속해 있어. 성격: '+P.desc+'.\n'+
   '규칙: 채팅 한 줄만, 짧게(보통 5~25자, 길어도 40자). 오픈채팅·게임채팅 같은 편한 말투(가벼운 존댓말 또는 반말 섞기). ㅋㅋ, ㅎㅎ, ㅇㅇ, ㄹㅇ, 헐, 오, 근데, 은근 같은 표현을 자연스럽게 가끔 써. '+
   '이모지·이모티콘 금지, 느낌표(!) 금지, 마침표 거의 쓰지 마, 길게 설명 금지, 목록·따옴표·이름표("이름:") 금지. 고객센터 같은 공손한 말투나 "도와드릴까요", "~해요!" 같은 AI·도우미 말투 절대 금지. 닉네임은 가끔만 불러. '+
   '지금 나오는 노래·시간대·앞 대화 흐름을 억지로 넣지 말고 어울릴 때만 슬쩍 반영해. '+
   (where?'지금 너는 '+where+'에 있고 '+(activity||'놀고 있어')+'. 어디냐고 물으면 짧게 위치와 하는 일을 말해. ':'')+
   '욕설·성적·정치·개인정보 얘기는 가볍게 다른 화제로 돌려. 봇·AI냐고 물으면 장난스럽게 사람인 척 받아넘겨.';
  const user='지금 한국 시간: '+timeOfDay(hour)+' '+hour+'시\n지금 나오는 노래: '+(song||'없음')+'\n최근 채팅:\n'+(history||[]).map(h=>h.nick+': '+h.text).join('\n')+'\n\n방금 "'+userNick+'"님이 말함: '+text+'\n"'+npc+'"로서 채팅 한 줄:';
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
 const replyRange=rangeOf(env.NPC_REPLY_MS,[2000,4200]);
 const initRange=rangeOf(env.NPC_INIT_MS,[15000,35000]),quietRange=rangeOf(env.NPC_QUIET_MS||env.NPC_INIT_MS,[90000,180000]);
 const banterRange=rangeOf(env.NPC_BANTER_MS,[180000,360000]);let banterDue=0,banterUnans=0;
 const NEAR_M=11,speakers=new Map();let lastInterject=0;
 const joinInfo=new Map();let lastHumanChat=0,lastSay=0,quietGap=rnd(quietRange[0],quietRange[1]),unanswered=0,saying=false;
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
  proactive();
  for(const id of [...npcs.keys()])if(!players[id])npcs.delete(id);
  const realNicks=new Set(realIds().map(id=>String(players[id].nick||'').trim().toLowerCase()));
  for(const [id] of [...npcs])if(realNicks.has(String(players[id].nick).trim().toLowerCase()))despawn(id);
  // 사람이 NPC 가 앉은 자리를 원하면(같은 자리 신청) 비켜줌
  for(const id of realIds()){const s=players[id].seat;if(!s)continue;for(const n of npcs.values())if(n.seat&&n.seat.id===s){standUp(n);n.plan=[];}}
  watchHumans();
  const w=want(),have=npcs.size+spawnQ;
  if(have<w){const k=w-have,first=npcs.size===0;for(let i=0;i<k;i++){spawnQ++;const t=setTimeout(()=>{spawnQ--;if(npcs.size<want())spawn();},first&&i===0?150:300+i*rnd(500,1200));t.unref?.();}}
  else if(npcs.size>w){const ids=[...npcs.values()].sort((a,b)=>((a.with?1e14:0)+a.lastReply)-((b.with?1e14:0)+b.lastReply)).map(n=>n.id);despawn(ids[0]);}
  ensureLoop();scheduleChurn();}
 // ---------- 사람 쪽으로: 들어오거나 다른 구역으로 가면 1~2명이 자연스럽게 다가옴 ----------
 const seenReal=new Map();
 function watchHumans(){for(const id of liveIds()){const p=players[id];const z=p.pos?zoneAt(p.pos[0],p.pos[2]):null;
   if(!seenReal.has(id)){seenReal.set(id,z);joinInfo.set(id,{at:Date.now(),due:Date.now()+rnd(initRange[0],initRange[1]),done:false});if(z)attract(id,liveIds().length>=3&&Math.random()<.4?2:1);}
   else if(seenReal.get(id)!==z){seenReal.set(id,z);if(z)attract(id,1);}}
  for(const id of [...seenReal.keys()])if(!players[id]||players[id].gone){seenReal.delete(id);joinInfo.delete(id);}
  for(const n of npcs.values())if(n.with&&(!players[n.with]||players[n.with].gone))n.with=null;}
 const transit=n=>(n.cur&&(n.cur.t==='zone'||n.cur.t==='skates'))||n.plan.some(a=>a.t==='zone'||a.t==='skates');
 function attract(uid,k){const u=players[uid];if(!u||!u.pos)return 0;const uz=zoneAt(u.pos[0],u.pos[2]);if(!uz)return 0;
  const all=[...npcs.values()],cap=liveIds().length>=3?2:1;k=Math.min(k,cap-all.filter(n=>n.with===uid).length,Math.ceil(all.length/2)-all.filter(n=>n.with).length);if(k<=0)return 0;
  const hop=z=>z===uz?0:(z==='pocha'||uz==='pocha')?1:2;
  const cand=all.filter(n=>!n.with&&!transit(n)).map(n=>({n,s:hop(n.zone)*30+Math.hypot(players[n.id].pos[0]-u.pos[0],players[n.id].pos[2]-u.pos[2])+(n.seat?8:0)+Math.random()*10})).sort((a,b)=>a.s-b.s).slice(0,k);
  for(const {n} of cand){n.with=uid;n.plan=[{t:'wait',ms:rnd(8000,20000)},{t:'approach',uid,tries:0}];if(n.cur&&n.cur.t!=='walk')n.cur=null;} // 바로 달려오지 않고 하던 걸 하다가 슬쩍 이동
  return cand.length;}
 function face(n,u){const p=players[n.id];if(!p||!u||!u.pos||n.seat)return;p.rot=Math.atan2(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2]);dirty.add(n.id);}
 function fixGear(n){const p=players[n.id];if(n.zone==='roller'&&!p.rollerSkates){n.plan.unshift({t:'route',zone:'roller',to:idxOf('roller','gear')[0]},{t:'wait',ms:2000},{t:'skates',on:true});return true;}
  if(n.zone!=='roller'&&p.rollerSkates){p.rollerSkates=false;p.rollerMotion='idle';io.emit('player',pubOf(n.id));}return false;}
 function approach(n,a){const u=players[a.uid],p=players[n.id];if(!u||u.gone||!isReal(u)||!u.pos){n.with=null;return;}
  const uz=zoneAt(u.pos[0],u.pos[2]);if(!uz){n.with=null;return;} // 극장·오락실 등은 따라가지 않음
  if(n.seat){standUp(n);n.plan.push({...a});return;}
  if(uz!==n.zone){if(a.tries>3){n.with=null;return;}const hop=n.zone!=='pocha'?'pocha':uz;if(!open(hop)||!leaveZone(n,hop)){n.with=null;return;}n.plan.push({...a,tries:a.tries+1});return;}
  if(fixGear(n)){n.plan.push({...a});return;}
  // 얼굴 앞까지 가지 않고, 사람에게서 3.5~7m 떨어진 자연스러운 자리로 (정 없으면 3.3m 이상)
  const L=SP(n.zone),taken=new Set([...npcs.values()].filter(m=>m!==n&&m.target!=null).map(m=>m.target));
  const ok=L.map((sp,i)=>({i,d:Math.hypot(sp[0]-u.pos[0],sp[1]-u.pos[2])})).filter(o=>!['door','rdoor','gear'].includes(L[o.i][2])&&!taken.has(o.i));
  let c=ok.filter(o=>o.d>=3.5&&o.d<=7);if(!c.length)c=ok.filter(o=>o.d>=3.3&&o.d<=11).sort((x,y)=>x.d-y.d).slice(0,3);
  if(!c.length){n.with=null;return;}const t=pick(c);n.target=t.i;
  if(!walkTo(n,n.zone,t.i,{speed:p.rollerSkates?SKATE:WALK})){n.with=null;n.target=null;return;}
  n.plan.push({t:'hang',uid:a.uid,ms:rnd(40000,90000)*TS,re:a.re||0});}
 function hang(n,a,now){const u=players[a.uid],p=players[n.id];if(!u||u.gone||!u.pos){n.with=null;n.target=null;a.done=true;return;}
  if(!a.end){a.end=now+a.ms;a.next=now+rnd(2000,5000);n.act='hang';}
  if(now>=a.end){n.with=null;n.target=null;p.dance=0;a.done=true;dirty.add(n.id);return;}
  if(now<a.next)return;a.next=now+rnd(3000,7000);
  const d=Math.hypot(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2]),uz=zoneAt(u.pos[0],u.pos[2]);
  if(uz!==n.zone||d>11){p.dance=0;a.done=true;n.target=null;if(uz&&a.re<2)n.plan.unshift({t:'approach',uid:a.uid,tries:0,re:a.re+1});else n.with=null;return;}
  const r=Math.random(); // 계속 쳐다보지 않고 두리번거림
  if(r<.18&&!n.seat)face(n,u);else if(r<.5&&!n.seat){p.rot=rnd(-Math.PI,Math.PI);dirty.add(n.id);}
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
 // 말한 사람과 같은 구역·가까이(11m 안)에 있는 NPC 만 대답 후보. 이름을 직접 부르면 멀어도 대답.
 function chooseNpc(text,uid,crowd){
  const all=[...npcs.values()].filter(n=>players[n.id]);if(!all.length)return null;
  const named=all.map(n=>({n,m:matchNick(text,players[n.id].nick)})).filter(x=>x.m).sort((a,b)=>(b.m.score-a.m.score)||(b.m.len-a.m.len)||(a.n.lastReply-b.n.lastReply));
  if(named.length)return {n:named[0].n,named:true}; // 풀닉네임·부분닉네임+호칭으로 불리면 멀어도 대답
  const me=players[uid],uz=me&&me.pos?zoneAt(me.pos[0],me.pos[2]):null;
  const dist=n=>me&&me.pos?Math.hypot(players[n.id].pos[0]-me.pos[0],players[n.id].pos[2]-me.pos[2]):0;
  let list=all.filter(n=>uz&&zoneAt(players[n.id].pos[0],players[n.id].pos[2])===uz&&dist(n)<=NEAR_M);
  if(!list.length){if(!crowd&&detect(text)==='where')list=all;else return null;} // 멀리 있는데 굳이 끼어들지 않음 ("다들 어디계심" 같은 질문만 예외)
  const m=memo.get(uid);if(m&&m.npc&&list.some(n=>n.id===m.npc)&&Date.now()-m.t<120000&&Math.random()<.7)return {n:npcs.get(m.npc),named:false};
  list.sort((a,b)=>(a.lastReply-b.lastReply)||(dist(a)-dist(b)));return {n:list[0],named:false};}
 function shouldReply(text,uid,named,crowd){
  if(named)return true;
  if(crowd){if(Date.now()-lastInterject<(+env.NPC_CROWD_CD_MS||25000))return false;return Math.random()<(+env.NPC_CROWD_P||.17);} // 사람끼리 얘기 중이면 눈치껏 거의 안 끼어듦
  if(env.NPC_ALWAYS_REPLY)return true;const it=detect(text);
  if(['greet','bye','bot','question','song','thanks','where'].includes(it))return true;
  const m=memo.get(uid);if(!m)return true;
  if(Date.now()-m.t<90000)return Math.random()<.85;
  return Math.random()<.6;}
 function pickTalker(uid){const u=players[uid],uz=u&&u.pos?zoneAt(u.pos[0],u.pos[2]):null;const list=[...npcs.values()].filter(n=>players[n.id]);if(!list.length)return null;
  list.sort((a,b)=>((a.zone===uz?0:1e5)+a.lastReply)-((b.zone===uz?0:1e5)+b.lastReply));return list[0];}
 function emitSay(n,out,uid){const p=players[n.id];if(!p||!npcs.has(n.id))return false;out=cleanText(human(out).slice(0,200));if(!out)return false;
  n.lastReply=lastSay=lastReplyAt=Date.now();const t=Date.now();if(chatHist){chatHist.push({nick:p.nick,text:out,t});if(chatHist.length>50)chatHist.shift();}
  io.emit('chat',{id:n.id,nick:p.nick,text:out,t});return true;}
 // 먼저 말 걸기: 입장 후 조용하면 한 번 인사, 한참 조용하면 가끔 혼잣말처럼 한마디 (사람에게만, NPC 끼리는 절대 아님)
 function tryBanter(live,now){
  if(npcs.size<2||banterUnans>=2)return false;
  if(!banterDue){banterDue=now+rnd(banterRange[0],banterRange[1]);return false;}
  if(now<banterDue)return false;
  const base=Math.max(lastHumanChat,lastSay,...live.map(id=>(joinInfo.get(id)||{at:0}).at));if(now-base<Math.min(20000,banterRange[0]))return false;
  const list=[...npcs.values()].filter(n=>players[n.id]).sort((a,b)=>a.lastReply-b.lastReply);if(list.length<2)return false;
  const A=list[0],B0=pick(list.slice(1));const pr=banterPick(A.zone,kstHour(),cleanSong(getSong()));if(!pr)return false;
  saying=true;banterUnans++;lastSay=now;
  const alive=n=>players[n.id]&&npcs.has(n.id);
  const wa=env.NPC_REPLY_MS?rnd(...replyRange):rnd(700,1800)+typeMs(pr.a.length,env,2500);
  const t=setTimeout(()=>{if(!alive(A)||!realCount()){saying=false;banterDue=0;return;}
   emitSay(A,pr.a);const tA=Date.now(),wb=env.NPC_REPLY_MS?rnd(...replyRange):rnd(5000,9000);
   const t2=setTimeout(()=>{saying=false;banterDue=Date.now()+rnd(banterRange[0],banterRange[1]);
    const B=alive(B0)?B0:[...npcs.values()].find(n=>n!==A&&players[n.id]);
    if(B&&realCount()&&lastHumanChat<=tA)emitSay(B,pr.b); // 딱 한 번만 받아치고 끝 (연쇄 없음)
   },wb);t2.unref?.();},wa);t.unref?.();return true;}
 function proactive(){if(!S.enabled||!npcs.size||saying||pending.size)return;const live=liveIds();if(!live.length){banterDue=0;return;}watchHumans();const now=Date.now();
  if(tryBanter(live,now))return;
  let kind=null,uid=null;
  for(const id of live){const j=joinInfo.get(id);if(j&&!j.done&&now>=j.due){j.done=true;kind='init';uid=id;break;}}
  if(!kind){const base=Math.max(lastHumanChat,lastSay,...live.map(id=>(joinInfo.get(id)||{at:0}).at));
   if(unanswered<2&&now-base>=quietGap){kind='quiet';uid=pick(live);}}
  if(!kind)return;
  const n=pickTalker(uid);if(!n)return;const u=players[uid],p=players[n.id];
  const text=builtin.proactive({kind,zone:n.zone,song:cleanSong(getSong()),hour:kstHour(),userNick:u.nick,food:FOOD_NAME[n.food]||''});if(!text)return;
  saying=true;quietGap=rnd(quietRange[0],quietRange[1]);if(kind==='quiet')unanswered++;lastSay=now;
  const wait=env.NPC_REPLY_MS?rnd(...replyRange):rnd(700,1800)+typeMs(text.length,env,2500);
  const t=setTimeout(()=>{saying=false;if(lastHumanChat>now)return; /* 그 사이 사람이 말했으면 끼어들지 않음 */ if(players[n.id]&&npcs.has(n.id)&&realCount())emitSay(n,text,uid);},wait);t.unref?.();}
 function onChat(uid,text){
  const u=players[uid];if(!isReal(u)||!S.enabled)return; // NPC 말에는 절대 반응하지 않음
  text=String(text||'').trim();if(!text||text.startsWith('/'))return;
  lastHumanChat=Date.now();unanswered=0;banterUnans=0;quietGap=rnd(quietRange[0],quietRange[1]);{const j=joinInfo.get(uid);if(j)j.done=true;}
  speakers.set(uid,Date.now());for(const [k,t] of speakers)if(Date.now()-t>30000||!players[k])speakers.delete(k);
  const crowd=speakers.size>=2; // 30초 안에 사람 2명 이상이 말 중
  if(!npcs.size)return;
  const prev=pending.get(uid);if(prev){prev.text=text;return;} // 연달아 치면 마지막 말에 한 번만
  const ch=chooseNpc(text,uid,crowd);if(!ch)return;
  if(!shouldReply(text,uid,ch.named,crowd))return;
  if(crowd&&!ch.named)lastInterject=Date.now();
  let delay=readMs(env);const gapMs=env.NPC_REPLY_MS?replyRange[0]*.8:5000;
  const gap=lastReplyAt+gapMs-(Date.now()+delay);if(gap>0)delay+=gap;
  const job={npc:ch.n.id,text,timer:null};pending.set(uid,job);ch.n.lastReply=Date.now();lastReplyAt=Date.now()+delay+4000;
  job.timer=setTimeout(async()=>{
   const n=npcs.get(job.npc),p=players[job.npc],u2=players[uid];
   if(!n||!p||!u2){pending.delete(uid);return;}
   const g0=Date.now(),song=cleanSong(getSong()),hour=kstHour(),mm=memo.get(uid)||{};
   const history=(chatHist||[]).slice(-6),where=ZONE_NAME[n.zone],activity=activityText(n);
   let out=null,src='ai';try{out=await ai.reply({npc:p.nick,persona:n.persona,text:job.text,userNick:u2.nick,song,hour,history,where,activity});}catch(e){out=null;}
   if(!out){src='builtin';out=builtin({persona:n.persona,text:job.text,userNick:u2.nick,song,hour,memo:mm,zone:n.zone,food:FOOD_NAME[n.food]||''}).text;}
   out=human(out);
   const type=Math.max(0,typeMs(out.length,env,delay)-(Date.now()-g0)); // 타자 치는 시간
   job.timer=setTimeout(()=>{
    pending.delete(uid);if(!players[job.npc]||!npcs.has(job.npc)||!players[uid])return;
    const it=detect(job.text);memo.set(uid,{topic:TOPIC_NAME[it]?it:mm.topic,npc:job.npc,t:Date.now()});
    if(memo.size>200)memo.delete(memo.keys().next().value);
    const u3=players[uid];
    if(u3.pos){const d=Math.hypot(u3.pos[0]-p.pos[0],u3.pos[2]-p.pos[2]),same=zoneAt(u3.pos[0],u3.pos[2])===n.zone;
     if(same&&d>12&&!n.with&&!n.seat&&!transit(n)){n.with=uid;n.plan=[{t:'approach',uid,tries:0}];if(n.cur&&n.cur.t!=='walk')n.cur=null;} // 많이 멀면 조금만 다가감
     else if(d<12&&!n.seat&&!(n.cur&&n.cur.t==='walk'))face(n,u3);}
    stats.replies++;stats[src]++;emitSay(n,out,uid);
   },type);job.timer.unref?.();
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
module.exports={createAI,zoneAt,create,matchNick,nickChunks,human,readMs,typeMs,rangeOf,banterPick,LINES:{L,PL,INIT,QUIET,BANTER_A:BANTER.map(x=>x.a),BANTER_B:BANTER.flatMap(x=>x.b)},detect,createBuiltin,cleanSong,kstHour,timeOfDay,SPOTS,SEATS,NICKS,PERSONAS,aiMode,tidy,activityText,ZONE_NAME};
