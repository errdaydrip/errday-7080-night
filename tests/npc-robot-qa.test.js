'use strict';
const assert=require('node:assert/strict');
const N=require('../npc'),R=require('../npc-robot');
const requests=[],chats=[];
const meme='소주과일 석류과일.. 그립읍니다';
const science='양자역학은 원자와 전자처럼 아주 작은 세계를 설명하는 물리학 이론이에요. 입자의 위치와 운동량을 동시에 완벽하게 알 수 없고, 관측 결과를 확률로 예측하는 것이 핵심입니다.';
let unavailable=false,rejectGroq=false,weatherUnavailable=false;
global.fetch=async(url,opts={})=>{
 url=String(url);
 if(url.includes('/models')&&!url.includes('generateContent'))return {status:200,json:async()=>({data:[{id:'openai/gpt-oss-120b'},{id:'openai/gpt-oss-20b'}]})};
 if(url.includes('open-meteo')){
  if(weatherUnavailable)return {status:503,json:async()=>({error:true})};
  const row={current:{temperature_2m:7.2,apparent_temperature:3.5,weather_code:0},daily:{temperature_2m_min:[1,2,3],temperature_2m_max:[9,10,11],precipitation_probability_max:[10,20,30],weather_code:[0,2,61]}};
  const count=new URL(url).searchParams.get('latitude').split(',').length;
  return {status:200,json:async()=>count===1?row:Array.from({length:count},()=>row)};
 }
 if(url.includes('er-api'))return {status:200,json:async()=>({rates:{KRW:1400,JPY:150,EUR:.9},time_last_update_unix:Date.now()/1000})};
 if(/yna|news\.google/.test(url))return {status:200,text:async()=>'<?xml?><rss><channel><item><title>테스트 최신 뉴스 헤드라인</title></item></channel></rss>'};
 const b=JSON.parse(opts.body||'{}'),system=b.messages?.[0]?.content||b.systemInstruction?.parts?.[0]?.text||'',user=b.messages?.[1]?.content||b.contents?.[0]?.parts?.[0]?.text||'';
 requests.push({url,model:b.model,system,user});
 if(unavailable||rejectGroq&&url.includes('groq.com'))return {status:429,json:async()=>({error:{message:'rate limited'}})};
 let answer='SKIP';
 if(system.includes('공식 AI 안내 로봇 얼봇')){
  const q=user.split('최신 질문: ').at(-1);
  if(q.includes('양자역학'))answer=url.includes('groq.com')&&q.includes('검증')?meme:science;
  else if(q.includes('광합성'))answer=url.includes('groq.com')?science:'광합성은 식물이 빛을 이용해 이산화탄소와 물로 유기물을 만들고 산소를 내놓는 과정이에요.';
  else if(q.includes('지구 자전'))answer=meme;
  else if(q.includes('왜요'))answer=user.includes('양자역학')?'관측 전에는 여러 상태가 함께 존재할 수 있기 때문이에요.':'어느 얘기인지 알려주세요.';
  else if(q.includes('레시피')||q.includes('어떻게 만들어'))answer=user.includes('닭발')?'닭발은 초벌 삶고 고추장, 고춧가루, 간장, 다진 마늘을 섞어 볶으면 돼요. 속까지 충분히 익혀주세요.':'어떤 음식인지 알려주세요.';
  else if(q.includes('일본어'))answer='こんにちは (곤니치와)';
  else if(q.includes('계산'))answer='12 × 13 = 156';
  else if(q.includes('외로워'))answer='외로운 기분이 드시나 봐요. 편하게 말씀해도 괜찮아요.';
  else if(q.includes('예시'))answer='예를 들면 전자가 여러 경로로 이동할 가능성을 동시에 고려할 수 있어요.';
  else answer='핵심은 질문의 의도에 맞게 구체적인 정보를 드리는 거예요.';
 }
 if(url.includes('generateContent'))return {status:200,json:async()=>({candidates:[{content:{parts:[{text:answer}]},finishReason:'STOP'}]})};
 return {status:200,json:async()=>({choices:[{message:{content:answer},finish_reason:'stop'}]})};
};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const players={a:{nick:'질문자',cid:'a',pos:[0,0,3]},b:{nick:'다른손님',cid:'b',pos:[0,0,3]}};
const io={emit(evt,d){if(evt==='chat'&&!d.sys)chats.push({...d});},to(){return this;}};
const chatHist=[];
const npc=N.create({io,players,dirty:new Set(),chatHist,getSong:()=>'Red Velvet - 빨간 맛',getLive:()=>false,
 env:{GROQ_API_KEY:'test',GEMINI_API_KEY:'test',NPC_TARGET:'7',NPC_REPLY_MS:'1',NPC_INIT_MS:'99999999',NPC_QUIET_MS:'99999999',NPC_BANTER_MS:'99999999',NPC_CHURN_MS:'99999999',NPC_ROBOT_STAY_MS:'99999999',AMBIENT_AI_OFF:1}});
async function ask(q,uid='a'){
 const n=chats.length;chatHist.push({nick:players[uid].nick,text:q,t:Date.now()});npc.onChat(uid,q);
 for(let i=0;i<60;i++){const ans=chats.slice(n).find(x=>x.nick==='얼봇');if(ans)return ans.text;await sleep(40);}
 throw Error('robot did not respond: '+q+' / '+JSON.stringify(chats.slice(n)));
}
(async()=>{try{
 assert(R.generalKnowledge('12 곱하기 13'));
 assert(R.isExplicit('얼봇님, 아무 질문 해도 돼요?'));
 assert(!R.isExplicit('얼봇이랑 다른 사람이'));
 assert(R.requiresCurrent('삼성전자 현재 주가'));
 assert(!R.requiresCurrent('주가의 의미는 뭐야?'));
 const lore=require('../npc-lore/errdaydrip.json');
 assert(lore.promptBlock.includes(meme),'fixtures must contain the actual problematic reference');
 const prompt=(question,history=[],data=lore)=>R.prompt({question,history,clock:'test',room:'test',lore:data}).user;
 assert(!prompt('양자역학이 뭐야?').includes(meme));
 assert(!prompt('양자역학이 뭐야?',[],lore.promptBlock).includes(meme));
 assert(!prompt('안일릭은 어떤 가수야?').includes(meme));
 assert(prompt('안일릭은 어떤 가수야?').includes('아일릿'));
 const h=[{role:'user',text:'예전 질문'},{role:'npc',text:meme}];
 assert(!prompt('왜요?',h).includes(meme));
 assert(!R.acceptAnswer(meme,{question:'양자역학이 뭐야?'}));
 assert(!R.acceptAnswer(science,{question:'광합성이 뭐야?',recent:[{question:'양자역학이 뭐야?',line:science}]}));
 assert(R.acceptAnswer(science,{question:'양자역학이 뭐야?',recent:[{question:'양자역학이 뭐야?',line:science}]}));
 npc.sync();
 assert(Object.values(players).some(p=>p.nick==='얼봇'));
 let a=await ask('얼봇 양자역학이 뭐야?');assert(a.length>70&&a.includes('확률')&&a.includes('.'),a);
 const qa=requests.find(x=>x.system.includes('공식 AI 안내 로봇 얼봇'));assert(qa.model==='openai/gpt-oss-120b',JSON.stringify(qa));
 assert.match(await ask('왜요?'),/관측 전/);
 assert.equal(await ask('얼봇 일본어로 안녕하세요 번역해 줘'),'こんにちは (곤니치와)');
 assert.equal(await ask('얼봇 12 곱하기 13 계산해줘'),'12 × 13 = 156');
 assert.match(await ask('얼봇 좀 외로워 위로해줘'),/외로운/);
 // Open information question without naming the robot, with/without question mark.
 assert.match(await ask('닭발 레시피가 뭐지?','b'),/닭발.*고추장/);
 assert.match(await ask('닭발 레시피가 뭐지','a'),/닭발.*고추장/);
 chatHist.push({nick:players.a.nick,text:'닭발은 집에서도 만들 수 있겠다',t:Date.now()});
 assert.match(await ask('그 레시피가 뭐지?','b'),/닭발.*고추장/);
 assert(requests.some(x=>x.system.includes('공식 AI 안내 로봇 얼봇')&&x.user.includes('실제 공개 채팅')&&x.user.includes('닭발')));
 const noChat=chats.length;
 for(const t of ['오늘 날씨 좋네요','오늘 뉴스 봤어','닭발 맛있겠다','요즘 재밌는 일 있어요?','ㅋㅋㅋㅋ','얼봇 안녕','얼봇 좀 외로워']){
  chatHist.push({nick:players.a.nick,text:t,t:Date.now()});npc.onChat('a',t);await sleep(160);
 }
 assert(!chats.slice(noChat).some(x=>x.nick==='얼봇'),JSON.stringify(chats.slice(noChat)));
 // Repeated direct questions are not suppressed.
 assert.match(await ask('얼봇 좀 외로워 위로해줘'),/외로운/);
 const before=requests.length;
 assert.match(await ask('얼봇 서울 지금 날씨'),/서울.*7.2℃.*Open-Meteo/);
 assert.match(await ask('내일은?'),/서울.*내일.*최고 10℃/);
 const nationwide=await ask('얼봇 지금 날씨');assert.match(nationwide,/전국 주요 도시.*서울.*인천.*대전.*광주.*대구.*울산.*부산.*제주/);assert(nationwide.length<=240);
 assert.match(await ask('내일 전국 날씨?'),/내일 전국 주요 도시.*서울.*제주/);
 weatherUnavailable=true;assert.equal(await ask('얼봇 런던 날씨'),'지금은 날씨를 잘 모르겠어요');weatherUnavailable=false;

 assert.match(await ask('얼봇 환율'),/1달러 1,400원/);
 assert.match(await ask('얼봇 삼성전자 최신 뉴스 알려줘'),/Google 뉴스 RSS 검색.*테스트 최신 뉴스 헤드라인/);
 assert.match(await ask('얼봇 현재 삼성전자 주가'),/실시간으로 확인할 수 없/);
 assert.match(await ask('얼봇 지금 노래'),/Red Velvet - 빨간 맛/);
 assert.match(await ask('얼봇 오늘 날짜'),/년.*월.*일/);
 assert(!requests.slice(before).some(x=>x.system.includes('공식 AI 안내 로봇 얼봇')),'verified live facts should not spend AI credits');
 // Addressed human conversation cannot be claimed by the robot.
 const count=chats.length;npc.onChat('a','다른손님님 오늘 환율 얼마예요?');await sleep(700);
 assert(!chats.slice(count).some(x=>x.nick==='얼봇'));
 // The primary provider returning a reference meme or an unrelated prior
 // answer must not emit it, and another provider is tried instead.
 assert.match(await ask('얼봇 양자역학이 뭐야? 검증'),/확률/);
 assert.match(await ask('얼봇 광합성이 뭐야?','b'),/식물이 빛/);
 assert(!requests.filter(x=>x.system.includes('공식 AI 안내 로봇 얼봇')).some(x=>x.user.includes(meme)));
 // A working secondary provider is selected after primary quota failure.
 rejectGroq=true;assert.match(await ask('얼봇 예시 들어줘'),/예를 들면/);
 assert(requests.some(x=>x.url.includes('generateContent')&&x.system.includes('공식 AI 안내 로봇 얼봇')));
 rejectGroq=false;assert.match(await ask('얼봇 지구 자전 설명해줘'),/정확한 답을 확인하지 못했/);
 assert(!chats.some(c=>c.nick==='얼봇'&&c.text.includes(meme)));
 unavailable=true;assert.match(await ask('얼봇 왜 달이 보이나요?'),/정확한 답을 확인하지 못했/);
 console.log('PASS dedicated smart QA, long answer, conversation, translation, math, weather, exchange, no fabricated live info, repeat, provider fallback');
}finally{npc.stop();}})().catch(e=>{console.error(e);process.exitCode=1;});
