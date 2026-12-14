// Gemini 모델 404 자동 탐색·응답 파싱 단위 테스트 (외부 네트워크 없이 fetch 모킹)
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const realFetch=global.fetch;
function mock(handler){const calls=[];global.fetch=async(url,opt={})=>{calls.push({url:String(url),method:opt.method||'GET',body:opt.body?JSON.parse(opt.body):null});const r=handler(String(url),opt);return {status:r.status,json:async()=>r.j};};return calls;}
const okResp=(parts)=>({status:200,j:{candidates:[{content:{parts},finishReason:'STOP'}]}});
const e404=(m)=>({status:404,j:{error:{message:'This model models/'+m+' is no longer available.'}}});
const ask=async(ai)=>{const r=await ai.reply({npc:'하늘사랑',persona:'dancer',text:'뭐해요',userNick:'시형',song:'단발머리',hour:22,history:[]});return Array.isArray(r)?r.join(' '):r;};
const modelOf=u=>(u.match(/models\/([^:?]+):generateContent/)||[])[1];
(async()=>{
 try{
  // 1) 기본 후보 전부 404 → 모델 목록 자동 탐색 → 최신 flash 로 재시도
  let calls=mock((u,o)=>{const m=modelOf(u);if(m)return m==='gemini-4.0-flash'?okResp([{text:'생각중',thought:true},{text:'그냥 포차에서 한잔하는 중 ㅋㅋ'}]):e404(m);
   if(u.includes('/models?'))return {status:200,j:{models:[
    {name:'models/gemini-2.5-flash',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-3.0-pro',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-4.0-flash-image',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-4.0-flash',supportedGenerationMethods:['generateContent']},
    {name:'models/gemini-3.5-flash-lite',supportedGenerationMethods:['generateContent']}]}};
   return {status:500,j:{}};});
  let ai=N.createAI({GEMINI_API_KEY:'k'},null);
  let r=await ask(ai);let st=ai.status();
  ok(!!r&&/포차/.test(r),'404 on all defaults → auto-discovered model replies: '+r);
  ok(st.model==='gemini-4.0-flash','picked newest generateContent flash (not image/pro): '+st.model);
  ok(calls.filter(c=>c.url.includes('/models?')).length===1,'models list fetched once');
  const first=calls.filter(c=>c.method==='POST').map(c=>modelOf(c.url));
  ok(JSON.stringify(first.slice(0,4))===JSON.stringify(['gemini-flash-latest','gemini-3.8-flash','gemini-2.5-flash','gemini-flash-lite-latest']),'default candidate order: '+first.join(','));
  const b=calls.find(c=>modelOf(c.url)==='gemini-3.8-flash').body;
  ok(b.generationConfig.maxOutputTokens>=256&&b.generationConfig.thinkingConfig&&b.generationConfig.thinkingConfig.thinkingBudget===0,'maxOutputTokens generous + thinkingBudget 0');
  // 2) 두 번째 호출: 404 모델은 쿨다운, 탐색 결과 캐시 사용
  calls.length=0;r=await ask(ai);
  ok(!!r&&ai.status().model==='gemini-4.0-flash'&&calls.every(c=>!c.url.includes('/models?')),'second call reuses working path without re-listing ('+calls.map(c=>modelOf(c.url)||'list').join(',')+')');

  // 3) thinkingConfig 400 → thinkingConfig 빼고 재시도
  calls=mock((u,o)=>{const m=modelOf(u);const body=JSON.parse(o.body);if(body.generationConfig.thinkingConfig)return {status:400,j:{error:{message:'Thinking config is not supported for this model'}}};return okResp([{text:'ㅇㅇ 클럽에 있음'}]);});
  ai=N.createAI({GEMINI_API_KEY:'k'},null);r=await ask(ai);
  ok(r&&/클럽/.test(r)&&calls.length===2&&!calls[1].body.generationConfig.thinkingConfig,'400 on thinkingConfig → retried without it: '+r);

  // 4) GEMINI_MODEL 우선
  calls=mock((u)=>okResp([{text:'오 노래 좋네'}]));
  ai=N.createAI({GEMINI_API_KEY:'k',GEMINI_MODEL:'models/gemini-custom-flash'},null);r=await ask(ai);
  ok(r&&modelOf(calls[0].url)==='gemini-custom-flash'&&ai.status().model==='gemini-custom-flash','GEMINI_MODEL override used first');

  // 5) 3.8 성공 시 탐색 없음, 생각 part 제외
  calls=mock((u)=>modelOf(u)==='gemini-flash-latest'?okResp([{text:'hmm',thought:true},{text:'ㄹㅇ ㅋㅋ'}]):e404('x'));
  ai=N.createAI({GEMINI_API_KEY:'k'},null);r=await ask(ai);
  ok(r==='ㄹㅇ ㅋㅋ'&&calls.length===1&&ai.status().lastOk&&!ai.status().lastErr,'flash-latest success, thought parts filtered: '+r+' '+JSON.stringify(ai.status()));
 } finally { global.fetch=realFetch; }
 console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0);
})();
