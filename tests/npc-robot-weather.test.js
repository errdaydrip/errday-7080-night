'use strict';
const assert=require('node:assert/strict');
const R=require('../npc-robot');
const cities=['서울','인천','대전','광주','대구','울산','부산','제주'];
const row=(i=0)=>({current:{temperature_2m:i+1.4,apparent_temperature:i-2,weather_code:2},daily:{temperature_2m_min:[i-8,i-7,i-6],temperature_2m_max:[i,i+1,i+2],precipitation_probability_max:[10,20,30],weather_code:[0,71,2]}});
const count=url=>new URL(url).searchParams.get('latitude').split(',').length;
(async()=>{
 let calls=0,clock=Date.now();
 const w=R.create({now:()=>clock,fetcher:async url=>{
  calls++;return {status:200,json:async()=>count(url)===1?row():Array.from({length:count(url)},(_,i)=>row(i))};
 }});
 const [current,tomorrow]=await Promise.all([w.weather('지금 날씨'),w.weather('내일 전국 날씨')]);
 assert.equal(calls,1,'simultaneous nationwide lookups share one request');
 for(const c of cities){assert(current.includes(c));assert(tomorrow.includes(c));}
 assert.match(current,/서울 구름 조금 1℃.*제주 구름 조금 8℃/);
 assert.match(tomorrow,/내일 전국 주요 도시.*서울 눈 -7~1℃/);
 assert(current.length<=240&&tomorrow.length<=240);
 assert.equal(R.tidy(current),current);
 assert.match(await w.weather('서울 지금 날씨'),/^서울 현재/);
 assert.match(await w.weather('내일은?','서울 날씨'),/^서울 내일/);
 assert.match(await w.weather('지금 날씨','서울 날씨'),/전국 주요 도시/);
 assert.equal(calls,1,'shared per-city cache for both specific and nationwide lookups');
 assert.equal(await w.weather('어제 날씨'),'지금은 날씨를 잘 모르겠어요');
 assert.equal(await w.weather('파주 날씨'),'지금은 날씨를 잘 모르겠어요');
 clock+=11*60000;await w.weather('전국 날씨');assert.equal(calls,2);
 const fail=R.create({fetcher:async()=>({status:503,json:async()=>({error:true})})});
 assert.equal(await fail.weather('날씨'),'지금은 날씨를 잘 모르겠어요');
 assert.equal(await fail.weather('서울 날씨'),'지금은 날씨를 잘 모르겠어요');
 const partial=R.create({fetcher:async url=>({status:200,json:async()=>Array.from({length:count(url)},(_,i)=>i===1?null:row(i))})});
 const text=await partial.weather('오늘 날씨');assert.match(text,/인천 확인 못했어요/);assert(!/인천 [가-힣]+ [-\d]/.test(text));
 const wrong=R.create({fetcher:async()=>({status:200,json:async()=>[row()]})});
 assert.equal(await wrong.weather('전국 날씨'),'지금은 날씨를 잘 모르겠어요');
 const invalid=R.create({fetcher:async()=>({status:200,json:async()=>({...row(),current:{temperature_2m:5,weather_code:999}})})});
 assert.equal(await invalid.weather('지금 서울 날씨'),'지금은 날씨를 잘 모르겠어요');
 console.log('PASS nationwide default, 8 cities, current/forecast, single-city cache, context, failures, partial data, no guessing');
})().catch(e=>{console.error(e);process.exitCode=1;});
