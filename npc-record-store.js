'use strict';
const fs=require('node:fs'),path=require('node:path');
function create(env,state,npc,log=console.log){
 const url=env.UPSTASH_REDIS_REST_URL,token=env.UPSTASH_REDIS_REST_TOKEN;
 const remote=!!(url&&token&&!env.STATE_REMOTE_OFF);
 const key=(env.STATE_REMOTE_KEY||'errday:state')+':motions:v1';
 const file=path.join(path.dirname(state),'npc-motions.json');
 let queue=Promise.resolve(),ready=false;
 async function cmd(args){
  const res=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify(args),signal:AbortSignal.timeout(5000)});
  if(!res.ok)throw Error('motion store HTTP '+res.status);
  const data=await res.json();
  if(data.error||data.result===undefined)throw Error('motion store unavailable');
  return data.result;
 }
 function local(data){
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file+'.tmp',data,{mode:0o600});fs.renameSync(file+'.tmp',file);
 }
 async function load(){
  try{
   let raw=remote?await cmd(['GET',key]):null;
   if(raw==null&&fs.existsSync(file))raw=fs.readFileSync(file,'utf8');
   if(raw)npc.restoreMotions(JSON.parse(raw));
   ready=true;log('[motions] ready '+(remote?'remote':'local'));
  }catch{
   log('[motions] restore unavailable, retrying');
   setTimeout(load,15000).unref();
  }
 }
 function save(){
  if(!ready)return Promise.resolve(false);
  const data=JSON.stringify(npc.motionSnapshot());
  queue=queue.then(async()=>{
   try{local(data);}catch{if(!remote)return false;}
   if(!remote)return true;
   for(let i=0;i<3;i++){
    try{if(await cmd(['SET',key,data])==='OK')return true;}catch{}
   }
   log('[motions] remote save failed');return false;
  });
  return queue;
 }
 return {load,save,ready:()=>ready,remote};
}
module.exports={create};
