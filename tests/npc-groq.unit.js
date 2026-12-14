// Groq 1순위 + 모델 체인 + 429 쉬기 + Gemini 예비 + 추론글/깨진글자 정리 + 너무 길면 다시 짧게 (fetch 모킹, 네트워크 없음)
const N=require('../npc.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const realFetch=global.fetch;
let calls=[];
function mock(h){calls=[];global.fetch=async(url,opt={})=>{url=String(url);const body=opt.body?JSON.parse(opt.body):null;calls.push({url,body,auth:(opt.headers||{}).Authorization});const r=h(url,body,calls.length);return {status:r.status,headers:{get:k=>(r.headers||{})[k.toLowerCase()]||null},json:async()=>r.j};};}
const gOk=(content,finish)=>({status:200,j:{choices:[{message:{role:'assistant',content},finish_reason:finish||'stop'}]}});
const gem=(text)=>({status:200,j:{candidates:[{content:{parts:[{text}]},finishReason:'STOP'}]}});
const isGroq=u=>u.includes('api.groq.com');
const ask=async(ai,text)=>{const r=await ai.reply({npc:'하늘사랑',persona:'dancer',text:text||'뭐해요',userNick:'시형',song:'',hour:22,history:[]});return Array.isArray(r)?r.join(' '):r;};
(async()=>{try{
 // 1) Groq 가 1순위: 키·모델·추론 옵션, 추론글(<think>)·제어문자 제거
 mock((u,b)=>isGroq(u)?gOk('<think>속으로 생각</think>포차에서 한잔요ㅋㅋ\u0000'):gem('젬'));
 let ai=N.createAI({GROQ_API_KEY:'gk',GEMINI_API_KEY:'k'},null);
 ok(N.aiMode({GROQ_API_KEY:'a',GEMINI_API_KEY:'b'})==='groq'&&N.aiMode({GEMINI_API_KEY:'b'})==='gemini'&&N.aiMode({})==='builtin','aiMode: groq > gemini > builtin');
 let r=await ask(ai);
 ok(r==='포차에서 한잔요ㅋㅋ','reasoning tag + control char stripped: '+JSON.stringify(r));
 ok(calls.length===1&&isGroq(calls[0].url)&&calls[0].auth==='Bearer gk'&&calls[0].body.model==='openai/gpt-oss-120b','first call = Groq gpt-oss-120b with bearer key');
 ok(calls[0].body.reasoning_effort==='medium'&&calls[0].body.include_reasoning===false&&calls[0].body.max_completion_tokens>=300,'reasoning medium & hidden, enough token room');
 ok(ai.status().model==='openai/gpt-oss-120b'&&ai.status().mode==='groq'&&!ai.status().lastErr,'status shows groq model');
 // 2) 429 → retry-after 만큼 쉬고 다음 Groq 모델, 한자 섞이면 그 다음 모델
 mock((u,b)=>{if(!isGroq(u))return gem('젬');if(b.model==='openai/gpt-oss-120b')return {status:429,headers:{'retry-after':'30'},j:{error:{message:'rate limit'}}};if(b.model==='qwen/qwen3.8-27b')return gOk('감각만超前 좋아요');return gOk('그냥 놀아요ㅋㅋ');});
 ai=N.createAI({GROQ_API_KEY:'gk',GEMINI_API_KEY:'k'},null);r=await ask(ai);
 ok(r==='그냥 놀아요ㅋㅋ'&&calls.map(c=>c.body.model).join()==='openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b','429 → next model; hanzi output skipped → third model: '+calls.map(c=>c.body&&c.body.model).join());
 const n1=calls.length;r=await ask(ai);
 ok(!calls.slice(n1).some(c=>c.body.model==='openai/gpt-oss-120b'),'429 model is cooled down (not retried right away)');
 // 3) Groq 전부 실패 → Gemini 예비
 mock((u)=>isGroq(u)?{status:429,j:{error:{message:'x'}}}:gem('젬미니가 대답ㅋㅋ'));
 ai=N.createAI({GROQ_API_KEY:'gk',GEMINI_API_KEY:'k'},null);r=await ask(ai);
 ok(r==='젬미니가 대답ㅋㅋ'&&calls.filter(c=>isGroq(c.url)).length===3&&calls.some(c=>c.url.includes('generativelanguage')),'all Groq models 429 → Gemini fallback answers');
 ok(ai.status().model&&/gemini/.test(ai.status().model),'status model is a gemini model after fallback: '+ai.status().model);
 // 4) reasoning 옵션을 모르는 모델(400) → 옵션 빼고 재시도
 mock((u,b)=>isGroq(u)?(b.reasoning_effort?{status:400,j:{error:{message:'unsupported reasoning_effort'}}}:gOk('옵션 없이 성공')):gem('젬'));
 ai=N.createAI({GROQ_API_KEY:'gk'},null);r=await ask(ai);
 ok(r==='옵션 없이 성공'&&calls.length===2&&!calls[1].body.reasoning_effort,'400 on reasoning option → retried without it');
 // 5) 길이 제한에 걸려 끊긴 마지막 줄 버림
 mock((u)=>gOk('굴전이라니.. 침 고이네요\n그리고 저는 오늘 아침에 일어나서 그','length'));
 ai=N.createAI({GROQ_API_KEY:'gk'},null);r=await ask(ai);
 ok(r==='굴전이라니.. 침 고이네요','finish_reason=length → partial last line dropped: '+r);
 // 6) 너무 길면 한 번만 더 짧게 다시 요청
 mock((u,b)=>gOk(b.messages[1].content.includes('너무 길었어')?'굴전이라니.. 침 고이네요':'굴전 이야기를 들으니까 저도 모르게 침이 고이고 배가 고파지는 기분이네요 정말로'));
 ai=N.createAI({GROQ_API_KEY:'gk'},null);r=await ask(ai,'굴전 먹고싶다');
 ok(r==='굴전이라니.. 침 고이네요'&&calls.length===2,'too-long reply → regenerated once with a shortening hint: '+r+' ('+calls.length+' calls)');
 // 7) 날짜 질문은 길어도 다시 만들지 않음
 mock((u,b)=>gOk('오늘은 12월 14일 월요일이에요'));
 ai=N.createAI({GROQ_API_KEY:'gk'},null);r=await ask(ai,'오늘 며칠이에요?');
 ok(calls.length===1&&/12월 14일/.test(r),'date answer is not regenerated: '+r);
 // 8) 프롬프트: 짧은 말토막 예시
 const bp=ai.buildPrompt({npc:'a',persona:'chic',text:'안녕',userNick:'b',hour:1,history:[]});
 ok(/굴전이라니\.\./.test(bp.sys)&&/5~15자/.test(bp.sys)&&/저도 모르게/.test(bp.sys),'prompt has the short fragment examples and filler ban');
 // 9) 그룹 답변도 Groq
 mock((u,b)=>gOk('A: 라면요ㅋㅋ\nB: 라면 질투하네요\n추가 A: 그 라면 복 받았네요'));
 ai=N.createAI({GROQ_API_KEY:'gk'},null);
 const g=await ai.groupReply({members:[{id:1,nick:'A',desc:'x'},{id:2,nick:'B',desc:'y'}],text:'다들 식사하셨나요?',userNick:'시형',song:'',hour:12,history:[],style:'formal'});
 ok(g&&g[1]==='라면요ㅋㅋ'&&g[2]==='라면 질투하네요'&&g._follows.length===1&&calls[0].body.model==='openai/gpt-oss-120b','group reply via Groq with follow-up');
 }catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
 finally{global.fetch=realFetch;}
 console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);
})();
