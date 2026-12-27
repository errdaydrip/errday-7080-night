'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const digest=data=>require('node:crypto').createHash('sha256').update(data).digest('hex').slice(0,20);
const immutable='public, max-age=31536000, immutable';

// Build a small asset index once per process. Only files referenced by the public
// page or literal local media paths are eligible. Never cache uploads or APIs here.
function assets(root){
 const entries=new Map();
 function add(file){
  if(entries.has(file))return entries.get(file);
  if(!/^(?:[\w-]+\/)*[\w.-]+\.(?:js|css|webmanifest|webp|gif|png|jpe?g|mp3|ogg|wav|woff2?)$/i.test(file))return;
  const src=path.join(root,file);
  if(!fs.existsSync(src))return;
  let data=fs.readFileSync(src);
  const code=/\.(?:js|css)$/.test(file);
  if(code){
   // Root-relative addresses also work on /sea/ and /beach/.
   data=Buffer.from(data.toString().replace(/(["'(])\/?([\w./-]+\.(?:mp3|ogg|wav|webp|gif|png|jpe?g|woff2?))(?=["')])/gi,
    (all,lead,name)=>{const media=add(name);return media?lead+media.url:all;}));
  }
  const hash=digest(data),item={url:'/'+file+'?v='+hash};
  if(code)Object.assign(item,{data,gzip:zlib.gzipSync(data),type:file.endsWith('.js')?'application/javascript':'text/css'});
  entries.set(file,item);
  return item;
 }
 const page=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\b(src|href)="\/?([\w./-]+)(?:\?v=[^"]*)?"/g,
  (all,attr,file)=>{const item=add(file);return item?attr+'="'+item.url+'"':all;});
 const version=digest(page);
 const data=Buffer.from(page.replace('<head>','<head><meta name="game-build" content="'+version+'">'));
 const html={data,gzip:zlib.gzipSync(data),type:'text/html'};
 const routes=new Set(['/','/index.html','/sea','/sea/','/beach','/beach/']);
 function serve(req,res,next){
  if(req.method!=='GET'&&req.method!=='HEAD')return next();
  const pathname=req.url.split('?')[0];
  if(pathname==='/game-build'){
   res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/plain');return res.end(version);
  }
  const item=routes.has(pathname)?html:entries.get(pathname.slice(1));
  if(!item){
   if(/\.(html|js|css|webmanifest)$/i.test(pathname))res.setHeader('Cache-Control','no-cache');
   return next();
  }
  const fresh=item.url===req.url;
  res.setHeader('Cache-Control',item===html?'no-store':fresh?immutable:'no-cache');
  // express.static handles media ranges, conditional requests and content types.
  if(!item.data)return next();
  const zip=req.acceptsEncodings('gzip','identity')==='gzip';
  const body=zip?item.gzip:item.data;
  res.setHeader('Vary','Accept-Encoding');
  res.setHeader('Content-Type',item.type+'; charset=utf-8');
  if(zip)res.setHeader('Content-Encoding','gzip');
  res.setHeader('Content-Length',body.length);
  res.end(req.method==='HEAD'?undefined:body);
 }
 return {version,serve};
}

// A transition is reliable on both sides. The old section needs the departure
// coordinate so its clients hide the avatar, even if it never moves again.
function motionFeed(){
 const previous=new WeakMap(),pending=new Map();
 const row=(id,p)=>[id,...p.pos.map(n=>Math.round(n*100)/100),Math.round(p.rot*100)/100,p.dance|0];
 return function flush(players,dirty,sockets,section,now){
  const changes={sea:[],night:[]},final={sea:[],night:[]},snapshots={},times=Object.create(null);
  for(const id of dirty){
   const p=players[id];if(!p||p.gone)continue;
   const sec=section(p),old=previous.get(p),values=row(id,p);
   const at=p.pos.skateAt;
   if(old&&old.id===id&&old.sec===sec&&values.every((v,i)=>v===old.values[i])&&at==null)continue;
   if(at!=null)times[id]=at;
   previous.set(p,{sec,id,values});
   if(!old||old.sec!==sec||old.id!==id){
    final.sea.push(...values);final.night.push(...values);pending.delete(id);
   }else{
    changes[sec].push(...values);
    pending.set(id,{p,sec,values,source:at,at:now+300});
   }
  }
  dirty.clear();
  for(const [id,last] of pending){
   if(now<last.at)continue;
   pending.delete(id);
   if(last.source!=null)times[id]=last.source;
   if(players[id]===last.p&&!last.p.gone&&section(last.p)===last.sec)final[last.sec].push(...last.values);
  }
  for(const [id,sock] of sockets){
   const p=players[id];if(!p||p.gone)continue;
   const sec=section(p);
   if(sock.data.motionZone!==sec){
    sock.data.motionZone=sec;
    if(!snapshots[sec]){
     snapshots[sec]=[];
     for(const [key,other] of Object.entries(players))if(!other.gone&&section(other)===sec)snapshots[sec].push(...row(key,other));
    }
    sock.emit('m',snapshots[sec],now);continue;
   }
   if(final[sec].length)sock.emit('m',final[sec],now,sec==='night'?times:null);
   if(changes[sec].length){
    const rink=sec==='night'&&p.rollerSkates;
    (rink?sock:sock.volatile).emit('m',changes[sec],now,sec==='night'?times:null);
   }
  }
 };
}
module.exports={assets,motionFeed};
