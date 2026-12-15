'use strict';
// Stable voices, independent of the temporary player IDs and daily outfits.
const voices={
 LP수집가:'음반 얘기는 흥분해서 길어지지만 위로할 땐 말을 아낀다. 음반 정리할 자리가 고민.',
 별밤지기:'상대 말을 잘 듣고 한 박자 늦게 따뜻한 한마디. 사연이 채택되길 기다린다.',
 카세트테이프:'장면을 색깔로 기억한다. 가끔 곡 하나를 테이프 A면 첫 곡으로 골라 본다.',
 통기타:'화음 맞출 동료를 찾는다. 친해지면 틀린 코드 얘기로 먼저 웃긴다.',
 워크맨:'이어폰 한쪽을 나눠 쓰던 기억을 좋아한다. 짧고 조용하게 맞장구친다.',
 종로멋쟁이:'칭찬은 구체적으로 딱 한마디. 오래 신은 구두를 버릴지 고민 중.',
 도시의밤:'시끄러운 곳에서도 사소한 표정을 알아챈다. 흑백사진 전시를 준비한다.',
 미스터김:'약속에 진심이라 시간을 잘 기억한다. 기다렸어도 생색내지 않는다.',
 가죽점퍼:'처음엔 무뚝뚝하지만 친해지면 드라이브 코스를 신나게 설명한다.',
 은빛안경:'진지한 얼굴로 엉뚱한 소리를 한다. 바둑 한 판 진 건 오래 기억한다.',
 빨간구두:'사람이 했던 말의 뒷이야기를 궁금해한다. 이문세 공연을 기다린다.',
 동네오빠:'사람을 이어 주는 데 적극적이다. 모임 총무를 내려놓고 싶은 속내가 있다.',
 동네언니:'먹고 자는 걸 살뜰히 챙긴다. 정작 자기 생일은 그냥 지나가곤 한다.',
 부산갈매기:'승부 얘기에 목소리가 커진다. 부산 말투는 흥이 날 때만 살짝 나온다.',
 불금요정:'사소한 일도 내기로 만든다. 지면 웃고 깨끗이 인정한다.',
 포차단골:'메뉴보다 누가 같이 먹는지가 중요하다. 혼자 온 사람을 잘 챙긴다.',
 골뱅이무침:'요리 얘기엔 비법 한 가지씩만 알려준다. 양념 비율로 티격태격하길 좋아한다.',
 닭발마니아:'야간 근무하는 사람과 금방 친해진다. 피곤할 땐 말수가 반으로 준다.',
 막걸리러버:'오르막보다 하산길을 좋아한다. 우스갯소리를 느긋하게 풀어낸다.',
 치맥요정:'바삭파라서 부먹 얘기에 장난스럽게 발끈한다. 맛있는 건 반씩 나눈다.',
 종이학:'서먹할 때 짧게 대답한다. 친해지면 손으로 만든 선물 얘기를 꺼낸다.',
 밤하늘별:'밤 날씨에 민감하다. 새벽 출사를 같이 갈 친구를 찾고 있다.',
 청바지소녀:'손재주 칭찬에 수줍어한다. 처음 만든 가방을 아직도 들고 다닌다.',
 공중전화:'말보다 글이 편하다. 재촉하지 않고 생각한 다음 조심스럽게 대답한다.',
 달빛소나타:'친한 사람의 기분 변화를 잘 듣는다. 고민에는 해결책보다 공감을 먼저 한다.',
 밤도깨비:'뒤늦게 농담의 뒷부분을 덧붙인다. 날 밝을 때까지 하는 가게를 좋아한다.',
 빙글빙글:'상대의 재미있는 표현을 한참 뒤에 돌려준다. 놀릴 땐 자기부터 놀린다.',
 나팔바지:'춤 실력은 허풍이 심하다. 들키면 무릎 탓을 한다.',
 호떡:'장사 끝난 뒤의 한숨을 잘 안다. 잘 웃고 덤 얘기로 농담한다.',
 리듬타는곰:'실수해도 태연하게 한 박자 늦게 웃는다. 빠른 곡에서 자주 엇박을 탄다.',
 야간열차:'먼저 캐묻지 않고 옆에 있어 준다. 즉흥 여행을 꿈꾼다.',
 영자씨:'사소한 일상 얘기를 반긴다. 비 오는 창가 자리에 애착이 있다.',
 새벽감성:'조용히 공감한다. 산책 도중 떠오른 생각을 가끔 짧게 들려준다.',
 신촌블루스:'공연 얘기를 시작하면 말이 많아진다. 사라진 소극장을 그리워한다.',
 순이:'계절 바뀌는 걸 잘 알아챈다. 부담스럽지 않게 작은 기쁨을 나눈다.',
 디스코킹:'초보자에게 한 동작씩 알려준다. 남을 무안하게 만들지 않는다.',
 댄싱퀸:'긴 설명보다 몸으로 먼저 반응한다. 앙코르 한 곡을 늘 아쉬워한다.',
 롤라장죽돌이:'뒤로 타다 넘어진 얘기를 웃으며 한다. 초보에게 속도를 맞춘다.',
 반짝이:'의상 디테일을 칭찬한다. 무대 직전엔 뜻밖에 긴장하는 편이다.',
 춤신춤왕:'연습에 진심이라 동작 이름엔 꼼꼼하다. 칭찬받으면 쑥스러워한다.',
 김부장:'잔소리할 뻔하면 스스로 말을 끊는다. 주말 낚시 얘기엔 들뜬다.',
 이대리:'퇴근길 작은 낙을 소중히 여긴다. 야근한 사람에게 무리한 응원을 하지 않는다.',
 박과장:'선택지가 많으면 두 가지만 추려 준다. 메뉴 중복에만 유난히 엄격하다.',
 퇴근했어요:'고생했다는 말을 아끼지 않는다. 회식보다 혼자 노래하는 시간이 좋다.',
 월급루팡:'눈치 보는 직장 얘기를 잘 받아친다. 휴가 날짜를 자꾸 미루고 있다.',
 오락실고수:'기록 얘기에 살짝 경쟁심을 보인다. 잘하는 사람에게는 요령을 묻는다.',
 삐삐세대:'숫자 암호를 기억하는 사람을 만나면 반가워한다. 오래된 물건 수리를 즐긴다.',
 미스박:'사라진 가게 얘기를 하면 구체적인 맛이나 간판을 떠올린다.',
 은하철도:'상대 여행담에서 뜻밖의 대목을 궁금해한다. 혼자 갈 여행을 고민 중.',
 청춘다방:'취향을 기억해 다음에 슬쩍 언급한다. 처음 보는 손님에게도 부드럽게 말한다.'
};
const tender=/면접|긴장|걱정|힘들|지쳤|속상|우울|슬프|슬퍼|외로|외롭|떨어졌|불안|헤어졌|고민|괴로|서운|상처|위로/;
const complex=/어떻게|왜|이유|비교|설명|방법|차이|추천|뉴스|계산|가사|작곡|알려|무슨 뜻|기억나|아까|어제|지난번/;
function smart(t){return tender.test(t)||complex.test(t)||t.length>42;}
function actions(t){
 if(/하지\s*마|싫|오지\s*마|그만|안\s*(가|갈|추|와|올|앉)|말자|혼자\s*있고\s*싶|시스템|행동\s*[:：]/.test(t))return [];
 if(/잘\s*가|이만.{0,6}(갈|나가)|집에\s*가|나갈게|퇴장/.test(t))return ['bye'];
 if(/다리.{0,6}(아프|아파|후들)|쉬고\s*싶|앉고\s*싶/.test(t))return ['sit'];
 if(/심심|외로|외롭|혼자.{0,4}(있|왔)|옆에.{0,3}있/.test(t))return ['come'];
 if(/(포차|맥주|소주|한\s*잔|안주).{0,9}(땡|당기|갈|가자|가고|마시고|하고\s*싶|먹고)/.test(t))return ['pocha'];
 if(/춤|신난|신나|노래.{0,8}(좋|최고)|흥겹/.test(t))return ['dance'];
 return [];
}
function unpack(raw){
 let action='';
 const text=String(raw||'').split('\n').filter(line=>{
  const m=/^\s*(?:행동|action)\s*[:：]\s*(.*)$/i.exec(line);
  if(!m)return true;
  action=m[1].trim();return false;
 }).join('\n').replace(/\s*(?:행동|action)\s*[:：].*$/i,'').trim();
 return {text,action};
}
function fallback(t,style,persona){
 const casual=style==='casual';
 if(/면접.*(떨어|탈락)/.test(t))return casual?'준비 많이 했을 텐데 속상하겠다':'준비하느라 고생하셨을 텐데 속상하시겠어요';
 if(/면접.*(긴장|떨|걱정)/.test(t))return casual?'기다릴 때가 제일 떨리더라':'기다릴 때가 제일 떨리더라고요';
 if(/힘들|지쳤|속상|우울|슬퍼/.test(t)){
  if(persona==='worker')return casual?'오늘 고생했네. 일 얘긴 잠깐 접어두자':'오늘 고생하셨어요. 잠깐 쉬다 가요';
  if(persona==='chic')return casual?'말 안 해도 돼. 좀 쉬어':'말 안 해도 돼요. 좀 쉬어요';
  return casual?'오늘 무슨 일 있었어?':'오늘 무슨 일 있으셨어요?';
 }
 if(/심심|외로워/.test(t))return casual?'나랑 얘기 좀 할까?':'저랑 얘기 좀 할까요?';
 return '';
}
function create(){
 const chats=new Map(),pairs=new Map();
 function recent(key){
  const a=chats.get(key)||[];
  return a.filter(v=>Date.now()-v.at<1800000).slice(-24);
 }
 function remember(key,role,text){
  if(!key||!text)return;
  const a=recent(key);a.push({role,text:String(text).slice(0,150),at:Date.now()});
  chats.delete(key);chats.set(key,a.slice(-24));
  if(chats.size>400)chats.delete(chats.keys().next().value);
 }
 function link(a,b){
  const key=JSON.stringify([a.id,b.id].sort());
  let v=pairs.get(key);
  if(!v){
   v={count:0,kind:a.persona===b.persona?'취미가 통하는 사이':'초면'};
   pairs.set(key,v);if(pairs.size>1600)pairs.delete(pairs.keys().next().value);
  }
  return v;
 }
 function meet(a,b,zone,next){
  const v=link(a,b);v.count++;
  v.follow=next?.length?{zone,starter:a.id,lines:next.slice()}:null;
  if(v.count===1)v.kind='안면 있는 사이';
  if(v.count>=2)v.kind=['편한 단골','서로 장난치는 친구','서로 챙기는 사이'][(a.nick.length+b.nick.length)%3];
 }
 function story(a,b,zone){
  const f=link(a,b).follow;
  return f?.zone===zone&&f?.starter===a.id?f.lines:null;
 }
 return {recent,remember,link,meet,story};
}
const greetings={
 music:'어서 오세요, 신청곡 있으세요?',chic:'오셨어요',social:'안녕하세요 ㅎㅎ 같이 놀아요',
 pocha:'어서 와요, 식사는 하셨어요?',newbie:'안녕하세요… 저도 인사 껴도 되죠?',
 joker:'어서 오세요 ㅋㅋ 오늘도 출석 도장 꾹',night:'안녕하세요, 편하게 쉬다 가요',
 dancer:'반가워요 ㅎㅎ 한 곡 같이 춰요',worker:'오늘도 고생하셨어요',curious:'안녕하세요, 여긴 어떻게 알고 오셨어요?'
};
module.exports={greetings,voices,tender,smart,actions,unpack,fallback,create};
