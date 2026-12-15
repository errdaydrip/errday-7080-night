'use strict';
const assert=require('node:assert/strict');
const wait=require('node:timers/promises').setTimeout;
const npc=require('../npc'),d=require('../npc-dialogue'),memory=require('../npc-memory');
async function main(){
 assert.equal(new Set(npc.REGULARS.map(r=>r.voice).filter(Boolean)).size,50);
 for(const line of ['오늘은 그냥 여기 같이 앉아 있자','아… 그랬구나','내일 같이 오자','같이 춤추자']){
  assert.doesNotMatch(npc.enforceTone(line,'formal'),/있요|구나요|오요|추요/);
 }
 assert(d.smart('면접에서 떨어졌어'));assert(!d.smart('오늘 뭐 먹었어?'));
 assert.deepEqual(d.actions('춤추지 말자'),[]);
 assert.deepEqual(d.actions('혼자 있고 싶어'),[]);
 assert.deepEqual(d.actions('다리가 아파'),['sit']);
 assert.equal(d.unpack('같이 갈까요?\n행동: come').text,'같이 갈까요?');
 const s=d.create();
 for(let i=0;i<30;i++)s.remember('one','user','취향'+i);
 assert.equal(s.recent('one').length,24);
 assert.equal(s.recent('one')[0].text,'취향6');assert.deepEqual(s.recent('two'),[]);
 const [a,b]=npc.REGULARS;
 assert.equal(s.story(a,b,'pocha'),null);
 s.meet(a,b);assert(s.story(b,a,'pocha').length>=3);s.meet(b,a);
 assert.equal(s.link(a,b).count,2);
 const mem=memory.create({}),day=Date.parse('2026-12-15T12:00:00Z');
 await mem.relation('one','내일 면접이야',day);
 await mem.note('one','내일 면접이야',day);
 assert.equal(await mem.welcome('one',day+50000),'');
 assert.equal(await mem.welcome('two',day+86400000),'');
 assert.match(await mem.welcome('one',day+86400000),/지난번/);
 await mem.greeted('one',day+86400000);
 assert.equal(await mem.welcome('one',day+86400010),'');
 const models=['openai/gpt-oss-20b','qwen/qwen3.8-27b','openai/gpt-oss-120b'];
 const calls=[];let mode='first',response='김치전 먹었어요';
 const answer=(content)=>Response.json({choices:[{message:{content}}],usage:{total_tokens:50}});
 global.fetch=async(url,opt)=>{
  if(url.endsWith('/models'))return Response.json({data:models.map(id=>({id}))});
  const body=JSON.parse(opt.body);calls.push(body);
  if(mode==='fail'||(mode==='first'&&calls.length===1))return Response.json({error:{message:'busy'}},{status:429,headers:{'retry-after':'80'}});
  return answer(response);
 };
 const env={GROQ_API_KEY:'test',GEMINI_API_KEY:'test',AMBIENT_AI_OFF:1};
 const api=npc.createAI(env);
 const opts={pair:'pair',tier:'light',text:'뭐 먹었어?',npc:'동네언니',userNick:'손님',mode:{style:'formal'},direct:s.recent('one')};
 assert.deepEqual(await api.reply(opts),[response]);
 assert.deepEqual(calls.map(b=>b.model),models.slice(0,2));
 assert.match(calls[0].messages.at(-1).content,/취향29/);
 await api.reply(opts);assert.equal(calls[2].model,models[1]);
 mode='fail';calls.length=0;
 assert.equal(await npc.createAI(env).reply(opts),null);
 assert.equal(calls.length,3);
 mode='ok';calls.length=0;
 const players={u:{nick:'손님',cid:'cid',pos:[0,0,0]}},said=[];
 const sim=npc.create({players,io:{emit:(e,p)=>{if(e==='chat'&&!p.sys)said.push(p.text);}},dirty:new Set(),
  getRollerOpen:()=>false,getClubOpen:()=>false,
  env:{GROQ_API_KEY:'test',NPC_TARGET:1,NPC_REPLY_MS:10,NPC_SECOND_P:0,AMBIENT_AI_OFF:1}});
 sim.sync();await wait(175);
 const [n]=sim.debug();players.u.pos=n.pos.slice();
 response='오늘 피곤하셨죠?\n잠깐 쉬어요\n행동: sit';
 sim.onChat('u',n.nick+' 다리가 아파');
 await wait(115);assert.deepEqual(said,['오늘 피곤하셨죠?','잠깐 쉬어요']);
 assert.equal(sim.debug()[0].cmd,'sit');
 response='그러게요\n행동: dance';
 sim.onChat('u',n.nick+' 방금 뭐라고 했어요?');
 await wait(70);
 assert.match(calls.at(-1).messages.at(-1).content,/잠깐 쉬어요/);
 assert(!said.some(x=>x.includes('행동:')));assert.notEqual(sim.debug()[0].cmd,'dance');
 sim.stop();
 console.log('dialogue, memory, provider failover and action checks passed');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
