'use strict';
const assert=require('node:assert/strict');
const N=require('../npc');
(async()=>{
 const screenshots=['요즘 볼 만한 거 있나요?','느린 곡도 자주 나오나요','요즘 뭐가 맛있나요?','처음 타보시는 분 계세요','요즘 어떻게 지내세요','요즘도 이런 노래 들으세요','요즘 재밌는 일 있어요?','옛날 발라드 좋아하세요'];
 for(const line of screenshots){
  assert(N.ambientQuestion(line),line);
  assert(!N.validScene({zone:'club',lines:[line,'그러게요']}));
  assert(!N.parseScenes('club|'+line+'|그러게요').length);
 }
 const a={persona:'music'},b={persona:'social'};
 for(const zone of ['club','roller','pocha']){
  const builtin=N.createBuiltin();
  for(let i=0;i<25;i++)assert.equal(builtin.proactive({kind:'quiet',zone,now:Date.now()+i*60000}),'');
  assert.equal(N.sceneFor(a,b,zone,null,()=>true,{}),null);
  const context=zone==='club'?{music:true}:zone==='pocha'?{seatedA:true}:{skatingA:true};
  const scene=N.sceneFor(a,b,zone,null,()=>true,context);
  assert(scene&&N.validScene(scene),zone);
  assert(scene.lines.every(t=>!N.ambientQuestion(t)));
 }
 let output='요즘도 이런 노래 들으세요|가끔 찾아 듣는 편이에요';
 const writer=N.createSceneWriter({GROQ_API_KEY:'test'},{llm:async(sys)=>{
  assert(sys.includes('어떤 질문도 만들지 마'));return output;
 }});
 const x={zone:'club',act:'dance',identity:N.REGULARS[0]},y={...x,identity:N.REGULARS[1]};
 const now=Date.now();
 assert.equal(await writer.write(x,y,{count:0},'거짓말',now),null);
 output='후렴이 귀에 착 붙네요|박자가 딱 좋네요';
 assert((await writer.write(x,y,{count:0},'거짓말',now+7200000))?.lines.length===2);
 console.log('PASS ambient: old interview questions banned even without ?, actual scene required, quiet solo chatter disabled, generated questions rejected');
})().catch(e=>{console.error(e);process.exitCode=1;});
