// Gemini 키가 없어지거나(401/403) Groq 가 전부 막혀도 조용히 내장 대사로 / 상태 저장소(Upstash) 복사·복원
const N=require('../npc.js'),RS=require('../remote-state.js');
const fails=[];const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails.push(m);};
const realFetch=global.fetch;let calls=[];const store={};let up=true;
global.fetch=async(url,opt={})=>{url=String(url);const body=opt.body?JSON.parse(opt.body):null;calls.push({url,body});
 if(url.startsWith('https://up.test')){if(!up)throw new Error('down');const [c,k,v]=body;let result=null;if(c==='GET')result=store[k]||null;else if(c==='SET'){store[k]=v;result='OK';}return {status:200,json:async()=>({result})};}
 if(url.includes('groq.com'))return {status:429,headers:{get:()=>'60'},json:async()=>({error:{message:'rate'}})};
 return {status:400,json:async()=>({error:{message:'API key not valid. Please pass a valid API key.'}})};};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ask=async(ai)=>ai.reply({npc:'a',persona:'chic',text:'뭐해요',userNick:'b',song:'',hour:10,history:[]});
(async()=>{try{
 // Groq 전부 429 + Gemini 키 무효(400 API key not valid): 에러 없이 null(→ 내장 대사), 다음부터는 호출 없음
 const logs=[];let ai=N.createAI({GROQ_API_KEY:'g',GEMINI_API_KEY:'k'},m=>logs.push(m));
 let r=await ask(ai);ok(r===null,'all Groq 429 + Gemini invalid key → null (builtin lines), no throw');
 const n1=calls.length;r=await ask(ai);r=await ask(ai);
 ok(calls.length===n1,'no repeated failing calls afterwards (Groq cooled down, Gemini disabled): '+(calls.length-n1)+' extra calls');
 ok(ai.status().geminiOffMin>=300,'Gemini disabled ~6h: '+ai.status().geminiOffMin+' min');
 ok(logs.filter(l=>/fallback/.test(l)).length<=1,'fallback log not spammed ('+logs.length+' lines)');
 // Gemini 키만 있고 401 → 6시간 쉼
 calls=[];global.fetch=async(url,opt={})=>{calls.push(String(url));return {status:403,json:async()=>({error:{message:'forbidden'}})};};
 ai=N.createAI({GEMINI_API_KEY:'k'},null);await ask(ai);const c1=calls.length;await ask(ai);await ask(ai);
 ok(c1===1&&calls.length===1&&ai.status().geminiOffMin>=300,'Gemini 403 → one call, then 6h cooldown (calls '+calls.length+')');
 // Groq 401(키 교체) → 10분 쉼
 calls=[];global.fetch=async(url,opt={})=>{calls.push(String(url));return {status:401,json:async()=>({error:{message:'invalid api key'}})};};
 ai=N.createAI({GROQ_API_KEY:'g'},null);await ask(ai);const g1=calls.length;await ask(ai);ok(g1===1&&calls.length===1,'Groq 401 → one call then pause (calls '+calls.length+')');
 // ---- 상태 저장소 ----
 global.fetch=async(url,opt={})=>{url=String(url);const body=JSON.parse(opt.body);if(!up)throw new Error('down');const [c,k,v]=body;let result=null;if(c==='GET')result=store[k]||null;else if(c==='SET'){store[k]=v;result='OK';}return {status:200,json:async()=>({result})};};
 const env={UPSTASH_REDIS_REST_URL:'https://up.test',UPSTASH_REDIS_REST_TOKEN:'t',STATE_REMOTE_DEBOUNCE_MS:'50'};
 ok(!RS.create({}).enabled,'disabled without env');
 let rs=RS.create(env);rs.save('{"x":1}');await sleep(100);ok(!store['errday:state'],'no save before the initial restore succeeded (never overwrite with empty state)');
 ok((await rs.restore())===null&&rs.status().ready,'first boot: nothing stored → null, ready');
 const st=JSON.stringify({music:{playlist:[{type:'yt',videoId:'abc'}],index:0},arcadeScores:{dart:[{clientId:'c',nick:'n',score:300,at:1}]}});
 rs.save(st);rs.save(st);await sleep(150);ok(store['errday:state']===st,'state saved (debounced) to Upstash');
 const rs2=RS.create(env);ok((await rs2.restore())===st,'after restart: state comes back (playlist + scores)');
 up=false;const rs3=RS.create({...env,STATE_REMOTE_DEBOUNCE_MS:'20'});const t0=Date.now();const got=await rs3.restore();ok(got===null&&!rs3.status().ready&&Date.now()-t0<20000,'Upstash down → restore returns null without throwing, saving stays blocked');
 rs3.save('{"y":2}');await sleep(80);up=true;ok(store['errday:state']===st,'blocked saves cannot clobber the stored state');
 }catch(e){console.log('ERR',e&&e.stack||e);fails.push('exception');}
 finally{global.fetch=realFetch;}
 console.log(fails.length?'FAILED '+fails.length+': '+fails.join(' | '):'ALL PASS');process.exit(fails.length?1:0);
})();
