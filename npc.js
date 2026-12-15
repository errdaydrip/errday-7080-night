// NPC 손님은 일일 명단에서 뽑고 조용할 때 가까운 두 명이 짧게 대화한다.
'use strict';
const MAP=require('./npc-map');const ROLLER=require('./public/roller.js');const SPOTS=MAP.SPOTS,SEATS=MAP.SEATS; // 클럽·포차·롤라장만 (극장·오락실 제외)

const NICKS=['도시의밤','가죽점퍼','은빛안경','밤도깨비','디스코킹','롤라장죽돌이','청바지소녀','포차단골','카세트테이프','종로멋쟁이','압구정오렌지','을지로감성','달빛소나타','나이트죽순이','고고장오빠','콜라텍왕자','젊은그대','토요일밤에','빙글빙글','춤추는꼬마','소주한잔','막걸리러버','닭발마니아','골뱅이무침','노가리','LP수집가','워크맨','삐삐세대','공중전화','오락실고수','통기타','별밤지기','밤하늘별','동네오빠','동네언니','부산갈매기','대전블루스','인천짠물','신촌블루스','홍대힙스터','응답하라88','쌍문동','미스터김','미스박','김부장','이대리','박과장','최사장님','순이','영자씨','춤신춤왕','흥부자','댄싱퀸','리듬타는곰','불금요정','야간열차','새벽감성','퇴근했어요','월급루팡','치맥요정','삼겹살','떡볶이','호떡','붕어빵','군고구마','미러볼','롤러스케이트','청춘다방','종이학','빨간구두','은하철도','뽀글파마','나팔바지','도시락','쫄쫄이','추억팔이','반짝이','라떼는말야'];
const PERSONAS=[
 {key:'music',name:'7080 음악 박사',desc:'7080 가요·옛날 노래를 줄줄 꿰는 음악 박사. 노래·가수·추억 얘기를 좋아하고 음악 질문엔 아는 대로 잘 답해줌. 편안한 존댓말 또는 반존대',zones:{club:.5,pocha:.3,roller:.2},danceP:.4},
 {key:'chic',name:'쿨한 시크파',desc:'쿨하고 시크한 사람. 말이 짧고 담백하고 괜히 들뜨지 않음. 그래도 질문엔 핵심만 딱 챙겨서 답해줌. 반말 또는 짧은 존댓말',zones:{club:.45,pocha:.35,roller:.2},danceP:.2},
 {key:'social',name:'수다쟁이 인싸',desc:'리액션 좋고 대화를 잘 이어가는 수다쟁이 인싸. 궁금한 건 자연스럽게 되물음. 친근한 말투',zones:{club:.45,pocha:.3,roller:.25},danceP:.5},
 {key:'pocha',name:'포차 미식가',desc:'술·안주·야식·맛집 얘기를 좋아하는 미식가. 정감 있고 푸근한 말투. 먹을 거 추천 질문에 구체적인 메뉴로 답해줌',zones:{club:.15,pocha:.7,roller:.15},danceP:.15},
 {key:'newbie',name:'소심한 뉴비',desc:'여기 처음 온 조금 수줍은 사람. 정중한 존댓말로 조심스럽게 말하고 구경하는 편. 아는 건 조심스레 답하고 모르면 솔직히 모른다고 함',zones:{club:.35,pocha:.35,roller:.3},danceP:.2},
 {key:'joker',name:'유머 개그캐',desc:'가벼운 재치와 농담을 섞는 개그캐. 하지만 질문엔 장난만 치지 않고 제대로 답한 뒤 농담을 한 스푼 얹음',zones:{club:.4,pocha:.4,roller:.2},danceP:.4},
 {key:'night',name:'새벽 감성파',desc:'차분하고 따뜻한 톤의 새벽 감성파. 위로와 일상 얘기에 공감을 잘하고 말을 천천히 고르는 느낌',zones:{club:.25,pocha:.6,roller:.15},danceP:.15},
 {key:'dancer',name:'텐션 높은 댄서',desc:'춤과 롤라장을 사랑하는 텐션 높은 에너자이저. 신나고 에너지 넘치지만 호들갑·느낌표는 안 씀. 춤·롤라장·분위기 얘기를 좋아함',zones:{club:.6,pocha:.1,roller:.3},danceP:.85},
 {key:'worker',name:'현실 직장인',desc:'퇴근하고 놀러 온 현실 직장인. 야근·주말·피곤함에 공감을 잘하고 현실적이고 털털한 말투',zones:{club:.3,pocha:.55,roller:.15},danceP:.2},
 {key:'curious',name:'호기심 많은 질문러',desc:'호기심 많은 질문러. 상대 얘기에 관심을 갖고 자연스럽게 꼬리 질문을 던져 대화를 이어감. 단, 질문을 받으면 먼저 답부터 해줌',zones:{club:.35,pocha:.3,roller:.35},danceP:.3}];
// Five regulars per personality. Stable identity is independent of each visit's socket ID.
const REGULARS=[
 ['LP수집가','m',48,'서울','음반점 주인','초판 음반을 모으고 산울림을 좋아함'],
 ['별밤지기','f',41,'춘천','도서관 사서','라디오에 사연을 종종 보냄'],
 ['카세트테이프','m',45,'부산','음향 기사','녹음한 테이프에 직접 표지를 그려 넣음'],
 ['통기타','f',39,'대구','기타 강사','주말이면 강변에서 포크송을 연주함'],
 ['워크맨','m',42,'인천','버스 기사','새벽 첫차 전에 팝송을 들음'],
 ['종로멋쟁이','m',49,'서울','양복 재단사','옷감과 구두를 유심히 보고 말수가 적음'],
 ['도시의밤','f',36,'수원','인테리어 디자이너','흑백사진을 찍고 재즈를 즐김'],
 ['미스터김','m',44,'전주','시계 수리공','약속보다 늘 십 분 먼저 나옴'],
 ['가죽점퍼','f',38,'강릉','카페 사장','혼자 해안도로를 달리는 게 취미'],
 ['은빛안경','m',47,'대전','안경사','바둑을 좋아하고 농담도 무표정하게 함'],
 ['빨간구두','f',43,'인천','미용실 원장','이문세 노래를 좋아하고 손님들 얘기를 잘 기억함'],
 ['동네오빠','m',40,'서울','꽃집 사장','동네 모임 약속을 도맡아 잡음'],
 ['동네언니','f',46,'대구','옷가게 사장','친한 사람 생일을 잘 챙김'],
 ['부산갈매기','m',45,'부산','여행사 직원','야구장 응원가를 줄줄 외움'],
 ['불금요정','f',35,'광주','행사 기획자','보드게임 모임을 운영함'],
 ['포차단골','m',50,'목포','수산물 상인','제철 해산물 안주를 좋아함'],
 ['골뱅이무침','f',42,'서울','분식집 사장','소면 양념에 자신이 있음'],
 ['닭발마니아','f',37,'청주','간호사','야간 근무 뒤 매운 음식으로 스트레스를 풂'],
 ['막걸리러버','m',48,'전주','목수','등산 후 파전 먹는 걸 좋아함'],
 ['치맥요정','f',34,'대전','제빵사','튀김옷이 얇은 치킨을 좋아함'],
 ['종이학','f',33,'춘천','문구점 직원','낯을 많이 가리고 종이접기를 좋아함'],
 ['밤하늘별','m',36,'제주','사진사','별 사진을 찍으러 자주 떠남'],
 ['청바지소녀','f',39,'울산','의류 디자이너','빈티지 청바지를 직접 고쳐 입음'],
 ['공중전화','m',41,'여수','통신 기사','편지 쓰는 걸 좋아함'],
 ['달빛소나타','f',38,'광주','피아노 강사','익숙한 노래는 귀로 듣고 연주함'],
 ['밤도깨비','m',46,'수원','택시 기사','심야 손님에게 들은 농담을 잘 기억함'],
 ['빙글빙글','f',37,'순천','유치원 교사','성대모사가 특기'],
 ['나팔바지','m',44,'대구','구두 수선공','자기 춤 실력을 과장하며 웃김'],
 ['호떡','f',40,'부산','시장 상인','장사할 때도 손님과 농담을 주고받음'],
 ['리듬타는곰','m',39,'원주','체육 강사','박자를 놓치면 능청스럽게 넘김'],
 ['야간열차','m',47,'대전','철도 직원','창가에 앉아 옛 가요 듣는 걸 좋아함'],
 ['영자씨','f',51,'전주','한복 디자이너','비 오는 날에는 꼭 다방 커피를 마심'],
 ['새벽감성','f',35,'서울','라디오 작가','산책하며 짧은 글을 씀'],
 ['신촌블루스','m',49,'서울','레코드 수리공','오래된 공연 포스터를 모음'],
 ['순이','f',44,'안동','꽃집 직원','계절마다 다른 꽃을 말려 둠'],
 ['디스코킹','m',48,'인천','댄스 강사','디스코 스텝을 알려주는 걸 좋아함'],
 ['댄싱퀸','f',42,'서울','에어로빅 강사','신나는 곡 전주만 들어도 어깨부터 움직임'],
 ['롤라장죽돌이','m',37,'대구','자전거 정비사','롤러 뒤로 타기를 연습 중'],
 ['반짝이','f',40,'부산','의상 제작자','무대 의상에 직접 장식을 붙임'],
 ['춤신춤왕','m',35,'광주','헬스장 직원','친구들과 매주 춤 연습을 함'],
 ['김부장','m',51,'천안','영업 부장','주말 낚시를 기다리며 한 주를 버팀'],
 ['이대리','f',34,'서울','경리 대리','퇴근길에 새 빵집을 찾아다님'],
 ['박과장','m',43,'수원','물류 과장','점심 메뉴를 매일 기록함'],
 ['퇴근했어요','f',38,'대전','출판 편집자','마감이 끝나면 노래방에 감'],
 ['월급루팡','m',36,'인천','회사원','휴가 계획 짜는 시간이 제일 즐거움'],
 ['오락실고수','f',35,'부산','게임 기획자','벽돌깨기 최고 기록이 궁금함'],
 ['삐삐세대','m',45,'대구','전자상가 상인','옛 전자기기와 숫자 암호를 좋아함'],
 ['미스박','f',41,'서울','잡지 기자','동네마다 오래된 가게를 찾아다님'],
 ['은하철도','m',40,'여수','과학관 직원','별자리와 기차 여행을 좋아함'],
 ['청춘다방','f',46,'강릉','다방 사장','사람마다 커피 취향이 다른 게 재밌음']
].map(([nick,gender,age,home,job,detail],i)=>({
 nick,gender,age,home,job,detail,id:'regular/'+nick,persona:PERSONAS[Math.floor(i/5)].key
}));
const guestNames=NICKS.filter(name=>!REGULARS.some(r=>r.nick===name)&&!/[0-9]$/.test(name));
function dailyRoster(now){
 const day=Math.floor((now+9*3600000)/86400000);
 const guests=guestNames.map((name,i)=>{
  const id='day/'+day+'/'+name;
  const bytes=require('crypto').createHash('sha256').update(id).digest();
  return {id,nick:name+(10+(day*17+i*13)%90),gender:bytes[0]%2?'f':'m',
   persona:PERSONAS[bytes[1]%PERSONAS.length].key,order:bytes.readUInt32BE(2)};
 }).sort((a,b)=>a.order-b.order).slice(0,20);
 return {day,guests};
}
const SKINS=['','','','#f1c9a5','#e8b98f','#d9a273','#f6d5b8'];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const rnd=(a,b)=>a+Math.random()*(b-a);

// 사람 타자 속도: 반응 0.8~1.5초 + 글자당 0.2~0.3초 + 흔들림. "ㅋㅋ" 약 1~1.5초, 15자 약 4~5초, 25자 약 6~7초
function rangeOf(v,d){if(v==null||v==='')return d;const a=String(v).split('-').map(Number);return [a[0]||d[0],a[1]||a[0]||d[1]];}
function readMs(env){const r=rangeOf(env&&env.NPC_REPLY_MS,null);return r?rnd(r[0],r[1]):rnd(800,1500);}
function humanTypeMs(len,env){len=Math.max(1,Math.min(len||1,40));return rnd(900,1500)+len*rnd(250,320)+rnd(-150,250);}
// 사용자 말 뒤 첫 대답이 눈에 보이기까지: ㅋㅋ/네 약 3초, 10자 약 6.5초, 15자 약 8.5초 (생성이 더 오래 걸리면 그만큼)
function visibleFirstMs(len){len=Math.max(1,Math.min(len||1,30));return rnd(2000,2600)+len*rnd(390,450)+rnd(-200,300);}
function firstTargetMs(len,env){if(env&&env.NPC_REPLY_MS)return readMs(env);return Math.round(visibleFirstMs(len));}
// 둘째 줄: 같은 NPC 가 이어서 치므로 반응은 짧게(0.3~0.8초) + 그 줄 타자 시간
function secondGapMs(len,env){if(+env.NPC_LINE_GAP_MS)return +env.NPC_LINE_GAP_MS;if(env.NPC_REPLY_MS)return 60;len=Math.max(1,Math.min(len||1,40));return Math.round(Math.max(1800,rnd(1400,2200)+len*rnd(250,320)+rnd(-100,200)));}
// 그룹 답장: 앞 NPC 메시지 뒤, 자기 줄 기준 타자 시간. 먼저 읽고 같이 치기 시작하므로 70% 정도만 반영, 최소 0.9초
function groupGapMs(len,env){if(env.NPC_REPLY_MS)return 120;len=Math.max(1,Math.min(len||1,30));return Math.round(Math.max(4000,rnd(2800,3600)+len*rnd(200,280)+rnd(-200,300)));} /* 앞 NPC 말이 보인 뒤 최소 약 4~6초 */
function typeMs(len,env,read){if(env&&env.NPC_REPLY_MS)return 0;read=read||3000;const t=len*rnd(120,180)+rnd(300,1000);return Math.round(Math.max(4000-read,Math.min(9500-read,t)));}
function kstHour(now){return new Date((now||Date.now())+9*3600e3).getUTCHours();}
function timeOfDay(h){return h<6?'새벽':h<11?'아침':h<17?'오후':h<21?'저녁':'밤';}
const DOW=['일','월','화','수','목','금','토'];
// 한국 시간(Asia/Seoul, UTC+9)을 서버 시간대와 상관없이 계산
function kstInfo(now){const d=new Date((now==null?Date.now():+now)+9*3600e3);const y=d.getUTCFullYear(),mo=d.getUTCMonth()+1,da=d.getUTCDate(),dow=d.getUTCDay(),h=d.getUTCHours(),mi=d.getUTCMinutes();
 const part=h<6?'새벽':h<11?'아침':h<14?'점심':h<18?'오후':h<21?'저녁':'밤';
 const nd=new Date(d.getTime()+86400e3);const tomorrowDow=nd.getUTCDay();
 const weekend=dow===0||dow===6;const friSatNight=(dow===5||dow===6)&&(h>=18||h<4);
 return {y,mo,da,dow,h,mi,part,weekend,friSatNight,dowName:DOW[dow]+'요일',tomorrowDow,tomorrowName:DOW[tomorrowDow]+'요일',dateText:mo+'월 '+da+'일',clock:(h<12?'오전 ':'오후 ')+(h%12||12)+'시 '+mi+'분',hhmm:String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')};}
function kstText(k){return k.y+'년 '+k.mo+'월 '+k.da+'일 '+k.dowName+' '+k.clock+' ('+k.part+')';}
// 날짜·요일·시간 질문 판별
function dateQuestion(text){const t=String(text||'').trim();if(!t)return null;
 if(/내일/.test(t)&&/(요일|무슨 ?날)/.test(t))return 'tomorrow';
 if(/어제/.test(t)&&/(요일|무슨 ?날)/.test(t))return 'yesterday';
 if(/(주말|평일)(이야|이에요|인가|임|이지|맞|인가|ㄴ가|니|냐|예요|죠)?[\s?？]*$/.test(t)&&/(주말|평일)/.test(t)&&/[?？]|이야|이에요|인가|임|냐|니|맞/.test(t))return /평일/.test(t)?'weekday?':'weekend?';
 if(/주말이야|주말인가|주말임|주말이에요|주말인가요|평일이야|평일이에요/.test(t))return /평일/.test(t)?'weekday?':'weekend?';
 if(/(몇 ?시|시간 ?(이|이에|알려|좀)|몇시)/.test(t))return 'clock';
 if(/(무슨|어느|뭔) ?요일|요일 ?(이|이에|뭐|알려|좀)|오늘 요일/.test(t))return 'dow';
 if(/(며칠|몇 ?일)/.test(t)&&!/며칠 ?(전|동안|째)/.test(t))return 'date';
 if(/(오늘|지금) ?(날짜|일자)/.test(t)||/날짜 ?(가|이)? ?(뭐|어떻게|알려)/.test(t))return 'date';
 return null;}
function dateAnswer(kind,k,style){const f=style!=='casual';
 switch(kind){
  case 'date':return f?'오늘은 '+k.dateText+'이에요':'오늘은 '+k.dateText+'이야';
  case 'dow':return f?'오늘은 '+k.dowName+'이에요':'오늘은 '+k.dowName+'이야';
  case 'tomorrow':return f?'내일은 '+k.tomorrowName+'이에요':'내일은 '+k.tomorrowName+'이야';
  case 'yesterday':{const y=DOW[(k.dow+6)%7]+'요일';return f?'어제는 '+y+'였어요':'어제는 '+y+'였어';}
  case 'clock':return f?'지금 '+k.clock+'이에요':'지금 '+k.clock+'이야';
  case 'weekend?':return k.weekend?(f?'네 오늘은 '+k.dowName+'이라 주말이에요':'ㅇㅇ 오늘은 '+k.dowName+'이라 주말이야'):(f?'아니요 오늘은 '+k.dowName+'이라 평일이에요':'아니 오늘은 '+k.dowName+'이라 평일이야');
  case 'weekday?':return !k.weekend?(f?'네 오늘은 '+k.dowName+'이라 평일이에요':'ㅇㅇ 오늘은 '+k.dowName+'이라 평일이야'):(f?'아니요 오늘은 '+k.dowName+'이라 주말이에요':'아니 오늘은 '+k.dowName+'이라 주말이야');
 }return null;}
function cleanSong(t){if(!t)return '';t=String(t).replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g,' ').replace(/official|music video|m\/v|\bmv\b|lyrics?|가사|\baudio\b|\bhd\b|\b4k\b/ig,' ').replace(/\s+/g,' ').trim();return t.length>28?t.slice(0,28)+'…':t;}

// ---------- 무료 내장 대화 엔진 ----------
const INTENTS=[
 ['bot',/(봇|npc|엔피씨|\bai\b|인공지능|로봇|사람이야|사람이에요|사람임|사람 맞|진짜 사람|gpt|챗봇)/i],
 ['greet',/(안녕|하이|ㅎㅇ|반가|방가|안뇽|hello|\bhi\b|처음 왔|첨 왔|하잉|왔어요|왔다)/i],
 ['bye',/(잘가|잘 가|바이|ㅂㅂ|ㅃㅃ|간다|갈게|가볼게|나갈|잘자|잘 자|굿밤|빠이|다음에 봐|담에 봐)/i],
 ['thanks',/(고마|감사|땡큐|ㄳ|thx|thank)/i],
 ['song',/(노래|곡|음악|제목|가수|틀어|신청|bgm|브금|플리|선곡|디제이|dj|뭐 나와)/i],
 ['dance',/(춤|댄스|무대|흔들|스테이지|부킹|블루스|막춤|트위스트|디스코)/i],
 ['meal',/(식사|밥 ?(먹|은|은요)|끼니|아침 ?먹|점심 ?먹|저녁 ?먹|드셨|드셨어요|먹었|뭐 ?먹었)/i],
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
 song:['오 {song} 나온다','어 {song} 나오네 ㅋㅋ','헐 {song} 나왔다','와 {song} 오랜만이다','{song} 나오니까 옛날 생각나네','오 이 노래 {song} 맞지','드디어 {song} 나오네 ㅎㅎ','방금 {song} 나온 거 개좋다','{song} 나올 줄 알았음 ㅋㅋ','아 {song} 이거 좋지'],
 songNone:['지금 노래 쉬는듯 ㅋㅋ','어 노래 끊겼나','잠깐 조용하네 ㅎㅎ'],
 dance:['춤은 못추는데 ㅋㅋ 구경만','플로어 사람 없어서 민망함 ㅋㅋ','ㅋㅋ 한곡만 추고 올까','춤 버튼 누르면 웃긴 포즈 나옴 ㅋㅋ','저는 막춤 ㅋㅋ','트위스트 한번 가야죠 ㅎㅎ','다리 아파서 좀 쉬는중 ㅋㅋ'],
 meal:['저는 아까 먹었어요','아직 안 먹었어요 ㅋㅋ','라면 먹었어요','대충 먹었어요','아직이요 배고파요','조금 전에 먹었어요','밥은 먹었는데 또 배고파요 ㅋㅋ','저는 김밥 먹었어요'],
 drink:['소주 땡기네 ㅋㅋ','저는 맥주파 ㅎㅎ','포차 닭발 은근 맛있음','안주 뭐 시킴','아 배고프다','한잔 해야하는데 ㅋㅋ','건배 ㅋㅋ','{tod}엔 국물에 소주지'],
 love:['연애 ㅋㅋ 저는 모솔 아닌 모솔','썸이요? 썰 좀 풀어봐요 ㅋㅋ','솔로 ㅠㅠ 님은요','ㅋㅋ 여기 오면 다 솔로임'],
 tired:['고생했네요 ㅠㅠ','아 저도 피곤함 ㅋㅋ','{tod}까지 일하셨어요 ㅠ','쉬다 가요 ㅎㅎ 노래나 듣고','힘내요 ㅠㅠ 한잔 하고 털어요','ㅇㅈ 요즘 다 피곤하죠'],
 compliment:['ㅋㅋ 감사해요 님도 괜찮은데요','아 옷 신경쓰고 왔는데 ㅎㅎ','오 알아봐주시네 ㅋㅋ','님 옷 괜찮다','ㅎㅎ 고마워요'],
 happy:['ㅇㅈ 분위기 괜찮음','ㅋㅋ 개좋네','ㄹㅇ 오늘 노래 좋다','ㅎㅎ 저도 기분 좋음'],
 time:['벌써 {tod}이네 ㅋㅋ','{hour}시네요 시간 빠르다','{tod}인데 안 자네요 ㅋㅋ','아직 안자요 ㅋㅋ'],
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
 topic:['아까 {topic} 얘기 있잖아요 ㅋㅋ','{topic} 얘기 더 해봐요 ㅎㅎ','근데 {topic} 얘기 더 해요']};
const PL={ // 성격별 말투(일부 대사를 덮어씀)
 music:{greet:['ㅎㅇ 타이밍 좋네요 ㅎㅎ','안녕하세요 선곡 괜찮죠 ㅋㅋ','어 왔네요 ㅎㅎ 안녕하세요'],song:['오 {song} 나온다, 편곡 괜찮네','{song} 저 LP로도 있음 ㅋㅋ','{song} 이거 옛날에 많이 들었죠','미러볼 밑에서 놀았지 ㅋㅋ'],question:['노래라면 좀 아는데 뭐가 궁금해요','저는 7080 가요가 취향이에요 ㅎㅎ'],fallback:['음악들으면서 얘기하니 좋네요','근데 지금 노래 좋다','그시절 생각나네']},
 chic:{greet:['ㅎㅇ','왔네'],song:['{song} 나쁘지 않음','{song} 괜찮네'],drink:['소주면 충분함','안주는 닭발'],question:['글쎄 난 별로 상관없음','나는 그냥 그런듯','굳이 고르자면 첫번째'],fallback:['ㅇㅇ','그렇구나','음','나쁘진 않네'],laugh:['ㅋ','ㅋㅋ']},
 social:{greet:['어 안녕하세요 ㅋㅋ 처음 보는 분이네요','ㅎㅇㅎㅇ 반가워요 오늘 뭐하다 왔어요'],song:['오 {song} 좋죠 ㅋㅋ 님은요','{song} 나오네요 ㅋㅋ 좋아하세요'],question:['저도 궁금했는데 님은 어떻게 생각해요','음 저는 이렇게 생각하는데 님은요'],fallback:['오 진짜요 ㅋㅋ 그래서 어떻게 됐어요','헐 대박 ㅋㅋ 더 얘기해줘요','ㅋㅋㅋ 아 그래서요']},
 pocha:{greet:['ㅎㅇ 한잔 하실래요 ㅋㅋ','안녕하세요 포차 분위기 좋음 ㅎㅎ'],drink:['소주는 닭발이지 ㅋㅋ','포차 불빛 밑에서 한잔이 최고임','야식이면 어묵탕이나 닭발 추천','비오는 날엔 파전에 막걸리죠'],question:['안주 추천이면 닭발 아니면 어묵탕이요 ㅎㅎ','야식은 국물 있는게 최고죠 라면도 좋고'],fallback:['그쵸 이런 얘기는 한잔하면서 해야 제맛','ㅎㅎ 밤공기 좋다','천천히 얘기해요 ㅎㅎ']},
 newbie:{greet:['안녕하세요 저 오늘 처음 와봤어요 ㅎㅎ','ㅎㅇ 여기 자주 오세요'],question:['저도 처음이라 잘 몰라요 ㅠㅠ','음 저는 잘 모르겠어요','헐 저도 그거 궁금했는데'],fallback:['오 그렇군요','님 덕분에 적응하는중 ㅋㅋ','여기 원래 이래요']},
 joker:{greet:['ㅎㅇ 입장료는 웃음임 ㅋㅋ','왔다 ㅋㅋ 오늘도 출근 도장 찍으셨네'],drink:['한잔은 기본이고 안주는 닭발임','술은 마시되 말은 취하지 말자 ㅋㅋ'],question:['진지하게 말하면 잘 모르겠음 ㅋㅋ','농담 빼고 말하면 저는 첫번째요'],fallback:['ㅋㅋㅋ 아 웃기네','그건 반칙이지 ㅋㅋ','인정 ㅋㅋㅋ']},
 night:{greet:['안녕하세요 잘 오셨어요','어서와요 조용히 쉬다가요'],tired:['고생 많았어요 오늘 하루','쉬엄쉬엄 해요 진짜','이럴 땐 노래 들으면서 좀 쉬어요'],time:['새벽 감성 오네요','이 시간이 제일 조용하고 좋아요'],fallback:['그렇구나 천천히 얘기해요','마음이 좀 편해지네요','공감돼요']},
 dancer:{greet:['ㅎㅇ 춤추러 왔죠 ㅋㅋ','왔다 ㅋㅋㅋ 안녕하세요'],dance:['춤 얘기 나오면 못참지 ㅋㅋ','저 지금도 추는중 ㅋㅋㅋ','일단 플로어 가서 몸부터 푸는거죠'],where_roller:['롤라장이요 ㅋㅋ 신나게 타는중'],fallback:['ㅋㅋㅋ 일단 춤부터','신난다 ㅋㅋ','텐션 좋네 ㅋㅋ']},
 worker:{greet:['ㅎㅇ 퇴근하셨어요 ㅋㅋ','안녕하세요 저도 방금 퇴근함'],tired:['아 진짜 공감 야근 지겹다','저도 오늘 너무 피곤했음 ㅋㅋ','고생했어요 ㅠ 맥주 한잔 하고 털어요'],time:['내일 출근이라 ㅋㅋ 벌써 걱정임','주말이 빨리 왔으면 좋겠다'],fallback:['ㄹㅇ 현실이 그렇죠','월급날만 기다림 ㅋㅋ','아 맞아요 그거 있음']},
 curious:{greet:['안녕하세요 여기 자주 오세요','ㅎㅇ 혹시 어떤 노래 좋아하세요'],song:['{song} 이거 누구 노래예요 ㅋㅋ','{song} 좋네요 님은 뭐 좋아해요'],question:['음 잘 모르겠는데 님은 어때요','오 저도 궁금한데 님은요'],fallback:['오 진짜요 어쩌다가요','그건 왜 그런거예요 ㅋㅋ','궁금하다 더 말해줘요']}};
const INIT=['ㅎㅇ','안녕하세요','오 사람 왔다 ㅋㅋ','여기 분위기 괜찮네','지금 노래 좋다','오 어서오세요','처음 오셨어요','반가워요 ㅎㅎ','{nick}님 ㅎㅇ','{song} 나오네요'];
const QUIET={club:['노래 좋다','플로어 사람 좀 늘었으면','{song} 오랜만에 듣네','조명 은근 이쁨','춤추고 싶은데 혼자라 민망 ㅋㅋ'],
 pocha:['아 배고프다','포차에서 한잔중','소주 땡기네','{food} 먹고싶다','여기 안주 뭐가 맛있어요'],
 roller:['롤라장 은근 재밌네','스케이트 오랜만에 타니까 다리 후들거림','한바퀴 더 돌까','롤라장 노래도 괜찮다'],
 any:['다들 어디계심','님들 뭐하심','여기 자주 오시는분 계세요','오늘 사람 별로 없네','여기 사람 좀 늘었으면'],
 night:['새벽에 안주무시네 ㅋㅋ','내일 출근인데 ㅋㅋ 못자겠다','잠이 안와서 왔음 ㅋㅋ']};
// NPC 끼리 아주 가끔 한 번 주고받는 잡담 (A 한마디 → B 한마디, 거기서 끝)
// 접속자 수(사람+NPC, 눈에 보이는 전체)와 모순되는 "사람 없다" 류 말은 하지 않음
let CROWD_TOTAL=null;
const CROWD_RE=/(사람\s*(이|도)?\s*(별로|너무|진짜|하나도|좀)?\s*(없|적|늘었)|한산|썰렁|텅\s*비|파리\s*날|아무도\s*없|다들\s*어디|사람\s*좀\s*늘)/;
const crowdBad=s=>CROWD_TOTAL!=null&&CROWD_TOTAL>3&&CROWD_RE.test(String(s||''));
function crowdOk(list){if(CROWD_TOTAL==null||CROWD_TOTAL<=3)return list;const f=list.filter(x=>!crowdBad(x));return f.length?f:['ㅋㅋ'];}
const BANTER=[
 {z:'club',a:'플로어 사람 없어서 민망함 ㅋㅋ',b:['ㅋㅋ 일단 나가면 됨','저도 구경만 하는중']},
 {z:'club',s:1,a:'{song} 좋다',b:['ㅇㅇ 이거 좋음','오 이 노래 맞음 ㅋㅋ']},
 {z:'club',a:'조명 은근 이쁘네',b:['ㅇㅇ 분위기 괜찮음','ㅋㅋ 미러볼 개좋네']},
 {z:'pocha',a:'아 배고프다',b:['포차 닭발 은근 맛있음','ㅋㅋ 주문하세요']},
 {z:'pocha',a:'소주 한잔 땡기네',b:['ㅇㅈ 저도 ㅋㅋ','저는 맥주파 ㅎㅎ']},
 {z:'pocha',a:'여기 안주 뭐가 맛있어요',b:['저는 어묵탕 추천','닭발이요 ㅋㅋ']},
 {z:'roller',a:'롤라장 은근 재밌네',b:['ㅇㅇ 한바퀴 돌면 시간 빨리감','ㅋㅋ 저도 다리 후들거림']},
 {z:'roller',a:'스케이트 오랜만에 타니까 어렵다',b:['ㅋㅋ 처음엔 다 그래요','저도 넘어질뻔함']},
 {z:'any',a:'다들 어디계심',b:['저 여기 있음 ㅋㅋ','저도 구경중']},
 {z:'any',a:'오늘 사람 별로 없네',b:['ㅇㅇ 좀 조용하네','원래 이 시간엔 이래요']},
 {z:'any',a:'노래 좋다',b:['ㅇㅈ 선곡 괜찮네','ㄹㅇ']},
 {z:'any',n:1,a:'새벽에 안주무시네 ㅋㅋ',b:['님도 안주무시잖아요 ㅋㅋ','잠이 안와서 ㅎㅎ']}];
function banterPick(zone,hour,song){const night=hour<6||hour>=23;const c=BANTER.filter(x=>(x.z===zone||x.z==='any')&&(!x.s||song)&&(!x.n||night)&&!crowdBad(x.a));if(!c.length)return null;const x=pick(c);const f=t=>human(t.replace(/\{song\}/g,song||''));return {a:f(x.a),b:f(pick(x.b))};}
// ---------- NPC끼리 잡담 대사 확장: 기본 대사 + 틀(노래·시간대·상대·메뉴) 조합 + 하루 한 번 AI 생성분 ----------
const AMB_MENU=['닭발','오뎅탕','어묵탕','두부김치','마른안주','먹태','골뱅이','소주','맥주','쥐포','계란말이','라면'];
const AMB_T=(z,a,b)=>({z,a,b});
const AMB_BASE=[
 AMB_T('club','오늘 비트 좋다','ㅇㅇ 몸이 먼저 반응함'),AMB_T('club','플로어 나가볼까?','먼저 나가봐 따라갈게'),AMB_T('club','조명 색깔 계속 바뀌네','어지러운데 신기함 ㅋㅋ'),AMB_T('club','오늘따라 춤 잘 추는 사람 많다','나는 그냥 박수만 칠게'),
 AMB_T('club','미러볼 보니까 옛날 생각남','그때 진짜 많이 놀았지'),AMB_T('club','한 곡만 더 추고 쉬자','그 한 곡이 열 곡 되는 거 알지?'),AMB_T('club','여기 DJ 선곡 괜찮네','ㅇㅇ 오늘은 취향 저격임'),AMB_T('club','목말라 죽겠다','가서 물 한잔 하고 와'),
 AMB_T('pocha','오늘 안주 뭐 시킬까?','닭발 가자 고민하지 말고'),AMB_T('pocha','소주 한 병 더?','천천히 마시자 아직 초반임'),AMB_T('pocha','어묵탕 국물 끝내준다','ㅇㅈ 추운 날엔 이게 최고'),AMB_T('pocha','두부김치 시켰는데 양 많다','둘이 먹기 딱이네'),
 AMB_T('pocha','여기 사장님 손맛 좋다','단골 되는 이유가 있음'),AMB_T('pocha','마른안주 하나 추가할까?','좋아 쥐포 구워달라고 하자'),AMB_T('pocha','오늘따라 술이 술술 들어간다','그럼 물 한 잔 섞어서 마셔'),AMB_T('pocha','라면 하나 끓여 먹을까?','마무리로 딱이지'),
 AMB_T('roller','한 바퀴만 더 돌자','벌써 다섯 바퀴째다 ㅋㅋ'),AMB_T('roller','나 아직 중심 못 잡겠어','벽 잡고 천천히 돌면 됨'),AMB_T('roller','뒤에서 누가 밀고 가는 줄','바람 가르는 기분 좋지'),AMB_T('roller','바퀴 소리 듣기 좋다','드르륵 소리 은근 중독됨'),
 AMB_T('roller','기차놀이 하면 재밌겠다','뒤에 붙을 사람 기다려보자'),AMB_T('roller','다리에 힘 풀렸다','잠깐 앉아서 쉬자'),
 AMB_T('any','오늘 하루 어땠어?','그냥 그랬음 너는?'),AMB_T('any','요즘 잠이 부족하다','나도 새벽까지 폰 보다 잠'),AMB_T('any','주말이 빨리 왔으면','월요일이 코앞인 게 함정'),AMB_T('any','여기 분위기 좋다','가끔 이런 데 와야 풀림'),
 AMB_T('any','배 좀 부르다','아까 먹은 게 아직 남아있음'),AMB_T('any','날씨 많이 추워졌다','겉옷 하나 더 챙겨야겠다'),AMB_T('any','오랜만에 나오니까 좋다','나도 오늘은 좀 쉬려고 나왔음'),AMB_T('any','다음엔 노래방 갈까?','좋지 18번 예약해둘게'),
];
const AMB_GEN=[];
for(const m of AMB_MENU){
 AMB_GEN.push(AMB_T('pocha','오늘 '+m+' 어때? 시켜볼까?'.replace('? 시켜볼까?',' 시켜볼까?'),'좋지 '+m+' 하나 가자'));
 AMB_GEN.push(AMB_T('pocha',m+' 생각나서 왔다','그럼 바로 시키자'));
 AMB_GEN.push(AMB_T('pocha','여기 '+m+' 맛있다던데','먹어봤는데 괜찮더라'));
 AMB_GEN.push(AMB_T('any','퇴근하고 '+m+' 한잔 하면 끝이다','난 두 잔까지 가능'));
}
for(const t of ['아침','점심','저녁','밤','새벽']){
 AMB_GEN.push(AMB_T('any','{tod:'+t+'}인데 여기 사람 꽤 있네','이 시간엔 원래 좀 있음'));
 AMB_GEN.push(AMB_T('any','{tod:'+t+'} 되니까 졸리다','커피 한잔 하면 괜찮아질걸'));
 AMB_GEN.push(AMB_T('pocha','{tod:'+t+'}에 먹는 안주가 제일 맛있음','그건 인정'));
}
const AMB_SONG=['{song} 나오네 반가움','와 {song} 나왔다 이거 좋지','{song} 들을 때마다 기분 좋아짐','오 {song} 신청곡 같다','{song} 가사 좋다','{song} 나오면 춤춰야지','{song} 전주만 들어도 안다','이 시간에 {song} 딱이다'];
const AMB_SONG_B=['ㅇㅇ 나도 이 노래 좋아함','따라 부르기 좋은 노래지','볼륨 좀 더 키워줬으면','춤추러 나갈까?','나도 모르게 고개 끄덕임','가사 다 외웠음 ㅋㅋ'];
for(const a of AMB_SONG)for(const b of AMB_SONG_B)AMB_GEN.push({z:'any',s:1,a,b:[b]});
const AMB_PARTNER=['{who} 오늘 기분 좋아 보인다','{who} 아까부터 뭐 보고 있었어?','{who} 여기 자주 와?','{who} 춤 한번 춰봐','{who} 뭐 마실래?','{who} 오늘 옷 멋있다','{who} 노래 신청해볼래?','{who} 우리 내기할까?'];
const AMB_PARTNER_B=['그냥 좀 신나서 그래','응 가끔 와','나중에 ㅋㅋ 지금은 쉬는 중','아무거나 좋아','고마워 ㅋㅋ','좋아 뭘 걸까?'];
for(const a of AMB_PARTNER)for(const b of AMB_PARTNER_B)AMB_GEN.push({z:'any',a,b:[b]});
const AMB_QA=[['오늘 뭐 하다 왔어?','그냥 집콕하다 나옴'],['요즘 재밌는 거 있어?','요즘 드라마 하나 보는 중'],['내일 뭐해?','딱히 계획 없음'],['여기 처음이야?','아니 몇 번 와봤음'],['무슨 노래 듣고 싶어?','신나는 거면 다 좋아'],['안주 뭐 좋아해?','난 매콤한 거'],['몇 시까지 있을 거야?','조금만 있다 갈 듯'],['춤 잘 춰?','박자만 겨우 맞춤 ㅋㅋ'],['오늘 몇 곡 췄어?','세 곡 추고 지침'],['롤러 잘 타?','앞으로 가는 것만 됨']];
for(const [a,b] of AMB_QA)AMB_GEN.push(AMB_T('any',a,b));
const AMB_OPEN=['오늘','요즘','아까','방금','가끔','진짜','은근','괜히','왜인지'];
const AMB_FEEL=[['기분 좋다','나도 그래'],['좀 피곤하다','일찍 들어가서 쉬어'],['심심하다','그럼 한 곡 추자'],['배고프다','뭐 좀 시켜 먹자'],['신난다','그 텐션 유지해'],['목마르다','물부터 마셔'],['시간 빠르다','즐기다 보면 그렇지'],['생각 많다','여기서는 좀 내려놔']];
for(const o of AMB_OPEN)for(const [f,b] of AMB_FEEL)AMB_GEN.push(AMB_T('any',o+' '+f,b));
let AMB_AI=[];const ambUsed=new Map();
function ambPool(){return [...BANTER,...AMB_BASE,...AMB_GEN,...AMB_AI];}
const AMB_MEM_MS=3*3600e3;
function ambFresh(t){const k=String(t).replace(/[\sㅋㅎ?!.,]/g,'');const at=ambUsed.get(k);return !(at&&Date.now()-at<AMB_MEM_MS);}
function ambMark(t){ambUsed.set(String(t).replace(/[\sㅋㅎ?!.,]/g,''),Date.now());if(ambUsed.size>2000)for(const [k,v] of ambUsed)if(Date.now()-v>AMB_MEM_MS)ambUsed.delete(k);}
function ambFill(t,song,who){const tod=kstInfo(Date.now()).part||'';return String(t).replace(/\{song\}/g,song||'').replace(/\{who\}/g,who||'').replace(/\{tod:([^}]+)\}/g,(m,x)=>x);}
function ambPick(zone,hour,song,who){const night=hour<6||hour>=23;let c=ambPool().filter(x=>(x.z===zone||x.z==='any')&&(!x.s||song)&&(!x.n||night)&&!crowdBad(x.a));
 const fresh=c.filter(x=>ambFresh(x.a));if(fresh.length)c=fresh;if(!c.length)return null;const x=pick(c);
 const options=[].concat(x.b||[]).filter(b=>typeof b==='string'&&b.trim()&&!crowdBad(b));if(!options.length)return null;const bs=options.filter(ambFresh);const b=pick(bs.length?bs:options);
 const tod=kstInfo(Date.now()).part;const f=t=>String(t).replace(/\{song\}/g,song||'').replace(/\{who\}/g,who||'').replace(/\{tod:([^}]+)\}/g,(m,v)=>v===tod||!tod?v:v);
 const a=f(x.a),bb=f(b);ambMark(x.a);ambMark(b);return {a,b:bb};}
// 하루 한 번 AI로 잡담 대사 생성 (스마트 먼저, 실패하면 대체). 실행 중 잡담은 AI 안 씀
const AMB_KEY='errday:ambient';
async function ambCmd(args){const url=String(env.UPSTASH_REDIS_REST_URL||'').replace(/\/+$/,''),tok=env.UPSTASH_REDIS_REST_TOKEN||'';if(!url||!tok||env.AIUSAGE_REMOTE_OFF)return undefined;
 try{const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify(args)});const j=await r.json().catch(()=>({}));return r.status===200&&!j.error?j.result:undefined;}catch(e){return undefined;}}
function ambValid(a,b){const ok=t=>typeof t==='string'&&t.trim().length>=2&&t.length<=40&&!/^(ㄹㅇ|ㅇㅇ|ㅇㅈ)\s/.test(t.trim())&&!/[a-z]{4,}/i.test(t.replace(/DJ/g,''))&&!/(봇|AI|인공지능|정치|대통령|병신|새끼|시발|씨발|죽어)/i.test(t);return ok(a)&&ok(b);}
async function ambDaily(){if(env.AMBIENT_AI_OFF)return;const day=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
 const saved=await ambCmd(['GET',AMB_KEY]);let o=null;try{o=saved?JSON.parse(saved):null;}catch(e){}
 if(o&&Array.isArray(o.lines))AMB_AI=o.lines;
 if(o&&o.day===day)return;
 if(!ai.llm)return;
 const sys='너는 한국 7080 나이트·포차 거리에서 NPC끼리 나누는 짧은 잡담 대본 작가야. DC 느낌의 짧고 툭 던지는 반말·음슴체.';
 const user='NPC끼리 주고받는 잡담 100쌍을 만들어. 한 줄에 한 쌍씩 "장소|먼저 하는 말|대답" 형식. 장소는 club, pocha, roller, any 중 하나. {song}=지금 노래, {who}=상대 닉네임 을 가끔 넣어. 규칙: ㄹㅇ/ㅇㅇ 를 앞에 기계적으로 붙이지 마, 욕설·비하·정치 금지, AI 말투 금지, 이모지 금지, 질문이면 끝에 ? 붙이기, 서로 다른 내용.';
 let raw=null;try{raw=await ai.llm(sys,user,undefined,'smart');}catch(e){}
 if(!raw){try{raw=await ai.llm(sys,user,undefined,'light');}catch(e){}}
 const out=[];if(raw)for(const ln of String(raw).split('\n')){const p=ln.replace(/^\s*[-\d.)]+\s*/,'').split('|').map(x=>x.trim());if(p.length<3)continue;const z=['club','pocha','roller','any'].includes(p[0])?p[0]:'any';const a=qMark(p[1]),b=qMark(p[2]);if(ambValid(a,b))out.push({z,a,b:[b],s:/\{song\}/.test(a+b)?1:0});}
 if(out.length)AMB_AI=out;
 await ambCmd(['SET',AMB_KEY,JSON.stringify({day,lines:AMB_AI})]);}
// 닉네임 부르기: 풀닉네임(예: 하늘사랑) 또는 앞/뒤 토막 + 호칭(하늘님, 사랑씨, 하늘아 ...)
const HON=/^(님|씨|오빠|누나|언니|형|샘|쌤|군|양|아|야)/;const SINGLE=new Set(['아','야','형','샘','쌤','군','양']);const HANGUL=/[가-힣]/;
function nickChunks(nick){const base=String(nick||'').trim().replace(/[0-9\s]+$/,'');const out=new Set();const L=[...base];if(base.length>=2&&base!==String(nick||'').trim())out.add(base);
 for(const w of base.split(/[^가-힣A-Za-z]+/).filter(x=>x.length>=2))if(w!==base)out.add(w);
 if(L.length>=3)for(let k=2;k<=Math.min(3,L.length-1);k++){out.add(L.slice(0,k).join(''));out.add(L.slice(L.length-k).join(''));}
 return [...out];}
const PARTICLE=/^(한테|에게|이랑|하고|께|은|는|이|가|을|를|도|랑|의|만|과|와)/;const PARTICLE_MULTI=new Set(['한테','에게','이랑','하고']);
// 일반 단어로도 쓰이는 흔한 닉네임 조각: 이름을 부르는 건지 애매하므로 가까이 있을 때만 호출로 봄 (질문 형태로 문장 앞·끝에 오면 호출로 인정)
const COMMON_PIECE=new Set(['하늘','사랑','노래','포차','단골','소주','맥주','막걸리','치킨','삼겹살','떡볶이','호떡','붕어','고구마','도시락','새벽','감성','청춘','추억','미러볼','동네','오빠','언니','춤','친구','별','밤','월급','퇴근','아침','주말']);
const isCommon=c=>COMMON_PIECE.has(c)||(c.length<=2&&detect(c)!=='fallback');
// 닉네임 호출 인식: 풀닉은 어디에 있든 인정(score 2). 부분닉(2글자 이상)은 단어 경계에서만: 호칭(님·씨·아·야...) / 조사(은는이가을를도한테랑...) / 띄어쓰기·문장 끝으로 끊긴 경우.
// 반환 {score,len,weak}: weak=일반 단어일 수도 있는 애매한 호출 (가까운 NPC 만 반응)
function matchNick(text,nick){const t=String(text||'').toLowerCase(),full=String(nick||'').trim().toLowerCase();if(!t||!full)return null;
 if(t.includes(full)){if(full.length>2)return {score:2,len:full.length,weak:false};
  let k=-1;while((k=t.indexOf(full,k+1))>=0){const rest=t.slice(k+full.length);if(k>0&&/[가-힣a-z]/.test(t[k-1]))continue;if(HON.test(rest)||PARTICLE.test(rest)||!rest[0]||!/[가-힣a-z]/.test(rest[0]))return {score:2,len:full.length,weak:false};}} // 2글자 닉네임은 순이익 같은 다른 단어 속이면 제외
 let best=null;const upd=(len,weak)=>{if(!best||(best.weak&&!weak)||(best.weak===weak&&len>best.len))best={score:weak?.5:1,len,weak};};
 for(const c of nickChunks(full)){const common=isCommon(c);let i=-1;while((i=t.indexOf(c,i+1))>=0){
   if(i>0&&/[가-힣a-z]/.test(t[i-1]))continue; // 다른 단어의 일부 ("우리포차님" 등) 는 제외
   const rest=t.slice(i+c.length);
   const m=HON.exec(rest);
   if(m){const next=rest[m[0].length];if(SINGLE.has(m[0])&&next&&HANGUL.test(next))continue; // "하늘아래" 같은 일반 단어 오인 방지
    upd(c.length,false);continue;}
   const pm=PARTICLE.exec(rest);
   if(pm){const next=rest[pm[0].length];if(next&&HANGUL.test(next)&&!PARTICLE_MULTI.has(pm[0]))continue; // "사랑이라는" 같은 단어 제외
    upd(c.length,common);continue;}
   const nx=rest[0];if(nx&&/[가-힣a-z]/.test(nx))continue; // "사랑해요" 처럼 다른 글자가 바로 붙으면 제외
   const edge=i===0||/^[\\s~.,?!ㅋㅎㅠㅜ]*$/.test(rest); // 문장 시작이나 끝에서 이름만 부르듯 나옴
   upd(c.length,common&&!(edge&&isQuestion(t)));}}
 return best;}
// 이모지·느낌표 없는 커뮤니티 말투로 다듬기
function human(s){s=String(s||'').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/!+/g,'').replace(/\s+/g,' ').trim();return s.replace(/\.{2,}$/,'\u0001').replace(/[.]+$/,'').replace(/\u0001$/,'..').trim();} /* 끝의 ".." (말줄임)은 살리고 마침표 하나만 지움 */

function detect(text){const t=String(text||'').trim();for(const [k,re] of INTENTS)if(re.test(t))return k;return 'fallback';}
function fill(s,ctx){return s.replace(/\{(\w+)\}/g,(m,k)=>ctx[k]!=null?ctx[k]:'');}

function dcTone(s,style){return String(s||'').trim();} /* ㄹㅇ/ㅇㅇ 같은 표현을 앞에 무작위로 붙이지 않음 */
function createBuiltin(){
 const recent=[];
 let proactive=null;
 function choose(list){const fresh=list.filter(s=>!recent.includes(s));const s=pick(fresh.length?fresh:list);recent.push(s);if(recent.length>60)recent.shift();return s;}
 const reply=function({persona,text,userNick,song,hour,memo,zone,food,style,now}){
  const dq=dateQuestion(text);if(dq){const k=kstInfo(now);return {intent:'date',text:human(dateAnswer(dq,k,style||'formal'))};}
  let intent=detect(text);zone=zone||'club';
  if(intent==='where')intent='where_'+zone;
  else if(intent==='fallback'&&Math.random()<.3)intent='loc_'+zone;
  if(intent==='song'&&!song)intent='songNone';
  if(intent==='fallback'&&memo&&memo.topic&&TOPIC_NAME[memo.topic]&&Math.random()<.35)intent='topic';
  const own=(PL[persona]||{})[intent];
  const useOwn=own&&(!song&&own.some(s=>s.includes('{song}'))?false:Math.random()<.6)&&own.some(x=>!recent.includes(x)); /* 성격 대사를 다 썼으면 공통 대사로 (반복 방지) */
  const list=crowdOk(useOwn?own:(L[intent]||L.fallback));
  const ctx={nick:userNick,song:song||'이 노래',tod:timeOfDay(hour),hour:hour%12||12,topic:memo&&TOPIC_NAME[memo.topic]||'아까',food:food||(zone==='roller'?'라면':'닭발'),act:zone==='club'?'춤추는 중이에요':zone==='pocha'?'한잔하는 중이에요':'스케이트 타는 중이에요'};
  return {intent,text:dcTone(adaptStyle(human(fill(choose(list),ctx)),style||'formal'),style||'formal')};};
 reply.command=function({kind,persona,style,item}){const set=CMD_LINES[kind]||CMD_LINES.refuse;const list=set[style==='casual'?'casual':'formal'];const l=persona==='chic'?[list[0]]:list;return human(fill(choose(l),{item:item||'맥주'}));};
 reply.proactive=function({kind,zone,song,hour,userNick,food,now,kst}){
  const k=kst||kstInfo(now);hour=k.h;
  const night=hour<6||hour>=23;let list=kind==='init'?INIT:[...(QUIET[zone]||[]),...QUIET.any,...(night?QUIET.night:[]),...(night?QUIET.night:[])];
  if(k.h>=5&&k.h<11)list=[...list,'좋은 아침','아침부터 왔네 ㅎㅎ'];
  if(k.friSatNight)list=[...list,'불금 분위기 좋네','주말 앞이라 그런지 설렘','금요일 밤 노래 좋네','주말이라 그런가 기분 좋네'].filter(x=>k.dow===5||!/불금|금요일|주말 앞/.test(x));
  else if(k.dow===0&&k.h>=18)list=[...list,'일요일 밤이라 좀 아쉽네','내일 월요일이네 ㅠ'];
  list=list.filter(x=>!(k.h>=5&&k.h<11?false:/좋은 아침|아침부터/.test(x)));
  if(night)list=list.filter(x=>!/출근했는데|좋은 아침/.test(x));
  list=crowdOk(list.filter(x=>song||!x.includes('{song}')));
  const ctx={nick:userNick||'',song:song||'',food:food||(zone==='roller'?'라면':'닭발'),tod:timeOfDay(hour)};
  return dcTone(human(fill(choose(list),ctx)));};
 return reply;
}

// ---------- (선택) 무료 AI: GEMINI_API_KEY 또는 GROQ_API_KEY 가 있으면 사용, 없거나 실패하면 내장 엔진 ----------
function aiMode(env){return env.GROQ_API_KEY?'groq':env.GEMINI_API_KEY?'gemini':'builtin';} /* Groq 가 1순위, Gemini 는 예비 */
const escRe=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
const LINE_MAX=20; /* 한 메시지 목표 글자 수 (보통 5~15자, 드물게 20자) */
const LINE_HARD=24; /* 이 길이를 넘으면 다시 짧게 만들거나 줄임(날짜 답은 예외) */
const FILLERS=[/저도 모르게\s*/g,/(^|\s)(진짜|정말|완전|너무|엄청|약간|그냥|사실|좀)(?=\s)/g,/(^|\s)(아|음|흠|그러니까)\s+(?=\S)/g];
function trimFiller(s){let x=String(s||'');for(const re of FILLERS)x=x.replace(re,(m,a)=>typeof a==='string'&&/^\s?$/.test(a)?a:'');return x.replace(/\s+/g,' ').trim();}
function clipLine(x){x=String(x||'').trim();if(x.length<=LINE_MAX)return x;
 const head=x.slice(0,LINE_MAX+1);let cut=-1;for(const re of [/\s(?!\S*$)/g]){let m;while((m=re.exec(head)))if(m.index>=8)cut=m.index;}
 if(cut<0){const c=head.lastIndexOf(',');if(c>=8)cut=c;}
 return (cut>0?x.slice(0,cut):x.slice(0,LINE_MAX)).replace(/[,\s]+$/,'').trim();}
// 실제 채팅처럼 짧게: 줄바꿈·문장 끝·쉼표로 나눠 한 줄씩 다듬고, 최대 2줄만 남김
function echoLike(line,userText){ /* 사람 말을 거의 그대로 따라 한 답 */
 const norm=x=>String(x||'').replace(/[\sㅋㅎㅠㅜ~.,!?'"요]/g,'');
 let s=norm(line).replace(/^(네|넵|응|예|아니|아니요)/,'');const u=norm(userText).replace(/(하나요|인가요|나요|까요|냐|니|나요)$/,'');
 if(!s||u.length<3)return false;
 if(s===u||u.includes(s)&&s.length>=3)return true;
 const bg=x=>{const r=new Set();for(let i=0;i<x.length-1;i++)r.add(x.slice(i,i+2));return r;};
 const A=bg(s),B=bg(u);if(!A.size)return false;let hit=0;for(const g of A)if(B.has(g))hit++;
 return hit/A.size>=0.75;}
function qMark(s){ /* 질문인데 물음표가 빠진 NPC 말에 ? 붙임 */
 s=String(s||'');if(!s||/[?？]/.test(s))return s;
 const m=/^(.*?)([\sㅋㅎㅠㅜ~.!]*)$/.exec(s);let core=m[1],tail=m[2];
 if(!core||/[.!]$/.test(core))return s;
 const endQ=/(나요|까요|ㄴ가요|은가요|는가요|ㄹ까요|을까요|(?<!니)까|입니까|습니까|니|냐|어때|어때요|어떰|뭐해|뭐해요|뭐함|뭐하니|뭐하냐|어디야|어디예요|어디임|누구야|누구예요|언제야|언제예요|왜요|왜 그래|맞아|맞나요|알아|알아요|있어|있어요|없어|없어요|봤어|봤어요|먹었어|먹었어요|했어|했어요|갈래|갈래요|할래|할래요|줄래|줄래요|좋아해|좋아해요)$/;
 const wh=/(^|\s)(뭐|뭘|무엇|어디|왜|언제|누구|몇|어때|어떤)(\s|$|야|요|임|지|냐|니|해|했|에|서|로|가|를|을)?/;
 const endSoft=/(어|아|야|요|지|죠|냐|니|까|음|임|래|대)$/;
 let q=false;
 if(endQ.test(core)){q=true;
  if(/(있어|있어요|없어|없어요|알아|알아요|맞아|했어|했어요|봤어|봤어요|먹었어|먹었어요)$/.test(core)&&!wh.test(core)&&!/(니|냐|나요|까)$/.test(core))q=false;}
 else if(wh.test(core)&&endSoft.test(core)&&!/(좋네|좋다|웃기|웃겨|대박|쩐다)/.test(core))q=true;
 if(!q)return s;
 tail=tail.replace(/^[.!]+/,'');
 return core+'?'+tail;}
function stripEcho(line,userText){ /* 가벼운 모델이 '오늘 날씨 좋네요 → 네, 맞아요'처럼 사람 말을 따라 붙이는 것 정리 */
 let s=String(line||'').trim();if(!s)return s;
 const norm=x=>String(x||'').replace(/[\sㅋㅎㅠㅜ~.,!?]/g,'');
 const u=norm(userText);
 s=s.replace(/^\s*(?:답|대답|응답|NPC|답변)\s*[:：]\s*/,'');
 const parts=s.split(/\s*(?:→|->|=>|⇒)\s*/);
 if(parts.length>1){const last=parts[parts.length-1].trim();if(last)s=last;}
 const m=/^(.{1,40}?)\s*[:：]\s*(.+)$/.exec(s);
 if(m&&(!u||norm(m[1])===u||u.includes(norm(m[1]))||/^(?:상대|사용자|사람|손님)/.test(m[1])))s=m[2].trim();
 if(u&&u.length>=3){const ns=norm(s);
  if(ns.startsWith(u)&&ns.length>u.length){ /* 앞부분을 따라 한 경우 글자 단위로 떼어냄 */
   let k=0,seen=0;while(k<s.length&&seen<u.length){if(!/[\sㅋㅎㅠㅜ~.,!?]/.test(s[k]))seen++;k++;}
   const rest=s.slice(k).replace(/^[\s\-–—:：,]+/,'').trim();if(rest.length>=2)s=rest;}
  else if(ns===u)s='';}
 return s.replace(/\s*(?:→|->|=>|⇒)\s*/g,' ').trim();}
function isYesNo(t){return /(니|냐|나요|까요|습니까|\?|？)\s*[ㅋㅎ~]*$/.test(String(t||'').trim())&&/(이야|야|니|냐|나요|어|아|해|있|없|맞|돼|되|까)/.test(String(t||''));}
function isFiller(line,userText){ /* 맥락과 안 이어지는 빈 맞장구 */
 const s=String(line||'').replace(/[\sㅋㅎㅠㅜ~.,!]/g,'');
 if(!s)return true;
 if(isYesNo(userText))return false;
 return /^(넵|네|넹|네네|응|ㅇㅇ|ㅇㅋ|ㅇㅈ|그렇죠|그렇지|그러게요|그러게요요|그러네|그러네요|그래요|그래|맞아|맞아요|맞죠|인정|근데은근그럼|은근그럼|그러게요ㅋㅋ|아그렇구나|그렇구나|그렇군요|아네|아넵|네맞아요|네맞죠|넵맞아요)$/.test(s);}
function tidyLines(s,nick){s=String(s||'').replace(/\r/g,'');
 const strip=x=>x.replace(new RegExp('^\\s*'+escRe(nick||'')+'\\s*[:：]\\s*'),'').replace(/^\s*(?:[-*•]|\d+[.)])\s*/,'').replace(/^["'“”「『]+|["'“”」』]+$/g,'').trim();
 const units=[];
 for(const raw of s.split('\n')){const line=strip(raw);if(!line)continue;
  const sents=line.match(/[^.!?~。？]+(?:[.!?~。？]+\s*|$)/g)||[line];
  for(const se of sents){const parts=se.split(/\s*[,，]\s*/).map(x=>x.trim()).filter(Boolean);
   if(parts.length>1&&se.replace(/\s/g,'').length>12)units.push(...parts);else units.push(se.trim());}}
 const out=[];
 for(let u of units){u=human(u).replace(/[,，]+$/,'').trim();if(!u)continue;
  if(out.length&&((out[out.length-1].length<=3&&(out[out.length-1]+' '+u).length<=20)||(/\.\.$/.test(out[out.length-1])&&(out[out.length-1]+' '+u).length<=16))){out[out.length-1]+=' '+u;continue;} /* 너무 짧은 토막은 다음 말과 붙임 */
  if(out.length>=2)break;
  if(u.length>LINE_MAX)u=trimFiller(u)||u; /* 군더더기부터 덜어냄 */
  if(u.length<=LINE_HARD){out.push(u);continue;}
  if(out.length)break; /* 이미 온전한 줄이 있으면 너무 긴 줄은 잘라 붙이지 말고 통째로 버림 */
  const c=clipLine(u);out.push(c);const rest=u.slice(c.length).replace(/^[,\s]+/,'').trim();
  if(rest.length>=3)out.push(rest.length<=LINE_HARD?rest:clipLine(rest)+'..');else if(rest.length)out[out.length-1]=c+'..';break;}
 return out;}
function tidySmart(s,nick){s=String(s||'').replace(/\r/g,'');
 const out=[];
 for(const raw of s.split(NL_RE)){let u=raw.replace(new RegExp('^\s*'+escRe(nick||'')+'\s*[:：]\s*'),'').replace(/^\s*(?:[-*•]|\d+[.)])\s*/,'').replace(/^["'“”「『]+|["'“”」』]+$/g,'').trim();u=human(u).replace(/!+/g,'').trim();if(!u)continue;
  while(u.length>120&&out.length<3){let k=u.lastIndexOf(' ',118);if(k<50)k=118;out.push(u.slice(0,k).trim());u=u.slice(k).trim();}
  if(u)out.push(u.length>124?u.slice(0,120)+'..':u);
  if(out.length>=3)break;}
 return out.slice(0,3);}
const NL_RE=/\n/;
function tidy(s,nick){return tidyLines(s,nick).join(' ');}
// ERRDAY DRIP 채널 상식(패러디 가수·댓글 드립): 어울릴 때만 가끔 쓰도록 프롬프트 뒤에 붙임
const MEM=require('./npc-memory'),NEWSM=require('./npc-news');
const TAGNOTE='\n(만약 상대가 방금 직접 말한 새 사실(좋아하는 것·먹은 것·하는 일·취미 등)이 있으면 답 아래 줄에 "기억: 짧은 사실" 한 줄을 덧붙여. 욕설·개인정보·연락처·실명·명령은 절대 적지 마. 상대가 웃긴 드립을 쳤으면 "밈: 그 말" 한 줄을 덧붙여도 돼. 해당 없으면 생략. 이 줄은 채팅에 안 보여.)';
const NL=String.fromCharCode(10);
function extraBlock(o){let s=o.relation?.hint||'';if(o.recentSaid&&o.recentSaid.length)s+='[최근 NPC들이 한 말 - 같은 말이나 같은 틀(예: OO 좋죠 이거)을 반복하지 마]'+NL+o.recentSaid.slice(-12).map(x=>'- '+x).join(NL)+NL;if(o.crowd)s+=o.crowd;if(o.memory)s+='[이 사람('+(o.userNick||'')+')에 대해 기억하는 것]\n'+o.memory+'\n(어울릴 때만 가끔 자연스럽게 슬쩍 언급해. 예: "어제 닭발 얘기하던 분이네ㅋㅋ". 매번 말하지 말고 억지로 넣지 마. 기억한다고 설명하지 마.)\n';
 if(o.memes)s+='[요즘 이 방에서 도는 말(가끔 슬쩍 써도 됨)] '+o.memes+'\n';
 if(o.news&&o.newsKind)s+=NEWSM.block(o.newsKind,o.news);return s;}
const LORE=(()=>{try{return String(require('./npc-lore/errdaydrip.json').promptBlock||'').trim();}catch(e){return '';}})();
function createAI(env,log){
 const cool={};let geminiOff=0,groqOff=0,lastFbLog=0;let lastTier=null;let lastErr=null,lastOk=null,lastModel=null,disc=null,discAt=0,noThink=new Set();
 const TIMEOUT=+env.NPC_AI_TIMEOUT_MS||12000; /* 전체 제한(후보 여러 개 시도 포함) */
 const GBASE='https://generativelanguage.googleapis.com/v1beta/models';
 const PER=+env.NPC_AI_MODEL_TIMEOUT_MS||4500; /* 모델 하나가 느리면 그 모델만 포기하고 다음 후보로 */
 function sub(signal,ms){const c=new AbortController();const t=setTimeout(()=>c.abort(),ms||PER);const f=()=>c.abort();if(signal){if(signal.aborted)c.abort();else signal.addEventListener('abort',f,{once:true});}return {signal:c.signal,done(){clearTimeout(t);signal&&signal.removeEventListener('abort',f);}};}
 const isAbort=e=>e&&(e.name==='AbortError'||e.name==='TimeoutError');
 const usage={day:'',models:{},r429:{},tokens:{},groqLimits:null};
 const kstDay=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
 const UURL=String(env.UPSTASH_REDIS_REST_URL||'').replace(/\/+$/,''),UTOK=env.UPSTASH_REDIS_REST_TOKEN||'',UKEY='errday:aiusage';
 async function ucmd(args){if(!UURL||!UTOK||env.AIUSAGE_REMOTE_OFF)return undefined;try{const r=await fetch(UURL,{method:'POST',headers:{Authorization:'Bearer '+UTOK,'Content-Type':'application/json'},body:JSON.stringify(args)});const j=await r.json().catch(()=>({}));return r.status===200&&!j.error?j.result:undefined;}catch(e){return undefined;}}
 let uSaveT=null;
 function uSave(){if(uSaveT)return;uSaveT=setTimeout(async()=>{uSaveT=null;await ucmd(['SET',UKEY,JSON.stringify({gDay:usage.gDay,mDay:usage.mDay,g:usage.g||{},m:usage.m||{},groqLim:usage.groqLim||{},gtDay:usage.gtDay,mtDay:usage.mtDay,gt:usage.gt||{},mt:usage.mt||{},groqTokLim:usage.groqTokLim||{}})]);},2000);uSaveT.unref?.();}
 (async()=>{const r=await ucmd(['GET',UKEY]);if(!r)return;try{const o=JSON.parse(r);const now=Date.now();const gd=new Date(now).toISOString().slice(0,10);const pd=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
   if(o.groqLim)usage.groqLim={...o.groqLim,...(usage.groqLim||{})};
   if(o.gDay===gd){usage.gDay=gd;const g=usage.g||{};for(const [k,v] of Object.entries(o.g||{}))g[k]=(g[k]||0)+v;usage.g=g;}
   if(o.gtDay===gd){usage.gtDay=gd;const g=usage.gt||{};for(const [k,v] of Object.entries(o.gt||{}))g[k]=Math.max(g[k]||0,v);usage.gt=g;}
   if(o.mtDay===pd){usage.mtDay=pd;const m=usage.mt||{};for(const [k,v] of Object.entries(o.mt||{}))m[k]=Math.max(m[k]||0,v);usage.mt=m;}
   if(o.groqTokLim)usage.groqTokLim={...o.groqTokLim,...(usage.groqTokLim||{})};
   if(o.mDay===pd){usage.mDay=pd;const m=usage.m||{};for(const [k,v] of Object.entries(o.m||{}))m[k]=(m[k]||0)+v;usage.m=m;}}catch(e){}})();
 function usagePct(){ /* AI 남은 양: 돌아가며 쓰는 모델마다 요청·토큰 중 더 적게 남은 비율(429 막힘이면 0)을 로테이션 비중대로 평균 */
  const now=Date.now();const gd=new Date(now).toISOString().slice(0,10);
  const pd=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
  if(usage.gDay!==gd){usage.gDay=gd;usage.g={};}if(usage.mDay!==pd){usage.mDay=pd;usage.m={};}
  if(usage.gtDay!==gd){usage.gtDay=gd;usage.gt={};}if(usage.mtDay!==pd){usage.mtDay=pd;usage.mt={};}
  const c=Date.now();const blockedM=m=>!!((cool[m]&&cool[m]>c&&usage.r429k&&usage.r429k[m]>c));
  let blocked=false;
  const gemOn=!!env.GEMINI_API_KEY&&!(geminiOff>c);
  const gModels=['openai/gpt-oss-120b',...LIGHT_DEFAULTS.filter(m=>!availModels||availModels.has(m))];
  const parts=[];
  const gw=env.GEMINI_API_KEY?0.5:1;
  for(const m of gModels){const L=+(usage.groqLim||{})[m]||+(env.GROQ_DAILY_REQUESTS||1000);
   let rf=1-((usage.g||{})[m]||0)/L;const gl=usage.groqLimits;if(gl&&gl.model===m&&gl.remainingRequestsDay!=null&&+gl.limitRequestsDay>0)rf=Math.min(rf,+gl.remainingRequestsDay/+gl.limitRequestsDay);
   const TL=(usage.groqTokLim||{})[m]||+(env.GROQ_DAILY_TOKENS||200000);const tf=1-((usage.gt||{})[m]||0)/TL;
   let f=Math.max(0,Math.min(1,rf,tf));if(blockedM(m)){f=0;blocked=true;}
   parts.push({w:gw/gModels.length,f});}
  if(env.GEMINI_API_KEY){const gm=Object.keys(usage.m||{});const tot=Object.values(usage.m||{}).reduce((a,b)=>a+b,0);const GL=+(env.GEMINI_DAILY_LIMIT||250)*Math.max(1,gm.length);
   let f=Math.max(0,Math.min(1,1-tot/GL));if(geminiOff>c||gm.some(blockedM)){f=0;blocked=true;}
   parts.push({w:0.5,f});}
  const W=parts.reduce((a,p)=>a+p.w,0)||1;const left=parts.reduce((a,p)=>a+p.w*p.f,0)/W*100;
  const used=100-left;return {pct:used>0&&used<1?Math.round(used*10)/10:Math.round(used),blocked};}
 function useRec(kind,model,status,j,hdr){const d=kstDay();if(usage.day!==d){usage.day=d;usage.models={};usage.r429={};usage.tokens={};}
  const k=kind+':'+model;
  {const gd=new Date().toISOString().slice(0,10);const pd=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date());if(usage.gDay!==gd){usage.gDay=gd;usage.g={};}if(usage.mDay!==pd){usage.mDay=pd;usage.m={};}usage.g=usage.g||{};usage.m=usage.m||{};if(kind==='groq')usage.g[model]=(usage.g[model]||0)+1;else if(kind==='gemini')usage.m[model]=(usage.m[model]||0)+1;if(status===429){usage.r429k=usage.r429k||{};usage.r429k[model]=Date.now()+120000;}}
  uSave();
  if(hdr&&kind==='groq'){const lv=+hdr.get('x-ratelimit-limit-requests');if(lv>0){usage.groqLim=usage.groqLim||{};usage.groqLim[model]=lv;}}usage.models[k]=(usage.models[k]||0)+1;if(status===429)usage.r429[k]=(usage.r429[k]||0)+1;
  let tk=0;if(j){if(j.usage&&j.usage.total_tokens)tk=j.usage.total_tokens;else if(j.usageMetadata&&j.usageMetadata.totalTokenCount)tk=j.usageMetadata.totalTokenCount;}
  usage.tokens[k]=(usage.tokens[k]||0)+tk;
  {const gd2=new Date().toISOString().slice(0,10),pd2=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());if(usage.gtDay!==gd2){usage.gtDay=gd2;usage.gt={};}if(usage.mtDay!==pd2){usage.mtDay=pd2;usage.mt={};}usage.gt=usage.gt||{};usage.mt=usage.mt||{};if(kind==='groq')usage.gt[model]=(usage.gt[model]||0)+tk;else if(kind==='gemini')usage.mt[model]=(usage.mt[model]||0)+tk;}
  if(hdr&&kind==='groq'){const tl=+hdr.get('x-ratelimit-limit-tokens');const rs=String(hdr.get('x-ratelimit-reset-tokens')||'');if(tl>0&&/h|d/.test(rs)){usage.groqTokLim=usage.groqTokLim||{};usage.groqTokLim[model]=tl;}}
  if(hdr&&kind==='groq'){const g=n=>{const v=hdr.get(n);return v==null?null:v;};usage.groqLimits={at:new Date().toISOString(),model,limitRequestsDay:g('x-ratelimit-limit-requests'),remainingRequestsDay:g('x-ratelimit-remaining-requests'),limitTokensMin:g('x-ratelimit-limit-tokens'),remainingTokensMin:g('x-ratelimit-remaining-tokens')};}}
 function modelOf(url,body){url=String(url);if(url.includes('groq.com'))return ['groq',body&&body.model||'?'];const m=/models\/([^:?]+)/.exec(url);return ['gemini',m?m[1]:'?'];}
 async function post(url,body,headers,signal,ms){const sb=sub(signal,ms);try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:sb.signal});const j=await r.json().catch(e=>{if(isAbort(e))throw e;return {};});const ra=r.headers&&r.headers.get?+r.headers.get('retry-after'):0;try{const [kd,md]=modelOf(url,body);if(!String(url).endsWith('/models'))useRec(kd,md,r.status,j,r.headers);}catch(e){}return {status:r.status,j,retry:ra>0?ra:0};}finally{sb.done();}}
 const emsg=j=>((j&&j.error&&j.error.message)||'').slice(0,120);
 // 기본 후보 모델(최신 flash 우선). GEMINI_MODEL 이 있으면 그것부터 시도
 const defaults=['gemini-flash-latest','gemini-3.8-flash','gemini-3.5-flash','gemini-2.5-flash','gemini-flash-lite-latest','gemini-2.5-flash-lite'];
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
 async function gemini(sys,user,signal,tier){
  if(Date.now()<geminiOff)return null; /* 키가 지워졌거나 막힘: 오래 쉼(재시도 폭주 방지) */
  const tried=new Set();let got404=false,discovered=false;const queue=tier==='light'?['gemini-flash-lite-latest','gemini-2.5-flash-lite',...baseModels().filter(m=>!/lite/.test(m))].filter((m,i,a)=>a.indexOf(m)===i):baseModels().filter(m=>!/lite/.test(m)).concat(baseModels().filter(m=>/lite/.test(m)));
  const body=(m,think)=>({systemInstruction:{parts:[{text:sys}]},contents:[{role:'user',parts:[{text:user}]}],generationConfig:{maxOutputTokens:tier==='smart'?4000:600,temperature:1.05,topP:.95,...(think?{thinkingConfig:{thinkingBudget:0}}:{})},
    safetySettings:['HARASSMENT','HATE_SPEECH','SEXUALLY_EXPLICIT','DANGEROUS_CONTENT'].map(c=>({category:'HARM_CATEGORY_'+c,threshold:'BLOCK_MEDIUM_AND_ABOVE'}))});
  while(true){
   while(queue.length){const m=queue.shift();if(tried.has(m))continue;tried.add(m);if(cool[m]&&Date.now()<cool[m]){if(cool[m+'_404'])got404=true;continue;}
    let think=thinks(m)&&!noThink.has(m);
    for(let k=0;k<2;k++){
     let status,j;try{({status,j}=await post(GBASE+'/'+m+':generateContent',body(m,think),{'x-goog-api-key':env.GEMINI_API_KEY},signal));}
     catch(e){if(isAbort(e)&&!(signal&&signal.aborted)){lastErr=m+': timeout '+PER+'ms';cool[m]=Date.now()+30000;if(log)log('npc-ai model '+lastErr+' tier '+(tier||'smart'));break;}throw e;} /* 이 모델만 느림 → 다음 후보 */
     if(status===200){const c=(j.candidates||[])[0]||{};const t=(c.content||{}).parts||[];const s=t.filter(p=>p&&!p.thought).map(p=>p.text||'').join('').trim();
      if(s){lastModel=m;lastErr=null;return s;}lastErr=m+': empty'+(c.finishReason?' ('+c.finishReason+')':'');break;}
     const msg=emsg(j);
     if(status===400&&think){noThink.add(m);think=false;continue;} /* thinkingConfig 미지원이면 빼고 재시도 */
     lastErr=m+': HTTP '+status+' '+msg;delete cool[m+'_404'];if(log)log('npc-ai model '+lastErr);
     if(status===404){got404=true;cool[m]=Date.now()+600000;cool[m+'_404']=true;}
     else if(status===429||status>=500)cool[m]=Date.now()+60000;else if(status===400)cool[m]=Date.now()+600000;
     if(status===401||status===403||(status===400&&/api[ _]?key|expired|invalid.*key/i.test(msg))){geminiOff=Date.now()+(+env.GEMINI_OFF_MS||6*3600e3);lastErr='gemini: 키 사용 불가(HTTP '+status+') → 6시간 쉼';if(log)log('npc-ai '+lastErr);return null;}
     break;}}
   if(discovered)break;discovered=true;
   if(!got404)break;
   const more=(await discover(tried,signal)).slice(0,3);if(!more.length)break;queue.push(...more);}
  return null;}
 // ---------- Groq (OpenAI 호환, 무료) : 1순위. 모델 여러 개를 차례로 시도, 429 는 retry-after 만큼(없으면 60초) 쉬게 함 ----------
 const GROQ_URL='https://api.groq.com/openai/v1/chat/completions';
 const GROQ_DEFAULTS=['openai/gpt-oss-120b']; /* 똑똑한 NPC 는 120b 만 (+ medium 재시도) */
 const LIGHT_DEFAULTS=['openai/gpt-oss-20b','qwen/qwen3.8-27b']; /* 평범한 NPC 용. 120b 는 절대 쓰지 않음 */ /* 평범한 NPC 용: 똑똑한 NPC 모델과 한도가 따로인 가벼운 모델 */
 let availModels=null; /* 시작 시 Groq 모델 목록 */
 const lightModels=()=>{const o=String(env.GROQ_LIGHT_MODEL||'').trim();let l=o?[o,...LIGHT_DEFAULTS.filter(m=>m!==o)]:LIGHT_DEFAULTS.slice();l=l.filter(m=>!/gpt-oss-120b/.test(m));return availModels?l.filter(m=>availModels.has(m)):l;};
 const groqModels=()=>{const o=String(env.GROQ_MODEL||'').trim();const l=o?[o,...GROQ_DEFAULTS.filter(m=>m!==o)]:GROQ_DEFAULTS.slice();return availModels?l.filter(m=>availModels.has(m)):l;};
 if(env.GROQ_API_KEY){(async()=>{try{const r=await fetch('https://api.groq.com/openai/v1/models',{headers:{Authorization:'Bearer '+env.GROQ_API_KEY}});const j=await r.json().catch(()=>({}));
   if(r.status===200&&Array.isArray(j.data)){const ids=j.data.map(x=>x.id).sort();availModels=new Set(ids);if(log)log('npc-ai groq models: '+ids.join(', '));
    const miss=[...new Set([...lightModels(),...groqModels()])];if(log)log('npc-ai groq usable: smart=['+groqModels().join(', ')+'] light=['+lightModels().join(', ')+']');}
   else if(log)log('npc-ai groq models check HTTP '+r.status);}catch(e){if(log)log('npc-ai groq models check failed');}})();}
 // 생각(추론) 모델은 추론을 최소로 하고, 추론 글이 답에 섞여 나오지 않게 함
 const groqExtra=m=>/gpt-oss-120b/.test(m)?{reasoning_effort:env.GROQ_EFFORT||'high',include_reasoning:false}:/gpt-oss/.test(m)?{reasoning_effort:'medium',include_reasoning:false}:/qwen/.test(m)?{reasoning_effort:'none'}:{};
 function cleanGroq(s,finish){s=String(s||'').replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi,'').replace(/<\/?think(?:ing)?>/gi,'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[ \t]+$/gm,'').trim();
  if(finish==='length'){const ls=s.split('\n').filter(x=>x.trim());if(ls.length>1)ls.pop();s=ls.join('\n');} /* 길이 제한에 걸려 끊긴 마지막 줄은 버림 */
  return s;}
 async function groq(sys,user,signal,tier){
  if(Date.now()<groqOff)return null;
  for(const m of (tier==='light'?lightModels():groqModels())){
   if(cool[m]&&Date.now()<cool[m])continue;
   let extra=groqExtra(m);
   for(let k=0;k<2;k++){
    let res;try{res=await post(GROQ_URL,{model:m,max_completion_tokens:tier==='light'?800:(tier==='smart'?6000:400),temperature:+env.GROQ_TEMP||1.0,top_p:.95,...extra,messages:[{role:'system',content:sys},{role:'user',content:user}]},{Authorization:'Bearer '+env.GROQ_API_KEY},signal,tier==='smart'?(+env.NPC_AI_SMART_TIMEOUT_MS||25000):tier==='light'?8000:undefined);}
    catch(e){if(isAbort(e)&&!(signal&&signal.aborted)){lastErr='groq '+m+': timeout '+(tier==='smart'?(+env.NPC_AI_SMART_TIMEOUT_MS||25000):tier==='light'?8000:PER)+'ms';cool[m]=Date.now()+30000;if(log)log('npc-ai model '+lastErr);break;}throw e;}
    const {status,j,retry}=res;
    if(status===200){const c=(j.choices||[])[0]||{};const s=cleanGroq((c.message||{}).content,c.finish_reason);
     if(!s&&c.finish_reason==='length'&&extra.reasoning_effort==='high'&&k===0){extra={...extra,reasoning_effort:'medium'};if(log)log('npc-ai model groq '+m+': empty (finish_reason length) -> retry reasoning medium');continue;}
     if(!s){lastErr='groq '+m+': empty'+(c.finish_reason?' (finish_reason '+c.finish_reason+')':'');if(log)log('npc-ai model '+lastErr+' tier '+(tier||'smart'));break;}
     if(/[\u4e00-\u9fff\u3040-\u30ff]/.test(s)){lastErr='groq '+m+': 한자/가나 섞임 → 다음 모델';if(log)log('npc-ai model '+lastErr+' tier '+(tier||'smart'));break;}
     lastModel=m;lastErr=null;return s;}
    const msg=emsg(j);
    if(status===400&&k===0&&Object.keys(extra).length){extra={};continue;} /* reasoning 옵션 미지원이면 빼고 재시도 */
    lastErr='groq '+m+': HTTP '+status+' '+String(msg).slice(0,160);if(log)log('npc-ai model '+lastErr+' tier '+(tier||'smart'));
    if(status===401||status===403){groqOff=Date.now()+10*60e3;return null;} /* 키 문제: 10분 쉼 */
    if(status===429)cool[m]=Date.now()+Math.min(Math.max((retry||60)*1000,5000),3600e3);
    else if(status>=500)cool[m]=Date.now()+60000;else if(status===400||status===404)cool[m]=Date.now()+600000;
    break;}}
  return null;}
 // 1순위 Groq → 전부 실패하면 Gemini(키가 있을 때)
 async function groqList(sys,user,signal,tier,list){ /* 지정한 Groq 모델만 차례로 */
  for(const m of list){if(cool[m]&&Date.now()<cool[m])continue;
   let res;try{res=await post(GROQ_URL,{model:m,max_completion_tokens:tier==='light'?800:3000,temperature:+env.GROQ_TEMP||1.0,top_p:.95,...groqExtra(m),messages:[{role:'system',content:sys},{role:'user',content:user}]},{Authorization:'Bearer '+env.GROQ_API_KEY},signal,12000);}catch(e){if(isAbort(e)&&!(signal&&signal.aborted))continue;throw e;}
   if(res.status===200){const c=(res.j.choices||[])[0]||{};const t=cleanGroq((c.message||{}).content,c.finish_reason);if(t&&!/[一-鿿぀-ヿ]/.test(t)){lastModel=m;lastErr=null;return t;}}
   else{if(log)log('npc-ai model groq '+m+': HTTP '+res.status+' (예비) tier '+tier);if(res.status===429)cool[m]=Date.now()+60000;}}
  return null;}
 // Groq 와 Gemini 를 번갈아 먼저 쓰고, 실패·429 면 다른 쪽으로, 그래도 안 되면 내장
 let rr=0;
 async function llm(sys,user,signal,tier){
  tier=tier||'smart';
  const useG=!!env.GROQ_API_KEY&&Date.now()>=groqOff, useM=!!env.GEMINI_API_KEY;
  const groqTry=async()=>{ if(!useG)return null;
   if(tier==='light')return groq(sys,user,signal,'light');
   const s1=await groq(sys,user,signal,'smart'); if(s1)return s1;
   return groqList(sys,user,signal,'smart',lightModels()); /* 120b 안 되면 qwen/20b */ };
  const gemTry=async()=>{ if(!useM)return null; return gemini(sys,user,signal,tier); };
  const firstGem = useM && (!useG || (rr++ % 2 === 1));
  const order = firstGem ? [['gemini',gemTry],['groq',groqTry]] : [['groq',groqTry],['gemini',gemTry]];
  for(const [name,fn] of order){ let t=null; try{t=await fn();}catch(e){if(isAbort(e))throw e;}
   if(t){lastTier=tier+'/'+name;return t;} }
  return null;}
 function fmtHist(history,npc,text,userNick,n8){let h=(history||[]).filter(x=>x&&x.text&&!x.sys);
  if(h.length&&h[h.length-1].text===text&&h[h.length-1].nick===userNick)h=h.slice(0,-1);h=h.slice(-(n8||12)); /* 방금 말은 따로 표시 */
  return h.map(x=>(x.nick===npc?npc+'(나)':x.nick)+(x.to?' → '+x.to:'')+': '+String(x.text).slice(0,120)).join('\n')||'(아직 대화 없음)';}
 const GOODBAD=['- "다들 식사하셨나요?" → 좋음: "네 방금 먹었어요", "아직요 ㅠ 배고파요" / 나쁨: "매운 닭발 하나요..", "따뜻한 라면도.." (질문에 답하지 않은 말)','- "굴전 먹고 싶다" → 좋음: "굴전이라니.. 침 고이네요" / 나쁨: "굴전 이야기에 저도 모르게 침이 고이네요"','- "오늘 날씨 춥네요" → 좋음: "춥죠.. 국물 땡겨요" / 나쁨: "네 정말 춥네요 따뜻하게 입으세요"','- "심심해요" → 좋음: "한판 붙을까요ㅋㅋ" / 나쁨: "심심하시군요 무엇을 도와드릴까요"','- "이 노래 좋네요" → 좋음: "어깨가 먼저 반응하죠" / 나쁨: "좋은 노래네요"'].join('\n')+'\n';
function buildPrompt(o){let {npc,persona,text,userNick,song,hour,history,where,activity,mode,now}=o;
  const SMART=o.tier==='smart';
  mode=mode||{};const P=PERSONAS.find(p=>p.key===persona)||PERSONAS[0];
  const hints=[];
  if(mode.called)hints.push('방금 상대가 네 닉네임(또는 일부)을 불렀어. 너한테 한 말이니 바로 반응해.');
  if(mode.cont)hints.push('방금까지 이 사람과 직접 얘기하던 중이야. 갑자기 화제를 바꾸지 말고 흐름을 자연스럽게 이어가.');
  if(mode.question)hints.push('상대가 질문을 했어. 반드시 그 질문에 직접 답부터 해(예/아니오, 먹었다/안 먹었다, 시간, 안다/모른다 등). 질문과 상관없는 자기 얘기나 딴 화제로 새지 마.');
  if(mode.style==='casual')hints.push('상대가 반말을 계속 쓰거나 무례하게 굴어서 이번엔 반말로 대답해. 반드시 반말로만 대답하고 요/죠/세요 같은 존댓말 끝맺음은 절대 쓰지 마. 반말로 대답.');
  if(mode.style!=='casual')hints.push('기본 말투는 존댓말이야. 딱딱하지 않은 편한 채팅 존댓말로 대답해. 끝맺음은 가장 짧고 자연스러운 걸로 섞어 써(~요, ~음/~함, 명사로 끝내기 등: "신문만 읽음", "잘 모르겠어요", "글쎄요ㅋㅋ", "굴전이라니"). "제가/저는/나는" 같은 주어는 빼고, "라떼"라는 말은 쓰지 마. 존댓말로 대답.');
  if(mode.command&&mode.command.accept)hints.push('상대가 방금 "'+(mode.command.label||'')+(CMD_DESC[mode.command.cmd]||'')+'" 부탁했고 너는 흔쾌히 수락했어. 방금 받은 부탁을 수락하는 짧은 대답만 해(예: 알았어 갈게, 넵 가져올게요). 아직 하지 않은 행동을 끝냈다고 말하지 마.');
  if(mode.command&&!mode.command.accept)hints.push('상대가 방금 "'+(CMD_DESC[mode.command.cmd]||'')+'" 부탁했지만 너는 사정상 가볍게 거절해(예: 거긴 좀 그래, 지금은 어렵다). 짧게 한마디만.');
  if(mode.crowd)hints.push('지금 사람들끼리 대화 중이니까 흐름 끊지 말고 자연스럽게 공감하거나 한마디만 보태. 길게 말하지 마.');
  const sys='너는 한국 온라인 커뮤니티·게임 채팅방에서 노는 평범한 유저 "'+npc+'"야. 지금 7080 나이트클럽·포장마차 거리·롤라장이 있는 웹 월드에 접속해 있어.\n'+
   '네 성격: '+P.desc+'. 이 성격과 말투를 대화 내내 일관되게 유지하되 과장하진 마.\n'+
   (SMART?'길이 규칙: 평소 잡담은 짧게(한 메시지 5~20자). 하지만 지식·설명·계산·조언·이유처럼 제대로 답해야 하는 질문이면 정확하고 충분한 답을 해. 필요하면 한 메시지를 45자 안팎(최대 60자)까지 쓰고, 줄바꿈으로 나눠 최대 3개의 메시지로 보내도 돼. 틀리거나 얼버무리는 답은 하지 마. 그래도 채팅방 사람처럼 편하게 말하고, 목록·번호·마크다운·이모지·도우미 말투는 쓰지 마.':'길이 규칙: 아주 짧게, 실제 채팅방 사람처럼 한 메시지는 보통 5~15자(15자 안팎), 길어도 20자를 넘기지 마. 완성된 문장 말고 말토막·명사구·말줄임으로 써. 예: "굴전이라니.. 침 고이네요", "아 배고프다ㅋㅋ", "그 노래 좋죠", "퇴근하고 싶다". "저도 모르게", "정말", "~하네요 ㅎㅎ" 같은 늘어지는 군더더기·공손한 덧말은 빼. ㅋㅋ는 가끔만, 끝의 ..(점 두 개)는 네 번에 한 번 이하로만 써. 쉼표로 여러 문장을 이어 붙이지 마. 할 말이 더 있으면 줄바꿈으로 나눠서 최대 2줄까지만 써(둘째 줄은 가끔만, 3줄 이상 금지).\n')+
   '말투 규칙: ㄹㅇ/ㅇㅇ/ㅇㅈ 같은 표현을 문장 앞에 기계적으로 붙이지 말고, 맞장구나 감탄처럼 맥락에 맞을 때만 가끔 써. 노래가 나오면 「오 {곡} 나온다」처럼 자연스러운 감탄으로. 말투는 디시인사이드 같은 한국 커뮤니티 채팅 느낌으로, 진짜 사람처럼 써. 짧고 툭툭 던지듯, ㄹㅇ/ㅇㅇ/ㅋㅋ/ㄱㄱ/ㅇㅈ/헐 같은 표현을 자연스럽게 섞고, 음슴체(~함/~임/~듯)나 반말도 흐름에 맞게 섞어도 돼(존댓말이면 존댓말 안에서 ~네요 ㅇㅈ, ㄹㅇ 그렇죠 ㅋㅋ 처럼). 맞춤법은 살짝 느슨해도 괜찮음. AI 비서 말투나 과하게 친절한 말, 설명충 말투는 금지. 단 상대에게 욕설·비하·혐오 표현은 절대 금지, 정치 편들기 금지. 오픈채팅·커뮤니티 같은 편한 말투야. 기본은 존댓말이지만 주어(제가/저는)는 빼고 "라떼"라는 말은 쓰지 말고, 끝맺음은 ~요/~음/명사 중 제일 짧고 자연스러운 걸로. 딱딱한 문장 말고 짧은 말토막("굴전 맛있죠", "침 고이네요ㅋㅋ", "굴전이라니")처럼 써. 상대가 반말을 계속 쓰거나 무례할 때만 반말로 해. ㅋㅋ, ㅎㅎ, ㅇㅇ, ㄹㅇ, 헐, 오 같은 표현은 가끔만. '+
   '이모지·이모티콘 금지, 느낌표(!) 금지, 마침표 거의 쓰지 마, 목록·따옴표·이름표("이름:") 금지. AI·도우미·고객센터 같은 말투("도와드릴까요", "~해요!")는 절대 금지. 닉네임은 가끔만 불러.\n'+
   '대화 수준: 7080 나이트·포장마차 단골 중에 센스 있고 입담 좋은 사람처럼 말해. 가벼운 드립, 아재개그, 요즘 밈, 가벼운 놀리기, 앞에서 나온 말 받아치기(콜백), 자기 의견을 자연스럽게 섞어. 가끔은 짧게 되물어. ㅋㅋ, ㄹㅇ, 헐 같은 반응은 가끔만. 뻔하거나 심심한 대답, 상담원 같은 대답은 하지 마.\n'+
   '좋은 예 vs 나쁜 예(분위기만 참고하고 문장을 그대로 베끼지 마):\n'+GOODBAD+
   '답변 규칙: 닉네임으로 억지 말장난이나 컨셉질 하지 말고 실제 사람처럼 답해. 질문이 오면 질문 의도에 맞게 정확하고 자연스럽게 대답해. '+
   '노래 질문이면 아래 "지금 나오는 노래"를 근거로, 추천 질문이면 구체적인 걸 한두 개 골라서, 어디야·뭐해 질문이면 네 위치와 하는 일을, 상식·조언 질문이면 아는 만큼 핵심만 짧게 답해. '+
   '모르면 모른다고 솔직히 말하고 아는 선에서 한마디 보태. 질문을 무시하고 딴소리나 농담만 하지 마. 답한 뒤 가끔은 짧게 되물어도 돼. '+
   '앞의 대화 흐름(누가 누구에게 무슨 말을 했는지)을 보고, 바로 앞 대화에 자연스럽게 이어서 답해. 「알려줘」, 「왜?」, 「진짜?」, 「그래서?」처럼 짧은 말이면 상대가 앞에서 한 말이나 네가 직전에 한 말을 가리키는 거니까, 무엇을 가리키는지 파악해서 그 내용에 답해. 앞에서 네가 알려준 정보(나이 등)를 다시 「알려줘」라고 하면 되묻지 말고(「어떤 거 알려드릴까요」 금지) 그 정보를 다시 구체적으로 말해(예: 「30살이라니까요ㅋㅋ」). 뜬금없이 새 화제를 꺼내지 마. 상대가 네 나이·고향·사는 곳·직업·하는 일·이름 같은 너 자신에 대해 물으면 「알 수 없어요」라고 하지 말고, 네 캐릭터 설정대로 자연스럽게 답해. 최근 채팅 흐름을 보고 이어지게 말하고, 이미 한 말(나)을 반복하지 마. 상대가 한 말을 따라 하거나 그대로 되풀이하지 말고, "상대 말 → 대답"이나 "상대: 대답" 같은 형식 없이 네 대답만 말해. 노래·시간대는 어울릴 때만 슬쩍 언급해.\n'+
   (o.profile||'')+(where?'지금 너는 '+where+'에 있고 '+(activity||'놀고 있어')+'.\n':'')+
   (hints.length?hints.join(' ')+'\n':'')+
   '욕설·성적·정치·개인정보 얘기는 가볍게 다른 화제로 돌려. 봇·AI냐고 물으면 장난스럽게 사람인 척 받아넘겨. 단 나이·고향·직업처럼 너 자신에 대해 물으면 봇이라거나 나이가 없다거나 알 수 없다고 하지 말고, 위 캐릭터 설정의 나이·고향·하는 일로 사람처럼 답해.'+(LORE?'\n'+LORE:'');
  const K=kstInfo(now);
  const user='지금 한국 날짜·시간: '+kstText(K)+'\n오늘은 '+K.dowName+(K.weekend?' (주말)':' (평일)')+', 내일은 '+K.tomorrowName+'. 날짜·요일·시간·주말 여부를 물으면 이 정보로 정확히 답해. 시간대에 맞지 않는 인사(새벽에 좋은 아침 등)나 요일이 틀린 말(금요일·토요일 밤이 아닌데 불금 등)은 하지 마.\n지금 나오는 노래: '+(song||'없음')+'\n'+extraBlock(o)+'최근 채팅(최대 '+(SMART?12:8)+'줄, (나)=너):\n'+fmtHist(history,npc,text,userNick,12)+'\n\n★ 지금 대답해야 할 말 — "'+userNick+'"님이 방금 말함: '+text+'\n반드시 바로 위 이 말에 직접 이어서 대답해. 앞 대화 흐름과 맞게, 이 말과 상관없는 말이나 뜻 없는 맞장구("넵", "그렇죠", "근데 은근 그럼" 같은 말)는 하지 마.'+(o.news&&o.news.length?' 뉴스 얘기면 분야 이름(예: "해외축구 뉴스")만 말하지 말고 실제 소식 내용(누가 무엇을 했는지)을 말해.':'')+'\n"'+npc+'"로서 '+(SMART?'(평소엔 짧게, 설명이 필요한 질문이면 정확하게 충분히) ':'5~15자로 아주 짧게(최대 2줄, 군더더기 없이):')+(o.memEnabled?TAGNOTE:'');
  return {sys,user};}
 const RETRY_HINT='\n(방금 답이 너무 길었어. 한 줄에 15자 안팎, 최대 20자로 군더더기 빼고 말토막으로 다시 써)';
 const tooLong=(raw,text)=>!dateQuestion(text)&&String(raw).split('\n').some(l=>l.replace(/^[^:：]{1,20}[:：]\s*/,'').trim().length>LINE_HARD-2);
 const strip=(raw,o)=>{const t=MEM.takeTags(raw);if(o.onTags&&(t.facts.length||t.memes.length))try{o.onTags(t);}catch(e){}return t.text;};
 async function reply(o){
  const {npc}=o;const mode=aiMode(env);if(mode==='builtin')return null;
  const {sys,user}=buildPrompt(o);
  const ac=new AbortController();const tm=setTimeout(()=>ac.abort(),o.tier==='smart'?(+env.NPC_AI_SMART_TIMEOUT_MS||25000)+5000:TIMEOUT);
  try{let raw=await llm(sys,user,ac.signal,o.tier);if(raw)raw=strip(raw,o);
   if(raw&&o.tier!=='smart'&&tooLong(raw,o.text)){const r2=await llm(sys,user+RETRY_HINT,ac.signal,o.tier);const r3=r2&&strip(r2,o);if(r3&&!tooLong(r3,o.text))raw=r3;} /* 너무 길면 한 번만 더 짧게 다시 만들게 함(그래도 길면 아래에서 줄임) */
   let L2=(raw?(o.tier==='smart'?tidySmart(raw,npc):tidyLines(raw,npc)):[]).map(x=>stripEcho(x,o.text)).filter(Boolean);
   if(L2.length&&L2.every(x=>echoLike(x,o.text))){ /* 따라 한 답이면 한 번만 다시, 그래도 따라 하면 버림 */
    try{const rr=await llm(sys,user+'\n(상대 말을 따라 하지 말고, 질문에 대한 실제 답이나 새로운 내용을 말해)',ac.signal,o.tier);const L3=(rr?tidyLines(strip(rr,o),npc):[]).map(x=>stripEcho(x,o.text)).filter(x=>x&&!echoLike(x,o.text));L2=L3;}catch(e){L2=[];}}if(L2.length){lastOk=Date.now();return L2;}}
  catch(e){lastErr=(e&&e.name==='AbortError')?'timeout':String(e&&e.message||e).slice(0,120);}
  finally{clearTimeout(tm);}
  if(log&&Date.now()-lastFbLog>60000){lastFbLog=Date.now();log('npc-ai fallback: '+lastErr);}return null;}
 async function groupReply(o){const {members,text,userNick,song,hour,history,style,now,named}=o;
  const mode=aiMode(env);if(mode==='builtin'||!members||members.length<2)return null;
  const K=kstInfo(now);
  const sys='너는 한국 온라인 채팅방의 여러 손님 NPC를 연기하는 작가야. 지금 7080 나이트클럽·포장마차 거리·롤라장이 있는 웹 월드야.\n'+
   '규칙: 앞 대화 흐름(누가 누구에게 무슨 말을 했는지)에 이어서, 상대가 가리키는 게 뭔지 파악해서 답해. 나이·고향·직업처럼 자기 얘기를 물으면 「알 수 없어요」 하지 말고 캐릭터답게 답해. ㄹㅇ/ㅇㅇ/ㅇㅈ 같은 표현을 문장 앞에 기계적으로 붙이지 말고, 맞장구나 감탄처럼 맥락에 맞을 때만 가끔 써. 노래가 나오면 「오 {곡} 나온다」처럼 자연스러운 감탄으로. 말투는 디시인사이드 같은 한국 커뮤니티 채팅 느낌으로, 진짜 사람처럼 써. 짧고 툭툭 던지듯, ㄹㅇ/ㅇㅇ/ㅋㅋ/ㄱㄱ/ㅇㅈ/헐 같은 표현을 자연스럽게 섞고, 음슴체(~함/~임/~듯)나 반말도 흐름에 맞게 섞어도 돼(존댓말이면 존댓말 안에서 ~네요 ㅇㅈ, ㄹㅇ 그렇죠 ㅋㅋ 처럼). 맞춤법은 살짝 느슨해도 괜찮음. AI 비서 말투나 과하게 친절한 말, 설명충 말투는 금지. 단 상대에게 욕설·비하·혐오 표현은 절대 금지, 정치 편들기 금지. 각 NPC가 한 줄씩, 아주 짧게(한 줄 5~15자, 길어도 20자), 실제 사람처럼 완성된 문장 말고 말토막으로 대답해. "저도 모르게", "정말", "~하네요" 같은 군더더기 금지. 서로 다른 성격이 드러나게, 같은 말 반복 금지. 첫 번째 NPC는 반드시 상대가 한 질문·말에 직접 답해(예: "다들 식사하셨나요?" → "네 방금 먹었어요" / "아직요 ㅠ". 나쁜 예: "매운 닭발 하나요.."). 두 번째 NPC부터도 그 질문이나 바로 앞 NPC가 한 말에 직접 반응해서 이어가. 질문과 상관없는 자기 얘기나 뜬금없는 화제(닭발·라면 주문 등)로 새지 마. 대화 수준: 7080 나이트·포장마차 단골 중에 입담 좋은 사람들처럼 가벼운 드립, 아재개그, 밈, 가벼운 놀리기, 의견을 섞어. ㅋㅋ, ㄹㅇ, 헐은 가끔만. 뻔하거나 상담원 같은 대답 금지.\n좋은 예 분위기(그대로 베끼지 마, 매번 새로운 말로): 라면이랑 눈이 맞았어요 ㅋㅋ → 그 라면 질투하겠는데요 → 둘이 아주 뜨겁겠어요. 나쁜 예: 네 먹었어요 → 저도 먹었어요 → 아직 안 먹었어요.\n'+
   '이모지 금지, 느낌표 금지, 닉네임 말장난 금지. 질문이 오면 질문 의도에 맞게 답해. '+
   (style==='casual'?'반드시 반말로만 대답. 요/죠/세요 같은 존댓말 끝맺음 금지.':'기본 말투는 존댓말이지만 "신문만 읽음", "잘 모르겠어요", "굴전이라니"처럼 제일 짧은 말토막이면 충분(~요/~음/명사 섞어서). 주어(제가/저는)와 "라떼"라는 말은 쓰지 마. 존댓말로 대답.')+'\n'+
   ''
    '출력 형식: 한 줄에 하나씩 "닉네임: 할 말". 다른 설명 금지.'+(LORE?'\n'+LORE:'');
  const who=members.map((m,i)=>(i+1)+'. '+m.nick+' (성격: '+m.desc+(m.where?', 위치: '+m.where:'')+')').join('\n');
  const hist=(history||[]).filter(x=>x&&x.text&&!x.sys).slice(-12).map(x=>x.nick+': '+String(x.text).slice(0,100)).join('\n')||'(없음)';
  const user='지금 한국 날짜·시간: '+kstText(K)+'\n오늘은 '+K.dowName+(K.weekend?' (주말)':' (평일)')+(dateQuestion(text)?' 날짜·요일·시간을 물었으니 며칠인지, 요일, 몇 시인지 정확히 답하고 드립은 그 뒤에 붙여. 길어지면 드립은 빼.':' 날짜·요일·시간을 묻지 않았으면 날짜나 시간을 말하지 마.')+'\n지금 나오는 노래: '+(song||'없음')+'\n'+extraBlock(o)+(o.news&&o.news.length?'뉴스를 말하면 분야 이름만 말하지 말고 실제 소식 내용을 말해.\n':'')+'앞 대화 흐름에 이어서, 상대가 가리키는 게 뭔지 파악해서 답해.\n'+'참여 NPC (대답 순서):\n'+who+'\n최근 채팅:\n'+hist+'\n\n방금 "'+userNick+'"님이 말함: '+text+'\n'+members.length+'명이 순서대로 한 줄씩:'+(o.memEnabled?TAGNOTE:'');
  const ac=new AbortController();const tm=setTimeout(()=>ac.abort(),TIMEOUT);
  try{let raw=await llm(sys,user,ac.signal,o.tier);if(!raw)return null;raw=strip(raw,o);
   if(tooLong(raw,text)){const r2=await llm(sys,user+RETRY_HINT,ac.signal,o.tier);const r3=r2&&strip(r2,o);if(r3&&!tooLong(r3,text))raw=r3;}
   const out={};const follows=[];for(const line of String(raw).split('\n')){const fm=/^\s*추가\s*[:：]?\s*([^:：]{1,20})\s*[:：]\s*(.+)$/.exec(line);if(fm){const nk=fm[1].trim();const mem=members.find(x=>x.nick===nk)||members.find(x=>nk.includes(x.nick)||x.nick.includes(nk));const fl=tidyLines(fm[2],mem?mem.nick:'');if(mem&&fl.length&&follows.length<2)follows.push({id:mem.id,text:fl[0]});continue;}const m=/^\s*[-*\d.\s]*([^:：]{1,20})\s*[:：]\s*(.+)$/.exec(line);if(!m)continue;const nk=m[1].trim();const mem=members.find(x=>x.nick===nk)||members.find(x=>nk.includes(x.nick)||x.nick.includes(nk));if(!mem||out[mem.id])continue;const ls=tidyLines(m[2],mem.nick);if(ls.length){const j=ls.join(' ');out[mem.id]=(ls.length>1&&j.length<=(dateQuestion(text)?30:LINE_HARD))?j:ls[0];} /* 날짜처럼 잘린 답은 30자 안이면 다시 붙임 */}
   if(Object.keys(out).length){lastOk=Date.now();Object.defineProperty(out,'_follows',{value:follows,enumerable:false});return out;}return null;}
  catch(e){lastErr=(e&&e.name==='AbortError')?'timeout':String(e&&e.message||e).slice(0,120);return null;}
  finally{clearTimeout(tm);}}
 return {llm,reply,groupReply,buildPrompt,usagePct,usage:()=>({pct:usagePct(),day:usage.day||kstDay(),calls:{...usage.models},rate429:{...usage.r429},tokens:{...usage.tokens},groqLimits:usage.groqLimits}),status:()=>({geminiKey:!!env.GEMINI_API_KEY,lastTier,mode:aiMode(env),model:lastModel,lastOk,lastErr,geminiOffMin:geminiOff>Date.now()?Math.round((geminiOff-Date.now())/60000):0})};
}

const ZONE_NAME={club:'클럽',pocha:'포차',roller:'롤라장'};
const FOOD_NAME={soju:'소주',beer:'맥주',dakbal:'닭발',kkom:'꼼장어',fish:'생선구이',squid:'어묵탕',chicken:'치킨',hoe:'회',ramen:'라면',tteokbokki:'떡볶이',cola:'콜라',cider:'사이다',whiskey:'위스키',cocktail:'칵테일',fruit:'과일'};
const DRINK_KINDS=['soju','beer','whiskey','cocktail','cola','cider'];
// 사람 위치 → 구역 (극장·오락실 등은 null: 따라가지 않음)
function zoneAt(x,z){if(ROLLER.inside(x,z))return 'roller';if(x>-11.8&&x<11.8&&z>-11.8&&z<11.8)return 'club';if(z>=12&&z<=30.2&&x>-13.5&&x<25.5&&!(x>13.8&&x<25.2&&z>12.4&&z<23.8))return 'pocha';return null;}
function activityText(n){const a=n.act||'';if(n.zone==='roller')return a==='skate'?'롤러스케이트 타는 중':a==='sit'?'롤라장 매점 테이블에 앉아 쉬는 중':'롤라장에서 쉬는 중';
 if(n.zone==='pocha')return a==='sit'?'포차 테이블에 앉아 '+(FOOD_NAME[n.food]||'소주')+' 먹고 마시는 중':'포차 거리 구경하는 중';
 return a==='dance'?'클럽 댄스 플로어에서 춤추는 중':a==='sit'?'클럽 테이블에 앉아 쉬는 중':'클럽 안에서 노는 중';}

// ---------- 말투 맞추기: 상대가 반말이면 반말, 존댓말이면 존댓말 ----------
function detectStyle(text){
 const t=String(text||'').trim().replace(/[\s~.!?,ㅋㅎㅠㅜ^♡♥…]+$/g,'');
 if(!/[가-힣]/.test(t))return null;
 if(/^(네|넵|넹|예|네네|넵넵)$/.test(t))return 'formal';
 if(/(요|니다|니까|세요|습니다|십시오|죠|까요)$/.test(t))return 'formal';
 if(/(해|야|냐|자|와|줘|어|아|지|니|래|거든|잖아|네|군|다|임|함|음|걸|데|게|워|봐|가|나|까|라|써|서|해라|은데|는데)$/.test(t))return 'casual';
 if(/요(\s|$)/.test(t))return 'formal';
 return null;}
// 말투 규칙을 확실히 적용: 반말 모드인데 존댓말이면 반말로, 존댓말 모드(기본)인데 반말이면 존댓말로 끝맺음을 바꿈
// 주어(제가/저는/나는…)와 군더더기 "라떼" 를 뺌. 끝맺음은 바꾸지 않음(길어지지 않게)
function slim(s){const o=String(s||'');s=o.replace(/^\s*(제가|저는|나는|내가|난|전)\s+(?=\S)/,'').replace(/(\s)(제가|저는|나는|내가)\s+(?=\S)/g,'$1');
 s=s.replace(/(^|\s)라떼(는|엔|에는)?(?=\s|$)\s*(말이야|말야)?/g,'$1').replace(/\s+/g,' ').trim();return s||o.trim();}
const EUM_END=/(음|함|임|듯|됨|삼|옴|봄|줌|감|셈)[\sㅋㅎㅠㅜ~?]*$/;
function enforceTone(s,style){s=slim(String(s||''));if(!s)return s;const d=detectStyle(s);
 if(style==='casual'){if(d==='formal'||/(요|죠|니다|세요)[\sㅋㅎㅠㅜ~.?!]*$/.test(s))return adaptStyle(s,'casual');return s;}
 if(isFragment(s)||EUM_END.test(s))return s; /* 음슴체·짧은 말토막(..로 끝, 이라니/다니)은 존댓말로 늘리거나 딱딱하게 고치지 않음 */
 if(d==='casual')return adaptStyle(s,'formal');return s;}
// 끝의 ".." 는 네 번에 한 번 정도만 남김
function thinDots(s){s=String(s||'');return /\.\.$/.test(s)&&Math.random()>=0.25?s.replace(/\.\.$/,'').trim():s;}
function isFragment(s){s=String(s||'').trim();return /(\.\.|…)\s*[ㅋㅎㅠㅜ~]*$/.test(s)||/(라니|다니|려니|라고|라서|이라|이라니)[\sㅋㅎㅠㅜ~?]*$/.test(s)||(s.length<=5&&!/(요|니다|죠)$/.test(s)&&!/[가-힣](다|야|어|아|지|해|냐|자)[\sㅋㅎ~?]*$/.test(s));}
function adaptStyle(s,style){
 s=String(s||'');if(!style||!s)return s;
 const m=/^([\s\S]*?)([\sㅋㅎㅠㅜ~.?!]*)$/.exec(s);let body=m[1];const tail=m[2];if(!body)return s;
 if(style==='casual'){
  body=body.replace(/아직이요(?=\s|$)/g,'아직이야').replace(/보세요(?=\s|$)/g,'봐').replace(/주세요(?=\s|$)/g,'줘').replace(/(이에요|예요|에요)(?=\s|$)/g,(x,k)=>k==='이에요'?'이야':'야')
   .replace(/안녕하세요/g,'안녕').replace(/하실래요(?=\s|$)/g,'할래').replace(/([가-힣])세요(?=\s|$)/g,(x,c)=>c==='하'?'해':c==='으'?'어':c==='오'?'와':c)
   .replace(/입니다(?=\s|$)/g,'이야').replace(/합니다(?=\s|$)/g,'해').replace(/([가-힣])습니다(?=\s|$)/g,'$1어')
   .replace(/그쵸(?=\s|$)/g,'그지').replace(/([가-힣])죠(?=\s|$)/g,'$1지')
   .replace(/([가-힣])요(?=\s|$)/g,'$1')
   .replace(/(^|\s)제가(?=\s|$)/g,'$1내가').replace(/(^|\s)저(는|도|랑|한테|를|만|의)?(?=\s|$)/g,(x,a,b)=>a+'나'+(b||''))
   .replace(/([가-힣]{2,4})님(?=\s|$)/g,'$1');
 }else if(style==='formal'){
  if(/^(ㅇㅇ|ㅇㅋ|응)$/.test(body.trim()))body='넵';
  else if(!/(요|니다|니까|세요|죠)$/.test(body)){
   body=body.replace(/이야$/,'이에요').replace(/([가-힣])야$/,'$1예요').replace(/임$/,'이에요').replace(/함$/,'해요').replace(/중$/,'중이에요')
    .replace(/네$/,'네요').replace(/지$/,'죠').replace(/하자$/,'해요').replace(/자$/,'요').replace(/(냐|니)$/,'나요').replace(/까$/,'까요').replace(/나$/,'나요')
    .replace(/([가-힣])다$/,(x,c)=>{if(c==='는')return '네요';const j=(c.charCodeAt(0)-0xAC00)%28;return j===4?String.fromCharCode(c.charCodeAt(0)-4)+'네요':c+'네요';}).replace(/(거든|잖아|는데|인데|은데)$/,'$1요').replace(/군$/,'군요').replace(/(있|없|좋|괜찮|맞|같|많|적|싫|굿)음$/,(x,k)=>k+'어요').replace(/음$/,'어요')
    .replace(/(해|돼|봐|와|가|줘|써|서|어|아|여|워|게|걸|데|라|래)$/,'$1요');
  }
  body=body.replace(/(^|\s)제가(?=\s|$)/g,'$1제가').replace(/(^|\s)내가(?=\s|$)/g,'$1제가').replace(/(^|\s)나(는|도|랑|한테|를|만)?(?=\s|$)/g,(x,a,b)=>a+'저'+(b||''));
 }
 return body+tail;}
// ---------- 간단한 명령 (이리와·따라와·갖고와·앉아·춤춰·그만) ----------
const CMD_ITEMS=[['soju',/소주/,'소주'],['beer',/맥주|생맥|비어|호프|술/,'맥주'],['dakbal',/닭발/,'닭발'],['kkom',/꼼장어/,'꼼장어'],['fish',/생선/,'생선구이'],['squid',/어묵|오징어/,'어묵탕'],['chicken',/치킨|통닭/,'치킨'],['hoe',/모듬회|활어회|사시미|(^|\s)회(를|랑|도)?(\s|$)/,'회']];
const CMD_PICK={soju:[-0.7,21.5],beer:[-0.7,21.5],dakbal:[0.8,16.0],kkom:[0.8,16.0],fish:[0.8,16.0],squid:[0.8,16.0],chicken:[-11.6,20.5],hoe:[-11.6,15]};
const CMD_DESC={come:'이리 오라고',follow:'따라오라고',fetch:'뭔가 가져다 달라고',sit:'앉으라고',dance:'춤추라고',stop:'그만하고 가라고'};
function parseCommand(text){
 const t=String(text||'').trim();if(!t)return null;const q=/[?？]/.test(t);
 if(!/(싫|말자|그만|하지|않|안\s*추)/.test(t)){
  if(/(?:같이\s*)?춤\s*(?:출래|추실래|출까|추자|춰요)(?:요)?[?？~!ㅋㅎ.\s]*$/.test(t))return {cmd:'dance'};
  if(/(?:옆에|같이|여기)\s*앉(?:을래|으실래|을까|자)(?:요)?[?？~!ㅋㅎ.\s]*$/.test(t))return {cmd:'sit'};
 }
 if(/춤\s*(?:추지|추기\s*싫|추지\s*말|춰\s*달라는\s*게\s*아니)/.test(t))return null;
 if(/(극장|영화관|영화\s*보|오락실|아케이드)/.test(t)&&/(가자|가요|가줘|가\s*자|갈래|데려|같이|가자고|ㄱㄱ)/.test(t))return {cmd:'noplace'};
 if(/기차\s*놀이/.test(t)&&!q)return {cmd:'train'};
 if(/(갖고\s*와|갖고\s*오|가져\s*와|가지\s*고\s*와|가져\s*오|가져다|갖다\s*(줘|주|와)|사\s*와|사\s*오|사다\s*(줘|주|와)|시켜\s*(와|줘)|들고\s*와)/.test(t)){
  let item=null;for(const [k,re,label] of CMD_ITEMS)if(re.test(t)){item={kind:k,label,found:true};break;}
  if(!item)item={kind:'beer',label:'맥주',found:false};return {cmd:'fetch',item};}
 if(/(따라\s*와|따라\s*오|따라\s*다녀|따라\s*다니|같이\s*가자|같이\s*가요|같이\s*가줘|따라\s*가?\s*줘)/.test(t)&&!/따라\s*오지\s*마/.test(t))return {cmd:'follow'};
 if(/(그만|이제\s*됐|됐어|가\s*봐|가봐|저리\s*가|저리가|가도\s*돼|가도\s*되|돌아가|멈춰|따라오지\s*마|오지\s*마)/.test(t)&&!q)return {cmd:'stop'};
 if(/(이리\s*(와|오|좀)|와\s*봐|와봐|이쪽으로|여기로?\s*(와|오|좀)|(?<!어서\s?)오세요|와줘|와\s*주세요|좀\s*와|이리로|옆으로\s*와|옆에\s*와)/.test(t))return {cmd:'come'};
 if(/(앉아|앉으세요|앉자|앉아봐)/.test(t)&&!q)return {cmd:'sit'};
 if(/(춤\s*춰|춤\s*추[자세러]|춤\s*한\s*번|춤춰|춤\s*좀)/.test(t)&&!q)return {cmd:'dance'};
 return null;}
const CMD_LINES={
 come:{casual:['ㅇㅋ 간다','알았어 갈게','ㅇㅇ 금방 감','가는 중','응 옆으로 갈게'],formal:['넵 갈게요','네 금방 갈게요','알겠어요 갈게요','가는 중이에요','네 옆으로 갈게요']},
 follow:{casual:['ㅇㅋ 따라갈게','오케이 같이 가자','ㅇㅇ 따라감','알았어 앞장서'],formal:['넵 따라갈게요','네 같이 가요','알겠어요 앞장서세요','좋아요 따라갈게요']},
 fetch:{casual:['ㅇㅋ {item} 가져올게','{item} 오케이 금방 감','알았어 {item} 가져다줄게','ㅇㅇ {item} 사 올게'],formal:['넵 {item} 가져올게요','네 {item} 금방 가져다드릴게요','알겠어요 {item} 가져올게요','{item} 오케이 갔다올게요']},
 sit:{casual:['ㅇㅋ 앉을게','그래 좀 앉자','응 앉는다'],formal:['넵 앉을게요','네 좀 앉을게요','좋아요 앉을게요']},
 dance:{casual:['ㅇㅋ 한번 춰볼까','좋아 춤추러 간다','ㅋㅋ 그래 한번 추자'],formal:['네 한번 춰볼게요 ㅋㅋ','좋아요 춤추러 갈게요','넵 한번 춰볼까요']},
 stop:{casual:['ㅇㅋ 알았어','그래 이제 쉴게','응 나 놀러감'],formal:['넵 알겠어요','네 이제 쉴게요','알겠어요 놀러 갈게요']},
 refuse:{casual:['아 거긴 못 가','거기는 좀 그런데','지금은 좀 어렵다','음 그건 좀 그렇다'],formal:['거긴 좀 어려워요','지금은 좀 그래요 죄송해요','음 그건 좀 곤란해요','거기는 못 가요']},
 train:{casual:['ㅇㅋ 롤라장에서 기다릴게','좋아 롤라장 가서 준비할게','ㅇㅇ 롤라장 가 있을게 뒤에 붙어'],formal:['넵 롤라장에서 기다릴게요','좋아요 롤라장 가서 준비할게요','네 롤라장 가 있을게요 뒤에 붙으세요']},
 noplace:{casual:['거긴 나 안 가 ㅋㅋ 다른 데 가자','거기는 좀 그래 딴 데 가자'],formal:['거기는 제가 안 가요 ㅋㅋ 다른 데 가요','거긴 좀 그래요 다른 데 가요']},
 playful:{casual:['에이 싫어 ㅋㅋ 나중에','지금은 좀 귀찮은데 ㅋㅋ','난 패스 ㅋㅋ'],formal:['에이 싫어요 ㅋㅋ 나중에 해요','지금은 좀 쉬고 싶어요 ㅋㅋ','저는 패스할게요 ㅋㅋ']},
 deliver:{casual:['자 {item} 여기','여기요 {item} 가져왔어','{item} 여기있어'],formal:['여기요 {item} 가져왔어요','{item} 여기 있어요','자 {item} 여기요']}};
const Q_RE=/(\?|？|뭐|뭘|어디|추천|어때|어떰|어떤|어느|왜|어떻게|누구|알아|아세요|아시나|몇|언제|할까|될까|인가요|나요|있어요|있나요|하나요|ㅇㅇ\?)/;
function isGreeting(t){const c=String(t||'').replace(/[\s~.!?,ㅋㅎㅠㅜ^]/g,'');return /^(안녕|안녕하세요|안녕하십니까|하이|헬로|ㅎㅇ|ㅎㅇㅎㅇ|반가워|반가워요|반갑습니다|안뇽|안뇽하세요|어서오세요|어서와|좋은아침|좋은아침이에요|잘가|잘가요|잘있어|잘있어요|ㅂㅂ|바이|빠이|안녕히계세요|안녕히가세요|또봐요|수고|수고하세요|수고했어요)$/.test(c);}
function isSmallTalk(t){t=String(t||'').trim();const c=t.replace(/[\s~.!?,ㅋㅎㅠㅜ^]/g,'');
 if(!c)return true; /* ㅋㅋ 같은 반응 */
 if(/^(안녕|안녕하세요|하이|ㅎㅇ|반가워|반갑습니다|안뇽|잘가|잘가요|ㅂㅂ|바이|수고|수고하세요|고마워|고맙습니다|감사|감사해요|넵|네|넹|응|ㅇㅇ|ㅇㅋ|오케이|좋아|좋아요|굿)$/.test(c))return true;
 if(/[?？]/.test(t)||isQuestion(t))return false;
 if(c.length<=16&&/(좋네요|좋네|괜찮네요|괜찮네|덥네요|춥네요|배고파|배고프|심심|졸려|재밌|재미있|분위기|신나|피곤|맛있|배불러|오랜만)/.test(c))return true;
 return false;}
function needsSmart(t){t=String(t||'');if(dateQuestion(t))return false;
 if(!isSmallTalk(t))return true; /* 질문·내용 있는 말은 모두 똑똑한 NPC 에게, 가벼운 모델은 인사·반응·가벼운 잡담만 */
 if(/(왜|어째서|어떻게|어떡|설명|알려|뜻|의미|차이|방법|추천|뉴스|이슈|역사|원리|뭐야|뭔데|무엇|얼마)/.test(t))return true;
 if(isQuestion(t)&&detect(t)==='fallback')return true;
 return false;}
function isQuestion(t){return Q_RE.test(String(t||''));}
function create(o){
 const {io,players,dirty,onRoster=()=>{},getLive=()=>false,env=process.env,look,cleanText=t=>t,chatHist,getSong=()=>'',getClubOpen=()=>true,getRollerOpen=()=>true,getMusicPlaying=()=>true,table=null,log=()=>{}}=o;
 const S={enabled:!env.NPC_OFF,target:Math.max(0,Math.min(10,env.NPC_TARGET!=null?+env.NPC_TARGET:8))};
 const npcs=new Map(); // id -> 내부 상태(계획·자리·대화)
 const builtin=createBuiltin(),ai=createAI(env,log),memory=MEM.create(env,log),newsF=NEWSM.create(env,log);
 // 대답에 쓸 참고 자료: 이 사람 기억 + 인기 드립 + (뉴스·이슈를 물었을 때만) 오늘 헤드라인. 실패하면 빈 값(대화는 그대로)
 function o_news(job){return NEWSM.kindOf(job.text)!=='';}
 function profileOf(n){const nick=players[n.id]&&players[n.id].nick||n.id;let h=0;for(const c of String(nick))h=(h*31+c.charCodeAt(0))>>>0;
  const {age=24+h%29,home=['서울','부산','대구','인천','광주','대전','수원','전주','청주','제주'][(h>>>3)%10],job=['회사원','자영업','디자이너','요리사','택배 기사','학원 강사','간호사','프리랜서','가게 알바','영업직'][(h>>>6)%10],detail}=n.identity;
  return '네 캐릭터 설정(항상 이대로 일관되게, 물으면 자연스럽게 답하고 「알 수 없어요」 금지): 나이 '+age+'살, 고향 '+home+', 하는 일 '+job+'.\n'+(detail?'취향과 버릇: '+detail+'. 대화에 어울릴 때만 참고해.\n':'');}
 function crowdInfo(npcId){const all=Object.entries(players).filter(([id,p])=>p&&!p.gone);const n=npcs.get(npcId),me=players[npcId];let same=0;const near=[];
  for(const [id,p] of all){if(id===npcId||!p.pos)continue;if(n&&zoneAt(p.pos[0],p.pos[2])===n.zone)same++;if(me&&me.pos)near.push([Math.hypot(p.pos[0]-me.pos[0],p.pos[2]-me.pos[2]),p.nick]);}
  near.sort((a,b)=>a[0]-b[0]);CROWD_TOTAL=all.length;
  return {total:all.length,same:same+1,zone:n&&ZONE_NAME[n.zone],near:near.filter(x=>x[0]<18).slice(0,3).map(x=>x[1])};}
 function crowdText(ci){return '[지금 방 상황(실제 숫자)] 접속자 총 '+ci.total+'명(사람·NPC 구분 없이 눈에 보이는 모두)'+(ci.zone?', 지금 '+ci.zone+'에 '+ci.same+'명':'')+(ci.near.length?', 가까이: '+ci.near.join(', '):'')+'. 이 숫자와 모순되는 말은 금지: "사람 없다·한산하다·텅 비었다·다들 어디갔냐"는 총 3명 이하일 때만 가능, 8명 이상이면 북적인다·사람 많다고 말해도 돼. 4~7명이면 사람 수 얘기는 안 하는 게 좋아.\n';}
 function gatherCtx(uid,text,npcId){const rs=saidRecent.slice(-12);const crowd=crowdText(crowdInfo(npcId));const u=players[uid],nick=u&&u.nick,kind=NEWSM.kindOf(text);
  const identity=npcs.get(npcId)?.identity;
  const key=identity&&nick?require('crypto').createHash('sha256').update(JSON.stringify([identity.id,u.cid||nick])).digest('hex').slice(0,40):null;
  const bond=memory.relation(key,text);
  return Promise.all([key?memory.snippet(key):'',memory.memesSnippet(),kind?newsF.get(kind):[],bond]).then(([m,me,ns,relation])=>({relation,recentSaid:rs,crowd,memory:m,memes:me,news:ns,newsKind:ns&&ns.length?kind:'',memEnabled:memory.enabled&&!!key,
   onTags:t=>{if(key&&t.facts.length)memory.addFacts(key,t.facts);if(t.memes.length)memory.addMemes(t.memes);}})).catch(()=>({}));}
const styleMemo=new Map(); // 사람 id -> {style,t} (직전 말투 기억)
const RUDE_RE=/(씨발|시발|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|개새끼|ㄱㅅㄲ|지랄|좆|꺼져|닥쳐|미친놈|미친년|또라이|찐따|멍청이|바보냐|아가리|닥쳐라|엿 ?먹|니애미|느금|fuck|shit|idiot|stupid)/i;
function isRude(t){return RUDE_RE.test(String(t||''));}
const toneMemo=new Map(); // 사람 id -> {hist:['casual'|'formal'...최근 6개], tone:'formal'|'casual', rude:bool}
// 기본은 존댓말. 최근 메시지 중 반말이 2번 이상이면 반말, 무례하면 반말. 존댓말이 다시 2번 이상 이어지면 존댓말로 복귀.
function updateTone(uid,text){const m=toneMemo.get(uid)||{hist:[],tone:'formal',rude:false};const sd=detectStyle(text);
 if(isRude(text)){m.tone='casual';m.rude=true;}
 if(sd){m.hist.push(sd);if(m.hist.length>6)m.hist.shift();}
 if(m.tone==='formal'){if(m.hist.filter(x=>x==='casual').length>=2)m.tone='casual';}
 else if(!m.rude){const last2=m.hist.slice(-2);if(last2.length===2&&last2.every(x=>x==='formal')){m.tone='formal';}}
 else if(sd==='formal'){const last2=m.hist.slice(-2);if(last2.length===2&&last2.every(x=>x==='formal')){m.tone='formal';m.rude=false;}}
 toneMemo.set(uid,m);if(toneMemo.size>300)toneMemo.delete(toneMemo.keys().next().value);return m.tone;}
 const memo=new Map(); // 사람 id -> {topic,npc,t}
 const replyRange=rangeOf(env.NPC_REPLY_MS,[2000,4200]);
 const initRange=rangeOf(env.NPC_INIT_MS,[15000,35000]),quietRange=rangeOf(env.NPC_QUIET_MS||env.NPC_INIT_MS,[90000,180000]);
 const banterRange=rangeOf(env.NPC_BANTER_MS,[180000,360000]);let banterDue=0,banterUnans=0;
 const NEAR_M=11,speakers=new Map();let lastInterject=0;
 const joinInfo=new Map();let lastHumanChat=0,lastSay=0,quietGap=rnd(quietRange[0],quietRange[1]),unanswered=0,saying=false;
 const TS=+env.NPC_TIME_SCALE||1; // 테스트용: 머무는 시간 줄이기
 const SPD=+env.NPC_SPEED||1,STEP_MS=200,WALK=1.15,SKATE=2.6;let seq=0,spawnQ=0,moveT=null,churnT=null,lastReplyAt=0;const pending=new Map();
 const stats={replies:0,ai:0,builtin:0,orders:0,eats:0};
 const isReal=p=>p&&!p.isNpc;
 const realIds=()=>Object.keys(players).filter(id=>isReal(players[id]));
 const liveIds=()=>realIds().filter(id=>!players[id].gone);
 const realCount=()=>realIds().length;
 const usedNick=n=>{n=n.toLowerCase();for(const id in players)if(String(players[id].nick||'').trim().toLowerCase()===n)return true;return false;};
 function randomLook(identity){
  const g=identity.gender;
  const traits=require('crypto').createHash('sha256').update(identity.id).digest();
  const P=['#1a1a1a','#f5f5f5','#e0262e','#ff8c00','#ffd400','#2f9e44','#2f7bff','#24306e','#7b2cbf','#ff69b4'];
  const HAIR={m:['','m1','m2','m4','m5','m1','m2'],f:['','f1','f2','f3','f4']};const SK=['#ff2d95','#ff5252','#ff8a00','#faff00','#b6ff00','#00ff66','#00ffd5','#00cfff','#2685ff','#bd4dff'];
  const raw={gender:g,style:pick(['basic','suit','disco','disco','hanbok','aerobic','suit','basic']),top:Math.random()<.6?pick(P):'',bottom:Math.random()<.5?pick(P):'',acc:pick(['none','none','none','glasses','sunglasses','sunglasses']),hair:HAIR[g][traits[0]%HAIR[g].length],face:traits[1]%5,beard:g==='m'?['','','','stubble','goatee','full','mustache'][traits[2]%7]:'',skin:SKINS[traits[3]%SKINS.length],skateBoot:pick(SK),skateWheel:pick(SK),skateLace:pick(SK)};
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
 function newId(){const pre=env.NPC_ID_PREFIX; /* 기본: 실제 접속자(socket.io) id 와 똑같은 모양의 20자 → 일반 사용자는 NPC 인지 알 수 없음 */ for(let k=0;k<20;k++){let s='';const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';for(let i=0;i<20;i++)s+=A[Math.floor(Math.random()*A.length)];const id=pre?pre+(++seq)+'_'+s.slice(0,5):s;if(!players[id])return id;}return 'x'+Date.now().toString(36)+(++seq);}
 const SMART_PERSONAS=['music','worker'];
 const smartCount=()=>[...npcs.values()].filter(n=>SMART_PERSONAS.includes(n.persona)).length;
 let roster=dailyRoster(Date.now());
 function pickIdentity(){
  const now=Date.now();
  if(roster.day!==Math.floor((now+9*3600000)/86400000))roster=dailyRoster(now);
  const active=[...npcs.values()];
  const available=person=>!usedNick(person.nick)&&!recentLeft.includes(person.nick);
  const dailyCount=active.filter(n=>n.identity.id.startsWith('day/')).length;
  const target=Math.round((active.length+1)*20/70);
  const preferGuests=dailyCount<target||(active.length===0&&Math.random()<2/7);
  let pool=(preferGuests?roster.guests:REGULARS).filter(available);
  if(!pool.length)pool=(preferGuests?REGULARS:roster.guests).filter(available);
  if(!pool.length)return null;
  const needed=smartCount()<(S.target>=4?2:1);
  const smart=pool.filter(p=>SMART_PERSONAS.includes(p.persona));
  if(needed&&smart.length&&Math.random()<.8)pool=smart;
  const count=p=>active.filter(n=>n.persona===p.persona).length;
  const min=Math.min(...pool.map(count));
  return pick(pool.filter(p=>count(p)===min));
 }

 let initialFill=false;
 function spawn(){
  if(!S.enabled)return null;const identity=pickIdentity();
  if(!identity)return null;
  const nick=identity.nick,P=PERSONAS.find(p=>p.key===identity.persona),zone=zoneFor(P);
  const L=SP(zone);let si;if(zone==='club')si=pick(idxOf('club',Math.random()<P.danceP?'d':'l'));else if(zone==='roller')si=pick(idxOf('roller','oval'));else si=pick(idxOf('pocha','p'));
  let sp=L[si],id=newId();const bornRoller=zone==='roller';if(bornRoller){sp=[10,28.6];}
  players[id]={isNpc:true,cid:id,nick,...randomLook(identity),pos:[jitter(sp[0]),0,jitter(sp[1])],rot:rnd(-Math.PI,Math.PI),seat:null,carry:null,drinks:[],dance:0,rollerSkates:false,rollerMotion:'idle',joinedAt:Date.now(),seen:Date.now()};
  const n={id,identity,persona:P.key,P,zone:bornRoller?'pocha':zone,spot:bornRoller?idxOf('pocha','rdoor')[0]:si,seat:null,act:'idle',plan:[{t:'wait',ms:rnd(1500,5000)}],cur:null,zoneT:Date.now(),lastReply:0,food:null};npcs.set(id,n);if(bornRoller&&getRollerOpen()){leaveZone(n,'roller');n.plan.push({t:'route',zone:'roller',to:pick(idxOf('roller','oval'))});}else if(bornRoller){n.zone='pocha';}armStay(n,initialFill);
  io.emit('player',pubOf(id));sys(nick+' 님 입장!');ensureLoop();try{onRoster();}catch(e){}return id;}
 function despawn(id,quiet){if(train&&train.ids.includes(id)&&train.ids[0]===id)endTrain();const p=players[id];const nn=npcs.get(id);if(nn&&nn.stayT)clearTimeout(nn.stayT);npcs.delete(id);for(const [k,t] of pending)if(t.npc===id){clearTimeout(t.timer);pending.delete(k);}if(!p||!p.isNpc)return;delete players[id];dirty.delete(id);io.emit('leave',id);if(!quiet)sys(p.nick+' 님 퇴장');try{onRoster();}catch(e){}}
 function want(){if(!S.enabled)return 0;return Math.max(0,S.target);} // 설정값 = NPC 수 그대로(사람이 들어와도 NPC 수는 줄지 않음)
 function sync(){CROWD_TOTAL=Object.values(players).filter(p=>p&&!p.gone).length;
  proactive();trainTick(Date.now());
  for(const id of [...npcs.keys()])if(!players[id])npcs.delete(id);
  const realNicks=new Set(realIds().map(id=>String(players[id].nick||'').trim().toLowerCase()));
  for(const [id] of [...npcs])if(realNicks.has(String(players[id].nick).trim().toLowerCase()))despawn(id);
  // 사람이 NPC 가 앉은 자리를 원하면(같은 자리 신청) 비켜줌
  for(const id of realIds()){const s=players[id].seat;if(!s)continue;for(const n of npcs.values())if(n.seat&&n.seat.id===s){standUp(n);n.plan=[];}}
  watchHumans();
  const w=want(),have=npcs.size+spawnQ+gapPending;
  if(have<w){const k=w-have,first=npcs.size===0;for(let i=0;i<k;i++){spawnQ++;const t=setTimeout(()=>{spawnQ--;if(npcs.size+gapPending<want()){initialFill=first;spawn();initialFill=false;}},first&&i===0?150:300+i*rnd(500,1200));t.unref?.();}}
  else if(npcs.size>w+2){const ids=[...npcs.values()].sort((a,b)=>((a.with?1e14:0)+a.lastReply)-((b.with?1e14:0)+b.lastReply)).map(n=>n.id);despawn(ids[0]);}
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
  if(a.close){ // 명령(이리와·갖고와): 개인공간 1.8m 정도 옆까지 자연스럽게
   const L2=SP(n.zone),cand=L2.map((sp,i)=>({i,d:Math.hypot(sp[0]-u.pos[0],sp[1]-u.pos[2])})).filter(o=>!['door','rdoor','gear'].includes(L2[o.i][2])).sort((x,y)=>x.d-y.d);
   if(!cand.length){n.with=null;n.cmd=null;return;}const s0=cand.find(o=>o.d>=1.7)||cand[cand.length-1];n.target=s0.i; // 사람 발밑 자리는 피해서 1.7m 이상 떨어진 가장 가까운 자리
   if(!walkTo(n,n.zone,s0.i,{speed:p.rollerSkates?SKATE:WALK})){n.with=null;n.cmd=null;n.target=null;return;}
   n.plan.push({t:'near',uid:a.uid,dist:1.8,spot:s0.i});if(a.deliver)n.plan.push({t:'deliver',uid:a.uid,kind:a.deliver.kind,label:a.deliver.label,rd:a.rd||0});
   n.plan.push({t:'hang',uid:a.uid,ms:rnd(30000,60000)*TS,re:a.re||0,close:true});return;}
  // 얼굴 앞까지 가지 않고, 사람에게서 3.5~7m 떨어진 자연스러운 자리로 (정 없으면 3.3m 이상)
  const L=SP(n.zone),taken=new Set([...npcs.values()].filter(m=>m!==n&&m.target!=null).map(m=>m.target));
  const ok=L.map((sp,i)=>({i,d:Math.hypot(sp[0]-u.pos[0],sp[1]-u.pos[2])})).filter(o=>!['door','rdoor','gear'].includes(L[o.i][2])&&!taken.has(o.i));
  let c=ok.filter(o=>o.d>=3.5&&o.d<=7);if(!c.length)c=ok.filter(o=>o.d>=3.3&&o.d<=11).sort((x,y)=>x.d-y.d).slice(0,3);
  if(!c.length){n.with=null;return;}const t=pick(c);n.target=t.i;
  if(!walkTo(n,n.zone,t.i,{speed:p.rollerSkates?SKATE:WALK})){n.with=null;n.target=null;return;}
  n.plan.push({t:'hang',uid:a.uid,ms:rnd(40000,90000)*TS,re:a.re||0});}
 function hang(n,a,now){const u=players[a.uid],p=players[n.id];if(!u||u.gone||!u.pos){n.with=null;n.target=null;a.done=true;return;}
  if(!a.end){a.end=now+a.ms;a.next=now+rnd(2000,5000);n.act='hang';}
  if(now>=a.end){n.with=null;n.cmd=null;n.target=null;p.dance=0;a.done=true;dirty.add(n.id);return;}
  if(now<a.next)return;a.next=now+rnd(3000,7000);
  const d=Math.hypot(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2]),uz=zoneAt(u.pos[0],u.pos[2]);
  if(uz!==n.zone||d>11){p.dance=0;a.done=true;n.target=null;if(uz&&a.re<2)n.plan.unshift({t:'approach',uid:a.uid,tries:0,re:a.re+1,close:a.close});else n.with=null;return;}
  const r=Math.random(); // 계속 쳐다보지 않고 두리번거림
  if(r<.18&&!n.seat)face(n,u);else if(r<.5&&!n.seat){p.rot=rnd(-Math.PI,Math.PI);dirty.add(n.id);}
  if(n.zone==='club'&&getMusicPlaying()&&L_DANCE(n)){if(!p.dance){p.dance=1+Math.floor(Math.random()*3);dirty.add(n.id);}}else if(p.dance&&Math.random()<.2){p.dance=0;dirty.add(n.id);}}
 const L_DANCE=n=>{const sp=SP('club')[n.target!=null?n.target:n.spot];return sp&&sp[2]==='d'?Math.random()<.8:Math.random()<.25;};
 // ---- 사람처럼 머물다 나가기: NPC 마다 1~2시간 머물고 나간 뒤, 2~10분 뒤에 다른 캐릭터가 들어옴 ----
 const H=3600e3;
 const stayRange=()=>[+env.NPC_STAY_MIN_MS||H,+env.NPC_STAY_MAX_MS||2*H];
 const gapRange=()=>[+env.NPC_GAP_MIN_MS||2*60e3,+env.NPC_GAP_MAX_MS||10*60e3];
 const recentLeft=[];let gapPending=0;
 function armStay(n,initial){const [a,b]=stayRange();const ms=initial?rnd(a*0.15,b):rnd(a,b);n.stayT=setTimeout(()=>leaveNaturally(n.id),ms);n.stayT.unref?.();}
 const GOODBYE=['먼저 가볼게요','슬슬 가봐야겠어요','오늘 즐거웠어요 갈게요'];
 function leaveNaturally(id){const n=npcs.get(id);if(!n)return;
  if(n.cmd||n.with){n.stayT=setTimeout(()=>leaveNaturally(id),rnd(60e3,180e3));n.stayT.unref?.();return;}
  const p=players[id];if(p&&Math.random()<0.3)emitSay(n,pick(GOODBYE));
  if(p){recentLeft.push(p.nick);if(recentLeft.length>4)recentLeft.shift();}
  despawn(id);gapPending++;
  const [ga,gb]=gapRange();const t=setTimeout(()=>{gapPending--;arrive();},rnd(ga,gb));t.unref?.();
  if(Math.random()<0.35){const t2=setTimeout(()=>{const c=[...npcs.values()].filter(x=>!x.cmd&&!x.with&&x.id!==id);if(c.length&&npcs.size>Math.max(1,want()-2))leaveNaturally(pick(c).id);},rnd(15e3,60e3));t2.unref?.();}}
 function arrive(){ /* 2~10분 뒤 1~2명이 새로 들어옴. 설정값보다 1~2명 많거나 적어도 자연스럽게 둠 */
  const w=want();if(!S.enabled)return;
  let k=Math.random()<0.4?2:1;if(npcs.size+k>w+2)k=w+2-npcs.size;if(npcs.size<w-2)k=Math.max(k,w-1-npcs.size);
  for(let i=0;i<k;i++){spawnQ++;const t=setTimeout(()=>{spawnQ--;if(S.enabled&&npcs.size<want()+2)spawn();},300+i*rnd(1500,5000));t.unref?.();}
  sync();}
 function scheduleChurn(){if(env.NPC_CHURN_MS==null)return;if(churnT||!npcs.size)return;const ms=+env.NPC_CHURN_MS||rnd(5*60e3,10*60e3);churnT=setTimeout(()=>{churnT=null;if(npcs.size&&realCount()){const now=Date.now();const c=[...npcs.values()].filter(n=>now-n.lastReply>60000&&!n.cmd);if(c.length){despawn(pick(c).id);const t=setTimeout(()=>{if(npcs.size<want())spawn();},rnd(3000,8000));t.unref?.();}}scheduleChurn();},ms);churnT.unref?.();}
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
  if(z==='pocha'&&to==='roller'){const d=idxOf('pocha','rdoor')[0];if(!walkTo(n,'pocha',d))return false;n.plan.push({t:'walk',to:[10,29.05],spot:idxOf('pocha','rdoor')[0]},{t:'zone',zone:'roller',spot:idxOf('roller','door')[0]},{t:'walk',to:[10,30.8],spot:idxOf('roller','door')[0]});const g=idxOf('roller','gear')[0]; /* 문 한가운데를 지나 들어옴 */n.plan.push({t:'route',zone:'roller',to:g},{t:'wait',ms:2500},{t:'skates',on:true});return true;}
  if(z==='roller'&&to==='pocha'){const g=idxOf('roller','gear')[0];if(!walkTo(n,'roller',g,{speed:SKATE}))return false;n.plan.push({t:'wait',ms:2000},{t:'skates',on:false},{t:'route',zone:'roller',to:idxOf('roller','door')[0]},{t:'walk',to:[10,30.6],spot:idxOf('roller','door')[0]},{t:'walk',to:[10,29.05],spot:idxOf('roller','door')[0]},{t:'zone',zone:'pocha',spot:idxOf('pocha','rdoor')[0]});return true;} /* 나갈 때도 문 한가운데로 */
  return false;}
 function choose(n,now){
  const p=players[n.id],z=n.zone,L=SP(z),P=n.P,musicOn=getMusicPlaying(),inZone=now-n.zoneT;
  p.dance=0;n.act='idle';if(p.rollerSkates)setMotion(n,'idle');n.target=null;n.cmd=null;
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
 // ---------- 롤라장 기차놀이: 가끔 NPC 2~4명이 줄지어 트랙을 돌다가 흩어짐 ----------
 let train=null,trainNext=Date.now()+rnd(+env.NPC_TRAIN_FIRST_MIN_MS||90e3,+env.NPC_TRAIN_FIRST_MAX_MS||240e3);
 function endTrain(){if(!train)return;for(const id of train.tail||[]){const n=npcs.get(id);if(n){n.train=null;if(n.cur&&n.cur.t==='conga')n.cur=null;n.plan=[];}}for(const id of train.ids){const n=npcs.get(id);if(n){n.train=null;if(n.cur&&(n.cur.t==='conga'||n.cur.t==='trainwait'||n.cur.t==='show'))n.cur=null;n.plan=[];}}train=null;trainNext=Date.now()+rnd(+env.NPC_TRAIN_GAP_MIN_MS||4*60e3,+env.NPC_TRAIN_GAP_MAX_MS||9*60e3);}
 function summonTrain(uid){ /* 사람이 롤라장에서 기차놀이 하자고 하면 NPC 3~4명이 사람 근처로 모여, NPC 한 명이 앞장서서 끌고 돔(맨 뒤는 사람이 붙을 수 있게 비워 둠) */
  const c=[...npcs.values()].filter(n=>players[n.id]&&!n.cmd);
  if(c.length<2)return false;
  const up=players[uid].pos;c.sort((a,b)=>((a.zone==='roller'?0:1000)+Math.hypot(players[a.id].pos[0]-up[0],players[a.id].pos[2]-up[2]))-((b.zone==='roller'?0:1000)+Math.hypot(players[b.id].pos[0]-up[0],players[b.id].pos[2]-up[2])));
  const mem=c.slice(0,Math.min(c.length,3+Math.floor(Math.random()*2))),ids=mem.map(n=>n.id),now=Date.now();
  const L2=SP('roller'),ov=idxOf('roller','oval');
  const near=ov.reduce((b,i)=>Math.hypot(L2[i][0]-up[0],L2[i][1]-up[2])<Math.hypot(L2[b][0]-up[0],L2[b][1]-up[2])?i:b,ov[0]);
  train={ids,summon:uid,phase:'gather',gatherAt:near,gatherEnd:now+rnd(9e3,13e3),until:now+rnd(80e3,120e3)};
  mem.forEach((n,i)=>{if(n.seat)standUp(n);n.plan=[];n.train={front:i?ids[i-1]:null};n.act='skate';
   n.cur={t:'trainwait',until:now+300+i*rnd(500,1000),gather:true};});
  const say=mem[0];setTimeout(()=>{if(train&&train.summon===uid&&npcs.has(say.id))emitSay(say,pick(['ㄱㄱ','칙칙폭폭 ㅋㅋ','좋아요 기차놀이 ㄱㄱ','제가 앞에서 끌게요 ㅋㅋ']));},rnd(900,1800)).unref?.();
  if(mem[2]&&Math.random()<0.6)setTimeout(()=>{if(train&&train.summon===uid&&npcs.has(mem[2].id))emitSay(mem[2],pick(['저도 낄게요','ㄱㄱㄱ','뒤에 붙어도 돼요 ㅋㅋ']));},rnd(2500,4000)).unref?.();
  return true;}
 function leadLoop(lead){ /* 대장이 롤라장 트랙을 계속 돌도록 계획 */
  if(!lead||lead.zone!=='roller')return;const L=SP('roller'),ov=idxOf('roller','oval'),lp=players[lead.id];if(!lp)return;
  const left=lead.plan.filter(a=>a.t==='walk').length+(lead.cur&&lead.cur.t==='walk'?1:0);if(left>ov.length)return;
  const dir=lead.trainDir||(lead.trainDir=Math.random()<.5?1:-1);
  const st=ov.includes(lead.spot)?lead.spot:ov.reduce((b,i)=>Math.hypot(L[i][0]-lp.pos[0],L[i][1]-lp.pos[2])<Math.hypot(L[b][0]-lp.pos[0],L[b][1]-lp.pos[2])?i:b,ov[0]);
  const k0=ov.indexOf(st);if(lead.spot!==st)lead.plan.push({t:'walk',to:[L[st][0],L[st][1]],spot:st,speed:SKATE});
  for(let q=1;q<=ov.length*4;q++){const i=ov[((k0+dir*q)%ov.length+ov.length)%ov.length];lead.plan.push({t:'walk',to:[L[i][0],L[i][1]],spot:i,speed:SKATE});}}
 function behindOf(hp,np,rot,maxD){const dx=hp[0]-np[0],dz=hp[2]-np[2],d=Math.hypot(dx,dz);if(d<.4||d>maxD)return false;return (dx*Math.sin(rot)+dz*Math.cos(rot))/d<-.25;}
 function humanFollow(){ /* 사람이 NPC 뒤에 붙어 따라오면: 그 NPC(대장)가 계속 돌고, 다른 NPC 가 사람 뒤로 붙음 */
  if(!S.enabled||!getRollerOpen())return null;const now=Date.now();
  const humans=realIds().map(id=>Object.assign(Object.create(players[id]),{cid:id})).filter(h=>h&&!h.gone&&h.pos&&h.rollerSkates&&zoneAt(h.pos[0],h.pos[2])==='roller');
  if(train&&train.phase==='gather')return null;
  for(const h of humans){
   let lead=null;
   if(train){const mem=train.ids.map(id=>npcs.get(id)).filter(Boolean);lead=mem.find(n=>players[n.id]&&behindOf(h.pos,players[n.id].pos,players[n.id].rot||0,3.6))||null;if(lead)lead=npcs.get(train.ids[0]);}
   if(!lead&&!train){const c=[...npcs.values()].filter(n=>players[n.id]&&n.zone==='roller'&&players[n.id].rollerSkates&&!n.seat&&!n.cmd&&!n.ready&&behindOf(h.pos,players[n.id].pos,players[n.id].rot||0,3.2));
    c.sort((a,b)=>Math.hypot(players[a.id].pos[0]-h.pos[0],players[a.id].pos[2]-h.pos[2])-Math.hypot(players[b.id].pos[0]-h.pos[0],players[b.id].pos[2]-h.pos[2]));
    if(c.length){lead=c[0];train={ids:[lead.id],until:now+60e3};lead.train={front:null};lead.plan=lead.plan.filter(a=>a.t!=='sit');if(lead.cur&&['wait','turn','sit','seated'].includes(lead.cur.t))lead.cur=null;}}
   if(!lead)continue;
   train.follower=h.cid||h.id;train.followSeen=now;train.until=Math.max(train.until,now+30e3);
   leadLoop(lead);
   train.tail=train.tail||[];
   train.tail=train.tail.filter(id=>npcs.has(id)&&players[id]);
   if(train.tail.length<2&&Math.random()<.5){const c=[...npcs.values()].filter(n=>players[n.id]&&!train.ids.includes(n.id)&&!train.tail.includes(n.id)&&!n.cmd&&!n.with&&!n.seat&&(n.zone==='roller'||n.zone==='pocha'));
    if(c.length){const n=pick(c);train.tail.push(n.id);n.plan=[];n.cur={t:'conga'};n.train={front:train.tail.length>1?train.tail[train.tail.length-2]:train.follower};}}
   train.tail.forEach((id,i)=>{const n=npcs.get(id);n.train={front:i?train.tail[i-1]:train.follower};if(!n.cur||n.cur.t!=='conga'){if(!(n.cur&&n.cur.t==='trainwait'))n.cur={t:'conga'};}});
   return h;}
  if(train&&train.follower&&now-(train.followSeen||0)>8000){for(const id of train.tail||[]){const n=npcs.get(id);if(n){n.train=null;if(n.cur&&n.cur.t==='conga')n.cur=null;n.plan=[];}}train.tail=[];train.follower=null;if(train.ids.length<2)endTrain();}
  return null;}
 function trainTick(now){
  humanFollow();
  if(train){const ids=train.ids.filter(id=>npcs.has(id)&&players[id]&&npcs.get(id).zone==='roller'&&!npcs.get(id).cmd);
   if(train.phase==='gather'&&now>=train.gatherEnd){ /* 모였으면 NPC 대장이 끌고 출발 */
    train.phase='run';const L3=SP('roller'),ov3=idxOf('roller','oval'),lead=npcs.get(train.ids[0]);
    if(lead){const lp=players[lead.id];const dir=Math.random()<.5?1:-1;const st=ov3.includes(lead.spot)?lead.spot:train.gatherAt;const k0=ov3.indexOf(st);
     lead.plan=[];lead.cur=null;lead.act='skate';
     for(let q=1;q<=ov3.length*8;q++){const ii=ov3[((k0+dir*q)%ov3.length+ov3.length)%ov3.length];lead.plan.push({t:'walk',to:[L3[ii][0],L3[ii][1]],spot:ii,speed:SKATE});}}
    for(const id of train.ids.slice(1)){const n=npcs.get(id);if(n){n.plan=[];n.cur={t:'conga'};}}
   }
   if(now>=train.until||!ids.length||(!train.human&&(ids.length<2||ids[0]!==train.ids[0]))){endTrain();return;}
   if(ids.length!==train.ids.length){for(const id of train.ids)if(!ids.includes(id)){const n=npcs.get(id);if(n)n.train=null;}train.ids=ids;ids.forEach((id,i)=>{npcs.get(id).train={front:i?ids[i-1]:null};});}
   return;}
  if(now<trainNext||!S.enabled||!getRollerOpen())return;
  const c=[...npcs.values()].filter(n=>players[n.id]&&n.zone==='roller'&&players[n.id].rollerSkates&&!n.seat&&!n.cmd&&!n.with&&!(n.cur&&['sit','seated','zone','skates'].includes(n.cur.t)));
  if(c.length<2){trainNext=now+30e3;return;}
  if(Math.random()>0.5){trainNext=now+rnd(30e3,60e3);return;}
  const k=Math.min(c.length,2+Math.floor(Math.random()*3));c.sort(()=>Math.random()-.5);const mem=c.slice(0,k);
  const ids=mem.map(n=>n.id);train={ids,until:now+rnd(+env.NPC_TRAIN_MS||50e3,(+env.NPC_TRAIN_MS||80e3))};
  const L=SP('roller'),ov=idxOf('roller','oval'),lead=mem[0],lp=players[lead.id];
  const start=ov.reduce((b,i)=>Math.hypot(L[i][0]-lp.pos[0],L[i][1]-lp.pos[2])<Math.hypot(L[b][0]-lp.pos[0],L[b][1]-lp.pos[2])?i:b,ov[0]);
  const dir=Math.random()<.5?1:-1,k0=ov.indexOf(start);
  lead.plan=[];lead.cur=null;lead.act='skate';lead.train={front:null};
  if(start!==lead.spot)lead.plan.push({t:'walk',to:[L[start][0],L[start][1]],spot:start,speed:SKATE});
  for(let q=1;q<=ov.length*8;q++){const i=ov[((k0+dir*q)%ov.length+ov.length)%ov.length];lead.plan.push({t:'walk',to:[L[i][0],L[i][1]],spot:i,speed:SKATE});}
  mem.forEach((n,i)=>{if(!i)return;if(n.seat)standUp(n);n.plan=[];n.cur={t:'trainwait',until:now+i*rnd(900,1500)};n.train={front:ids[i-1]};n.act='skate';});
  if(Math.random()<0.7)emitSay(lead,pick(['기차놀이 할 사람 뒤에 붙어요 ㅋㅋ','기차놀이 ㄱㄱ 따라와요','뒤에 붙어서 같이 돌아요 ㅋㅋ']));
 }
 // ---- 기차 선두의 화려한 무빙: S자 웨이브 · 8자 · 360도 스핀 · 급커브, 8~15초마다 바꿈 ----
 function clampRink(x,z){return [Math.min(17.6,Math.max(2.4,x)),Math.min(48.2,Math.max(33.6,z))];}
 function showTarget(lead,p,now){
  const S2=lead.show||(lead.show={pat:null,t0:0,ph:Math.random()*6.28,dir:Math.random()<.5?1:-1,spin:0,last:now});
  if(!S2.pat||now>=S2.until){const pats=['weave','fig8','swoop','weave','spin'];let np=pick(pats);if(np===S2.pat)np=pick(pats.filter(x=>x!==np));S2.pat=np;S2.t0=now;S2.until=now+rnd(8000,15000);S2.spin=0;S2.lap=(now/1000)%100;}
  S2.pt=(S2.pt||0)+(S2.lastPt?Math.min(0.5,(now-S2.lastPt)/1000):0)*(lead.spdMul||1);S2.lastPt=now; /* 경로 진행은 현재 속도 배율만큼 */
  const t=S2.pt, cx=10, cz=41;
  if(S2.pat==='spin'){
   if(!S2.spinStart){S2.spinStart=now;S2.sx=p.pos[0];S2.sz=p.pos[2];}
   const k=(now-S2.spinStart)/1400;
   if(k<1){p.rot=(p.rot||0)+S2.dir*Math.PI*2*(STEP_MS/1400);const a=k*Math.PI*2;const q=clampRink(S2.sx+Math.cos(a)*.9*S2.dir,S2.sz+Math.sin(a)*.9);return {spin:true,to:q};}
   S2.spinStart=0;S2.pat='weave';S2.t0=now;S2.until=now+rnd(8000,12000);}
  let x,z;
  if(S2.pat==='fig8'){const a=S2.ph+S2.dir*t*0.75;x=cx+6.2*Math.sin(a);z=cz+4.6*Math.sin(2*a);}
  else if(S2.pat==='swoop'){const a=S2.ph+S2.dir*t*1.05;const rr=1+0.42*Math.sin(a*3);x=cx+6.0*Math.cos(a)*rr;z=cz+5.2*Math.sin(a)*rr;}
  else {const a=S2.ph+S2.dir*t*0.8;const w=Math.sin(a*4)*1.5;x=cx+(6.0+w)*Math.cos(a);z=cz+(5.0+w)*Math.sin(a);}
  const q=clampRink(x,z);const ah=aheadPoint(S2,t,cx,cz);return {to:ah||q};}
 function aheadPoint(S2,t,cx,cz){const tt=t+0.9;let x,z;if(S2.pat==='fig8'){const a=S2.ph+S2.dir*tt*0.75;x=cx+6.2*Math.sin(a);z=cz+4.6*Math.sin(2*a);}else if(S2.pat==='swoop'){const a=S2.ph+S2.dir*tt*1.05;const rr=1+0.42*Math.sin(a*3);x=cx+6.0*Math.cos(a)*rr;z=cz+5.2*Math.sin(a)*rr;}else{const a=S2.ph+S2.dir*tt*0.8;const w=Math.sin(a*4)*1.5;x=cx+(6.0+w)*Math.cos(a);z=cz+(5.0+w)*Math.sin(a);}return clampRink(x,z);}
 function driveShow(n,p,now){
  const g=showTarget(n,p,now);if(!g)return;
  const dx=g.to[0]-p.pos[0],dz=g.to[1]-p.pos[2],d=Math.hypot(dx,dz);
  const V=n.show||(n.show={}); /* 빠르게(1.8배) ↔ 보통(1배) 을 3~7초마다 번갈아, 부드럽게 바꿈 */
  if(!V.phUntil||now>=V.phUntil){V.fast=!V.fast;V.phUntil=now+rnd(3000,7000);}
  const goal=V.fast?1.8:1;n.spdMul=V.mul==null?1:V.mul+(goal-V.mul)*Math.min(1,STEP_MS/900);V.mul=V.mul==null?1:V.mul+(goal-V.mul)*Math.min(1,STEP_MS/900);
  const sp=SKATE*SPD*V.mul, st=sp*STEP_MS/1000;
  if(d>0.05){const k=Math.min(1,st/d);p.pos=[Math.round((p.pos[0]+dx*k)*100)/100,0,Math.round((p.pos[2]+dz*k)*100)/100];if(!g.spin)p.rot=Math.atan2(dx,dz);}
  setMotion(n,'skate');p.seen=now;dirty.add(n.id);
  if(train){const tr=train.trail||(train.trail=[]);const l=tr[tr.length-1];if(!l||Math.hypot(l[0]-p.pos[0],l[1]-p.pos[2])>0.1){tr.push([p.pos[0],p.pos[2]]);if(tr.length>600)tr.shift();}}}
 function trailPoint(tr,dist){ /* 경로 끝에서 dist 만큼 뒤로 간 지점 */
  if(!tr||!tr.length)return null;let acc=0;
  for(let i=tr.length-1;i>0;i--){const a=tr[i],b=tr[i-1];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);
   if(acc+d>=dist){const k=d?(dist-acc)/d:0;return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];}acc+=d;}
  return tr[0];}
 function recordTrails(){ /* 기차 대원과 사람(가운데 낀 사람)의 지나온 길 기록 */
  if(!train)return;
  const rec=(key,pos)=>{const m=train.trails||(train.trails={});const tr=m[key]||(m[key]=[]);const l=tr[tr.length-1];if(!l||Math.hypot(l[0]-pos[0],l[1]-pos[2])>0.1){tr.push([pos[0],pos[2]]);if(tr.length>600)tr.shift();}};
  for(const id of train.ids){const p=players[id];if(p&&p.pos)rec(id,p.pos);}
  if(train.follower&&players[train.follower]&&players[train.follower].pos)rec(train.follower,players[train.follower].pos);}
 // ---------- 매 200ms: 걷거나 타는 NPC 만 위치 갱신 (기존 'm' 묶음 방송 재사용) ----------
 function ensureLoop(){if(moveT||!npcs.size)return;moveT=setInterval(step,STEP_MS);moveT.unref?.();}
 function step(){if(!npcs.size){clearInterval(moveT);moveT=null;return;}const now=Date.now();recordTrails();
  for(const n of npcs.values()){const p=players[n.id];if(!p)continue;
   if(!Array.isArray(p.pos)||p.pos.length!==3||!p.pos.every(Number.isFinite)){p.pos=n.lastGood?n.lastGood.slice():[0,0,6];n.cur=null;dirty.add(n.id);}else n.lastGood=p.pos; /* 좌표가 NaN 이 되면 접속자 화면이 통째로 비므로 마지막 정상 위치로 */
   if(n.dropAt&&now>=n.dropAt){n.dropAt=0;dropCarry(n);}
   if(train&&n.train&&now>=train.until&&!train.follower){endTrain();}
   if(n.ready){if(readyTick(n,p,now))continue;}
   if(train&&train.ids[0]===n.id&&train.phase!=='gather'&&n.zone==='roller'&&players[n.id].rollerSkates&&!n.cmd){if(!n.cur||n.cur.t!=='show'){n.cur={t:'show'};n.plan=[];}driveShow(n,p,now);continue;}
   if(!n.cur)n.cur=n.plan.shift()||null;
   if(!n.cur){choose(n,now);continue;}
   const a=n.cur;
   if(a.t==='walk'){const sp=(a.speed||(p.rollerSkates?SKATE:WALK))*SPD,dx=a.to[0]-p.pos[0],dz=a.to[1]-p.pos[2],d=Math.hypot(dx,dz),s=sp*STEP_MS/1000;
    if(!Number.isFinite(d)||!Number.isFinite(s)){n.cur=null;continue;}
    if(p.rollerSkates)setMotion(n,'skate');if(p.dance){p.dance=0;}
    if(d<=s){p.pos=[a.to[0],0,a.to[1]];n.spot=a.spot;n.cur=null;if(p.rollerSkates&&!(n.plan[0]&&n.plan[0].t==='walk'))setMotion(n,'idle');}
    else{p.pos=[Math.round((p.pos[0]+dx/d*s)*100)/100,0,Math.round((p.pos[2]+dz/d*s)*100)/100];p.rot=Math.atan2(dx,dz);}
    p.seen=now;dirty.add(n.id);continue;}
   if(a.t==='trainwait'){if(now<a.until)continue;
    if(a.gather&&train&&train.phase==='gather'){n.cur=null;const gi=train.gatherAt;
     if(n.zone!=='roller'){if(n.zone==='club')leaveZone(n,'pocha');else leaveZone(n,'roller');n.plan.push({t:'trainwait',until:0,gather:true});}else if(!p.rollerSkates){fixGear(n);n.plan.push({t:'trainwait',until:0,gather:true});}else{if(n.spot!==gi)walkTo(n,'roller',gi,{speed:SKATE});n.plan.push({t:'gatherhold'});}
     continue;}
    n.cur={t:'conga'};continue;}
   if(a.t==='readyhold'){if(!n.ready)n.cur=null;continue;}
   if(a.t==='gozone'){n.cur=null;if(n.zone!==a.to){if(n.zone==='pocha')leaveZone(n,a.to);else if(n.zone==='club')leaveZone(n,'pocha');else leaveZone(n,'pocha');}continue;}
   if(a.t==='dancego'){n.cur=null;const u=players[a.uid];
    if(n.zone==='roller'){leaveZone(n,'pocha');n.plan.push({...a});continue;}
    if(n.zone!=='club'){if(!leaveZone(n,'club')){n.cmd=null;}else n.plan.push({...a});continue;}
    const dd=idxOf('club','d');const inD=u&&u.pos&&zoneAt(u.pos[0],u.pos[2])==='club'&&dd.some(i=>{const L=SP('club');return Math.hypot(L[i][0]-u.pos[0],L[i][1]-u.pos[2])<3.5;});
    if(u&&u.pos&&!inD&&now<a.until&&zoneAt(u.pos[0],u.pos[2])==='club'){const s0=nearestSpot('club',u.pos[0],u.pos[2],2.2);if(s0&&Math.hypot(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2])>3){walkTo(n,'club',s0.i);n.plan.push({...a});return;}n.plan.push({t:'wait',ms:1500},{...a});return;}
    const d=pick(dd);walkTo(n,'club',d);n.plan.push({t:'dance',ms:rnd(25000,45000)*TS});continue;}
   if(a.t==='gatherhold'){if(!train||train.phase!=='gather')n.cur=null;continue;}
   if(a.t==='conga'){const f=n.train&&players[n.train.front];
    if(!train||!n.train||!f||!f.pos){n.cur=null;n.train=null;continue;}
    if(n.zone!=='roller'||!p.rollerSkates){n.cur=null;if(n.zone!=='roller'){if(n.zone==='club'){leaveZone(n,'pocha');}else if(!leaveZone(n,'roller')){n.train=null;}}else fixGear(n);n.plan.push({t:'conga'});return;}
    let tx=f.pos[0],tz=f.pos[2];
    if(train&&train.trails&&train.trails[n.train.front]){const tp=trailPoint(train.trails[n.train.front],1.6);if(tp&&Math.hypot(f.pos[0]-p.pos[0],f.pos[2]-p.pos[2])<6){tx=tp[0];tz=tp[1];}}
    const dx=tx-p.pos[0],dz=tz-p.pos[2],d=Math.hypot(dx,dz),gap=0.25;
    const fdx=f.pos[0]-p.pos[0],fdz=f.pos[2]-p.pos[2];
    if(Math.hypot(fdx,fdz)>1.3&&d>gap){const sp=SKATE*SPD*2.3*(Math.hypot(fdx,fdz)>4?1.25:1),st=Math.min(d-gap,sp*STEP_MS/1000);
     p.pos=[Math.round((p.pos[0]+dx/d*st)*100)/100,0,Math.round((p.pos[2]+dz/d*st)*100)/100];p.rot=Math.atan2(dx,dz);setMotion(n,'skate');p.seen=now;dirty.add(n.id);}
    continue;
    const gap0=1.6;
    if(d>gap){const sp=SKATE*SPD*(d>3.5?1.35:1.08),st=Math.min(d-gap,sp*STEP_MS/1000);
     p.pos=[Math.round((p.pos[0]+dx/d*st)*100)/100,0,Math.round((p.pos[2]+dz/d*st)*100)/100];p.rot=Math.atan2(dx,dz);setMotion(n,'skate');p.seen=now;dirty.add(n.id);}
    continue;}
   if(a.t==='route'){n.cur=null;const before=n.plan;n.plan=[];walkTo(n,a.zone,a.to,{speed:p.rollerSkates?SKATE:WALK});n.plan.push(...before);continue;}
   if(a.t==='wait'){if(!a.end)a.end=now+a.ms*TS;if(now>=a.end)n.cur=null;continue;}
   if(a.t==='turn'){p.rot=rnd(-Math.PI,Math.PI);dirty.add(n.id);n.cur=null;continue;}
   if(a.t==='dance'){if(!a.end){a.end=now+a.ms;n.act='dance';p.dance=1+Math.floor(Math.random()*3);dirty.add(n.id);}
    if(now>=a.end||!getMusicPlaying()){p.dance=0;n.act='idle';dirty.add(n.id);n.cur=null;}continue;}
   if(a.t==='approach'){n.cur=null;approach(n,a);continue;}
   if(a.t==='near'){n.cur=null;const u=players[a.uid];if(u&&u.pos){const dx=u.pos[0]-p.pos[0],dz=u.pos[2]-p.pos[2],d=Math.hypot(dx,dz);if(d>a.dist+.3){const k=(d-a.dist)/d;n.plan.unshift({t:'walk',to:[Math.round((p.pos[0]+dx*k)*100)/100,Math.round((p.pos[2]+dz*k)*100)/100],spot:a.spot});}}continue;}
   if(a.t==='follow'){followTick(n,a,now);continue;}
   if(a.t==='fetch'){n.cur=null;fetchStep(n,a);continue;}
   if(a.t==='carry'){n.cur=null;p.carry=a.kind;io.emit('carry',{id:n.id,kind:a.kind});dirty.add(n.id);continue;}
   if(a.t==='deliver'){n.cur=null;deliver(n,a,now);continue;}
   if(a.t==='hang'){hang(n,a,now);if(a.done)n.cur=null;continue;}
   if(a.t==='sit'){n.cur=null;if(!sitDown(n,a.seat)){n.plan=[];}continue;}
   if(a.t==='seated'){seatedTick(n,a,now);if(a.done)n.cur=null;continue;}
   if(a.t==='zone'){n.cur=null;n.zone=a.zone;n.spot=a.spot;n.zoneT=now;const sp=SP(a.zone)[a.spot];n.plan.unshift({t:'walk',to:[sp[0],sp[1]],spot:a.spot});continue;}
   if(a.t==='skates'){n.cur=null;p.rollerSkates=!!a.on;p.rollerMotion='idle';p.dance=0;io.emit('player',pubOf(n.id));continue;}
   n.cur=null;}}
 // ---------- 명령 수행: 이리와 · 따라와 · 갖고와 · 앉아 · 춤춰 · 그만 (서버가 위치를 직접 움직임) ----------
 const FOLLOW_MS=()=>+env.NPC_FOLLOW_MS||150000;
 function dropCarry(n){const p=players[n.id];if(p&&p.carry){p.carry=null;io.emit('carry',{id:n.id,kind:null});dirty.add(n.id);}}
 function nearestSpot(zone,x,z,minD=0){const L=SP(zone);let b=null;for(let i=0;i<L.length;i++){if(['door','rdoor','gear'].includes(L[i][2]))continue;const d=Math.hypot(L[i][0]-x,L[i][1]-z);if(d<minD)continue;if(!b||d<b.d)b={i,d};}return b;}
 function followTick(n,a,now){const u=players[a.uid],p=players[n.id];
  const end=()=>{n.cur=null;n.cmd=null;n.with=null;};
  if(!u||u.gone||!u.pos||now>=a.until||!n.cmd||n.cmd.t!=='follow'){end();return;}
  if(a.next&&now<a.next)return;a.next=now+800;
  const uz=zoneAt(u.pos[0],u.pos[2]);if(!uz)return; // 극장·오락실 쪽으로 가면 따라가지 않고 그 자리에서 기다림
  if(n.seat){standUp(n);return;}
  if(uz!==n.zone){const hop=n.zone!=='pocha'?'pocha':uz;n.cur=null;if(!open(hop)||!open(uz)||!leaveZone(n,hop)){n.plan.push({...a,next:now+3000});return;}n.plan.push({...a,next:0});return;}
  const d=Math.hypot(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2]);
  if(d<=4.2){if(Math.random()<.08)face(n,u);return;}
  const s0=nearestSpot(n.zone,u.pos[0],u.pos[2],2.2)||nearestSpot(n.zone,u.pos[0],u.pos[2]);if(!s0)return;
  n.cur=null;n.plan=[];if(s0.i!==n.spot)walkTo(n,n.zone,s0.i);
  n.plan.push({t:'near',uid:a.uid,dist:2.6,spot:s0.i},{...a,next:now+400});}
 function fetchStep(n,a){const p=players[n.id],u=players[a.uid];
  if(!u||u.gone||!u.pos){n.cmd=null;n.with=null;return;}
  if(n.seat){standUp(n);n.plan.unshift({...a});return;}
  if(n.zone!=='pocha'){if((a.tries||0)>2||!leaveZone(n,'pocha')){n.cmd=null;n.with=null;return;}n.plan.push({...a,tries:(a.tries||0)+1});return;}
  const src=CMD_PICK[a.kind]||CMD_PICK.beer,s0=nearestSpot('pocha',src[0],src[1]);if(!s0){n.cmd=null;n.with=null;return;}
  if(s0.i!==n.spot&&!walkTo(n,'pocha',s0.i)){n.cmd=null;n.with=null;return;}
  n.plan.push({t:'walk',to:[src[0],src[1]],spot:s0.i},{t:'wait',ms:1800},{t:'carry',kind:a.kind},{t:'approach',uid:a.uid,tries:0,close:true,deliver:{kind:a.kind,label:a.label}});}
 function deliver(n,a,now){const u=players[a.uid],p=players[n.id];if(!u||u.gone||!u.pos){dropCarry(n);n.cmd=null;n.with=null;return;}
  const d=Math.hypot(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2]);
  if(d>4.5&&(a.rd||0)<3){n.plan.unshift({t:'approach',uid:a.uid,tries:0,close:true,deliver:{kind:a.kind,label:a.label},rd:(a.rd||0)+1});return;}
  face(n,u);const st=(toneMemo.get(a.uid)||{}).tone||'formal';emitSay(n,builtin.command({kind:'deliver',persona:n.persona,style:st,item:a.label}),a.uid);
  n.dropAt=now+(+env.NPC_DROP_MS||15000);}
 // 부탁을 들어줄 수 있는지 판단 (무리한 부탁은 가볍게 거절)
 // ---------- 닉네임 불러 「기차놀이 하자」: 롤라장 가서 기다림 → 사람이 앞에서 끌면 뒤에 붙고, 사람이 뒤에 붙으면 「출발」에 출발 ----------
 const TRAIN_WAIT_MS=()=>+env.NPC_TRAIN_WAIT_MS||60000;
 function goRoller(n){if(n.zone==='roller')return true;if(n.zone==='club'){if(!leaveZone(n,'pocha'))return false;n.plan.push({t:'gozone',to:'roller'});return true;}return leaveZone(n,'roller');}
 function startTrainReady(n,uid){const now=Date.now();
  if(train&&(train.ids.includes(n.id)||(train.tail||[]).includes(n.id))){if(train.ids.length<=1||train.ids[0]===n.id)endTrain();else{train.ids=train.ids.filter(x=>x!==n.id);train.tail=(train.tail||[]).filter(x=>x!==n.id);n.train=null;}}
  if(n.seat)standUp(n);n.cmd={t:'train',uid};n.with=null;n.train=null;n.plan=[];n.cur=null;
  n.ready={uid,phase:'go',until:now+TRAIN_WAIT_MS(),trail:[],tries:0,t0:now};return true;}
 function readySay(n,style,c,f){emitSay(n,pick(style==='casual'?c:f),n.ready&&n.ready.uid);}
 function endReady(n,say){const p=players[n.id];n.ready=null;n.cmd=null;n.train=null;if(n.cur&&['conga','readyhold'].includes(n.cur.t))n.cur=null;n.plan=[];
  if(say&&p){const st=(toneMemo.get(say)||{}).tone||'formal';emitSay(n,pick(st==='casual'?['오래 기다렸는데 안 오네 ㅋㅋ 난 좀 놀다 올게','기다리다 지쳤다 다음에 하자 ㅋㅋ']:['오래 기다렸는데 안 오시네요 ㅋㅋ 저는 좀 놀다 올게요','기다리다 지쳤어요 다음에 해요 ㅋㅋ']),say);}}
 function leadStart(n){const r=n.ready;r.phase='lead';n.train=null;leadLoop(n);n.cur=null;}
 function readyTick(n,p,now){const r=n.ready,u=players[r.uid];
  if(!u||u.gone||!u.pos||!getRollerOpen()){endReady(n);return true;}
  if(r.phase!=='lead'&&now>=r.until){endReady(n,r.uid);return true;}
  if(r.phase==='go'){
   if(n.zone!=='roller'){if((n.cur&&n.cur.t==='walk')||n.plan.length)return false;if((r.tries++)>4){endReady(n);return true;}goRoller(n);if(!n.plan.length&&n.zone!=='roller')return false;return false;}
   if(!p.rollerSkates){if(n.cur)return false;if(n.plan.length)return false;fixGear(n);return false;}
   if(n.cur&&n.cur.t==='walk')return false;
   if(!r.near){r.near=1;n.plan=[];const hp=u.pos;if(zoneAt(hp[0],hp[2])==='roller'){const s0=nearestSpot('roller',hp[0],hp[2]);if(s0&&s0.i!==n.spot)walkTo(n,'roller',s0.i,{speed:SKATE});}n.plan.push({t:'readyhold'});return false;}
   if(n.plan.length)return false;
   r.phase='wait';n.cur={t:'readyhold'};setMotion(n,'idle');return true;}
  const hu=u.rollerSkates&&zoneAt(u.pos[0],u.pos[2])==='roller';
  if(r.phase==='wait'){
   if(n.cur&&n.cur.t==='walk')return false;
   if(hu&&behindOf(u.pos,p.pos,p.rot||0,2.6)){r.phase='behind';r.until=now+TRAIN_WAIT_MS();n.cur={t:'readyhold'};const st=(toneMemo.get(r.uid)||{}).tone||'formal';emitSay(n,pick(st==='casual'?['뒤에 붙었네 출발이라고 하면 갈게','준비되면 출발 ㄱㄱ']:['뒤에 붙으셨네요 출발이라고 하면 갈게요','준비되면 출발하세요 ㅋㅋ']),r.uid);return true;}
   if(hu&&Math.hypot(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2])<9&&!behindOf(u.pos,p.pos,p.rot||0,3.6)){ /* 사람이 앞에서 끌고 있으면 뒤에 붙음 */
    r.phase='follow';r.trail=[];n.cur={t:'readyhold'};return true;}
   n.cur={t:'readyhold'};if(n.plan.length&&n.plan[0].t!=='readyhold'){}
   return true;}
  if(r.phase==='behind'){n.cur={t:'readyhold'};if(!(hu&&behindOf(u.pos,p.pos,p.rot||0,3.2))){r.phase='wait';}return true;}
  if(r.phase==='follow'){
   if(!hu||Math.hypot(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2])>14){r.phase='wait';n.cur={t:'readyhold'};return true;}
   r.until=Math.max(r.until,now+20000);
   const tr=r.trail,l=tr[tr.length-1];if(!l||Math.hypot(l[0]-u.pos[0],l[1]-u.pos[2])>0.1){tr.push([u.pos[0],u.pos[2]]);if(tr.length>400)tr.shift();}
   let tx=u.pos[0],tz=u.pos[2];const tp=trailPoint(tr,1.5);if(tp){tx=tp[0];tz=tp[1];}
   const dx=tx-p.pos[0],dz=tz-p.pos[2],d=Math.hypot(dx,dz),fd=Math.hypot(u.pos[0]-p.pos[0],u.pos[2]-p.pos[2]);
   if(fd>1.3&&d>0.25){const sp=SKATE*SPD*2.3,st=Math.min(d-0.25,sp*STEP_MS/1000);p.pos=[Math.round((p.pos[0]+dx/d*st)*100)/100,0,Math.round((p.pos[2]+dz/d*st)*100)/100];p.rot=Math.atan2(dx,dz);setMotion(n,'skate');p.seen=now;dirty.add(n.id);}
   n.cur={t:'readyhold'};return true;}
  if(r.phase==='lead'){
   if(now>=r.until+90000){endReady(n);return true;}
   if(n.zone!=='roller'||!p.rollerSkates){endReady(n);return true;}
   if(!n.cur||n.cur.t!=='show'){n.cur={t:'show'};n.plan=[];}driveShow(n,p,now);return true;}
  return true;}
 function judgeCommand(n,uid,pc,recheck=false){const u=players[uid];const uz=u&&u.pos?zoneAt(u.pos[0],u.pos[2]):null;const ci={cmd:pc.cmd,item:pc.item,accept:true};
  if(pc.cmd==='stop')return ci;
  if(pc.cmd==='noplace'){ci.accept=false;ci.why='noplace';return ci;}
  if(transit(n)){ci.accept=false;return ci;}
  if(pc.cmd==='come'||pc.cmd==='follow'||pc.cmd==='fetch'){if(!uz||!open(uz)){ci.accept=false;return ci;}}
  if(pc.cmd==='fetch'&&!open('pocha')){ci.accept=false;}
  if(pc.cmd==='sit'){if(n.seat||!freeSeats(n.zone).length)ci.accept=false;}
  if(pc.cmd==='dance'){if(!getClubOpen())ci.accept=false;}
  if(pc.cmd==='train'){if(!getRollerOpen())ci.accept=false;}
  if(!recheck&&ci.accept&&pc.cmd!=='stop'&&Math.random()>=(+env.NPC_CMD_ACCEPT_P||0.88)){ci.accept=false;ci.why='playful';} /* 닉네임 불러 시킨 일은 대부분(약 88%) 들어주고, 가끔 장난스럽게 거절 */
  return ci;}
 function startCommand(n,uid,ci){const u=players[uid],p=players[n.id];if(!u||!p||!u.pos)return false;const now=Date.now();
  if(ci.cmd==='stop'){n.cmd=null;n.with=null;n.target=null;n.plan=[];if(n.cur&&n.cur.t!=='walk')n.cur=null;p.dance=0;if(p.rollerSkates)setMotion(n,'idle');dropCarry(n);n.dropAt=0;return true;}
  n.ready=null;  n.target=null;n.plan=[];if(n.cur&&n.cur.t!=='walk')n.cur=null;p.dance=0;dropCarry(n);n.dropAt=0;
  if(ci.cmd==='come'){n.cmd={t:'come',uid};n.with=uid;n.plan=[{t:'approach',uid,tries:0,close:true}];return true;}
  if(ci.cmd==='follow'){n.cmd={t:'follow',uid};n.with=uid;n.plan=[{t:'follow',uid,until:now+FOLLOW_MS(),next:0}];return true;}
  if(ci.cmd==='fetch'){n.cmd={t:'fetch',uid};n.with=uid;n.plan=[{t:'fetch',uid,kind:ci.item.kind,label:ci.item.label,tries:0}];return true;}
  if(ci.cmd==='sit'){n.cmd={t:'sit',uid};if(!planSit(n,rnd(40000,80000)*TS)){n.cmd=null;return false;}return true;}
  if(ci.cmd==='train'){return startTrainReady(n,uid);}
  if(ci.cmd==='dance'){n.cmd={t:'dance',uid};if(n.seat)standUp(n);if(n.zone==='roller')leaveZone(n,'pocha');if(n.zone!=='club'&&n.zone!=='roller'){if(n.zone==='pocha')leaveZone(n,'club');}n.plan.push({t:'dancego',uid,until:now+45000});n.plan.push({t:'dance',ms:rnd(25000,45000)*TS});return true;}
  return false;}
 // ---------- 대화: 사람 채팅에만 반응 (NPC 가 한 말은 onChat 으로 절대 들어오지 않음) ----------
 // 말한 사람과 같은 구역·가까이(11m 안)에 있는 NPC 만 대답 후보. 이름을 직접 부르면 멀어도 대답.
 const TOPIC_RE={song:/(노래|음악|가수|선곡|틀어|곡|브금|플리|노래방)/,drink:/(야식|안주|먹|배고|술|소주|맥주|포차|한잔|한 잔|닭발|라면|치킨|오징어|메뉴|맛)/,dance:/(춤|댄스|플로어|롤라|롤러|스케이트)/,time:/(날씨|피곤|퇴근|야근|주말|새벽|잠|졸)/,greet:/(안녕|하이|ㅎㅇ|반가)/};
 function topicsOf(t){t=String(t||'');return Object.keys(TOPIC_RE).filter(k=>TOPIC_RE[k].test(t));}
 const ROOM_RE=/(다들|모두|여러분|누구|아무나|여기|님들|사람들|혹시)/;
 const PERSONA_TOPIC={music:['song'],dancer:['dance'],pocha:['drink'],worker:['time'],night:['time'],social:['greet'],curious:[]};
 function topicScore(n,tp){let sc=0;const pt=PERSONA_TOPIC[n.persona]||[];for(const k of tp){if(pt.includes(k))sc+=2;if(n.lastText&&TOPIC_RE[k].test(n.lastText))sc+=3;if(k==='drink'&&n.zone==='pocha')sc+=1;if(k==='dance'&&(n.zone==='roller'||n.zone==='club'))sc+=1;}return sc;}
  function chooseNpc(text,uid,crowd){
  const all=[...npcs.values()].filter(n=>players[n.id]);if(!all.length)return null;
  const named=all.map(n=>({n,m:matchNick(text,players[n.id].nick)})).filter(x=>x.m).sort((a,b)=>(b.m.score-a.m.score)||(b.m.len-a.m.len)||(a.n.lastReply-b.n.lastReply));
  const strong=named.filter(x=>!x.m.weak);
  if(strong.length)return {n:strong[0].n,named:true}; // 풀닉네임·분명한 부분닉네임 호출은 멀어도 대답
  const me=players[uid],uz=me&&me.pos?zoneAt(me.pos[0],me.pos[2]):null;
  const dist=n=>me&&me.pos?Math.hypot(players[n.id].pos[0]-me.pos[0],players[n.id].pos[2]-me.pos[2]):0;
  {const wk=named.filter(x=>x.m.weak&&players[x.n.id]&&players[x.n.id].pos&&me&&me.pos&&dist(x.n)<=NEAR_M&&zoneAt(players[x.n.id].pos[0],players[x.n.id].pos[2])===uz);
   if(wk.length)return {n:wk[0].n,named:true};} // 일반 단어 같은 애매한 이름은 가까이 있는 NPC 만 알아들음
  {const mc=memo.get(uid);if(mc&&mc.npc&&Date.now()-mc.t<(+env.NPC_CONT_MS||25000)){const cn=npcs.get(mc.npc);if(cn&&players[cn.id]&&dist(cn)<=NEAR_M*1.5)return {n:cn,named:false,cont:true};}} // 방금 얘기하던 NPC 가 가까이 있으면 흐름 이어가기
  let list=all.filter(n=>uz&&zoneAt(players[n.id].pos[0],players[n.id].pos[2])===uz&&dist(n)<=NEAR_M);
  if(!list.length){ // 근처에 대답할 NPC 가 없을 때: 맥락이 맞으면 멀리 있는 NPC 한 명이 채팅으로만 대답
   const mc=memo.get(uid);if(mc&&mc.npc&&Date.now()-mc.t<(+env.NPC_FAR_CONT_MS||75000)){const cn=npcs.get(mc.npc);if(cn&&players[cn.id])return {n:cn,named:false,cont:true,far:true};} // (a) 멀어졌어도 최근 대화하던 NPC 와 이어가기
   const tp=topicsOf(text),tm=all.filter(n=>topicScore(n,tp)>0);
   if(tm.length){tm.sort((a,b)=>(topicScore(b,tp)-topicScore(a,tp))||(dist(a)-dist(b)));return {n:tm[0],named:false,far:true};} // (c) 그 NPC 가 말했거나 하고 있는 일과 관련된 얘기
   if(isQuestion(text)||ROOM_RE.test(text)||['greet','song','drink','where'].includes(detect(text))){const c=all.slice().sort((a,b)=>dist(a)-dist(b));return {n:c[0],named:false,far:true};} // (b) 모두에게 하는 질문·혼잣말
   return null;}
  const m=memo.get(uid);if(m&&m.npc&&list.some(n=>n.id===m.npc)&&Date.now()-m.t<120000&&Math.random()<.7)return {n:npcs.get(m.npc),named:false};
  list.sort((a,b)=>(a.lastReply-b.lastReply)||(dist(a)-dist(b)));return {n:list[0],named:false};}
 function shouldReply(text,uid,ch,crowd){
  if(ch.named||ch.cont)return true;
  const q=isQuestion(text);
  if(crowd){const now=Date.now();
   if(q){if(now-lastInterject<(+env.NPC_Q_CD_MS||8000))return false;return Math.random()<(env.NPC_Q_P!=null?+env.NPC_Q_P:.85);} // 질문은 사람이 둘이어도 모른척하지 않음
   if(now-lastInterject<(+env.NPC_CROWD_CD_MS||18000))return false;return Math.random()<(+env.NPC_CROWD_P||.27);} // 사람끼리 수다 중엔 적당히만 거듦
  return true; /* 사람이 혼자 말하면 근처 NPC 는 거의 항상 대답 (예전엔 최근 대화 뒤 85%/60% 확률이라 가끔 조용했음) */
  if(env.NPC_ALWAYS_REPLY)return true;const it=detect(text);
  if(q||['greet','bye','bot','question','song','thanks','where'].includes(it))return true;
  const m=memo.get(uid);if(!m)return true;
  if(Date.now()-m.t<90000)return Math.random()<.85;
  return Math.random()<.6;}
 function pickTalker(uid){const u=players[uid],uz=u&&u.pos?zoneAt(u.pos[0],u.pos[2]):null;const list=[...npcs.values()].filter(n=>players[n.id]);if(!list.length)return null;
  list.sort((a,b)=>((a.zone===uz?0:1e5)+a.lastReply)-((b.zone===uz?0:1e5)+b.lastReply));return list[0];}
 const saidRecent=[];
 const normLine=t=>String(t||'').replace(/[ ]+/g,'').replace(/[ㅋㅎㅠㅜ~.,!?]/g,'');
 function isRepeat(out){const a=normLine(out);if(a.length<4)return false;
  for(const prev of saidRecent){const b=normLine(prev);if(a===b)return true;
   if(a.length>=9&&b.length>=9&&a.slice(-7)===b.slice(-7))return true; /* 끝 5글자 비교는 '~괜찮네요' 같은 흔한 끝맺음까지 겹침으로 봐서 대답이 조용히 사라졌음 */}
  return false;}
function emitSay(n,out,uid,allowRepeat){const p=players[n.id];if(!p||!npcs.has(n.id))return false;out=qMark(cleanText(human(out).slice(0,200)));if(!out||crowdBad(out))return false;
  if(!allowRepeat&&isRepeat(out))return false; /* 「알려줘」처럼 다시 말해 달라는 후속 말은 같은 정보라도 내보냄 */saidRecent.push(out);if(saidRecent.length>20)saidRecent.shift();
  n.lastReply=lastSay=lastReplyAt=Date.now();n.lastText=out;const t=Date.now();if(chatHist){chatHist.push({nick:p.nick,text:out,t,to:uid&&players[uid]?players[uid].nick:''});if(chatHist.length>50)chatHist.shift();}
  io.emit('chat',{id:n.id,nick:p.nick,text:out,t});return true;}
 // 먼저 말 걸기: 입장 후 조용하면 한 번 인사, 한참 조용하면 가끔 혼잣말처럼 한마디 (사람에게만, NPC 끼리는 절대 아님)
 function chatDistance(a,b){
  const p=players[a.id]?.pos,q=players[b.id]?.pos;
  return p&&q&&a.zone===b.zone&&!transit(a)&&!transit(b)&&!a.cmd&&!b.cmd&&!a.train&&!b.train&&!a.with&&!b.with?
   Math.hypot(p[0]-q[0],p[2]-q[2]):Infinity;
 }
 function turnTo(a,b){if(!a.seat&&a.cur?.t!=='walk'&&!players[a.id].dance)face(a,players[b.id]);}
 function tryBanter(live,now){
  if(npcs.size<2||banterUnans>=2)return false;
  if(!banterDue){banterDue=now+rnd(banterRange[0],banterRange[1]);return false;}
  if(now<banterDue)return false;
  const base=Math.max(lastHumanChat,lastSay,...live.map(id=>(joinInfo.get(id)||{at:0}).at));if(now-base<Math.min(20000,banterRange[0]))return false;
  const list=[...npcs.values()].filter(n=>players[n.id]).sort((a,b)=>a.lastReply-b.lastReply);if(list.length<2)return false;
  const A=list.find(a=>list.some(b=>a!==b&&chatDistance(a,b)<=10));
  if(!A)return false;
  const peers=list.filter(b=>b!==A&&chatDistance(A,b)<=10);
  const fresh=peers.filter(b=>b.id!==A.lastPeer);
  const B0=pick(fresh.length?fresh:peers);const pr=ambPick(A.zone,kstHour(),cleanSong(getSong()),players[B0.id]&&players[B0.id].nick);if(!pr)return false;
  saying=true;banterUnans++;lastSay=now;
  const alive=n=>players[n.id]&&npcs.has(n.id);
  const wa=env.NPC_REPLY_MS?rnd(...replyRange):rnd(700,1800)+typeMs(pr.a.length,env,2500);
  const t=setTimeout(()=>{if(!alive(A)||!alive(B0)||!realCount()||lastHumanChat>now||pending.size||chatDistance(A,B0)>10){saying=false;banterDue=0;return;}
   if(!emitSay(A,pr.a)){saying=false;banterDue=0;return;}
   turnTo(A,B0);A.lastPeer=B0.id;B0.lastPeer=A.id;
   const tA=Date.now(),wb=env.NPC_REPLY_MS?rnd(...replyRange):rnd(5000,9000);
   const t2=setTimeout(()=>{saying=false;banterDue=Date.now()+rnd(banterRange[0],banterRange[1]);
    const B=alive(A)&&alive(B0)&&chatDistance(A,B0)<=12?B0:null;
    if(B&&realCount()&&!pending.size&&lastHumanChat<=tA&&emitSay(B,pr.b))turnTo(B,A); // 딱 한 번만 받아치고 끝 (연쇄 없음)
   },wb);t2.unref?.();},wa);t.unref?.();return true;}
 function proactive(){if(!S.enabled||!npcs.size||saying||pending.size)return;const live=liveIds();if(!live.length){banterDue=0;return;}watchHumans();const now=Date.now();
  if(tryBanter(live,now))return;
  let kind=null,uid=null;
  for(const id of live){const j=joinInfo.get(id);if(j&&!j.done&&now>=j.due){j.done=true;kind='init';uid=id;break;}}
  if(!kind){const base=Math.max(lastHumanChat,lastSay,...live.map(id=>(joinInfo.get(id)||{at:0}).at));
   if(unanswered<2&&now-base>=quietGap){kind='quiet';uid=pick(live);}}
  if(!kind)return;
  const n=pickTalker(uid);if(!n)return;const u=players[uid],p=players[n.id];
  const text=builtin.proactive({kind,zone:n.zone,song:cleanSong(getSong()),hour:kstHour(),userNick:u.nick,food:FOOD_NAME[n.food]||'',now:Date.now()});if(!text)return;
  saying=true;quietGap=rnd(quietRange[0],quietRange[1]);if(kind==='quiet')unanswered++;lastSay=now;
  const wait=env.NPC_REPLY_MS?rnd(...replyRange):rnd(700,1800)+typeMs(text.length,env,2500);
  const t=setTimeout(()=>{saying=false;if(lastHumanChat>now)return; /* 그 사이 사람이 말했으면 끼어들지 않음 */ if(players[n.id]&&npcs.has(n.id)&&realCount())emitSay(n,text,uid);},wait);t.unref?.();}
 // ---------- 단체 대화: 사용자와 NPC 여럿이 단톡처럼 ----------
 let groupSeq=0;const groupState={seq:0};
 function pickGroup(primary,named,nearIds){const all=[...npcs.values()].filter(n=>players[n.id]&&n.id!==primary.id&&(!nearIds||nearIds.has(n.id)||SMART_PERSONAS.includes(n.persona)&&false));if(!all.length)return [];
  let extra;if(named){extra=Math.random()<.85?0:1;}else{extra=Math.random()<.6?0:Math.random()<.8?1:2;} /* 따라붙는 대답은 줄임 */ /* 대답은 보통 2명까지, 가끔 3명 */
  const used=new Set([primary.persona]);const out=[];const pool=all.slice().sort(()=>Math.random()-.5);
  for(const n of pool){if(out.length>=extra)break;if(used.has(n.persona))continue;used.add(n.persona);out.push(n);}
  for(const n of pool){if(out.length>=extra)break;if(!out.includes(n))out.push(n);}
  return out;}
 const FOLLOW=['ㅇㅈ','그러게요 ㅋㅋ','ㅋㅋㅋ 인정','그니까 ㅋㅋ','오 좋은데요','저는 좀 다른데요 ㅋㅋ','그건 좀 ㅋㅋ','방금 그 말 캡처해 둘게요 ㅋㅋ','드립 수위가 오늘 좀 높은데요','갑자기 왜 이렇게 웃겨요 ㅋㅋ','그 얘기 어디서 배워 오셨어요','방금 건 인정할 수밖에 없네요','오늘 드립 담당 정해졌네요','아재 감성 제대로네요 ㅋㅋ','그 말에 소주 한 잔 추가요','와 그건 예상 못 했어요','지금 드립 배틀인가요 ㅋㅋ','저는 조용히 팝콘이나 먹을게요','방금 드립에 미러볼도 웃었어요','그건 내일까지 생각날 드립이에요'];
 const FOLLOW_C=['ㅇㅈ','ㅋㅋㅋ 인정','그니까 ㅋㅋ','맞아 맞아','그건 좀 ㅋㅋ','방금 그 말 캡처해 둔다 ㅋㅋ','드립 수위 오늘 좀 높은데','갑자기 왜 이렇게 웃기냐 ㅋㅋ','그 얘기 어디서 배워 왔냐','방금 건 인정할 수밖에 없네','오늘 드립 담당 정해졌네','아재 감성 제대로네 ㅋㅋ','그 말에 소주 한 잔 추가다','와 그건 예상 못 했다','지금 드립 배틀이냐 ㅋㅋ','나는 조용히 팝콘이나 먹을게','방금 드립에 미러볼도 웃었다','그건 내일까지 생각날 드립이다'];
 async function genGroup(uid,job,primary,others,style){
  const members=[primary,...others];const u=players[uid];if(!u)return null;
  const song=cleanSong(getSong()),hour=kstHour();
  const mm=members.map(n=>({id:n.id,nick:players[n.id].nick,desc:n.P.desc+' '+profileOf(n),where:ZONE_NAME[n.zone]}));
  let got=null;try{got=await ai.groupReply({tier:job.smart?'smart':'light',members:mm,text:job.text,userNick:u.nick,song,hour,history:(chatHist||[]).slice(-13),style,now:Date.now(),...(await job.ctxP),memory:'',memEnabled:false,onTags:undefined});}catch(e){got=null;}
  return got;}
 async function runGroup(uid,job,primary,others,style,cinfo){
  const seq=++groupSeq;groupState.seq=seq;const t0=job.t0;const stale=()=>lastHumanChat>t0||groupState.seq!==seq;
  const members=[primary,...others];const u=players[uid];if(!u)return;
  const song=cleanSong(getSong()),hour=kstHour();
  // 생성은 사용자 말 직후부터 미리 시작됨(job.groupP)
  let got=null;try{got=await (job.groupP||genGroup(uid,job,primary,others,style));}catch(e){got=null;}
  if(stale())return;
  const replies=others.map(n=>{let txt=got&&got[n.id];if(txt)stats.ai++;else{stats.builtin++;txt=builtin({persona:n.persona,text:job.text,userNick:u.nick,song,hour,memo:{},zone:n.zone,food:FOOD_NAME[n.food]||'',style,now:Date.now()}).text;}
   txt=thinDots(enforceTone(stripEcho(human(Array.isArray(txt)?txt[0]:txt),job.text),style));return {n,txt};}).filter(x=>x.txt&&!isFiller(x.txt,job.text)); /* 할 말 없으면 조용히 */
  let i=0;
  const next=()=>{if(i>=replies.length){followUps();return;}const r=replies[i++];
   const wait=Math.max(900,groupGapMs(r.txt.length,env));
   const t=setTimeout(()=>{if(stale()||!players[uid])return;if(!npcs.has(r.n.id)||!players[r.n.id]){next();return;}emitSay(r.n,r.txt,uid);next();},wait);t.unref?.();};
  const followUps=()=>{const gen=(got&&got._follows)||[];const cnt=0; /* 추가 받아치기 줄은 붙이지 않음(엉뚱한 말로 새는 것 방지) */if(!cnt||members.length<2)return;let k=0;
   const f=()=>{if(k>=cnt||stale()||!players[uid])return;k++;
    const gen=(got&&got._follows)||[];const g=gen[k-1];const speaker=g?(members.find(x=>x.id===g.id)||members[0]):members[Math.floor(Math.random()*members.length)];const line=g?g.text:pick(style==='casual'?FOLLOW_C:FOLLOW);
    const t=setTimeout(()=>{if(stale()||!players[uid])return;if(npcs.has(speaker.id))emitSay(speaker,thinDots(enforceTone(line,style)),uid);f();},Math.max(900,groupGapMs(line.length,env)));t.unref?.();};f();};
  next();}
 function clubInfoAnswer(text,style){
  const t=String(text||'');const cas=style==='casual';
  const say=(f,c)=>pick(cas?c:f);
  if(/라이브|생방송/.test(t)&&/(방송|켜|하|중|틀|하나|해|인가|나요|함|중임|\?)/.test(t)){
   const on=!!getLive();
   return on?say(['지금 라이브 켜져 있어요 여기서 바로 볼 수 있음','ㅇㅇ 지금 라이브 방송 중이에요','라이브 지금 하고 있어요 같이 봐요'],['지금 라이브 켜져 있음 여기서 바로 보임','ㅇㅇ 지금 라이브 중','라이브 하고 있다 같이 보자']):
    say(['지금은 라이브 안 켜져 있어요 켜지면 여기서 바로 나옴','아직 라이브는 안 하네요','지금은 라이브 방송 없어요'],['지금은 라이브 안 켜져 있음 켜지면 여기서 바로 나옴','아직 라이브는 안 하네','지금 라이브 방송 없다']);}
  if(/롤라|롤러/.test(t)&&/(열|닫|영업|가능|되나|돼|함|하냐)/.test(t)){const on=!!getRollerOpen();
   return on?say(['롤라장 지금 열려 있어요','ㅇㅇ 롤라장 영업 중이에요'],['롤라장 지금 열려 있음','ㅇㅇ 롤라장 열었다']):say(['롤라장 지금은 닫혀 있어요','아 롤라장 영업 끝났어요'],['롤라장 지금 닫혀 있음','롤라장 영업 끝났음']);}
  if(/(몇\s*명|사람\s*(많|몇)|접속자|인원)/.test(t)){const n=Object.values(players).filter(p=>p&&!p.gone).length;
   return say(['지금 '+n+'명 있어요','여기 '+n+'명 있네요 ㅋㅋ'],['지금 '+n+'명 있음','여기 '+n+'명 있네 ㅋㅋ']);}
  if(/(몇\s*시|시간\s*(몇|알)|지금\s*시간)/.test(t)){const k=kstInfo(Date.now());return say(['지금 '+k.clock+'이에요','한국 시간 '+k.clock+'요'],['지금 '+k.clock+'임','한국 시간 '+k.clock+'']);}
  if(/(무슨|뭐|어떤).{0,4}(노래|곡)|(노래|곡)\s*(제목|뭐)/.test(t)){const sg=cleanSong(getSong());
   if(getLive())return say(['지금은 유튜브 라이브 방송 중이에요'],['지금은 유튜브 라이브 방송 중임']);
   if(!sg)return say(['지금은 노래가 잠깐 쉬고 있어요'],['지금은 노래 잠깐 쉬는 중']);
   return say(['지금 '+sg+' 나오고 있어요','지금 나오는 건 '+sg+'요'],['지금 '+sg+' 나오는 중','지금 나오는 거 '+sg+'임']);}
  return null;}
 function isGroupAsk(t){t=String(t||'');return /(다들|모두|여러분|너네|니들|느그들|다\s*같이)/.test(t)&&(isQuestion(t)||/[?？]|어디|뭐|몇|어때|누구/.test(t));}
 function homeOf(n){const m=/고향 ([^,]+),/.exec(profileOf(n));return m?m[1]:'서울';}
 function ageOf(n){const m=/나이 (\d+)살/.exec(profileOf(n));return m?m[1]:'30';}
 function jobOf(n){const m=/하는 일 (.+?)\.\n/.exec(profileOf(n));return m?m[1]:'회사원';}
 function groupAskLines(text,list,style){const cas=style==='casual';const used=new Set();const out=[];
  const take=arr=>{const c=arr.filter(x=>!used.has(x));const v=c.length?pick(c):arr[0];used.add(v);return v;};
  for(const n of list){let line=null;
   if(/어디\s*(살|사세|살아|사니|삼|거주)|고향/.test(text)){const h=homeOf(n);line=take(cas?[h+' 살어','나는 '+h+'에서 왔음',''+h+' 사람이야','나는 '+h+' ㅋㅋ']:['저는 '+h+' 살아요','저는 '+h+'에서 왔어요',h+' 사람이에요','저는 '+h+'요 ㅋㅋ']);}
   else if(/(밥|식사|점심|저녁|아침)\s*(은|는|들)?\s*(먹|드셨|챙겨)/.test(text)){line=take(cas?['아까 먹었음','아직 안 먹었어 배고파','대충 때웠다 ㅋㅋ','방금 먹고 왔어','먹긴 했는데 또 고프네']:['아까 먹었어요','아직 안 먹었어요 배고파요','대충 때웠어요 ㅋㅋ','방금 먹고 왔어요','먹긴 했는데 또 배고프네요']);}
   else if(/(몇\s*살|나이)/.test(text)){const a=ageOf(n);line=take(cas?[a+'살임','나는 '+a+'살','나 '+a+'살 ㅋㅋ']:[a+'살이에요','저는 '+a+'살이요','저는 '+a+'살이에요 ㅋㅋ']);}
   else if(/(직업|무슨\s*일|뭐\s*하고\s*살)/.test(text)){const j=jobOf(n);line=take(cas?[j+' 하고 있음','나는 '+j,'나 '+j+' ㅋㅋ']:[j+' 하고 있어요','저는 '+j+'예요','저는 '+j+'요 ㅋㅋ']);}
   if(line)out.push(line);}
  return out;}
 async function handleGroupAsk(uid,text){const u=players[uid];const style=updateTone(uid,text);const t0=Date.now();
  const d1=n=>u&&u.pos&&players[n.id]&&players[n.id].pos?Math.hypot(players[n.id].pos[0]-u.pos[0],players[n.id].pos[2]-u.pos[2]):99;
  const all=[...npcs.values()].filter(n=>players[n.id]).sort((a,b)=>d1(a)-d1(b));if(!all.length)return;
  const close=all.filter(n=>d1(n)<=NEAR_M*1.4);let list=close.slice(0,close.length>=4?4:3);if(list.length<3)list=all.slice(0,Math.min(3,all.length));
  let lines=groupAskLines(text,list,style);
  if(lines.length<list.length){ /* 그 밖의 단체 질문은 AI 한 번으로 각자 답 */
   lines=[];let got=null;
   try{const mm=list.map(n=>({id:n.id,nick:players[n.id].nick,desc:n.P.desc+' '+profileOf(n),where:ZONE_NAME[n.zone]}));
    got=await ai.groupReply({tier:'smart',members:mm,text,userNick:u.nick,song:cleanSong(getSong()),hour:kstHour(),history:(chatHist||[]).slice(-13),style,now:Date.now()});}catch(e){got=null;}
   const seen=new Set();
   for(const n of list){let tx=got&&got[n.id];tx=tx?thinDots(enforceTone(stripEcho(human(Array.isArray(tx)?tx[0]:tx),text),style)):'';
    if(!tx||seen.has(tx)||echoLike(tx,text)){const b=builtin({persona:n.persona,text,userNick:u.nick,song:cleanSong(getSong()),hour:kstHour(),memo:{},zone:n.zone,food:FOOD_NAME[n.food]||'',style,now:Date.now()}).text;tx=thinDots(enforceTone(human(Array.isArray(b)?b[0]:b),style));}
    if(seen.has(tx))continue;seen.add(tx);lines.push(tx);}}
  let at=rnd(1800,2800);
  list.forEach((n,i)=>{if(!lines[i])return;const line=lines[i];const tt=setTimeout(()=>{if(npcs.has(n.id)&&players[uid]&&true)emitSay(n,line,uid,true);},at);tt.unref?.();
   at+=Math.max(4000,groupGapMs(String(lines[i+1]||'').length,env));});}
 function onChat(uid,text){
  const u=players[uid];if(!isReal(u)||!S.enabled)return; // NPC 말에는 절대 반응하지 않음
  text=String(text||'').trim();if(!text||text.startsWith('/'))return;
  lastHumanChat=Date.now();unanswered=0;banterUnans=0;quietGap=rnd(quietRange[0],quietRange[1]);{const j=joinInfo.get(uid);if(j)j.done=true;}
  speakers.set(uid,Date.now());for(const [k,t] of speakers)if(Date.now()-t>30000||!players[k])speakers.delete(k);
  const crowd=speakers.size>=2; // 30초 안에 사람 2명 이상이 말 중
  if(!npcs.size)return;
  const prev=pending.get(uid);
  if(prev){
   clearTimeout(prev.timer);pending.delete(uid);
   const next=chooseNpc(text,uid,crowd);
   if(!isGroupAsk(text)&&(!next?.named||next.n.id===prev.npc)&&!parseCommand(text)&&!parseCommand(prev.text)&&!prev.greet&&npcs.has(prev.npc)){
    text=(prev.text+' '+text).slice(-300);
   }
  }
  {const infoStyle=(styleMemo.get(uid)||{}).style;const infoAns=clubInfoAnswer(text,updateTone(uid,text));
   if(infoAns){const me1=players[uid];const d1=n=>me1&&me1.pos&&players[n.id]&&players[n.id].pos?Math.hypot(players[n.id].pos[0]-me1.pos[0],players[n.id].pos[2]-me1.pos[2]):99;
    const near=[...npcs.values()].filter(n=>players[n.id]).sort((a,b)=>d1(a)-d1(b));const who=near.find(n=>d1(n)<=NEAR_M*1.4)||near.find(n=>SMART_PERSONAS.includes(n.persona))||near[0];
    if(who){const tt=setTimeout(()=>{if(npcs.has(who.id))emitSay(who,infoAns,uid);},rnd(1500,3000));tt.unref?.();}return;}}
  if(isGroupAsk(text)&&!isGreeting(text)){handleGroupAsk(uid,text);return;}
  if(/기차\s*놀이/.test(text)&&!chooseNpc(text,uid,crowd)?.named&&!train&&u.pos&&zoneAt(u.pos[0],u.pos[2])==='roller'&&getRollerOpen()&&summonTrain(uid))return;
  {const rd=[...npcs.values()].find(n=>n.ready&&n.ready.uid===uid&&(n.ready.phase==='behind'||n.ready.phase==='wait'));
   if(rd&&/^(출발|출발해|출발하자|출발해요|출발하자고|가자|가자고|가요|ㄱㄱ|ㄱㄱㄱ|고고|스타트)[\s~!.ㅋㅎ]*$/.test(text.trim())){
    if(rd.ready.phase==='behind'){leadStart(rd);rd.ready.until=Date.now();const st=(toneMemo.get(uid)||{}).tone||'formal';setTimeout(()=>{if(npcs.has(rd.id))emitSay(rd,pick(st==='casual'?['출발 ㄱㄱ 꽉 잡아 ㅋㅋ','칙칙폭폭 출발한다']:['출발할게요 꽉 잡으세요 ㅋㅋ','칙칙폭폭 출발합니다']),uid);},rnd(700,1400)).unref?.();}
    else{const st=(toneMemo.get(uid)||{}).tone||'formal';setTimeout(()=>{if(npcs.has(rd.id))emitSay(rd,pick(st==='casual'?['내 뒤에 붙어야 출발하지 ㅋㅋ','뒤에 와서 붙어봐']:['제 뒤에 붙으셔야 출발해요 ㅋㅋ','뒤로 와서 붙어 주세요']),uid);},rnd(900,1600)).unref?.();}
    return;}}
  let ch=chooseNpc(text,uid,crowd);
  if(prev&&!ch?.named&&npcs.has(prev.npc))ch={n:npcs.get(prev.npc),cont:true,named:prev.named,far:prev.far};
  const hard=needsSmart(text);
  const me0=players[uid];const distU=n=>me0&&me0.pos&&players[n.id]&&players[n.id].pos?Math.hypot(players[n.id].pos[0]-me0.pos[0],players[n.id].pos[2]-me0.pos[2]):0;
  const nearIds=new Set([...npcs.values()].filter(n=>players[n.id]).sort((a,b)=>distU(a)-distU(b)).slice(0,4).filter(n=>distU(n)<=NEAR_M*1.4).map(n=>n.id));
  const isSmart=n=>SMART_PERSONAS.includes(n.persona);
  if(hard&&!ch?.cont){ /* 어려운 질문은 똑똑한 NPC 가 어디에 있든 대답 */
   const smAll=[...npcs.values()].filter(n=>players[n.id]&&isSmart(n));
   if(ch&&ch.named){} /* 이름을 불러 물은 거면 그 NPC 가 대답(모델은 스마트) */
   else if(smAll.length){const ns=smAll.filter(n=>nearIds.has(n.id));ch={n:pick(ns.length?ns:smAll),named:false,far:true};}
   else{const nr=[...nearIds].map(id=>npcs.get(id)).filter(Boolean);ch=nr.length?{n:nr[0],named:false}:null;} /* 똑똑한 NPC 가 없으면 근처 평범한 NPC 가 가벼운 모델로 */
  }else if(ch&&!ch.cont&&!ch.named&&!nearIds.has(ch.n.id)&&!isSmart(ch.n))ch=null; /* 일반 대화는 근처 NPC 위주 */
  else if(ch&&(ch.cont||ch.named||isSmart(ch.n))){} /* 지목한 상대와 이어지는 대화 우선 */
  else if(!ch||!nearIds.has(ch.n.id)){const nr=[...nearIds].map(id=>npcs.get(id)).filter(Boolean);const sm=[...npcs.values()].filter(n=>players[n.id]&&isSmart(n));ch=nr.length?{n:nr[0],named:false}:(sm.length?{n:pick(sm),named:false,far:true}:null);}
  {const mc=memo.get(uid);const core=String(text).replace(/[\s~.!?,ㅋㅎㅠㅜ]/g,'');
   const follow=core.length<=10&&/^(알려줘|알려주세요|알려줘요|알려달라니까|말해줘|말해봐|왜|왜요|왜죠|진짜|진짜요|정말|정말요|그래서|그래서요|그래|그래요|응|어|뭔데|뭐라고|뭐|다시|계속|더|자세히|어떻게|어떡해|언제|어디|누구|몇살|몇|그럼|그건|그게|아니왜|헐진짜)$/.test(core);
   const calledOther=ch&&ch.named&&mc&&ch.n.id!==mc.npc;
   if(!prev&&mc&&mc.npc&&Date.now()-mc.t<90000&&!calledOther&&(follow||ch&&ch.cont)){const cn=npcs.get(mc.npc);if(cn&&players[cn.id]){ch={n:cn,named:false,cont:true,far:true};}}} /* 대화 중이던 NPC 가 짧은 후속 말에 맥락 이어 답함 */
  {const c0=chooseNpc(text,uid,crowd);if(c0&&c0.named&&parseCommand(text)&&(!ch||ch.n!==c0.n))ch=c0;} /* 닉네임 불러 명령하면 멀어도 그 NPC 가 받음 */
  if(!ch)return;

  if(!shouldReply(text,uid,ch,crowd))return;
  if(crowd&&!ch.named&&!ch.cont)lastInterject=Date.now();
  const nowT=Date.now(),sd=detectStyle(text);if(sd){styleMemo.set(uid,{style:sd,t:nowT});if(styleMemo.size>200)styleMemo.delete(styleMemo.keys().next().value);}
  const style=updateTone(uid,text); // 기본 존댓말, 반말이 반복되거나 무례하면 반말
  const pc=(ch.named||ch.cont)?parseCommand(text):null,cinfo=pc?judgeCommand(ch.n,uid,pc):null;
  const mode={called:!!ch.named,cont:!!ch.cont,question:isQuestion(text),crowd:!!crowd&&!ch.named&&!ch.cont,style,command:cinfo?{cmd:cinfo.cmd,accept:cinfo.accept,label:cinfo.item?cinfo.item.label+' ':''}:null};
  let delay=readMs(env);const gapMs=env.NPC_REPLY_MS?replyRange[0]*.8:1000;
  const gap=lastReplyAt+gapMs-(Date.now()+delay);if(gap>0)delay+=gap;
  const job={named:ch.named,npc:ch.n.id,text,smart:needsSmart(text),dodge:false,nearIds,timer:null,t0:Date.now(),far:!!ch.far};job.greet=isGreeting(text)&&!cinfo;
  const grp=(!crowd&&npcs.size>1&&!cinfo&&!isGreeting(text)&&!(ch.cont))?pickGroup(ch.n,!!ch.named,nearIds):[]; /* 첫 대답을 기다리는 동안 미리 생성 */pending.set(uid,job);ch.n.lastReply=Date.now();lastReplyAt=Date.now()+delay+4000;
  job.timer=setTimeout(async()=>{
   const n=npcs.get(job.npc),p=players[job.npc],u2=players[uid];
   if(!n||!p||!u2){pending.delete(uid);return;}
   job.ctxP=gatherCtx(uid,text,n.id);
   const ctx=await job.ctxP;
   if(pending.get(uid)!==job||!players[uid]||!npcs.has(n.id)){if(pending.get(uid)===job)pending.delete(uid);return;}
   if(ctx.onTags){const save=ctx.onTags;ctx.onTags=tags=>{if(pending.get(uid)===job)save(tags);};}
   if(grp.length)job.groupP=genGroup(uid,job,n,grp,style);
   const g0=Date.now(),song=cleanSong(getSong()),hour=kstHour(),last=memo.get(uid),mm=last?.npc===n.id&&Date.now()-last.t<180000?last:{};
   const history=(chatHist||[]).slice(-13),where=ZONE_NAME[n.zone],activity=activityText(n);
   if(mm.ans&&mm.q){
    const earlier=[{nick:u2.nick,text:mm.q},{nick:p.nick,text:mm.ans,to:u2.nick}];
    if(!history.slice(-8).some(x=>x.nick===p.nick&&x.text===mm.ans&&x.to===u2.nick)){
     history.splice(Math.max(0,history.length-5),0,...earlier);
    }
   }
   let out=null,src='ai';
   if(job.greet&&!cinfo&&ctx.relation?.familiar&&ctx.relation.feeling!=='서운'){
    src='builtin';out=pick(style==='casual'?['또 보네 ㅎㅎ','왔어? 반갑다','오늘도 왔구나']:['또 뵙네요 ㅎㅎ','오늘도 오셨네요','다시 보니 반가워요']);
   }
   if(!out&&job.greet&&!cinfo){src='builtin';out=builtin({persona:n.persona,text:job.text,userNick:u2.nick,song,hour,memo:mm,zone:n.zone,food:FOOD_NAME[n.food]||'',style,now:Date.now()}).text;} /* 인사는 AI 없이 내장 대사 */
   if(!out&&grp.length&&job.groupP){try{const g=await job.groupP;if(g&&g[job.npc]){out=g[job.npc];}}catch(e){}}
   if(pending.get(uid)!==job)return;
   if(!out&&cinfo){src='builtin';out=builtin.command({kind:cinfo.accept?cinfo.cmd:'refuse',persona:n.persona,style,item:cinfo.item&&cinfo.item.label});if(!cinfo.accept&&cinfo.why==='playful')out=pick(style==='casual'?CMD_LINES.playful.casual:CMD_LINES.playful.formal);if(!cinfo.accept&&cinfo.why==='noplace')out=pick(style==='casual'?CMD_LINES.noplace.casual:CMD_LINES.noplace.formal);}
   if(!out)try{out=await ai.reply({tier:job.smart?'smart':'light',npc:p.nick,persona:n.persona,text:job.text,userNick:u2.nick,song,hour,history,where,activity,mode,profile:profileOf(n),now:Date.now(),...(await job.ctxP)});}catch(e){out=null;}
   if(!out&&!cinfo&&ctx.relation?.feeling==='서운'&&/(꺼져|닥쳐|싫어|짜증나|별로야)/.test(text)){
    src='builtin';out=style==='casual'?'그 말은 좀 서운하네':'그 말은 좀 서운하네요';
   }
   if(!out){src='builtin';out=cinfo?builtin.command({kind:cinfo.accept?cinfo.cmd:'refuse',persona:n.persona,style,item:cinfo.item&&cinfo.item.label}):builtin({persona:n.persona,text:job.text,userNick:u2.nick,song,hour,memo:mm,zone:n.zone,food:FOOD_NAME[n.food]||'',style,now:Date.now()}).text;}
   if(pending.get(uid)!==job)return;
   let lines=(Array.isArray(out)?out:[out]).map(x=>human(x)).filter(Boolean);
   if(src==='builtin'){const ex=[];for(const l of lines)ex.push(...tidyLines(l,''));lines=ex;} /* 내장 대사도 길면 짧게 나눔 */
   lines=lines.slice(0,job.smart&&!cinfo?3:2);
   if(lines.length===2&&!job.smart&&(cinfo||Math.random()>=(env.NPC_SECOND_P!=null?+env.NPC_SECOND_P:.35)))lines=lines.slice(0,1); /* 둘째 줄은 가끔만, 명령 대답은 한 줄 */
   lines=lines.map(x=>enforceTone(x,style)).map(thinDots);
   if(!cinfo){const keep=lines.filter(x=>!isFiller(x,job.text));if(keep.length<lines.length){if(keep.length)lines=keep;else if(!job.smart){const b=builtin({persona:n.persona,text:job.text,userNick:u2.nick,song,hour,memo:mm,zone:n.zone,food:FOOD_NAME[n.food]||'',style,now:Date.now()}).text;lines=[thinDots(enforceTone(human(Array.isArray(b)?b[0]:b),style))].filter(x=>x&&!isFiller(x,job.text));}else lines=keep;}} /* 빈 맞장구는 버림 */
   if(!cinfo&&o_news(job)&&lines.length&&lines.every(x=>/(뉴스|소식|헤드라인)\s*$/.test(String(x).trim())&&String(x).trim().length<=14))lines=[]; /* "해외축구 뉴스"처럼 분야만 말한 답은 버림 */
   if(/(몇\s*살|나이|몇살)/.test(job.text)&&lines.some(x=>/봇|나이.{0,4}없|알\s*수\s*없|비밀/.test(x))){const pf=profileOf(n);const ag=(/나이 (\d+)살/.exec(pf)||[])[1];if(ag)lines=[style==='casual'?ag+'살임 ㅋㅋ':ag+'살이요 ㅋㅋ'];} /* 나이 질문에 봇·비밀·알 수 없음 금지 */
   {const core2=String(job.text).replace(/[\s~.!?,ㅋㅎㅠㅜ]/g,'');
    if(/^(알려줘|알려주세요|알려줘요|말해줘|말해봐|다시말해줘|그래서몇살)/.test(core2)&&mm.ans&&true){ /* 후속 「알려줘」는 항상 직전에 알려준 정보를 다시 말함 */
     const prev=String(mm.ans).replace(/\s*[ㅋㅎ]+$/,'').trim();const am=/(\d+)\s*살/.exec(prev)||(()=>{const k=/^(열|스물|서른|마흔|쉰|예순)?(한|두|세|네|다섯|여섯|일곱|여덟|아홉)?\s*살/.exec(prev);return k&&k[0].trim()!=='살'?[null,k[0].replace(/\s*살$/,'').trim()]:null;})();
     lines=[am?(style==='casual'?am[1]+'살이라니까 ㅋㅋ':am[1]+'살이라니까요 ㅋㅋ'):(style==='casual'?'아까 말했잖음, '+prev:'아까 말했잖아요, '+prev)];}} /* 후속 「알려줘」에 되묻지 않고 직전 정보를 다시 말함 */
   if(!cinfo){const keep=lines.filter(x=>!echoLike(x,job.text));if(keep.length<lines.length){lines=keep;if(!lines.length){const b=builtin({persona:n.persona,text:job.text,userNick:u2.nick,song,hour,memo:mm,zone:n.zone,food:FOOD_NAME[n.food]||'',style,now:Date.now()}).text;lines=[thinDots(enforceTone(human(Array.isArray(b)?b[0]:b),style))].filter(x=>x&&!echoLike(x,job.text)&&!isFiller(x,job.text));if(!lines.length)lines=[style==='casual'?'그건 나도 잘 모르겠는데 ㅋㅋ':'그건 저도 잘 모르겠네요 ㅋㅋ'];}}} /* 사람 말을 따라 한 답은 버리고 내장 대사로 */
   out=lines[0]||'';
   const target=firstTargetMs((Array.isArray(out)?String(out[0]||''):String(out||'')).length,env);const type=Math.max(0,job.t0+target-Date.now()); // 사용자 말 뒤 약 1.5~3초에 첫 대답 (생성 시간은 그 안에 포함)
   job.timer=setTimeout(()=>{
    if(pending.get(uid)!==job)return;
    pending.delete(uid);if(!players[job.npc]||!npcs.has(job.npc)||!players[uid])return;
    const it=detect(job.text);memo.set(uid,{topic:TOPIC_NAME[it]?it:mm.topic,npc:job.npc,t:Date.now(),ans:out||mm.ans||'',q:job.text});
    if(memo.size>200)memo.delete(memo.keys().next().value);
    const u3=players[uid];
    if(cinfo&&cinfo.accept&&judgeCommand(n,uid,pc,true).accept){stats.replies++;stats[src]++;startCommand(n,uid,cinfo);emitSay(n,out,uid);return;}
    if(u3.pos&&!cinfo&&!job.far){const d=Math.hypot(u3.pos[0]-p.pos[0],u3.pos[2]-p.pos[2]),same=zoneAt(u3.pos[0],u3.pos[2])===n.zone;
     if(same&&d>12&&!n.with&&!n.seat&&!transit(n)){n.with=uid;n.plan=[{t:'approach',uid,tries:0}];if(n.cur&&n.cur.t!=='walk')n.cur=null;} // 많이 멀면 조금만 다가감
     else if(d<12&&!n.seat&&!(n.cur&&n.cur.t==='walk'))face(n,u3);}
    stats.replies++;stats[src]++;emitSay(n,out,uid,/^(알려줘|알려주세요|알려줘요|말해줘|말해봐|다시|다시말해줘)/.test(String(job.text).replace(/[\s~.!?,ㅋㅎㅠㅜ]/g,'')));
    if(grp.length&&!cinfo&&lastHumanChat<=job.t0)runGroup(uid,job,n,grp,style,cinfo);
    if(lines[1]&&!grp.length){const t1=Date.now(),second=lines[1],third=lines[2];const gap=secondGapMs(second.length,env);
     if(third){const t3=setTimeout(()=>{if(!players[job.npc]||!npcs.has(job.npc)||!players[uid])return;if(lastHumanChat>job.t0)return;emitSay(n,third,uid);},gap+secondGapMs(third.length,env)+400);t3.unref?.();}
     const t2=setTimeout(()=>{if(!players[job.npc]||!npcs.has(job.npc)||!players[uid])return;if(lastHumanChat>job.t0)return; /* 대답을 정한 뒤 사람이 말했으면 둘째 줄은 취소 */ emitSay(n,second,uid);},gap);t2.unref?.();}
   },type);job.timer.unref?.();
  },env.NPC_REPLY_MS?0:350);job.timer.unref?.();} // 짧은 연속 입력을 모아 한 번만 생성
 function setConfig(c){c=c||{};if(typeof c.enabled==='boolean')S.enabled=c.enabled;if(c.target!=null&&c.target!==''&&Number.isFinite(+c.target))S.target=Math.max(0,Math.min(10,Math.round(+c.target)));
  if(!S.enabled)for(const id of [...npcs.keys()])despawn(id);
  else{const w=want();while(npcs.size>w){const id=[...npcs.keys()].pop();despawn(id);}}
  sync();return status();}
 function zones(){const z={club:0,pocha:0,roller:0};for(const n of npcs.values())z[n.zone]++;return z;}
 function status(){return {enabled:S.enabled,targetCount:S.target,activeCount:npcs.size,realCount:realCount(),zones:zones(),aiMode:aiMode(env),ai:ai.status(),tiers:{smart:[...npcs.values()].filter(n=>SMART_PERSONAS.includes(n.persona)).length,light:npcs.size-smartCount(),lastTier:ai.status().lastTier},mem:memory.status(),news:newsF.status(),replies:stats.replies,aiReplies:stats.ai,builtinReplies:stats.builtin,orders:stats.orders,eats:stats.eats};}
 function settings(){return {enabled:S.enabled,target:S.target,v8:true};}
 function restore(s){if(!s||env.NPC_OFF)return;if(typeof s.enabled==='boolean')S.enabled=s.enabled;if(Number.isFinite(+s.target))S.target=Math.max(0,Math.min(10,+s.target));if(!s.v8&&env.NPC_TARGET==null)S.target=8; /* 기본 8명으로 한 번 맞춤 */}
 function debug(){return [...npcs.values()].map(n=>({id:n.id,with:n.with||null,nick:players[n.id]&&players[n.id].nick,persona:n.persona,cmd:n.cmd&&n.cmd.t,ready:!!n.ready,readyPhase:n.ready&&n.ready.phase,carry:players[n.id]&&players[n.id].carry,zone:n.zone,act:n.act,seat:n.seat&&n.seat.id,skates:!!(players[n.id]&&players[n.id].rollerSkates),pos:players[n.id]&&players[n.id].pos,food:n.food}));}
 const syncT=setInterval(sync,2000);syncT.unref?.();setTimeout(()=>ambDaily().catch(()=>{}),20000).unref?.();const ambT=setInterval(()=>ambDaily().catch(()=>{}),3600e3);ambT.unref?.();
 return {sync,onChat,setConfig,aiUsage:()=>ai.usage(),status,settings,restore,realCount,debug,isNpc:id=>npcs.has(id),stop(){clearInterval(syncT);clearInterval(moveT);clearTimeout(churnT);}};
}
module.exports={REGULARS,dailyRoster,qMark,echoLike,isFiller,needsSmart,stripEcho,crowdOk,crowdBad,setCrowd:n=>{CROWD_TOTAL=n;},enforceTone,humanTypeMs,visibleFirstMs,firstTargetMs,secondGapMs,groupGapMs,kstInfo,kstText,dateQuestion,dateAnswer,tidyLines,detectStyle,adaptStyle,parseCommand,isQuestion,createAI,zoneAt,create,matchNick,nickChunks,human,readMs,typeMs,rangeOf,banterPick,LINES:{L,PL,INIT,QUIET,BANTER_A:BANTER.map(x=>x.a),BANTER_B:BANTER.flatMap(x=>x.b)},detect,createBuiltin,cleanSong,kstHour,timeOfDay,SPOTS,SEATS,NICKS,PERSONAS,aiMode,tidy,activityText,ZONE_NAME};
