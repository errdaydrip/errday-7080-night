const assert=require('node:assert/strict');
const wait=require('node:timers/promises').setTimeout;
const npc=require('../npc'),memory=require('../npc-memory');
const saved=new Map(),prompts=[];
global.fetch=async(url,opt)=>{
 const body=opt.body&&JSON.parse(opt.body);
 let data={};
 if(Array.isArray(body)){
  const [op,key,val]=body;
  if(op==='SET')saved.set(key,val);
  data={result:op==='GET'?saved.get(key)||null:'OK'};
 }else if(body?.messages){
  prompts.push(body.messages.at(-1).content);
  const first=prompts.length===1;
  if(first)await wait(90);
  data={choices:[{message:{content:first?'어제는 부산에 갔어요':'김치전 먹었어요'}}]};
 }
 return new Response(JSON.stringify(data));
};
async function run(){
 const now=Date.now(),today=npc.dailyRoster(now).guests;
 assert.equal(new Set([...npc.REGULARS,...today].map(n=>n.id)).size,70);
 assert.equal(today.length,20);
 assert.deepEqual(today,npc.dailyRoster(now).guests);
 assert(!npc.dailyRoster(now+86400000).guests.some(x=>today.some(y=>x.id===y.id)));
 const env={UPSTASH_REDIS_REST_URL:'https://mock.invalid',UPSTASH_REDIS_REST_TOKEN:'test'};
 const m=memory.create(env);
 assert.equal((await m.relation('a','반가워',now)).familiar,false);
 await m.addFacts('a',['김치전을 좋아함','본명 비공개']);
 assert.equal((await m.relation('a','너 싫어',now+2000)).feeling,'서운');
 assert.equal((await m.relation('a','미안',now+3000)).feeling,'누그러짐');
 assert.equal((await m.relation('a','그래',now+1000000)).feeling,'평온');
 assert.equal(await m.snippet('b'),'');
 assert.equal(npc.parseCommand('같이 앉을래?').cmd,'sit');
 assert.equal(npc.parseCommand('춤추지 말자'),null);
 const players={u:{nick:'시험손님',cid:'test',pos:[0,0,0]}},chatHist=[],said=[];
 const sim=npc.create({players,chatHist,dirty:new Set(),getRollerOpen:()=>false,
  io:{emit:(event,v)=>{if(event==='chat'&&!v.sys)said.push(v.text);}},
  env:{GROQ_API_KEY:'test',NPC_REPLY_MS:'25',NPC_TARGET:1,NPC_CMD_ACCEPT_P:1,AMBIENT_AI_OFF:1}});
 sim.sync();await wait(175);
 const [actor]=sim.debug();
 players.u.pos=actor.pos.slice();
 function say(text){chatHist.push({nick:players.u.nick,text});sim.onChat('u',text);}
 say(actor.nick+' 어제 어디 갔어?');
 await wait(20);say('거기서 뭐 먹었어?');
 await wait(150);
 assert.match(prompts.at(-1),/어제 어디 갔어\? 거기서 뭐 먹었어/);
 assert.match(prompts.at(-1),/관계와 기분/);
 assert.equal(said.length,1);assert.match(said[0],/^김치전 먹었어(요)?$/);
 say(actor.nick+' 같이 춤출래?');await wait(55);
 assert.equal(sim.debug()[0].cmd,'dance');
 sim.stop();
 await wait(1600);
 const restored=memory.create(env);
 assert.match(await restored.snippet('a'),/김치전/);
 assert.doesNotMatch(await restored.snippet('a'),/본명/);
 assert.equal((await restored.relation('a','안녕',now+3600000)).familiar,true);
 console.log('NPC social tests passed');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
