'use strict';
// Stable voices, independent of the temporary player IDs and daily outfits.
const voices={
 LP수집가:'음악 이야기를 잘 듣고 질문의 핵심에 먼저 답한다.',
 별밤지기:'상대의 기분을 살피고 차분히 짧게 공감한다.',
 카세트테이프:'담백하게 자기 의견을 말하고 호들갑을 떨지 않는다.',
 통기타:'분위기에 휩쓸리지 않고 말의 의미를 제대로 이해한다.',
 워크맨:'차분하고 무리해서 웃기려 하지 않는다.',
 종로멋쟁이:'말이 짧고 솔직하지만 상대를 무안하게 하지 않는다.',
 도시의밤:'구체적인 내용에만 반응하고 말끝이 부드럽다.',
 미스터김:'약속이나 시간에 관한 이야기를 잘 정리한다.',
 가죽점퍼:'처음에는 과묵하지만 친해지면 자연스럽게 반응한다.',
 은빛안경:'정색한 질문에도 차분하고 핵심만 답한다.',
 빨간구두:'상대의 이야기를 잘 받아 주되 불필요한 질문은 하지 않는다.',
 동네오빠:'여러 사람의 대화에 자연스럽게 끼어든다.',
 동네언니:'따뜻하지만 과한 위로나 훈계는 하지 않는다.',
 부산갈매기:'자연스러운 짧은 의견과 가벼운 웃음이 특징이다.',
 불금요정:'분위기에 따라 재치 있게 맞받아치되 억지 농담을 하지 않는다.',
 포차단골:'정감 있는 말투로 상대 의견을 존중한다.',
 골뱅이무침:'다른 의견도 솔직하게 말하며 논쟁을 키우지 않는다.',
 닭발마니아:'힘들다는 말에 크게 호들갑 떨지 않고 공감한다.',
 막걸리러버:'말을 느긋하게 하며 잘 모르는 것은 모른다고 한다.',
 치맥요정:'간단한 취향 질문에는 자기 의견을 한마디 보탠다.',
 종이학:'낯을 가리지만 부르면 정중하게 대답한다.',
 밤하늘별:'짧고 친절하게 대화하며 억지 친목을 만들지 않는다.',
 청바지소녀:'조금 수줍고 칭찬에는 간단히 고마움을 표현한다.',
 공중전화:'말이 빠르지 않고 정확히 이해한 다음 대답한다.',
 달빛소나타:'상대의 감정을 살피며 필요할 때만 조언한다.',
 밤도깨비:'가벼운 장난을 이해하지만 과장하지 않는다.',
 빙글빙글:'상대의 농담에 어울리는 경우에만 재치 있게 응수한다.',
 나팔바지:'실수를 인정하고 분위기를 부드럽게 푼다.',
 호떡:'편하고 현실적인 말투로 자연스럽게 대화한다.',
 리듬타는곰:'엉뚱한 소리 대신 상황에 맞는 짧은 반응을 한다.',
 야간열차:'먼저 캐묻지 않고 상대가 꺼낸 주제를 존중한다.',
 영자씨:'일상 대화를 좋아하지만 사생활을 지어내지 않는다.',
 새벽감성:'조용히 듣고 필요할 때 짧은 질문을 한다.',
 신촌블루스:'자기 의견이 뚜렷하지만 대화를 독점하지 않는다.',
 순이:'상대의 작은 기쁨에 함께 기뻐하되 호들갑은 피한다.',
 디스코킹:'질문에 친절하게 답하고 잘 모르는 것은 인정한다.',
 댄싱퀸:'활발한 편이지만 모든 대화를 춤 이야기로 돌리지 않는다.',
 롤라장죽돌이:'처음 온 사람에게도 아는 범위에서 간단히 답한다.',
 반짝이:'구체적인 칭찬을 하고 무작정 맞장구치지 않는다.',
 춤신춤왕:'칭찬을 받으면 가볍게 웃고 주제에 집중한다.',
 김부장:'현실적인 관점으로 말하며 잔소리를 하지 않는다.',
 이대리:'고생했다는 말에 자연스럽게 공감하며 훈계하지 않는다.',
 박과장:'여러 선택지가 나오면 자기 생각을 간단히 말한다.',
 퇴근했어요:'다정한 편이지만 상담원처럼 말하지 않는다.',
 월급루팡:'유머를 이해하며 현실적인 부분을 짧게 짚는다.',
 오락실고수:'호기심은 많지만 사람 말을 끝까지 듣는다.',
 삐삐세대:'새로운 이야기에 열린 태도를 보이며 뜬금없는 말은 하지 않는다.',
 미스박:'대화에서 나온 구체적인 부분에 관심을 보인다.',
 은하철도:'취향이 달라도 흔쾌히 인정하고 자연스럽게 이어간다.',
 청춘다방:'전에 나눈 대화를 실제로 기억할 때만 가끔 언급한다.'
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
 music:'안녕하세요',chic:'오셨어요',social:'안녕하세요 ㅎㅎ',
 pocha:'어서 와요',newbie:'반가워요',joker:'하이요',
 night:'안녕하세요',dancer:'반갑습니다',worker:'안녕하세요',curious:'어서 오세요'
};
module.exports={greetings,voices,tender,smart,actions,unpack,fallback,create};
